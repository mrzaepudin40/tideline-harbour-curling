// The match report card: when the harbour bell rings, the whole match is
// read back — end-by-end score, shot percentages by call, the turning
// point end, tactics promises kept, and the play-by-play's best lines.
// A skip learns more from one honest report than from ten quiet wins.

import { TEAMS } from './match-rules-scoring.js';

export function shotPercentagesByCall(chart) {
  const byCall = {};
  const all = [...(chart ? chart.ends.flat() : []), ...(chart ? chart.current : [])];
  for (const point of all) {
    if (point.team !== 0) continue;
    const entry = byCall[point.call] || { thrown: 0, made: 0 };
    entry.thrown += 1;
    const made = !point.removed && (point.call === 'guard'
      ? point.x > 20.6 && point.x < 25.4
      : point.call === 'peel' || point.call === 'takeout'
        ? point.distanceToTee <= 2.4
        : point.distanceToTee <= 2.05);
    if (made) entry.made += 1;
    byCall[point.call] = entry;
  }
  return Object.entries(byCall).map(([call, entry]) => ({
    call,
    thrown: entry.thrown,
    made: entry.made,
    percent: entry.thrown ? Math.round((entry.made / entry.thrown) * 100) : 0,
  })).sort((a, b) => b.thrown - a.thrown);
}

export function turningPointEnd(endScores) {
  let best = null;
  let running = [0, 0];
  (endScores || []).forEach((scores, index) => {
    if (!scores) return;
    const before = running[0] - running[1];
    running = [running[0] + scores[0], running[1] + scores[1]];
    const swing = Math.abs((running[0] - running[1]) - before);
    const leadChange = Math.sign(before) !== 0 && Math.sign(running[0] - running[1]) === -Math.sign(before);
    const weight = swing + (leadChange ? 2 : 0);
    if (swing > 0 && (!best || weight > best.weight)) {
      best = {
        end: index + 1,
        weight,
        text: `Turning point: end ${index + 1} — ${scores[0] > scores[1] ? TEAMS[0].name : TEAMS[1].name}`
          + ` scored ${Math.max(scores[0], scores[1])}, ${running[0]}–${running[1]}`
          + `${leadChange ? ', and the lead changed hands' : ''}.`,
      };
    }
  });
  return best;
}

export function buildMatchReport(state) {
  const percentages = shotPercentagesByCall(state.chart);
  const overall = percentages.reduce(
    (sum, row) => ({ thrown: sum.thrown + row.thrown, made: sum.made + row.made }),
    { thrown: 0, made: 0 });
  const overallPercent = overall.thrown ? Math.round((overall.made / overall.thrown) * 100) : 0;
  const turning = turningPointEnd(state.endScores);
  const lines = [
    `Final: Harbour Reds ${state.score[0]} — ${state.score[1]} ${state.opponentName}`,
    `Reds shot-making: ${overallPercent}% (${overall.made}/${overall.thrown} called shots made)`,
    ...percentages.slice(0, 3).map((row) =>
      `${row.call[0].toUpperCase()}${row.call.slice(1)}s: ${row.percent}% (${row.made}/${row.thrown})`),
  ];
  if (turning) lines.push(turning.text);
  if (state.tacticsKept) {
    lines.push(`Tactics promises kept: ${state.tacticsKept} of ${state.tacticsChosen || state.tacticsKept} ends.`);
  }
  if (state.stats && state.stats.perfectSweeps) {
    lines.push(`Perfect brush strokes: ${state.stats.perfectSweeps} — the sweepers earned their supper.`);
  }
  return { lines, percentages, overallPercent, turningPoint: turning };
}

export function matchReportHeadline(state) {
  const won = state.score[0] > state.score[1];
  const margin = Math.abs(state.score[0] - state.score[1]);
  if (won && margin >= 4) return 'A harbour rout — the bell rings early.';
  if (won) return 'Reds take it — the lanterns approve.';
  if (margin === 1) return 'One stone in it. The harbour holds its breath.';
  return `${state.opponentName} take the honours this time.`;
}
