// Placeholder sound made with WebAudio oscillators. No audio files.
let ctx: AudioContext | null = null;
let muted = false;
try { muted = localStorage.getItem('the-crow.muted') === '1'; } catch { /* ignore */ }

function ac() {
  if (!ctx) {
    const C = window.AudioContext || (window as any).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0) {
  const a = muted ? null : ac();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur: number, vol: number, freq: number) {
  const a = muted ? null : ac();
  if (!a) return;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}

export const sfx = {
  /** Call from a user gesture so mobile browsers allow sound. */
  unlock() { if (!muted) ac(); },
  flap() { noise(0.09, 0.12, 900); },
  pickup() { tone(880, 0.08, 'square', 0.04); tone(1320, 0.12, 'square', 0.035, undefined, 0.07); },
  drop() { tone(440, 0.12, 'triangle', 0.06, 220); },
  deposit() { [523, 659, 784].forEach((f, i) => tone(f, 0.25, 'triangle', 0.05, undefined, i * 0.08)); },
  hit() { tone(180, 0.18, 'square', 0.06, 70); noise(0.12, 0.15, 400); },
  /** The Crow's caw: the one recurring sound cue. */
  caw(pitch = 1, vol = 1) { tone(620 * pitch, 0.16, 'sawtooth', 0.05 * vol, 380 * pitch); tone(560 * pitch, 0.2, 'sawtooth', 0.05 * vol, 330 * pitch, 0.2); },
  /** Resonant hum: plays when color returns. */
  hum() { [110, 165, 220].forEach(f => tone(f, 2.4, 'sine', 0.06)); tone(440, 2.0, 'sine', 0.015, 445, 0.3); },
  slow() { tone(300, 0.5, 'sine', 0.05, 150); },
  select() { tone(660, 0.05, 'square', 0.03); },
  toggleMute() {
    muted = !muted;
    try { localStorage.setItem('the-crow.muted', muted ? '1' : '0'); } catch { /* ignore */ }
    return muted;
  },
  get muted() { return muted; },
};
