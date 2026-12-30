// The Tideline Season: eight harbour rinks in a round-robin league, seven
// rounds of fixtures, then semi-finals and a lantern-lit final. The other
// rinks play their fixtures around yours, so the table moves every week.

import { seededRandom } from './rink-geometry.js';

export const SEASON_RINKS = [
  { name: 'Harbour Reds', skip: 'You', rating: 78, colour: '#c22e3a', player: true },
  { name: 'Gull Rock', skip: 'Iris Calloway', rating: 71, colour: '#3b7a8a' },
  { name: 'Chapel Ice', skip: 'Deacon Moss', rating: 84, colour: '#4a4a72' },
  { name: 'North Quay', skip: 'Sanna Lindqvist', rating: 79, colour: '#a85e7a' },
  { name: 'Lantern Fleet', skip: 'Captain Wren Okafor', rating: 90, colour: '#b8860b' },
  { name: 'Net Loft', skip: 'Piotr Hale', rating: 74, colour: '#5a7a3b' },
  { name: 'Saltmarsh', skip: 'Marta Vane', rating: 62, colour: '#7a5ea8' },
  { name: 'Ferry Steps', skip: 'Old Tam Rook', rating: 66, colour: '#8a6d3b' },
];

// Circle-method round robin: 7 rounds, 4 fixtures each, everyone plays all.
export function seasonFixtures() {
  const order = SEASON_RINKS.map((_, i) => i);
  const rounds = [];
  let ring = order.slice(1);
  for (let round = 0; round < 7; round++) {
    const line = [order[0], ...ring];
    const fixtures = [];
    for (let i = 0; i < 4; i++) fixtures.push([line[i], line[7 - i]]);
    rounds.push(fixtures);
    ring = [ring[ring.length - 1], ...ring.slice(0, -1)];
  }
  return rounds;
}

export function makeSeason() {
  return {
    round: 0,               // 0-6 league rounds, 7 semi-final, 8 final, 9 done
    results: [],            // {round, home, away, homeScore, awayScore}
    playerResults: [],      // 'W' | 'L' per league round played
    playoffOpponent: null,
    champion: false,
    eliminated: false,
  };
}

export function playerFixture(season) {
  if (season.round > 6) return null;
  const fixtures = seasonFixtures()[season.round];
  const fixture = fixtures.find(([home, away]) => home === 0 || away === 0);
  const opponentIndex = fixture[0] === 0 ? fixture[1] : fixture[0];
  return { fixture, opponent: SEASON_RINKS[opponentIndex], opponentIndex };
}

function simulateFixtureScore(home, away, rng) {
  const edge = (SEASON_RINKS[home].rating - SEASON_RINKS[away].rating) / 14;
  let homeScore = Math.max(0, Math.round(4.6 + edge + (rng() - 0.5) * 4.4));
  let awayScore = Math.max(0, Math.round(4.6 - edge + (rng() - 0.5) * 4.4));
  if (homeScore === awayScore) {
    if (rng() > 0.5) homeScore += 1; else awayScore += 1;
  }
  return [homeScore, awayScore];
}

// Record the player's match, then play the rest of the round around it.
export function recordSeasonRound(season, playerWon, playerScore, opponentScore) {
  if (season.round > 6) return season;
  const rng = seededRandom(77000 + season.round * 131 + season.results.length);
  const fixtures = seasonFixtures()[season.round];
  for (const [home, away] of fixtures) {
    if (home === 0 || away === 0) {
      const homeScore = home === 0 ? playerScore : opponentScore;
      const awayScore = away === 0 ? playerScore : opponentScore;
      season.results.push({ round: season.round, home, away, homeScore, awayScore });
    } else {
      const [homeScore, awayScore] = simulateFixtureScore(home, away, rng);
      season.results.push({ round: season.round, home, away, homeScore, awayScore });
    }
  }
  season.playerResults.push(playerWon ? 'W' : 'L');
  season.round += 1;
  return season;
}

export function leagueTable(season) {
  const rows = SEASON_RINKS.map((rink, index) => ({
    index, name: rink.name, skip: rink.skip, colour: rink.colour,
    played: 0, won: 0, lost: 0, pointsFor: 0, pointsAgainst: 0, leaguePoints: 0,
  }));
  for (const result of season.results) {
    const home = rows[result.home];
    const away = rows[result.away];
    home.played += 1; away.played += 1;
    home.pointsFor += result.homeScore; home.pointsAgainst += result.awayScore;
    away.pointsFor += result.awayScore; away.pointsAgainst += result.homeScore;
    if (result.homeScore > result.awayScore) {
      home.won += 1; home.leaguePoints += 2; away.lost += 1;
    } else {
      away.won += 1; away.leaguePoints += 2; home.lost += 1;
    }
  }
  return rows.sort((a, b) =>
    b.leaguePoints - a.leaguePoints
    || (b.pointsFor - b.pointsAgainst) - (a.pointsFor - a.pointsAgainst)
    || b.pointsFor - a.pointsFor);
}

export function playerLeaguePosition(season) {
  return leagueTable(season).findIndex((row) => row.index === 0) + 1;
}

export function seasonPhaseName(season) {
  if (season.champion) return 'SEASON CHAMPIONS';
  if (season.eliminated) return 'SEASON OVER';
  if (season.round <= 6) return `LEAGUE ROUND ${season.round + 1} OF 7`;
  if (season.round === 7) return 'SEASON SEMI-FINAL';
  return 'SEASON FINAL';
}

// Top four reach the semi-finals: 1st plays 4th, 2nd plays 3rd.
export function seasonPlayoffOpponent(season) {
  const table = leagueTable(season);
  const position = table.findIndex((row) => row.index === 0);
  if (position > 3) return null;
  const opponentRow = table[3 - position];
  return { ...SEASON_RINKS[opponentRow.index], tablePosition: 4 - position };
}

export function seasonSummaryLine(season) {
  const position = playerLeaguePosition(season);
  const record = season.playerResults.join('') || '—';
  return `Harbour Reds ${position}${position === 1 ? 'st' : position === 2 ? 'nd' : position === 3 ? 'rd' : 'th'} · ${record}`;
}
