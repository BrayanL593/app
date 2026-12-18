/* =========================================================================
   NetQuest V2 · game.js
   Zona gamificada: nivel, XP, racha, misiones, insignias y reto diario.
   ========================================================================= */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  function hashDate(date) {
    let hash = 0;
    for (let i = 0; i < date.length; i++) hash = ((hash << 5) - hash + date.charCodeAt(i)) | 0;
    return Math.abs(hash);
  }

  function today() { return NQ.localDate(); }

  function dailyChallenge() {
    const key = today();
    return NQ.DAILY_CHALLENGES[hashDate(key) % NQ.DAILY_CHALLENGES.length];
  }

  function dayLabel(date) {
    return ['D', 'L', 'M', 'M', 'J', 'V', 'S'][date.getDay()];
  }

  function renderStreak() {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const on = i < NQ.state.streakCount;
      days.push(`<div class="streak-day ${on ? 'on' : ''}"><span>${dayLabel(d)}</span><i>${on ? '🔥' : ''}</i><small>${d.getDate()}</small></div>`);
    }
    return days.join('');
  }

  function nextStep() {
    const s = NQ.state;
    if (s.completedLessons.length < 1) return { page: 'lessons', label: 'Comenzar el módulo 01', desc: 'Fundamentos y modelo OSI con video y galería.' };
    if (s.watchedVideos.length < 1) return { page: 'lessons', label: 'Completar un video', desc: 'Activa el explicador o prueba el MP4 del tema.' };
    if (s.simPlacements < 3) return { page: 'ar', label: 'Colocar 3 equipos en el laboratorio AR', desc: 'Simulador 3D en el laboratorio o cámara real desde el celular.' };
    if (!s.museumEntered || s.vrFlows < 1) return { page: 'vr', label: 'Explorar el Museo Virtual FIE', desc: 'Entra con Mateo al laboratorio Cisco y sigue el paquete por la red.' };
    if (s.bestQuiz < 80) return { page: 'quiz', label: 'Superar 80 en el quiz', desc: '10 preguntas con retroalimentación inmediata.' };
    if (s.completedLessons.length < NQ.MODULES.length) return { page: 'lessons', label: 'Completar los 4 módulos', desc: 'Te falta cerrar la ruta de aprendizaje.' };
    return { page: 'profile', label: 'Revisar tus insignias', desc: 'Ya dominas la ruta principal. Explora y repite retos.' };
  }

  function renderDaily() {
    const ch = dailyChallenge();
    const key = today();
    const done = NQ.state.dailyDate === key && NQ.state.dailyDone;
    const options = ch.options.map((opt, i) => `<button class="daily-option" type="button" data-daily="${i}" ${done ? 'disabled' : ''}>${'ABCD'[i]} · ${NQ.escapeHTML(opt)}</button>`).join('');
    return `<div class="daily-card" id="dailyCard">
      <div class="daily-top">
        <div><span class="eyebrow">RETO DIARIO · ${key}</span><h3>Pregunta del día</h3><p>Una sola recompensa por día. La respuesta se comprueba al instante.</p></div>
        <span class="daily-reward">${done ? '✓ COMPLETADO' : '+25 XP'}</span>
      </div>
      <div class="daily-q">${NQ.escapeHTML(ch.q)}</div>
      <div class="daily-options">${options}</div>
      <div class="daily-feedback" id="dailyFeedback">${done ? '✓ Reto completado hoy. Vuelve mañana para una nueva pregunta.' : 'Selecciona una respuesta. El audio y la explicación son inmediatos.'}</div>
      ${done ? '<div class="daily-done">🎁 Recompensa reclamada hoy</div>' : ''}
    </div>`;
  }

  function bindDaily() {
    const card = $('#dailyCard');
    if (!card) return;
    const ch = dailyChallenge();
    const key = today();
    const done = NQ.state.dailyDate === key && NQ.state.dailyDone;
    if (done) return;
    card.querySelectorAll('[data-daily]').forEach(btn => {
      btn.onclick = () => {
        if (NQ.state.dailyDate === key && NQ.state.dailyDone) return;
        const feedback = $('#dailyFeedback');
        const index = Number(btn.dataset.daily);
        if (index === ch.answer) {
          btn.classList.add('correct');
          NQ.state.dailyDate = key;
          NQ.state.dailyDone = true;
          NQ.addXP(25, 'Reto diario');
          NQ.audio.play('correct');
          NQ.toast('¡Reto diario correcto! +25 XP', { type: 'mission', icon: '🎁' });
          if (feedback) {
            feedback.textContent = `✓ ${ch.explain}`;
            feedback.style.color = 'var(--accent-2)';
          }
          card.querySelectorAll('[data-daily]').forEach(b => { b.disabled = true; });
          renderGame();
        } else {
          btn.classList.add('incorrect');
          NQ.audio.play('error');
          if (feedback) {
            feedback.textContent = 'No es la respuesta correcta. Revisa el concepto y vuelve a intentarlo.';
            feedback.style.color = '#ffb4b4';
          }
        }
      };
    });
  }

  function renderGame() {
    const host = $('#gameRoot');
    if (!host) return;
    const s = NQ.state;
    const info = NQ.levelInfo(s.xp);
    const key = today();
    if (s.dailyDate !== key) {
      s.dailyDate = key;
      s.dailyDone = false;
      NQ.save({ rewards: false });
    }
    const step = nextStep();
    const missionDone = NQ.MISSIONS.filter(m => s.missions.includes(m.id)).length;
    const badgeDone = NQ.BADGES.filter(b => s.badges.includes(b.id)).length;

    host.innerHTML = `
      <div class="game-hero">
        <div>
          <div class="game-level">
            <div class="level-orb"><small>NIVEL</small><b>${info.level}</b></div>
            <div>
              <span class="eyebrow">TU RANGO ACTUAL</span>
              <h2>${NQ.escapeHTML(info.name)}</h2>
              <p>Sigue sumando XP para desbloquear el siguiente rango. Todo se guarda en este dispositivo.</p>
            </div>
          </div>
          <div class="game-xp">
            <div class="bar"><i style="width:${info.pct}%"></i></div>
            <small><span>${s.xp.toLocaleString('es-EC')} XP totales</span><span>${info.toNext ? `${info.toNext} XP para el nivel ${info.level + 1}` : 'Nivel máximo'}</span></small>
          </div>
        </div>
        <div class="game-stats">
          <div class="game-stat"><small>Racha</small><strong>🔥 ${s.streakCount}</strong><span>días seguidos</span></div>
          <div class="game-stat"><small>Misiones</small><strong>${missionDone}/${NQ.MISSIONS.length}</strong><span>completadas</span></div>
          <div class="game-stat"><small>Insignias</small><strong>${badgeDone}</strong><span>de ${NQ.BADGES.length}</span></div>
          <div class="game-stat"><small>Mejor quiz</small><strong>${s.bestQuiz || '—'}</strong><span>${s.bestQuiz ? 'puntos' : 'sin intentos'}</span></div>
        </div>
      </div>

      ${renderDaily()}

      <div class="game-grid">
        <div class="panel">
          <div class="panel-title"><span>Misiones de aprendizaje</span><small>${missionDone}/${NQ.MISSIONS.length} · +XP automático</small></div>
          <div class="missions-list">
            ${NQ.MISSIONS.map(m => {
              const done = s.missions.includes(m.id);
              let ok = false;
              try { ok = m.check(s); } catch (_) {}
              return `<div class="mission-item ${done ? 'done' : ''}">
                <div class="mission-check">${done ? '✓' : ok ? '!' : '○'}</div>
                <div class="mission-copy"><b>${NQ.escapeHTML(m.title)}</b><small>${NQ.escapeHTML(m.hint)}${done ? ' · completada' : ok ? ' · lista para reclamar' : ''}</small></div>
                <span class="mission-xp">+${m.xp} XP</span>
              </div>`;
            }).join('')}
          </div>
        </div>
        <div class="panel">
          <div class="panel-title"><span>Insignias</span><small>${badgeDone}/${NQ.BADGES.length} desbloqueadas</small></div>
          <div class="badge-grid">
            ${NQ.BADGES.map(b => {
              const earned = s.badges.includes(b.id);
              return `<div class="badge-card ${earned ? 'earned' : ''}" title="${NQ.escapeHTML(b.desc)}">
                <span>${b.icon}</span><b>${NQ.escapeHTML(b.name)}</b><small>${earned ? 'Obtenida' : NQ.escapeHTML(b.desc)}</small>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>

      <div class="game-grid">
        <div class="panel">
          <div class="panel-title"><span>Racha de aprendizaje</span><small>🔥 ${s.streakCount} días</small></div>
          <div class="streak-calendar">${renderStreak()}</div>
          <div class="game-tip"><b>Cómo mantener la racha:</b> abre NetQuest y completa al menos una acción de aprendizaje cada día. La racha se calcula automáticamente al iniciar la sesión.</div>
        </div>
        <div class="panel">
          <div class="panel-title"><span>Tu siguiente paso recomendado</span><small>Ruta inteligente</small></div>
          <h3 style="font-size:16px;margin:4px 0 4px">${NQ.escapeHTML(step.label)}</h3>
          <p class="muted" style="font-size:10px;line-height:1.6;margin-bottom:10px">${NQ.escapeHTML(step.desc)}</p>
          <button class="btn primary" type="button" data-page="${step.page}">Ir ahora <span>→</span></button>
          <div class="game-actions">
            <button class="btn ghost" type="button" data-page="lessons">Lecciones</button>
            <button class="btn ghost" type="button" data-page="ar">Laboratorio AR</button>
            <button class="btn ghost" type="button" data-page="vr">Museo Virtual</button>
            <button class="btn ghost" type="button" data-page="quiz">Quiz</button>
          </div>
        </div>
      </div>`;

    bindDaily();
  }

  function init() {
    NQ.onPage('game', renderGame);
    NQ.on('state', () => {
      if (document.body.dataset.page === 'game') renderGame();
    });
  }

  NQ.game = { init, render: renderGame, dailyChallenge };
  NQ.initGame = init;
})();
