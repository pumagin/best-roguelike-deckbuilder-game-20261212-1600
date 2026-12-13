// Tiny synthesized sound effects with WebAudio. No audio files.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  playCard() { tone(520, 0.09, 'triangle', 0.08, 760); },
  hit() { tone(160, 0.14, 'square', 0.07, 70); },
  block() { tone(300, 0.12, 'sine', 0.1, 210); },
  hurt() { tone(220, 0.18, 'sawtooth', 0.07, 110); },
  draw() { tone(700, 0.05, 'triangle', 0.04, 900); },
  gold() { tone(1180, 0.09, 'sine', 0.07); tone(1560, 0.12, 'sine', 0.06, null, 0.07); },
  potion() { tone(440, 0.16, 'sine', 0.09, 880); },
  death() { tone(300, 0.4, 'sawtooth', 0.08, 50); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.09, null, i * 0.18)); },
  click() { tone(640, 0.05, 'triangle', 0.05); },
};
