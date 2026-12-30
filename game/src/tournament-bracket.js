// The Tideline Trophy: an eight-rink harbour knockout drawn from a roster
// of twenty-four rival skips, each with a style — the peel-happy ferryman,
// the draw artist, the blank-end tactician, the port-threader from the
// outer islands, the festival champion who has never missed a freeze —
// standing between the Harbour Reds and the lantern trophy.

export const RIVAL_SKIPS = [
  { name: 'Marta Vane', rink: 'Saltmarsh', rating: 62, style: 'Draw artist', difficulty: 0, colour: '#7a5ea8' },
  { name: 'Old Tam Rook', rink: 'Ferry Steps', rating: 66, style: 'Peel everything', difficulty: 0, colour: '#8a6d3b' },
  { name: 'Iris Calloway', rink: 'Gull Rock', rating: 71, style: 'Guard and bury', difficulty: 1, colour: '#3b7a8a' },
  { name: 'Piotr Hale', rink: 'Net Loft', rating: 74, style: 'Freeze specialist', difficulty: 1, colour: '#5a7a3b' },
  { name: 'Sanna Lindqvist', rink: 'North Quay', rating: 79, style: 'Blank-end tactician', difficulty: 1, colour: '#a85e7a' },
  { name: 'Deacon Moss', rink: 'Chapel Ice', rating: 84, style: 'Takeout machine', difficulty: 2, colour: '#4a4a72' },
  { name: 'Captain Wren Okafor', rink: 'Lantern Fleet', rating: 90, style: 'Complete skip', difficulty: 2, colour: '#b8860b' },
  { name: 'June Hartley', rink: 'Breakwater', rating: 64, style: 'Corner-guard devotee', difficulty: 0, colour: '#8a5a7a' },
  { name: 'Felix Marlowe', rink: 'Customs House', rating: 68, style: 'Hit-and-roll merchant', difficulty: 0, colour: '#5a6d8a' },
  { name: 'Ana Beltrán', rink: 'South Mole', rating: 72, style: 'Port threader', difficulty: 1, colour: '#a86a3b' },
  { name: 'Hugo Strand', rink: 'Ice House', rating: 76, style: 'Weight perfectionist', difficulty: 1, colour: '#3b6d7a' },
  { name: 'Priya Nair', rink: 'Signal Hill', rating: 78, style: 'Steal artist', difficulty: 1, colour: '#7a3b5e' },
  { name: 'Walter Grubb', rink: 'Coal Wharf', rating: 81, style: 'Double takeout hunter', difficulty: 2, colour: '#555c48' },
  { name: 'Elin Sørensen', rink: 'Fjord Steps', rating: 83, style: 'Ice reader', difficulty: 2, colour: '#4a7a8c' },
  { name: 'Marcus Bell', rink: 'Bell Buoy', rating: 87, style: 'Hammer bully', difficulty: 2, colour: '#8c4a3b' },
  { name: 'Yuki Amamiya', rink: 'Outer Islands', rating: 92, style: 'Flawless line caller', difficulty: 2, colour: '#6d5a9e' },
  { name: 'Bram Kettledrum', rink: 'Drumlin Quay', rating: 63, style: 'Guard-wall builder', difficulty: 0, colour: '#7a6a4a' },
  { name: 'Odette Marchand', rink: 'Ferry Lights', rating: 67, style: 'Soft-weight whisperer', difficulty: 0, colour: '#9e5a6d' },
  { name: 'Callum Reyes', rink: 'Tide Tables', rating: 70, style: 'Percentage player', difficulty: 1, colour: '#4a6d5a' },
  { name: 'Ingrid Halvorsen', rink: 'Aurora Fjord', rating: 75, style: 'Ice-wear reader', difficulty: 1, colour: '#3b8a7a' },
  { name: 'Tobias Fenn', rink: 'Marsh End', rating: 77, style: 'Steal-or-bust gambler', difficulty: 1, colour: '#6d7a3b' },
  { name: 'Rosa Delgado', rink: 'Festival Ice', rating: 82, style: 'Crowd-pleasing double hunter', difficulty: 2, colour: '#b85a3b' },
  { name: 'Henrik Voss', rink: 'Granite Yard', rating: 88, style: 'Two-ply tactician', difficulty: 2, colour: '#3b4a6d' },
  { name: 'Aiko Tanabe', rink: 'Lantern Premier', rating: 94, style: 'Never missed a freeze', difficulty: 2, colour: '#8a3b6d' },
];

export function rivalByName(name) {
  return RIVAL_SKIPS.find((rival) => rival.name === name) || RIVAL_SKIPS[2];
}

export function exhibitionOpponent(difficulty, seed = 0) {
  const pool = RIVAL_SKIPS.filter((rival) => rival.difficulty === difficulty);
  return pool[Math.abs(seed) % pool.length];
}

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
