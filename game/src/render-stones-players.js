// Stones and curlers from above: speckled granite with team handles, long
// dawn shadows, sweepers working the brush either side of a moving stone,
// skips reading the house, and the deliverer stretched out of the hack.

import { SHEET, worldToScreen, seededRandom } from './rink-geometry.js';
import { TEAMS } from './match-rules-scoring.js';
import { teamColoursWithHandles } from './stone-handle-sets.js';

export const STONE_PIXELS = 18;

export function drawStone(ctx, stone, options = {}) {
  const p = worldToScreen(stone.x, stone.y);
  const team = teamColoursWithHandles(TEAMS, options.handleSet)[stone.team];
  // Long dawn shadow.
  ctx.fillStyle = 'rgba(20,40,55,0.30)';
  ctx.beginPath();
  ctx.ellipse(p.x + 9, p.y + 7, STONE_PIXELS * 1.02, STONE_PIXELS * 0.62, 0.35, 0, Math.PI * 2);
  ctx.fill();
  // Granite body with a polished running band.
  const granite = ctx.createRadialGradient(p.x - 5, p.y - 6, 2, p.x, p.y, STONE_PIXELS);
  granite.addColorStop(0, '#9fb2ba');
  granite.addColorStop(0.55, '#5d707a');
  granite.addColorStop(0.85, '#3d4f59');
  granite.addColorStop(1, '#2b3a42');
  ctx.fillStyle = granite;
  ctx.beginPath();
  ctx.arc(p.x, p.y, STONE_PIXELS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,28,36,0.65)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Bevelled running band and a polished top face.
  ctx.strokeStyle = 'rgba(230,242,246,0.5)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, STONE_PIXELS - 2.6, Math.PI * 0.9, Math.PI * 1.75);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(15,28,36,0.45)';
  ctx.beginPath();
  ctx.arc(p.x, p.y, STONE_PIXELS - 2.6, Math.PI * -0.1, Math.PI * 0.75);
  ctx.stroke();
  const face = ctx.createRadialGradient(p.x - 4, p.y - 5, 1, p.x, p.y, STONE_PIXELS - 4);
  face.addColorStop(0, 'rgba(255,255,255,0.34)');
  face.addColorStop(0.6, 'rgba(255,255,255,0.05)');
  face.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(p.x, p.y, STONE_PIXELS - 4, 0, Math.PI * 2);
  ctx.fill();
  // Speckles in the granite, seeded per stone so they never shimmer.
  const rng = seededRandom(stone.team * 977 + stone.number * 131 + 17);
  for (let i = 0; i < 26; i++) {
    const angle = rng() * Math.PI * 2;
    const radius = Math.sqrt(rng()) * (STONE_PIXELS - 3);
    ctx.fillStyle = rng() > 0.5 ? 'rgba(230,240,244,0.55)' : 'rgba(20,32,40,0.5)';
    ctx.fillRect(p.x + Math.cos(angle) * radius, p.y + Math.sin(angle) * radius, 1.8, 1.8);
  }
  // Coloured handle, rotating with the stone's turn.
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(stone.angle || 0);
  ctx.fillStyle = team.dark;
  roundRect(ctx, -11, -4.5, 22, 9, 4.5);
  ctx.fill();
  const handle = ctx.createLinearGradient(0, -5, 0, 5);
  handle.addColorStop(0, team.light);
  handle.addColorStop(0.45, team.colour);
  handle.addColorStop(1, team.dark);
  ctx.fillStyle = handle;
  roundRect(ctx, -10, -4, 20, 8, 4);
  ctx.fill();
  // Grip stripe in the handle set's accent, plus a specular streak.
  ctx.fillStyle = team.grip || '#f6ead2';
  ctx.fillRect(-2.2, -4, 4.4, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  roundRect(ctx, -9, -3.4, 15, 2.2, 1.1);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(6.5, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Engraved stone number on the granite shoulder.
  ctx.fillStyle = 'rgba(240,246,248,0.85)';
  ctx.font = '700 9px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(stone.number), p.x, p.y + STONE_PIXELS - 2.5);
  if (options.shotRock) {
    // Shot rock wears its team colour as a glowing halo, gold ring
    // pulsing outside it — unmissable even at thumbnail size.
    const pulse = 2.4 + Math.sin(options.time * 4) * 1.4;
    const halo = ctx.createRadialGradient(p.x, p.y, STONE_PIXELS, p.x, p.y, STONE_PIXELS + 12 + pulse);
    halo.addColorStop(0, `${team.colour}88`);
    halo.addColorStop(0.55, `${team.colour}33`);
    halo.addColorStop(1, `${team.colour}00`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, STONE_PIXELS + 12 + pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,196,64,0.98)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, STONE_PIXELS + 4 + pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '700 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = 'rgba(10,30,40,0.85)';
    ctx.strokeText('★ SHOT', p.x - 30, p.y - STONE_PIXELS - 8);
    ctx.fillStyle = '#ffc440';
    ctx.fillText('★ SHOT', p.x - 30, p.y - STONE_PIXELS - 8);
  } else if (options.counting) {
    ctx.fillStyle = '#ffc440';
    ctx.beginPath();
    ctx.arc(p.x + STONE_PIXELS - 2, p.y - STONE_PIXELS + 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7a5410';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  if (options.label) {
    ctx.fillStyle = 'rgba(16,34,44,0.9)';
    ctx.font = '700 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(options.label, p.x, p.y - STONE_PIXELS - 7);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A curler from above: coat, hat, broom. `pose` bends the figure to its job.
export function drawCurler(ctx, x, y, team, pose, time, facing = 1, handleSet = 'crimson') {
  // Coats stay team colours; handle sets dress the granite, not the curlers.
  void handleSet;
  const colours = TEAMS[team];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.fillStyle = 'rgba(20,40,55,0.28)';
  ctx.beginPath();
  ctx.ellipse(7, 9, 17, 9, 0.3, 0, Math.PI * 2);
  ctx.fill();
  const bob = pose === 'sweep' ? Math.sin(time * 11) * 2.4 : Math.sin(time * 1.6 + x) * 0.7;
  // Legs and slider shoe.
  ctx.strokeStyle = '#26313a';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (pose === 'deliver') {
    ctx.moveTo(-4, 2); ctx.lineTo(-24, 10);
    ctx.moveTo(-2, -2); ctx.lineTo(8, 12);
  } else if (pose === 'sweep') {
    ctx.moveTo(-3, 3); ctx.lineTo(-13, 13 + bob);
    ctx.moveTo(-1, -3); ctx.lineTo(9, 12 - bob);
  } else {
    ctx.moveTo(-2, 3); ctx.lineTo(-7, 15);
    ctx.moveTo(2, 3); ctx.lineTo(8, 15);
  }
  ctx.stroke();
  // Coat.
  const coat = ctx.createRadialGradient(-3, -6, 2, 0, 0, 17);
  coat.addColorStop(0, colours.light);
  coat.addColorStop(0.5, colours.colour);
  coat.addColorStop(1, colours.dark);
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(0, 0, pose === 'deliver' ? 19 : 14, 12, pose === 'deliver' ? 0.25 : 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,28,36,0.5)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Scarf stripe.
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-9, -6);
  ctx.quadraticCurveTo(0, -1, 10, -7);
  ctx.stroke();
  // Head and wool hat.
  ctx.fillStyle = '#e8b98f';
  ctx.beginPath();
  ctx.arc(pose === 'deliver' ? 13 : 4, -7, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colours.dark;
  ctx.beginPath();
  ctx.arc(pose === 'deliver' ? 12 : 3, -9, 7.4, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.fillStyle = '#f4f8f9';
  ctx.beginPath();
  ctx.arc(pose === 'deliver' ? 12 : 3, -16, 3, 0, Math.PI * 2);
  ctx.fill();
  // Broom: shaft and brush head, working when sweeping.
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  if (pose === 'sweep') {
    const sweepX = 26 + Math.sin(time * 11) * 7;
    ctx.moveTo(6, 2);
    ctx.lineTo(sweepX, 13 + bob);
    ctx.stroke();
    ctx.fillStyle = '#c9a86a';
    ctx.save();
    ctx.translate(sweepX + 4, 15 + bob);
    ctx.rotate(0.5 + Math.sin(time * 11) * 0.22);
    ctx.fillRect(-11, -3.4, 22, 7);
    ctx.restore();
  } else if (pose === 'skip') {
    ctx.moveTo(8, 4);
    ctx.lineTo(16, 22);
    ctx.stroke();
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(6, 21, 21, 6);
  } else if (pose === 'deliver') {
    ctx.moveTo(8, 6);
    ctx.lineTo(-16, 16);
    ctx.stroke();
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(-27, 13, 20, 6);
  }
  ctx.restore();
}

export function drawPlayersAroundStone(ctx, state) {
  const active = state.activeStone;
  const hack = worldToScreen(SHEET.hackX, 0);
  // Deliverer stretched out of the hack while aiming or just released.
  if (state.phase === 'aim' || (state.phase === 'sliding' && active && active.x < 7)) {
    drawCurler(ctx, hack.x - 38, hack.y - 6, state.turnTeam, 'deliver', state.time, 1, state.handleSet);
  }
  // Two sweepers ride either side of a moving stone.
  if (active && active.moving && active.x > SHEET.nearHogX - 1) {
    const p = worldToScreen(active.x, active.y);
    const effort = state.sweepTeam.effort;
    const pose = effort > 0.1 ? 'sweep' : 'skip';
    drawCurler(ctx, p.x - 6, p.y - 44, active.team, pose, state.time, 1, state.handleSet);
    drawCurler(ctx, p.x - 16, p.y + 46, active.team, pose, state.time + 0.35, 1, state.handleSet);
    if (effort > 0.15) drawIceSpray(ctx, p, state.time, effort);
  }
  // Skips read the house from either side of the rings.
  const tee = worldToScreen(SHEET.teeX, 0);
  drawCurler(ctx, tee.x + 58, tee.y - 104, 0, 'skip', state.time, -1, state.handleSet);
  drawCurler(ctx, tee.x + 58, tee.y + 108, 1, 'skip', state.time + 1.2, -1, state.handleSet);
}

function drawIceSpray(ctx, p, time, effort) {
  const rng = seededRandom(Math.floor(time * 24) * 31 + 7);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 26 * effort; i++) {
    const side = rng() > 0.5 ? -1 : 1;
    const x = p.x + 14 + rng() * 30;
    const y = p.y + side * (16 + rng() * 26);
    ctx.fillRect(x, y, 2.4, 2.4);
  }
}

export function drawGulls(ctx, state) {
  ctx.strokeStyle = 'rgba(240,246,248,0.85)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const speed = 22 + i * 6;
    const x = ((state.time * speed + i * 290) % 1420) - 70;
    const y = 44 + i * 17 + Math.sin(state.time * 0.9 + i * 2) * 7;
    const flap = Math.sin(state.time * 6 + i * 1.4) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 11, y + flap);
    ctx.quadraticCurveTo(x - 4, y - 4, x, y);
    ctx.quadraticCurveTo(x + 4, y - 4, x + 11, y + flap);
    ctx.stroke();
  }
}
