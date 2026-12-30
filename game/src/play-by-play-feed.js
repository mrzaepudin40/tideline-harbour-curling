// The play-by-play feed: a running harbour commentary that remembers
// every stone — the call, the weight, where it finished, what it did to
// the end — in the voice of a club commentator who has seen it all and
// still gasps at a freeze. The last lines ride under the scoreboard;
// the whole feed is read back on the match report card.

import { SHEET } from './rink-geometry.js';
import { TEAMS } from './match-rules-scoring.js';

export function makePlayByPlay() {
  return { entries: [], stoneCount: 0 };
}

export function recordPlay(feed, text, kind = 'stone') {
  if (!feed || !text) return feed;
  feed.entries.push({ text, kind, at: feed.entries.length + 1 });
  if (feed.entries.length > 220) feed.entries.shift();
  return feed;
}

export function playByPlayLines(feed, count = 3) {
  if (!feed) return [];
  return feed.entries.slice(-count).map((entry) => entry.text);
}

const CALL_VERBS = {
  draw: ['draws', 'slides one in', 'feathers it toward the house'],
  guard: ['puts the guard up', 'covers the house mouth', 'builds the wall'],
  takeout: ['fires the takeout', 'hits it square', 'clears the counter'],
  freeze: ['freezes on shot rock', 'snuggles up to the counter', 'parks it touching'],
  peel: ['peels it clean out', 'blasts the guard away', 'empties the front'],
};

export function commentaryLineForStone(feed, context) {
  // context: {team, number, call, thrown, counting, end, totalEnds,
  //           score, hammer, opponentName}
  const teamName = context.team === 0 ? 'Harbour Reds' : context.opponentName || TEAMS[1].name;
  const verbs = CALL_VERBS[context.call] || CALL_VERBS.draw;
  const verb = verbs[(feed ? feed.stoneCount : 0) % verbs.length];
  if (feed) feed.stoneCount += 1;
  const thrown = context.thrown;
  let finish;
  if (!thrown || thrown.removed) {
    finish = 'and it slides through — nothing doing';
  } else {
    const dist = Math.hypot(thrown.x - SHEET.teeX, thrown.y);
    const counting = context.counting;
    if (counting && counting.shotStone && counting.shotStone.id === thrown.id) {
      finish = dist < 0.35
        ? 'RIGHT ON THE BUTTON — the harbour roars!'
        : 'and sits shot rock, buried and counting';
    } else if (dist <= SHEET.houseRadius) {
      finish = 'in the house, pressure building';
    } else if (thrown.x > SHEET.farHogX && thrown.x < SHEET.teeX - SHEET.houseRadius) {
      finish = 'guard up — the port is covered';
    } else if (thrown.x >= SHEET.teeX) {
      finish = 'heavy through the back of the house';
    } else {
      finish = 'light — never threatened the house';
    }
  }
  const scoreText = `${context.score[0]}–${context.score[1]}`;
  const hammerText = context.hammer === context.team ? ' with hammer' : '';
  return `End ${context.end} · ${teamName} #${context.number}${hammerText} ${verb} — ${finish}. (${scoreText})`;
}

export function commentaryLineForEnd(result, end, score, hammerTeam) {
  if (!result || result.team === -1) {
    return `End ${end} blanked — ${TEAMS[hammerTeam].short} keep the hammer, ${score[0]}–${score[1]}.`;
  }
  const swing = result.points >= 3 ? 'A huge end!' : result.points === 2 ? 'The deuce lands.' : 'A single, banked.';
  return `End ${end}: ${TEAMS[result.team].name} score ${result.points}. ${swing} ${score[0]}–${score[1]}, hammer to ${TEAMS[hammerTeam].short}.`;
}

export function commentaryLineForTactic(card, end) {
  return `End ${end} plan: ${card.icon} ${card.name} — ${card.promise.toLowerCase()}.`;
}

const VENUE_COLOUR_LINES = [
  'Lanterns swinging in the harbour breeze tonight.',
  'Gulls settling on the cabin roofs as the light goes.',
  'The crowd in scarves, thermoses out, nobody leaving early.',
  'Ice crew did a fine job — keen, honest, curling true.',
  'You can hear the granite sing all the way to the ferry steps.',
  'Somewhere a harbour bell marks the hour over the sheet.',
];

export function venueColourLine(venueName, seed = 0) {
  return `${venueName}: ${VENUE_COLOUR_LINES[Math.abs(seed) % VENUE_COLOUR_LINES.length]}`;
}
