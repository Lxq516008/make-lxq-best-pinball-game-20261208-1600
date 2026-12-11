// Sound: a tiny WebAudio synth, no sample files. Each table event maps to a short envelope of
// oscillators and noise: thock flippers, popping bumpers, rising ramp whooshes and jackpot chords.
let ac = null;
let master = null;
let muted = false;

function ctx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.32;
    master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

function tone(freq, dur, type = 'square', vol = 0.3, slide = 0, delay = 0) {
  const a = ctx();
  if (!a || muted) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur, vol = 0.2, cutoff = 1200) {
  const a = ctx();
  if (!a || muted) return;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = cutoff;
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start();
}

const chord = (notes, dur, type, vol) => notes.forEach((n, i) => tone(n, dur, type, vol, 0, i * 0.07));

const SOUNDS = {
  flipper: () => { noise(0.05, 0.25, 900); tone(90, 0.06, 'square', 0.12); },
  bumper: () => { tone(520, 0.12, 'square', 0.18, 0.5); noise(0.05, 0.15, 3000); },
  sling: () => { tone(300, 0.08, 'sawtooth', 0.15, 0.6); },
  drop: () => { tone(220, 0.1, 'triangle', 0.25, 0.5); noise(0.04, 0.2, 1500); },
  lane: () => tone(880, 0.08, 'triangle', 0.18),
  lanes: () => chord([660, 880, 1100], 0.25, 'triangle', 0.16),
  spin: () => tone(1400, 0.03, 'square', 0.06),
  orbit: () => tone(400, 0.35, 'sawtooth', 0.12, 2.2),
  ramp: () => tone(200, 0.5, 'sawtooth', 0.1, 3),
  rampDone: () => chord([523, 659, 784], 0.2, 'square', 0.1),
  hive: () => { tone(140, 0.3, 'triangle', 0.3, 0.6); },
  kick: () => { noise(0.08, 0.3, 700); },
  lock: () => chord([392, 523, 659, 784], 0.3, 'square', 0.12),
  multiball: () => chord([262, 330, 392, 523, 659, 784, 1046], 0.45, 'sawtooth', 0.1),
  jackpot: () => chord([784, 988, 1175, 1568], 0.4, 'square', 0.12),
  mission: () => chord([523, 784, 1046, 1318], 0.4, 'triangle', 0.16),
  wizard: () => chord([330, 415, 494, 660, 830, 988], 0.6, 'sawtooth', 0.1),
  start: () => chord([440, 554, 659], 0.2, 'triangle', 0.14),
  fail: () => chord([392, 330, 262], 0.3, 'triangle', 0.14),
  launch: () => { noise(0.15, 0.3, 1800); tone(160, 0.2, 'triangle', 0.15, 2); },
  save: () => chord([660, 880], 0.2, 'triangle', 0.16),
  drain: () => tone(300, 0.7, 'sawtooth', 0.14, 0.25),
  reset: () => tone(500, 0.15, 'square', 0.1, 1.5),
  thud: () => noise(0.04, 0.12, 500),
  warn: () => tone(180, 0.3, 'square', 0.2),
  tilt: () => tone(110, 1, 'sawtooth', 0.25, 0.5),
  over: () => chord([523, 392, 330, 262], 0.5, 'triangle', 0.14),
};

export function playSound(name) {
  const fn = SOUNDS[name];
  if (fn) {
    try { fn(); } catch { /* audio is optional */ }
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function unlockAudio() {
  ctx();
}
