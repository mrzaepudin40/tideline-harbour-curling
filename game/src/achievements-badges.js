// Thirty-six harbour badges: a career on the ice, from first stone to
// Lantern Premier champion, shot-lab puzzle solver and tactics master.
// Badges read the career stats and progress the game already keeps, so
// they unlock the moment the feat happens.

export const BADGES = [
  { id: 'first-stone', name: 'First Stone', icon: '🥌', hint: 'Deliver your first stone', test: (s) => s.stats.shots >= 1 },
  { id: 'fifty-stones', name: 'Fifty Stones', icon: '🧊', hint: 'Deliver 50 stones', test: (s) => s.stats.shots >= 50 },
  { id: 'two-hundred', name: 'Two Hundred', icon: '⚓', hint: 'Deliver 200 stones', test: (s) => s.stats.shots >= 200 },
  { id: 'first-draw', name: 'Draw Weight', icon: '🎯', hint: 'Finish a draw in the house', test: (s) => s.stats.drawsMade >= 1 },
  { id: 'draw-artist', name: 'Draw Artist', icon: '🎨', hint: '25 draws in the house', test: (s) => s.stats.drawsMade >= 25 },
  { id: 'first-takeout', name: 'Granite Kiss', icon: '💥', hint: 'Make a takeout', test: (s) => s.stats.takeoutsMade >= 1 },
  { id: 'peel-master', name: 'Peel Master', icon: '🧹', hint: '20 takeouts', test: (s) => s.stats.takeoutsMade >= 20 },
  { id: 'end-winner', name: 'End Winner', icon: '🏮', hint: 'Win an end', test: (s) => s.stats.endsWon >= 1 },
  { id: 'ten-ends', name: 'Ten Ends', icon: '🔟', hint: 'Win 10 ends', test: (s) => s.stats.endsWon >= 10 },
  { id: 'first-win', name: 'Harbour Victor', icon: '🏆', hint: 'Win a match', test: (s) => s.stats.matchesWon >= 1 },
  { id: 'five-wins', name: 'Five Victories', icon: '⛵', hint: 'Win 5 matches', test: (s) => s.stats.matchesWon >= 5 },
  { id: 'deuce', name: 'The Deuce', icon: '✌️', hint: 'Score 2 in one end', test: (s) => (s.stats.bestEnd || 0) >= 2 },
  { id: 'big-end', name: 'Big End', icon: '🌊', hint: 'Score 4 in one end', test: (s) => (s.stats.bestEnd || 0) >= 4 },
  { id: 'perfect-sweep', name: 'Perfect Sweep', icon: '✨', hint: 'Land a perfect brush stroke', test: (s) => (s.stats.perfectSweeps || 0) >= 1 },
  { id: 'sweep-choir', name: 'Sweep Choir', icon: '🎵', hint: '25 perfect brush strokes', test: (s) => (s.stats.perfectSweeps || 0) >= 25 },
  { id: 'lanterns-12', name: 'Twelve Lanterns', icon: '🏮', hint: 'Earn 12 drill lanterns', test: (s) => lanternCount(s) >= 12 },
  { id: 'lanterns-36', name: 'Lantern Keeper', icon: '🕯️', hint: 'Earn 36 drill lanterns', test: (s) => lanternCount(s) >= 36 },
  { id: 'lanterns-72', name: 'All Lanterns Lit', icon: '🌟', hint: 'Earn all 72 drill lanterns', test: (s) => lanternCount(s) >= 72 },
  { id: 'trophy-qf', name: 'Trophy Quarter', icon: '🏅', hint: 'Win a Trophy quarter-final', test: (s) => s.tournament.round >= 1 },
  { id: 'trophy-final', name: 'Trophy Finalist', icon: '🥈', hint: 'Reach the Trophy final', test: (s) => s.tournament.round >= 2 },
  { id: 'trophy-winner', name: 'Lantern Trophy', icon: '🏆', hint: 'Win the Tideline Trophy', test: (s) => s.tournament.trophy },
  { id: 'season-win', name: 'League Points', icon: '📋', hint: 'Win a season league match', test: (s) => s.season.playerResults.includes('W') },
  { id: 'season-playoff', name: 'Playoff Rink', icon: '🎟️', hint: 'Reach the season semi-final', test: (s) => s.season.round >= 7 && !s.season.eliminated },
  { id: 'season-champion', name: 'Season Champions', icon: '👑', hint: 'Win the Tideline Season', test: (s) => s.season.champion },
  { id: 'lanterns-108', name: 'Every Lantern Lit', icon: '🎆', hint: 'Earn all 108 drill lanterns', test: (s) => lanternCount(s) >= 108 },
  { id: 'five-hundred', name: 'Five Hundred Stones', icon: '🪨', hint: 'Deliver 500 stones', test: (s) => s.stats.shots >= 500 },
  { id: 'twenty-wins', name: 'Harbour Legend', icon: '🌟', hint: 'Win 20 matches', test: (s) => s.stats.matchesWon >= 20 },
  { id: 'career-start', name: 'Career Skip', icon: '🧭', hint: 'Play a career division match', test: (s) => (s.stats.careerMatches || 0) >= 1 },
  { id: 'promoted', name: 'Going Up', icon: '⬆️', hint: 'Win promotion in the career ladder', test: (s) => Boolean(s.career && s.career.promotions >= 1) },
  { id: 'premier', name: 'Lantern Premier', icon: '🏟️', hint: 'Reach the Lantern Premier division', test: (s) => Boolean(s.career && s.career.division >= 3) },
  { id: 'premier-champion', name: 'Premier Champions', icon: '👑', hint: 'Win the Lantern Premier', test: (s) => Boolean(s.career && s.career.titles >= 1) },
  { id: 'rivalry', name: 'Rivalry Settled', icon: '⚔️', hint: 'Beat your career rival three times', test: (s) => Boolean(s.career && s.career.rivalry.wins >= 3) },
  { id: 'lab-solver', name: 'Shot Lab Solver', icon: '🧪', hint: 'Solve a Shot Lab puzzle', test: (s) => (s.stats.labSolved || 0) >= 1 },
  { id: 'lab-architect', name: 'Lab Architect', icon: '📐', hint: 'Design a position of 8+ stones', test: (s) => (s.stats.labDesigned || 0) >= 8 },
  { id: 'tactician', name: 'Tactician', icon: '🃏', hint: 'Keep 5 tactics-card promises', test: (s) => (s.tacticsKept || 0) >= 5 },
  { id: 'aurora-winner', name: 'Under the Ribbons', icon: '🌌', hint: 'Win a match at Aurora Fjord', test: (s) => (s.stats.auroraWins || 0) >= 1 },
];

function lanternCount(state) {
  return Object.values(state.drillProgress || {}).reduce((sum, n) => sum + (n || 0), 0);
}

export function evaluateBadges(state) {
  const unlocked = new Set(state.badges || []);
  const newly = [];
  for (const badge of BADGES) {
    if (!unlocked.has(badge.id) && badge.test(state)) {
      unlocked.add(badge.id);
      newly.push(badge);
    }
  }
  state.badges = [...unlocked];
  return newly;
}

export function badgeProgress(state) {
  return { earned: (state.badges || []).length, total: BADGES.length };
}

export function nextBadgeHint(state) {
  const unlocked = new Set(state.badges || []);
  const next = BADGES.find((badge) => !unlocked.has(badge.id));
  return next ? `${next.icon} ${next.name}: ${next.hint}` : 'Every badge earned. The harbour salutes you.';
}
