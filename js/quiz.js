/* =========================================================================
   NetQuest V2 · quiz.js
   Quiz de 10 preguntas: respuesta y audio instantáneos, explicación,
   imagen real con crédito, resultado y repaso.
   ========================================================================= */
(function () {
  'use strict';

  const Q = { active: false, index: 0, selected: -1, answered: false, correct: 0, results: [] };
  const $ = s => document.querySelector(s);

  function renderIntro() {
    const host = $('#quizRoot');
    if (!host) return;
    Q.active = false;
    host.innerHTML = `
      <div class="quiz-intro">
        <div class="quiz-icon">🧠</div>
        <span class="eyebrow">EVALUACIÓN DE REDES</span>
        <h2>10 preguntas. Audio y respuesta al instante.</h2>
        <p>Cada pregunta usa una fotografía real y una explicación técnica. Al elegir una opción se comprueba en el mismo clic; sin esperas ni pantallas intermedias.</p>
        <div class="quiz-rules">
          <div><strong>10</strong><span>preguntas</span></div>
          <div><strong>100</strong><span>puntos posibles</span></div>
          <div><strong>${NQ.state.bestQuiz || '—'}</strong><span>tu mejor marca</span></div>
          <div><strong>+XP</strong><span>al finalizar</span></div>
        </div>
        <button class="btn primary" id="startQuiz" type="button">Comenzar quiz <span>→</span></button>
        <p class="muted small" style="margin-top:12px">Atajos: teclas 1 a 4 para responder · Enter para continuar.</p>
      </div>`;
    const start = $('#startQuiz');
    if (start) start.onclick = startQuiz;
  }

  function startQuiz() {
    Q.active = true;
    Q.index = 0;
    Q.selected = -1;
    Q.answered = false;
    Q.correct = 0;
    Q.results = [];
    NQ.audio.play('whoosh');
    renderQuestion();
  }

  function renderQuestion() {
    const host = $('#quizRoot');
    if (!host) return;
    const q = NQ.QUIZ[Q.index];
    const total = NQ.QUIZ.length;
    const percent = Math.round(((Q.index + 1) / total) * 100);
    Q.selected = -1;
    Q.answered = false;
    host.innerHTML = `
      <div class="quiz-shell">
        <div class="quiz-head">
          <span>Pregunta ${Q.index + 1} de ${total}</span>
          <div class="bar"><i style="width:${percent}%"></i></div>
          <span>${percent}%</span>
        </div>
        <div class="quiz-card">
          <div class="quiz-media">
            <img src="${NQ.IMG}${q.image}" alt="Fotografía real relacionada con ${NQ.escapeHTML(q.topic)}" loading="lazy">
            <div class="quiz-media-copy">
              <span class="pill">${NQ.escapeHTML(q.topic)}</span>
              <b>${NQ.escapeHTML(q.q)}</b>
              <small>${NQ.creditHTML(q.image)}</small>
            </div>
          </div>
          <div class="quiz-content">
            <span class="quiz-topic">EVALUACIÓN · ${NQ.escapeHTML(q.topic)}</span>
            <h2>${NQ.escapeHTML(q.q)}</h2>
            <div class="answer-options" id="answerOptions">
              ${q.options.map((opt, i) => `<button class="answer-option" type="button" data-answer="${i}">
                <span class="answer-letter">${'ABCD'[i]}</span>${NQ.escapeHTML(opt)}
              </button>`).join('')}
            </div>
            <div class="answer-feedback" id="answerFeedback" aria-live="polite"></div>
            <div class="quiz-footer">
              <span id="quizPoints">Aciertos: ${Q.correct} · Puntos: ${Q.correct * 10}</span>
              <button class="btn primary hidden" id="nextQuestion" type="button">Siguiente pregunta →</button>
            </div>
          </div>
        </div>
      </div>`;
    const options = host.querySelectorAll('[data-answer]');
    options.forEach(btn => { btn.onclick = () => answer(Number(btn.dataset.answer)); });
    const next = $('#nextQuestion');
    if (next) next.onclick = nextQuestion;
  }

  function answer(index) {
    if (Q.answered) return;
    const q = NQ.QUIZ[Q.index];
    Q.answered = true;
    Q.selected = index;
    const ok = index === q.answer;
    if (ok) Q.correct += 1;
    Q.results.push({ index: Q.index, selected: index, correct: ok });

    document.querySelectorAll('[data-answer]').forEach((btn, i) => {
      btn.disabled = true;
      if (i === q.answer) btn.classList.add('correct');
      else if (i === index) btn.classList.add('incorrect');
      else btn.classList.add('dim');
    });

    const feedback = $('#answerFeedback');
    if (feedback) {
      feedback.className = `answer-feedback show ${ok ? 'ok' : 'bad'}`;
      feedback.innerHTML = `<b>${ok ? '✓ ¡Correcto!' : '✕ Respuesta incorrecta.'}</b> ${NQ.escapeHTML(q.explain)}`;
    }
    const points = $('#quizPoints');
    if (points) points.textContent = `Aciertos: ${Q.correct} · Puntos: ${Q.correct * 10}`;
    const next = $('#nextQuestion');
    if (next) {
      next.classList.remove('hidden');
      next.textContent = Q.index === NQ.QUIZ.length - 1 ? 'Ver resultados →' : 'Siguiente pregunta →';
      next.focus({ preventScroll: true });
    }
    NQ.audio.play(ok ? 'correct' : 'error');
    if (ok) NQ.toast('Respuesta correcta. Explicación visible.', { type: 'xp', icon: '✓' });
  }

  function nextQuestion() {
    if (Q.index < NQ.QUIZ.length - 1) {
      Q.index += 1;
      NQ.audio.play('click');
      renderQuestion();
    } else {
      finishQuiz();
    }
  }

  function finishQuiz() {
    Q.active = false;
    const host = $('#quizRoot');
    if (!host) return;
    const score = Q.correct * 10;
    const total = NQ.QUIZ.length;
    const previousBest = NQ.state.bestQuiz || 0;
    NQ.state.lastQuiz = score;
    NQ.state.bestQuiz = Math.max(previousBest, score);
    NQ.state.quizAttempts = (NQ.state.quizAttempts || 0) + 1;
    NQ.addXP(Math.max(5, score), `Quiz finalizado con ${score}/100`);

    const title = score >= 90 ? '¡Dominio de redes!' : score >= 70 ? '¡Muy buen trabajo!' : score >= 50 ? 'Vas por buen camino' : 'Toca repasar';
    const message = score >= 80
      ? 'Has demostrado un buen dominio de OSI, direccionamiento, hardware y diagnóstico.'
      : 'Repasa las lecciones y el explicador de cada módulo. Puedes repetir el quiz sin límite.';
    const medal = score >= 90 ? '🏆' : score >= 70 ? '🎯' : score >= 50 ? '📘' : '🔁';
    host.innerHTML = `
      <div class="quiz-result">
        <div class="result-medal">${medal}</div>
        <span class="eyebrow">EVALUACIÓN FINALIZADA</span>
        <h2>${title}</h2>
        <p>${message}</p>
        <div class="result-score"><strong>${score}</strong><span>/ 100 puntos · ${Q.correct} de ${total} correctas</span></div>
        <div class="result-actions">
          <button class="btn primary" id="retryQuiz" type="button">Repetir quiz</button>
          <button class="btn ghost" type="button" data-page="lessons">Repasar lecciones</button>
          <button class="btn ghost" type="button" data-page="game">Ver gamificación</button>
        </div>
        <div class="result-review">
          ${NQ.QUIZ.map((q, i) => {
            const result = Q.results[i];
            const ok = result && result.correct;
            return `<div class="review-row ${ok ? '' : 'bad'}"><b>${ok ? '✓' : '✕'}</b><span><strong>${i + 1}. ${NQ.escapeHTML(q.q)}</strong><br>${NQ.escapeHTML(q.explain)}</span></div>`;
          }).join('')}
        </div>
      </div>`;
    const retry = $('#retryQuiz');
    if (retry) retry.onclick = startQuiz;
    NQ.audio.play(score >= 70 ? 'levelup' : 'whoosh');
    NQ.toast(`Quiz terminado: ${score}/100 · +${Math.max(5, score)} XP`, { type: 'level', icon: medal, timeout: 4200 });
  }

  function onKey(event) {
    if (document.body.dataset.page !== 'quiz') return;
    const tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
    if (['input', 'select', 'textarea'].includes(tag)) return;
    if (!Q.active) return;
    if (!Q.answered) {
      if (['1', '2', '3', '4'].includes(event.key)) {
        event.preventDefault();
        answer(Number(event.key) - 1);
      }
    } else if (event.key === 'Enter' || event.key === 'ArrowRight' || event.key === ' ') {
      event.preventDefault();
      nextQuestion();
    }
  }

  function init() {
    renderIntro();
    NQ.onPage('quiz', () => {
      if (!Q.active) renderIntro();
    });
    document.addEventListener('keydown', onKey);
  }

  NQ.quiz = { init, start: startQuiz, Q };
  NQ.initQuiz = init;
})();
