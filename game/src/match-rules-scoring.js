// Match rules: ends, hammer, hog line, free-guard zone, and scoring.
// Only one team scores in an end: every stone closer than the opponent's best.

import { SHEET, distanceToTee, isInHouse, isGuardZone, isOutOfPlay, crossedFarHog } from './rink-geometry.js';

export const TEAMS = [
  { id: 0, name: 'Harbour Reds', short: 'REDS', colour: '#c22e3a', dark: '#7e1a24', light: '#f2b8bc' },
  { id: 1, name: 'Tidewater', short: 'TIDE', colour: '#0e7c86', dark: '#084e55', light: '#a8dde2' },
];

export function scoreEnd(stones) {
  const counting = stones
    .filter((s) => !s.removed && isInHouse(s))
    .map((s) => ({ stone: s, dist: distanceToTee(s) }))
    .sort((a, b) => a.dist - b.dist);
  if (!counting.length) return { team: -1, points: 0, shotStone: null, counting: [] };
  const winningTeam = counting[0].stone.team;
  const opponentBest = counting.find((c) => c.stone.team !== winningTeam);
  const limit = opponentBest ? opponentBest.dist : Infinity;
  const scored = counting.filter((c) => c.stone.team === winningTeam && c.dist < limit);
  return {
    team: winningTeam,
    points: scored.length,
    shotStone: counting[0].stone,
    counting: scored.map((c) => c.stone),
  };
}

export function shotRockTeam(stones) {
  const result = scoreEnd(stones);
  return result.team;
}

// After a delivery settles, apply removals. Returns a list of rule notes for the HUD.
export function applyStoneRemovals(stones, thrown, stonesThrownThisEnd) {
  const notes = [];
  for (const stone of stones) {
    if (stone.removed) continue;
    if (isOutOfPlay(stone)) {
      stone.removed = true;
      stone.moving = false;
      notes.push(`${stone.team === 0 ? 'Red' : 'Teal'} stone out of play`);
    }
  }
  // Hog line: a delivered stone that never crossed and touched nothing comes off.
  if (thrown && !thrown.removed && !crossedFarHog(thrown) && !thrown.touchedStone) {
    thrown.removed = true;
    notes.push('Hogged — short of the far hog line, stone removed');
  }
  return notes;
}

// Free-guard zone: before the fifth stone of the end, an opponent guard may not
// be removed from play; if it is, it is replaced and the thrown stone comes off.
export function checkFreeGuardViolation(before, after, thrownTeam, stonesThrownThisEnd) {
  if (stonesThrownThisEnd > 4) return null;
  for (const snapshot of before) {
    if (snapshot.team === thrownTeam || !snapshot.guard) continue;
    const now = after.find((s) => s.id === snapshot.id);
    if (now && now.removed) {
      return { guardId: snapshot.id, restoreX: snapshot.x, restoreY: snapshot.y };
    }
  }
  return null;
}

export function snapshotGuards(stones) {
  return stones.filter((s) => !s.removed).map((s) => ({
    id: s.id, team: s.team, x: s.x, y: s.y, guard: isGuardZone(s),
  }));
}

export function nextHammer(scoringTeam, currentHammer) {
  // Blank end: hammer stays. Otherwise the team that did not score gets hammer.
  if (scoringTeam === -1) return currentHammer;
  return scoringTeam === 0 ? 1 : 0;
}

export function stonesRemaining(stonesThrownByTeam) {
  return 8 - stonesThrownByTeam;
}

export function endLabel(end, totalEnds) {
  if (end > totalEnds) return 'EXTRA END';
  if (end === totalEnds) return `END ${end} · FINAL`;
  return `END ${end} OF ${totalEnds}`;
}

export { SHEET };
