/* =========================================================================
   NetQuest V2 · audio.js
   Audio inmediato: <audio preload="auto"> + Web Audio API de respaldo.
   Cero setTimeout / cero fundidos antes de reproducir.
   Narración: speechSynthesis.cancel() + speak() en el mismo gesto.
   ========================================================================= */
(function () {
  'use strict';

  const FILES = {
    click: 'assets/audio/click.wav',
    correct: 'assets/audio/correct.wav',
    error: 'assets/audio/error.wav',
    xp: 'assets/audio/xp.wav',
    levelup: 'assets/audio/levelup.wav',
    whoosh: 'assets/audio/whoosh.wav',
    scan: 'assets/audio/scan.wav'
  };

  const VOLUME = { click: 0.38, correct: 0.72, error: 0.55, xp: 0.62, levelup: 0.72, whoosh: 0.38, scan: 0.5 };
  const cache = {};
  let ctx = null;
  let unlocking = false;

  function enabled() { return Boolean(NQ.state && NQ.state.audio); }

  function ensureContext() {
    if (!ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      ctx = new Ctx();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function unlock() {
    if (unlocking) return;
    unlocking = true;
    ensureContext();
    Object.keys(cache).forEach(name => {
      const audio = cache[name];
      try {
        audio.load();
      } catch (_) { /* ignorar */ }
    });
    document.removeEventListener('pointerdown', unlock, true);
    document.removeEventListener('keydown', unlock, true);
    document.removeEventListener('touchstart', unlock, true);
  }

  function preload() {
    Object.entries(FILES).forEach(([name, src]) => {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = src;
      audio.volume = VOLUME[name] == null ? 0.65 : VOLUME[name];
      audio.load();
      cache[name] = audio;
    });
  }

  /* Síntesis de respaldo: se programa en el instante actual, sin esperas. */
  function synth(name) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;

    const beep = (freq, start, duration, volume, type, endFreq) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now + start);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + start + duration);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(volume || 0.2, now + start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    };

    if (name === 'click') { beep(1400, 0, 0.05, 0.14, 'sine'); beep(2100, 0, 0.03, 0.05, 'sine'); }
    else if (name === 'correct') { beep(523.25, 0, 0.12, 0.18); beep(659.25, 0.08, 0.12, 0.18); beep(783.99, 0.16, 0.22, 0.2); }
    else if (name === 'error') { beep(220, 0, 0.30, 0.16, 'sawtooth', 110); }
    else if (name === 'xp') { beep(1046.5, 0, 0.08, 0.14); beep(1318.5, 0.06, 0.08, 0.14); beep(1568, 0.12, 0.22, 0.15); }
    else if (name === 'levelup') { beep(523.25, 0, 0.10, 0.17); beep(659.25, 0.09, 0.10, 0.17); beep(783.99, 0.18, 0.10, 0.17); beep(1046.5, 0.27, 0.36, 0.2); }
    else if (name === 'scan') { beep(880, 0, 0.08, 0.15); beep(1174, 0.13, 0.11, 0.15); }
    else if (name === 'whoosh') {
      const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.35, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const source = audioCtx.createBufferSource();
      const filter = audioCtx.createBiquadFilter();
      const gain = audioCtx.createGain();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(400, now);
      filter.frequency.exponentialRampToValueAtTime(1800, now + 0.3);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      source.buffer = buffer;
      source.connect(filter).connect(gain).connect(audioCtx.destination);
      source.start(now);
    }
  }

  function play(name) {
    if (!enabled()) return;
    const audio = cache[name];
    if (audio) {
      try {
        audio.pause();
        audio.currentTime = 0; /* reinicio inmediato, sin pausas */
        audio.volume = VOLUME[name] == null ? 0.65 : VOLUME[name];
        const promise = audio.play();
        if (promise && typeof promise.catch === 'function') {
          promise.catch(() => synth(name));
        }
        return;
      } catch (_) {
        /* continuar con Web Audio */
      }
    }
    synth(name);
  }

  function getSpanishVoice() {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    return voices.find(v => /^es[-_]EC/i.test(v.lang)) ||
      voices.find(v => /^es[-_]MX/i.test(v.lang)) ||
      voices.find(v => /^es/i.test(v.lang)) || null;
  }

  function speak(text, options) {
    if (!enabled() || !text || !('speechSynthesis' in window)) return null;
    const o = Object.assign({ rate: 1.02, pitch: 1, volume: 1, interrupt: true }, options || {});
    if (o.interrupt !== false) window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text));
    utterance.lang = 'es-ES';
    utterance.rate = Math.max(0.6, Math.min(2, o.rate));
    utterance.pitch = o.pitch;
    utterance.volume = o.volume;
    const voice = getSpanishVoice();
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance); /* se envía de inmediato, sin timers */
    return utterance;
  }

  function stop() {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }

  function setEnabled(on) {
    NQ.state.audio = Boolean(on);
    if (!NQ.state.audio) stop();
    NQ.save({ rewards: false });
    NQ.updateChrome();
    if (NQ.state.audio) play('click');
    NQ.toast(NQ.state.audio ? 'Audio activado: respuesta inmediata.' : 'Audio silenciado.', { type: 'info', icon: NQ.state.audio ? '🔊' : '🔇' });
  }

  function toggle() {
    setEnabled(!enabled());
  }

  /* Desbloqueo en el primer gesto real del usuario. */
  function bindUnlock() {
    document.addEventListener('pointerdown', unlock, true);
    document.addEventListener('keydown', unlock, true);
    document.addEventListener('touchstart', unlock, true);
  }

  /* Sonido sutil para botones de navegación y acciones, sin retrasar nada. */
  function bindClickSounds() {
    document.addEventListener('click', event => {
      const button = event.target.closest('.btn, .tn, .nav, .seg-btn, .chip, .device-chip');
      if (!button || button.disabled) return;
      if (button.dataset.noSfx === 'true') return;
      play('click');
    });
  }

  NQ.audio = {
    play,
    speak,
    stop,
    toggle,
    setEnabled,
    preload,
    bindUnlock,
    bindClickSounds,
    isEnabled: enabled
  };

  preload();
  bindUnlock();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindClickSounds, { once: true });
  } else {
    bindClickSounds();
  }
})();
