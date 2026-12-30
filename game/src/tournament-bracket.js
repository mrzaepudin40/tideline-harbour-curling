// The Tideline Trophy: an eight-rink harbour knockout. Seven rival skips with
// their own styles — the peel-happy ferryman, the draw artist, the blank-end
// tactician — stand between the Harbour Reds and the lantern trophy.

export const RIVAL_SKIPS = [
  { name: 'Marta Vane', rink: 'Saltmarsh', rating: 62, style: 'Draw artist', difficulty: 0, colour: '#7a5ea8' },
  { name: 'Old Tam Rook', rink: 'Ferry Steps', rating: 66, style: 'Peel everything', difficulty: 0, colour: '#8a6d3b' },
  { name: 'Iris Calloway', rink: 'Gull Rock', rating: 71, style: 'Guard and bury', difficulty: 1, colour: '#3b7a8a' },
  { name: 'Piotr Hale', rink: 'Net Loft', rating: 74, style: 'Freeze specialist', difficulty: 1, colour: '#5a7a3b' },
  { name: 'Sanna Lindqvist', rink: 'North Quay', rating: 79, style: 'Blank-end tactician', difficulty: 1, colour: '#a85e7a' },
  { name: 'Deacon Moss', rink: 'Chapel Ice', rating: 84, style: 'Takeout machine', difficulty: 2, colour: '#4a4a72' },
  { name: 'Captain Wren Okafor', rink: 'Lantern Fleet', rating: 90, style: 'Complete skip', difficulty: 2, colour: '#b8860b' },
];

export function makeTournament() {
  return {
    round: 0, // 0 quarter-final, 1 semi-final, 2 final, 3 champion
    beaten: [],
    alive: true,
    trophy: false,
  };
}

export function tournamentOpponent(tournament) {
  // Quarter-final draws the 3rd seed, semi the 6th, final the captain.
  const ladder = [RIVAL_SKIPS[2], RIVAL_SKIPS[5], RIVAL_SKIPS[6]];
  return ladder[Math.min(tournament.round, 2)];
}

export function tournamentRoundName(round) {
  return ['QUARTER-FINAL', 'SEMI-FINAL', 'THE FINAL', 'CHAMPIONS'][Math.min(round, 3)];
}

export function advanceTournament(tournament, won) {
  if (!won) { tournament.alive = false; return tournament; }
  tournament.beaten.push(tournamentOpponent(tournament).name);
  tournament.round += 1;
  if (tournament.round >= 3) tournament.trophy = true;
  return tournament;
}

export function bracketLines(tournament) {
  const names = RIVAL_SKIPS.map((r) => `${r.name} (${r.rink})`);
  return [
    `QF  Harbour Reds  vs  ${names[2]}`,
    `QF  ${names[0]}  vs  ${names[6]}`,
    `QF  ${names[1]}  vs  ${names[5]}`,
    `QF  ${names[3]}  vs  ${names[4]}`,
    `SF  Winner QF1  vs  Winner QF3`,
    `SF  Winner QF2  vs  Winner QF4`,
    `F   The Lantern Trophy, under the harbour lights`,
  ];
}
