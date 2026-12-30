// Ice physics: a delivered stone slides, slows on pebbled ice, and curls harder
// as it loses speed — the late bend that makes a draw swing around a guard.
// Sweeping polishes the pebble: less friction, straighter line, longer carry.

import { SHEET, clamp } from './rink-geometry.js';
import { wearFrictionScaleAt, wearCurlScaleAt } from './ice-wear-map.js';

export const ICE = {
  baseFriction: 0.52,      // m/s^2 deceleration on fresh pebble
  sweptFriction: 0.36,     // while the brushes are working
  curlStrength: 0.085,     // lateral acceleration scale from rotation (~1.2 m of curl on a draw)
  stopSpeed: 0.045,        // below this the stone is at rest
  drawSpeed: 5.3,          // weight that carries hack -> tee on fresh ice
  guardSpeed: 4.85,
  takeoutSpeed: 6.7,
  peelSpeed: 7.6,
};

export function makeStone(team, number) {
  return {
    id: `${team}-${number}`,
    team, number,
    x: SHEET.hackX, y: 0, vx: 0, vy: 0,
    turn: 1, spin: 0, angle: 0,
    moving: false, delivered: false, removed: false,
    swept: false, trail: [], brushTrail: [],
    touchedStone: false, crossedHog: false,
  };
}

// spinScale is the skip's rotation dial: 0.5 for a lazy turn that barely
// bends, 1.5 for a wound-up stone that curls around anything.
export function deliverStone(stone, aimAngle, speed, turn, spinScale = 1) {
  stone.x = SHEET.hackX;
  stone.y = 0;
  stone.vx = Math.cos(aimAngle) * speed;
  stone.vy = Math.sin(aimAngle) * speed;
  stone.turn = turn;
  stone.spinScale = clamp(spinScale, 0.4, 1.6);
  stone.spin = turn * 1.9 * stone.spinScale;
  stone.moving = true;
  stone.delivered = true;
  stone.removed = false;
  stone.touchedStone = false;
  stone.crossedHog = false;
  stone.trail = [{ x: stone.x, y: stone.y }];
  stone.brushTrail = [];
  return stone;
}

// One physics step for one stone. `sweeping` is 0..1 brush effort on this stone.
export function stepStoneOnIce(stone, dt, ice, sweeping) {
  if (!stone.moving) return;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < ICE.stopSpeed) {
    stone.vx = 0; stone.vy = 0; stone.moving = false;
    return;
  }
  const wear = ice ? ice.frictionScale : 1;
  // The ice wear map: polished lanes run quick and straight, rough
  // traffic patches grip and bite — later stones play through both.
  const wearMap = ice ? ice.wearMap : null;
  const friction = (ICE.baseFriction + (ICE.sweptFriction - ICE.baseFriction) * sweeping)
    * wear * wearFrictionScaleAt(wearMap, stone.x, stone.y);
  // Curl grows as the stone slows: lateral acceleration ~ turn / speed, capped.
  // The rotation dial and the wear map bend it further or hold it straighter.
  const curlDamp = 1 - 0.58 * sweeping; // sweeping visibly straightens the line
  const lateral = stone.turn * ICE.curlStrength * clamp(1.7 / (speed + 0.45), 0.06, 2.2)
    * curlDamp * (stone.spinScale || 1) * wearCurlScaleAt(wearMap, stone.x, stone.y);
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  // Perpendicular to travel; turn +1 curls toward +y late in the slide.
  const px = -uy;
  const py = ux;
  stone.vx += (px * lateral - ux * friction) * dt;
  stone.vy += (py * lateral - uy * friction) * dt;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.angle += stone.spin * dt * clamp(speed / 3, 0.25, 1);
  stone.spin *= (1 - 0.06 * dt);
  if (stone.x + SHEET.stoneRadius > SHEET.farHogX) stone.crossedHog = true;
}

// Weight (release speed) needed to stop near a target x on this ice, unswept.
export function speedForDistance(distance, ice) {
  const friction = ICE.baseFriction * (ice ? ice.frictionScale : 1);
  return Math.sqrt(2 * friction * Math.max(1, distance));
}

export function describeWeight(speed) {
  if (speed < 4.6) return 'guard weight';
  if (speed < 5.15) return 'draw weight';
  if (speed < 5.7) return 'firm draw';
  if (speed < 6.4) return 'hack weight';
  if (speed < 7.2) return 'takeout weight';
  return 'peel weight';
}

// Simulate a delivery on a cloned sheet; used by the aim prediction and the AI skip.
// Returns final stone positions plus the delivered stone's path for drawing.
export function simulateDelivery(stones, delivery, ice, collide) {
  const clones = stones.filter((s) => !s.removed).map((s) => ({ ...s, trail: [], brushTrail: [] }));
  const thrown = makeStone(delivery.team, 99);
  deliverStone(thrown, delivery.angle, delivery.speed, delivery.turn, delivery.spin || 1);
  clones.push(thrown);
  const path = [{ x: thrown.x, y: thrown.y }];
  const dt = 1 / 90;
  for (let step = 0; step < 90 * 16; step++) {
    let anyMoving = false;
    for (const stone of clones) {
      if (stone.moving) {
        anyMoving = true;
        const sweep = stone === thrown ? (delivery.sweep || 0) : 0;
        stepStoneOnIce(stone, dt, ice, sweep);
      }
    }
    if (collide) collide(clones, dt);
    if (step % 6 === 0) path.push({ x: thrown.x, y: thrown.y });
    if (!anyMoving) break;
  }
  path.push({ x: thrown.x, y: thrown.y });
  return { stones: clones, thrown, path };
}
