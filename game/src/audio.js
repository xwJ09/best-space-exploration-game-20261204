// MERIDIAN SALT — sound.
// All sounds are synthesized with WebAudio: no audio files, no network.
// The context is created lazily on the first user gesture (browsers require
// one); calling any of these before that is a silent no-op.

let ctx = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type, gain, when = 0) {
  if (!ctx || ctx.state !== 'running') return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

// Short tick while a scan progresses.
export function scanTick() {
  tone(1180, 0.07, 'sine', 0.05);
}

// Two-note chime when a site is surveyed.
export function discoveryChime() {
  tone(660, 0.16, 'sine', 0.09);
  tone(990, 0.28, 'sine', 0.09, 0.12);
}

// Low-fuel warning blip.
export function lowFuelWarn() {
  tone(220, 0.18, 'square', 0.04);
}

// Bright arpeggio for mission complete.
export function missionFanfare() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, i * 0.11));
}
