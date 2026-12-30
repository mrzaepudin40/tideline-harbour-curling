// Sweeping rhythm: the brushes work to a beat. Tap Space (or the mouse)
// on the pulse while the stone runs and each stroke lands perfect, good
// or late; perfect strokes polish harder, so the stone carries farther
// and holds its line. Holding still sweeps, rhythm sweeps better.

export const SWEEP_BEAT_SECONDS = 0.52;

export function makeSweepRhythm() {
  return {
    beatPhase: 0,        // 0..1 through the current beat
    combo: 0,            // consecutive good-or-better strokes
    bestCombo: 0,
    lastQuality: '',     // perfect | good | late | ''
    lastQualityAt: -9,
    bonus: 0,            // extra effort ceiling from rhythm, decays
    strokes: 0,
    perfectStrokes: 0,
  };
}

export function advanceSweepBeat(rhythm, dt) {
  rhythm.beatPhase = (rhythm.beatPhase + dt / SWEEP_BEAT_SECONDS) % 1;
  rhythm.bonus = Math.max(0, rhythm.bonus - dt * 0.55);
  return rhythm.beatPhase;
}

// A stroke lands on the beat when the phase is near 0 (or wrapping to 1).
export function registerBrushStroke(rhythm, time) {
  const distance = Math.min(rhythm.beatPhase, 1 - rhythm.beatPhase);
  rhythm.strokes += 1;
  let quality;
  if (distance <= 0.13) quality = 'perfect';
  else if (distance <= 0.3) quality = 'good';
  else quality = 'late';
  if (quality === 'perfect') {
    rhythm.combo += 1;
    rhythm.perfectStrokes += 1;
    rhythm.bonus = Math.min(0.45, rhythm.bonus + 0.22);
  } else if (quality === 'good') {
    rhythm.combo += 1;
    rhythm.bonus = Math.min(0.45, rhythm.bonus + 0.1);
  } else {
    rhythm.combo = 0;
    rhythm.bonus = Math.max(0, rhythm.bonus - 0.08);
  }
  rhythm.bestCombo = Math.max(rhythm.bestCombo, rhythm.combo);
  rhythm.lastQuality = quality;
  rhythm.lastQualityAt = time;
  return quality;
}

export function rhythmEffortCeiling(rhythm) {
  return 0.72 + rhythm.bonus;
}

export function rhythmLabel(rhythm, time) {
  if (time - rhythm.lastQualityAt > 1.1 || !rhythm.lastQuality) return '';
  if (rhythm.lastQuality === 'perfect') return `PERFECT STROKE ×${rhythm.combo}`;
  if (rhythm.lastQuality === 'good') return 'Good brush';
  return 'Off the beat';
}

export function resetSweepRhythm(rhythm) {
  rhythm.combo = 0;
  rhythm.bonus = 0;
  rhythm.lastQuality = '';
  return rhythm;
}
