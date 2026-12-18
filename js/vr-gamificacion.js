/* =========================================================================
   NetQuest V2 · vr-gamificacion.js
   Museo Virtual FIE: fachada real, vestíbulo y laboratorio Cisco ilustrados,
   galería fotográfica, guía Mateo, estaciones con fotos reales, flujo de
   paquetes, arrastre/WASD, zoom, giroscopio y pantalla completa.
   ========================================================================= */
(function () {
  'use strict';

  const VR = {
    index: 0,
    zoom: 1,
    pan: { x: 0, y: 0 },
    gyro: false,
    gyroBase: null,
    gyroHandler: null,
    dragging: false,
    drag: null,
    pointers: new Map(),
    pinch: null,
    immersive: false,
    rendered: false,
    entering: false,
    guideText: '',
    flow: { running: false, raf: 0, timer: 0, step: -1, path: null, total: 0, start: 0, duration: 4200, points: [] }
  };

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = value => (NQ.escapeHTML ? NQ.escapeHTML(value) : String(value == null ? '' : value));
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const scenes = () => NQ.MUSEUM_SCENES || [];
  const tour = () => scenes()[VR.index] || scenes()[0];
  const sceneIndex = id => scenes().findIndex(s => s.id === id);
  const guideImg = () => `${NQ.IMG}guia-mateo.svg`;

  /* ============================== ESCENAS ============================== */
  function renderSceneTabs() {
    const host = $('#vrScenes');
    if (!host) return;
    host.innerHTML = scenes().map((t, i) => `<button class="scene-btn ${i === VR.index ? 'active' : ''}" type="button" role="tab" aria-selected="${i === VR.index}" data-scene="${i}">${esc(t.tab || t.name)}</button>`).join('');
    host.querySelectorAll('[data-scene]').forEach(btn => {
      btn.onclick = () => goScene(Number(btn.dataset.scene));
    });
  }

  function photoSceneHTML(t) {
    const extras = t.id === 'fachada'
      ? `<span class="facade-entry-pin" aria-hidden="true"></span>
         <div class="guide-actor facade-guide" aria-hidden="true"><img src="${guideImg()}" alt=""></div>`
      : `<span class="gallery-vignette" aria-hidden="true"></span>`;
    return `<div class="museum-scene photo-scene scene-${t.id}">
      <img class="vr-photo" src="${NQ.IMG}${t.image}" alt="${esc(t.alt || t.name)}" draggable="false">
      ${extras}
    </div>`;
  }

  function lobbySceneHTML() {
    return `<div class="museum-scene lobby-scene">
      <div class="lobby-ceiling" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="lobby-wall" aria-hidden="true">
        <span class="wall-seam s1"></span><span class="wall-seam s2"></span><span class="wall-seam s3"></span>
        <div class="lobby-sign"><span>FIE</span><small>ESPOCH · MUSEO VIRTUAL DE REDES</small></div>
        <div class="lobby-mural">
          <svg viewBox="0 0 240 120" preserveAspectRatio="none">
            <path d="M22 88 L70 46 L118 74 L160 34 L216 62" fill="none" stroke="rgba(45,212,255,.8)" stroke-width="2" stroke-dasharray="5 4"/>
            <path d="M70 46 L118 22 L160 34" fill="none" stroke="rgba(167,139,250,.7)" stroke-width="1.6"/>
            <circle cx="22" cy="88" r="7" fill="#34d399"/>
            <circle cx="70" cy="46" r="8" fill="#2dd4ff"/>
            <circle cx="118" cy="74" r="7" fill="#fbbf24"/>
            <circle cx="118" cy="22" r="6" fill="#a78bfa"/>
            <circle cx="160" cy="34" r="8" fill="#f87171"/>
            <circle cx="216" cy="62" r="8" fill="#a78bfa"/>
          </svg>
          <b>REDES QUE CONECTAN</b><small>PC → SWITCH → ROUTER → FIREWALL → SERVIDOR</small>
        </div>
        <div class="lobby-awards"><i>🏆</i><span>CISCO<br>NETWORKING<br>ACADEMY</span></div>
        <div class="lobby-poster"><b>MODELO OSI</b><i>7</i><small>capas que ordenan la comunicación</small></div>
      </div>
      <div class="lobby-floor" aria-hidden="true"><i></i></div>
      <div class="lobby-plant" aria-hidden="true"><span></span><i></i><i></i><i></i><i></i></div>
      <div class="lobby-desk" aria-hidden="true">
        <span class="desk-monitor"></span>
        <span class="desk-top"></span>
        <span class="desk-front"><b>RECEPCIÓN</b><small>MUSEO VIRTUAL FIE</small></span>
      </div>
      <button class="lobby-door" type="button" data-scene-go="cisco" aria-label="Entrar al laboratorio Cisco">
        <span class="door-head"><b>LABORATORIO CISCO</b><small>ENTRAR →</small></span>
        <span class="door-glass g1"></span><span class="door-glass g2"></span>
        <span class="door-glow" aria-hidden="true"></span>
      </button>
      <div class="lobby-guide guide-actor" aria-hidden="true"><img src="${guideImg()}" alt=""></div>
    </div>`;
  }

  function ciscoSceneHTML() {
    return `<div class="museum-scene cisco-scene">
      <div class="lab-ceiling" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="lab-wall" aria-hidden="true">
        <div class="lab-board">
          <b>LABORATORIO CISCO · RED DE PRÁCTICA</b>
          <svg viewBox="0 0 260 104" preserveAspectRatio="none">
            <path d="M26 78 L74 48 L120 66 L166 40 L224 58" fill="none" stroke="#0ea5e9" stroke-width="2.4" stroke-dasharray="6 4"/>
            <rect x="8" y="64" width="36" height="22" rx="5" fill="#173f8f"/><text x="26" y="79" text-anchor="middle">PC</text>
            <rect x="57" y="34" width="36" height="22" rx="5" fill="#0f766e"/><text x="75" y="49" text-anchor="middle">SW</text>
            <rect x="102" y="54" width="36" height="22" rx="5" fill="#0369a1"/><text x="120" y="69" text-anchor="middle">RTR</text>
            <rect x="148" y="26" width="36" height="22" rx="5" fill="#b91c1c"/><text x="166" y="41" text-anchor="middle">FW</text>
            <rect x="205" y="44" width="42" height="22" rx="5" fill="#6d28d9"/><text x="226" y="59" text-anchor="middle">SRV</text>
          </svg>
        </div>
        <div class="lab-patchboard"><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <div class="lab-hooks"><i></i><i></i><i></i><i></i></div>
        <div class="lab-sign"><b>CISCO LAB</b><small>FIE · ESPOCH</small></div>
        <div class="lab-wifi"><i></i><i></i><i></i></div>
      </div>
      <div class="lab-floor" aria-hidden="true"><i></i></div>
      <div class="lab-rack" aria-hidden="true">
        <span class="rack-top"></span>
        <span class="rack-unit u1"></span><span class="rack-unit u2"></span><span class="rack-unit u3"></span>
        <span class="rack-unit u4"></span><span class="rack-unit u5"></span><span class="rack-unit u6"></span>
        <span class="rack-leds"><i></i><i></i><i></i><i></i><i></i><i></i></span>
        <span class="rack-label">RACK · SERVIDORES</span>
      </div>
      <div class="lab-bench" aria-hidden="true">
        <span class="bench-top"></span>
        <span class="bench-front"><i></i><i></i><i></i><i></i><span class="bench-stripe"></span></span>
      </div>
      <div class="lab-guide guide-actor" aria-hidden="true"><img src="${guideImg()}" alt=""></div>
    </div>`;
  }

  function renderSceneVisual(t) {
    const host = $('#vrScene');
    if (!host) return;
    host.className = `vr-scene scene-${t.id}`;
    if (t.type === 'photo') host.innerHTML = photoSceneHTML(t);
    else if (t.id === 'lobby') host.innerHTML = lobbySceneHTML();
    else if (t.id === 'cisco') host.innerHTML = ciscoSceneHTML();
    else host.innerHTML = '';
    host.querySelectorAll('[data-scene-go]').forEach(btn => {
      btn.addEventListener('click', event => {
        event.stopPropagation();
        enterScene(btn.dataset.sceneGo);
      });
    });
  }

  function markSceneVisited(id) {
    const s = NQ.state;
    if (!Array.isArray(s.museumScenes)) s.museumScenes = [];
    const isNew = !s.museumScenes.includes(id);
    if (isNew) s.museumScenes.push(id);
    if (!s.museumEntered && id !== 'fachada') {
      s.museumEntered = true;
      NQ.addXP(10, 'Entrada al Museo Virtual FIE');
      NQ.toast('¡Entraste al Museo Virtual FIE! +10 XP', { type: 'mission', icon: '🏛️' });
    } else if (isNew) {
      NQ.save({ rewards: false });
    }
  }

  function enterScene(targetId) {
    const index = sceneIndex(targetId);
    const t = scenes()[index];
    if (!t || VR.entering) return;
    VR.entering = true;
    const door = $('#vrDoor');
    const label = $('#vrDoorText');
    if (label) label.textContent = t.id === 'lobby' ? 'Entrando al museo…' : `Entrando a ${t.name}…`;
    if (door) door.classList.add('open');
    NQ.audio.play('whoosh');
    window.setTimeout(() => {
      VR.index = index;
      markSceneVisited(t.id);
      renderSceneTabs();
      renderScene();
      NQ.audio.play('scan');
    }, 920);
    window.setTimeout(() => {
      if (door) door.classList.remove('open');
      VR.entering = false;
    }, 1120);
  }

  function goScene(index) {
    if (VR.entering) return;
    const t = scenes()[index];
    if (!t) return;
    VR.index = index;
    markSceneVisited(t.id);
    renderSceneTabs();
    renderScene();
    NQ.audio.play('whoosh');
    NQ.toast(`Escena: ${t.name}`, { type: 'info', icon: t.icon || '◎' });
  }

  function renderScene() {
    const t = tour();
    if (!t) return;
    stopFlow(true);
    VR.zoom = 1;
    renderSceneVisual(t);
    VR.pan = homePan();
    const sceneName = $('#vrSceneName');
    if (sceneName) sceneName.textContent = t.name;
    const credit = $('#vrSceneCredit');
    if (credit) credit.innerHTML = t.type === 'photo' ? NQ.creditHTML(t.image) : esc('Escena ilustrada · Museo FIE');
    const zoomInput = $('#vrZoom');
    if (zoomInput) zoomInput.value = '100';
    setGuide(t.guide, t.title);
    renderHotspots();
    renderFlowPath();
    renderInspector(null);
    renderPoiList();
    renderMission();
    renderStats();
    syncPrimary();
    somethingChanged();
    requestAnimationFrame(applyPan);
    VR.rendered = true;
  }

  function renderHotspots() {
    const host = $('#vrHotspots');
    if (!host) return;
    const t = tour();
    if (!host) return;
    host.className = `vr-hotspots mode-${t.id}`;
    host.innerHTML = t.points.map((p, i) => {
      const seen = NQ.state.pois.includes(`${t.id}:${i}`);
      const d = p.device ? NQ.deviceById[p.device] : null;
      if (t.id === 'cisco' && d) {
        return `<button class="lab-station ${seen ? 'seen' : ''}" type="button" data-poi="${i}" data-num="${i + 1}" style="left:${p.x}%;top:${p.y}%" aria-label="Inspeccionar ${esc(p.title)}: ${esc(d.name)}. ${esc(d.fn)}">
          <span class="station-photo"><img src="${NQ.IMG}${d.photo}" alt="${esc(d.name)}" draggable="false"><i class="station-check">${seen ? '✓' : i + 1}</i></span>
          <span class="station-label"><b>${esc(p.station || d.name)}</b><small>${esc(p.tag || d.fn)}</small></span>
        </button>`;
      }
      return `<button class="vr-hotspot scene-${t.id} ${seen ? 'seen' : ''}" type="button" data-poi="${i}" data-num="${i + 1}" style="left:${p.x}%;top:${p.y}%" aria-label="Inspeccionar ${esc(p.title)}">
        <span class="hotspot-dot">${seen ? '✓' : (p.icon || 'ⓘ')}</span>
        <span>${esc(p.title)}</span>
      </button>`;
    }).join('');
    host.querySelectorAll('[data-poi]').forEach(btn => {
      btn.onclick = event => {
        event.stopPropagation();
        inspectPoi(Number(btn.dataset.poi));
      };
    });
  }

  function renderFlowPath() {
    const t = tour();
    const svg = $('#vrFlowSvg');
    const bar = $('#vrFlowBar');
    const packet = $('#vrPacket');
    const points = (t.flow || []).map(f => ({ x: f.x, y: f.y, label: f.label, device: f.device }));
    VR.flow.points = points;
    VR.flow.path = null;
    VR.flow.total = 0;
    VR.flow.step = -1;
    if (packet) {
      packet.classList.add('hidden');
      if (points.length) {
        packet.style.left = `${points[0].x}%`;
        packet.style.top = `${points[0].y}%`;
      }
    }
    if (!points.length) {
      if (svg) svg.innerHTML = '';
      if (bar) { bar.innerHTML = ''; bar.style.display = 'none'; }
      return;
    }
    const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    if (svg) {
      svg.innerHTML = `<path id="vrFlowPath" d="${d}"></path>
        ${points.map((p, i) => `<circle cx="${p.x}" cy="${p.y}" r="0.7" fill="rgba(45,212,255,.7)" data-flow-dot="${i}"><title>${esc(p.label)}</title></circle>`).join('')}`;
    }
    if (bar) {
      bar.style.display = '';
      bar.innerHTML = points.map((p, i) => `<span class="flow-step" data-flow-step="${i}"><b>${i + 1}</b>${esc(p.label)}</span>`).join('');
    }
    const path = $('#vrFlowPath');
    VR.flow.path = path;
    VR.flow.total = path ? path.getTotalLength() : 0;
  }

  function setGuide(text, topic) {
    VR.guideText = text || '';
    const el = $('#vrGuideText');
    if (el) el.textContent = VR.guideText;
    const guide = $('#vrGuide');
    if (guide) {
      guide.classList.remove('guide-pop');
      if (topic) guide.dataset.topic = topic;
      void guide.offsetWidth;
      guide.classList.add('guide-pop');
    }
  }

  function guideQuote(text) {
    return `<div class="guide-quote"><img src="${guideImg()}" alt=""><span><b>Mateo:</b> ${esc(text)}</span></div>`;
  }

  function renderInspector(pointIndex) {
    const host = $('#vrInspector');
    if (!host) return;
    const t = tour();
    if (pointIndex === null || pointIndex === undefined) {
      const seen = t.points.filter((p, i) => NQ.state.pois.includes(`${t.id}:${i}`)).length;
      host.innerHTML = `
        <div class="inspector-type">${t.type === 'photo' ? 'FOTOGRAFÍA REAL' : 'ESCENA ILUSTRADA'} · ${esc(t.kicker || 'MUSEO VIRTUAL FIE')}</div>
        <h3>${esc(t.title || t.name)}</h3>
        ${t.type === 'photo'
          ? `<img class="inspector-photo" src="${NQ.IMG}${t.image}" alt="${esc(t.alt || t.name)}" loading="lazy">`
          : `<div class="inspector-photo scene-thumb"><span>${t.thumbIcon || t.icon || '◎'}</span><small>${esc(t.title || t.name)}</small></div>`}
        <p>${esc(t.intro)}</p>
        ${guideQuote(VR.guideText || t.guide)}
        <div class="mini-progress"><div class="bar"><i style="width:${t.points.length ? Math.round((seen / t.points.length) * 100) : 0}%"></i></div><small>Puntos explorados en esta escena (${seen}/${t.points.length})</small></div>
        <div class="inspector-credit">${t.type === 'photo' ? NQ.creditHTML(t.image) : 'Escena ilustrada · Museo Virtual FIE'}</div>`;
      return;
    }
    const p = t.points[pointIndex];
    if (!p) return;
    const d = p.device ? NQ.deviceById[p.device] : null;
    if (!d) {
      host.innerHTML = `
        <div class="inspector-type">${t.type === 'photo' ? 'PUNTO DE INTERÉS' : 'MUSEO VIRTUAL FIE'} · ${esc(t.name)}</div>
        <h3>${esc(p.title)}</h3>
        <div class="inspector-photo inspector-placeholder"><span>${p.icon || '◎'}</span><small>${esc(t.title || t.name)}</small></div>
        <p>${esc(p.text)}</p>
        ${guideQuote(p.guide || t.guide)}
        <div class="control-row" style="padding-bottom:0">
          ${p.enter ? '<button class="btn primary small" type="button" data-vr-enter="1">Entrar al museo →</button>' : ''}
          ${p.go ? `<button class="btn primary small" type="button" data-vr-go="${p.go}">${esc(p.goLabel || 'Continuar')} →</button>` : ''}
          <button class="mini-btn" type="button" data-vr-speak="${pointIndex}">🔈 Escuchar</button>
          <button class="mini-btn" type="button" data-vr-back="1">← Volver</button>
        </div>
        <div class="inspector-credit">${t.type === 'photo' ? NQ.creditHTML(t.image) : 'Escena ilustrada · Museo Virtual FIE'}</div>`;
    } else {
      host.innerHTML = `
        <div class="inspector-type">${esc(d.type)} · ${esc(t.name)}</div>
        <h3>${esc(p.title)}</h3>
        <img class="inspector-photo" src="${NQ.IMG}${d.photo}" alt="Fotografía real de ${esc(d.name)}" loading="lazy">
        <div class="fn-callout">
          <small>EQUIPO</small><b>${esc(d.name)}</b>
          <small>FUNCIÓN</small><span>${esc(d.fn)}</span>
        </div>
        <p>${esc(p.text)}</p>
        <p style="color:var(--text-soft)">${esc(d.desc)}</p>
        <div class="inspector-facts">
          <div><small>Uso típico</small><b>${esc(d.use)}</b></div>
          <div><small>Capa / tipo</small><b>${esc(d.type)}</b></div>
          <div><small>IP de ejemplo</small><b>${esc(d.ip)}</b></div>
          <div><small>MAC de ejemplo</small><b>${esc(d.mac)}</b></div>
        </div>
        ${guideQuote(p.guide || t.guide)}
        <div class="control-row" style="padding-bottom:0">
          <button class="mini-btn" type="button" data-vr-open-ar="${d.id}">◈ Ver ficha en RA</button>
          <button class="mini-btn" type="button" data-vr-speak="${pointIndex}">🔈 Escuchar</button>
          <button class="mini-btn" type="button" data-vr-back="1">← Volver</button>
        </div>
        <div class="inspector-credit">${NQ.creditHTML(d.photo)}</div>`;
    }
    const openAr = host.querySelector('[data-vr-open-ar]');
    if (openAr) openAr.onclick = () => {
      if (NQ.ar && NQ.ar.select) NQ.ar.select(d.id, true);
      NQ.go('ar');
      NQ.toast(`${d.name} cargado en el laboratorio AR.`, { type: 'info', icon: '◈' });
    };
    const go = host.querySelector('[data-vr-go]');
    if (go) go.onclick = () => enterScene(go.dataset.vrGo);
    const enter = host.querySelector('[data-vr-enter]');
    if (enter) enter.onclick = () => enterScene('lobby');
    const speak = host.querySelector('[data-vr-speak]');
    if (speak) speak.onclick = () => NQ.audio.speak(`${p.title}. ${p.guide || p.text}`, { rate: 1.02 });
    const back = host.querySelector('[data-vr-back]');
    if (back) back.onclick = () => {
      setGuide(t.guide, t.title);
      renderInspector(null);
      NQ.audio.play('click');
    };
  }

  function inspectPoi(index) {
    const t = tour();
    const p = t.points[index];
    if (!p) return;
    const key = `${t.id}:${index}`;
    const d = p.device ? NQ.deviceById[p.device] : null;
    renderInspector(index);
    setGuide(p.guide || p.text, p.title);
    NQ.audio.play('scan');
    NQ.audio.speak(`${p.title}. ${p.guide || p.text}`, { rate: 1.02 });
    let changed = false;
    if (d && !NQ.state.seenDevices.includes(d.id)) {
      NQ.state.seenDevices.push(d.id);
      changed = true;
    }
    if (!NQ.state.pois.includes(key)) {
      NQ.state.pois.push(key);
      NQ.addXP(5, `Punto explorado: ${p.title}`);
      NQ.toast(`Punto explorado: ${p.title} · +5 XP`, { type: 'mission', icon: '◎' });
    } else if (changed) {
      NQ.save({ rewards: false });
    }
    renderHotspots();
    renderPoiList();
    renderMission();
    if (d) NQ.emit('vr:inspect', { device: d.id });
  }

  /* ============================== CTA PRINCIPAL ============================== */
  function syncPrimary() {
    const t = tour();
    if (!t) return;
    const btn = $('#vrPrimary');
    const cta = t.cta || {};
    const hasFlow = (t.flow || []).length > 1;
    const done = (NQ.state.vrFlowScenes || []).includes(t.id);
    if (btn) {
      if (cta.action === 'flow') {
        btn.textContent = VR.flow.running ? '■ Detener paquete' : (done ? '↻ Repetir paquete' : `${cta.label || 'Seguir el paquete'} →`);
        btn.classList.toggle('running', VR.flow.running);
      } else {
        btn.textContent = `${cta.label || 'Continuar'} →`;
        btn.classList.remove('running');
      }
    }
    const flowGo = $('#vrFlowGo');
    if (flowGo) {
      flowGo.style.display = hasFlow ? '' : 'none';
      flowGo.textContent = VR.flow.running ? '■ Detener paquete' : (done ? '↻ Repetir paquete' : '⚡ Seguir paquete');
    }
    const bar = $('#vrFlowBar');
    if (bar) bar.style.display = hasFlow ? '' : 'none';
  }

  function onPrimary() {
    const t = tour();
    if (!t || VR.entering) return;
    const cta = t.cta || {};
    if (cta.action === 'flow') {
      startFlow();
      return;
    }
    if (cta.go) {
      enterScene(cta.go);
      return;
    }
    const next = scenes()[(VR.index + 1) % scenes().length];
    if (next) enterScene(next.id);
  }

  /* ============================== PAN / ZOOM ============================== */
  function viewport() { return $('#vrViewport'); }
  function world() { return $('#vrWorld'); }

  /* En pantallas pequeñas el mundo mide más que el visor: se centra al entrar
     (o se enfoca el punto homeFocus de la escena, p. ej. la puerta del vestíbulo). */
  function homePan() {
    const vp = viewport();
    const w = world();
    if (!vp || !w) return { x: 0, y: 0 };
    const t = tour();
    const focus = t && typeof t.homeFocus === 'number' ? t.homeFocus : 0.5;
    const minX = Math.min(0, vp.clientWidth - w.offsetWidth);
    const x = vp.clientWidth / 2 - w.offsetWidth * focus;
    return {
      x: Math.min(0, Math.max(minX, x)),
      y: Math.min(0, (vp.clientHeight - w.offsetHeight) / 2)
    };
  }

  function maxPan() {
    const vp = viewport();
    const w = world();
    if (!vp || !w) return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
    const vw = vp.clientWidth;
    const vh = vp.clientHeight;
    const ww = w.offsetWidth * VR.zoom;
    const wh = w.offsetHeight * VR.zoom;
    return {
      minX: Math.min(0, vw - ww),
      maxX: 0,
      minY: Math.min(0, vh - wh),
      maxY: 0
    };
  }

  function clampPan() {
    const limits = maxPan();
    VR.pan.x = clamp(VR.pan.x, limits.minX, limits.maxX);
    VR.pan.y = clamp(VR.pan.y, limits.minY, limits.maxY);
  }

  function applyPan() {
    const w = world();
    if (!w) return;
    clampPan();
    w.style.transform = `translate3d(${VR.pan.x.toFixed(1)}px, ${VR.pan.y.toFixed(1)}px, 0) scale(${VR.zoom.toFixed(3)})`;
    w.style.setProperty('--vr-zoom', VR.zoom.toFixed(3));
    const coords = $('#vrCoords');
    if (coords) {
      const vp = viewport();
      const span = vp ? Math.max(1, vp.clientWidth) : 1;
      const angle = Math.round((VR.pan.x / span) * 80);
      coords.textContent = `${angle}° · ${Math.round(VR.zoom * 100)}%`;
    }
    const zoomInput = $('#vrZoom');
    if (zoomInput && document.activeElement !== zoomInput) zoomInput.value = String(Math.round(VR.zoom * 100));
  }

  function setZoom(value, focal) {
    const vp = viewport();
    if (!vp) return;
    const old = VR.zoom;
    const next = clamp(value, 1, 2.2);
    if (Math.abs(next - old) < 0.001) return;
    const rect = vp.getBoundingClientRect();
    const fx = focal ? focal.x : rect.width / 2;
    const fy = focal ? focal.y : rect.height / 2;
    const wx = (fx - VR.pan.x) / old;
    const wy = (fy - VR.pan.y) / old;
    VR.zoom = next;
    VR.pan.x = fx - wx * next;
    VR.pan.y = fy - wy * next;
    applyPan();
  }

  function panBy(dx, dy) {
    VR.pan.x += dx;
    VR.pan.y += dy;
    applyPan();
  }

  function bindNavigation() {
    const vp = viewport();
    if (!vp) return;

    vp.addEventListener('pointerdown', event => {
      if (event.target.closest('.vr-hotspot') || event.target.closest('button')) return;
      event.preventDefault();
      vp.focus({ preventScroll: true });
      vp.setPointerCapture(event.pointerId);
      VR.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (VR.pointers.size === 1) {
        VR.dragging = true;
        VR.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, px: VR.pan.x, py: VR.pan.y };
        vp.style.cursor = 'grabbing';
      } else if (VR.pointers.size === 2) {
        const pts = [...VR.pointers.values()];
        VR.pinch = { distance: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), zoom: VR.zoom };
        VR.drag = null;
      }
    });

    vp.addEventListener('pointermove', event => {
      if (!VR.pointers.has(event.pointerId)) return;
      VR.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (VR.pointers.size >= 2 && VR.pinch) {
        const pts = [...VR.pointers.values()];
        const distance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const factor = distance / Math.max(1, VR.pinch.distance);
        setZoom(VR.pinch.zoom * factor);
        return;
      }
      if (!VR.drag || VR.drag.id !== event.pointerId || VR.gyro) return;
      VR.pan.x = VR.drag.px + (event.clientX - VR.drag.x);
      VR.pan.y = VR.drag.py + (event.clientY - VR.drag.y);
      applyPan();
    });

    const end = event => {
      VR.pointers.delete(event.pointerId);
      if (VR.pointers.size < 2) VR.pinch = null;
      if (VR.pointers.size === 0) {
        VR.dragging = false;
        VR.drag = null;
        vp.style.cursor = '';
      }
    };
    vp.addEventListener('pointerup', end);
    vp.addEventListener('pointercancel', end);

    vp.addEventListener('wheel', event => {
      event.preventDefault();
      const rect = vp.getBoundingClientRect();
      setZoom(VR.zoom + (event.deltaY > 0 ? -0.1 : 0.1), { x: event.clientX - rect.left, y: event.clientY - rect.top });
    }, { passive: false });

    document.addEventListener('keydown', event => {
      if (document.body.dataset.page !== 'vr') return;
      const tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
      if (['input', 'select', 'textarea', 'button', 'a'].includes(tag)) return;
      if (event.target && typeof event.target.closest === 'function' && event.target.closest('button, a, input, select, textarea, [contenteditable="true"]')) return;
      const key = event.key.toLowerCase();
      if (key === 'arrowleft' || key === 'a') { event.preventDefault(); panBy(95, 0); }
      else if (key === 'arrowright' || key === 'd') { event.preventDefault(); panBy(-95, 0); }
      else if (key === 'arrowup' || key === 'w') { event.preventDefault(); panBy(0, 75); }
      else if (key === 'arrowdown' || key === 's') { event.preventDefault(); panBy(0, -75); }
      else if (key === ' ' || key === 'enter') { event.preventDefault(); startFlow(); }
      else if (key === 'escape' && VR.immersive) { exitImmersive(); }
    });
  }

  /* ============================== GIROSCOPIO ============================== */
  function handleOrientation(event) {
    if (!VR.gyro || event.gamma == null) return;
    if (!VR.gyroBase) {
      VR.gyroBase = { gamma: event.gamma, beta: event.beta || 0, panX: VR.pan.x, panY: VR.pan.y };
      return;
    }
    const dGamma = clamp(event.gamma - VR.gyroBase.gamma, -45, 45);
    const dBeta = clamp((event.beta || 0) - VR.gyroBase.beta, -35, 35);
    VR.pan.x = VR.gyroBase.panX - dGamma * 9;
    VR.pan.y = VR.gyroBase.panY + dBeta * 5;
    applyPan();
  }

  async function toggleGyro() {
    const btn = $('#vrGyro');
    if (VR.gyro) {
      VR.gyro = false;
      VR.gyroBase = null;
      window.removeEventListener('deviceorientation', handleOrientation, true);
      const vp = viewport();
      if (vp) vp.classList.remove('gyro-on');
      if (btn) { btn.classList.remove('active'); btn.textContent = '🧭 Giroscopio'; }
      somethingChanged();
      NQ.toast('Giroscopio desactivado. Usa el arrastre o WASD.', { type: 'info', icon: '🧭' });
      return;
    }
    if (!window.DeviceOrientationEvent) {
      NQ.toast('Este dispositivo no expone el giroscopio. Usa arrastre o teclas.', { type: 'error', icon: '🧭' });
      return;
    }
    try {
      if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
        const permission = await window.DeviceOrientationEvent.requestPermission();
        if (permission !== 'granted') {
          NQ.toast('Permiso de orientación denegado. Puedes usar arrastre o WASD.', { type: 'error', icon: '🧭' });
          return;
        }
      }
      VR.gyro = true;
      VR.gyroBase = null;
      window.addEventListener('deviceorientation', handleOrientation, true);
      const vp = viewport();
      if (vp) vp.classList.add('gyro-on');
      if (btn) { btn.classList.add('active'); btn.textContent = '🧭 Giroscopio ON'; }
      somethingChanged();
      NQ.audio.play('scan');
      NQ.toast('Giroscopio activo: mueve el teléfono para mirar alrededor.', { type: 'mission', icon: '🧭' });
    } catch (error) {
      NQ.toast('No se pudo activar el giroscopio. Se mantiene el control táctil.', { type: 'error', icon: '🧭' });
    }
  }

  /* ============================== PANTALLA COMPLETA ============================== */
  function ensureImmersiveExit() {
    const vp = viewport();
    if (!vp || document.getElementById('vrExitImmersive')) return;
    const btn = document.createElement('button');
    btn.id = 'vrExitImmersive';
    btn.className = 'vr-exit-immersive';
    btn.type = 'button';
    btn.textContent = '× Salir del modo inmersivo';
    btn.onclick = exitImmersive;
    vp.appendChild(btn);
  }

  function enterImmersive() {
    VR.immersive = true;
    const vp = viewport();
    if (vp) vp.classList.add('immersive');
    ensureImmersiveExit();
    if (VR.zoom === 1) VR.pan = homePan();
    requestAnimationFrame(applyPan);
    NQ.toast('Modo inmersivo. Pulsa el botón Salir o Esc.', { type: 'info', icon: '⛶' });
  }

  function exitImmersive() {
    VR.immersive = false;
    const vp = viewport();
    if (vp) vp.classList.remove('immersive');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (VR.zoom === 1) VR.pan = homePan();
    requestAnimationFrame(applyPan);
  }

  async function toggleFullscreen() {
    const vp = viewport();
    if (!vp) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      NQ.audio.play('click');
      return;
    }
    if (VR.immersive) {
      exitImmersive();
      return;
    }
    try {
      if (vp.requestFullscreen) {
        await vp.requestFullscreen();
        requestAnimationFrame(applyPan);
      } else {
        enterImmersive();
      }
    } catch (_) {
      enterImmersive();
    }
    NQ.audio.play('click');
  }

  document.addEventListener('fullscreenchange', () => {
    const btn = $('#vrFullscreen');
    if (btn) btn.textContent = document.fullscreenElement ? '⛶ Salir de pantalla completa' : '⛶ Pantalla completa';
    requestAnimationFrame(() => {
      if (VR.zoom === 1 && !VR.immersive) VR.pan = homePan();
      applyPan();
    });
  });

  /* ============================== FLUJO DE PAQUETES ============================== */
  function setFlowStep(index) {
    if (index === VR.flow.step) return;
    VR.flow.step = index;
    $$('[data-flow-step]').forEach((step, i) => {
      step.classList.toggle('active', i === index);
      step.classList.toggle('done', i < index);
      if (i === index) step.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }

  function startFlow() {
    const t = tour();
    const flow = t.flow || [];
    if (flow.length < 2) {
      NQ.audio.play('click');
      NQ.toast('Esta escena no tiene recorrido de paquete. Entra al laboratorio Cisco o abre la galería.', { type: 'info', icon: '⚡' });
      return;
    }
    if (VR.flow.running) {
      stopFlow(false);
      return;
    }
    const path = VR.flow.path || $('#vrFlowPath');
    const packet = $('#vrPacket');
    if (!path || !packet) {
      NQ.toast('La ruta del paquete no está disponible en esta escena.', { type: 'error', icon: '⚡' });
      return;
    }
    VR.flow.running = true;
    VR.flow.start = 0;
    VR.flow.duration = 3800 + flow.length * 450;
    VR.flow.total = path.getTotalLength();
    packet.classList.remove('hidden');
    syncPrimary();
    NQ.audio.play('whoosh');
    setFlowStep(0);
    NQ.toast(`Paquete en camino por ${t.name}: observa cada salto de la red.`, { type: 'info', icon: '⚡' });

    const frame = ts => {
      if (!VR.flow.running) return;
      if (!VR.flow.start) VR.flow.start = ts;
      const progress = clamp((ts - VR.flow.start) / VR.flow.duration, 0, 1);
      const point = path.getPointAtLength(VR.flow.total * progress);
      packet.style.left = `${point.x}%`;
      packet.style.top = `${point.y}%`;
      const segment = Math.min(flow.length - 1, Math.floor(progress * flow.length));
      if (segment !== VR.flow.step) {
        setFlowStep(segment);
        NQ.audio.play('scan');
      }
      if (progress < 1) {
        VR.flow.raf = requestAnimationFrame(frame);
      } else {
        window.clearInterval(VR.flow.timer);
        VR.flow.timer = 0;
        finishFlow(t);
      }
    };
    VR.flow.raf = requestAnimationFrame(frame);
    /* Respaldo por si el navegador suspende requestAnimationFrame (pestaña oculta). */
    window.clearInterval(VR.flow.timer);
    VR.flow.timer = window.setInterval(() => frame(performance.now()), 120);
  }

  function finishFlow(t) {
    VR.flow.running = false;
    cancelAnimationFrame(VR.flow.raf);
    window.clearInterval(VR.flow.timer);
    VR.flow.timer = 0;
    setFlowStep(t.flow.length - 1);
    const packet = $('#vrPacket');
    if (packet) {
      const last = t.flow[t.flow.length - 1];
      packet.style.left = `${last.x}%`;
      packet.style.top = `${last.y}%`;
    }
    const firstTime = !NQ.state.vrFlowScenes.includes(t.id);
    NQ.state.vrFlows += 1;
    if (firstTime) {
      NQ.state.vrFlowScenes.push(t.id);
      NQ.addXP(25, `Flujo completado: ${t.name}`);
    } else {
      NQ.save({ rewards: false });
    }
    syncPrimary();
    NQ.audio.play('correct');
    NQ.toast(firstTime ? `Paquete entregado en ${t.name}. +25 XP por completar el flujo.` : 'Paquete entregado. La ruta ya estaba dominada.', { type: 'mission', icon: '⚡' });
    renderStats();
    renderMission();
    NQ.emit('vr:flow', { scene: t.id });
  }

  function stopFlow(silent) {
    VR.flow.running = false;
    cancelAnimationFrame(VR.flow.raf);
    window.clearInterval(VR.flow.timer);
    VR.flow.timer = 0;
    VR.flow.step = -1;
    const packet = $('#vrPacket');
    if (packet) packet.classList.add('hidden');
    $$('[data-flow-step]').forEach(step => step.classList.remove('active'));
    syncPrimary();
    if (!silent) NQ.audio.play('click');
  }

  /* ============================== LISTAS / MISIONES ============================== */
  function countMuseumPois() {
    return scenes().reduce((total, sc) => total + sc.points.filter((_, i) => NQ.state.pois.includes(`${sc.id}:${i}`)).length, 0);
  }

  function renderPoiList() {
    const host = $('#vrPoiList');
    if (!host) return;
    const t = tour();
    const count = t.points.filter((p, i) => NQ.state.pois.includes(`${t.id}:${i}`)).length;
    const countEl = $('#vrPoiCount');
    if (countEl) countEl.textContent = `${count}/${t.points.length}`;
    const hud = $('#vrPoiHud');
    if (hud) hud.textContent = `${count}/${t.points.length} puntos`;
    host.innerHTML = t.points.map((p, i) => {
      const seen = NQ.state.pois.includes(`${t.id}:${i}`);
      return `<button class="poi-row ${seen ? 'seen' : ''}" type="button" data-poi-row="${i}">
        <i>${seen ? '✓' : i + 1}</i><span>${esc(p.title)}</span>
      </button>`;
    }).join('');
    host.querySelectorAll('[data-poi-row]').forEach(btn => {
      btn.onclick = () => inspectPoi(Number(btn.dataset.poiRow));
    });
  }

  function renderMission() {
    const host = $('#vrMission');
    if (!host) return;
    const s = NQ.state;
    const visited = s.museumScenes || [];
    const poisCount = countMuseumPois();
    const items = [
      { done: !!s.museumEntered, text: 'Entra al museo con Mateo' },
      { done: visited.includes('cisco'), text: 'Visita el laboratorio Cisco' },
      { done: poisCount >= 5, text: `Explora 5 puntos del museo (${Math.min(poisCount, 5)}/5)` },
      { done: s.vrFlows >= 1, text: `Sigue un paquete por la red (${s.vrFlows || 0})` },
      { done: s.seenDevices.length >= 3, text: `Identifica 3 equipos reales (${Math.min(s.seenDevices.length, 3)}/3)` }
    ];
    const done = items.filter(i => i.done).length;
    host.innerHTML = `
      <div class="panel-title"><span>Misión del Museo Virtual FIE</span><small>${done}/${items.length}</small></div>
      <div class="mission-list">
        ${items.map(i => `<div class="mission-row ${i.done ? 'done' : ''}"><i>${i.done ? '✓' : ''}</i>${i.text}</div>`).join('')}
      </div>
      <div class="mini-progress"><div class="bar"><i style="width:${(done / items.length) * 100}%"></i></div><small>${done === items.length ? '¡Misión completada! Sigue explorando el laboratorio.' : 'Los puntos, equipos y flujos otorgan XP automáticamente.'}</small></div>
      <div class="game-actions"><button class="mini-btn" type="button" data-page="game">Ver gamificación →</button></div>`;
  }

  function renderStats() {
    const stat = $('#vrFlowStat');
    if (stat) stat.textContent = NQ.state.vrFlows || 0;
  }

  function somethingChanged() {
    const t = tour();
    const seen = t.points.filter((p, i) => NQ.state.pois.includes(`${t.id}:${i}`)).length;
    const hint = $('#vrHint');
    if (hint) {
      const hasFlow = (t.flow || []).length > 1;
      hint.textContent = VR.gyro
        ? 'Giroscopio activo · mueve el dispositivo · toca los puntos'
        : `Arrastra para mirar · WASD / flechas · rueda o pinza para zoom${hasFlow ? ' · Espacio para el paquete' : ''}`;
    }
    NQ.emit('vr:render', { scene: t.id, seen });
  }

  /* ============================== NARRACIÓN ============================== */
  function narrate() {
    const t = tour();
    if (!NQ.state.audio) {
      NQ.toast('El audio está silenciado. Actívalo en la barra superior.', { type: 'error', icon: '🔇' });
      return;
    }
    if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
      NQ.audio.stop();
      NQ.toast('Narración detenida.', { type: 'info', icon: '🔈' });
      return;
    }
    const flowText = (t.flow || []).length ? ` La ruta del paquete pasa por ${t.flow.map(f => f.label).join(', ')}.` : '';
    const text = `${t.guide} Puntos de interés: ${t.points.map(p => p.title).join(', ')}.${flowText}`;
    NQ.audio.speak(text, { rate: 1.02 });
    NQ.toast('Guía de voz de Mateo iniciada.', { type: 'info', icon: '🔈' });
  }

  /* ============================== INIT ============================== */
  function init() {
    if (!$('#vrViewport')) return;
    renderSceneTabs();
    renderScene();
    bindNavigation();

    const left = $('#vrLeft');
    if (left) left.onclick = () => panBy(110, 0);
    const right = $('#vrRight');
    if (right) right.onclick = () => panBy(-110, 0);
    const zoomInput = $('#vrZoom');
    if (zoomInput) zoomInput.oninput = () => setZoom(Number(zoomInput.value) / 100);
    const flowGo = $('#vrFlowGo');
    if (flowGo) flowGo.onclick = startFlow;
    const primary = $('#vrPrimary');
    if (primary) primary.onclick = onPrimary;
    const reset = $('#vrReset');
    if (reset) reset.onclick = () => {
      VR.zoom = 1;
      VR.pan = homePan();
      applyPan();
      stopFlow(true);
      NQ.audio.play('whoosh');
      NQ.toast('Vista y recorrido restablecidos.', { type: 'info', icon: '↺' });
    };
    const gyro = $('#vrGyro');
    if (gyro) gyro.onclick = toggleGyro;
    const fullscreen = $('#vrFullscreen');
    if (fullscreen) fullscreen.onclick = toggleFullscreen;
    const narrateBtn = $('#vrNarrate');
    if (narrateBtn) narrateBtn.onclick = narrate;

    NQ.onPage('vr', () => {
      renderSceneTabs();
      renderMission();
      renderPoiList();
      renderStats();
      syncPrimary();
      if (VR.zoom === 1) VR.pan = homePan();
      requestAnimationFrame(() => {
        applyPan();
        somethingChanged();
      });
    });

    NQ.on('state', () => {
      if (document.body.dataset.page !== 'vr' || VR.entering) return;
      renderMission();
      renderPoiList();
      renderStats();
      renderHotspots();
      syncPrimary();
    });

    NQ.on('route', event => {
      if (event.detail.page !== 'vr') {
        stopFlow(true);
        NQ.audio.stop();
      } else {
        requestAnimationFrame(applyPan);
      }
    });

    window.addEventListener('resize', () => requestAnimationFrame(applyPan));
    window.addEventListener('beforeunload', () => {
      if (VR.gyro) window.removeEventListener('deviceorientation', handleOrientation, true);
    });
  }

  NQ.vr = { init, VR, renderScene, startFlow, toggleGyro, narrate, applyPan, enterScene, goScene };
  NQ.initVR = init;
})();
