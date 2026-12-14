// Every sound in Tidebound is synthesised with WebAudio: no audio files, no
// network. The context starts on the first click or key press, as browsers
// require, and each cue is a short envelope over an oscillator or noise burst.

let ctx = null;
let master = null;

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

function tone(freqFrom, freqTo, seconds, type, gainPeak, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(seconds, filterFreq, gainPeak, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const frames = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export const sfx = {
  castWhoosh() { noiseBurst(0.35, 1800, 0.16); tone(320, 90, 0.3, 'sine', 0.05); },
  lureSplash() { noiseBurst(0.28, 1100, 0.22); tone(520, 180, 0.18, 'sine', 0.08); },
  nibble() { tone(880, 660, 0.09, 'sine', 0.1); },
  biteAlarm() { tone(1180, 1180, 0.12, 'square', 0.07); tone(1180, 1180, 0.12, 'square', 0.07, 0.16); },
  hookSet() { noiseBurst(0.2, 2400, 0.2); tone(240, 520, 0.16, 'triangle', 0.14); },
  reelClick() { tone(1500, 1100, 0.03, 'square', 0.035); },
  surgeWarning() { tone(392, 392, 0.14, 'triangle', 0.12); tone(330, 330, 0.18, 'triangle', 0.12, 0.15); },
  lineSnap() { tone(1400, 120, 0.3, 'sawtooth', 0.14); noiseBurst(0.15, 3000, 0.12); },
  fishLanded() { noiseBurst(0.4, 900, 0.25); tone(196, 392, 0.35, 'triangle', 0.14, 0.05); tone(523, 784, 0.3, 'triangle', 0.1, 0.22); },
  coinClink() { tone(1568, 1568, 0.1, 'sine', 0.09); tone(2093, 2093, 0.16, 'sine', 0.07, 0.07); },
  shopBuy() { tone(659, 659, 0.1, 'triangle', 0.1); tone(988, 988, 0.18, 'triangle', 0.1, 0.09); },
  dayEndBell() { tone(523, 523, 0.6, 'sine', 0.12); tone(392, 392, 0.8, 'sine', 0.1, 0.35); },
};
