// Twenty-four harbour drills: one called shot each, scored by where the
// stone finishes. Earn up to three lanterns per drill (72 in all); the set
// teaches draw weight, guard placement, the freeze, the raise, the double
// takeout, the port, the chip and the last-stone deuce.

import { SHEET, distanceToTee } from './rink-geometry.js';

function stoneAt(team, x, y) { return { team, x, y }; }

export const DRILLS = [
  { id: 'button', name: 'Sit on the Button', call: 'draw', setup: [], target: 'Finish within the four-foot', par: 0.69 },
  { id: 'corner', name: 'Corner Guard', call: 'guard', setup: [], target: 'Guard the house mouth, off centre', par: 1.4 },
  { id: 'centre', name: 'Centre Guard', call: 'guard', setup: [stoneAt(0, SHEET.teeX - 0.4, 0.2)], target: 'Cover your shot rock', par: 1.2 },
  { id: 'behind', name: 'Draw Behind Cover', call: 'draw', setup: [stoneAt(1, SHEET.teeX - 2.6, 0)], target: 'Curl around their guard into the house', par: 1.1 },
  { id: 'takeout', name: 'Open Takeout', call: 'takeout', setup: [stoneAt(1, SHEET.teeX - 0.3, 0.1)], target: 'Remove it and stay in the house', par: 1.5 },
  { id: 'freeze', name: 'Freeze on Shot', call: 'freeze', setup: [stoneAt(1, SHEET.teeX - 0.2, -0.15)], target: 'Rest touching their stone', par: 0.85 },
  { id: 'raise', name: 'Raise Your Own', call: 'takeout', setup: [stoneAt(0, SHEET.teeX - 2.2, 0), stoneAt(1, SHEET.teeX - 0.5, 0.1)], target: 'Bump your guard in for shot', par: 1.3 },
  { id: 'double', name: 'The Double', call: 'takeout', setup: [stoneAt(1, SHEET.teeX - 0.6, 0.55), stoneAt(1, SHEET.teeX + 0.4, -0.5)], target: 'Clear both teal stones', par: 2.2 },
  { id: 'peel', name: 'Peel the Guard', call: 'peel', setup: [stoneAt(1, SHEET.farHogX + 1.8, 0), stoneAt(1, SHEET.teeX - 0.3, 0)], target: 'Remove the guard, roll away', par: 2.4 },
  { id: 'buried', name: 'Buried Treasure', call: 'draw', setup: [stoneAt(0, SHEET.farHogX + 2.0, 0.9), stoneAt(1, SHEET.teeX - 0.8, -0.7)], target: 'Draw behind your corner guard', par: 1.2 },
  { id: 'hammer', name: 'Hammer for Two', call: 'draw', setup: [stoneAt(0, SHEET.teeX + 0.9, 0.8), stoneAt(1, SHEET.teeX - 0.9, -0.4)], target: 'Finish shot rock for the deuce', par: 0.95 },
  { id: 'lantern', name: 'The Lantern Shot', call: 'draw', setup: [stoneAt(1, SHEET.farHogX + 1.7, -0.4), stoneAt(1, SHEET.teeX - 1.4, 0.8), stoneAt(0, SHEET.teeX + 1.0, -0.9)], target: 'Thread the port, sit on the button', par: 0.8 },
  { id: 'port', name: 'Thread the Port', call: 'draw', setup: [stoneAt(1, SHEET.farHogX + 1.9, 0.85), stoneAt(1, SHEET.farHogX + 1.9, -0.85)], target: 'Split the two guards into the house', par: 1.0 },
  { id: 'chip', name: 'Chip the Counter', call: 'takeout', setup: [stoneAt(1, SHEET.teeX + 0.35, 0.55), stoneAt(0, SHEET.teeX - 0.25, -0.3)], target: 'Chip theirs out, keep yours shot', par: 1.4 },
  { id: 'backring', name: 'Back-Ring Draw', call: 'draw', setup: [stoneAt(1, SHEET.teeX - 0.7, 0.3)], target: 'Draw to the back of the house', par: 1.6 },
  { id: 'tick', name: 'Tick the Guard', call: 'takeout', setup: [stoneAt(1, SHEET.farHogX + 1.8, 0.15), stoneAt(0, SHEET.teeX - 0.3, 0.1)], target: 'Move their guard off the line', par: 2.0 },
  { id: 'double-guard', name: 'Double Guard', call: 'guard', setup: [stoneAt(0, SHEET.farHogX + 1.7, 0.7), stoneAt(0, SHEET.teeX - 0.35, 0.25)], target: 'Second guard, cover the other side', par: 1.3 },
  { id: 'runback', name: 'The Runback', call: 'takeout', setup: [stoneAt(1, SHEET.farHogX + 2.1, 0), stoneAt(1, SHEET.teeX - 0.4, 0.05)], target: 'Drive their guard into their shot rock', par: 2.1 },
  { id: 'soft-freeze', name: 'Soft Freeze', call: 'freeze', setup: [stoneAt(1, SHEET.teeX + 0.15, -0.4), stoneAt(1, SHEET.teeX - 1.0, 0.75)], target: 'Freeze on the back counter', par: 0.95 },
  { id: 'corner-draw', name: 'Corner Draw', call: 'draw', setup: [stoneAt(0, SHEET.farHogX + 2.0, -1.15)], target: 'Curl behind your corner guard', par: 1.15 },
  { id: 'hit-roll', name: 'Hit and Roll', call: 'takeout', setup: [stoneAt(1, SHEET.teeX - 0.85, 0.65)], target: 'Remove it and roll behind cover', par: 1.6 },
  { id: 'blank', name: 'Blank the End', call: 'peel', setup: [stoneAt(1, SHEET.teeX - 0.2, 0.15)], target: 'Clear the house, keep the hammer', par: 2.3 },
  { id: 'steal', name: 'Steal One', call: 'draw', setup: [stoneAt(1, SHEET.farHogX + 1.9, 0.5), stoneAt(1, SHEET.teeX + 0.8, -0.6)], target: 'Bury shot rock without the hammer', par: 0.9 },
  { id: 'championship', name: 'Championship Stone', call: 'draw', setup: [stoneAt(1, SHEET.farHogX + 1.8, -0.55), stoneAt(1, SHEET.teeX - 0.55, 0.5), stoneAt(0, SHEET.teeX + 0.95, 0.85)], target: 'Last stone, for the trophy: sit shot', par: 0.75 },
];

export function gradeDrillShot(drill, stones, thrown) {
  const live = stones.filter((s) => !s.removed);
  const opponentLeft = live.filter((s) => s.team === 1).length;
  const opponentSetup = drill.setup.filter((s) => s.team === 1).length;
  const removed = opponentSetup - opponentLeft;
  const thrownDist = thrown && !thrown.removed ? distanceToTee(thrown) : 99;
  let lanterns = 0;
  if (drill.call === 'draw' || drill.call === 'freeze') {
    if (thrownDist <= drill.par) lanterns = 3;
    else if (thrownDist <= drill.par + 0.75) lanterns = 2;
    else if (thrownDist <= SHEET.houseRadius + 0.3) lanterns = 1;
  } else if (drill.call === 'guard') {
    const inZone = thrown && !thrown.removed && thrown.x > SHEET.farHogX && thrown.x < SHEET.teeX - 1.6;
    lanterns = inZone ? (Math.abs(thrown.y) < 1.7 ? 3 : 2) : (thrown && !thrown.removed ? 1 : 0);
  } else {
    lanterns = removed >= opponentSetup && opponentSetup > 0 ? 3 : removed > 0 ? 2 : thrownDist < 2.4 ? 1 : 0;
  }
  return { lanterns, removed, thrownDist };
}

export function totalLanterns(progress) {
  return Object.values(progress || {}).reduce((sum, n) => sum + (n || 0), 0);
}
