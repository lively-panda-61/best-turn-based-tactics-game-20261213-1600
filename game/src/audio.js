// Tiny synthesized sound effects — no audio files, no network.
let ctx = null;
let enabled = true;

export function setSoundEnabled(value) { enabled = value; }
export function soundEnabled() { return enabled; }

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (!enabled) return;
  if (!ctx && navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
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
  } catch { /* audio is decoration; never break the game for it */ }
}

export const sfx = {
  move: () => tone(320, 0.09, 'triangle', 0.04, 420),
  select: () => tone(660, 0.06, 'sine', 0.045),
  hit: () => { tone(180, 0.16, 'sawtooth', 0.09, 70); tone(90, 0.2, 'square', 0.05, 50); },
  crit: () => { tone(880, 0.22, 'sawtooth', 0.08, 220); tone(1320, 0.18, 'triangle', 0.06, 660, 0.05); },
  miss: () => tone(900, 0.18, 'sine', 0.05, 1400),
  heal: () => { tone(523, 0.16, 'sine', 0.06); tone(784, 0.22, 'sine', 0.06, null, 0.1); },
  ability: () => tone(440, 0.25, 'triangle', 0.07, 990),
  death: () => tone(300, 0.45, 'sawtooth', 0.07, 60),
  turn: () => tone(494, 0.1, 'triangle', 0.04),
  victory: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.07, null, i * 0.14)),
  defeat: () => [392, 330, 262].forEach((f, i) => tone(f, 0.4, 'triangle', 0.07, null, i * 0.2)),
};
