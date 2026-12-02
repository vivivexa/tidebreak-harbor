// Synthesized harbor sounds: every effect is built from oscillators and noise
// at runtime, so the game ships no audio files and stays fully offline.
export function createHarborAudio() {
  let context = null;
  let muted = false;

  function ensureContext() {
    if (!context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      context = new AudioCtor();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, seconds, type, gain, slideTo) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  function noiseBurst(seconds, gain, filterFreq) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start();
  }

  return {
    unlock() {
      ensureContext();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    cannon() {
      noiseBurst(0.09, 0.16, 900);
      tone(150, 0.08, 'triangle', 0.1, 70);
    },
    splashHit() {
      noiseBurst(0.12, 0.14, 1600);
    },
    sink() {
      noiseBurst(0.3, 0.22, 700);
      tone(220, 0.25, 'sawtooth', 0.06, 55);
    },
    hurt() {
      tone(140, 0.22, 'square', 0.14, 60);
      noiseBurst(0.18, 0.18, 500);
    },
    dash() {
      noiseBurst(0.16, 0.12, 2400);
    },
    pickup() {
      tone(660, 0.09, 'sine', 0.12);
      tone(990, 0.14, 'sine', 0.1);
    },
    horn() {
      tone(196, 0.35, 'triangle', 0.16);
      tone(294, 0.35, 'triangle', 0.1);
    },
    alarm() {
      tone(440, 0.16, 'square', 0.08, 330);
      tone(440, 0.16, 'square', 0.08, 330);
    },
    gameOver() {
      tone(392, 0.3, 'triangle', 0.14, 196);
      tone(196, 0.5, 'triangle', 0.12, 98);
    },
  };
}
