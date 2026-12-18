/* =========================================================================
   NetQuest V2 · media.js
   Lecciones, galería real, reproductor de video por tema y explicador
   interactivo de respaldo. Audio y voz se disparan en el mismo clic.
   ========================================================================= */
(function () {
  'use strict';

  let current = 0;
  const P = {
    mode: 'fallback',       /* fallback | video | local */
    playing: false,
    t: 0,
    chapter: 0,
    lastChapter: -1,
    rate: 1,
    voice: localStorage.getItem('nq2_voice') !== 'off',
    raf: 0,
    lastTs: 0,
    video: null,
    stage: null,
    fallback: null,
    slides: [],
    localUrl: null,
    module: null
  };

  const pad = n => String(n).padStart(2, '0');
  const fmt = s => {
    const sec = Math.max(0, Math.floor(Number(s) || 0));
    return `${Math.floor(sec / 60)}:${pad(sec % 60)}`;
  };
  const totalSeconds = m => m.chapters.reduce((sum, c) => sum + c.seconds, 0);
  const chapterStart = (m, i) => m.chapters.slice(0, i).reduce((sum, c) => sum + c.seconds, 0);
  const chapterForRatio = (m, ratio) => {
    const total = totalSeconds(m);
    let acc = 0;
    for (let i = 0; i < m.chapters.length; i++) {
      acc += m.chapters[i].seconds;
      if (ratio * total < acc) return i;
    }
    return m.chapters.length - 1;
  };
  const chapterRatio = (m, i) => chapterStart(m, i) / totalSeconds(m);

  function creditsLine(file) {
    return NQ.creditHTML(file);
  }

  /* ============================== LISTA ============================== */
  function renderList() {
    const list = NQ.qs('#lessonList');
    if (!list) return;
    const meta = NQ.qs('#lessonListMeta');
    if (meta) meta.textContent = `${NQ.state.completedLessons.length} de ${NQ.MODULES.length} completados`;
    list.innerHTML = NQ.MODULES.map(m => {
      const done = NQ.hasLesson(m.id);
      const watched = NQ.hasVideo(m.id);
      return `<button class="lesson-choice ${m.id === current ? 'active' : ''} ${done ? 'done' : ''}" type="button" data-lesson="${m.id}">
        <span class="lesson-num">${done ? '✓' : m.num}</span>
        <span class="lesson-choice-copy">
          <b>${NQ.escapeHTML(m.title)}</b>
          <small>${NQ.escapeHTML(m.short)}</small>
          <span class="lesson-choice-status"><i></i>${done ? 'Lección completada' : watched ? 'Video visto' : 'Pendiente'}</span>
        </span>
      </button>`;
    }).join('');
  }

  /* ============================== LECCIÓN ============================== */
  function renderLesson() {
    const view = NQ.qs('#lessonView');
    if (!view) return;
    const m = NQ.MODULES[current] || NQ.MODULES[0];
    current = m.id;
    const done = NQ.hasLesson(m.id);
    view.innerHTML = `
      <div class="lesson-top">
        <span class="pill">${NQ.escapeHTML(m.eyebrow)}</span>
        <span class="lesson-count">Lección ${m.id + 1} de ${NQ.MODULES.length}</span>
      </div>
      <h2>${NQ.escapeHTML(m.title)}</h2>
      <p class="lesson-intro">${NQ.escapeHTML(m.intro)}</p>
      <div class="lesson-meta">
        <span>▤ <b>${NQ.escapeHTML(m.level)}</b></span>
        <span>◷ <b>${m.minutes} min</b></span>
        <span>🎬 <b>Video + explicador</b></span>
        <span>🖼 <b>${m.gallery.length} imágenes reales</b></span>
        <span>${done ? '✅ <b>Completada</b>' : '○ <b>En curso</b>'}</span>
      </div>

      <div id="videoMount"></div>

      <div class="lesson-section-title">Conceptos clave</div>
      <div class="concept-grid">
        ${m.concepts.map(c => `<div class="concept-card"><b>${NQ.escapeHTML(c.term)}</b><p>${NQ.escapeHTML(c.def)}</p></div>`).join('')}
      </div>

      <div class="lesson-section-title">Fotografías reales del tema</div>
      <div class="lesson-gallery">
        ${m.gallery.map(g => `<figure class="img-wrap">
          ${NQ.image(g.file, g.caption)}
          <figcaption>${NQ.escapeHTML(g.caption)}<a href="${NQ.creditFor(g.file).page}" target="_blank" rel="noopener">${NQ.escapeHTML(NQ.creditText(g.file))}</a></figcaption>
        </figure>`).join('')}
      </div>

      <div class="lesson-section-title">Lo que debes recordar</div>
      <div class="takeaway-list">${m.takeaways.map(t => `<div>${NQ.escapeHTML(t)}</div>`).join('')}</div>

      <div class="practice-card">
        <p><b>Práctica sugerida:</b> ${NQ.escapeHTML(m.practice)}</p>
        <button class="btn small ghost" type="button" data-page="${m.id === 0 || m.id === 1 ? 'ar' : 'vr'}">Ir a practicar →</button>
      </div>

      <div class="lesson-actions">
        <button class="btn ghost" type="button" id="prevLesson" ${current === 0 ? 'disabled' : ''}>← Anterior</button>
        <button class="btn primary" type="button" id="completeLesson">${done ? '✓ Lección completada' : 'Marcar como completada · +30 XP'}</button>
        <button class="btn ghost push" type="button" id="nextLesson">${current === NQ.MODULES.length - 1 ? 'Volver al inicio de la ruta →' : 'Siguiente módulo →'}</button>
      </div>`;

    mountPlayer(m);
    bindLessonActions();
    renderList();
  }

  function bindLessonActions() {
    const prev = NQ.qs('#prevLesson');
    const next = NQ.qs('#nextLesson');
    const complete = NQ.qs('#completeLesson');
    if (prev) prev.onclick = () => { current = Math.max(0, current - 1); renderLesson(); };
    if (next) next.onclick = () => { current = (current + 1) % NQ.MODULES.length; renderLesson(); };
    if (complete) complete.onclick = () => {
      if (NQ.state.completedLessons.includes(current)) {
        NQ.toast('Este módulo ya estaba completado.', { type: 'info', icon: '✓' });
      } else {
        NQ.state.completedLessons.push(current);
        NQ.addXP(30, `Módulo ${NQ.MODULES[current].num} completado`);
        complete.textContent = '✓ Lección completada';
        complete.disabled = true;
        renderList();
      }
    };
  }

  /* ============================== REPRODUCTOR ============================== */
  function mountPlayer(m) {
    stopPlayback(true);
    P.module = m;
    P.mode = 'fallback';
    P.t = 0;
    P.chapter = 0;
    P.lastChapter = -1;
    P.playing = false;
    P.rate = 1;
    P.localUrl = null;

    const total = totalSeconds(m);
    const mount = NQ.qs('#videoMount');
    if (!mount) return;
    mount.innerHTML = `
      <div class="np-player" id="npPlayer">
        <div class="np-stage" id="npStage">
          <video id="npVideo" playsinline preload="metadata" poster="${NQ.IMG}${m.poster}"></video>
          <div class="np-fallback" id="npFallback">
            ${m.chapters.map((c, i) => `<div class="np-slide ${i === 0 ? 'active' : ''}" data-slide="${i}" style="background-image:url('${NQ.IMG}${c.image}')">
              <div class="np-slide-content">
                <span class="np-slide-kicker">CAPÍTULO ${pad(i + 1)} · ${fmt(c.seconds)}</span>
                <h4>${NQ.escapeHTML(c.title)}</h4>
                <p>${NQ.escapeHTML(c.text)}</p>
              </div>
            </div>`).join('')}
            <button class="np-play-overlay" id="npBigPlay" type="button" aria-label="Reproducir explicador interactivo">
              <span>▶</span>
            </button>
            <div class="np-error hidden" id="npError">
              <div class="np-error-icon">🎬</div>
              <b>El video aún no está en la carpeta</b>
              <p id="npErrorText">Agrega <code>assets/video/${m.video}</code> o carga un MP4 local. Mientras tanto, el explicador interactivo funciona al instante.</p>
              <div class="np-tools">
                <button type="button" id="npErrorFallback">Usar explicador</button>
                <label class="np-file-btn">Cargar MP4<input type="file" id="npErrorFile" accept="video/mp4,video/webm,video/ogg"></label>
              </div>
            </div>
          </div>
          <span class="np-badge" id="npBadge"><i></i> EXPLICADOR INTERACTIVO</span>
        </div>

        <div class="np-controls">
          <button class="np-play" id="npPlay" type="button" aria-label="Reproducir o pausar">▶</button>
          <input class="np-seek" id="npSeek" type="range" min="0" max="1000" value="0" aria-label="Progreso del video">
          <span class="np-time" id="npTime">0:00 / ${fmt(total)}</span>
          <select class="np-select" id="npRate" aria-label="Velocidad de reproducción">
            <option value="1">1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option>
          </select>
          <button id="npVoice" type="button" class="active" title="Narración por voz">🔊 Voz</button>
          <button id="npFull" type="button" title="Pantalla completa">⛶</button>
        </div>

        <div class="np-chapters" id="npChapters">
          ${m.chapters.map((c, i) => `<button class="np-chapter ${i === 0 ? 'active' : ''}" data-chapter="${i}" type="button"><b>${pad(i + 1)}</b>${NQ.escapeHTML(c.title)}</button>`).join('')}
        </div>

        <div class="np-transcript">
          <details>
            <summary>📝 Transcripción y resumen del módulo</summary>
            <p>${m.chapters.map((c, i) => `<b>${i + 1}. ${NQ.escapeHTML(c.title)}.</b> ${NQ.escapeHTML(c.text)}`).join('<br><br>')}</p>
          </details>
        </div>

        <div class="np-info">
          <p id="npSource">Video esperado: <code>assets/video/${m.video}</code>. El explicador interactivo está activo y no necesita archivo externo.</p>
          <div class="np-tools">
            <button type="button" id="npTestVideo">▶ Probar video del tema</button>
            <label class="np-file-btn">📁 Cargar MP4<input type="file" id="npFile" accept="video/mp4,video/webm,video/ogg"></label>
            <button type="button" id="npSpeak">🔈 Escuchar capítulo</button>
          </div>
        </div>
      </div>`;

    P.stage = NQ.qs('#npStage');
    P.fallback = NQ.qs('#npFallback');
    P.slides = NQ.qsa('.np-slide', mount);
    P.video = NQ.qs('#npVideo');

    bindPlayerEvents(m);
    paintFallback(m, true);
  }

  function bindPlayerEvents(m) {
    const check = el => { if (!el) throw new Error('Elemento del reproductor no encontrado'); return el; };
    const play = check(NQ.qs('#npPlay'));
    const bigPlay = check(NQ.qs('#npBigPlay'));
    const seek = check(NQ.qs('#npSeek'));
    const rate = check(NQ.qs('#npRate'));
    const voice = check(NQ.qs('#npVoice'));
    const full = check(NQ.qs('#npFull'));
    const test = check(NQ.qs('#npTestVideo'));
    const file = check(NQ.qs('#npFile'));
    const speak = check(NQ.qs('#npSpeak'));
    const chapters = check(NQ.qs('#npChapters'));

    const errorFile = NQ.qs('#npErrorFile');
    if (errorFile) {
      errorFile.onchange = () => {
        const selected = errorFile.files && errorFile.files[0];
        if (selected) loadLocalVideo(selected);
      };
    }
    const errorFallback = NQ.qs('#npErrorFallback');
    if (errorFallback) {
      errorFallback.onclick = () => {
        const error = NQ.qs('#npError');
        if (error) error.classList.add('hidden');
        const big = NQ.qs('#npBigPlay');
        if (big) big.classList.remove('hidden');
        NQ.audio.play('click');
      };
    }

    const toggle = () => { P.playing ? pause() : start(); };
    play.onclick = toggle;
    bigPlay.onclick = () => start();
    seek.oninput = () => {
      const ratio = Number(seek.value) / 1000;
      if (P.mode === 'video' && P.video && Number.isFinite(P.video.duration)) {
        P.video.currentTime = ratio * P.video.duration;
      } else {
        P.t = ratio * totalSeconds(m);
        P.chapter = chapterForRatio(m, ratio);
        paintFallback(m);
        if (P.playing) speakChapter(m);
      }
    };
    rate.onchange = () => {
      P.rate = Number(rate.value) || 1;
      if (P.video) P.video.playbackRate = P.rate;
    };
    voice.onclick = () => {
      P.voice = !P.voice;
      localStorage.setItem('nq2_voice', P.voice ? 'on' : 'off');
      voice.classList.toggle('active', P.voice);
      voice.textContent = P.voice ? '🔊 Voz' : '🔇 Voz';
      if (!P.voice) NQ.audio.stop();
      else if (P.playing) speakChapter(m);
      NQ.toast(P.voice ? 'Narración activada: habla en el mismo clic.' : 'Narración desactivada.', { type: 'info', icon: P.voice ? '🔊' : '🔇' });
    };
    voice.classList.toggle('active', P.voice);
    voice.textContent = P.voice ? '🔊 Voz' : '🔇 Voz';

    full.onclick = () => {
      if (!document.fullscreenElement) {
        (P.stage.requestFullscreen ? P.stage.requestFullscreen() : Promise.reject()).catch(() => {
          NQ.toast('Pantalla completa no disponible en este navegador.', { type: 'error', icon: '⛶' });
        });
      } else {
        document.exitFullscreen().catch(() => {});
      }
    };

    chapters.onclick = event => {
      const btn = event.target.closest('[data-chapter]');
      if (!btn) return;
      const index = Number(btn.dataset.chapter);
      if (P.mode === 'video' && P.video && Number.isFinite(P.video.duration)) {
        P.video.currentTime = chapterRatio(m, index) * P.video.duration;
      } else {
        P.t = chapterStart(m, index);
        P.chapter = index;
        P.lastChapter = -1;
        paintFallback(m);
        if (P.playing) speakChapter(m);
      }
    };

    test.onclick = () => testThemeVideo(m);
    file.onchange = () => {
      const selected = file.files && file.files[0];
      if (selected) loadLocalVideo(selected);
    };
    speak.onclick = () => {
      if (!P.voice) {
        P.voice = true;
        localStorage.setItem('nq2_voice', 'on');
        voice.classList.add('active');
        voice.textContent = '🔊 Voz';
      }
      NQ.audio.speak(m.chapters[P.chapter].text, { rate: P.rate });
      NQ.toast('Narración inmediata del capítulo actual.', { type: 'info', icon: '🔈' });
    };
  }

  function start() {
    const m = P.module;
    if (!m) return;
    if (P.mode === 'video' && P.video && P.video.src) {
      const promise = P.video.play();
      if (promise && promise.catch) {
        promise.catch(() => {
          switchToFallback('No se pudo reproducir el video. Explicador activado.', true);
          startFallback(m);
        });
      }
      return;
    }
    startFallback(m);
  }

  function startFallback(m) {
    if (P.playing) return;
    P.playing = true;
    P.lastTs = 0;
    NQ.qs('#npBigPlay').classList.add('hidden');
    NQ.qs('#npPlay').textContent = '❚❚';
    speakChapter(m); /* inmediato: mismo gesto del usuario */
    cancelAnimationFrame(P.raf);
    P.raf = requestAnimationFrame(ts => tick(ts, m));
  }

  function pause() {
    P.playing = false;
    cancelAnimationFrame(P.raf);
    if (P.video && P.mode === 'video') P.video.pause();
    NQ.audio.stop();
    const big = NQ.qs('#npBigPlay');
    if (big) big.classList.remove('hidden');
    const play = NQ.qs('#npPlay');
    if (play) play.textContent = '▶';
  }

  function tick(ts, m) {
    if (!P.playing) return;
    if (!P.lastTs) P.lastTs = ts;
    const dt = Math.min(0.12, (ts - P.lastTs) / 1000);
    P.lastTs = ts;
    P.t += dt * P.rate;
    const total = totalSeconds(m);
    if (P.t >= total) {
      P.t = total;
      paintFallback(m);
      finish(m);
      return;
    }
    paintFallback(m);
    P.raf = requestAnimationFrame(next => tick(next, m));
  }

  function paintFallback(m, initial) {
    const total = totalSeconds(m) || 1;
    const ratio = Math.max(0, Math.min(1, P.t / total));
    const chapter = chapterForRatio(m, ratio);
    if (chapter !== P.lastChapter || initial) {
      P.slides.forEach((slide, i) => slide.classList.toggle('active', i === chapter));
      NQ.qsa('#npChapters .np-chapter').forEach((btn, i) => {
        btn.classList.toggle('active', i === chapter);
        btn.classList.toggle('done', i < chapter);
      });
      P.chapter = chapter;
      P.lastChapter = chapter;
      if (P.playing && !initial) speakChapter(m);
    }
    const seek = NQ.qs('#npSeek');
    const time = NQ.qs('#npTime');
    if (seek) seek.value = Math.round(ratio * 1000);
    if (time) time.textContent = `${fmt(P.t)} / ${fmt(totalSeconds(m))}`;
  }

  function speakChapter(m) {
    if (!P.voice || !P.playing) return;
    const chapter = m.chapters[P.chapter] || m.chapters[0];
    NQ.audio.speak(chapter.text, { rate: P.rate });
  }

  function finish(m) {
    P.playing = false;
    cancelAnimationFrame(P.raf);
    NQ.audio.stop();
    const big = NQ.qs('#npBigPlay');
    if (big) big.classList.remove('hidden');
    const play = NQ.qs('#npPlay');
    if (play) play.textContent = '▶';
    markWatched(m);
  }

  function markWatched(m) {
    if (!NQ.state.watchedVideos.includes(m.id)) {
      NQ.state.watchedVideos.push(m.id);
      NQ.addXP(15, `Video del módulo ${m.num}`);
      NQ.toast('Video completado. Puedes marcar la lección como completada.', { type: 'mission', icon: '🎬' });
      renderList();
    }
  }

  /* ============================== VIDEO REAL ============================== */
  function createFreshVideo(m) {
    const old = NQ.qs('#npVideo');
    const video = document.createElement('video');
    video.id = 'npVideo';
    video.playsInline = true;
    video.preload = 'metadata';
    video.poster = `${NQ.IMG}${m.poster}`;
    if (old && old.parentNode) old.parentNode.replaceChild(video, old);
    P.video = video;
    return video;
  }

  function bindVideo(m) {
    const video = P.video;
    if (!video) return;
    video.onplay = () => {
      P.playing = true;
      NQ.qs('#npBigPlay').classList.add('hidden');
      NQ.qs('#npPlay').textContent = '❚❚';
    };
    video.onpause = () => {
      P.playing = false;
      NQ.qs('#npBigPlay').classList.remove('hidden');
      NQ.qs('#npPlay').textContent = '▶';
    };
    video.ontimeupdate = () => {
      if (!video.duration || !Number.isFinite(video.duration)) return;
      const ratio = video.currentTime / video.duration;
      const chapter = chapterForRatio(m, ratio);
      if (chapter !== P.lastChapter) {
        P.lastChapter = chapter;
        P.chapter = chapter;
        NQ.qsa('#npChapters .np-chapter').forEach((btn, i) => {
          btn.classList.toggle('active', i === chapter);
          btn.classList.toggle('done', i < chapter);
        });
      }
      const seek = NQ.qs('#npSeek');
      const time = NQ.qs('#npTime');
      if (seek) seek.value = Math.round(ratio * 1000);
      if (time) time.textContent = `${fmt(video.currentTime)} / ${fmt(video.duration)}`;
    };
    video.onended = () => finish(m);
  }

  function useVideoMode(m, sourceLabel) {
    P.mode = 'video';
    P.playing = false;
    P.fallback.classList.add('hidden');
    const stage = P.stage;
    stage.classList.add('video-mode');
    const video = P.video;
    video.classList.remove('hidden');
    video.style.display = 'block';
    bindVideo(m);
    const badge = NQ.qs('#npBadge');
    if (badge) {
      badge.innerHTML = '<i></i> VIDEO DEL TEMA';
      badge.classList.remove('warn');
    }
    const source = NQ.qs('#npSource');
    if (source) source.innerHTML = sourceLabel;
    const error = NQ.qs('#npError');
    if (error) error.classList.add('hidden');
    const big = NQ.qs('#npBigPlay');
    if (big) big.classList.remove('hidden');
    const play = NQ.qs('#npPlay');
    if (play) play.textContent = '▶';
  }

  function testThemeVideo(m) {
    const url = `${NQ.VID}${m.video}`;
    const source = NQ.qs('#npSource');
    if (source) source.innerHTML = `Probando <code>${url}</code>…`;
    NQ.toast(`Probando ${m.video}…`, { type: 'info', icon: '🎬' });
    NQ.audio.play('scan');

    const video = createFreshVideo(m);
    let settled = false;

    const ok = () => {
      if (settled) return;
      settled = true;
      useVideoMode(m, `Video real: <code>${url}</code> · ${NQ.creditText(m.poster)}`);
      NQ.toast('Video encontrado. Reproduciendo ahora.', { type: 'mission', icon: '✓' });
      const promise = video.play();
      if (promise && promise.catch) promise.catch(() => { /* el usuario puede pulsar play */ });
    };
    const fail = () => {
      if (settled) return;
      settled = true;
      switchToFallback(`No se encontró <code>${m.video}</code>. Se activó el explicador interactivo.`, true);
    };

    video.addEventListener('loadeddata', ok, { once: true });
    video.addEventListener('canplay', ok, { once: true });
    video.addEventListener('error', fail, { once: true });
    video.src = url;
    video.load();
  }

  function switchToFallback(message, notify) {
    P.mode = 'fallback';
    P.playing = false;
    cancelAnimationFrame(P.raf);
    NQ.audio.stop();
    if (P.video) {
      try { P.video.pause(); } catch (_) {}
      P.video.removeAttribute('src');
      try { P.video.load(); } catch (_) {}
    }
    if (P.fallback) P.fallback.classList.remove('hidden');
    if (P.stage) P.stage.classList.remove('video-mode');
    if (P.video) P.video.classList.add('hidden');
    const badge = NQ.qs('#npBadge');
    if (badge) {
      badge.innerHTML = '<i></i> EXPLICADOR INTERACTIVO';
      badge.classList.add('warn');
    }
    const source = NQ.qs('#npSource');
    if (source) source.innerHTML = message || `El video aún no existe en <code>${NQ.VID}${P.module.video}</code>. Usa el explicador o carga un MP4 local.`;
    const big = NQ.qs('#npBigPlay');
    if (big) big.classList.toggle('hidden', Boolean(notify));
    const error = NQ.qs('#npError');
    if (error) error.classList.toggle('hidden', !notify);
    P.t = 0;
    P.chapter = 0;
    P.lastChapter = -1;
    paintFallback(P.module, true);
    if (notify) NQ.toast('Explicador interactivo activo. No hay espera de audio.', { type: 'info', icon: '🎬' });
  }

  function loadLocalVideo(file) {
    const m = P.module;
    if (!file) return;
    if (P.localUrl) URL.revokeObjectURL(P.localUrl);
    P.localUrl = URL.createObjectURL(file);
    const video = createFreshVideo(m);
    useVideoMode(m, `Video local cargado: <code>${NQ.escapeHTML(file.name)}</code> · sin subirlo a ningún servidor.`);
    video.src = P.localUrl;
    video.load();
    const promise = video.play();
    if (promise && promise.catch) {
      promise.catch(() => NQ.toast('Pulsa ▶ para iniciar el video cargado.', { type: 'info', icon: '🎬' }));
    }
    NQ.toast(`Video local listo: ${file.name}`, { type: 'mission', icon: '✓' });
  }

  function stopPlayback(silent) {
    P.playing = false;
    cancelAnimationFrame(P.raf);
    NQ.audio.stop();
    if (P.video) { try { P.video.pause(); } catch (_) {} }
    if (P.localUrl) { URL.revokeObjectURL(P.localUrl); P.localUrl = null; }
    if (!silent) P.t = 0;
  }

  /* ============================== EVENTOS GLOBALES ============================== */
  function init() {
    const list = NQ.qs('#lessonList');
    if (list) {
      list.addEventListener('click', event => {
        const btn = event.target.closest('[data-lesson]');
        if (!btn) return;
        current = Number(btn.dataset.lesson);
        renderLesson();
      });
    }
    NQ.on('state', () => {
      if (document.body.dataset.page === 'lessons') renderList();
    });
    NQ.on('route', event => {
      if (event.detail.page !== 'lessons') {
        const videoPlaying = P.video && !P.video.paused;
        if (P.playing || videoPlaying) pause();
      }
    });
    NQ.onPage('lessons', () => {
      renderList();
      renderLesson();
    });
  }

  function open(id) {
    const lesson = NQ.MODULES.find(m => m.id === Number(id));
    if (!lesson) return;
    current = lesson.id;
    renderLesson();
  }

  NQ.media = { init, renderLesson, renderList, open, P, totalSeconds };
  NQ.initMedia = init;
})();
