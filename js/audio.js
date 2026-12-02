/**
 * QuickChef(G0115) — Procedural Web Audio API Sound Synthesizer
 * Synthesizes subtle, pleasant kitchen chimes and cues with zero external audio assets:
 *  - Ingredient pickup plinks
 *  - Recipe combination shimmer chords & stove sizzles
 *  - Order served service bell + combo harmonics
 *  - Head Chef pop-in personality blips
 *  - Filtered hazard warnings & impacts
 *  - Escalating final 5-second countdown ticks
 */

export function createAudioEngine(initialMuted = false) {
  let audioCtx = null;
  let masterGain = null;
  let cutsceneGain = null;
  let muted = Boolean(initialMuted);
  let lastBlipAtMs = 0;
  let lastSoundEvent = null;

  function ensureContext() {
    if (muted) return null;
    try {
      if (!audioCtx && typeof window !== 'undefined') {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (AudioCtor) {
          audioCtx = new AudioCtor();
        }
      }
      if (audioCtx && !masterGain && typeof audioCtx.createGain === 'function') {
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.72;
        masterGain.connect(audioCtx.destination);
      }
      if (audioCtx && !cutsceneGain && typeof audioCtx.createGain === 'function') {
        cutsceneGain = audioCtx.createGain();
        cutsceneGain.gain.value = 0.0001;
        cutsceneGain.connect(masterGain || audioCtx.destination);
      }
      if (audioCtx && audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
        const maybePromise = audioCtx.resume();
        if (maybePromise && typeof maybePromise.catch === 'function') {
          maybePromise.catch(() => {});
        }
      }
      return audioCtx;
    } catch (_err) {
      return null;
    }
  }

  function recordEvent(kind, meta = {}) {
    lastSoundEvent = { kind, muted, ...meta };
  }

  function rampCutsceneBus(targetGain, duration = 0.45) {
    const ctx = ensureContext();
    if (!ctx || !cutsceneGain?.gain) return false;
    try {
      const now = ctx.currentTime || 0;
      const g = cutsceneGain.gain;
      const dur = Math.max(0.05, Number(duration) || 0.45);
      const curVal = Number.isFinite(g.value) ? Math.max(0.0001, g.value) : 0.0001;
      g.cancelScheduledValues?.(now);
      g.setValueAtTime?.(curVal, now);
      if (targetGain <= 0.001 && typeof g.exponentialRampToValueAtTime === 'function') {
        g.exponentialRampToValueAtTime(0.0001, now + dur);
      } else {
        g.linearRampToValueAtTime?.(Math.max(0.0001, targetGain), now + dur);
      }
      return true;
    } catch (_err) {
      return false;
    }
  }

  function playTone({
    freq = 440,
    endFreq = null,
    type = 'sine',
    duration = 0.14,
    gain = 0.12,
    delay = 0,
    attack = 0.012,
    release = null,
    filterFreq = null,
    useCutsceneBus = false,
  }) {
    const ctx = ensureContext();
    if (!ctx) return false;
    try {
      const start = (ctx.currentTime || 0) + delay;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const targetOut = (useCutsceneBus && cutsceneGain) || masterGain || ctx.destination;

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
      }

      const safeAttack = Math.min(attack, duration * 0.45);
      const safeRelease = release !== null ? Math.min(release, duration * 0.5) : Math.max(0.02, duration - safeAttack);
      const releaseStart = Math.max(start + safeAttack, start + duration - safeRelease);

      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(gain, start + safeAttack);
      if (releaseStart > start + safeAttack) {
        env.gain.setValueAtTime(gain, releaseStart);
      }
      env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      if (filterFreq && typeof ctx.createBiquadFilter === 'function') {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(filterFreq, start);
        osc.connect(filter);
        filter.connect(env);
      } else {
        osc.connect(env);
      }

      env.connect(targetOut);
      osc.start(start);
      osc.stop(start + duration + 0.025);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function playNoiseBurst(duration = 0.22, gain = 0.08, { filterType = 'highpass', filterFreq = 1800 } = {}) {
    const ctx = ensureContext();
    if (!ctx) return false;
    try {
      const sampleRate = ctx.sampleRate || 44100;
      const length = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = filterFreq;

      const start = ctx.currentTime || 0;
      const env = ctx.createGain();
      env.gain.setValueAtTime(gain, start);
      env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      source.connect(filter);
      filter.connect(env);
      env.connect(masterGain || ctx.destination);
      source.start(start);
      return true;
    } catch (_err) {
      return false;
    }
  }

  return {
    unlock: () => ensureContext(),
    isMuted: () => muted,
    getLastSoundEvent: () => lastSoundEvent,
    setMuted: (nextMuted) => {
      muted = Boolean(nextMuted);
      if (masterGain && audioCtx) {
        masterGain.gain.value = muted ? 0 : 0.72;
      }
      return muted;
    },
    toggleMute: () => {
      muted = !muted;
      if (masterGain && audioCtx) {
        masterGain.gain.value = muted ? 0 : 0.72;
      }
      return muted;
    },

    // Tactile copper/stone lid plink on ingredient pickup
    playPickup: () => {
      recordEvent('pickup');
      playTone({ freq: 523.25, endFreq: 587.33, type: 'triangle', duration: 0.085, gain: 0.085, delay: 0 });
      playTone({ freq: 783.99, type: 'sine', duration: 0.11, gain: 0.075, delay: 0.045 });
    },

    // Sparkling South Indian chord shimmer when ingredients combine into a dish
    playCombine: () => {
      recordEvent('combine');
      playTone({ freq: 587.33, type: 'triangle', duration: 0.12, gain: 0.095, delay: 0 });
      playTone({ freq: 739.99, type: 'triangle', duration: 0.14, gain: 0.095, delay: 0.055 });
      playTone({ freq: 880.0, type: 'sine', duration: 0.18, gain: 0.1, delay: 0.11 });
      playTone({ freq: 1174.66, type: 'sine', duration: 0.24, gain: 0.085, delay: 0.16 });
    },

    // Warm celebratory brass service bell + combo overtone when serving an order
    playOrderServed: (comboMultiplier = 1) => {
      const mult = Math.max(1, Number(comboMultiplier) || 1);
      recordEvent('orderServed', { comboMultiplier: mult });
      playTone({ freq: 1046.5, type: 'sine', duration: 0.34, gain: 0.13, delay: 0 });
      playTone({ freq: 1567.98, type: 'sine', duration: 0.26, gain: 0.075, delay: 0.025 });
      if (mult >= 2) {
        const boostFreq = Math.min(2093, 1318.51 + (mult - 2) * 140);
        playTone({ freq: boostFreq, type: 'triangle', duration: 0.22, gain: 0.085, delay: 0.1 });
      }
    },

    // Cozy marimba/woodblock pop-in blip for Head Chef speech callouts
    playHeadChefBlip: (mood = 'cheerful') => {
      const now = Date.now();
      if (now - lastBlipAtMs < 110) return;
      lastBlipAtMs = now;
      recordEvent('headChefBlip', { mood });

      if (mood === 'alert') {
        playTone({ freq: 622.25, type: 'triangle', duration: 0.075, gain: 0.075, delay: 0, filterFreq: 1900 });
        playTone({ freq: 554.37, type: 'triangle', duration: 0.095, gain: 0.07, delay: 0.07, filterFreq: 1900 });
      } else if (mood === 'proud' || mood === 'excited' || mood === 'waving') {
        playTone({ freq: 587.33, type: 'sine', duration: 0.07, gain: 0.07, delay: 0 });
        playTone({ freq: 783.99, type: 'triangle', duration: 0.09, gain: 0.08, delay: 0.055 });
      } else {
        playTone({ freq: 493.88, endFreq: 659.25, type: 'sine', duration: 0.085, gain: 0.075, delay: 0 });
      }
    },

    // Gentle hearth/stone countdown ticks, escalating cleanly over the final 5 seconds
    playCountdownTick: (secondsLeft = 5) => {
      const sec = Math.max(1, Math.min(10, Math.round(secondsLeft || 5)));
      const isFinal5 = sec <= 5;
      recordEvent('countdownTick', { secondsLeft: sec, isFinal5 });
      if (isFinal5) {
        const scaleFreqs = { 5: 659.25, 4: 739.99, 3: 830.61, 2: 932.33, 1: 1046.5 };
        const base = scaleFreqs[sec] || 880;
        playTone({ freq: base, type: 'triangle', duration: 0.085, gain: 0.085, delay: 0 });
        playTone({ freq: base * 1.5, type: 'sine', duration: 0.06, gain: 0.04, delay: 0.01 });
      } else {
        playTone({ freq: 520, type: 'sine', duration: 0.045, gain: 0.032, delay: 0 });
      }
    },

    playChime: () => {
      recordEvent('chime');
      playTone({ freq: 587.33, type: 'triangle', duration: 0.13, gain: 0.095, delay: 0 });
      playTone({ freq: 880, type: 'triangle', duration: 0.18, gain: 0.085, delay: 0.07 });
    },

    playSizzle: () => {
      recordEvent('sizzle');
      playNoiseBurst(0.24, 0.07, { filterType: 'highpass', filterFreq: 1900 });
    },

    playTick: (urgent = false) => {
      recordEvent('tick', { urgent });
      if (urgent) {
        playTone({ freq: 880, type: 'triangle', duration: 0.075, gain: 0.075 });
      } else {
        playTone({ freq: 560, type: 'sine', duration: 0.05, gain: 0.035 });
      }
    },

    playBell: () => {
      recordEvent('bell');
      playTone({ freq: 1046.5, type: 'sine', duration: 0.34, gain: 0.13, delay: 0 });
      playTone({ freq: 1567.98, type: 'sine', duration: 0.26, gain: 0.07, delay: 0.03 });
    },

    // Soft filtered alert pulses tailored cleanly per hazard type
    playHazardWarning: (hazardType = '') => {
      recordEvent('hazardWarning', { hazardType });
      if (hazardType === 'GUST_DRAFT') {
        playNoiseBurst(0.18, 0.045, { filterType: 'bandpass', filterFreq: 950 });
        playTone({ freq: 523.25, endFreq: 440, type: 'sine', duration: 0.16, gain: 0.065, delay: 0.02 });
      } else if (hazardType === 'SLIPPERY_FROST') {
        playTone({ freq: 880, type: 'sine', duration: 0.1, gain: 0.06, delay: 0 });
        playTone({ freq: 783.99, type: 'sine', duration: 0.12, gain: 0.06, delay: 0.09 });
      } else {
        playTone({ freq: 587.33, type: 'triangle', duration: 0.09, gain: 0.065, delay: 0, filterFreq: 1600 });
        playTone({ freq: 493.88, type: 'triangle', duration: 0.11, gain: 0.065, delay: 0.09, filterFreq: 1600 });
      }
    },

    playHazardImpact: () => {
      recordEvent('hazardImpact');
      playTone({ freq: 210, endFreq: 92, type: 'triangle', duration: 0.2, gain: 0.11, filterFreq: 1100 });
      playNoiseBurst(0.12, 0.04, { filterType: 'lowpass', filterFreq: 850 });
    },

    playError: () => {
      recordEvent('error');
      playTone({ freq: 260, endFreq: 175, type: 'triangle', duration: 0.16, gain: 0.09, filterFreq: 1400 });
    },

    playLevelComplete: () => {
      recordEvent('levelComplete');
      playTone({ freq: 523.25, type: 'triangle', duration: 0.15, gain: 0.11, delay: 0 });
      playTone({ freq: 659.25, type: 'triangle', duration: 0.15, gain: 0.11, delay: 0.11 });
      playTone({ freq: 783.99, type: 'triangle', duration: 0.22, gain: 0.12, delay: 0.22 });
      playTone({ freq: 1046.5, type: 'sine', duration: 0.36, gain: 0.13, delay: 0.34 });
    },

    fadeCutsceneVoiceIn: (fadeDuration = 0.48) => {
      recordEvent('cutsceneFadeIn', { fadeDuration });
      return rampCutsceneBus(0.86, fadeDuration);
    },

    fadeCutsceneVoiceOut: (fadeDuration = 0.45) => {
      recordEvent('cutsceneFadeOut', { fadeDuration });
      return rampCutsceneBus(0.0001, fadeDuration);
    },

    // Warm, gentle sweet male vocal cadence with smooth fade-in and fade-off envelope
    playVoiceSyllables: (role = 'chef', mood = 'normal', phraseSeconds = 2.0) => {
      recordEvent('voiceSyllables', { role, mood, phraseSeconds, voiceStyle: 'sweet_man' });
      rampCutsceneBus(0.86, 0.42);
      // Warm gentle male baritone-tenor fundamental range (138Hz - 188Hz)
      const baseFreq =
        role === 'headchef' || role === 'critic'
          ? 142
          : role === 'mother' || role === 'sibling' || role === 'villager'
            ? 176
            : 158;
      const contour =
        mood === 'shiver' || mood === 'sad'
          ? [0, -8, -14]
          : mood === 'proud' || mood === 'cheer'
            ? [0, 18, 28]
            : [0, 12, 4];

      const syllableDur = Math.max(0.28, Math.min(0.46, phraseSeconds * 0.22));
      contour.forEach((delta, idx) => {
        const f = Math.max(115, baseFreq + delta);
        const startDelay = 0.08 + idx * (syllableDur * 0.62);
        // Smooth warm sine fundamental fading gently in and out
        playTone({
          freq: f,
          endFreq: f + (mood === 'proud' ? 10 : -4),
          type: 'sine',
          duration: syllableDur,
          gain: 0.055,
          delay: startDelay,
          attack: syllableDur * 0.36,
          release: syllableDur * 0.44,
          filterFreq: 620,
          useCutsceneBus: true,
        });
        // Soft warm upper overtone at 1.5x (velvet hum)
        playTone({
          freq: f * 1.5,
          type: 'sine',
          duration: syllableDur * 0.9,
          gain: 0.018,
          delay: startDelay + 0.02,
          attack: syllableDur * 0.38,
          release: syllableDur * 0.45,
          filterFreq: 720,
          useCutsceneBus: true,
        });
      });
    },

    playSceneTransition: () => {
      recordEvent('sceneTransition');
      rampCutsceneBus(0.86, 0.52);
      playTone({
        freq: 293.66,
        type: 'sine',
        duration: 0.55,
        gain: 0.042,
        delay: 0,
        attack: 0.22,
        release: 0.28,
        useCutsceneBus: true,
      });
      playTone({
        freq: 440.0,
        type: 'sine',
        duration: 0.65,
        gain: 0.046,
        delay: 0.14,
        attack: 0.24,
        release: 0.34,
        useCutsceneBus: true,
      });
    },
  };
}
