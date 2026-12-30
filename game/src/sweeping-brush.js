// Sweeping: two sweepers work the brush in front of the stone. Hard sweeping
// polishes the pebble, so the stone carries farther and holds its line; the
// polished lane stays visible on the ice as a brush trail. Arms tire.

import { clamp } from './rink-geometry.js';

export function makeSweepTeam() {
  return { stamina: 1, effort: 0, strokePhase: 0, calls: 0 };
}

// effortTarget is 0 (brushes up) or 1 (sweeping hard). Returns actual effort.
export function updateSweeping(sweepTeam, effortTarget, dt) {
  const drain = effortTarget > 0 ? 0.16 : -0.11;
  sweepTeam.stamina = clamp(sweepTeam.stamina - drain * dt, 0.12, 1);
  const ceiling = 0.35 + 0.65 * sweepTeam.stamina;
  const target = effortTarget * ceiling;
  sweepTeam.effort += (target - sweepTeam.effort) * Math.min(1, dt * 7);
  if (sweepTeam.effort > 0.08) sweepTeam.strokePhase += dt * (6 + sweepTeam.effort * 7);
  return sweepTeam.effort;
}

export function recordBrushTrail(stone, effort) {
  if (effort < 0.12) return;
  const last = stone.brushTrail[stone.brushTrail.length - 1];
  if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 0.34) {
    stone.brushTrail.push({ x: stone.x, y: stone.y, effort });
    if (stone.brushTrail.length > 220) stone.brushTrail.shift();
  }
}

export function recordStoneTrack(stone) {
  const last = stone.trail[stone.trail.length - 1];
  if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 0.3) {
    stone.trail.push({ x: stone.x, y: stone.y });
    if (stone.trail.length > 260) stone.trail.shift();
  }
}

export function sweepCall(effort, speed) {
  if (effort > 0.75) return 'HARD! HARD! HARD!';
  if (effort > 0.4) return 'Sweep! Sweep!';
  if (effort > 0.12) return 'Clean it…';
  return speed > 2 ? 'Whoa — off!' : '';
}
