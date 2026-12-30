// Tideline tests: physics, scoring, rules, AI skip, drills, tournament.
// Run with: node tests/tideline.test.mjs
import assert from 'node:assert';
import { SHEET, seededRandom } from '../game/src/rink-geometry.js';
import { makeStone, deliverStone, simulateDelivery, speedForDistance } from '../game/src/ice-physics-curl.js';
import { collideStones } from '../game/src/stone-collisions.js';
import { scoreEnd, checkFreeGuardViolation, snapshotGuards, nextHammer } from '../game/src/match-rules-scoring.js';
import { chooseAiDelivery, candidateDeliveries } from '../game/src/ai-skip-strategy.js';
import { DRILLS, gradeDrillShot } from '../game/src/drills-challenges.js';
import { makeTournament, advanceTournament, tournamentOpponent } from '../game/src/tournament-bracket.js';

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
  assert.equal(DRILLS.length, 12);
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

console.log(`\n${passed} tests passed`);
