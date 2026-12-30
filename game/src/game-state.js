// Central game state: match, mode, venue, aim with rotation dial, ice
// conditions and the living ice wear map, sweeping rhythm, shot chart,
// tactics card, play-by-play feed, and saved progress (tournament,
// season league, career divisions, shot lab, drills, badges) in
// localStorage.

import { makeTournament } from './tournament-bracket.js';
import { makeSweepTeam } from './sweeping-brush.js';
import { makeSweepRhythm } from './sweeping-rhythm.js';
import { makeShotRecorder } from './replay-and-recap.js';
import { makeSeason } from './season-league-table.js';
import { makeShotChart } from './shot-chart-recap.js';
import { makeCareer } from './career-divisions.js';
import { makeShotLab } from './shot-lab-designer.js';
import { makeIceWearMap } from './ice-wear-map.js';
import { makePlayByPlay } from './play-by-play-feed.js';
import { tacticCardById } from './tactics-cards.js';

export const ICE_CONDITIONS = [
  { name: 'Fresh pebble', frictionScale: 1.0, note: 'Keen ice, honest curl' },
  { name: 'Morning frost', frictionScale: 1.06, note: 'Heavy ice, add weight' },
  { name: 'Worn pebble', frictionScale: 0.95, note: 'Quick and straighter' },
  { name: 'Harbour mist', frictionScale: 1.03, note: 'Frost forming, watch the weight' },
  { name: 'Polished lanes', frictionScale: 0.92, note: 'Fast ice, curls late' },
  { name: 'Snow dusting', frictionScale: 1.09, note: 'Slow and grippy, sweep early' },
  { name: 'Lantern glaze', frictionScale: 0.9, note: 'Glass under the lights, feather it' },
  { name: 'Tide crack sheen', frictionScale: 0.97, note: 'A sheen off the harbour, curls true' },
];

export function makeGameState() {
  return {
    mode: 'menu',           // menu | exhibition | tournament | season | career | drills | shotlab | hotseat | practice
    phase: 'menu',          // menu | aim | sliding | aiThink | endRecap | matchEnd | bracket | seasonTable | careerTable | lab | drillResult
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
    venue: 'dawn',
    handleSet: 'crimson',
    aim: { angle: 0, speed: 5.3, turn: 1, spin: 1, call: 'draw', targetX: 27, targetY: 0 },
    sweeping: false,
    sweepTeam: makeSweepTeam(),
    rhythm: makeSweepRhythm(),
    activeStone: null,
    message: 'Welcome to the harbour sheet.',
    subMessage: 'Choose a mode to begin.',
    commentary: '',
    lastFeedback: '',
    history: [],
    recorder: makeShotRecorder(),
    replay: null,
    tournament: makeTournament(),
    season: makeSeason(),
    career: makeCareer(),
    lab: makeShotLab(),
    wearMap: makeIceWearMap(),
    feed: makePlayByPlay(),
    tactic: tacticCardById('patient-draw'),
    tacticsChosen: 0,
    tacticsKept: 0,
    drillIndex: 0,
    drillProgress: {},
    badges: [],
    chart: makeShotChart(),
    shotClock: 45,
    stats: {
      shots: 0, drawsMade: 0, takeoutsMade: 0, endsWon: 0,
      matchesWon: 0, matchesPlayed: 0, bestEnd: 0, perfectSweeps: 0,
      careerMatches: 0, labSolved: 0, labDesigned: 0, auroraWins: 0,
    },
    settings: { sound: true, prediction: true, speed: 1, shotClock: true },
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

const SAVE_KEY = 'tideline-harbour-curling-v3';
const LEGACY_SAVE_KEYS = ['tideline-harbour-curling-v2', 'tideline-harbour-curling-v1'];

export function saveProgress(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      tournament: state.tournament,
      season: state.season,
      career: state.career,
      tacticsKept: state.tacticsKept,
      tacticsChosen: state.tacticsChosen,
      drillProgress: state.drillProgress,
      badges: state.badges,
      stats: state.stats,
      settings: state.settings,
      venue: state.venue,
      handleSet: state.handleSet,
    }));
  } catch (err) { /* private mode: play on without saving */ }
}

export function loadProgress(state) {
  try {
    let raw = localStorage.getItem(SAVE_KEY);
    for (const key of LEGACY_SAVE_KEYS) if (!raw) raw = localStorage.getItem(key);
    if (!raw) return state;
    const saved = JSON.parse(raw);
    if (saved.tournament) state.tournament = saved.tournament;
    if (saved.season) state.season = { ...makeSeason(), ...saved.season };
    if (saved.career) state.career = { ...makeCareer(), ...saved.career };
    if (saved.tacticsKept) state.tacticsKept = saved.tacticsKept;
    if (saved.tacticsChosen) state.tacticsChosen = saved.tacticsChosen;
    if (saved.drillProgress) state.drillProgress = saved.drillProgress;
    if (saved.badges) state.badges = saved.badges;
    if (saved.stats) state.stats = { ...state.stats, ...saved.stats };
    if (saved.settings) state.settings = { ...state.settings, ...saved.settings };
    if (saved.venue) state.venue = saved.venue;
    if (saved.handleSet) state.handleSet = saved.handleSet;
  } catch (err) { /* corrupted save: start fresh */ }
  return state;
}

export function iceForEnd(end) {
  return ICE_CONDITIONS[(end - 1) % ICE_CONDITIONS.length];
}
