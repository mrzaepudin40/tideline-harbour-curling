// Stone-on-stone collisions: equal granite masses, near-elastic contact.
// A square hit transfers almost all momentum (the takeout); a thin clip
// deflects the shooter and nudges the struck stone (the raise, the freeze).

import { SHEET } from './rink-geometry.js';

const RESTITUTION = 0.94;
const MIN_DIAMETER = SHEET.stoneRadius * 2;

export function collideStones(stones, onImpact) {
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (a.removed) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (b.removed) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy;
      if (distSq >= MIN_DIAMETER * MIN_DIAMETER || distSq === 0) continue;
      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const ny = dy / dist;
      // Separate the overlap so stones never interpenetrate.
      const overlap = (MIN_DIAMETER - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const relativeAlongNormal = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (relativeAlongNormal <= 0) continue;
      const impulse = relativeAlongNormal * (1 + RESTITUTION) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      // A struck stone keeps a whisper of the shooter's rotation.
      b.turn = a.turn;
      b.spin = a.spin * 0.35;
      a.spin *= 0.55;
      if (Math.hypot(a.vx, a.vy) > 0.05) a.moving = true;
      if (Math.hypot(b.vx, b.vy) > 0.05) b.moving = true;
      a.touchedStone = true;
      b.touchedStone = true;
      if (onImpact) onImpact(a, b, relativeAlongNormal);
    }
  }
}

export function anyStoneMoving(stones) {
  return stones.some((s) => s.moving && !s.removed);
}

export function settleStones(stones) {
  for (const stone of stones) {
    if (Math.hypot(stone.vx, stone.vy) < 0.05) {
      stone.vx = 0; stone.vy = 0; stone.moving = false;
    }
  }
}
