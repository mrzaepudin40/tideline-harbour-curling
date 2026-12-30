// Synthesised harbour audio: granite rumble, the click of a takeout, broom
// swish, gulls, crowd murmur and the harbour bell. No audio files, all WebAudio.

let context = null;
let master = null;
let rumbleGain = null;
let enabled = true;

export function initAudio() {
  if (context) return context;
  try {
    context = new (window.AudioContext || window.webkitAudioContext)();
    master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);
    startStoneRumble();
    startCrowdMurmur();
  } catch (err) {
    context = null;
  }
  return context;
}

export function setAudioEnabled(value) {
  enabled = value;
  if (master) master.gain.value = value ? 0.5 : 0;
}

function noiseBuffer(seconds) {
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function startStoneRumble() {
  const source = context.createBufferSource();
  source.buffer = noiseBuffer(2);
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 240;
  rumbleGain = context.createGain();
  rumbleGain.gain.value = 0;
  source.connect(filter).connect(rumbleGain).connect(master);
  source.start();
}

export function setStoneRumble(speed, sweeping) {
  if (!context || !rumbleGain) return;
  const level = enabled ? Math.min(0.32, speed * 0.045) : 0;
  rumbleGain.gain.setTargetAtTime(level, context.currentTime, 0.08);
}

function startCrowdMurmur() {
  const source = context.createBufferSource();
  source.buffer = noiseBuffer(3);
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 520;
  filter.Q.value = 0.6;
  const gain = context.createGain();
  gain.gain.value = 0.016;
  source.connect(filter).connect(gain).connect(master);
  source.start();
}

export function playGraniteClick(strength) {
  if (!context || !enabled) return;
  const osc = context.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = 1450 + strength * 500;
  const gain = context.createGain();
  const now = context.currentTime;
  gain.gain.setValueAtTime(Math.min(0.5, 0.12 + strength * 0.16), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
  osc.connect(gain).connect(master);
  osc.start(now);
  osc.stop(now + 0.16);
}

export function playBroomSwish(effort) {
  if (!context || !enabled || effort < 0.2) return;
  const source = context.createBufferSource();
  source.buffer = noiseBuffer(0.22);
  const filter = context.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 2600;
  const gain = context.createGain();
  const now = context.currentTime;
  gain.gain.setValueAtTime(0.05 * effort, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
  source.connect(filter).connect(gain).connect(master);
  source.start(now);
}

export function playHarbourBell(times) {
  if (!context || !enabled) return;
  for (let i = 0; i < times; i++) {
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 659;
    const overtone = context.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.value = 1318;
    const gain = context.createGain();
    const start = context.currentTime + i * 0.42;
    gain.gain.setValueAtTime(0.16, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 1.1);
    osc.connect(gain);
    overtone.connect(gain);
    gain.connect(master);
    osc.start(start); overtone.start(start);
    osc.stop(start + 1.15); overtone.stop(start + 1.15);
  }
}

export function playCrowdCheer(big) {
  if (!context || !enabled) return;
  const source = context.createBufferSource();
  source.buffer = noiseBuffer(big ? 1.8 : 0.9);
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(700, context.currentTime);
  filter.frequency.linearRampToValueAtTime(1150, context.currentTime + 0.35);
  const gain = context.createGain();
  const now = context.currentTime;
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(big ? 0.22 : 0.11, now + 0.3);
  gain.gain.exponentialRampToValueAtTime(0.001, now + (big ? 1.8 : 0.9));
  source.connect(filter).connect(gain).connect(master);
  source.start(now);
}

export function playGullCry() {
  if (!context || !enabled) return;
  const osc = context.createOscillator();
  osc.type = 'sawtooth';
  const now = context.currentTime;
  osc.frequency.setValueAtTime(1250, now);
  osc.frequency.exponentialRampToValueAtTime(820, now + 0.32);
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1100;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.028, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
  osc.connect(filter).connect(gain).connect(master);
  osc.start(now);
  osc.stop(now + 0.4);
}
