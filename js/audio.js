/**
 * QuickChef(G0115) — Procedural Web Audio API Sound Synthesizer
 * Generates chimes, sizzles, countdown ticks, and service bells with zero audio files.
 */

export function createAudioEngine(initialMuted = false) {
  let audioCtx = null;
  let muted = Boolean(initialMuted);

  function ensureContext() {
    if (muted) return null;
    try {
      if (!audioCtx && typeof window !== 'undefined') {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (AudioCtor) {
          audioCtx = new AudioCtor();
        }
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    } catch (_err) {
      return null;
    }
  }

  function playTone({
    freq = 440,
    endFreq = null,
    type = 'sine',
    duration = 0.14,
    gain = 0.12,
    delay = 0,
  }) {
    const ctx = ensureContext();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
      }

      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(gain, start + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch (_err) {
      // Ignore Web Audio scheduling failures in constrained browsers
    }
  }

  function playNoiseBurst(duration = 0.22, gain = 0.08) {
    const ctx = ensureContext();
    if (!ctx) return;
    try {
      const sampleRate = ctx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1800;

      const env = ctx.createGain();
      env.gain.setValueAtTime(gain, ctx.currentTime);
      env.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      source.connect(filter);
      filter.connect(env);
      env.connect(ctx.destination);
      source.start();
    } catch (_err) {
      // Ignore audio failures
    }
  }

  return {
    unlock: () => ensureContext(),
    isMuted: () => muted,
    setMuted: (nextMuted) => {
      muted = Boolean(nextMuted);
      return muted;
    },
    toggleMute: () => {
      muted = !muted;
      return muted;
    },
    playChime: () => {
      playTone({ freq: 587.33, type: 'triangle', duration: 0.14, gain: 0.11, delay: 0 });
      playTone({ freq: 880, type: 'triangle', duration: 0.2, gain: 0.1, delay: 0.08 });
    },
    playSizzle: () => {
      playNoiseBurst(0.24, 0.07);
    },
    playTick: (urgent = false) => {
      playTone({
        freq: urgent ? 920 : 620,
        type: 'square',
        duration: 0.055,
        gain: urgent ? 0.065 : 0.035,
      });
    },
    playBell: () => {
      playTone({ freq: 1046.5, type: 'sine', duration: 0.36, gain: 0.14, delay: 0 });
      playTone({ freq: 1567.98, type: 'sine', duration: 0.28, gain: 0.07, delay: 0.03 });
    },
    playHazardWarning: () => {
      playTone({ freq: 440, endFreq: 520, type: 'sawtooth', duration: 0.14, gain: 0.05 });
    },
    playHazardImpact: () => {
      playTone({ freq: 210, endFreq: 85, type: 'sawtooth', duration: 0.22, gain: 0.12 });
    },
    playError: () => {
      playTone({ freq: 240, endFreq: 160, type: 'triangle', duration: 0.18, gain: 0.1 });
    },
    playLevelComplete: () => {
      playTone({ freq: 523.25, type: 'triangle', duration: 0.16, gain: 0.12, delay: 0 });
      playTone({ freq: 659.25, type: 'triangle', duration: 0.16, gain: 0.12, delay: 0.12 });
      playTone({ freq: 783.99, type: 'triangle', duration: 0.24, gain: 0.13, delay: 0.24 });
      playTone({ freq: 1046.5, type: 'sine', duration: 0.38, gain: 0.14, delay: 0.36 });
    },
  };
}
