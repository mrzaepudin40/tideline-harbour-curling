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
import { careerSummaryLine, careerHonoursLine, careerOpponent, careerDivision } from './career-divisions.js';
import { labSummaryLine, labPresetPositions } from './shot-lab-designer.js';
import { tacticsOfferForEnd, describeTacticCard } from './tactics-cards.js';
import { playByPlayLines } from './play-by-play-feed.js';
import { buildMatchReport, matchReportHeadline } from './match-report-card.js';
import { wearSummaryLine } from './ice-wear-map.js';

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
  ctx.font = '700 35px Georgia, serif';
  ctx.fillText('TIDELINE', 28, 44);
  ctx.fillStyle = GOLD;
  ctx.font = 'italic 600 16px Georgia, serif';
  ctx.fillText(`Harbour Ice Curling · ${venueById(state.venue).name}`, 30, 66);
  ctx.fillStyle = MUTED;
  ctx.font = '13.5px Georgia, serif';
  const modeText = state.mode === 'tournament'
    ? `Tideline Trophy · ${tournamentRoundName(state.tournament.round)}`
    : state.mode === 'season' ? `Tideline Season · ${seasonPhaseName(state.season)}`
    : state.mode === 'career' ? `Tideline Career · ${careerDivision(state.career).name}`
    : state.mode === 'drills' ? `Harbour Drills · ${totalLanterns(state.drillProgress)}/108 lanterns`
    : state.mode === 'shotlab' ? 'Shot Lab — design the puzzle'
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
    ctx.font = '700 19px Georgia, serif';
    const displayName = team.id === 1 && state.mode !== 'hotseat' ? state.opponentName.toUpperCase() : team.name.toUpperCase();
    ctx.fillText(displayName.slice(0, 18), nameX, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 54px Georgia, serif';
    ctx.fillText(String(state.score[team.id]), left ? 416 : 864, 88);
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
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText(endLabel(state.end, state.totalEnds), 640, 36);
  ctx.fillStyle = INK;
  ctx.font = '700 13.5px Georgia, serif';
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
  ctx.font = '700 22px Georgia, serif';
  wrapText(ctx, state.message, 30, 632, 440, 24, 2);
  ctx.fillStyle = MUTED;
  ctx.font = 'italic 14.5px Georgia, serif';
  wrapText(ctx, state.subMessage, 30, 672, 440, 18, 2);
  // Play-by-play feed: the last stone called back, then the skip's read.
  ctx.fillStyle = 'rgba(255,196,64,0.16)';
  ctx.beginPath();
  ctx.roundRect(28, 686, 444, 26, 6);
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.font = '700 11.5px Georgia, serif';
  const feedLines = playByPlayLines(state.feed, 1);
  const ticker = feedLines[0] || state.commentary || commentaryForPosition(state);
  const tickerText = `🎙 ${ticker}`;
  ctx.fillText(tickerText.length > 74 ? `${tickerText.slice(0, 73)}…` : tickerText, 36, 703);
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
  ctx.fillText(`${describeWeight(state.aim.speed)} · ${state.aim.turn > 0 ? 'in-turn ↻' : 'out-turn ↺'} · spin ${(state.aim.spin || 1).toFixed(2)}×`, meterX, 656);
  // Sweeping rhythm beat: tap Space as the pulse crosses the gold zone.
  const beatX = meterX + 216;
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
    ctx.textAlign = 'right';
    ctx.fillText(rhythmText, meterX + meterW, 642);
    ctx.textAlign = 'left';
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
  drawButton(ctx, state, 'toggle-prediction', 992, 664, 78, 34, state.settings.prediction ? 'LINE ON' : 'LINE OFF', { fontSize: 11.5 });
  drawButton(ctx, state, 'toggle-sound', 1076, 664, 78, 34, state.settings.sound ? 'SOUND ON' : 'MUTED', { fontSize: 11.5 });
  // Rotation dial buttons: how hard the delivered stone will curl.
  drawButton(ctx, state, 'spin:-', 1160, 664, 42, 34, 'SPIN −', { fontSize: 11.5 });
  drawButton(ctx, state, 'spin:+', 1208, 664, 42, 34, 'SPIN +', { fontSize: 11.5 });
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(169,196,206,0.75)';
  ctx.font = '11px Georgia, serif';
  ctx.fillText('Q/E turn · Z/X spin · 1–5 call · V venue · H help', 992, 712);
}

export function isHumanTurn(state) {
  if (state.mode === 'hotseat' || state.mode === 'practice' || state.mode === 'drills'
    || state.mode === 'shotlab') return true;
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
  // Target marker where the skip holds the broom: crosshair inside a
  // pulsing gold ring so the called spot reads at any size.
  const target = worldToScreen(state.aim.targetX, state.aim.targetY);
  const pulse = 19 + Math.sin(state.time * 4.2) * 4;
  ctx.strokeStyle = 'rgba(255,196,64,0.45)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(target.x, target.y, pulse + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(target.x - 14, target.y);
  ctx.lineTo(target.x + 14, target.y);
  ctx.moveTo(target.x, target.y - 14);
  ctx.lineTo(target.x, target.y + 14);
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(target.x, target.y, pulse, 0, Math.PI * 2);
  ctx.stroke();
  // The stone waiting in the hack.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.arc(hack.x + 16, hack.y, 19, 0, Math.PI * 2);
  ctx.fill();
}

// The called-shot banner over the sheet: call, hammer and end in one
// glance — the sport's own language, big enough for a thumbnail.
export function drawCalledShotBanner(ctx, state) {
  if (!['aim', 'sliding', 'aiThink'].includes(state.phase)) return;
  if (state.mode === 'menu') return;
  const call = SHOT_CALLS.find((c) => c.id === state.aim.call);
  const hammerTeam = TEAMS[state.hammer];
  const text = `${call ? call.label : 'DRAW'} CALLED · ${hammerTeam.short} HAMMER · END ${state.end}/${state.totalEnds}`;
  ctx.font = '700 19px Georgia, serif';
  const width = ctx.measureText(text).width + 44;
  const x = 640 - width / 2;
  ctx.fillStyle = 'rgba(8,24,33,0.88)';
  ctx.beginPath();
  ctx.roundRect(x, 142, width, 34, 17);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(text, 640, 165);
}

export function drawOverlays(ctx, state) {
  if (state.phase === 'menu') drawMenuOverlay(ctx, state);
  if (state.phase === 'bracket') drawBracketOverlay(ctx, state);
  if (state.phase === 'seasonTable') drawSeasonTableOverlay(ctx, state);
  if (state.phase === 'careerTable') drawCareerOverlay(ctx, state);
  if (state.phase === 'lab') drawShotLabOverlay(ctx, state);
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
  panel(ctx, 52, 126, 576, 464, 0.94);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'italic 600 14.5px Georgia, serif';
  wrapText(ctx, `${venueById(state.venue).tagline}. Eight stones, one hammer.`, 80, 154, 520, 17, 1);
  ctx.fillStyle = INK;
  ctx.font = '700 36px Georgia, serif';
  ctx.fillText('TIDELINE', 80, 190);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = MUTED;
  wrapText(ctx, 'A complete curling match on harbour ice: call the shot, set weight and spin, feel the stone curl late, sweep it home past the guards.', 80, 212, 520, 18, 2);
  const badges = badgeProgress(state);
  const modes = [
    ['mode:exhibition', `EXHIBITION vs ${RIVAL_SKIPS.length} RIVAL SKIPS`],
    ['mode:career', `TIDELINE CAREER — ${careerDivision(state.career).name.toUpperCase()}`],
    ['mode:season', `TIDELINE SEASON — ${seasonPhaseName(state.season)}`],
    ['mode:tournament', `TIDELINE TROPHY — ${tournamentRoundName(state.tournament.round)}`],
    ['mode:drills', `HARBOUR DRILLS — ${totalLanterns(state.drillProgress)}/108 LANTERNS`],
    ['mode:shotlab', 'SHOT LAB — DESIGN THE PUZZLE'],
    ['mode:hotseat', 'TWO SKIPS (HOTSEAT)'],
    ['mode:practice', `PRACTICE ICE · BADGES ${badges.earned}/${badges.total}`],
  ];
  modes.forEach(([id, label], i) => {
    drawButton(ctx, state, id, 80, 246 + i * 36, 520, 30, label, { fontSize: 13.5, primary: i === 0 });
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = '12.5px Georgia, serif';
  ctx.fillText(`Ends: ${state.totalEnds} (click)`, 80, 552);
  addButton(state, 'cycle-ends', 72, 536, 130, 26);
  ctx.fillText(`AI: ${['Club', 'County', 'Championship'][state.difficulty]} (click)`, 216, 552);
  addButton(state, 'cycle-difficulty', 208, 536, 160, 26);
  ctx.fillText(`Venue: ${venueById(state.venue).name} (V)`, 390, 552);
  addButton(state, 'cycle-venue', 382, 536, 220, 26);
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText(`Handles: ${handleSetById(state.handleSet).name} (click) · ${nextBadgeHint(state)}`, 80, 576);
  addButton(state, 'cycle-handles', 72, 560, 240, 24);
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

// The career board: division ladder, season points, the rivalry that
// follows you up the harbour, and honours on the clubhouse wall.
function drawCareerOverlay(ctx, state) {
  panel(ctx, 52, 132, 620, 452, 0.96);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'italic 600 15px Georgia, serif';
  ctx.fillText('Season after season up the harbour ladder.', 80, 162);
  ctx.fillStyle = INK;
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText('THE TIDELINE CAREER', 80, 196);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = GOLD;
  wrapText(ctx, careerSummaryLine(state.career), 80, 228, 560, 20, 2);
  ctx.fillStyle = MUTED;
  ctx.font = '14px Georgia, serif';
  ctx.fillText(careerHonoursLine(state.career), 80, 272);
  const opponent = careerOpponent(state.career);
  ctx.fillStyle = INK;
  ctx.font = '15.5px Georgia, serif';
  wrapText(ctx, `Next: ${opponent.name} of ${opponent.rink} — ${opponent.style.toLowerCase()}, rated ${opponent.rating}, at ${venueById(state.venue).name}.`,
    80, 304, 560, 21, 2);
  // The division ladder, your rung lit.
  ctx.font = '700 13px Georgia, serif';
  ['Harbour League', 'County Division', 'Championship', 'Lantern Premier'].forEach((name, i) => {
    const y = 356 + i * 24;
    ctx.fillStyle = i === state.career.division ? 'rgba(255,196,64,0.20)' : 'rgba(255,255,255,0.04)';
    ctx.beginPath();
    ctx.roundRect(76, y - 16, 300, 21, 5);
    ctx.fill();
    ctx.fillStyle = i === state.career.division ? GOLD : MUTED;
    ctx.fillText(`${i === state.career.division ? '▶' : '·'} ${name}`, 86, y);
  });
  ctx.fillStyle = MUTED;
  ctx.font = '13.5px Georgia, serif';
  const history = state.career.history.slice(-4);
  if (history.length) {
    ctx.fillText('Clubhouse wall:', 396, 356);
    history.forEach((line, i) => wrapText(ctx, `· ${line}`, 396, 380 + i * 30, 256, 15, 2));
  } else {
    wrapText(ctx, 'Eight matches a season. Fourteen points and you go up a division; four or fewer and you drop. One rival keeps finding you.', 396, 356, 256, 19, 4);
  }
  drawButton(ctx, state, 'start-career-match', 80, 520, 330, 42, 'TAKE THE ICE', { primary: true, fontSize: 16 });
  drawButton(ctx, state, 'back-menu', 426, 520, 170, 42, 'BACK', { fontSize: 15 });
}

// The Shot Lab bench: place stones with the mouse, load a preset puzzle,
// read the position code, then throw one stone at your own design.
function drawShotLabOverlay(ctx, state) {
  panel(ctx, 52, 132, 470, 300, 0.95);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'italic 600 15px Georgia, serif';
  ctx.fillText('Design the house. Throw one stone. Share the code.', 76, 162);
  ctx.fillStyle = INK;
  ctx.font = '700 29px Georgia, serif';
  ctx.fillText('🧪 THE SHOT LAB', 76, 196);
  ctx.fillStyle = MUTED;
  ctx.font = '13.5px Georgia, serif';
  const preset = labPresetPositions()[state.lab.presetIndex];
  wrapText(ctx, `Preset: ${preset.name} — ${preset.task}. Click the sheet to place a ${state.lab.placingTeam === 0 ? 'RED' : 'TEAL'} stone.`,
    76, 222, 424, 18, 3);
  ctx.fillStyle = GOLD;
  ctx.font = '700 13px Georgia, serif';
  wrapText(ctx, labSummaryLine(state.lab), 76, 272, 424, 17, 2);
  const buttons = [
    ['lab:team', state.lab.placingTeam === 0 ? 'PLACE: RED' : 'PLACE: TEAL'],
    ['lab:preset', 'NEXT PRESET'],
    ['lab:undo', 'UNDO STONE'],
    ['lab:clear', 'CLEAR'],
  ];
  buttons.forEach(([id, label], i) => {
    drawButton(ctx, state, id, 76 + (i % 2) * 216, 306 + Math.floor(i / 2) * 42, 208, 34, label, { fontSize: 13 });
  });
  drawButton(ctx, state, 'lab:throw', 76, 392, 424, 36, 'THROW ONE STONE AT IT  ⏎', { primary: true, fontSize: 15 });
}

function drawRecapOverlay(ctx, state) {
  panel(ctx, 290, 150, 700, 404, 0.96);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'italic 600 15px Georgia, serif';
  ctx.fillText(state.phase === 'matchEnd' ? matchReportHeadline(state)
    : state.phase === 'drillResult' ? 'Drill complete' : 'End complete', 560, 184);
  ctx.fillStyle = INK;
  ctx.font = '700 26px Georgia, serif';
  wrapTextCentered(ctx, state.message, 560, 218, 430, 30, 2);
  ctx.fillStyle = MUTED;
  ctx.font = '14.5px Georgia, serif';
  wrapTextCentered(ctx, state.subMessage, 560, 282, 430, 20, 2);
  drawShotChartCard(ctx, state, 862, 252, 72);
  if (state.phase === 'matchEnd') {
    // The match report card: percentages, turning point, promises kept.
    const report = buildMatchReport(state);
    ctx.textAlign = 'left';
    ctx.fillStyle = GOLD;
    ctx.font = '700 13px Georgia, serif';
    ctx.fillText('📋 MATCH REPORT', 330, 330);
    ctx.fillStyle = INK;
    ctx.font = '13.5px Georgia, serif';
    report.lines.slice(0, 6).forEach((line, i) => {
      wrapText(ctx, line, 330, 354 + i * 21, 620, 17, 1);
    });
    const feed = playByPlayLines(state.feed, 1);
    if (feed[0]) {
      ctx.fillStyle = MUTED;
      ctx.font = 'italic 12.5px Georgia, serif';
      wrapText(ctx, `🎙 ${feed[0]}`, 330, 488, 620, 16, 1);
    }
    drawButton(ctx, state, 'continue', 500, 502, 280, 42, 'BACK TO THE CLUBHOUSE', { primary: true, fontSize: 15 });
  } else if (state.phase === 'endRecap') {
    // Tactics cards: pick the plan for the next end.
    ctx.textAlign = 'left';
    ctx.fillStyle = GOLD;
    ctx.font = '700 13px Georgia, serif';
    ctx.fillText(`🃏 PICK THE PLAN FOR END ${state.end + 1} — ${wearSummaryLine(state.wearMap)}`, 330, 330);
    tacticsOfferForEnd(state.end + 1).forEach((card, i) => {
      const x = 330 + i * 212;
      drawButton(ctx, state, `tactic:${card.id}`, x, 346, 204, 92, '',
        { active: state.tactic && state.tactic.id === card.id });
      ctx.textAlign = 'left';
      ctx.fillStyle = INK;
      ctx.font = '700 14.5px Georgia, serif';
      ctx.fillText(`${card.icon} ${card.name}`, x + 12, 372);
      ctx.fillStyle = MUTED;
      ctx.font = '11.5px Georgia, serif';
      wrapText(ctx, card.blurb, x + 12, 392, 182, 14, 3);
    });
    ctx.fillStyle = MUTED;
    ctx.font = 'italic 12px Georgia, serif';
    ctx.fillText(describeTacticCard(state.tactic), 330, 464);
    drawButton(ctx, state, 'continue', 500, 478, 280, 42, 'NEXT END', { primary: true, fontSize: 16 });
  } else {
    if (state.lastFeedback) {
      ctx.fillStyle = GOLD;
      ctx.font = 'italic 600 14px Georgia, serif';
      ctx.textAlign = 'center';
      wrapTextCentered(ctx, state.lastFeedback, 560, 420, 430, 19, 2);
    }
    drawButton(ctx, state, 'continue', 420, 478, 280, 44, 'NEXT DRILL', { primary: true, fontSize: 16 });
  }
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
    'SPIN — Z / X wind the rotation dial: more spin, more curl.',
    'CALL — keys 1–5: Draw, Guard, Takeout, Freeze, Peel.',
    'DELIVER — Space or the button. Then TAP Space (or mouse) on',
    'the brush beat to sweep: perfect strokes carry the stone',
    'farther, hold its line, and polish a lane into the ice —',
    'later stones run quick and straight through polished lanes,',
    'and grip and curl on rough traffic patches. Read the map!',
    'TACTICS — between ends pick a card; the rink plays to it.',
    'VENUES — V cycles six harbours: dawn to festival fireworks.',
    'Career divisions, Season, Trophy, 36 drills, Shot Lab,',
    '36 badges and 24 rival skips await.',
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
