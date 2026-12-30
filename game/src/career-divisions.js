// The Tideline Career: season after season up the harbour ladder, from
// the Harbour League's ferry-step rinks to the Lantern Premier under the
// lights. Eight matches a season; finish with fourteen points and you go
// up a division, finish with four or fewer and you drop. One rival keeps
// meeting you on the way — the rivalry record follows you for years.

import { RIVAL_SKIPS } from './tournament-bracket.js';

export const CAREER_DIVISIONS = [
  { name: 'Harbour League', ratingBand: [60, 72], venue: 'dawn', ends: 6 },
  { name: 'County Division', ratingBand: [70, 80], venue: 'snowfall', ends: 6 },
  { name: 'Championship', ratingBand: [78, 87], venue: 'dusk', ends: 8 },
  { name: 'Lantern Premier', ratingBand: [85, 95], venue: 'festival', ends: 8 },
];

export const CAREER_SEASON_MATCHES = 8;
export const PROMOTION_POINTS = 14;
export const RELEGATION_POINTS = 4;

export function makeCareer() {
  return {
    division: 0,
    season: 1,
    played: 0,
    won: 0,
    points: 0,          // 2 for a win, 1 for a one-point loss
    pointsFor: 0,
    pointsAgainst: 0,
    promotions: 0,
    relegations: 0,
    titles: 0,
    rivalry: { name: 'Iris Calloway', wins: 0, losses: 0 },
    history: [],        // "S1 Harbour League: 6W, promoted" lines
  };
}

export function careerDivision(career) {
  return CAREER_DIVISIONS[Math.min(career.division, CAREER_DIVISIONS.length - 1)];
}

// Next opponent from the division's rating band; every third match the
// rival finds you again, whatever the draw says.
export function careerOpponent(career) {
  const band = careerDivision(career).ratingBand;
  const pool = RIVAL_SKIPS.filter((rival) => rival.rating >= band[0] && rival.rating <= band[1]);
  const list = pool.length ? pool : RIVAL_SKIPS;
  if (career.played % 3 === 2) {
    const rival = list.find((r) => r.name === career.rivalry.name);
    if (rival) return rival;
  }
  return list[(career.played * 3 + career.season) % list.length];
}

// Record a career match; returns the story line for the clubhouse board,
// including promotion, relegation or a Premier title at season's end.
export function recordCareerMatch(career, won, scoreFor, scoreAgainst, opponentName) {
  career.played += 1;
  career.pointsFor += scoreFor;
  career.pointsAgainst += scoreAgainst;
  if (won) { career.won += 1; career.points += 2; }
  else if (scoreAgainst - scoreFor === 1) career.points += 1;
  if (opponentName === career.rivalry.name) {
    if (won) career.rivalry.wins += 1; else career.rivalry.losses += 1;
  }
  if (career.played < CAREER_SEASON_MATCHES) {
    return won ? 'Two points banked.' : 'No points — the table tightens.';
  }
  const division = careerDivision(career);
  let verdict;
  if (career.division === CAREER_DIVISIONS.length - 1 && career.points >= PROMOTION_POINTS) {
    career.titles += 1;
    verdict = `👑 LANTERN PREMIER CHAMPIONS — season ${career.season} belongs to the Reds!`;
  } else if (career.points >= PROMOTION_POINTS && career.division < CAREER_DIVISIONS.length - 1) {
    career.division += 1;
    career.promotions += 1;
    verdict = `⬆ Promoted to the ${careerDivision(career).name}!`;
  } else if (career.points <= RELEGATION_POINTS && career.division > 0) {
    career.division -= 1;
    career.relegations += 1;
    verdict = `⬇ Relegated to the ${careerDivision(career).name}. The harbour is unforgiving.`;
  } else {
    verdict = `Season done in the ${division.name} — same division, new grudges.`;
  }
  career.history.push(
    `S${career.season} ${division.name}: ${career.won}W ${career.points}pts — ${verdict.replace(/^[^A-Za-z]+/, '')}`);
  career.season += 1;
  career.played = 0;
  career.won = 0;
  career.points = 0;
  career.pointsFor = 0;
  career.pointsAgainst = 0;
  return verdict;
}

export function careerSummaryLine(career) {
  const division = careerDivision(career);
  return `${division.name} · Season ${career.season} · ${career.played}/${CAREER_SEASON_MATCHES} played`
    + ` · ${career.points} pts (up at ${PROMOTION_POINTS})`
    + ` · Rivalry vs ${career.rivalry.name}: ${career.rivalry.wins}–${career.rivalry.losses}`;
}

export function careerHonoursLine(career) {
  const parts = [];
  if (career.titles) parts.push(`${career.titles} Premier title${career.titles > 1 ? 's' : ''}`);
  if (career.promotions) parts.push(`${career.promotions} promotion${career.promotions > 1 ? 's' : ''}`);
  if (career.relegations) parts.push(`${career.relegations} relegation${career.relegations > 1 ? 's' : ''}`);
  return parts.length ? parts.join(' · ') : 'No honours yet — the ladder awaits.';
}
