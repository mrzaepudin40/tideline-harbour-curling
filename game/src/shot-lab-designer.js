// The Shot Lab: design a house position stone by stone, throw one stone
// at it, and share the puzzle as a short code another skip can type in.
// Six preset puzzles ship with the lab — the buried button, the double
// guard wall, the championship port — and every position you build
// encodes to a code like TL3-R4K2-T9Q1 that rebuilds it exactly.

import { SHEET } from './rink-geometry.js';

export function makeShotLab() {
  return { stones: [], placingTeam: 1, throws: 0, bestGrade: '', presetIndex: 0 };
}

export function labAddStone(lab, team, x, y) {
  if (lab.stones.length >= 15) return lab;
  const clampedX = Math.max(SHEET.farHogX - 2.5, Math.min(SHEET.backLineX, x));
  const clampedY = Math.max(-SHEET.halfWidth, Math.min(SHEET.halfWidth, y));
  const clash = lab.stones.some((s) => Math.hypot(s.x - clampedX, s.y - clampedY) < SHEET.stoneRadius * 1.7);
  if (!clash) lab.stones.push({ team, x: clampedX, y: clampedY });
  return lab;
}

export function labRemoveLastStone(lab) {
  lab.stones.pop();
  return lab;
}

export function labClearPosition(lab) {
  lab.stones = [];
  return lab;
}

export function labLoadPreset(lab, index) {
  const presets = labPresetPositions();
  lab.presetIndex = ((index % presets.length) + presets.length) % presets.length;
  lab.stones = presets[lab.presetIndex].stones.map((s) => ({ ...s }));
  return presets[lab.presetIndex];
}

export function labPresetPositions() {
  const tee = SHEET.teeX;
  const hog = SHEET.farHogX;
  const stone = (team, x, y) => ({ team, x, y });
  return [
    {
      name: 'The Buried Button', task: 'Draw around the guard and sit shot',
      stones: [stone(1, hog + 1.9, -0.3), stone(1, tee - 0.35, 0.3), stone(0, tee + 0.95, -0.8)],
    },
    {
      name: 'Double Guard Wall', task: 'Thread the port or freeze on shot rock',
      stones: [stone(1, hog + 1.8, 0.8), stone(1, hog + 1.8, -0.8), stone(1, tee - 0.2, 0.1), stone(0, tee + 0.8, 0.7)],
    },
    {
      name: 'Raise for the Win', task: 'Drive your guard in for the deuce',
      stones: [stone(0, hog + 2.4, 0.1), stone(1, tee - 0.45, -0.2), stone(0, tee + 0.75, 0.65)],
    },
    {
      name: 'The Championship Port', task: 'Last stone: sit shot through the port',
      stones: [stone(1, hog + 1.8, -0.75), stone(1, tee - 0.55, 0.55), stone(1, tee + 0.5, -0.6), stone(0, tee + 1.0, 0.9)],
    },
    {
      name: 'Freeze or Fall', task: 'Freeze on their counter, nothing else counts',
      stones: [stone(1, tee - 0.15, -0.2), stone(1, tee - 1.1, 0.8), stone(0, hog + 2.0, 1.1)],
    },
    {
      name: 'Clear the House', task: 'Peel both counters and blank the end',
      stones: [stone(1, tee - 0.5, 0.45), stone(1, tee + 0.35, -0.5), stone(1, hog + 1.9, 0)],
    },
  ];
}

// Position code: TL3- then one chunk per stone — team letter plus x and y
// in decimetres as base-36, so a whole puzzle fits on a scorecard.
export function encodeShotLab(lab) {
  const chunks = lab.stones.map((stone) => {
    const xCode = Math.round((stone.x - (SHEET.farHogX - 2.5)) * 10).toString(36).toUpperCase().padStart(2, '0');
    const yCode = Math.round((stone.y + SHEET.halfWidth) * 10).toString(36).toUpperCase().padStart(2, '0');
    return `${stone.team === 0 ? 'R' : 'T'}${xCode}${yCode}`;
  });
  return `TL3-${chunks.join('-') || 'EMPTY'}`;
}

export function decodeShotLab(code) {
  const lab = makeShotLab();
  const body = String(code || '').trim().toUpperCase().replace(/^TL3-/, '');
  if (!body || body === 'EMPTY') return lab;
  for (const chunk of body.split('-')) {
    if (!/^[RT][0-9A-Z]{4}$/.test(chunk)) continue;
    const team = chunk[0] === 'R' ? 0 : 1;
    const x = SHEET.farHogX - 2.5 + parseInt(chunk.slice(1, 3), 36) / 10;
    const y = parseInt(chunk.slice(3, 5), 36) / 10 - SHEET.halfWidth;
    labAddStone(lab, team, x, y);
  }
  return lab;
}

// Grade the lab throw: shot rock is the puzzle solved, counting is close,
// in the house is a start, anything else sends you back to the bench.
export function gradeLabThrow(countingTeam, thrownDistanceToTee, thrownRemoved) {
  if (thrownRemoved) return { grade: 'gone', text: 'Stone removed — the lab keeps its secret.' };
  if (countingTeam === 0 && thrownDistanceToTee <= 0.45) {
    return { grade: 'solved', text: '🧪 Puzzle solved — shot rock, right where it had to be.' };
  }
  if (countingTeam === 0) return { grade: 'counting', text: 'Counting! The lab approves of this line.' };
  if (thrownDistanceToTee <= SHEET.houseRadius) {
    return { grade: 'house', text: 'In the house, but not shot. Adjust the weight.' };
  }
  return { grade: 'missed', text: 'Not this time — redesign, or throw it again.' };
}

export function labSummaryLine(lab) {
  const reds = lab.stones.filter((s) => s.team === 0).length;
  const teals = lab.stones.length - reds;
  return `Shot Lab: ${reds} red · ${teals} teal · code ${encodeShotLab(lab)}`;
}
