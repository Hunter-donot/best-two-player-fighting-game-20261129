// Sound effects synthesized with WebAudio — no audio files, no network.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'square';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol || 0.15, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain); gain.connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, lowFreq) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFreq || 1200;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol || 0.25, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter); filter.connect(gain); gain.connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  jab()   { noiseBurst(0.08, 0.22, 2500); tone(220, 0.07, 'square', 0.10, 90); },
  heavy() { noiseBurst(0.16, 0.32, 900);  tone(140, 0.16, 'sawtooth', 0.16, 55); },
  kick()  { noiseBurst(0.13, 0.28, 1400); tone(180, 0.11, 'triangle', 0.14, 70); },
  block() { tone(520, 0.06, 'square', 0.09, 420); noiseBurst(0.05, 0.10, 4000); },
  jump()  { tone(300, 0.14, 'sine', 0.08, 620); },
  dash()  { noiseBurst(0.10, 0.14, 3000); },
  special(){ tone(180, 0.5, 'sawtooth', 0.18, 1400); noiseBurst(0.4, 0.25, 1800); tone(90, 0.5, 'square', 0.12, 45); },
  ko()    { noiseBurst(0.6, 0.4, 500); tone(110, 0.7, 'sawtooth', 0.22, 35); tone(55, 0.8, 'square', 0.14, 28); },
  round() { tone(660, 0.12, 'square', 0.12); setTimeout(() => tone(880, 0.2, 'square', 0.12), 130); },
  select(){ tone(740, 0.08, 'square', 0.10, 990); },
  toggleMute() { muted = !muted; return muted; },
};
