// The AI skip: reads the house, calls a shot the way a skip does — guard the
// shot rock, peel their guard, freeze on their counter, blank for hammer —
// then proves the call by simulating candidate deliveries on a cloned sheet
// and picking the line whose resulting position scores best.

import { SHEET, distanceToTee, isInHouse, isGuardZone, clamp } from './rink-geometry.js';
import { simulateDelivery, speedForDistance } from './ice-physics-curl.js';
import { collideStones } from './stone-collisions.js';
import { scoreEnd } from './match-rules-scoring.js';
import { endPlanForSkip } from './commentary-ticker.js';

export { endPlanForSkip };

export const SHOT_CALLS = [
  { id: 'draw', label: 'DRAW', hint: 'Slide into the house and sit' },
  { id: 'guard', label: 'GUARD', hint: 'Stop in front of the house' },
  { id: 'takeout', label: 'TAKEOUT', hint: 'Remove their stone, stay in' },
  { id: 'freeze', label: 'FREEZE', hint: 'Rest against their shot rock' },
  { id: 'peel', label: 'PEEL', hint: 'Blast the guard, roll out' },
];

// Position value from one team's point of view. Shot rock and counters are
// gold; guards in front of your counters protect them; exposed shot rock
// with stones behind it is a liability when the opponent holds hammer.
export function evaluatePosition(stones, team, context) {
  const live = stones.filter((s) => !s.removed && Math.abs(s.y) <= SHEET.halfWidth + 0.3
    && s.x - SHEET.stoneRadius <= SHEET.backLineX && s.x > SHEET.farHogX - 0.4);
  const result = scoreEnd(live);
  let value = 0;
  if (result.team === team) value += 3.2 + result.points * 1.55;
  else if (result.team !== -1) value -= 3.2 + result.points * 1.55;
  for (const stone of live) {
    const dist = distanceToTee(stone);
    const mine = stone.team === team;
    if (isInHouse(stone)) {
      const closeness = clamp(1 - dist / (SHEET.houseRadius + 0.3), 0, 1);
      value += (mine ? 1 : -1) * (0.55 + closeness * 1.5);
      // A stone buried behind a guard is hard to remove.
      const guarded = live.some((g) => g.team === stone.team && isGuardZone(g)
        && Math.abs(g.y - stone.y) < 0.75 && g.x < stone.x);
      if (guarded) value += mine ? 0.85 : -0.85;
    } else if (isGuardZone(stone)) {
      const centreGuard = clamp(1 - Math.abs(stone.y) / 1.6, 0, 1);
      value += (mine ? 1 : -1) * (0.35 + centreGuard * 0.75);
    }
  }
  if (context && context.lastStoneOfEnd) {
    // With the hammer's last stone, two or more is the prize; blanking keeps it.
    if (context.hasHammer && result.team === -1) value += 1.1;
    if (context.hasHammer && result.team === team && result.points === 1) value -= 0.7;
  }
  if (context && context.plan) {
    // The end plan bends the valuation: a blank is gold with hammer and a
    // lead, a steal is everything without it, and late in a won match the
    // empty house beats any counter left standing.
    const plan = context.plan;
    if (plan === 'blank-or-deuce') {
      if (result.team === -1) value += 1.5;
      if (result.team === team && result.points >= 2) value += 1.2;
      if (result.team === team && result.points === 1) value -= 0.9;
    } else if (plan === 'force-the-single') {
      if (result.team !== team && result.team !== -1 && result.points === 1) value += 0.9;
      if (result.team === team) value += 1.3; // a steal is even better
    } else if (plan === 'steal-pressure' || plan === 'steal-or-bust') {
      if (result.team === team) value += 1.6;
      if (result.team === -1) value -= 0.6;
    } else if (plan === 'run-them-out') {
      if (result.team === -1) value += 1.4;
      value -= live.filter((s) => s.team !== team && isInHouse(s)).length * 0.5;
    } else if (plan === 'must-score-two') {
      if (result.team === team && result.points >= 2) value += 2.2;
      if (result.team === team && result.points === 1) value -= 1.4;
    }
  }
  return value;
}

function aimAngleAt(targetX, targetY, curlAllowance) {
  // Aim wide of the target; the curl brings the stone back onto the line.
  return Math.atan2(targetY + curlAllowance, targetX - SHEET.hackX);
}

export function candidateDeliveries(stones, team, ice) {
  const live = stones.filter((s) => !s.removed);
  const opponents = live.filter((s) => s.team !== team);
  const candidates = [];
  const add = (call, angle, speed, turn, label) => candidates.push({ call, angle, speed, turn, label, team });
  // Draws to the button, the four-foot edges, and behind cover.
  const drawSpots = [
    [SHEET.teeX, 0], [SHEET.teeX - 0.55, 0.45], [SHEET.teeX - 0.55, -0.45],
    [SHEET.teeX + 0.7, 0.35], [SHEET.teeX + 0.7, -0.35], [SHEET.teeX - 1.15, 0],
    [SHEET.teeX - 0.3, 0.95], [SHEET.teeX - 0.3, -0.95],
    [SHEET.teeX + 1.15, 0.75], [SHEET.teeX + 1.15, -0.75],
    [SHEET.teeX - 1.5, 0.6], [SHEET.teeX - 1.5, -0.6],
  ];
  for (const [tx, ty] of drawSpots) {
    for (const turn of [1, -1]) {
      add('draw', aimAngleAt(tx, ty, -turn * 0.95), speedForDistance(tx - SHEET.hackX, ice), turn,
        `Draw to ${ty === 0 ? 'the button' : 'the four-foot'}`);
    }
  }
  // Guards: centre and corner, protecting the house mouth.
  for (const gy of [0, 0.55, -0.55, 0.85, -0.85, 1.25, -1.25, 1.6, -1.6]) {
    for (const turn of [1, -1]) {
      const gx = SHEET.farHogX + 1.9;
      add('guard', aimAngleAt(gx, gy, -turn * 0.7), speedForDistance(gx - SHEET.hackX, ice) * 0.995, turn,
        gy === 0 ? 'Centre guard' : 'Corner guard');
      // Tight guard, closer to the house mouth, for burying a counter.
      const tightX = SHEET.farHogX + 2.9;
      add('guard', aimAngleAt(tightX, gy * 0.8, -turn * 0.8),
        speedForDistance(tightX - SHEET.hackX, ice) * 0.995, turn, 'Tight guard');
    }
  }
  // Raises: drive our own guard into the house for shot.
  for (const own of live.filter((s) => s.team === team && isGuardZone(s))) {
    for (const turn of [1, -1]) {
      add('takeout', aimAngleAt(own.x, own.y, -turn * 0.45),
        speedForDistance(own.x - SHEET.hackX, ice) * 1.18, turn, 'Raise our guard in');
    }
  }
  // Takeouts, freezes and peels on every opponent stone that matters.
  for (const target of opponents) {
    if (target.x < SHEET.farHogX) continue;
    for (const turn of [1, -1]) {
      const dist = target.x - SHEET.hackX;
      add('takeout', aimAngleAt(target.x, target.y, -turn * 0.55),
        speedForDistance(dist, ice) * 1.24, turn, 'Takeout, shooter stays');
      add('peel', aimAngleAt(target.x, target.y, -turn * 0.4),
        speedForDistance(dist, ice) * 1.42, turn, 'Peel it out');
      if (isInHouse(target)) {
        add('freeze', aimAngleAt(target.x - 0.62, target.y, -turn * 0.9),
          speedForDistance(dist - 0.62, ice) * 1.005, turn, 'Freeze on shot rock');
        add('draw', aimAngleAt(target.x + 0.75, target.y * 0.6, -turn * 0.95),
          speedForDistance(dist + 0.75, ice), turn, 'Draw behind their stone');
      }
    }
  }
  return candidates;
}

// Choose the delivery: simulate every candidate, keep the best resulting
// position, then add execution error scaled by difficulty (club skips miss).
export function chooseAiDelivery(stones, team, ice, difficulty, context, rng) {
  const candidates = candidateDeliveries(stones, team, ice);
  let best = null;
  for (const candidate of candidates) {
    const sim = simulateDelivery(stones, candidate, ice, (list) => collideStones(list));
    const value = evaluatePosition(sim.stones, team, context)
      + (candidate.call === 'guard' ? 0.12 : 0);
    if (!best || value > best.value) best = { ...candidate, value };
  }
  const errorScale = [0.011, 0.006, 0.0028][difficulty] ?? 0.006;
  const weightError = [0.085, 0.05, 0.026][difficulty] ?? 0.05;
  best.angle += (rng() * 2 - 1) * errorScale;
  best.speed *= 1 + (rng() * 2 - 1) * weightError;
  best.sweepPlan = rng() < 0.75 ? 0.55 + rng() * 0.45 : 0.15;
  return best;
}

export function skipCallCommentary(delivery, stones, team) {
  const result = scoreEnd(stones.filter((s) => !s.removed));
  const sitting = result.team === team ? 'sitting shot' : result.team === -1 ? 'house empty' : 'chasing';
  return `${delivery.label} — ${sitting}, ${delivery.turn > 0 ? 'in-turn' : 'out-turn'}`;
}

export { distanceToTee };
