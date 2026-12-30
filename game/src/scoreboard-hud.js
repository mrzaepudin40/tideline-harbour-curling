// Scoreboard and panels in the sport's own spirit: team names, big score,
// end and hammer always on screen, stones remaining as granite pips, the
// called shot, weight meter, and a house-cam inset. Buttons register here
// and the input module hit-tests them.

import { SHEET, VIEW, worldToScreen, clamp } from './rink-geometry.js';
import { TEAMS, endLabel, scoreEnd } from './match-rules-scoring.js';
import { SHOT_CALLS } from './ai-skip-strategy.js';
import { describeWeight } from './ice-physics-curl.js';
import { tournamentRoundName, bracketLines, tournamentOpponent } from './tournament-bracket.js';
import { DRILLS, totalLanterns } from './drills-challenges.js';

const INK = '#eef6f8';
const MUTED = '#a9c4ce';
const GOLD = '#ffc440';

function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.fillStyle = `rgba(10,30,40,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,64,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function addButton(state, id, x, y, w, h) {
  state.buttons.push({ id, x, y, w, h });
}

export function drawButton(ctx, state, id, x, y, w, h, label, options = {}) {
  addButton(state, id, x, y, w, h);
  const active = options.active;
  ctx.fillStyle = active ? '#b92c38' : options.primary ? '#0e7c86' : 'rgba(28,58,72,0.95)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fill();
  ctx.strokeStyle = active || options.primary ? GOLD : 'rgba(169,196,206,0.55)';
  ctx.lineWidth = active || options.primary ? 2.2 : 1.3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${options.fontSize || 15}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

function drawHammerIcon(ctx, x, y, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(-2.4, -2, 4.8, 20);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(-10, -11, 20, 10, 3);
  ctx.fill();
  ctx.restore();
}

export function drawScoreboard(ctx, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 108);
  gradient.addColorStop(0, 'rgba(8,24,33,0.97)');
  gradient.addColorStop(1, 'rgba(13,38,50,0.94)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, 108);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 106, VIEW.width, 2.4);
  // Title block.
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '700 31px Georgia, serif';
  ctx.fillText('TIDELINE', 30, 42);
  ctx.fillStyle = GOLD;
  ctx.font = 'italic 600 15px Georgia, serif';
  ctx.fillText('Harbour Ice Curling', 32, 64);
  ctx.fillStyle = MUTED;
  ctx.font = '13px Georgia, serif';
  const modeText = state.mode === 'tournament'
    ? `Tideline Trophy · ${tournamentRoundName(state.tournament.round)}`
    : state.mode === 'drills' ? `Harbour Drills · ${totalLanterns(state.drillProgress)}/36 lanterns`
    : state.mode === 'hotseat' ? 'Two skips, one sheet'
    : state.mode === 'practice' ? 'Practice ice'
    : `Exhibition vs ${state.opponentName}`;
  ctx.fillText(modeText, 32, 88);
  // Centre scoreboard.
  panel(ctx, 392, 10, 496, 88, 0.92);
  const live = state.stones.filter((s) => !s.removed);
  const counting = scoreEnd(live);
  for (const team of TEAMS) {
    const left = team.id === 0;
    const nameX = left ? 416 : 864;
    ctx.textAlign = left ? 'left' : 'right';
    ctx.fillStyle = team.light;
    ctx.font = '700 17px Georgia, serif';
    const displayName = team.id === 1 && state.mode !== 'hotseat' ? state.opponentName.toUpperCase() : team.name.toUpperCase();
    ctx.fillText(displayName.slice(0, 18), nameX, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 46px Georgia, serif';
    ctx.fillText(String(state.score[team.id]), left ? 416 : 864, 84);
    // Stones remaining as granite pips.
    const remaining = 8 - state.thrownByTeam[team.id];
    for (let i = 0; i < 8; i++) {
      const px = left ? 486 + i * 17 : 794 - i * 17;
      ctx.fillStyle = i < remaining ? team.colour : 'rgba(169,196,206,0.25)';
      ctx.beginPath();
      ctx.arc(px, 74, 6.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (state.hammer === team.id) {
      drawHammerIcon(ctx, left ? 462 : 818, 48, team.colour);
      ctx.fillStyle = GOLD;
      ctx.font = '700 12px Georgia, serif';
      ctx.textAlign = left ? 'left' : 'right';
      ctx.fillText('HAMMER', left ? 478 : 802, 53);
    }
  }
  // End indicator, centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText(endLabel(state.end, state.totalEnds), 640, 40);
  ctx.fillStyle = MUTED;
  ctx.font = '13px Georgia, serif';
  const shotText = counting.team === -1 ? 'House empty'
    : `${TEAMS[counting.team].short} sitting ${counting.points}`;
  ctx.fillText(shotText, 640, 60);
  // Per-end scores.
  ctx.font = '700 12px Georgia, serif';
  for (let e = 0; e < state.totalEnds; e++) {
    const x = 640 + (e - (state.totalEnds - 1) / 2) * 26;
    const done = state.endScores[e];
    ctx.fillStyle = e + 1 === state.end ? GOLD : 'rgba(169,196,206,0.75)';
    ctx.fillText(done ? String(done[0] + done[1] === 0 ? '–' : Math.max(done[0], done[1])) : '·', x, 84);
    ctx.fillStyle = done && done[0] > done[1] ? TEAMS[0].light : done && done[1] > done[0] ? TEAMS[1].light : MUTED;
    ctx.fillRect(x - 7, 88, 14, 3);
  }
  // Ice condition and house-cam inset.
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(state.ice.name, 916, 36);
  ctx.fillStyle = MUTED;
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText(state.ice.note, 916, 56);
  ctx.fillText(state.phase === 'aim' ? `${TEAMS[state.turnTeam].name} to throw` : state.phase === 'sliding' ? 'Stone running…' : '', 916, 80);
  drawHouseCamInset(ctx, state, 1208, 50, 40);
}

function drawHouseCamInset(ctx, state, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#e9f4f7';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  const scale = r / (SHEET.houseRadius + 0.55);
  const rings = [
    [SHEET.houseRadius, '#b92c38'], [SHEET.eightFoot, '#f4f8f9'],
    [SHEET.fourFoot, '#0e7c86'], [SHEET.button, '#f4f8f9'],
  ];
  for (const [radius, colour] of rings) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const stone of state.stones) {
    if (stone.removed) continue;
    const dx = (stone.x - SHEET.teeX) * scale;
    const dy = stone.y * scale;
    if (Math.hypot(dx, dy) > r + 6) continue;
    ctx.fillStyle = TEAMS[stone.team].colour;
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, Math.max(3.4, SHEET.stoneRadius * scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22333d';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = MUTED;
  ctx.font = '700 10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOUSE CAM', cx, cy + r + 12);
}

export function drawBottomPanel(ctx, state) {
  ctx.fillStyle = 'rgba(8,24,33,0.96)';
  ctx.fillRect(0, 600, VIEW.width, 120);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 600, VIEW.width, 2.4);
  // Skip's message.
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '700 20px Georgia, serif';
  wrapText(ctx, state.message, 30, 634, 440, 23, 2);
  ctx.fillStyle = MUTED;
  ctx.font = 'italic 14px Georgia, serif';
  wrapText(ctx, state.subMessage, 30, 684, 440, 18, 2);
  // Called-shot buttons.
  const callY = 614;
  SHOT_CALLS.forEach((call, i) => {
    drawButton(ctx, state, `call:${call.id}`, 492 + i * 96, callY, 90, 34, call.label, {
      active: state.aim.call === call.id, fontSize: 13,
    });
  });
  // Weight meter with the sport's landmarks.
  const meterX = 492;
  const meterW = 466;
  const meterY = 676;
  ctx.fillStyle = 'rgba(28,58,72,0.95)';
  ctx.beginPath();
  ctx.roundRect(meterX, meterY, meterW, 16, 8);
  ctx.fill();
  const weightT = clamp((state.aim.speed - 4.0) / (8.2 - 4.0), 0, 1);
  const weightGradient = ctx.createLinearGradient(meterX, 0, meterX + meterW, 0);
  weightGradient.addColorStop(0, '#0e7c86');
  weightGradient.addColorStop(0.55, '#ffc440');
  weightGradient.addColorStop(1, '#b92c38');
  ctx.fillStyle = weightGradient;
  ctx.beginPath();
  ctx.roundRect(meterX, meterY, meterW * weightT, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(meterX + meterW * weightT - 2, meterY - 4, 4, 24);
  ctx.font = '11px Georgia, serif';
  ctx.fillStyle = MUTED;
  ctx.textAlign = 'left';
  for (const [speed, label] of [[4.85, 'GUARD'], [5.3, 'DRAW'], [6.1, 'HACK'], [6.9, 'TAKEOUT'], [7.7, 'PEEL']]) {
    const x = meterX + clamp((speed - 4.0) / 4.2, 0, 1) * meterW;
    ctx.fillText(label, x - 14, meterY + 32);
    ctx.fillRect(x, meterY + 16, 1.6, 5);
  }
  ctx.fillStyle = INK;
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText(`${describeWeight(state.aim.speed)} · ${state.aim.turn > 0 ? 'in-turn ↻' : 'out-turn ↺'}`, meterX, 666);
  // Sweep stamina.
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = '12px Georgia, serif';
  ctx.fillText('SWEEP ARMS', meterX + meterW - 118, 666);
  ctx.fillStyle = 'rgba(28,58,72,0.95)';
  ctx.fillRect(meterX + meterW - 110, 658, 110, 7);
  ctx.fillStyle = state.sweepTeam.stamina > 0.35 ? '#7fd4a8' : '#ffc440';
  ctx.fillRect(meterX + meterW - 110, 658, 110 * state.sweepTeam.stamina, 7);
  // Deliver and utility buttons.
  const canDeliver = state.phase === 'aim' && isHumanTurn(state);
  drawButton(ctx, state, 'deliver', 992, 614, 258, 46,
    canDeliver ? 'DELIVER THE STONE  ⏎' : state.phase === 'sliding' ? 'HOLD SPACE — SWEEP!' : '…',
    { primary: canDeliver, fontSize: 17 });
  drawButton(ctx, state, 'toggle-prediction', 992, 668, 82, 34, state.settings.prediction ? 'LINE ON' : 'LINE OFF', { fontSize: 12 });
  drawButton(ctx, state, 'toggle-sound', 1082, 668, 82, 34, state.settings.sound ? 'SOUND ON' : 'MUTED', { fontSize: 12 });
  drawButton(ctx, state, 'help', 1172, 668, 78, 34, 'HELP', { fontSize: 12 });
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(169,196,206,0.8)';
  ctx.font = '11.5px Georgia, serif';
  ctx.fillText('Mouse aim · drag weight · Q/E turn · 1–5 call · Space deliver/sweep', 30, 712);
}

export function isHumanTurn(state) {
  if (state.mode === 'hotseat' || state.mode === 'practice' || state.mode === 'drills') return true;
  return state.turnTeam === state.humanTeam;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text).split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

// Aim guide: predicted curling path, target marker, skip's broom at the call.
export function drawAimGuide(ctx, state, predictedPath) {
  if (state.phase !== 'aim' || !isHumanTurn(state)) return;
  const hack = worldToScreen(SHEET.hackX, 0);
  if (state.settings.prediction && predictedPath && predictedPath.length > 1) {
    for (let i = 0; i < predictedPath.length; i += 2) {
      const p = worldToScreen(predictedPath[i].x, predictedPath[i].y);
      const fade = 1 - i / predictedPath.length;
      ctx.fillStyle = `rgba(255,196,64,${0.25 + fade * 0.65})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    const end = predictedPath[predictedPath.length - 1];
    const endP = worldToScreen(end.x, end.y);
    ctx.strokeStyle = 'rgba(255,196,64,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(endP.x, endP.y, 17, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Target marker where the skip holds the broom.
  const target = worldToScreen(state.aim.targetX, state.aim.targetY);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(target.x - 13, target.y);
  ctx.lineTo(target.x + 13, target.y);
  ctx.moveTo(target.x, target.y - 13);
  ctx.lineTo(target.x, target.y + 13);
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.beginPath();
  ctx.arc(target.x, target.y, 19, 0, Math.PI * 2);
  ctx.stroke();
  // The stone waiting in the hack.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.arc(hack.x + 16, hack.y, 19, 0, Math.PI * 2);
  ctx.fill();
}

export function drawOverlays(ctx, state) {
  if (state.phase === 'menu') drawMenuOverlay(ctx, state);
  if (state.phase === 'bracket') drawBracketOverlay(ctx, state);
  if (state.phase === 'endRecap' || state.phase === 'matchEnd' || state.phase === 'drillResult') {
    drawRecapOverlay(ctx, state);
  }
  if (state.showHelp) drawHelpOverlay(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(6,18,25,0.55)';
    ctx.fillRect(0, 108, VIEW.width, 492);
    ctx.fillStyle = INK;
    ctx.font = '700 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — the ice waits', 640, 360);
  }
}

function drawMenuOverlay(ctx, state) {
  panel(ctx, 64, 140, 540, 436, 0.94);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'italic 600 16px Georgia, serif';
  ctx.fillText('Dawn on the frozen harbour. Eight stones, one hammer.', 92, 176);
  ctx.fillStyle = INK;
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText('TIDELINE', 92, 218);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = MUTED;
  wrapText(ctx, 'A complete curling match on harbour ice: call the shot, set the weight, feel the stone curl late, and sweep it home past the guards.', 92, 244, 484, 20, 3);
  const modes = [
    ['mode:exhibition', 'EXHIBITION vs AI SKIP'],
    ['mode:tournament', `TIDELINE TROPHY — ${tournamentRoundName(state.tournament.round)}`],
    ['mode:drills', `HARBOUR DRILLS — ${totalLanterns(state.drillProgress)}/36 LANTERNS`],
    ['mode:hotseat', 'TWO SKIPS (HOTSEAT)'],
    ['mode:practice', 'PRACTICE ICE'],
  ];
  modes.forEach(([id, label], i) => {
    drawButton(ctx, state, id, 92, 306 + i * 46, 484, 38, label, { fontSize: 15, primary: i === 0 });
  });
  ctx.fillStyle = MUTED;
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Ends: ${state.totalEnds}   (click to change)`, 92, 556);
  addButton(state, 'cycle-ends', 84, 538, 170, 28);
  ctx.fillText(`AI skip: ${['Club', 'County', 'Championship'][state.difficulty]}   (click)`, 330, 556);
  addButton(state, 'cycle-difficulty', 322, 538, 220, 28);
}

function drawBracketOverlay(ctx, state) {
  panel(ctx, 64, 140, 620, 436, 0.95);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'italic 600 15px Georgia, serif';
  ctx.fillText('Eight rinks. One lantern trophy.', 92, 174);
  ctx.fillStyle = INK;
  ctx.font = '700 32px Georgia, serif';
  ctx.fillText('THE TIDELINE TROPHY', 92, 210);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = MUTED;
  bracketLines(state.tournament).forEach((line, i) => {
    ctx.fillStyle = i === state.tournament.round ? GOLD : MUTED;
    ctx.fillText(line, 92, 248 + i * 30);
  });
  const opponent = tournamentOpponent(state.tournament);
  ctx.fillStyle = INK;
  ctx.font = '15px Georgia, serif';
  wrapText(ctx, state.tournament.trophy
    ? 'Champions of the harbour. The lantern is yours — defend it any time.'
    : `Next: ${opponent.name} of ${opponent.rink} (${opponent.style.toLowerCase()}, rated ${opponent.rating}).`,
  92, 478, 560, 20, 2);
  drawButton(ctx, state, 'start-tournament-match', 92, 508, 320, 42,
    state.tournament.trophy ? 'DEFEND THE TROPHY' : 'TAKE THE ICE', { primary: true, fontSize: 16 });
  drawButton(ctx, state, 'back-menu', 428, 508, 180, 42, 'BACK', { fontSize: 15 });
}

function drawRecapOverlay(ctx, state) {
  panel(ctx, 390, 196, 500, 300, 0.95);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'italic 600 15px Georgia, serif';
  ctx.fillText(state.phase === 'matchEnd' ? 'The harbour bell rings' : state.phase === 'drillResult' ? 'Drill complete' : 'End complete', 640, 238);
  ctx.fillStyle = INK;
  ctx.font = '700 30px Georgia, serif';
  wrapTextCentered(ctx, state.message, 640, 278, 440, 34, 3);
  ctx.fillStyle = MUTED;
  ctx.font = '16px Georgia, serif';
  wrapTextCentered(ctx, state.subMessage, 640, 392, 440, 21, 3);
  const label = state.phase === 'matchEnd' ? 'BACK TO THE CLUBHOUSE'
    : state.phase === 'drillResult' ? 'NEXT DRILL' : 'NEXT END';
  drawButton(ctx, state, 'continue', 500, 428, 280, 44, label, { primary: true, fontSize: 16 });
}

function wrapTextCentered(ctx, text, cx, y, maxWidth, lineHeight, maxLines) {
  const words = String(text).split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, cx, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, cx, y + lines * lineHeight);
}

function drawHelpOverlay(ctx, state) {
  panel(ctx, 300, 130, 680, 452, 0.97);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '700 28px Georgia, serif';
  ctx.fillText('How to curl at Tideline', 336, 176);
  const lines = [
    'AIM — move the mouse over the sheet, or ← →. The gold dots',
    'show the predicted curl; the stone bends late as it slows.',
    'WEIGHT — ↑ ↓ or the mouse wheel. Guard, draw, hack, takeout.',
    'TURN — Q / E choose in-turn or out-turn curl.',
    'CALL — keys 1–5: Draw, Guard, Takeout, Freeze, Peel.',
    'DELIVER — Space or the button. Then HOLD Space (or mouse)',
    'to sweep: sweeping carries the stone farther and holds its',
    'line, and leaves a polished brush trail on the ice.',
    'RULES — 8 stones each per end. Closest stone scores; every',
    'stone beating their best counts. Hammer throws last and',
    'passes to the team that did not score; blank ends keep it.',
    'Guards are protected until the fifth stone (free-guard zone).',
    'Stones short of the far hog line come off. Tie? Extra end.',
    'R — replay the last shot.  P — pause.  Esc — clubhouse.',
  ];
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = MUTED;
  lines.forEach((line, i) => ctx.fillText(line, 336, 212 + i * 24));
  drawButton(ctx, state, 'help', 540, 522, 200, 40, 'BACK TO THE ICE', { primary: true });
}

export function drillBannerText(state) {
  const drill = DRILLS[state.drillIndex % DRILLS.length];
  return `${drill.name} — ${drill.target}`;
}
