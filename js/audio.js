/**
 * CESARANI — Procedural Web Audio Synthesizer
 * Generates dark kaiju rumble, dorsal charge hum, atomic breath roar,
 * and low-frequency cinematic impact without external audio files.
 */
window.KaijuAudio = (() => {
  let ctx = null;
  let enabled = false;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function createNoiseBuffer(audioCtx, durationSec) {
    const sampleRate = audioCtx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Brownish noise for deep thunderous texture
      lastOut = (lastOut + 0.025 * white) / 1.025;
      data[i] = lastOut * 3.2;
    }
    return buffer;
  }

  function setEnabled(nextState) {
    enabled = Boolean(nextState);
    if (enabled) {
      ensureContext();
    }
    return enabled;
  }

  function isEnabled() {
    return enabled;
  }

  function playDistantRumble() {
    if (!enabled) return;
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const noise = audioCtx.createBufferSource();
    noise.buffer = createNoiseBuffer(audioCtx, 3.2);

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(90, now);
    filter.frequency.linearRampToValueAtTime(140, now + 1.4);
    filter.frequency.exponentialRampToValueAtTime(55, now + 3.1);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 1.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 3.2);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start(now);
    noise.stop(now + 3.2);
  }

  function playChargeHum() {
    if (!enabled) return;
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(48, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + 1.3);

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.exponentialRampToValueAtTime(620, now + 1.3);
    filter.Q.value = 3.5;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 1.0);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 1.4);
  }

  function playAtomicBlast() {
    if (!enabled) return;
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;

    // Sub-bass monster roar
    const sub = audioCtx.createOscillator();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 1.7);

    const subFilter = audioCtx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.setValueAtTime(420, now);
    subFilter.frequency.exponentialRampToValueAtTime(95, now + 1.7);

    const subGain = audioCtx.createGain();
    subGain.gain.setValueAtTime(0.01, now);
    subGain.gain.linearRampToValueAtTime(0.36, now + 0.08);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

    sub.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(audioCtx.destination);
    sub.start(now);
    sub.stop(now + 1.8);

    // Beam plasma noise
    const noise = audioCtx.createBufferSource();
    noise.buffer = createNoiseBuffer(audioCtx, 1.9);

    const nFilter = audioCtx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(750, now);
    nFilter.frequency.exponentialRampToValueAtTime(210, now + 1.8);
    nFilter.Q.value = 0.9;

    const nGain = audioCtx.createGain();
    nGain.gain.setValueAtTime(0.01, now);
    nGain.gain.linearRampToValueAtTime(0.45, now + 0.06);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.9);

    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(audioCtx.destination);
    noise.start(now);
    noise.stop(now + 1.9);
  }

  function playEnterImpact() {
    // Low-frequency cinematic impact always attempts to play on explicit click
    // if sound is enabled OR user explicitly clicked Enter My World
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const boom = audioCtx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(108, now);
    boom.frequency.exponentialRampToValueAtTime(26, now + 1.15);

    const boomGain = audioCtx.createGain();
    boomGain.gain.setValueAtTime(0.001, now);
    boomGain.gain.linearRampToValueAtTime(0.55, now + 0.025);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

    boom.connect(boomGain);
    boomGain.connect(audioCtx.destination);
    boom.start(now);
    boom.stop(now + 1.35);

    // Subtle dark sub-texture
    const noise = audioCtx.createBufferSource();
    noise.buffer = createNoiseBuffer(audioCtx, 1.1);
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(50, now + 1.0);

    const nGain = audioCtx.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(audioCtx.destination);
    noise.start(now);
    noise.stop(now + 1.1);
  }

  return {
    setEnabled,
    isEnabled,
    playDistantRumble,
    playChargeHum,
    playAtomicBlast,
    playEnterImpact
  };
})();
