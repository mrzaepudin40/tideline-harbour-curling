// The ice wear map: a living sheet. Sweeping polishes a glossy lane into
// the pebble and later stones run faster and straighter through it, while
// traffic — stones sliding, colliding, resting — roughens the surface and
// makes the next stone grip and curl earlier. The map is drawn on the ice
// (pale polished lanes, dull rough patches) and read by the physics, so
// the sheet a skip inherits in the eighth end is one both teams wrote.

import { SHEET, worldToScreen, clamp } from './rink-geometry.js';

export const WEAR_COLS = 68;   // half-metre cells along the sheet
export const WEAR_ROWS = 15;   // half-metre cells across the sheet
const CELL = 0.5;

export function makeIceWearMap() {
  return {
    cells: new Array(WEAR_COLS * WEAR_ROWS).fill(0), // + polished, - rough
    polishedMetres: 0,
    roughMetres: 0,
  };
}

function cellIndex(x, y) {
  const col = Math.floor((x - SHEET.sheetLeftX) / CELL);
  const row = Math.floor((y + SHEET.halfWidth + 0.4) / CELL);
  if (col < 0 || col >= WEAR_COLS || row < 0 || row >= WEAR_ROWS) return -1;
  return row * WEAR_COLS + col;
}

// Brushes at work: polish this cell and its neighbours, strongest in the
// middle of the lane the sweepers are actually covering.
export function polishLaneWithBrushes(wear, x, y, effort) {
  if (!wear || effort <= 0) return wear;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const index = cellIndex(x + dx * CELL, y + dy * CELL);
      if (index < 0) continue;
      const falloff = dx === 0 && dy === 0 ? 1 : 0.45;
      wear.cells[index] = clamp(wear.cells[index] + effort * 0.16 * falloff, -1, 1);
    }
  }
  wear.polishedMetres += effort * 0.05;
  return wear;
}

// Granite traffic: every sliding stone scuffs the pebble a little, and a
// collision gouges it. Rough ice grips — more friction, earlier curl.
export function roughenIceWithTraffic(wear, x, y, strength = 1) {
  if (!wear) return wear;
  const index = cellIndex(x, y);
  if (index >= 0) wear.cells[index] = clamp(wear.cells[index] - 0.05 * strength, -1, 1);
  wear.roughMetres += 0.02 * strength;
  return wear;
}

export function wearValueAt(wear, x, y) {
  if (!wear) return 0;
  const index = cellIndex(x, y);
  return index < 0 ? 0 : wear.cells[index];
}

// Polished lane: up to 13% less friction. Rough patch: up to 9% more.
export function wearFrictionScaleAt(wear, x, y) {
  const value = wearValueAt(wear, x, y);
  return value >= 0 ? 1 - value * 0.13 : 1 - value * 0.09;
}

// Polished ice also holds a straighter line; rough ice bites and curls.
export function wearCurlScaleAt(wear, x, y) {
  const value = wearValueAt(wear, x, y);
  return value >= 0 ? 1 - value * 0.22 : 1 - value * 0.16;
}

// Between ends the ice crew floods and re-pebbles: most of the wear goes,
// a ghost of the polished lanes stays for the next end to read.
export function decayWearForNewEnd(wear) {
  if (!wear) return wear;
  wear.cells = wear.cells.map((value) => value * 0.35);
  return wear;
}

export function wearSummaryLine(wear) {
  if (!wear) return 'Fresh sheet, no lanes written yet.';
  const polished = wear.cells.filter((value) => value > 0.16).length;
  const rough = wear.cells.filter((value) => value < -0.16).length;
  if (polished === 0 && rough === 0) return 'Ice still honest — no lane has taken hold.';
  return `Ice map: ${polished} polished cells run quick and straight · ${rough} rough cells grip and curl.`;
}

// Draw the map on the sheet: glossy pale lanes where brushes have worked,
// dull blue-grey scuffs where granite traffic has torn the pebble.
export function drawIceWearMap(ctx, wear) {
  if (!wear) return;
  for (let row = 0; row < WEAR_ROWS; row++) {
    for (let col = 0; col < WEAR_COLS; col++) {
      const value = wear.cells[row * WEAR_COLS + col];
      if (Math.abs(value) < 0.14) continue;
      const x = SHEET.sheetLeftX + col * CELL;
      const y = -SHEET.halfWidth - 0.4 + row * CELL;
      const a = worldToScreen(x, y);
      const b = worldToScreen(x + CELL, y + CELL);
      ctx.fillStyle = value > 0
        ? `rgba(255,255,255,${Math.min(0.20, value * 0.22)})`
        : `rgba(90,120,145,${Math.min(0.2, -value * 0.22)})`;
      ctx.beginPath();
      ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2,
        Math.abs(b.x - a.x) * 0.72, Math.abs(b.y - a.y) * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      if (value > 0.55) {
        // A gloss streak down the middle of a well-polished lane.
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(a.x, (a.y + b.y) / 2);
        ctx.lineTo(b.x, (a.y + b.y) / 2);
        ctx.stroke();
      }
    }
  }
}
