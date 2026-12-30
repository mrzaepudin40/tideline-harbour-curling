// Tactics cards: between ends the skip picks a plan for the next end and
// the whole rink plays to it. The card bends the AI skip's shot values
// (a peel-happy plan really does peel), changes what the commentary box
// expects, and pays a small bonus when the end lands the way the card
// promised — so the choice is a decision, not a decoration.

export const TACTICS_CARDS = [
  {
    id: 'aggressive-peel', name: 'Aggressive Peel', icon: '💥',
    blurb: 'Clear everything. No counter survives the end.',
    bias: { takeout: 1.5, peel: 1.7, draw: -0.5, guard: -0.7, freeze: 0.2 },
    promise: 'Blank the house or steal it empty',
  },
  {
    id: 'patient-draw', name: 'Patient Draw', icon: '🎯',
    blurb: 'Draw, draw, draw. Build a house they cannot shift.',
    bias: { draw: 1.5, freeze: 0.9, guard: 0.5, takeout: -0.8, peel: -1.1 },
    promise: 'Score two or more with the draw game',
  },
  {
    id: 'guard-wall', name: 'Guard Wall', icon: '🧱',
    blurb: 'Guards first, then bury shot rock behind the wall.',
    bias: { guard: 1.7, draw: 0.9, freeze: 0.4, takeout: -0.6, peel: -0.9 },
    promise: 'Win the end behind your own guards',
  },
  {
    id: 'steal-pressure', name: 'Steal Pressure', icon: '🦊',
    blurb: 'No hammer? Bury one early and make them chase.',
    bias: { draw: 1.2, guard: 1.0, freeze: 0.8, takeout: -0.3, peel: -0.6 },
    promise: 'Steal the end without the hammer',
  },
  {
    id: 'blank-bank', name: 'Blank & Bank', icon: '🏦',
    blurb: 'Keep the hammer. A blank is money in the bank.',
    bias: { peel: 1.4, takeout: 1.1, draw: -0.9, guard: -0.4, freeze: -0.2 },
    promise: 'Blank the end and keep the hammer',
  },
  {
    id: 'hammer-hunt', name: 'Hammer Hunt', icon: '🔨',
    blurb: 'Set the table all end for one huge hammer stone.',
    bias: { guard: 1.1, draw: 1.0, freeze: 0.7, takeout: 0.3, peel: -0.5 },
    promise: 'Score three or more with the hammer',
  },
];

export function tacticCardById(id) {
  return TACTICS_CARDS.find((card) => card.id === id) || TACTICS_CARDS[1];
}

// The three cards offered between ends rotate by end number, so the skip
// is not picking the same card on autopilot all match.
export function tacticsOfferForEnd(end) {
  const start = ((end - 1) * 2) % TACTICS_CARDS.length;
  return [0, 1, 2].map((i) => TACTICS_CARDS[(start + i * 2) % TACTICS_CARDS.length]);
}

// How much a card bends the value of a called shot for the AI skip.
export function tacticCallBias(card, call) {
  if (!card) return 0;
  return card.bias[call] || 0;
}

// Did the end land the way the card promised? Pays in pride and a stat
// the badges read; the commentary box announces it either way.
export function tacticPromiseKept(card, result, humanTeam, hammerTeam) {
  if (!card || !result) return false;
  const scored = result.team === humanTeam;
  switch (card.id) {
    case 'aggressive-peel': return result.team === -1 || scored;
    case 'patient-draw': return scored && result.points >= 2;
    case 'guard-wall': return scored;
    case 'steal-pressure': return scored && hammerTeam !== humanTeam;
    case 'blank-bank': return result.team === -1 && hammerTeam === humanTeam;
    case 'hammer-hunt': return scored && result.points >= 3 && hammerTeam === humanTeam;
    default: return false;
  }
}

export function tacticBonusLine(card, kept) {
  if (!card) return '';
  return kept
    ? `${card.icon} ${card.name}: promise kept — ${card.promise.toLowerCase()}.`
    : `${card.icon} ${card.name}: the plan slips this end. Pick again.`;
}

export function describeTacticCard(card) {
  return `${card.icon} ${card.name} — ${card.blurb}`;
}
