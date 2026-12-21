// CEILINGWARD — tiny WebAudio synth: flip whoosh, furniture thud, lock chimes, cat.
// No audio files, no network. Starts muted until the first key or click (browser rule).

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain, filterFreq) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  flip() { noiseBurst(0.32, 0.16, 1400); tone(220, 0.3, 'sine', 0.07, 520); },
  thud(speed = 400) { noiseBurst(0.16, Math.min(0.3, speed / 2200), 320); tone(72, 0.18, 'sine', 0.16, 46); },
  jump() { tone(340, 0.14, 'triangle', 0.06, 560); },
  land() { noiseBurst(0.08, 0.08, 500); },
  key() { tone(1180, 0.12, 'triangle', 0.1); tone(1560, 0.2, 'triangle', 0.1, null, 0.09); },
  cat() { tone(880, 0.16, 'sine', 0.09, 1240); tone(1240, 0.22, 'sine', 0.07, 980, 0.15); },
  lock() { tone(660, 0.12, 'square', 0.05); tone(990, 0.24, 'triangle', 0.1, null, 0.1); },
  denied() { tone(190, 0.2, 'square', 0.06, 150); },
  digit() { tone(920, 0.07, 'square', 0.045); },
  door() { tone(523, 0.2, 'triangle', 0.1); tone(659, 0.2, 'triangle', 0.1, null, 0.13); tone(784, 0.42, 'triangle', 0.12, null, 0.26); },
  crush() { noiseBurst(0.3, 0.3, 260); tone(120, 0.3, 'sawtooth', 0.08, 60); },
  bell() { tone(392, 1.1, 'sine', 0.12); tone(587, 0.8, 'sine', 0.05, null, 0.02); },
};
