// The harbour commentary box: one line at a time under the scoreboard,
// calling the end the way a skip reads it — who sits shot, who needs the
// deuce, when the blank is worth more than the single.

import { SHEET } from './rink-geometry.js';
import { TEAMS, scoreEnd } from './match-rules-scoring.js';

export function endPlanForSkip(context) {
  // context: {scoreDiff, endsLeft, hasHammer, stonesLeft}
  const { scoreDiff, endsLeft, hasHammer } = context;
  if (endsLeft === 0 && scoreDiff < 0 && hasHammer) return 'must-score-two';
  if (endsLeft === 0 && scoreDiff < 0) return 'steal-or-bust';
  if (endsLeft === 0 && scoreDiff > 0) return 'run-them-out';
  if (hasHammer && scoreDiff >= 0 && endsLeft >= 2) return 'blank-or-deuce';
  if (!hasHammer && scoreDiff > 0) return 'force-the-single';
  if (!hasHammer && scoreDiff < 0) return 'steal-pressure';
  return 'build-the-end';
}

export const END_PLAN_LABELS = {
  'must-score-two': 'Needs two with hammer',
  'steal-or-bust': 'Must steal to survive',
  'run-them-out': 'Protect lead, peel all',
  'blank-or-deuce': 'Blank or deuce',
  'force-the-single': 'Force the single',
  'steal-pressure': 'Steal pressure: bury one',
  'build-the-end': 'Build: guard, then draw',
};

export function commentaryForPosition(state) {
  const live = state.stones.filter((s) => !s.removed);
  const counting = scoreEnd(live);
  const stonesLeft = 16 - state.thrownThisEnd;
  const endsLeft = state.totalEnds - state.end;
  const plan = endPlanForSkip({
    scoreDiff: state.score[0] - state.score[1],
    endsLeft,
    hasHammer: state.hammer === 0,
    stonesLeft,
  });
  const sitting = counting.team === -1
    ? 'House empty'
    : `${TEAMS[counting.team].short} sitting ${counting.points}`;
  const hammerText = `${TEAMS[state.hammer].short} hold the hammer`;
  return `${sitting} · ${hammerText} · ${END_PLAN_LABELS[plan]}`;
}

export function commentaryForShotResult(thrown, notes, counting) {
  if (notes && notes.length) return notes[0];
  if (!thrown || thrown.removed) return 'That one slides through — no score for the effort.';
  const dist = Math.hypot(thrown.x - SHEET.teeX, thrown.y);
  if (counting.shotStone && counting.shotStone.id === thrown.id) {
    return dist < 0.35 ? 'Right on the button! The harbour roars.' : 'Shot rock — buried and counting.';
  }
  if (dist <= SHEET.houseRadius) return 'In the house and counting pressure builds.';
  if (thrown.x > SHEET.farHogX && thrown.x < SHEET.teeX - SHEET.houseRadius) {
    return 'Guard up in front of the house — the port is covered.';
  }
  return 'Heavy through the house — weight was the story there.';
}

export function tickerLinesForVenue(venueName, opponentName) {
  return [
    `${venueName} · Harbour Reds vs ${opponentName}`,
    'Free-guard zone in force until the fifth stone',
    'Sweep in rhythm: tap Space on the beat for a perfect stroke',
    'Hammer throws last — blank ends keep it',
  ];
}
