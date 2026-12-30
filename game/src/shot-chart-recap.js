// Shot chart and weight feedback: where every stone of the end finished,
// and an honest word on the last delivery — how far from the called target,
// heavy or light, wide or narrow. The skip learns from the chart.

import { SHEET } from './rink-geometry.js';

export function makeShotChart() {
  return { ends: [], current: [] };
}

export function recordChartStone(chart, thrown, call) {
  if (!thrown) return chart;
  chart.current.push({
    team: thrown.team,
    number: thrown.number,
    call,
    x: thrown.x,
    y: thrown.y,
    removed: Boolean(thrown.removed),
    distanceToTee: Math.hypot(thrown.x - SHEET.teeX, thrown.y),
  });
  return chart;
}

export function closeChartEnd(chart) {
  chart.ends.push(chart.current);
  chart.current = [];
  return chart;
}

export function shotChartPoints(chart) {
  return chart.current.filter((point) => !point.removed && point.x > SHEET.farHogX - 1);
}

// Weight and line verdict against the skip's called target.
export function weightLineFeedback(thrown, targetX, targetY, call) {
  if (!thrown || thrown.removed) {
    return { grade: 'missed', text: 'Stone removed — the call never had a chance.' };
  }
  const along = thrown.x - targetX;   // + heavy (long), - light (short)
  const across = thrown.y - targetY;  // + wide one way, - the other
  const total = Math.hypot(along, across);
  const metres = (value) => `${Math.abs(value).toFixed(2)} m`;
  if (total <= 0.32) {
    return { grade: 'perfect', text: `Perfect ${call} — within ${metres(total)} of the broom.` };
  }
  if (total <= 0.8) {
    const weightWord = Math.abs(along) < 0.25 ? 'weight spot on'
      : along > 0 ? `${metres(along)} heavy` : `${metres(along)} light`;
    return { grade: 'close', text: `Close: ${weightWord}, ${metres(total)} from the call.` };
  }
  const weightWord = along > 0.45 ? 'Heavy through the house'
    : along < -0.45 ? 'Light — never reached the call'
    : 'Weight fine, line missed';
  const lineWord = Math.abs(across) > 0.8 ? ` and ${metres(across)} wide of the broom` : '';
  return { grade: 'off', text: `${weightWord}${lineWord}.` };
}

export function chartSummaryLine(chart) {
  const points = shotChartPoints(chart);
  if (!points.length) return 'No stones charted yet this end.';
  const inHouse = points.filter((p) => p.distanceToTee <= SHEET.houseRadius).length;
  const guards = points.filter((p) => p.distanceToTee > SHEET.houseRadius && p.x < SHEET.teeX).length;
  return `Shot chart: ${points.length} stones live · ${inHouse} in the house · ${guards} guards up`;
}
