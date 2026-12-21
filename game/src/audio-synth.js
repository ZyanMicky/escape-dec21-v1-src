// audio-synth.js — every sound of THE TIDE VAULT, synthesized with WebAudio.
// No audio files: clicks, the padlock, keypad chirps and buzz, dial ticks,
// the tide bell and the steel door are all small oscillator/noise recipes.

let audioContext = null;

export function ensureAudio() {
  if (!audioContext && typeof window !== 'undefined' && window.AudioContext) {
    audioContext = new window.AudioContext();
  }
  if (audioContext && audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function tone({ freq, endFreq, type = 'sine', seconds = 0.15, gain = 0.12, delay = 0 }) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + seconds);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function noiseBurst({ seconds = 0.2, gain = 0.08, delay = 0, lowpass = 900 }) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(start);
}

export function playClick() { tone({ freq: 660, endFreq: 440, type: 'triangle', seconds: 0.07, gain: 0.08 }); }
export function playPickup() { tone({ freq: 880, seconds: 0.1, gain: 0.09 }); tone({ freq: 1320, seconds: 0.14, gain: 0.08, delay: 0.07 }); }
export function playPadlockOpen() {
  noiseBurst({ seconds: 0.08, gain: 0.14, lowpass: 2400 });
  tone({ freq: 1560, seconds: 0.22, type: 'triangle', gain: 0.1, delay: 0.05 });
  noiseBurst({ seconds: 0.45, gain: 0.07, delay: 0.12, lowpass: 700 }); // chain slithering down
}
export function playKeypadBeep() { tone({ freq: 1046, type: 'square', seconds: 0.08, gain: 0.045 }); }
export function playKeypadBuzz() { tone({ freq: 140, type: 'sawtooth', seconds: 0.35, gain: 0.1 }); tone({ freq: 147, type: 'sawtooth', seconds: 0.35, gain: 0.07 }); }
export function playKeypadAccept() { [784, 988, 1319].forEach((f, i) => tone({ freq: f, seconds: 0.16, gain: 0.09, delay: i * 0.09 })); }
export function playDialTick() { noiseBurst({ seconds: 0.04, gain: 0.12, lowpass: 3200 }); tone({ freq: 2100, seconds: 0.05, type: 'triangle', gain: 0.05 }); }
export function playDialUnlock() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, seconds: 0.3, type: 'triangle', gain: 0.09, delay: i * 0.11 })); }
export function playDoorGroan() {
  tone({ freq: 82, endFreq: 55, type: 'sawtooth', seconds: 1.4, gain: 0.07 });
  noiseBurst({ seconds: 1.2, gain: 0.05, lowpass: 320 });
}
export function playTideBell() {
  [0, 0.9, 1.8].forEach((delay) => {
    tone({ freq: 392, seconds: 1.1, type: 'sine', gain: 0.14, delay });
    tone({ freq: 1175, seconds: 0.5, type: 'sine', gain: 0.04, delay });
  });
}
export function playWaterLap() { noiseBurst({ seconds: 0.7, gain: 0.025, lowpass: 500 }); }
