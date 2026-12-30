// Rendering the harbour sheet: dawn water and moored boats around a boarded
// rink, pebbled ice with skate scratches and frost, painted house rings worn
// by a season of stones, lantern posts glowing through harbour mist.
// The static scene is pre-rendered once; trails and stones draw over it.

import { SHEET, VIEW, worldToScreen, metresToPixelsX, metresToPixelsY, seededRandom } from './rink-geometry.js';

let backdrop = null;

export function drawHarbourBackdrop(ctx, state) {
  if (!backdrop) backdrop = paintStaticScene();
  ctx.drawImage(backdrop, 0, 0);
  drawDriftingMist(ctx, state.time);
  drawLanternGlow(ctx, state.time);
}

function paintStaticScene() {
  const canvas = document.createElement('canvas');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  const rng = seededRandom(20261230);
  paintHarbourWater(ctx, rng);
  paintMooredBoats(ctx, rng);
  paintWoodenBoards(ctx, rng);
  paintIceSurface(ctx, rng);
  paintHouseRings(ctx, rng);
  paintSheetLines(ctx);
  paintCratesAndBarrels(ctx, rng);
  return canvas;
}

function paintHarbourWater(ctx, rng) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#10262f');
  gradient.addColorStop(0.45, '#173845');
  gradient.addColorStop(1, '#0c2029');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Dawn light streaks on dark water.
  for (let i = 0; i < 260; i++) {
    const x = rng() * VIEW.width;
    const y = rng() * VIEW.height;
    const len = 8 + rng() * 46;
    ctx.strokeStyle = `rgba(${190 + rng() * 50},${150 + rng() * 40},90,${0.03 + rng() * 0.09})`;
    ctx.lineWidth = 1 + rng() * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rng() - 0.5) * 3);
    ctx.stroke();
  }
}

function paintMooredBoats(ctx, rng) {
  const boats = [
    { x: 120, y: 96, len: 150, hue: '#274b57', flip: 1 },
    { x: 520, y: 88, len: 190, hue: '#31525a', flip: -1 },
    { x: 980, y: 94, len: 165, hue: '#243f4d', flip: 1 },
    { x: 300, y: 632, len: 175, hue: '#2b4854', flip: -1 },
    { x: 820, y: 640, len: 200, hue: '#274b57', flip: 1 },
  ];
  for (const boat of boats) {
    ctx.save();
    ctx.translate(boat.x, boat.y);
    ctx.scale(boat.flip, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(4, 10, boat.len / 2, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = boat.hue;
    ctx.beginPath();
    ctx.moveTo(-boat.len / 2, 0);
    ctx.quadraticCurveTo(-boat.len / 4, 16, boat.len / 4, 14);
    ctx.quadraticCurveTo(boat.len / 2, 8, boat.len / 2 + 16, -4);
    ctx.quadraticCurveTo(0, -13, -boat.len / 2, 0);
    ctx.fill();
    ctx.fillStyle = '#e8ddc8';
    ctx.fillRect(-boat.len / 5, -11, boat.len / 3.2, 12);
    ctx.fillStyle = '#8a4a3a';
    ctx.fillRect(-boat.len / 5, -15, boat.len / 3.2, 5);
    ctx.strokeStyle = 'rgba(230,220,200,0.75)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(boat.len / 5, 0);
    ctx.lineTo(boat.len / 5, -52);
    ctx.stroke();
    ctx.fillStyle = 'rgba(240,230,210,0.9)';
    ctx.beginPath();
    ctx.moveTo(boat.len / 5, -52);
    ctx.lineTo(boat.len / 5 + 34, -8);
    ctx.lineTo(boat.len / 5, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  void rng;
}

function paintWoodenBoards(ctx, rng) {
  const topLeft = worldToScreen(SHEET.sheetLeftX, -SHEET.halfWidth);
  const bottomRight = worldToScreen(SHEET.sheetRightX, SHEET.halfWidth);
  const pad = 15;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(topLeft.x - pad + 5, topLeft.y - pad + 8, bottomRight.x - topLeft.x + pad * 2, bottomRight.y - topLeft.y + pad * 2);
  // Board planks with grain and snow on the top rail.
  for (let x = topLeft.x - pad; x < bottomRight.x + pad; x += 46) {
    const shade = 92 + Math.floor(rng() * 34);
    ctx.fillStyle = `rgb(${shade + 26},${shade - 8},${shade - 44})`;
    ctx.fillRect(x, topLeft.y - pad, 45, pad);
    ctx.fillRect(x, bottomRight.y, 45, pad);
  }
  for (let y = topLeft.y; y < bottomRight.y; y += 46) {
    const shade = 92 + Math.floor(rng() * 34);
    ctx.fillStyle = `rgb(${shade + 26},${shade - 8},${shade - 44})`;
    ctx.fillRect(topLeft.x - pad, y, pad, 45);
    ctx.fillRect(bottomRight.x, y, pad, 45);
  }
  ctx.fillStyle = 'rgba(245,250,252,0.92)';
  ctx.fillRect(topLeft.x - pad, topLeft.y - pad, bottomRight.x - topLeft.x + pad * 2, 4);
  ctx.fillRect(topLeft.x - pad, bottomRight.y + pad - 4, bottomRight.x - topLeft.x + pad * 2, 4);
  ctx.strokeStyle = '#4c3420';
  ctx.lineWidth = 2;
  ctx.strokeRect(topLeft.x - pad, topLeft.y - pad, bottomRight.x - topLeft.x + pad * 2, bottomRight.y - topLeft.y + pad * 2);
}

function paintIceSurface(ctx, rng) {
  const topLeft = worldToScreen(SHEET.sheetLeftX, -SHEET.halfWidth);
  const bottomRight = worldToScreen(SHEET.sheetRightX, SHEET.halfWidth);
  const gradient = ctx.createLinearGradient(0, topLeft.y, 0, bottomRight.y);
  gradient.addColorStop(0, '#cfe6ee');
  gradient.addColorStop(0.5, '#e9f4f7');
  gradient.addColorStop(1, '#c3dde8');
  ctx.fillStyle = gradient;
  ctx.fillRect(topLeft.x, topLeft.y, bottomRight.x - topLeft.x, bottomRight.y - topLeft.y);
  // Pebble: thousands of frozen droplets catching the dawn.
  for (let i = 0; i < 9500; i++) {
    const x = topLeft.x + rng() * (bottomRight.x - topLeft.x);
    const y = topLeft.y + rng() * (bottomRight.y - topLeft.y);
    const bright = rng() > 0.5;
    ctx.fillStyle = bright ? 'rgba(255,255,255,0.5)' : 'rgba(140,175,195,0.4)';
    ctx.fillRect(x, y, 1.7, 1.7);
  }
  // Frost patches and old skate scratches.
  for (let i = 0; i < 46; i++) {
    const x = topLeft.x + rng() * (bottomRight.x - topLeft.x);
    const y = topLeft.y + rng() * (bottomRight.y - topLeft.y);
    const r = 26 + rng() * 90;
    const frost = ctx.createRadialGradient(x, y, 0, x, y, r);
    frost.addColorStop(0, 'rgba(255,255,255,0.20)');
    frost.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = frost;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.42, rng() * 0.6 - 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = 1;
  for (let i = 0; i < 190; i++) {
    const x = topLeft.x + rng() * (bottomRight.x - topLeft.x);
    const y = topLeft.y + rng() * (bottomRight.y - topLeft.y);
    const len = 18 + rng() * 90;
    const bend = (rng() - 0.5) * 26;
    ctx.strokeStyle = `rgba(255,255,255,${0.14 + rng() * 0.3})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y + bend, x + len, y + bend * 0.4);
    ctx.stroke();
  }
  // Painted harbour crest at centre ice, worn pale by a season of stones.
  const crest = worldToScreen(11.5, 0);
  ctx.save();
  ctx.translate(crest.x, crest.y);
  ctx.strokeStyle = 'rgba(14,90,100,0.20)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 118, 86, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 104, 74, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(14,90,100,0.22)';
  ctx.font = '700 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('T I D E L I N E', 0, -6);
  ctx.font = 'italic 600 16px Georgia, serif';
  ctx.fillText('harbour ice · est. dawn', 0, 22);
  // Compass rose under the lettering.
  ctx.strokeStyle = 'rgba(185,44,56,0.20)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 58 : 34;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 12, 44 + Math.sin(angle) * 8);
    ctx.lineTo(Math.cos(angle) * len, 44 + Math.sin(angle) * len * 0.55);
    ctx.stroke();
  }
  ctx.restore();
  // Long polished lanes where a season of stones have run.
  for (const laneY of [-0.9, -0.3, 0.25, 0.85]) {
    const a = worldToScreen(1, laneY);
    const b = worldToScreen(36.5, laneY * 0.7);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 17;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo((a.x + b.x) / 2, a.y + (laneY > 0 ? -14 : 14), b.x, b.y);
    ctx.stroke();
  }
}

function paintHouseRings(ctx, rng) {
  const tee = worldToScreen(SHEET.teeX, 0);
  const rings = [
    { r: SHEET.houseRadius, colour: '#b92c38' },
    { r: SHEET.eightFoot, colour: '#f4f8f9' },
    { r: SHEET.fourFoot, colour: '#0e7c86' },
    { r: SHEET.button, colour: '#f4f8f9' },
  ];
  for (const ring of rings) {
    ctx.fillStyle = ring.colour;
    ctx.beginPath();
    ctx.ellipse(tee.x, tee.y, metresToPixelsX(ring.r), metresToPixelsY(ring.r), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,50,60,0.35)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  // Paint wear: ice showing through where stones have ground the rings.
  for (let i = 0; i < 900; i++) {
    const angle = rng() * Math.PI * 2;
    const radius = Math.sqrt(rng()) * SHEET.houseRadius;
    const x = tee.x + Math.cos(angle) * metresToPixelsX(radius);
    const y = tee.y + Math.sin(angle) * metresToPixelsY(radius);
    ctx.fillStyle = `rgba(233,244,247,${0.12 + rng() * 0.4})`;
    ctx.fillRect(x, y, 2.2, 2.2);
  }
  ctx.fillStyle = '#20313a';
  ctx.beginPath();
  ctx.arc(tee.x, tee.y, 3.4, 0, Math.PI * 2);
  ctx.fill();
}

function paintSheetLines(ctx) {
  const top = worldToScreen(0, -SHEET.halfWidth).y;
  const bottom = worldToScreen(0, SHEET.halfWidth).y;
  const centre = worldToScreen(0, 0).y;
  ctx.lineCap = 'butt';
  // Centre line.
  ctx.strokeStyle = 'rgba(32,58,72,0.4)';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(worldToScreen(SHEET.sheetLeftX + 0.4, 0).x, centre);
  ctx.lineTo(worldToScreen(SHEET.sheetRightX - 0.4, 0).x, centre);
  ctx.stroke();
  ctx.setLineDash([]);
  const verticalLine = (worldX, colour, width) => {
    const x = worldToScreen(worldX, 0).x;
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.stroke();
  };
  verticalLine(SHEET.nearHogX, 'rgba(185,44,56,0.75)', 7);   // near hog line
  verticalLine(SHEET.farHogX, 'rgba(185,44,56,0.9)', 9);     // far hog line
  verticalLine(SHEET.teeX, 'rgba(32,58,72,0.55)', 3);        // tee line
  verticalLine(SHEET.backLineX, 'rgba(32,58,72,0.55)', 4);   // back line
  // Hog line labels.
  ctx.fillStyle = 'rgba(150,30,42,0.95)';
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', worldToScreen(SHEET.farHogX, 0).x, top + 18);
  ctx.fillText('HOG LINE', worldToScreen(SHEET.nearHogX, 0).x, bottom - 10);
  // The hack: two footholds set in the ice.
  const hack = worldToScreen(SHEET.hackX, 0);
  ctx.fillStyle = '#33505e';
  for (const dy of [-16, 16]) {
    ctx.beginPath();
    ctx.ellipse(hack.x - 8, hack.y + dy, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e9f4f7';
    ctx.beginPath();
    ctx.ellipse(hack.x - 8, hack.y + dy, 11, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#33505e';
  }
  ctx.fillStyle = 'rgba(32,58,72,0.8)';
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText('HACK', hack.x - 6, hack.y - 34);
  // Free-guard zone shading.
  const fgA = worldToScreen(SHEET.farHogX, -SHEET.halfWidth);
  const fgB = worldToScreen(SHEET.teeX - SHEET.houseRadius, SHEET.halfWidth);
  ctx.fillStyle = 'rgba(14,124,134,0.07)';
  ctx.fillRect(fgA.x, fgA.y, fgB.x - fgA.x, fgB.y - fgA.y);
  ctx.fillStyle = 'rgba(10,90,100,0.75)';
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText('free-guard zone', (fgA.x + fgB.x) / 2, bottom - 10);
}

function paintCratesAndBarrels(ctx, rng) {
  const spots = [
    [70, 606], [150, 612], [1130, 608], [1206, 600], [640, 614],
  ];
  for (const [x, y] of spots) {
    if (rng() > 0.35) {
      ctx.fillStyle = '#7a5a38';
      ctx.fillRect(x, y, 42, 34);
      ctx.strokeStyle = '#543e24';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, 42, 34);
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + 42, y + 34);
      ctx.moveTo(x + 42, y); ctx.lineTo(x, y + 34);
      ctx.stroke();
      ctx.fillStyle = 'rgba(245,250,252,0.9)';
      ctx.fillRect(x, y, 42, 5);
    } else {
      ctx.fillStyle = '#5d4630';
      ctx.beginPath();
      ctx.ellipse(x + 18, y + 16, 18, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3d2d1e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x + 18, y + 16, 18, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

const LANTERNS = [
  { x: 52, y: 126 }, { x: 430, y: 120 }, { x: 850, y: 120 }, { x: 1228, y: 126 },
  { x: 52, y: 586 }, { x: 430, y: 592 }, { x: 850, y: 592 }, { x: 1228, y: 586 },
];

function drawLanternGlow(ctx, time) {
  for (let i = 0; i < LANTERNS.length; i++) {
    const lantern = LANTERNS[i];
    const flicker = 0.85 + Math.sin(time * 7 + i * 1.7) * 0.08 + Math.sin(time * 13 + i) * 0.05;
    const glow = ctx.createRadialGradient(lantern.x, lantern.y, 0, lantern.x, lantern.y, 74 * flicker);
    glow.addColorStop(0, 'rgba(255,190,90,0.5)');
    glow.addColorStop(0.35, 'rgba(255,160,60,0.18)');
    glow.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lantern.x, lantern.y, 74 * flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(lantern.x - 2, lantern.y - 4, 4, 16);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(lantern.x, lantern.y - 8, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2c2118';
    ctx.lineWidth = 2;
    ctx.strokeRect(lantern.x - 7, lantern.y - 16, 14, 16);
  }
}

function drawDriftingMist(ctx, time) {
  for (let i = 0; i < 5; i++) {
    const y = 170 + i * 92 + Math.sin(time * 0.24 + i * 2.1) * 12;
    const x = ((time * (9 + i * 3) + i * 340) % 1500) - 120;
    const mist = ctx.createRadialGradient(x, y, 0, x, y, 240);
    mist.addColorStop(0, 'rgba(240,248,250,0.13)');
    mist.addColorStop(1, 'rgba(240,248,250,0)');
    ctx.fillStyle = mist;
    ctx.beginPath();
    ctx.ellipse(x, y, 240, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The polished lane the brushes leave behind, plus each stone's faint track.
export function drawBrushTrails(ctx, stones) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const stone of stones) {
    if (stone.trail && stone.trail.length > 1) {
      ctx.strokeStyle = 'rgba(120,160,180,0.28)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      stone.trail.forEach((point, i) => {
        const p = worldToScreen(point.x, point.y);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }
    if (stone.brushTrail && stone.brushTrail.length > 1) {
      // Wide polished lane, then broom-stroke ticks across it.
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = 23;
      ctx.beginPath();
      stone.brushTrail.forEach((point, i) => {
        const p = worldToScreen(point.x, point.y);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
      ctx.strokeStyle = 'rgba(175,220,235,0.45)';
      ctx.lineWidth = 13;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2.4;
      for (let i = 1; i < stone.brushTrail.length; i += 2) {
        const point = stone.brushTrail[i];
        const prev = stone.brushTrail[i - 1];
        const p = worldToScreen(point.x, point.y);
        const q = worldToScreen(prev.x, prev.y);
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        ctx.beginPath();
        ctx.moveTo(p.x - nx * 13, p.y - ny * 13);
        ctx.lineTo(p.x + nx * 13, p.y + ny * 13);
        ctx.stroke();
      }
    }
  }
}
