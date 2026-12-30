// Tideline — Harbour Ice Curling. Main loop and match flow: modes
// (exhibition, career divisions, season, trophy, drills, shot lab,
// hotseat, practice), ends, hammer, tactics cards between ends, the
// living ice wear map, play-by-play feed, AI skip turns with two-ply
// championship lookahead, sweeping, scoring and the match report.
// Original game, art and sound; runs offline from static files.

import { SHEET, clamp, seededRandom, worldToScreen } from './rink-geometry.js';
import { makeStone, deliverStone, stepStoneOnIce, simulateDelivery, speedForDistance, describeWeight } from './ice-physics-curl.js';
import { collideStones, anyStoneMoving, settleStones } from './stone-collisions.js';
import { TEAMS, scoreEnd, applyStoneRemovals, checkFreeGuardViolation, snapshotGuards, nextHammer } from './match-rules-scoring.js';
import { SHOT_CALLS, chooseAiDelivery, skipCallCommentary } from './ai-skip-strategy.js';
import { updateSweeping, recordBrushTrail, recordStoneTrack, sweepCall } from './sweeping-brush.js';
import { drawHarbourBackdrop, drawBrushTrails } from './render-sheet-ice.js';
import { drawStone, drawPlayersAroundStone, drawGulls } from './render-stones-players.js';
import { drawScoreboard, drawBottomPanel, drawOverlays, drawAimGuide, drawCalledShotBanner, isHumanTurn, drillBannerText } from './scoreboard-hud.js';
import { attachInput, clampAimSpeed, clampAimAngle } from './input-aim-weight.js';
import { makeGameState, saveProgress, loadProgress, iceForEnd } from './game-state.js';
import { tournamentOpponent, tournamentRoundName, advanceTournament, makeTournament, exhibitionOpponent } from './tournament-bracket.js';
import { DRILLS, gradeDrillShot } from './drills-challenges.js';
import { startRecording, recordFrame, stopRecording, makeReplayPlayer, advanceReplay, endRecapLines, replayTrajectoryPoints } from './replay-and-recap.js';
import { nextVenueId, venueById, venueForRound } from './venues-harbour-scenes.js';
import { nextHandleSetId, handleSetById } from './stone-handle-sets.js';
import { makeSeason, playerFixture, recordSeasonRound, seasonPlayoffOpponent, seasonPhaseName } from './season-league-table.js';
import { evaluateBadges } from './achievements-badges.js';
import { commentaryForPosition, commentaryForShotResult, endPlanForSkip } from './commentary-ticker.js';
import { advanceSweepBeat, registerBrushStroke, rhythmEffortCeiling, resetSweepRhythm } from './sweeping-rhythm.js';
import { recordChartStone, closeChartEnd, weightLineFeedback, makeShotChart } from './shot-chart-recap.js';
import { careerOpponent, careerDivision, recordCareerMatch, careerSummaryLine } from './career-divisions.js';
import { labAddStone, labRemoveLastStone, labClearPosition, labLoadPreset, gradeLabThrow, encodeShotLab } from './shot-lab-designer.js';
import { polishLaneWithBrushes, roughenIceWithTraffic, decayWearForNewEnd, makeIceWearMap } from './ice-wear-map.js';
import { tacticCardById, tacticPromiseKept, tacticBonusLine } from './tactics-cards.js';
import { recordPlay, commentaryLineForStone, commentaryLineForEnd, commentaryLineForTactic, venueColourLine, makePlayByPlay } from './play-by-play-feed.js';
import * as audio from './synth-audio-harbour.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');
const state = loadProgress(makeGameState());
state.mouse = { x: 900, y: 355 };
let aiTimer = 0;
let pendingAiDelivery = null;
let guardSnapshot = [];
let audioStarted = false;
let lastTimestamp = performance.now();

function say(message, subMessage = '') {
  state.message = message;
  state.subMessage = subMessage;
  state.commentary = commentaryForPosition(state);
}

// The ice the physics reads: this end's condition plus the living wear
// map both teams have been writing into the sheet.
function currentIce() {
  return { ...state.ice, wearMap: state.wearMap };
}

function awardBadges() {
  const newly = evaluateBadges(state);
  if (newly.length) {
    state.subMessage = `Badge earned: ${newly.map((b) => `${b.icon} ${b.name}`).join(' · ')}`;
    audio.playHarbourBell(1);
  }
  return newly;
}

function placeStone(team, number, x, y, angle = 0.4) {
  const stone = makeStone(team, number);
  stone.x = x; stone.y = y; stone.angle = angle;
  stone.delivered = true;
  return stone;
}

function curvedTrail(fromX, fromY, toX, toY, bend, points = 26) {
  const trail = [];
  for (let i = 0; i <= points; i++) {
    const t = i / points;
    trail.push({
      x: fromX + (toX - fromX) * t,
      y: fromY + (toY - fromY) * t + Math.sin(t * Math.PI) * bend,
      effort: 0.85,
    });
  }
  return trail;
}

// ---------- match setup ----------

function startMatch(mode) {
  state.mode = mode;
  state.score = [0, 0];
  state.endScores = [];
  state.end = 1;
  state.hammer = 0;
  state.wearMap = makeIceWearMap();
  state.feed = makePlayByPlay();
  state.tacticsChosen = 0;
  state.tacticsKept = 0;
  state.stats.matchesPlayed += 1;
  if (mode === 'tournament') {
    if (state.tournament.trophy || !state.tournament.alive) state.tournament = makeTournament();
    const opponent = tournamentOpponent(state.tournament);
    state.opponentName = opponent.name;
    state.difficulty = opponent.difficulty;
    state.totalEnds = state.tournament.round === 2 ? 8 : 6;
    state.venue = venueForRound(state.tournament.round);
  } else if (mode === 'season') {
    if (state.season.champion || state.season.eliminated) state.season = makeSeason();
    const fixture = playerFixture(state.season);
    const playoff = state.season.round >= 7 ? seasonPlayoffOpponent(state.season) : null;
    const opponent = fixture ? fixture.opponent : playoff;
    state.opponentName = opponent ? opponent.skip : 'Captain Wren Okafor';
    state.difficulty = opponent && opponent.rating >= 82 ? 2 : opponent && opponent.rating >= 70 ? 1 : 0;
    state.totalEnds = state.season.round >= 7 ? 8 : 6;
    state.venue = state.season.round >= 8 ? 'aurora' : state.season.round >= 7 ? 'dusk'
      : ['dawn', 'snowfall', 'dusk', 'dawn', 'snowfall', 'dusk', 'dawn'][state.season.round];
  } else if (mode === 'career') {
    const opponent = careerOpponent(state.career);
    const division = careerDivision(state.career);
    state.opponentName = opponent.name;
    state.difficulty = opponent.difficulty;
    state.totalEnds = division.ends;
    state.venue = division.venue;
    state.stats.careerMatches = (state.stats.careerMatches || 0) + 1;
  } else if (mode === 'exhibition') {
    const opponent = exhibitionOpponent(state.difficulty, state.stats.matchesPlayed);
    state.opponentName = opponent.name;
  } else if (mode === 'hotseat') {
    state.opponentName = 'Tidewater';
  }
  state.chart = makeShotChart();
  startEnd();
  const opener = mode === 'tournament'
    ? `${tournamentRoundName(state.tournament.round)} vs ${state.opponentName} · ${venueById(state.venue).name}`
    : mode === 'season'
      ? `${seasonPhaseName(state.season)} vs ${state.opponentName} · ${venueById(state.venue).name}`
      : mode === 'career'
        ? `${careerDivision(state.career).name} vs ${state.opponentName} · ${venueById(state.venue).name}`
        : mode === 'hotseat' ? 'Reds throw first, Tidewater hold the hammer in reserve'
        : `Exhibition vs ${state.opponentName} · ${venueById(state.venue).name}`;
  recordPlay(state.feed, venueColourLine(venueById(state.venue).name, state.stats.matchesPlayed), 'venue');
  recordPlay(state.feed, commentaryLineForTactic(state.tactic, 1), 'tactic');
  say(`${opener}. You hold the hammer.`, 'Call the shot, set weight and spin, deliver with Space.');
}

function startEnd() {
  state.stones = [];
  state.thrownThisEnd = 0;
  state.thrownByTeam = [0, 0];
  state.activeStone = null;
  state.ice = iceForEnd(state.end);
  decayWearForNewEnd(state.wearMap); // re-pebbled, ghost lanes remain
  state.turnTeam = state.hammer === 0 ? 1 : 0; // hammer throws last
  state.phase = 'aim';
  state.shotClock = 45;
  resetSweepRhythm(state.rhythm);
  setCall('draw');
  maybeScheduleAi();
}

function setupDrill(index) {
  state.mode = 'drills';
  state.drillIndex = ((index % DRILLS.length) + DRILLS.length) % DRILLS.length;
  const drill = DRILLS[state.drillIndex];
  state.stones = drill.setup.map((s, i) => placeStone(s.team, i + 1, s.x, s.y, i * 0.7));
  state.score = [0, 0];
  state.end = state.drillIndex + 1;
  state.totalEnds = DRILLS.length;
  state.hammer = 0;
  state.thrownByTeam = [7, 8];
  state.turnTeam = 0;
  state.phase = 'aim';
  setCall(drill.call);
  say(drillBannerText(state), 'One stone. Earn up to three lanterns.');
}

function setupShotLab() {
  state.mode = 'shotlab';
  state.opponentName = 'Tidewater';
  state.phase = 'lab';
  state.score = [0, 0];
  state.end = 1;
  state.totalEnds = 1;
  state.hammer = 0;
  state.thrownByTeam = [7, 8];
  state.turnTeam = 0;
  if (!state.lab.stones.length) labLoadPreset(state.lab, 0);
  syncLabStonesToSheet();
  say('The Shot Lab — design the puzzle.', 'Click the sheet to place stones, then throw one at it.');
}

function syncLabStonesToSheet() {
  state.stones = state.lab.stones.map((s, i) => placeStone(s.team, i + 1, s.x, s.y, i * 0.7));
  // A polished lane into the house, so the lab ice reads like match ice.
  if (state.stones[0]) {
    state.stones[0].brushTrail = curvedTrail(13, -1.6, state.stones[0].x, state.stones[0].y, -0.7);
  }
  state.stats.labDesigned = Math.max(state.stats.labDesigned || 0, state.lab.stones.length);
}

function throwLabStone() {
  state.phase = 'aim';
  state.turnTeam = 0;
  state.thrownByTeam = [7, 8];
  setCall('draw');
  say('One stone at your own puzzle.', 'Call it, set weight and spin, deliver with Space.');
}

function setupPractice() {
  state.mode = 'practice';
  state.stones = [
    placeStone(1, 1, SHEET.teeX - 0.4, 0.25, 0.5),
    placeStone(0, 1, SHEET.farHogX + 2.0, -0.5, 1.1),
    placeStone(1, 2, SHEET.teeX + 0.8, -0.7, 2.0),
  ];
  state.score = [0, 0];
  state.end = 1;
  state.hammer = 0;
  state.thrownByTeam = [0, 0];
  state.turnTeam = 0;
  state.phase = 'aim';
  setCall('draw');
  say('Practice ice — throw as many as you like.', 'Press C to clear the sheet. Colours alternate.');
}

function setupMenuScene() {
  state.mode = 'menu';
  state.opponentName = 'Tidewater';
  state.phase = 'menu';
  state.score = [4, 3];
  state.end = 6;
  state.totalEnds = 8;
  state.hammer = 0;
  state.thrownByTeam = [6, 7];
  state.turnTeam = 0;
  state.stones = stagedCluster();
  say('Welcome to the harbour sheet.', 'Choose a mode to begin.');
}

function stagedCluster() {
  const stones = [
    placeStone(0, 1, SHEET.teeX - 0.35, 0.28, 0.4),
    placeStone(1, 1, SHEET.teeX + 0.55, -0.42, 1.2),
    placeStone(0, 2, SHEET.teeX + 1.05, 0.75, 2.1),
    placeStone(1, 2, SHEET.teeX - 1.25, -0.85, 0.9),
    placeStone(0, 3, SHEET.farHogX + 1.9, 0.15, 1.7),
    placeStone(1, 3, SHEET.farHogX + 2.7, -1.15, 2.6),
    placeStone(1, 4, SHEET.teeX - 0.9, 1.25, 0.2),
    placeStone(0, 4, SHEET.teeX + 0.15, -1.35, 1.5),
  ];
  stones[0].brushTrail = curvedTrail(13, -1.5, SHEET.teeX - 0.35, 0.28, -0.85);
  stones[0].trail = curvedTrail(2, -0.4, SHEET.teeX - 0.35, 0.28, -0.7);
  stones[3].brushTrail = curvedTrail(15, 1.3, SHEET.teeX - 1.25, -0.85, 0.7);
  return stones;
}

// ---------- aiming ----------

function setCall(callId) {
  state.aim.call = callId;
  const live = state.stones.filter((s) => !s.removed);
  const opponents = live.filter((s) => s.team !== state.turnTeam && s.x > SHEET.farHogX);
  const shot = scoreEnd(live).shotStone;
  let targetX = SHEET.teeX;
  let targetY = 0;
  let speed = speedForDistance(SHEET.teeX - SHEET.hackX, state.ice);
  if (callId === 'guard') {
    targetX = SHEET.farHogX + 1.9;
    targetY = shot && shot.team === state.turnTeam ? shot.y * 0.8 : 0;
    speed = speedForDistance(targetX - SHEET.hackX, state.ice) * 0.995;
  } else if (callId === 'takeout' || callId === 'peel' || callId === 'freeze') {
    const target = opponents.sort((a, b) =>
      Math.hypot(a.x - SHEET.teeX, a.y) - Math.hypot(b.x - SHEET.teeX, b.y))[0];
    if (target) {
      targetX = target.x;
      targetY = target.y;
      const base = speedForDistance(target.x - SHEET.hackX, state.ice);
      speed = callId === 'takeout' ? base * 1.24 : callId === 'peel' ? base * 1.42 : base * 1.005;
      if (callId === 'freeze') targetX = target.x - 0.62;
    }
  }
  state.aim.targetX = targetX;
  state.aim.targetY = targetY;
  state.aim.speed = clampAimSpeed(speed);
  aimAtTarget();
}

function aimAtTarget() {
  const curlAllowance = -state.aim.turn * 0.95 * (state.aim.spin || 1)
    * clamp(state.aim.speed / 5.3, 0.7, 1.25);
  state.aim.angle = clampAimAngle(Math.atan2(
    state.aim.targetY + curlAllowance, state.aim.targetX - SHEET.hackX));
}

function predictedPath() {
  if (state.phase !== 'aim') return null;
  const sim = simulateDelivery(state.stones, {
    team: state.turnTeam, angle: state.aim.angle, speed: state.aim.speed,
    turn: state.aim.turn, spin: state.aim.spin || 1, sweep: 0,
  }, currentIce(), (list) => collideStones(list));
  return sim.path;
}

// ---------- delivery ----------

function deliver(delivery) {
  const team = state.turnTeam;
  const number = state.thrownByTeam[team] + 1;
  const stone = makeStone(team, number);
  deliverStone(stone, delivery.angle, delivery.speed, delivery.turn, delivery.spin || 1);
  guardSnapshot = snapshotGuards(state.stones);
  state.stones.push(stone);
  state.activeStone = stone;
  state.thrownByTeam[team] += 1;
  state.thrownThisEnd += 1;
  state.phase = 'sliding';
  state.calledTarget = { x: state.aim.targetX, y: state.aim.targetY, call: state.aim.call };
  resetSweepRhythm(state.rhythm);
  state.sweepTeam.stamina = Math.min(1, state.sweepTeam.stamina + 0.45);
  startRecording(state.recorder, `${TEAMS[team].short} stone ${number}`);
  if (team === state.humanTeam || state.mode === 'hotseat') state.stats.shots += 1;
  say(`${TEAMS[team].name} deliver — ${describeWeight(delivery.speed)}.`,
    isHumanTurn(state) || state.mode === 'hotseat' ? 'Tap Space on the brush beat to sweep it home.' : 'Their sweepers are ready…');
}

function deliverHuman() {
  if (state.phase !== 'aim' || !isHumanTurn(state)) return;
  deliver({
    angle: state.aim.angle, speed: state.aim.speed,
    turn: state.aim.turn, spin: state.aim.spin || 1,
  });
}

function maybeScheduleAi() {
  if (state.mode === 'hotseat' || state.mode === 'practice' || state.mode === 'drills'
    || state.mode === 'shotlab') return;
  if (state.phase !== 'aim' || state.turnTeam === state.humanTeam) return;
  const context = {
    lastStoneOfEnd: state.thrownThisEnd === 15,
    hasHammer: state.hammer === state.turnTeam,
    stonesLeft: 16 - state.thrownThisEnd,
    tacticCard: state.tactic,
    plan: endPlanForSkip({
      scoreDiff: (state.score[state.turnTeam] - state.score[1 - state.turnTeam]),
      endsLeft: state.totalEnds - state.end,
      hasHammer: state.hammer === state.turnTeam,
      stonesLeft: 16 - state.thrownThisEnd,
    }),
  };
  pendingAiDelivery = chooseAiDelivery(state.stones, state.turnTeam, currentIce(),
    state.difficulty, context, Math.random);
  state.aim.call = pendingAiDelivery.call;
  state.phase = 'aiThink';
  aiTimer = 1.05;
  say(`${state.opponentName} calls: ${skipCallCommentary(pendingAiDelivery, state.stones, state.turnTeam)}.`,
    'Watch the line their sweepers take.');
}

function resolveShot() {
  const thrown = state.activeStone;
  stopRecording(state.recorder);
  audio.setStoneRumble(0, false);
  const opponentsBefore = guardSnapshot.filter((s) => s.team !== thrown.team).length;
  const notes = applyStoneRemovals(state.stones, thrown, state.thrownThisEnd);
  const violation = checkFreeGuardViolation(guardSnapshot, state.stones, thrown.team, state.thrownThisEnd);
  if (violation) {
    const guard = state.stones.find((s) => s.id === violation.guardId);
    if (guard) { guard.removed = false; guard.x = violation.restoreX; guard.y = violation.restoreY; guard.vx = 0; guard.vy = 0; }
    thrown.removed = true;
    notes.push('Free-guard zone: guard replaced, thrown stone removed');
  }
  const opponentsAfter = state.stones.filter((s) => !s.removed && s.team !== thrown.team).length;
  if (thrown.team === state.humanTeam) {
    if (opponentsAfter < opponentsBefore) state.stats.takeoutsMade += 1;
    if (!thrown.removed && Math.hypot(thrown.x - SHEET.teeX, thrown.y) <= SHEET.houseRadius) {
      state.stats.drawsMade += 1;
    }
  }
  state.activeStone = null;
  state.sweeping = false;
  const counting = scoreEnd(state.stones.filter((s) => !s.removed));
  recordChartStone(state.chart, thrown, state.calledTarget ? state.calledTarget.call : state.aim.call);
  if (state.calledTarget && (thrown.team === state.humanTeam || state.mode === 'hotseat')) {
    state.lastFeedback = weightLineFeedback(
      thrown, state.calledTarget.x, state.calledTarget.y, state.calledTarget.call).text;
  }
  state.commentary = commentaryForShotResult(thrown, notes, counting);
  recordPlay(state.feed, commentaryLineForStone(state.feed, {
    team: thrown.team,
    number: thrown.number,
    call: state.calledTarget ? state.calledTarget.call : state.aim.call,
    thrown,
    counting,
    end: state.end,
    totalEnds: state.totalEnds,
    score: state.score,
    hammer: state.hammer,
    opponentName: state.opponentName,
  }));
  awardBadges();
  const standing = counting.team === -1 ? 'House empty.'
    : `${TEAMS[counting.team].name} sitting ${counting.points}.`;
  if (state.mode === 'drills') {
    const drill = DRILLS[state.drillIndex];
    const grade = gradeDrillShot(drill, state.stones, thrown);
    const best = Math.max(state.drillProgress[drill.id] || 0, grade.lanterns);
    state.drillProgress[drill.id] = best;
    saveProgress(state);
    state.phase = 'drillResult';
    say(`${'🏮'.repeat(grade.lanterns)}${'·'.repeat(3 - grade.lanterns)} ${drill.name}`,
      grade.lanterns === 3 ? 'Perfect — the lanterns are lit.' : 'Good stone. Run it again from the drills menu for three lanterns.');
    audio.playHarbourBell(Math.max(1, grade.lanterns));
    return;
  }
  if (state.mode === 'practice') {
    state.turnTeam = state.turnTeam === 0 ? 1 : 0;
    state.phase = 'aim';
    setCall(state.aim.call);
    say(standing, notes[0] || 'Practice ice — next stone.');
    return;
  }
  if (state.mode === 'shotlab') {
    const grade = gradeLabThrow(counting.team,
      Math.hypot(thrown.x - SHEET.teeX, thrown.y), thrown.removed);
    state.lab.throws += 1;
    state.lab.bestGrade = grade.grade;
    if (grade.grade === 'solved') {
      state.stats.labSolved = (state.stats.labSolved || 0) + 1;
      audio.playHarbourBell(2);
    }
    awardBadges();
    saveProgress(state);
    state.phase = 'lab';
    // Restore the designed position for the next attempt.
    syncLabStonesToSheet();
    say(grade.text, `Code ${encodeShotLab(state.lab)} — redesign or throw again.`);
    return;
  }
  if (state.thrownThisEnd >= 16) {
    finishEnd(counting);
    return;
  }
  state.turnTeam = state.turnTeam === 0 ? 1 : 0;
  state.phase = 'aim';
  state.shotClock = 45;
  setCall('draw');
  say(notes[0] || standing, `${state.lastFeedback || ''} Stone ${state.thrownThisEnd + 1} of 16 · ${TEAMS[state.turnTeam].name} to throw${state.thrownThisEnd === 15 ? ' — the hammer stone' : ''}.`);
  maybeScheduleAi();
}

function finishEnd(counting) {
  const result = counting;
  if (result.team !== -1) {
    state.score[result.team] += result.points;
    if (result.team === state.humanTeam) {
      state.stats.endsWon += 1;
      state.stats.bestEnd = Math.max(state.stats.bestEnd || 0, result.points);
    }
  }
  closeChartEnd(state.chart);
  state.endScores[state.end - 1] = [
    result.team === 0 ? result.points : 0,
    result.team === 1 ? result.points : 0,
  ];
  const lines = endRecapLines(state.end, result, state.score);
  const kept = tacticPromiseKept(state.tactic, result, state.humanTeam, state.hammer);
  state.tacticsChosen += 1;
  if (kept) state.tacticsKept += 1;
  lines.push(tacticBonusLine(state.tactic, kept));
  recordPlay(state.feed, commentaryLineForEnd(result, state.end, state.score,
    nextHammer(result.team, state.hammer)), 'end');
  const matchOver = state.end >= state.totalEnds && state.score[0] !== state.score[1];
  if (result.points >= 3) audio.playCrowdCheer(true);
  else if (result.points > 0) audio.playCrowdCheer(false);
  if (matchOver) {
    finishMatch(lines);
    return;
  }
  if (state.end >= state.totalEnds && state.score[0] === state.score[1]) {
    state.totalEnds += 1;
    lines.push('Tied — an extra end decides it.');
  }
  state.hammer = nextHammer(result.team, state.hammer);
  state.phase = 'endRecap';
  say(lines[0], `${lines[1]} ${TEAMS[state.hammer].name} hold the hammer.`);
  saveProgress(state);
}

function finishMatch(lines) {
  const won = state.score[0] > state.score[1];
  if (won) {
    state.stats.matchesWon += 1;
    if (state.venue === 'aurora') state.stats.auroraWins = (state.stats.auroraWins || 0) + 1;
    audio.playHarbourBell(3);
    audio.playCrowdCheer(true);
  }
  state.phase = 'matchEnd';
  if (state.mode === 'career') {
    const verdict = recordCareerMatch(state.career, won, state.score[0], state.score[1],
      state.opponentName);
    say(won ? `Career win ${state.score[0]}–${state.score[1]} vs ${state.opponentName}!`
      : `${state.opponentName} take it ${state.score[1]}–${state.score[0]}.`,
    `${verdict} ${careerSummaryLine(state.career)}`);
  } else
  if (state.mode === 'season') {
    if (state.season.round <= 6) {
      recordSeasonRound(state.season, won, state.score[0], state.score[1]);
      if (state.season.round === 7 && !seasonPlayoffOpponent(state.season)) {
        state.season.eliminated = true;
      }
    } else if (state.season.round === 7) {
      if (won) state.season.round = 8; else state.season.eliminated = true;
    } else if (won) {
      state.season.champion = true;
      state.season.round = 9;
    } else {
      state.season.eliminated = true;
    }
    say(won
      ? (state.season.champion ? '👑 SEASON CHAMPIONS — the harbour is yours!' : `Season win ${state.score[0]}–${state.score[1]}. The table moves.`)
      : `${state.opponentName} take it ${state.score[1]}–${state.score[0]}.`,
    lines[1]);
  } else if (state.mode === 'tournament') {
    advanceTournament(state.tournament, won);
    say(won
      ? (state.tournament.trophy ? '🏮 CHAMPIONS — the Lantern Trophy is yours!' : `${tournamentRoundName(state.tournament.round - 1)} won. The harbour roars.`)
      : `${state.opponentName} take it ${state.score[1]}–${state.score[0]}.`,
    won && !state.tournament.trophy ? `Next: ${tournamentOpponent(state.tournament).name}.` : lines[1]);
  } else {
    say(won ? `Harbour Reds win ${state.score[0]}–${state.score[1]}!` : `${state.opponentName} win ${state.score[1]}–${state.score[0]}.`,
      `Shots ${state.stats.shots} · takeouts ${state.stats.takeoutsMade} · draws in house ${state.stats.drawsMade}.`);
  }
  awardBadges();
  saveProgress(state);
}

// ---------- update ----------

function update(dt) {
  state.time += dt;
  advanceSweepBeat(state.rhythm, dt);
  if (state.paused || state.shotStaged) return;
  if (state.phase === 'aim' && state.settings.shotClock && isHumanTurn(state)
    && state.mode !== 'practice' && state.mode !== 'drills') {
    state.shotClock -= dt;
    if (state.shotClock <= 0) {
      state.shotClock = 45;
      say('Shot clock expired — the stone goes as called.', 'The harbour keeps to time.');
      deliverHuman();
      return;
    }
  }
  if (state.replay && state.replay.playing) {
    advanceReplay(state.replay, dt);
    if (!state.replay.playing) state.replay = null;
    return;
  }
  if (state.phase === 'aiThink') {
    aiTimer -= dt;
    if (aiTimer <= 0 && pendingAiDelivery) {
      const delivery = pendingAiDelivery;
      pendingAiDelivery = null;
      state.phase = 'aim';
      deliver(delivery);
      state.aiSweepPlan = delivery.sweepPlan || 0.4;
    }
    return;
  }
  if (state.phase !== 'sliding') {
    updateSweeping(state.sweepTeam, 0, dt);
    return;
  }
  const steps = Math.max(1, Math.round(dt / (1 / 240)));
  const subDt = dt / steps;
  for (let step = 0; step < steps; step++) {
    const active = state.activeStone;
    let effortTarget = 0;
    if (active && active.moving) {
      if (isHumanTurn(state) || state.mode === 'hotseat') {
        // Holding sweeps; tapping on the beat sweeps harder.
        effortTarget = state.sweeping ? rhythmEffortCeiling(state.rhythm) : 0;
      } else {
        // AI sweepers judge the weight: sweep when the stone looks light.
        const speed = Math.hypot(active.vx, active.vy);
        const shortfall = (SHEET.teeX - active.x) - (speed * speed) / (2 * 0.52);
        effortTarget = active.x > 12 && shortfall > -1.5 ? (state.aiSweepPlan || 0.5) : 0.12;
      }
    }
    const effort = updateSweeping(state.sweepTeam, effortTarget, subDt);
    for (const stone of state.stones) {
      if (stone.removed) continue;
      stepStoneOnIce(stone, subDt, currentIce(), stone === active ? effort : 0);
      if (stone.moving) roughenIceWithTraffic(state.wearMap, stone.x, stone.y, 0.35);
    }
    collideStones(state.stones, (a, b, strength) => {
      audio.playGraniteClick(strength);
      spawnImpactParticles(b, strength);
      roughenIceWithTraffic(state.wearMap, b.x, b.y, strength * 1.6);
      if (strength > 1.6) say('Granite on granite — that one is gone!', state.subMessage);
    });
    if (active) {
      recordStoneTrack(active);
      recordBrushTrail(active, effort);
      if (effort > 0.15) polishLaneWithBrushes(state.wearMap, active.x + 0.7, active.y, effort);
      if (effort > 0.3 && Math.random() < 0.3) audio.playBroomSwish(effort);
      const call = sweepCall(effort, Math.hypot(active.vx, active.vy));
      if (call && active.x > SHEET.nearHogX) state.subMessage = call;
    }
  }
  const active = state.activeStone;
  if (active) audio.setStoneRumble(Math.hypot(active.vx, active.vy), state.sweepTeam.effort);
  recordFrame(state.recorder, state.stones, state.sweepTeam.effort);
  settleStones(state.stones);
  if (!anyStoneMoving(state.stones)) resolveShot();
}

function spawnImpactParticles(stone, strength) {
  const rng = seededRandom(Math.floor(state.time * 1000) % 100000);
  for (let i = 0; i < Math.min(26, strength * 9); i++) {
    state.particles.push({
      x: stone.x, y: stone.y,
      vx: (rng() - 0.3) * 2.4, vy: (rng() - 0.5) * 2.4,
      life: 0.55 + rng() * 0.4,
    });
  }
}

function updateParticles(dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

// ---------- render ----------

function render() {
  state.buttons = [];
  drawHarbourBackdrop(ctx, state);
  const replayFrame = state.replay && state.replay.frames.length
    ? state.replay.frames[Math.min(state.replay.frames.length - 1, Math.floor(state.replay.index))]
    : null;
  const displayStones = replayFrame
    ? replayFrame.stones.map((s) => ({ ...s, number: Number(s.id.split('-')[1]) || 1, trail: [], brushTrail: [] }))
    : state.stones.filter((s) => !s.removed);
  drawBrushTrails(ctx, state.stones.filter((s) => !s.removed));
  if (!replayFrame) drawAimGuide(ctx, state, predictedPath());
  const counting = scoreEnd(displayStones);
  const countingIds = new Set(counting.counting.map((s) => s.id));
  if (replayFrame) {
    // Trajectory trace: gold where the brushes were working.
    const trace = replayTrajectoryPoints(state.replay);
    ctx.lineCap = 'round';
    for (let i = 1; i < trace.length; i++) {
      const a = worldToScreen(trace[i - 1].x, trace[i - 1].y);
      const b = worldToScreen(trace[i].x, trace[i].y);
      ctx.strokeStyle = trace[i].sweeping > 0.3 ? 'rgba(255,196,64,0.85)' : 'rgba(255,255,255,0.5)';
      ctx.lineWidth = trace[i].sweeping > 0.3 ? 4.5 : 2.4;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  for (const stone of displayStones) {
    drawStone(ctx, stone, {
      shotRock: counting.shotStone && stone.id === counting.shotStone.id,
      counting: countingIds.has(stone.id),
      time: state.time,
      handleSet: state.handleSet,
    });
  }
  if (!replayFrame) drawPlayersAroundStone(ctx, state);
  // Ice spray particles.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const particle of state.particles) {
    const p = worldToScreen(particle.x, particle.y);
    ctx.fillRect(p.x, p.y, 2.6, 2.6);
  }
  drawGulls(ctx, state);
  if (replayFrame) {
    ctx.fillStyle = 'rgba(10,30,40,0.85)';
    ctx.beginPath();
    ctx.roundRect(520, 122, 240, 34, 9);
    ctx.fill();
    ctx.fillStyle = '#ffc440';
    ctx.font = '700 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`▶ SLOW-MO REPLAY · ${state.replay.label}`, 640, 144);
  }
  drawCalledShotBanner(ctx, state);
  drawScoreboard(ctx, state);
  drawBottomPanel(ctx, state);
  drawOverlays(ctx, state);
}

function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000) * state.settings.speed;
  lastTimestamp = timestamp;
  update(dt);
  updateParticles(dt);
  render();
  requestAnimationFrame(frame);
}

// ---------- staged screenshot scenes (real game rendering, frozen moment) ----------

function stageShot(name) {
  state.shotStaged = name;
  state.mode = 'exhibition';
  state.opponentName = 'Aiko Tanabe';
  state.stones = stagedCluster();
  state.time = 12.4;
  state.rhythm.combo = 4;
  state.rhythm.lastQuality = 'perfect';
  state.rhythm.lastQualityAt = state.time;
  state.rhythm.beatPhase = 0.04;
  // A sheet with a story: polished lanes and rough patches already written.
  state.wearMap = makeIceWearMap();
  for (let x = 8; x < 27; x += 0.5) {
    polishLaneWithBrushes(state.wearMap, x, -0.9 + Math.sin(x / 6) * 0.7, 0.55);
    polishLaneWithBrushes(state.wearMap, x, 1.15 + Math.cos(x / 7) * 0.5, 0.4);
    if (x > 19) roughenIceWithTraffic(state.wearMap, x, 0.25, 1.4);
  }
  state.feed = makePlayByPlay();
  if (name === 'menu') {
    setupMenuScene();
    state.shotStaged = name;
    state.venue = 'festival';
  } else if (name === 'lab') {
    setupShotLab();
    state.shotStaged = name;
    state.venue = 'aurora';
    state.score = [3, 3]; state.end = 5; state.totalEnds = 8; state.hammer = 0;
    labLoadPreset(state.lab, 3);
    syncLabStonesToSheet();
    recordPlay(state.feed, 'Shot Lab · The Championship Port — sit shot through the port.');
    say('The Shot Lab — design the puzzle.', 'Click the sheet to place stones, then throw one at it.');
  } else if (name === 'recap') {
    state.venue = 'lantern';
    state.score = [4, 3]; state.end = 5; state.totalEnds = 8; state.hammer = 1;
    state.endScores = [[2, 0], [0, 1], [1, 0], [0, 2], [1, 0]];
    state.thrownByTeam = [8, 8]; state.turnTeam = 1; state.phase = 'endRecap';
    state.chart = makeShotChart();
    for (const stone of state.stones) recordChartStone(state.chart, stone, 'draw');
    recordPlay(state.feed, 'End 5: Harbour Reds score 1. A single, banked. 4–3, hammer to TIDE.');
    say('End 5 complete — Reds take the single.', 'Tidewater hold the hammer. Pick the plan for end 6.');
  } else if (name === 'cover') {
    state.venue = 'festival';
    state.handleSet = 'lantern';
    state.score = [4, 3]; state.end = 6; state.totalEnds = 8; state.hammer = 0;
    state.endScores = [[2, 0], [0, 1], [1, 0], [0, 2], [1, 0]];
    state.thrownByTeam = [7, 8]; state.turnTeam = 0; state.phase = 'sliding';
    const running = placeStone(0, 8, 22.9, -1.35, 0.8);
    running.moving = true;
    running.brushTrail = curvedTrail(11, -2.3, 22.9, -1.35, -0.9, 34);
    running.trail = curvedTrail(1, -0.5, 22.9, -1.35, -0.8, 34);
    state.stones.push(running);
    state.activeStone = running;
    state.sweepTeam.effort = 0.92;
    state.sweepTeam.stamina = 0.78;
    state.aim.call = 'draw';
    recordPlay(state.feed, 'End 6 · Aiko Tanabe #8 freezes on shot rock — and sits counting. (4–3)');
    say('Hammer stone running — sweep it home!', 'HARD! HARD! Curling around the guard for shot rock.');
  } else if (name === 'tactical') {
    state.venue = 'aurora';
    state.score = [2, 2]; state.end = 3; state.totalEnds = 8; state.hammer = 1;
    state.endScores = [[1, 0], [0, 2]];
    state.thrownByTeam = [4, 4]; state.turnTeam = 0; state.phase = 'aim';
    state.aim.call = 'freeze';
    state.aim.spin = 1.3;
    setCall('freeze');
    recordPlay(state.feed, 'End 3 · Aiko Tanabe #4 guards the port — the wall is up. (2–2)');
    say('Freeze on their shot rock, or draw behind cover?', 'Tidewater hold the hammer. Stone 9 of 16 · spin 1.30×.');
  } else if (name === 'career') {
    state.venue = 'aurora';
    state.mode = 'career';
    state.score = [5, 4]; state.end = 7; state.totalEnds = 8; state.hammer = 0;
    state.endScores = [[1, 0], [0, 2], [2, 0], [0, 1], [1, 0], [1, 1]];
    state.thrownByTeam = [6, 7]; state.turnTeam = 0; state.phase = 'careerTable';
    state.career.division = 2;
    state.career.season = 3;
    state.career.played = 5;
    state.career.won = 4;
    state.career.points = 9;
    state.career.promotions = 2;
    state.career.rivalry = { name: 'Iris Calloway', wins: 3, losses: 2 };
    state.career.history = [
      'S1 Harbour League: 6W 13pts — Promoted to the County Division!',
      'S2 County Division: 5W 11pts — Promoted to the Championship!',
    ];
    recordPlay(state.feed, 'End 7 · Harbour Reds #7 draws behind cover — shot rock buried. (5–4)');
    say('The Tideline Career — Championship division, promotion in reach.', 'Eight matches a season, one rival who keeps finding you.');
  } else if (name === 'season') {
    state.venue = 'dawn';
    state.mode = 'season';
    state.score = [3, 2]; state.end = 5; state.totalEnds = 6; state.hammer = 0;
    state.endScores = [[1, 0], [0, 1], [2, 0], [0, 1]];
    state.thrownByTeam = [5, 6]; state.turnTeam = 0; state.phase = 'seasonTable';
    // A season four rounds deep, so the table tells a story.
    state.season = makeSeason();
    recordSeasonRound(state.season, true, 6, 3);
    recordSeasonRound(state.season, false, 4, 5);
    recordSeasonRound(state.season, true, 7, 2);
    recordSeasonRound(state.season, true, 5, 4);
    say('The Tideline Season — four rounds in, Reds in the playoff places.', 'Eight rinks, seven rounds, semi-finals under the lanterns.');
  } else if (name === 'tournament') {
    state.venue = 'dawn';
    state.mode = 'tournament';
    state.score = [0, 0]; state.end = 1; state.totalEnds = 6; state.hammer = 0;
    state.thrownByTeam = [0, 0]; state.phase = 'bracket';
    say('The Tideline Trophy — quarter-final morning.', 'Eight rinks, one lantern trophy.');
  } else if (name === 'final') {
    state.venue = 'dusk';
    state.score = [5, 5]; state.end = 8; state.totalEnds = 8; state.hammer = 0;
    state.endScores = [[1, 0], [0, 2], [2, 0], [0, 1], [1, 0], [0, 2], [1, 0]];
    state.thrownByTeam = [7, 8]; state.turnTeam = 0; state.phase = 'sliding';
    const running = placeStone(0, 8, 24.6, 0.72, 1.9);
    running.moving = true;
    running.brushTrail = curvedTrail(12, 2.1, 24.6, 0.72, 0.85, 34);
    running.trail = curvedTrail(1, 0.5, 24.6, 0.72, 0.75, 34);
    state.stones.push(running);
    state.activeStone = running;
    state.sweepTeam.effort = 0.85;
    state.sweepTeam.stamina = 0.64;
    state.aim.call = 'draw';
    recordPlay(state.feed, 'End 8 · Aiko Tanabe #8 freezes on shot rock — Reds must answer. (5–5)');
    say('Last stone of the match — for the win!', 'Sweep! Sweep! It needs to curl behind the guard…');
  }
}

// ---------- input handlers ----------

function onButton(id) {
  if (id.startsWith('tactic:')) {
    state.tactic = tacticCardById(id.slice(7));
    recordPlay(state.feed, commentaryLineForTactic(state.tactic, state.end + 1), 'tactic');
    say(`${state.tactic.icon} ${state.tactic.name} — plan set for end ${state.end + 1}.`,
      state.tactic.promise);
    return;
  }
  if (id.startsWith('spin:')) {
    state.aim.spin = clamp((state.aim.spin || 1) + (id === 'spin:+' ? 0.1 : -0.1), 0.5, 1.5);
    aimAtTarget();
    return;
  }
  if (id.startsWith('lab:')) {
    if (id === 'lab:team') state.lab.placingTeam = state.lab.placingTeam === 0 ? 1 : 0;
    else if (id === 'lab:preset') {
      const preset = labLoadPreset(state.lab, state.lab.presetIndex + 1);
      syncLabStonesToSheet();
      say(`${preset.name} — ${preset.task}.`, `Code ${encodeShotLab(state.lab)}`);
    } else if (id === 'lab:undo') { labRemoveLastStone(state.lab); syncLabStonesToSheet(); }
    else if (id === 'lab:clear') { labClearPosition(state.lab); syncLabStonesToSheet(); }
    else if (id === 'lab:throw') throwLabStone();
    return;
  }
  if (id.startsWith('call:')) {
    if (state.phase === 'aim' && isHumanTurn(state)) {
      setCall(id.slice(5));
      const call = SHOT_CALLS.find((c) => c.id === state.aim.call);
      say(`${call.label} called.`, call.hint);
    }
    return;
  }
  switch (id) {
    case 'deliver': deliverHuman(); break;
    case 'toggle-prediction':
      state.settings.prediction = !state.settings.prediction; saveProgress(state); break;
    case 'toggle-sound':
      state.settings.sound = !state.settings.sound;
      audio.setAudioEnabled(state.settings.sound); saveProgress(state); break;
    case 'help': state.showHelp = !state.showHelp; break;
    case 'mode:exhibition': startMatch('exhibition'); break;
    case 'mode:tournament': state.mode = 'tournament'; state.phase = 'bracket'; break;
    case 'mode:season': state.mode = 'season'; state.phase = 'seasonTable'; break;
    case 'mode:career':
      state.mode = 'career'; state.phase = 'careerTable';
      state.venue = careerDivision(state.career).venue;
      state.opponentName = careerOpponent(state.career).name;
      break;
    case 'start-career-match': startMatch('career'); break;
    case 'mode:shotlab': setupShotLab(); break;
    case 'start-season-match': startMatch('season'); break;
    case 'cycle-venue':
      state.venue = nextVenueId(state.venue);
      say(`${venueById(state.venue).name}.`, venueById(state.venue).tagline);
      saveProgress(state);
      break;
    case 'cycle-handles':
      state.handleSet = nextHandleSetId(state.handleSet);
      say(`${handleSetById(state.handleSet).name} handles on the Reds' granite.`, 'Six club sets to choose from.');
      saveProgress(state);
      break;
    case 'mode:drills': setupDrill(0); break;
    case 'mode:hotseat': startMatch('hotseat'); break;
    case 'mode:practice': setupPractice(); break;
    case 'start-tournament-match': startMatch('tournament'); break;
    case 'back-menu': setupMenuScene(); break;
    case 'cycle-ends':
      state.totalEnds = state.totalEnds >= 10 ? 4 : state.totalEnds + 2; break;
    case 'cycle-difficulty':
      state.difficulty = (state.difficulty + 1) % 3; break;
    case 'continue':
      if (state.phase === 'matchEnd' && state.mode === 'season') state.phase = 'seasonTable';
      else if (state.phase === 'matchEnd' && state.mode === 'career') state.phase = 'careerTable';
      else if (state.phase === 'matchEnd' && state.mode === 'tournament') state.phase = 'bracket';
      else if (state.phase === 'matchEnd') setupMenuScene();
      else if (state.phase === 'drillResult') setupDrill(state.drillIndex + 1);
      else { state.end += 1; startEnd(); say(`End ${state.end} — ${TEAMS[state.hammer].name} hold the hammer.`, `${state.ice.name}: ${state.ice.note}.`); }
      break;
    default: break;
  }
}

attachInput(canvas, state, {
  onFirstInteraction() {
    if (!audioStarted) {
      audioStarted = true;
      audio.initAudio();
      audio.setAudioEnabled(state.settings.sound);
      audio.playGullCry();
    }
  },
  onButton,
  onAimMove(world) {
    if (!isHumanTurn(state)) return;
    state.aim.targetX = clamp(world.x, 8, 37.5);
    state.aim.targetY = clamp(world.y, -3.1, 3.1);
    aimAtTarget();
  },
  onAimNudge(direction) {
    state.aim.targetY = clamp(state.aim.targetY + direction * 0.14, -3.1, 3.1);
    aimAtTarget();
  },
  onWeight(delta) {
    state.aim.speed = clampAimSpeed(state.aim.speed + delta);
  },
  onTurn(turn) {
    state.aim.turn = turn;
    aimAtTarget();
  },
  onSpin(delta) {
    state.aim.spin = clamp((state.aim.spin || 1) + delta, 0.5, 1.5);
    aimAtTarget();
  },
  onSheetClick(world) {
    if (state.mode !== 'shotlab' || state.phase !== 'lab') return;
    labAddStone(state.lab, state.lab.placingTeam, world.x, world.y);
    syncLabStonesToSheet();
    say(`Stone placed — code ${encodeShotLab(state.lab)}`, 'Throw one at it, or keep designing.');
  },
  onCallIndex(index) {
    if (state.phase === 'aim' && isHumanTurn(state)) onButton(`call:${SHOT_CALLS[index].id}`);
  },
  onDeliver: deliverHuman,
  onSpaceDown() {
    if (state.phase === 'aim') deliverHuman();
    else if (state.phase === 'sliding') {
      state.sweeping = true;
      const quality = registerBrushStroke(state.rhythm, state.time);
      if (quality === 'perfect') {
        state.stats.perfectSweeps = (state.stats.perfectSweeps || 0) + 1;
        audio.playBroomSwish(1);
      }
    }
  },
  onSweepStart() {
    if (state.phase === 'sliding') {
      state.sweeping = true;
      const quality = registerBrushStroke(state.rhythm, state.time);
      if (quality === 'perfect') state.stats.perfectSweeps = (state.stats.perfectSweeps || 0) + 1;
    }
  },
  onSweepEnd() { state.sweeping = false; },
  onReplay() {
    if (state.recorder.frames.length > 4 && state.phase !== 'sliding') {
      state.replay = makeReplayPlayer(state.recorder);
    }
  },
  onPause() { state.paused = !state.paused; },
  onEscape() {
    if (state.showHelp) state.showHelp = false;
    else setupMenuScene();
  },
  onClearPractice() {
    if (state.mode === 'practice') setupPractice();
  },
});

// ---------- boot ----------

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) stageShot(shot);
else setupMenuScene();
requestAnimationFrame(frame);
