// Tideline tests: physics, scoring, rules, AI skip, drills, tournament,
// venues, season league, badges, sweeping rhythm, shot chart, commentary.
// Run with: node tests/tideline.test.mjs
import assert from 'node:assert';
import { SHEET, seededRandom } from '../game/src/rink-geometry.js';
import { makeStone, deliverStone, simulateDelivery, speedForDistance } from '../game/src/ice-physics-curl.js';
import { collideStones } from '../game/src/stone-collisions.js';
import { scoreEnd, checkFreeGuardViolation, snapshotGuards, nextHammer } from '../game/src/match-rules-scoring.js';
import { chooseAiDelivery, candidateDeliveries } from '../game/src/ai-skip-strategy.js';
import { DRILLS, gradeDrillShot } from '../game/src/drills-challenges.js';
import { makeTournament, advanceTournament, tournamentOpponent, RIVAL_SKIPS, exhibitionOpponent } from '../game/src/tournament-bracket.js';
import { VENUES, venueById, nextVenueId, venueForRound } from '../game/src/venues-harbour-scenes.js';
import { HANDLE_SETS, nextHandleSetId, teamColoursWithHandles } from '../game/src/stone-handle-sets.js';
import { TEAMS } from '../game/src/match-rules-scoring.js';
import {
  makeSeason, seasonFixtures, recordSeasonRound, leagueTable, playerFixture,
} from '../game/src/season-league-table.js';
import { BADGES, evaluateBadges, badgeProgress } from '../game/src/achievements-badges.js';
import { makeSweepRhythm, registerBrushStroke, rhythmEffortCeiling } from '../game/src/sweeping-rhythm.js';
import { makeShotChart, recordChartStone, weightLineFeedback } from '../game/src/shot-chart-recap.js';
import { endPlanForSkip, commentaryForPosition } from '../game/src/commentary-ticker.js';
import { ICE_CONDITIONS, makeGameState } from '../game/src/game-state.js';

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`ok ${passed} - ${name}`);
}
const ice = { frictionScale: 1 };
const collide = (list) => collideStones(list);
function placed(team, x, y) {
  const stone = makeStone(team, 1);
  stone.x = x; stone.y = y; stone.delivered = true;
  return stone;
}

check('draw weight carries hack to the tee', () => {
  const speed = speedForDistance(SHEET.teeX - SHEET.hackX, ice);
  const sim = simulateDelivery([], { team: 0, angle: 0, speed, turn: 1 }, ice, collide);
  assert.ok(Math.abs(sim.thrown.x - SHEET.teeX) < 1.6, `stopped at ${sim.thrown.x}`);
});

check('in-turn stone curls toward +y, out-turn toward -y', () => {
  const speed = speedForDistance(SHEET.teeX, ice);
  const inTurn = simulateDelivery([], { team: 0, angle: 0, speed, turn: 1 }, ice, collide);
  const outTurn = simulateDelivery([], { team: 0, angle: 0, speed, turn: -1 }, ice, collide);
  assert.ok(inTurn.thrown.y > 0.35, `in-turn y=${inTurn.thrown.y}`);
  assert.ok(outTurn.thrown.y < -0.35, `out-turn y=${outTurn.thrown.y}`);
});

check('sweeping carries farther and holds the line straighter', () => {
  const speed = speedForDistance(SHEET.teeX, ice);
  const plain = simulateDelivery([], { team: 0, angle: 0, speed, turn: 1, sweep: 0 }, ice, collide);
  const swept = simulateDelivery([], { team: 0, angle: 0, speed, turn: 1, sweep: 1 }, ice, collide);
  assert.ok(swept.thrown.x > plain.thrown.x + 1.5, `${swept.thrown.x} vs ${plain.thrown.x}`);
  assert.ok(Math.abs(swept.thrown.y) < Math.abs(plain.thrown.y), 'swept line straighter');
});

check('square takeout removes the target stone', () => {
  const target = placed(1, SHEET.teeX - 0.3, 0);
  const speed = speedForDistance(SHEET.teeX, ice) * 1.3;
  const sim = simulateDelivery([target], { team: 0, angle: Math.atan2(-0.55, 33.7), speed, turn: 1 }, ice, collide);
  const struck = sim.stones.find((s) => s.team === 1);
  assert.ok(struck.x > SHEET.backLineX || Math.abs(struck.y) > 1.2, `target at ${struck.x},${struck.y}`);
});

check('scoring counts only stones beating the opponent best', () => {
  const stones = [
    placed(0, SHEET.teeX - 0.2, 0.1),
    placed(0, SHEET.teeX + 0.7, -0.4),
    placed(1, SHEET.teeX - 1.1, 0.6),
    placed(0, SHEET.teeX + 1.6, 0.9),
  ];
  const result = scoreEnd(stones);
  assert.equal(result.team, 0);
  assert.equal(result.points, 2);
});

check('blank end keeps hammer, scored end passes it', () => {
  assert.equal(nextHammer(-1, 0), 0);
  assert.equal(nextHammer(0, 0), 1);
  assert.equal(nextHammer(1, 1), 0);
});

check('free-guard violation detected before the fifth stone', () => {
  const guard = placed(1, SHEET.farHogX + 1.9, 0);
  guard.id = '1-1';
  const before = snapshotGuards([guard]);
  const after = [{ ...guard, removed: true }];
  assert.ok(checkFreeGuardViolation(before, after, 0, 3));
  assert.equal(checkFreeGuardViolation(before, after, 0, 6), null);
});

check('AI skip chooses a legal, sensible delivery', () => {
  const stones = [placed(0, SHEET.teeX - 0.3, 0.1), placed(1, SHEET.farHogX + 2.0, -0.4)];
  stones[0].id = '0-1'; stones[1].id = '1-1';
  const rng = seededRandom(42);
  const delivery = chooseAiDelivery(stones, 1, ice, 2, { lastStoneOfEnd: false, hasHammer: false }, rng);
  assert.ok(delivery.speed > 4.5 && delivery.speed < 9.4);
  assert.ok(Math.abs(delivery.angle) < 0.2);
  assert.ok(candidateDeliveries(stones, 1, ice).length >= 30);
});

check('drills grade a button draw at three lanterns', () => {
  const drill = DRILLS[0];
  const thrown = placed(0, SHEET.teeX - 0.15, 0.1);
  const grade = gradeDrillShot(drill, [thrown], thrown);
  assert.equal(grade.lanterns, 3);
  assert.equal(DRILLS.length, 24);
  assert.equal(new Set(DRILLS.map((d) => d.id)).size, 24);
});

check('tournament advances QF to SF to final to trophy', () => {
  const tournament = makeTournament();
  assert.ok(tournamentOpponent(tournament).name.length > 0);
  advanceTournament(tournament, true);
  assert.equal(tournament.round, 1);
  advanceTournament(tournament, true);
  advanceTournament(tournament, true);
  assert.equal(tournament.trophy, true);
});

check('delivery from the hack crosses the far hog line at draw weight', () => {
  const stone = makeStone(0, 1);
  deliverStone(stone, 0, speedForDistance(SHEET.teeX, ice), 1);
  const sim = simulateDelivery([], { team: 0, angle: 0, speed: speedForDistance(SHEET.teeX, ice), turn: 1 }, ice, collide);
  assert.ok(sim.thrown.crossedHog);
  assert.ok(stone.moving);
});

check('sixteen rival skips with styles and ratings', () => {
  assert.equal(RIVAL_SKIPS.length, 16);
  assert.equal(new Set(RIVAL_SKIPS.map((r) => r.name)).size, 16);
  for (const rival of RIVAL_SKIPS) {
    assert.ok(rival.rating >= 60 && rival.rating <= 95);
    assert.ok(rival.style.length > 3 && rival.rink.length > 2);
  }
  assert.ok(exhibitionOpponent(2, 0).difficulty === 2);
});

check('four venues cycle and dress the tournament rounds', () => {
  assert.equal(VENUES.length, 4);
  assert.equal(nextVenueId('dawn'), 'lantern');
  assert.equal(nextVenueId('dusk'), 'dawn');
  assert.equal(venueById('snowfall').snow, true);
  assert.equal(venueForRound(2), 'lantern');
  for (const venue of VENUES) assert.ok(venue.crowdScarves.length >= 5);
});

check('six handle sets recolour only the Harbour Reds', () => {
  assert.equal(HANDLE_SETS.length, 6);
  assert.equal(nextHandleSetId('charcoal'), 'crimson');
  const teams = teamColoursWithHandles(TEAMS, 'lantern');
  assert.equal(teams[0].colour, '#d99a1f');
  assert.equal(teams[1].colour, TEAMS[1].colour);
});

check('season fixtures are a full round robin', () => {
  const rounds = seasonFixtures();
  assert.equal(rounds.length, 7);
  const meetings = new Set();
  for (const fixtures of rounds) {
    assert.equal(fixtures.length, 4);
    const seen = new Set(fixtures.flat());
    assert.equal(seen.size, 8);
    for (const [home, away] of fixtures) {
      meetings.add([home, away].sort().join('-'));
    }
  }
  assert.equal(meetings.size, 28);
});

check('season table moves as rounds are recorded', () => {
  const season = makeSeason();
  assert.ok(playerFixture(season).opponent.name.length > 0);
  recordSeasonRound(season, true, 6, 3);
  recordSeasonRound(season, true, 7, 2);
  const table = leagueTable(season);
  assert.equal(table.length, 8);
  assert.equal(table.reduce((sum, row) => sum + row.played, 0), 16);
  const reds = table.find((row) => row.index === 0);
  assert.equal(reds.won, 2);
  assert.equal(reds.leaguePoints, 4);
  assert.equal(season.round, 2);
});

check('twenty-four badges evaluate against career state', () => {
  assert.equal(BADGES.length, 24);
  const state = makeGameState();
  state.stats.shots = 60;
  state.stats.drawsMade = 3;
  state.stats.perfectSweeps = 1;
  const newly = evaluateBadges(state);
  assert.ok(newly.some((b) => b.id === 'first-stone'));
  assert.ok(newly.some((b) => b.id === 'perfect-sweep'));
  assert.equal(evaluateBadges(state).length, 0);
  assert.equal(badgeProgress(state).total, 24);
});

check('sweeping rhythm rewards on-beat strokes', () => {
  const rhythm = makeSweepRhythm();
  rhythm.beatPhase = 0.02;
  assert.equal(registerBrushStroke(rhythm, 1), 'perfect');
  rhythm.beatPhase = 0.5;
  assert.equal(registerBrushStroke(rhythm, 2), 'late');
  assert.equal(rhythm.combo, 0);
  rhythm.beatPhase = 0.95;
  assert.equal(registerBrushStroke(rhythm, 3), 'perfect');
  assert.ok(rhythmEffortCeiling(rhythm) > 0.72);
});

check('shot chart feedback grades weight and line', () => {
  const chart = makeShotChart();
  const thrown = placed(0, SHEET.teeX - 0.1, 0.05);
  recordChartStone(chart, thrown, 'draw');
  assert.equal(chart.current.length, 1);
  assert.equal(weightLineFeedback(thrown, SHEET.teeX, 0, 'draw').grade, 'perfect');
  const heavy = placed(0, SHEET.teeX + 2.2, 0.4);
  assert.equal(weightLineFeedback(heavy, SHEET.teeX, 0, 'draw').grade, 'off');
});

check('end plans read score, ends and hammer', () => {
  assert.equal(endPlanForSkip({ scoreDiff: -1, endsLeft: 0, hasHammer: true }), 'must-score-two');
  assert.equal(endPlanForSkip({ scoreDiff: 2, endsLeft: 0, hasHammer: false }), 'run-them-out');
  assert.equal(endPlanForSkip({ scoreDiff: 0, endsLeft: 3, hasHammer: true }), 'blank-or-deuce');
  assert.equal(endPlanForSkip({ scoreDiff: 1, endsLeft: 2, hasHammer: false }), 'force-the-single');
  const state = makeGameState();
  state.stones = [placed(0, SHEET.teeX - 0.2, 0)];
  assert.ok(commentaryForPosition(state).includes('sitting'));
});

check('eight ice conditions rotate per end', () => {
  assert.equal(ICE_CONDITIONS.length, 8);
  assert.equal(new Set(ICE_CONDITIONS.map((c) => c.name)).size, 8);
  for (const condition of ICE_CONDITIONS) {
    assert.ok(condition.frictionScale > 0.85 && condition.frictionScale < 1.15);
  }
});

check('AI candidate search is deeper than v1', () => {
  const stones = [
    placed(0, SHEET.teeX - 0.3, 0.1),
    placed(1, SHEET.farHogX + 2.0, -0.4),
    placed(1, SHEET.teeX + 0.6, 0.5),
    placed(0, SHEET.farHogX + 1.9, 0.8),
  ];
  stones.forEach((stone, i) => { stone.id = `${stone.team}-${i + 1}`; });
  assert.ok(candidateDeliveries(stones, 1, ice).length >= 70,
    `candidates=${candidateDeliveries(stones, 1, ice).length}`);
});

console.log(`\n${passed} tests passed`);
