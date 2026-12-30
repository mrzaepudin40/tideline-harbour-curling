// Central game state: match, mode, aim, ice conditions that change per end,
// saved progress (tournament, drills, career stats) in localStorage.

import { makeTournament } from './tournament-bracket.js';
import { makeSweepTeam } from './sweeping-brush.js';
import { makeShotRecorder } from './replay-and-recap.js';

export const ICE_CONDITIONS = [
  { name: 'Fresh pebble', frictionScale: 1.0, note: 'Keen ice, honest curl' },
  { name: 'Morning frost', frictionScale: 1.06, note: 'Heavy ice, add weight' },
  { name: 'Worn pebble', frictionScale: 0.95, note: 'Quick and straighter' },
  { name: 'Harbour mist', frictionScale: 1.03, note: 'Frost forming, watch the weight' },
  { name: 'Polished lanes', frictionScale: 0.92, note: 'Fast ice, curls late' },
];

export function makeGameState() {
  return {
    mode: 'menu',           // menu | exhibition | tournament | drills | hotseat | practice
    phase: 'menu',          // menu | aim | sliding | aiThink | endRecap | matchEnd | bracket | drillResult
    stones: [],
    end: 1,
    totalEnds: 8,
    score: [0, 0],
    endScores: [],
    hammer: 0,
    thrownThisEnd: 0,
    thrownByTeam: [0, 0],
    turnTeam: 0,
    humanTeam: 0,
    difficulty: 1,
    opponentName: 'Tidewater',
    aim: { angle: 0, speed: 5.3, turn: 1, call: 'draw', targetX: 27, targetY: 0 },
    sweeping: false,
    sweepTeam: makeSweepTeam(),
    activeStone: null,
    message: 'Welcome to the harbour sheet.',
    subMessage: 'Choose a mode to begin.',
    history: [],
    recorder: makeShotRecorder(),
    replay: null,
    tournament: makeTournament(),
    drillIndex: 0,
    drillProgress: {},
    stats: { shots: 0, drawsMade: 0, takeoutsMade: 0, endsWon: 0, matchesWon: 0, matchesPlayed: 0 },
    settings: { sound: true, prediction: true, speed: 1 },
    ice: ICE_CONDITIONS[0],
    time: 0,
    shotStaged: null,
    particles: [],
    gulls: [],
    buttons: [],
    paused: false,
    showHelp: false,
  };
}

const SAVE_KEY = 'tideline-harbour-curling-v1';

export function saveProgress(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      tournament: state.tournament,
      drillProgress: state.drillProgress,
      stats: state.stats,
      settings: state.settings,
    }));
  } catch (err) { /* private mode: play on without saving */ }
}

export function loadProgress(state) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return state;
    const saved = JSON.parse(raw);
    if (saved.tournament) state.tournament = saved.tournament;
    if (saved.drillProgress) state.drillProgress = saved.drillProgress;
    if (saved.stats) state.stats = { ...state.stats, ...saved.stats };
    if (saved.settings) state.settings = { ...state.settings, ...saved.settings };
  } catch (err) { /* corrupted save: start fresh */ }
  return state;
}

export function iceForEnd(end) {
  return ICE_CONDITIONS[(end - 1) % ICE_CONDITIONS.length];
}
