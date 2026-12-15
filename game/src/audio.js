// Tiny WebAudio synth: no audio files, every sound is a few oscillators.
// A find plays a rising chime whose pitch climbs with the streak, so a
// combo literally sounds higher; a mistake is a soft low thud.
let ctx = null;
let muted = false;
function ensureCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain, when, slideTo) {
  const c = ensureCtx(); if (!c || muted) return;
  const t = c.currentTime + (when || 0);
  const osc = c.createOscillator(); const g = c.createGain();
  osc.type = type || 'sine'; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain || 0.12, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(c.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
export function setMuted(m) { muted = !!m; }
export function isMuted() { return muted; }
export function soundFind(streak) {
  const base = 523 * Math.pow(2, Math.min(streak, 8) / 12);
  tone(base, 0.16, 'sine', 0.14, 0);
  tone(base * 1.5, 0.22, 'sine', 0.10, 0.05);
  tone(base * 2, 0.3, 'triangle', 0.06, 0.1);
}
export function soundMistake() { tone(160, 0.18, 'triangle', 0.10, 0, 90); }
export function soundHint() { tone(880, 0.12, 'sine', 0.08, 0, 1320); }
export function soundWake() { tone(392, 0.3, 'sine', 0.08, 0, 784); tone(587, 0.4, 'sine', 0.06, 0.08, 1175); }
export function soundComplete() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.11, i * 0.09));
  tone(1319, 0.6, 'sine', 0.08, 0.4);
}
export function soundClick() { tone(660, 0.06, 'sine', 0.05, 0); }
export function soundTick() { tone(1200, 0.05, 'square', 0.03, 0); }
