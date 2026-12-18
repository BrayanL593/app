/* =========================================================================
   NetQuest V2 · core.js
   Estado persistente, XP/niveles, insignias, misiones, router y utilidades.
   Sin dependencias externas.
   ========================================================================= */
(function () {
  'use strict';

  const KEY = 'netquest_v2_state';
  const LEVELS = [
    { min: 0, name: 'Explorador de redes' },
    { min: 250, name: 'Técnico de redes' },
    { min: 600, name: 'Especialista de redes' },
    { min: 1000, name: 'Arquitecto de redes' },
    { min: 1500, name: 'Ingeniero de núcleo' },
    { min: 2200, name: 'Leyenda de NetQuest' }
  ];

  const defaults = {
    version: 2,
    name: 'Estudiante NetQuest',
    xp: 0,
    completedLessons: [],
    watchedVideos: [],
    bestQuiz: 0,
    lastQuiz: 0,
    quizAttempts: 0,
    badges: [],
    seenDevices: [],
    arFaults: [],
    simulatorPlaced: [],
    simPlacements: 0,
    cameraUsed: false,
    arAnchored: false,
    pois: [],
    vrFlows: 0,
    vrFlowScenes: [],
    museumEntered: false,
    museumScenes: [],
    missions: [],
    streakCount: 0,
    streakDate: '',
    dailyDate: '',
    dailyDone: false,
    lastPage: 'home',
    audio: true,
    theme: 'dark',
    createdAt: Date.now()
  };

  function safeParse(raw, fallback) {
    try { return raw ? JSON.parse(raw) : fallback; } catch (_) { return fallback; }
  }

  function localDate() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function loadState() {
    const saved = safeParse(localStorage.getItem(KEY), null);
    if (saved && typeof saved === 'object') {
      return Object.assign({}, defaults, saved, {
        completedLessons: Array.isArray(saved.completedLessons) ? saved.completedLessons : [],
        watchedVideos: Array.isArray(saved.watchedVideos) ? saved.watchedVideos : [],
        badges: Array.isArray(saved.badges) ? saved.badges : [],
        seenDevices: Array.isArray(saved.seenDevices) ? saved.seenDevices : [],
        arFaults: Array.isArray(saved.arFaults) ? saved.arFaults : [],
        simulatorPlaced: Array.isArray(saved.simulatorPlaced) ? saved.simulatorPlaced : [],
        pois: Array.isArray(saved.pois) ? saved.pois : [],
        vrFlowScenes: Array.isArray(saved.vrFlowScenes) ? saved.vrFlowScenes : [],
        museumScenes: Array.isArray(saved.museumScenes) ? saved.museumScenes : [],
        missions: Array.isArray(saved.missions) ? saved.missions : []
      });
    }

    /* Migración no destructiva desde la V1: conserva puntos y avance. */
    if (localStorage.getItem('nqPoints') !== null || localStorage.getItem('nqCompleted') !== null) {
      const old = {
        xp: Number(localStorage.getItem('nqPoints') || 0),
        name: localStorage.getItem('nqName') || defaults.name,
        completedLessons: safeParse(localStorage.getItem('nqCompleted'), []),
        watchedVideos: safeParse(localStorage.getItem('nqVideos'), []),
        bestQuiz: Number(localStorage.getItem('nqBest') || 0),
        lastQuiz: Number(localStorage.getItem('nqLast') || 0),
        badges: safeParse(localStorage.getItem('nqBadges'), []),
        migratedFromV1: true
      };
      const migrated = Object.assign({}, defaults, old);
      localStorage.setItem(KEY, JSON.stringify(migrated));
      return migrated;
    }
    return Object.assign({}, defaults);
  }

  const state = loadState();

  /* ------------------------------ Niveles ------------------------------ */
  function levelInfo(xp) {
    let index = 0;
    for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].min) index = i;
    const current = LEVELS[index];
    const next = LEVELS[index + 1] || null;
    const span = next ? next.min - current.min : 1;
    const gained = xp - current.min;
    return {
      index,
      level: index + 1,
      name: current.name,
      currentXp: gained,
      span,
      nextXp: next ? next.min : null,
      toNext: next ? Math.max(0, next.min - xp) : 0,
      pct: next ? Math.max(0, Math.min(100, (gained / span) * 100)) : 100
    };
  }

  /* ------------------------------ Utilidades ------------------------------ */
  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function qs(selector, root) { return (root || document).querySelector(selector); }
  function qsa(selector, root) { return Array.from((root || document).querySelectorAll(selector)); }

  function image(file, alt, options) {
    const o = Object.assign({ eager: false, cls: '' }, options || {});
    return `<img src="${NQ.IMG}${file}" alt="${escapeHTML(alt || '')}" class="${o.cls}" data-file="${file}" ${o.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  }

  function creditFor(file) {
    return (NQ.credits && NQ.credits[file]) || NQ.CREDITS_FALLBACK[file] || { artist: 'Wikimedia Commons', license: 'Ver fuente', title: file, page: 'https://commons.wikimedia.org', source: 'Wikimedia Commons' };
  }

  function creditText(file) {
    const c = creditFor(file);
    return `Foto: ${c.artist} · ${c.license} · ${c.source || 'Wikimedia Commons'}`;
  }

  function creditHTML(file, extra) {
    const c = creditFor(file);
    return `<a href="${c.page}" target="_blank" rel="noopener" title="${escapeHTML(c.title)}">${escapeHTML(extra || creditText(file))}</a>`;
  }

  /* ------------------------------ Eventos ------------------------------ */
  const bus = new EventTarget();
  function emit(name, detail) { bus.dispatchEvent(new CustomEvent(name, { detail: detail || {} })); }
  function on(name, fn) { bus.addEventListener(name, fn); }

  /* ------------------------------ Toasts ------------------------------ */
  function toast(message, options) {
    const o = Object.assign({ type: 'info', icon: '✦', timeout: 2800 }, options || {});
    let layer = qs('#toastLayer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'toastLayer';
      layer.className = 'toast-layer';
      layer.setAttribute('aria-live', 'polite');
      document.body.appendChild(layer);
    }
    const el = document.createElement('div');
    el.className = `toast toast-${o.type}`;
    el.innerHTML = `<span class="toast-icon">${o.icon}</span><span>${escapeHTML(message)}</span>`;
    layer.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    window.setTimeout(() => {
      el.classList.remove('show');
      window.setTimeout(() => el.remove(), 220);
    }, o.timeout);
  }

  /* ------------------------------ Persistencia / recompensas ------------------------------ */
  let rewardGuard = false;

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) { /* almacenamiento lleno o bloqueado */ }
  }

  function updateChrome() {
    const info = levelInfo(state.xp);
    qsa('[data-bind="xp"]').forEach(el => { el.textContent = state.xp.toLocaleString('es-EC'); });
    qsa('[data-bind="level"]').forEach(el => { el.textContent = info.level; });
    qsa('[data-bind="levelName"]').forEach(el => { el.textContent = info.name; });
    qsa('[data-bind="streak"]').forEach(el => { el.textContent = state.streakCount; });
    qsa('[data-bind="name"]').forEach(el => { el.textContent = state.name; });
    qsa('[data-bind="quizBest"]').forEach(el => { el.textContent = state.bestQuiz ? `${state.bestQuiz}/100` : '—'; });
    qsa('[data-bind="lessonsDone"]').forEach(el => { el.textContent = `${state.completedLessons.length}/${NQ.MODULES.length}`; });
    qsa('[data-bind="badgesCount"]').forEach(el => { el.textContent = state.badges.length; });
    qsa('[data-bind="levelPct"]').forEach(el => { el.style.width = `${info.pct}%`; });
    qsa('[data-bind="toNext"]').forEach(el => { el.textContent = info.toNext ? `${info.toNext} XP para subir` : 'Nivel máximo'; });
    qsa('[data-bind="avatarInitial"]').forEach(el => { el.textContent = (state.name || 'N').trim().charAt(0).toUpperCase(); });
    const xpBar = qs('#xpProgress');
    if (xpBar) xpBar.style.width = `${info.pct}%`;
    const activeBtn = qs('#audioToggle');
    if (activeBtn) {
      activeBtn.textContent = state.audio ? '🔊' : '🔇';
      activeBtn.setAttribute('aria-label', state.audio ? 'Silenciar sonidos' : 'Activar sonidos');
      activeBtn.setAttribute('aria-pressed', String(state.audio));
    }
    const themeBtn = qs('#themeToggle');
    if (themeBtn) themeBtn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
  }

  function badgeCondition(id) {
    const s = state;
    switch (id) {
      case 'beginner': return s.completedLessons.length >= 1;
      case 'video': return s.watchedVideos.length >= 1;
      case 'quiz': return s.quizAttempts >= 1;
      case 'expert': return s.bestQuiz >= 80;
      case 'scholar': return s.completedLessons.length >= NQ.MODULES.length;
      case 'ar': return s.cameraUsed || s.simulatorPlaced.length >= 1;
      case 'vr': return s.vrFlows >= 1;
      case 'streak': return s.streakCount >= 3;
      case 'master': return levelInfo(s.xp).level >= 5;
      default: return false;
    }
  }

  function checkRewards() {
    if (rewardGuard) return;
    rewardGuard = true;
    let changed = false;

    NQ.MISSIONS.forEach(mission => {
      if (!state.missions.includes(mission.id)) {
        let done = false;
        try { done = mission.check(state); } catch (_) { done = false; }
        if (done) {
          state.missions.push(mission.id);
          state.xp += mission.xp;
          changed = true;
          toast(`Misión cumplida: ${mission.title} · +${mission.xp} XP`, { type: 'mission', icon: '✓', timeout: 3600 });
          if (NQ.audio) NQ.audio.play('xp');
        }
      }
    });

    NQ.BADGES.forEach(badge => {
      if (!state.badges.includes(badge.id) && badgeCondition(badge.id)) {
        state.badges.push(badge.id);
        changed = true;
        toast(`Insignia desbloqueada: ${badge.name}`, { type: 'badge', icon: badge.icon, timeout: 3800 });
        if (NQ.audio) NQ.audio.play('levelup');
      }
    });

    if (changed) {
      persist();
      emit('state', { state });
      updateChrome();
      rewardGuard = false;
      checkRewards();
    } else {
      rewardGuard = false;
    }
  }

  function save(options) {
    const o = Object.assign({ rewards: true }, options || {});
    persist();
    emit('state', { state });
    emit('save', { state });
    updateChrome();
    if (o.rewards) checkRewards();
  }

  function addXP(amount, reason) {
    const value = Math.max(0, Math.round(Number(amount) || 0));
    if (!value) return;
    const before = levelInfo(state.xp).level;
    state.xp += value;
    const afterInfo = levelInfo(state.xp);
    save();
    if (reason) toast(`+${value} XP · ${reason}`, { type: 'xp', icon: '✦' });
    if (afterInfo.level > before) {
      toast(`¡Nivel ${afterInfo.level}! ${afterInfo.name}`, { type: 'level', icon: '⬆', timeout: 4200 });
      if (NQ.audio) NQ.audio.play('levelup');
    }
  }

  /* Insignias/misiones se evalúan también al abrir la app. */
  function bootstrapRewards() { checkRewards(); }

  function updateStreak() {
    const today = localDate();
    if (state.streakDate === today) return;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const y = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    state.streakCount = state.streakDate === y ? state.streakCount + 1 : 1;
    state.streakDate = today;
    persist();
  }

  /* ------------------------------ Router ------------------------------ */
  const pageHooks = {};
  const PAGES = ['home', 'lessons', 'quiz', 'ar', 'vr', 'game', 'profile'];

  function onPage(name, fn) { pageHooks[name] = fn; }

  function go(page, options) {
    const o = Object.assign({ updateHash: true, silent: false }, options || {});
    const target = PAGES.includes(page) ? page : 'home';
    qsa('.page').forEach(section => section.classList.toggle('active', section.id === `page-${target}`));
    qsa('[data-page]').forEach(btn => {
      const on = btn.dataset.page === target;
      if (btn.classList.contains('nav') || btn.classList.contains('tn')) btn.classList.toggle('active', on);
    });
    document.body.dataset.page = target;
    const sidebar = qs('#sidebar');
    if (sidebar) sidebar.classList.remove('open');
    state.lastPage = target;
    persist();
    if (o.updateHash) {
      const hash = `#${target}`;
      if (location.hash !== hash) history.replaceState(null, '', hash);
    }
    const hook = pageHooks[target];
    if (hook) {
      try { hook(); } catch (error) { console.error('[NetQuest] Error al abrir la página', target, error); }
    }
    if (!o.silent) window.scrollTo({ top: 0, behavior: 'auto' });
    emit('route', { page: target });
  }

  /* ------------------------------ Créditos ------------------------------ */
  function normalizeCredits(raw) {
    const map = Object.assign({}, NQ.CREDITS_FALLBACK);
    const list = Array.isArray(raw) ? raw : [];
    list.forEach(item => {
      if (!item || !item.file) return;
      map[item.file] = {
        title: item.title || item.file,
        artist: item.artist || 'Wikimedia Commons',
        license: item.license || 'Ver fuente',
        page: item.page || 'https://commons.wikimedia.org',
        source: item.source || ''
      };
    });
    return map;
  }

  async function loadCredits() {
    try {
      const response = await fetch('assets/creditos_imagenes.json', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      NQ.credits = normalizeCredits(data);
    } catch (_) {
      NQ.credits = normalizeCredits(null);
    }
    emit('credits', { credits: NQ.credits });
  }

  /* Imagen de respaldo elegante si un archivo no existe. */
  function installImageFallback() {
    document.addEventListener('error', event => {
      const img = event.target;
      if (!img || img.tagName !== 'IMG') return;
      img.classList.add('img-missing');
      img.alt = `Imagen no disponible: ${img.dataset.file || 'archivo'}`;
      const wrap = img.closest('.img-wrap');
      if (wrap) wrap.classList.add('has-missing');
    }, true);
  }

  /* ------------------------------ Exponer API ------------------------------ */
  NQ.state = state;
  NQ.LEVELS = LEVELS;
  NQ.KEY = KEY;
  NQ.levelInfo = levelInfo;
  NQ.escapeHTML = escapeHTML;
  NQ.qs = qs;
  NQ.qsa = qsa;
  NQ.image = image;
  NQ.creditFor = creditFor;
  NQ.creditText = creditText;
  NQ.creditHTML = creditHTML;
  NQ.on = on;
  NQ.emit = emit;
  NQ.toast = toast;
  NQ.save = save;
  NQ.addXP = addXP;
  NQ.updateChrome = updateChrome;
  NQ.updateStreak = updateStreak;
  NQ.bootstrapRewards = bootstrapRewards;
  NQ.go = go;
  NQ.onPage = onPage;
  NQ.loadCredits = loadCredits;
  NQ.installImageFallback = installImageFallback;
  NQ.localDate = localDate;
  NQ.credits = normalizeCredits(null);

  /* Atajos de lectura para otras páginas. */
  NQ.hasLesson = id => state.completedLessons.includes(id);
  NQ.hasVideo = id => state.watchedVideos.includes(id);
})();
