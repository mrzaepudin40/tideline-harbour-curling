// Stone handle sets: six club sets for the Harbour Reds' granite, from
// classic crimson to lantern gold. The set dresses every red handle and
// the scoreboard pips; Tidewater keep their harbour teal.

export const HANDLE_SETS = [
  { id: 'crimson', name: 'Classic Crimson', colour: '#c22e3a', dark: '#7e1a24', light: '#f2b8bc', grip: '#f6ead2' },
  { id: 'lantern', name: 'Lantern Gold', colour: '#d99a1f', dark: '#8a5c0d', light: '#ffe3a1', grip: '#7e1a24' },
  { id: 'regatta', name: 'Regatta Stripe', colour: '#274b8f', dark: '#162c55', light: '#bcd2f2', grip: '#ffffff' },
  { id: 'kelp', name: 'Kelp Green', colour: '#2e7a4a', dark: '#1a4a2c', light: '#b8e2c8', grip: '#f6ead2' },
  { id: 'violet', name: 'Harbour Violet', colour: '#7a5ea8', dark: '#4a3670', light: '#d8c8f2', grip: '#ffc440' },
  { id: 'charcoal', name: 'Charcoal Fleet', colour: '#3d4a54', dark: '#1e282f', light: '#c8d4da', grip: '#c22e3a' },
];

export function handleSetById(id) {
  return HANDLE_SETS.find((set) => set.id === id) || HANDLE_SETS[0];
}

export function nextHandleSetId(id) {
  const index = HANDLE_SETS.findIndex((set) => set.id === id);
  return HANDLE_SETS[(index + 1) % HANDLE_SETS.length].id;
}

// Team colours with the chosen handle set applied to the Harbour Reds.
export function teamColoursWithHandles(teams, handleSetId) {
  const set = handleSetById(handleSetId);
  return teams.map((team) => (team.id === 0
    ? { ...team, colour: set.colour, dark: set.dark, light: set.light, grip: set.grip }
    : { ...team, grip: '#f6ead2' }));
}
