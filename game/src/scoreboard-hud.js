// Scoreboard and panels in the sport's own spirit: team names, big score,
// end and hammer always on screen, stones remaining as granite pips, the
// called shot, weight meter, and a house-cam inset. Buttons register here
// and the input module hit-tests them.

import { SHEET, VIEW, worldToScreen, clamp } from './rink-geometry.js';
import { TEAMS, endLabel, scoreEnd } from './match-rules-scoring.js';
import { SHOT_CALLS } from './ai-skip-strategy.js';
import { describeWeight } from './ice-physics-curl.js';
import { tournamentRoundName, bracketLines, tournamentOpponent, RIVAL_SKIPS } from './tournament-bracket.js';
import { DRILLS, totalLanterns } from './drills-challenges.js';
import { venueById } from './venues-harbour-scenes.js';
import { handleSetById, teamColoursWithHandles } from './stone-handle-sets.js';
import { leagueTable, seasonPhaseName, playerFixture, seasonPlayoffOpponent } from './season-league-table.js';
import { badgeProgress, nextBadgeHint } from './achievements-badges.js';
import { commentaryForPosition } from './commentary-ticker.js';
import { rhythmLabel } from './sweeping-rhythm.js';
import { shotChartPoints, chartSummaryLine } from './shot-chart-recap.js';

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
  ctx.fillText(`Harbour Ice Curling · ${venueById(state.venue).name}`, 32, 64);
  ctx.fillStyle = MUTED;
  ctx.font = '13px Georgia, serif';
  const modeText = state.mode === 'tournament'
    ? `Tideline Trophy · ${tournamentRoundName(state.tournament.round)}`
    : state.mode === 'season' ? `Tideline Season · ${seasonPhaseName(state.season)}`
    : state.mode === 'drills' ? `Harbour Drills · ${totalLanterns(state.drillProgress)}/72 lanterns`
    : state.mode === 'hotseat' ? 'Two skips, one sheet'
    : state.mode === 'practice' ? 'Practice ice'
    : `Exhibition vs ${state.opponentName}`;
  ctx.fillText(modeText, 32, 88);
  // Centre scoreboard.
  panel(ctx, 392, 10, 496, 88, 0.92);
  const live = state.stones.filter((s) => !s.removed);
  const counting = scoreEnd(live);
  for (const team of teamColoursWithHandles(TEAMS, state.handleSet)) {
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
    // Stones remaining as granite pips, two rows of four beside the score.
    const remaining = 8 - state.thrownByTeam[team.id];
    for (let i = 0; i < 8; i++) {
      const px = left ? 458 + (i % 4) * 15 : 822 - (i % 4) * 15;
      const py = i < 4 ? 66 : 84;
      ctx.fillStyle = i < remaining ? team.colour : 'rgba(169,196,206,0.25)';
      ctx.beginPath();
      ctx.arc(px, py, 5.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (state.hammer === team.id) {
      drawHammerIcon(ctx, left ? 430 : 850, 48, team.colour);
      ctx.fillStyle = GOLD;
      ctx.font = '700 11px Georgia, serif';
      ctx.textAlign = left ? 'left' : 'right';
      ctx.fillText('HAMMER', left ? 444 : 836, 53);
    }
  }
  // End indicator, centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText(endLabel(state.end, state.totalEnds), 640, 34);
  ctx.fillStyle = MUTED;
  ctx.font = '12.5px Georgia, serif';
  const shotText = counting.team === -1 ? 'House empty'
    : `${TEAMS[counting.team].short} sitting ${counting.points}`;
  ctx.fillText(shotText, 640, 51);
  // Club scoreboard grid: one column per end, a row per team.
  const gridTeams = teamColoursWithHandles(TEAMS, state.handleSet);
  const cellW = Math.min(26, 208 / Math.max(state.totalEnds, 1));
  const gridX = 640 - (cellW * state.totalEnds) / 2;
  ctx.font = '700 11px Georgia, serif';
  for (let e = 0; e < state.totalEnds; e++) {
    const x = gridX + e * cellW;
    const done = state.endScores[e];
    ctx.fillStyle = e + 1 === state.end ? 'rgba(255,196,64,0.22)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(x + 1, 68, cellW - 2, 26);
    ctx.strokeStyle = e + 1 === state.end ? GOLD : 'rgba(169,196,206,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 1, 68, cellW - 2, 26);
    ctx.fillStyle = e + 1 === state.end ? GOLD : MUTED;
    ctx.font = '700 9.5px Georgia, serif';
    ctx.fillText(String(e + 1), x + cellW / 2, 66);
    for (let teamId = 0; teamId < 2; teamId++) {
      ctx.fillStyle = done && done[teamId] > 0 ? gridTeams[teamId].light : 'rgba(169,196,206,0.55)';
      ctx.font = '700 12px Georgia, serif';
      ctx.fillText(done ? (done[teamId] > 0 ? String(done[teamId]) : '–') : '·',
        x + cellW / 2, teamId === 0 ? 80 : 92);
    }
  }
  // Ice condition and house-cam inset.
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(state.ice.name, 916, 36);
  ctx.fillStyle = MUTED;
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText(state.ice.note, 916, 56);
  ctx.fillText(state.phase === 'aim' ? `${TEAMS[state.turnTeam].name} to throw` : state.phase === 'sliding' ? 'Stone running…' : '', 916, 78);
  if (state.settings.shotClock && state.phase === 'aim' && isHumanTurn(state)) {
    const seconds = Math.max(0, Math.ceil(state.shotClock));
    ctx.fillStyle = seconds <= 10 ? '#ff8a7a' : GOLD;
    ctx.font = '700 14px Georgia, serif';
    ctx.fillText(`⏱ Shot clock ${seconds}s`, 916, 98);
  }
  drawHouseCamInset(ctx, state, 1204, 48, 44);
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
  wrapText(ctx, state.subMessage, 30, 676, 440, 18, 2);
  // Commentary ticker: the skip's read of the end, always running.
  ctx.fillStyle = 'rgba(255,196,64,0.16)';
  ctx.beginPath();
  ctx.roundRect(28, 692, 444, 20, 6);
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.font = '700 11.5px Georgia, serif';
  const ticker = state.commentary || commentaryForPosition(state);
  const tickerText = `🎙 ${ticker}`;
  ctx.fillText(tickerText.length > 74 ? `${tickerText.slice(0, 73)}…` : tickerText, 36, 706);
  // Called-shot buttons.
  const callY = 604;
  SHOT_CALLS.forEach((call, i) => {
    drawButton(ctx, state, `call:${call.id}`, 492 + i * 96, callY, 90, 30, call.label, {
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
  ctx.fillText(`${describeWeight(state.aim.speed)} · ${state.aim.turn > 0 ? 'in-turn ↻' : 'out-turn ↺'}`, meterX, 656);
  // Sweeping rhythm beat: tap Space as the pulse crosses the gold zone.
  const beatX = meterX + 168;
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = '11px Georgia, serif';
  ctx.fillText('BRUSH BEAT', beatX, 656);
  ctx.fillStyle = 'rgba(28,58,72,0.95)';
  ctx.fillRect(beatX + 74, 648, 84, 7);
  ctx.fillStyle = 'rgba(255,196,64,0.55)';
  ctx.fillRect(beatX + 74, 648, 11, 7);
  ctx.fillRect(beatX + 147, 648, 11, 7);
  const pulseX = beatX + 74 + state.rhythm.beatPhase * 84;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(pulseX - 1.5, 645, 3, 13);
  const rhythmText = rhythmLabel(state.rhythm, state.time);
  if (rhythmText) {
    ctx.fillStyle = state.rhythm.lastQuality === 'perfect' ? GOLD : INK;
    ctx.font = '700 11.5px Georgia, serif';
    ctx.fillText(rhythmText, beatX + 74, 642);
  }
  // Sweep stamina.
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = '11px Georgia, serif';
  ctx.fillText('ARMS', meterX + meterW - 74, 656);
  ctx.fillStyle = 'rgba(28,58,72,0.95)';
  ctx.fillRect(meterX + meterW - 66, 648, 66, 7);
  ctx.fillStyle = state.sweepTeam.stamina > 0.35 ? '#7fd4a8' : '#ffc440';
  ctx.fillRect(meterX + meterW - 66, 648, 66 * state.sweepTeam.stamina, 7);
  ctx.textAlign = 'left';
  // Deliver and utility buttons.
  const canDeliver = state.phase === 'aim' && isHumanTurn(state);
  drawButton(ctx, state, 'deliver', 992, 608, 258, 46,
    canDeliver ? 'DELIVER THE STONE  ⏎' : state.phase === 'sliding' ? 'SWEEP ON THE BEAT!  ␣' : '…',
    { primary: canDeliver, fontSize: 17 });
  drawButton(ctx, state, 'toggle-prediction', 992, 664, 82, 34, state.settings.prediction ? 'LINE ON' : 'LINE OFF', { fontSize: 12 });
  drawButton(ctx, state, 'toggle-sound', 1082, 664, 82, 34, state.settings.sound ? 'SOUND ON' : 'MUTED', { fontSize: 12 });
  drawButton(ctx, state, 'help', 1172, 664, 78, 34, 'HELP', { fontSize: 12 });
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(169,196,206,0.75)';
  ctx.font = '11px Georgia, serif';
  ctx.fillText('Q/E turn · 1–5 call · V venue · H help', 992, 712);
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
  if (state.phase === 'seasonTable') drawSeasonTableOverlay(ctx, state);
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
  panel(ctx, 64, 132, 552, 452, 0.94);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'italic 600 16px Georgia, serif';
  ctx.fillText(`${venueById(state.venue).tagline}. Eight stones, one hammer.`, 92, 164);
  ctx.fillStyle = INK;
  ctx.font = '700 38px Georgia, serif';
  ctx.fillText('TIDELINE', 92, 202);
  ctx.font = '14.5px Georgia, serif';
  ctx.fillStyle = MUTED;
  wrapText(ctx, 'A complete curling match on harbour ice: call the shot, set the weight, feel the stone curl late, and sweep it home past the guards.', 92, 226, 496, 19, 2);
  const badges = badgeProgress(state);
  const modes = [
    ['mode:exhibition', `EXHIBITION vs ${RIVAL_SKIPS.length} RIVAL SKIPS`],
    ['mode:tournament', `TIDELINE TROPHY — ${tournamentRoundName(state.tournament.round)}`],
    ['mode:season', `TIDELINE SEASON — ${seasonPhaseName(state.season)}`],
    ['mode:drills', `HARBOUR DRILLS — ${totalLanterns(state.drillProgress)}/72 LANTERNS`],
    ['mode:hotseat', 'TWO SKIPS (HOTSEAT)'],
    ['mode:practice', `PRACTICE ICE · BADGES ${badges.earned}/${badges.total}`],
  ];
  modes.forEach(([id, label], i) => {
    drawButton(ctx, state, id, 92, 272 + i * 42, 496, 35, label, { fontSize: 14.5, primary: i === 0 });
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Ends: ${state.totalEnds} (click)`, 92, 548);
  addButton(state, 'cycle-ends', 84, 530, 140, 28);
  ctx.fillText(`AI: ${['Club', 'County', 'Championship'][state.difficulty]} (click)`, 238, 548);
  addButton(state, 'cycle-difficulty', 230, 530, 150, 28);
  ctx.fillText(`Venue: ${venueById(state.venue).name} (V)`, 402, 548);
  addButton(state, 'cycle-venue', 394, 530, 200, 28);
  ctx.font = 'italic 12.5px Georgia, serif';
  ctx.fillText(`Handles: ${handleSetById(state.handleSet).name} (click) · ${nextBadgeHint(state)}`, 92, 572);
  addButton(state, 'cycle-handles', 84, 554, 230, 24);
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

// The season league table over the live sheet: eight rinks, points,
// shot difference, and the next fixture under the lanterns.
function drawSeasonTableOverlay(ctx, state) {
  panel(ctx, 52, 132, 596, 452, 0.96);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'italic 600 15px Georgia, serif';
  ctx.fillText('Eight rinks, seven rounds, one season champion.', 80, 162);
  ctx.fillStyle = INK;
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText('THE TIDELINE SEASON', 80, 196);
  ctx.font = '700 12.5px Georgia, serif';
  ctx.fillStyle = MUTED;
  ctx.fillText('#   RINK                    SKIP                    P   W   L    +/-    PTS', 80, 224);
  const table = leagueTable(state.season);
  table.forEach((row, i) => {
    const y = 248 + i * 30;
    if (row.index === 0) {
      ctx.fillStyle = 'rgba(255,196,64,0.18)';
      ctx.beginPath();
      ctx.roundRect(72, y - 19, 560, 27, 6);
      ctx.fill();
    }
    if (i === 3) {
      ctx.strokeStyle = 'rgba(255,196,64,0.6)';
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(72, y + 11);
      ctx.lineTo(632, y + 11);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = row.colour;
    ctx.beginPath();
    ctx.arc(96, y - 5, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = row.index === 0 ? GOLD : INK;
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(String(i + 1), 80, y);
    ctx.fillText(row.name, 112, y);
    ctx.fillStyle = MUTED;
    ctx.font = '13.5px Georgia, serif';
    ctx.fillText(row.skip, 292, y);
    ctx.fillStyle = INK;
    ctx.font = '700 14px Georgia, serif';
    const diff = row.pointsFor - row.pointsAgainst;
    ctx.fillText(`${row.played}    ${row.won}    ${row.lost}    ${diff >= 0 ? '+' : ''}${diff}`, 452, y);
    ctx.fillStyle = GOLD;
    ctx.fillText(String(row.leaguePoints), 604, y);
  });
  ctx.fillStyle = MUTED;
  ctx.font = 'italic 12.5px Georgia, serif';
  ctx.fillText('Top four reach the semi-finals (dashed line).', 80, 500);
  const fixture = playerFixture(state.season);
  const playoff = state.season.round === 7 ? seasonPlayoffOpponent(state.season) : null;
  ctx.fillStyle = INK;
  ctx.font = '15px Georgia, serif';
  const nextText = state.season.champion
    ? 'Champions of the harbour season — defend it any time.'
    : state.season.eliminated
      ? 'The season ends here. A new season awaits.'
      : fixture
        ? `Next: ${fixture.opponent.name} (${fixture.opponent.skip}, rated ${fixture.opponent.rating})`
        : playoff
          ? `Semi-final: ${playoff.name} (${playoff.skip})`
          : 'The season final, under the lanterns.';
  ctx.fillText(nextText, 80, 524);
  drawButton(ctx, state, 'start-season-match', 80, 536, 330, 40,
    state.season.champion || state.season.eliminated ? 'NEW SEASON' : 'TAKE THE ICE',
    { primary: true, fontSize: 16 });
  drawButton(ctx, state, 'back-menu', 426, 536, 170, 40, 'BACK', { fontSize: 15 });
}

function drawRecapOverlay(ctx, state) {
  panel(ctx, 330, 186, 620, 320, 0.96);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'italic 600 15px Georgia, serif';
  ctx.fillText(state.phase === 'matchEnd' ? 'The harbour bell rings' : state.phase === 'drillResult' ? 'Drill complete' : 'End complete', 560, 226);
  ctx.fillStyle = INK;
  ctx.font = '700 28px Georgia, serif';
  wrapTextCentered(ctx, state.message, 560, 264, 400, 32, 3);
  ctx.fillStyle = MUTED;
  ctx.font = '15.5px Georgia, serif';
  wrapTextCentered(ctx, state.subMessage, 560, 366, 400, 21, 3);
  if (state.lastFeedback) {
    ctx.fillStyle = GOLD;
    ctx.font = 'italic 600 14px Georgia, serif';
    wrapTextCentered(ctx, state.lastFeedback, 560, 424, 400, 19, 2);
  }
  drawShotChartCard(ctx, state, 838, 318, 78);
  const label = state.phase === 'matchEnd' ? 'BACK TO THE CLUBHOUSE'
    : state.phase === 'drillResult' ? 'NEXT DRILL' : 'NEXT END';
  drawButton(ctx, state, 'continue', 420, 448, 280, 44, label, { primary: true, fontSize: 16 });
}

// Mini house with every charted stone of the end, numbered in throw order.
function drawShotChartCard(ctx, state, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#e9f4f7';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  const scale = r / (SHEET.houseRadius + 0.7);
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
  const colours = teamColoursWithHandles(TEAMS, state.handleSet);
  for (const point of shotChartPoints(state.chart)) {
    const dx = (point.x - SHEET.teeX) * scale;
    const dy = point.y * scale;
    if (Math.hypot(dx, dy) > r + 4) continue;
    ctx.fillStyle = colours[point.team].colour;
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22333d';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 9px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(point.number), cx + dx, cy + dy + 3);
  }
  ctx.restore();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = MUTED;
  ctx.font = '700 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHOT CHART', cx, cy + r + 18);
  ctx.font = 'italic 11.5px Georgia, serif';
  wrapTextCentered(ctx, chartSummaryLine(state.chart), cx, cy + r + 36, 190, 15, 2);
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
    'DELIVER — Space or the button. Then TAP Space (or mouse) on',
    'the brush beat to sweep: perfect strokes carry the stone',
    'farther, hold its line, and polish a trail into the ice.',
    'VENUES — V cycles dawn, lantern night, snowfall, golden dusk.',
    'Season league, Trophy knockout, 24 drills, 24 badges await.',
    'RULES — 8 stones each per end. Closest stone scores; every',
    'stone beating their best counts. Hammer throws last and',
    'passes to the team that did not score; blank ends keep it.',
    'Guards are protected until the fifth stone (free-guard zone).',
    'Stones short of the far hog line come off. Tie? Extra end.',
    'R — replay the last shot.  P — pause.  Esc — clubhouse.',
  ];
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = MUTED;
  lines.forEach((line, i) => ctx.fillText(line, 336, 208 + i * 21.5));
  drawButton(ctx, state, 'help', 540, 534, 200, 40, 'BACK TO THE ICE', { primary: true });
}

export function drillBannerText(state) {
  const drill = DRILLS[state.drillIndex % DRILLS.length];
  return `${drill.name} — ${drill.target}`;
}
