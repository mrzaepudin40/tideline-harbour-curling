// Shot replay and the end recap: every delivery is recorded as a trail of
// positions, so the skip can watch the hammer stone curl in one more time.

export function makeShotRecorder() {
  return { frames: [], recording: false, label: '' };
}

export function startRecording(recorder, label) {
  recorder.frames = [];
  recorder.recording = true;
  recorder.label = label;
}

export function recordFrame(recorder, stones, sweeping) {
  if (!recorder.recording) return;
  recorder.frames.push({
    sweeping,
    stones: stones.filter((s) => !s.removed).map((s) => ({
      id: s.id, team: s.team, x: s.x, y: s.y, angle: s.angle,
    })),
  });
  if (recorder.frames.length > 900) recorder.frames.shift();
}

export function stopRecording(recorder) {
  recorder.recording = false;
  return recorder.frames.length;
}

export function makeReplayPlayer(recorder, slowMotion = true) {
  return {
    frames: recorder.frames,
    index: 0,
    playing: recorder.frames.length > 4,
    label: recorder.label,
    speed: slowMotion ? 0.42 : 1,
  };
}

export function replayTrajectoryPoints(player) {
  // The delivered stone's path through the replay, for the trace line.
  if (!player.frames.length) return [];
  const deliveredId = player.frames[player.frames.length - 1].stones
    .map((s) => s.id)
    .find((id) => !player.frames[0].stones.some((s) => s.id === id))
    || player.frames[player.frames.length - 1].stones.at(-1)?.id;
  const points = [];
  for (const frame of player.frames) {
    const stone = frame.stones.find((s) => s.id === deliveredId);
    if (stone) points.push({ x: stone.x, y: stone.y, sweeping: frame.sweeping });
  }
  return points;
}

export function advanceReplay(player, dt) {
  if (!player.playing) return null;
  player.index += dt * 42 * (player.speed || 1);
  if (player.index >= player.frames.length - 1) {
    player.playing = false;
    return player.frames[player.frames.length - 1];
  }
  return player.frames[Math.floor(player.index)];
}

export function endRecapLines(end, result, score) {
  if (result.team === -1) {
    return [`End ${end}: blanked — no score, hammer stays.`,
      `Match score ${score[0]}–${score[1]}.`];
  }
  const name = result.team === 0 ? 'Harbour Reds' : 'Tidewater';
  const word = result.points === 1 ? 'a single' : result.points === 2 ? 'a deuce' : `${result.points} points`;
  return [`End ${end}: ${name} take ${word}.`,
    `Match score ${score[0]}–${score[1]}. Hammer passes.`];
}

export function shotByShotSummary(history) {
  return history.slice(-8).map((entry, i) => `${i + 1}. ${entry}`);
}
