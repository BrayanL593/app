/* =========================================================================
   NetQuest V2 · app.js
   Arranque, navegación, inicio, perfil, créditos, modales y ajustes.
   Se carga al final para que todos los módulos registren sus páginas.
   ========================================================================= */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = value => NQ.escapeHTML(value);
  const PAGES = ['home', 'lessons', 'quiz', 'ar', 'vr', 'game', 'profile'];

  /* ============================== TEMA ============================== */
  function applyTheme() {
    const theme = NQ.state.theme === 'light' ? 'light' : 'dark';
    NQ.state.theme = theme;
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f2f8fd' : '#050d1a');
  }

  function setTheme(theme) {
    NQ.state.theme = theme === 'light' ? 'light' : 'dark';
    applyTheme();
    NQ.save({ rewards: false });
    NQ.toast(NQ.state.theme === 'dark' ? 'Tema oscuro activado.' : 'Tema claro activado.', { type: 'info', icon: NQ.state.theme === 'dark' ? '🌙' : '☀️' });
  }

  /* ============================== MODAL ============================== */
  let lastFocus = null;

  function openModal(html) {
    const dialog = $('#appModal');
    const content = $('#modalContent');
    if (!dialog || !content) return;
    lastFocus = document.activeElement;
    content.innerHTML = html;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
      dialog.classList.add('open');
    }
    const close = $('#modalClose');
    if (close) close.focus({ preventScroll: true });
    NQ.emit('modal:open', {});
  }

  function closeModal() {
    const dialog = $('#appModal');
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else {
      dialog.removeAttribute('open');
      dialog.classList.remove('open');
    }
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
  }

  function bindModal() {
    const dialog = $('#appModal');
    if (!dialog) return;
    const close = $('#modalClose');
    if (close) close.addEventListener('click', closeModal);
    dialog.addEventListener('click', event => {
      if (event.target === dialog) closeModal();
    });
    dialog.addEventListener('close', () => {
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
    });
  }

  NQ.openModal = openModal;
  NQ.closeModal = closeModal;

  /* ============================== AYUDA ============================== */
  function showHelp() {
    openModal(`
      <span class="eyebrow">GUÍA RÁPIDA · NETQUEST V2</span>
      <h2>Todo lo que necesitas para empezar</h2>
      <p>La plataforma funciona sin instalar nada. Para cámara y giroscopio se necesita un contexto seguro (<code>https://</code> o <code>localhost</code>).</p>
      <ol>
        <li><strong>Servidor local:</strong> abre una terminal en la carpeta del proyecto y ejecuta <pre>python -m http.server 8000</pre> Luego visita <code>http://localhost:8000</code>.</li>
        <li><strong>Lecciones y video:</strong> cada tema tiene un explicador interactivo inmediato. El botón “Probar video del tema” busca <code>assets/video/temaN-*.mp4</code>; si no existe, puedes cargar un MP4 desde tu equipo.</li>
        <li><strong>Audio:</strong> los sonidos se reproducen en el mismo clic y la voz usa <code>speechSynthesis</code> sin esperas. Actívalos o silécialos con el botón 🔊 de la barra superior.</li>
        <li><strong>Realidad aumentada:</strong> el laboratorio abre en el <strong>Simulador 3D</strong> dentro de un laboratorio: toca un equipo para ver su nombre y función, y sus componentes numerados para identificar cada parte. En el celular también puedes pulsar "Cámara AR" y aceptar el permiso.</li>
        <li><strong>Museo virtual:</strong> entra al Museo Virtual FIE con Mateo, recorre la fachada real, el vestíbulo y el laboratorio Cisco con fotografías reales de los equipos. Arrastra para mirar, usa <strong>WASD</strong> o flechas, rueda para zoom y <strong>Espacio</strong> para seguir el paquete. En móvil activa el giroscopio y la pantalla completa.</li>
        <li><strong>Progreso:</strong> se guarda en <code>${esc(NQ.KEY)}</code> dentro de este navegador. En el perfil puedes exportarlo, importarlo o restablecerlo.</li>
      </ol>
      <p><strong>Si abres <code>index.html</code> con doble clic</strong>, la cámara y el giroscopio pueden quedar bloqueados por el navegador; el resto de la plataforma (lecciones, quiz, simulador AR y RV) sigue funcionando.</p>
      <div class="help-actions" style="margin-top:14px">
        <button class="btn primary" type="button" data-page="lessons">Ir a las lecciones</button>
        <button class="btn ghost" type="button" id="helpCloseBtn">Entendido</button>
      </div>
    `);
    const close = $('#helpCloseBtn');
    if (close) close.onclick = closeModal;
  }

  NQ.showHelp = showHelp;

  /* ============================== HOME ============================== */
  function nextStep() {
    const s = NQ.state;
    if (!s.completedLessons.length) return { page: 'lessons', label: 'Comenzar el módulo 01', desc: 'Fundamentos y modelo OSI con video, voz y galería real.', cta: 'Empezar ahora' };
    if (!s.watchedVideos.length) return { page: 'lessons', label: 'Completar un video', desc: 'Activa el explicador interactivo o prueba el MP4 del tema.', cta: 'Abrir lecciones' };
    if ((s.simPlacements || 0) < 3) return { page: 'ar', label: 'Colocar 3 equipos en RA', desc: `Llevas ${s.simPlacements || 0}/3 en el simulador 3D.`, cta: 'Abrir laboratorio' };
    if (!s.museumEntered || !s.vrFlows) {
      return {
        page: 'vr',
        label: s.museumEntered ? 'Seguir el paquete en el laboratorio Cisco' : 'Explorar el Museo Virtual FIE',
        desc: s.museumEntered ? 'Ya estás dentro del museo: abre el laboratorio Cisco y observa el viaje del paquete.' : 'Mateo te guía por la fachada, el vestíbulo y el laboratorio Cisco con equipos reales.',
        cta: s.museumEntered ? 'Ir al laboratorio' : 'Entrar al museo'
      };
    }
    if (s.bestQuiz < 80) return { page: 'quiz', label: 'Superar 80 en el quiz', desc: 'Diez preguntas con respuesta y explicación inmediatas.', cta: 'Hacer el quiz' };
    if (s.completedLessons.length < NQ.MODULES.length) return { page: 'lessons', label: 'Completar los 4 módulos', desc: `Te falta cerrar ${NQ.MODULES.length - s.completedLessons.length} módulo(s) de la ruta.`, cta: 'Continuar ruta' };
    return { page: 'profile', label: 'Revisar tus insignias', desc: 'Dominas la ruta principal. Explora, repite retos y sube de nivel.', cta: 'Ver mi perfil' };
  }

  function renderHome() {
    const resume = $('#homeResume');
    if (resume) {
      const info = NQ.levelInfo(NQ.state.xp);
      const step = nextStep();
      resume.innerHTML = `
        <div class="resume-top">
          <div>
            <span class="eyebrow">CONTINÚA DONDE LO DEJASTE</span>
            <h3>${esc(step.label)}</h3>
            <p>${esc(step.desc)}</p>
          </div>
          <div class="resume-xp"><strong>${NQ.state.xp.toLocaleString('es-EC')}</strong><small>XP total</small></div>
        </div>
        <div class="resume-bottom">
          <div class="bar"><i style="width:${info.pct}%"></i></div>
          <button class="btn primary" type="button" data-page="${step.page}">${esc(step.cta)} <span>→</span></button>
        </div>`;
    }

    const track = $('#homeModules');
    if (track) {
      track.innerHTML = NQ.MODULES.map(m => {
        const done = NQ.hasLesson(m.id);
        return `<button class="module-mini ${done ? 'done' : ''}" type="button" data-page="lessons" data-module="${m.id}" aria-label="Abrir módulo ${m.num}: ${esc(m.title)}">
          <img class="mm-img" src="${NQ.IMG}${m.poster}" alt="${esc(m.title)}" data-file="${m.poster}" loading="lazy" decoding="async">
          <span class="mm-body">
            <span class="mm-num">MÓDULO ${m.num}</span>
            <b>${esc(m.title)}</b>
            <small>${done ? '✓ Completado' : `${m.minutes} min · ${m.chapters.length} capítulos`}</small>
          </span>
        </button>`;
      }).join('');
    }

    const label = $('#homeProgressLabel');
    if (label) label.textContent = `${NQ.state.completedLessons.length} de ${NQ.MODULES.length} completados`;
  }

  /* ============================== CRÉDITOS ============================== */
  function renderCredits() {
    const files = Object.keys(NQ.credits || {});
    if (!files.length) return;
    const html = files.map(file => {
      const c = NQ.creditFor(file);
      return `<li>
        <b>${esc(c.title)}</b>
        <span>${esc(c.artist)} · ${esc(c.license)}</span>
        <a href="${esc(c.page)}" target="_blank" rel="noopener">${esc(file)} · Ver fuente ↗</a>
      </li>`;
    }).join('');
    ['#creditsList', '#creditsListProfile'].forEach(selector => {
      const host = $(selector);
      if (host) host.innerHTML = html;
    });
    const hero = $('#heroCredit');
    if (hero) hero.textContent = NQ.creditText('hero-datacenter.jpg');
  }

  /* ============================== PERFIL ============================== */
  function renderProfile() {
    const s = NQ.state;
    const info = NQ.levelInfo(s.xp);

    const name = $('#profileName');
    if (name) name.textContent = s.name;
    const level = $('#profileLevel');
    if (level) level.textContent = `Nivel ${info.level} · ${info.name}`;

    const badgeMeta = $('#profileBadgeMeta');
    if (badgeMeta) badgeMeta.textContent = `${s.badges.length}/${NQ.BADGES.length} desbloqueadas`;

    const badges = $('#profileBadges');
    if (badges) {
      badges.innerHTML = NQ.BADGES.map(b => {
        const earned = s.badges.includes(b.id);
        return `<div class="badge-card ${earned ? 'earned' : ''}" title="${esc(b.desc)}">
          <span>${b.icon}</span><b>${esc(b.name)}</b><small>${earned ? 'Obtenida' : esc(b.desc)}</small>
        </div>`;
      }).join('');
    }

    const progress = $('#profileProgress');
    if (progress) {
      progress.innerHTML = NQ.MODULES.map(m => {
        const done = NQ.hasLesson(m.id);
        const watched = NQ.hasVideo(m.id);
        const pct = done ? 100 : watched ? 55 : 0;
        return `<div class="profile-progress-row ${done ? '' : 'pending'}">
          <div><span>${m.num} · ${esc(m.title)}</span><b>${done ? 'Completado' : watched ? 'Video visto' : 'Pendiente'}</b></div>
          <div class="bar"><i style="width:${pct}%"></i></div>
        </div>`;
      }).join('');
    }

    syncSettings();
    if (s.completedLessons.length && !s.completedLessons.includes(0)) {
      /* No se fuerza nada: el perfil solo refleja el estado real. */
    }
  }

  function syncSettings() {
    const audio = $('#profileAudio');
    if (audio) {
      audio.textContent = NQ.state.audio ? 'Activado' : 'Silenciado';
      audio.classList.toggle('off', !NQ.state.audio);
    }
    const theme = $('#profileTheme');
    if (theme) {
      theme.textContent = NQ.state.theme === 'dark' ? 'Oscuro' : 'Claro';
    }
  }

  function bindProfileActions() {
    const edit = $('#editName');
    if (edit) edit.onclick = editName;

    const audio = $('#profileAudio');
    if (audio) audio.onclick = () => NQ.audio.toggle();

    const theme = $('#profileTheme');
    if (theme) theme.onclick = () => setTheme(NQ.state.theme === 'dark' ? 'light' : 'dark');

    const exportBtn = $('#exportProgress');
    if (exportBtn) exportBtn.onclick = exportProgress;

    const importInput = $('#importProgress');
    if (importInput) {
      importInput.onchange = () => {
        const file = importInput.files && importInput.files[0];
        if (file) importProgressFile(file);
        importInput.value = '';
      };
    }

    const reset = $('#resetProgress');
    if (reset) reset.onclick = confirmReset;
  }

  function editName() {
    openModal(`
      <span class="eyebrow">TU IDENTIDAD</span>
      <h2>¿Cómo quieres aparecer?</h2>
      <p>El nombre se guarda solo en este navegador y aparece en la barra lateral y en tu perfil.</p>
      <form id="nameForm" style="margin-top:14px">
        <label style="display:block;font-size:10px;color:var(--muted);margin-bottom:5px" for="nameInput">Nombre visible</label>
        <input id="nameInput" type="text" maxlength="40" autocomplete="nickname" value="${esc(NQ.state.name)}"
          style="width:100%;padding:10px 12px;border-radius:8px;border:1px solid var(--line-strong);background:var(--panel-2);color:var(--text);font-size:13px">
        <div class="help-actions" style="margin-top:14px">
          <button class="btn primary" type="submit">Guardar nombre</button>
          <button class="btn ghost" type="button" id="nameCancel">Cancelar</button>
        </div>
      </form>
    `);
    const input = $('#nameInput');
    if (input) { input.focus({ preventScroll: true }); input.select(); }
    const cancel = $('#nameCancel');
    if (cancel) cancel.onclick = closeModal;
    const form = $('#nameForm');
    if (form) {
      form.onsubmit = event => {
        event.preventDefault();
        const value = (input && input.value ? input.value : '').trim().slice(0, 40);
        if (!value) {
          NQ.toast('Escribe un nombre válido.', { type: 'error', icon: '✎' });
          return;
        }
        NQ.state.name = value;
        NQ.save({ rewards: false });
        NQ.updateChrome();
        renderProfile();
        closeModal();
        NQ.audio.play('correct');
        NQ.toast('Nombre actualizado.', { type: 'mission', icon: '✓' });
      };
    }
  }

  function exportProgress() {
    try {
      const payload = Object.assign({}, NQ.state, { exportedAt: new Date().toISOString(), app: 'NetQuest V2' });
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `netquest-progreso-${NQ.localDate()}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1200);
      NQ.audio.play('correct');
      NQ.toast('Progreso exportado como JSON.', { type: 'mission', icon: '💾' });
    } catch (error) {
      NQ.toast('No se pudo exportar el progreso.', { type: 'error', icon: '💾' });
    }
  }

  function importProgressFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || '{}'));
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Formato inválido');
        const s = NQ.state;

        if (typeof data.name === 'string' && data.name.trim()) s.name = data.name.trim().slice(0, 40);
        if (Number.isFinite(Number(data.xp))) s.xp = Math.max(0, Math.round(Number(data.xp)));
        if (Number.isFinite(Number(data.bestQuiz))) s.bestQuiz = Math.max(0, Math.min(100, Math.round(Number(data.bestQuiz))));
        if (Number.isFinite(Number(data.lastQuiz))) s.lastQuiz = Math.max(0, Math.min(100, Math.round(Number(data.lastQuiz))));
        if (Number.isFinite(Number(data.quizAttempts))) s.quizAttempts = Math.max(0, Math.round(Number(data.quizAttempts)));
        if (Number.isFinite(Number(data.simPlacements))) s.simPlacements = Math.max(0, Math.round(Number(data.simPlacements)));
        if (Number.isFinite(Number(data.vrFlows))) s.vrFlows = Math.max(0, Math.round(Number(data.vrFlows)));
        if (Number.isFinite(Number(data.streakCount))) s.streakCount = Math.max(0, Math.round(Number(data.streakCount)));
        if (typeof data.streakDate === 'string') s.streakDate = data.streakDate.slice(0, 10);
        if (typeof data.dailyDate === 'string') s.dailyDate = data.dailyDate.slice(0, 10);
        if (typeof data.lastPage === 'string' && PAGES.includes(data.lastPage)) s.lastPage = data.lastPage;
        if (typeof data.dailyDone === 'boolean') s.dailyDone = data.dailyDone;
        if (typeof data.cameraUsed === 'boolean') s.cameraUsed = data.cameraUsed;
        if (typeof data.arAnchored === 'boolean') s.arAnchored = data.arAnchored;
        if (typeof data.museumEntered === 'boolean') s.museumEntered = data.museumEntered;
        if (typeof data.audio === 'boolean') s.audio = data.audio;
        if (data.theme === 'light' || data.theme === 'dark') s.theme = data.theme;

        if (Array.isArray(data.completedLessons)) {
          s.completedLessons = [...new Set(data.completedLessons.map(Number).filter(id => NQ.MODULES.some(m => m.id === id)))];
        }
        if (Array.isArray(data.watchedVideos)) {
          s.watchedVideos = [...new Set(data.watchedVideos.map(Number).filter(id => NQ.MODULES.some(m => m.id === id)))];
        }
        if (Array.isArray(data.badges)) {
          s.badges = [...new Set(data.badges.filter(id => NQ.BADGES.some(b => b.id === id)))];
        }
        if (Array.isArray(data.missions)) {
          s.missions = [...new Set(data.missions.filter(id => NQ.MISSIONS.some(m => m.id === id)))];
        }
        const stringArrays = ['seenDevices', 'arFaults', 'pois', 'vrFlowScenes', 'museumScenes'];
        stringArrays.forEach(key => {
          if (Array.isArray(data[key])) s[key] = [...new Set(data[key].filter(item => typeof item === 'string').map(item => item.slice(0, 80)))];
        });

        applyTheme();
        NQ.save({ rewards: false });
        NQ.updateChrome();
        renderHome();
        renderProfile();
        NQ.bootstrapRewards();
        NQ.audio.play('levelup');
        NQ.toast('Progreso importado correctamente.', { type: 'mission', icon: '📥' });
      } catch (error) {
        NQ.toast('El archivo no es un JSON de NetQuest válido.', { type: 'error', icon: '⚠️', timeout: 4200 });
        NQ.audio.play('error');
      }
    };
    reader.onerror = () => {
      NQ.toast('No se pudo leer el archivo.', { type: 'error', icon: '⚠️' });
    };
    reader.readAsText(file);
  }

  function confirmReset() {
    openModal(`
      <span class="eyebrow">ZONA DE MANTENIMIENTO</span>
      <h2>¿Restablecer todo tu progreso?</h2>
      <p>Se borrarán XP, nivel, lecciones completadas, insignias, misiones, inspecciones AR y el recorrido del Museo Virtual guardados en este navegador. Las imágenes, videos y archivos del proyecto <strong>no</strong> se modifican.</p>
      <div class="help-actions" style="margin-top:14px">
        <button class="btn danger" type="button" id="resetConfirm">Sí, borrar mi progreso</button>
        <button class="btn ghost" type="button" id="resetCancel">Cancelar</button>
      </div>
    `);
    const confirm = $('#resetConfirm');
    if (confirm) confirm.onclick = () => {
      try { localStorage.removeItem(NQ.KEY); } catch (_) { /* almacenamiento bloqueado */ }
      closeModal();
      NQ.toast('Progreso restablecido. Recargando…', { type: 'info', icon: '↺', timeout: 1200 });
      window.setTimeout(() => window.location.reload(), 380);
    };
    const cancel = $('#resetCancel');
    if (cancel) cancel.onclick = closeModal;
  }

  /* ============================== CHROME / NAVEGACIÓN ============================== */
  function closeSidebar() {
    const sidebar = $('#sidebar');
    const burger = $('#hamburger');
    if (sidebar) sidebar.classList.remove('open');
    if (burger) burger.setAttribute('aria-expanded', 'false');
  }

  function bindChrome() {
    const audio = $('#audioToggle');
    if (audio) {
      audio.addEventListener('click', () => {
        NQ.audio.toggle();
        syncSettings();
      });
    }

    const theme = $('#themeToggle');
    if (theme) {
      theme.addEventListener('click', () => setTheme(NQ.state.theme === 'dark' ? 'light' : 'dark'));
    }

    const burger = $('#hamburger');
    const sidebar = $('#sidebar');
    if (burger && sidebar) {
      burger.addEventListener('click', () => {
        const open = sidebar.classList.toggle('open');
        burger.setAttribute('aria-expanded', String(open));
        NQ.audio.play('click');
      });
    }

    document.addEventListener('click', event => {
      if (!sidebar || !sidebar.classList.contains('open')) return;
      if (event.target.closest('#sidebar') || event.target.closest('#hamburger')) return;
      closeSidebar();
    });

    const help = $('#helpBtn');
    if (help) help.onclick = showHelp;
    const helpFooter = $('#helpBtnFooter');
    if (helpFooter) helpFooter.onclick = showHelp;

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        closeSidebar();
      } else if (event.key === '?' && !event.target.closest('input, textarea, select')) {
        event.preventDefault();
        showHelp();
      }
    });
  }

  function bindNavigation() {
    document.addEventListener('click', event => {
      const moduleBtn = event.target.closest('[data-module]');
      if (moduleBtn && moduleBtn !== document.body) {
        const id = Number(moduleBtn.dataset.module);
        const page = moduleBtn.dataset.page || 'lessons';
        event.preventDefault();
        if (page === 'lessons' && NQ.media && typeof NQ.media.open === 'function') {
          NQ.media.open(id);
        }
        NQ.go(page);
        return;
      }
      /* <body data-page> lo usa el router para estilos; nunca debe navegar. */
      const pageBtn = event.target.closest('[data-page]');
      if (!pageBtn || pageBtn === document.body || pageBtn === document.documentElement) return;
      event.preventDefault();
      NQ.go(pageBtn.dataset.page);
    });
  }

  function pageFromHash() {
    const raw = location.hash.replace(/^#/, '').split(/[?/]/)[0];
    return PAGES.includes(raw) ? raw : null;
  }

  function bindRouting() {
    window.addEventListener('hashchange', () => {
      const page = pageFromHash();
      if (!page) return;
      const current = document.body.dataset.page;
      if (page !== current) NQ.go(page, { updateHash: false });
    });
  }

  /* ============================== INICIO ============================== */
  function registerPages() {
    NQ.onPage('home', renderHome);
    NQ.onPage('profile', renderProfile);

    NQ.on('state', () => {
      const page = document.body.dataset.page;
      if (page === 'home') renderHome();
      if (page === 'profile') {
        renderProfile();
        syncSettings();
      }
    });

    NQ.on('credits', renderCredits);
  }

  async function boot() {
    NQ.installImageFallback();
    applyTheme();
    bindModal();
    bindChrome();
    bindNavigation();
    bindRouting();
    bindProfileActions();
    NQ.updateStreak();

    await NQ.loadCredits();
    NQ.initMedia();
    NQ.initAR();
    NQ.initVR();
    NQ.initGame();
    if (typeof NQ.initQuiz === 'function') NQ.initQuiz();

    registerPages();
    renderHome();
    renderProfile();
    renderCredits();
    NQ.updateChrome();

    const initial = pageFromHash() || NQ.state.lastPage || 'home';
    NQ.go(initial, { updateHash: true });
    NQ.bootstrapRewards();

    /* Revisa imágenes que fallaron antes de que el script estuviera listo. */
    $$('img').forEach(img => {
      if (img.complete && img.naturalWidth === 0) {
        img.classList.add('img-missing');
        const wrap = img.closest('.img-wrap');
        if (wrap) wrap.classList.add('has-missing');
      }
    });

    document.body.classList.add('booted');
    NQ.emit('app:ready', { page: document.body.dataset.page });
  }

  NQ.app = { boot, renderHome, renderProfile, renderCredits, openModal, closeModal, showHelp, setTheme };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
