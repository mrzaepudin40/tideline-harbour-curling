// Cinematic atmosphere over the top-down sheet: long lantern shadows
// raking across the ice, a moving sheen band, frost creeping in from the
// corners, harbour water shimmering around the rink, a crowd wave rolling
// behind the boards, bunting swaying, aurora ribbons over the fjord and
// festival fireworks over the harbour — depth and life, while the sheet,
// house and stones stay readable at a glance.

import { VIEW, seededRandom } from './rink-geometry.js';

const LANTERN_POSTS = [
  { x: 52, y: 126 }, { x: 430, y: 120 }, { x: 850, y: 120 }, { x: 1228, y: 126 },
  { x: 52, y: 586 }, { x: 430, y: 592 }, { x: 850, y: 592 }, { x: 1228, y: 586 },
];

export function drawCinematicAtmosphere(ctx, state, venue) {
  drawWaterReflections(ctx, state.time, venue);
  if (venue.aurora) drawAuroraRibbons(ctx, state.time);
  drawLongLanternShadows(ctx, state.time, venue);
  drawIceSheenBand(ctx, state.time, venue);
  drawCrowdWave(ctx, state.time, venue);
  drawSwayingBunting(ctx, state.time, venue);
  if (venue.fireworks) drawFestivalFireworks(ctx, state.time);
  drawFrostVignette(ctx, venue);
}

// Animated light streaks on the harbour water above and below the rink.
export function drawWaterReflections(ctx, time, venue) {
  ctx.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const top = i % 2 === 0;
    const x = ((i * 181 + time * (14 + (i % 5) * 5)) % 1340) - 30;
    const y = top ? 18 + (i % 9) * 9 : 612 + (i % 9) * 11;
    const len = 16 + (i % 6) * 9;
    const shimmer = 0.05 + 0.05 * (0.5 + 0.5 * Math.sin(time * 2.4 + i * 1.9));
    ctx.strokeStyle = `${venue.waterStreak}${shimmer.toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + Math.sin(time * 1.6 + i) * 1.6);
    ctx.stroke();
  }
}

// Aurora ribbons breathing over the fjord venue's water and boards.
export function drawAuroraRibbons(ctx, time) {
  const bands = [
    { colour: 'rgba(80,255,190,', baseY: 116, amp: 13, speed: 0.35 },
    { colour: 'rgba(120,200,255,', baseY: 134, amp: 10, speed: 0.27 },
    { colour: 'rgba(200,140,255,', baseY: 150, amp: 8, speed: 0.44 },
  ];
  for (const band of bands) {
    for (let layer = 0; layer < 3; layer++) {
      ctx.strokeStyle = `${band.colour}${(0.16 - layer * 0.045).toFixed(3)})`;
      ctx.lineWidth = 13 - layer * 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let x = -20; x <= VIEW.width + 20; x += 32) {
        const y = band.baseY + layer * 7
          + Math.sin(x / 190 + time * band.speed) * band.amp
          + Math.sin(x / 61 - time * band.speed * 1.7) * 4;
        if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  // The same ribbons reflected in the harbour below the sheet.
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.translate(0, 712);
  ctx.scale(1, -0.55);
  for (const band of bands) {
    ctx.strokeStyle = `${band.colour}0.14)`;
    ctx.lineWidth = 9;
    ctx.beginPath();
    for (let x = -20; x <= VIEW.width + 20; x += 32) {
      const y = band.baseY + Math.sin(x / 190 + time * band.speed) * band.amp;
      if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Long shadows raking from each lantern post across the ice — the depth
// cue that lifts a top-down sheet into a place at night.
export function drawLongLanternShadows(ctx, time, venue) {
  const strength = venue.floodlights || venue.fireworks || venue.aurora ? 1 : 0.55;
  for (let i = 0; i < LANTERN_POSTS.length; i++) {
    const post = LANTERN_POSTS[i];
    const flicker = 0.9 + Math.sin(time * 6.3 + i * 2.1) * 0.1;
    const towardCentre = post.y < 360 ? 1 : -1;
    const gradient = ctx.createLinearGradient(post.x, post.y, post.x + 150, post.y + towardCentre * 190);
    gradient.addColorStop(0, `rgba(24,44,64,${(0.20 * strength * flicker).toFixed(3)})`);
    gradient.addColorStop(1, 'rgba(24,44,64,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(post.x - 7, post.y);
    ctx.lineTo(post.x + 7, post.y);
    ctx.lineTo(post.x + 168, post.y + towardCentre * 196);
    ctx.lineTo(post.x + 96, post.y + towardCentre * 206);
    ctx.closePath();
    ctx.fill();
  }
}

// A slow sheen band travelling the length of the sheet, like light
// moving over polished ice as clouds cross the harbour.
export function drawIceSheenBand(ctx, time, venue) {
  const centre = ((time * 46) % 1900) - 320;
  const gradient = ctx.createLinearGradient(centre - 260, 138, centre + 260, 572);
  const alpha = venue.aurora || venue.fireworks ? 0.10 : 0.07;
  gradient.addColorStop(0, 'rgba(255,255,255,0)');
  gradient.addColorStop(0.5, `rgba(255,255,255,${alpha})`);
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(36, 138, 1208, 434);
}

// The crowd wave: scarves and arms rising in a rolling wave behind both
// boards, faster when the end is on the line.
export function drawCrowdWave(ctx, time, venue) {
  const rows = [127, 588];
  for (const rowY of rows) {
    for (let i = 0; i < 52; i++) {
      const x = 26 + (i / 52) * 1228;
      const wave = Math.max(0, Math.sin(time * 2.6 - i * 0.42 + (rowY > 360 ? 1.4 : 0)));
      if (wave < 0.72) continue;
      const lift = (wave - 0.72) * 46;
      ctx.strokeStyle = venue.crowdScarves[i % venue.crowdScarves.length];
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 8, rowY - 8 - lift);
      ctx.lineTo(x - 13, rowY - 20 - lift);
      ctx.moveTo(x + 8, rowY - 8 - lift);
      ctx.lineTo(x + 13, rowY - 20 - lift);
      ctx.stroke();
    }
  }
}

// Bunting triangles swaying on their strings along the bottom board.
export function drawSwayingBunting(ctx, time, venue) {
  for (let span = 0; span < 3; span++) {
    const x0 = 60 + span * 400;
    const x1 = x0 + 392;
    const sag = 13 + Math.sin(time * 1.3 + span * 2) * 2.4;
    ctx.strokeStyle = 'rgba(246,234,210,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x0, 574);
    ctx.quadraticCurveTo((x0 + x1) / 2, 574 + sag * 1.6, x1, 574);
    ctx.stroke();
    for (let i = 1; i < 14; i++) {
      const t = i / 14;
      const x = x0 + (x1 - x0) * t + Math.sin(time * 2.1 + i * 0.9 + span) * 2.2;
      const y = 574 + Math.sin(t * Math.PI) * sag;
      ctx.fillStyle = i % 3 === 0 ? venue.bannerA : i % 3 === 1 ? venue.bannerB : '#ffc440';
      ctx.beginPath();
      ctx.moveTo(x - 9, y);
      ctx.lineTo(x + 9, y);
      ctx.lineTo(x + Math.sin(time * 2.6 + i) * 3, y + 16);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// Festival fireworks bursting over the harbour, seeded so each burst is
// the same shape every time it comes round.
export function drawFestivalFireworks(ctx, time) {
  const colours = ['#ffc440', '#ff7a8a', '#7fd4ff', '#a8ffb0', '#e8b0ff'];
  for (let burst = 0; burst < 5; burst++) {
    const cycle = 3.4 + burst * 0.7;
    const phase = ((time + burst * 1.37) % cycle) / cycle;
    if (phase > 0.62) continue;
    const rng = seededRandom(9100 + burst * 733);
    const cx = 150 + rng() * 980;
    const cy = burst % 2 === 0 ? 118 + rng() * 26 : 566 + rng() * 30;
    const radius = 18 + phase * 92;
    const alpha = Math.max(0, 1 - phase * 1.25);
    ctx.strokeStyle = colours[burst % colours.length];
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 2.9;
    ctx.lineCap = 'round';
    for (let spark = 0; spark < 22; spark++) {
      const angle = (spark / 22) * Math.PI * 2 + burst;
      const droop = phase * phase * 22;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * radius * 0.72, cy + Math.sin(angle) * radius * 0.5 + droop * 0.6);
      ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius * 0.68 + droop);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

// Frost creeping in from the corners of the sheet, framing the action.
export function drawFrostVignette(ctx, venue) {
  const corners = [[36, 138], [1244, 138], [36, 572], [1244, 572]];
  for (const [x, y] of corners) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, 300);
    gradient.addColorStop(0, venue.aurora ? 'rgba(190,235,255,0.20)' : 'rgba(240,250,252,0.16)');
    gradient.addColorStop(1, 'rgba(240,250,252,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(Math.min(x, x - 300) < 36 ? 36 : x - 300, y < 360 ? 138 : 272, 300, 300);
  }
}
