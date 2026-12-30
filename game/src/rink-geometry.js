// Rink geometry: one harbour sheet in metres, hack on the left, house on the right.
// The broadcast camera foreshortens the sheet so the whole end fits a desktop screen:
// x is compressed, y is stretched, stones are drawn as true circles in screen space.

export const SHEET = {
  hackX: 0,            // delivery hack
  nearHogX: 5.0,       // hog line nearest the hack
  farHogX: 20.6,       // hog line nearest the house: a stone must cross it to stay
  teeX: 27.0,          // centre of the house (a harbour rink runs a touch short)
  backLineX: 28.83,    // stones fully past this are out
  sheetLeftX: -3.4,
  sheetRightX: 31.6,
  halfWidth: 3.35,     // sidelines at y = +/- halfWidth
  houseRadius: 2.05,   // 12-foot ring, slightly generous for readability
  eightFoot: 1.37,
  fourFoot: 0.69,
  button: 0.24,
  stoneRadius: 0.31,   // granite, exaggerated a touch so takeouts read clearly
};

export const VIEW = {
  width: 1280,
  height: 720,
  sheetTop: 118,
  sheetBottom: 592,
  sheetLeft: 36,
  sheetRight: 1244,
};

const scaleX = (VIEW.sheetRight - VIEW.sheetLeft) / (SHEET.sheetRightX - SHEET.sheetLeftX);
const scaleY = (VIEW.sheetBottom - VIEW.sheetTop) / (SHEET.halfWidth * 2 + 0.7);
const originX = VIEW.sheetLeft - SHEET.sheetLeftX * scaleX;
const originY = (VIEW.sheetTop + VIEW.sheetBottom) / 2;

export function worldToScreen(x, y) {
  return { x: originX + x * scaleX, y: originY + y * scaleY };
}

export function screenToWorld(px, py) {
  return { x: (px - originX) / scaleX, y: (py - originY) / scaleY };
}

export function metresToPixelsX(metres) { return metres * scaleX; }
export function metresToPixelsY(metres) { return metres * scaleY; }

export function distanceToTee(stone) {
  return Math.hypot(stone.x - SHEET.teeX, stone.y);
}

export function isInHouse(stone) {
  return distanceToTee(stone) <= SHEET.houseRadius + SHEET.stoneRadius;
}

export function isGuardZone(stone) {
  // Free-guard zone: between the far hog line and the tee line, outside the house.
  return stone.x > SHEET.farHogX && stone.x < SHEET.teeX && !isInHouse(stone)
    && Math.abs(stone.y) < SHEET.halfWidth;
}

export function isOutOfPlay(stone) {
  if (Math.abs(stone.y) > SHEET.halfWidth + SHEET.stoneRadius) return true;
  if (stone.x - SHEET.stoneRadius > SHEET.backLineX) return true;
  if (stone.x < SHEET.hackX - 1.5) return true;
  return false;
}

export function crossedFarHog(stone) {
  return stone.x + SHEET.stoneRadius > SHEET.farHogX;
}

// Deterministic seeded random so staged scenes and ice texture never change between loads.
export function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function lerp(a, b, t) { return a + (b - a) * t; }
