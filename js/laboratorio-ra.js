/* =========================================================================
   NetQuest V2 · laboratorio-ra.js
   RA real con cámara (móvil/PC) + simulador isométrico 3D en canvas/SVG/DOM.
   Cámara: getUserMedia con permisos, errores claros y captura PNG.
   Simulador: rotar, zoom, colocar equipos, anclar marcador y enlazar topología.
   ========================================================================= */
(function () {
  'use strict';

  const AR = {
    selected: 'switch',
    mode: 'sim',
    stream: null,
    facing: 'environment',
    cameraLive: false,
    holo: { x: 50, y: 47, scale: 1, rotate: 0, opacity: 0.92, locked: false },
    partsVisible: true,
    part: null,
    partsSeen: new Set(),
    sim: {
      angle: -35, zoom: 1, placed: [], links: [], marker: null, selected: null,
      palette: 'router', connectMode: false, connectFrom: null, pinging: false, popPart: null
    },
    diagCase: 0,
    localUrl: null
  };

  let uidCounter = 0;
  let holoDrag = null;
  let holoPinch = null;
  const holoPointers = new Map();
  let simDrag = null;
  let simPinch = null;
  const simPointers = new Map();

  const CASES = [
    {
      id: 'cable', title: 'Caso 01 · El equipo no tiene enlace',
      scenario: 'Un PC del aula muestra “cable de red desconectado”. La luz del puerto del switch está apagada y la tarjeta de red del PC tampoco enciende.',
      options: ['Cambiar el DNS del router', 'Revisar cable, puerto y alimentación del switch', 'Reiniciar el servidor web', 'Cambiar la dirección MAC del PC'],
      answer: 1,
      explain: 'Sin luz de enlace el problema está en la capa física: cable, puerto o alimentación. Primero se comprueba lo físico.'
    },
    {
      id: 'ip', title: 'Caso 02 · Hay enlace, pero no hay respuesta',
      scenario: 'El servidor tiene IP 10.0.5.20/24 y puerta de enlace 192.168.1.1. El switch enciende, pero el servidor no responde al ping desde la LAN 192.168.1.0/24.',
      options: ['La IP del servidor está fuera de la subred', 'El monitor está apagado', 'El cable es demasiado corto', 'Falta activar el Wi-Fi'],
      answer: 0,
      explain: 'La IP 10.0.5.20/24 no pertenece a 192.168.1.0/24 y la puerta de enlace tampoco es alcanzable. Hay que corregir IP, máscara y gateway.'
    },
    {
      id: 'firewall', title: 'Caso 03 · Servicio bloqueado en el borde',
      scenario: 'La web interna responde desde la LAN, pero desde Internet no carga. El router tiene ruta y el servidor está encendido. El firewall muestra una regla de denegación para el puerto 443.',
      options: ['Cambiar el cable RJ-45', 'Revisar y permitir el puerto 443 en el firewall', 'Instalar otro sistema operativo', 'Apagar el switch de acceso'],
      answer: 1,
      explain: 'El tráfico llega al borde, pero una regla del firewall deniega HTTPS. Se revisa la política y se permite solo el servicio necesario.'
    }
  ];

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const dev = id => NQ.deviceById[id] || NQ.DEVICES[0];
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const vibrate = pattern => {
    if (!navigator.vibrate) return;
    try { navigator.vibrate(pattern); } catch (_) { /* sin vibración */ }
  };

  /* ============================== LISTA / INSPECTOR ============================== */
  function renderDeviceList() {
    const list = $('#arDeviceList');
    if (!list) return;
    const count = NQ.state.seenDevices.length;
    const countEl = $('#arDeviceCount');
    if (countEl) countEl.textContent = `${count}/${NQ.DEVICES.length} inspeccionados`;
    list.innerHTML = NQ.DEVICES.map(d => {
      const seen = NQ.state.seenDevices.includes(d.id);
      return `<button class="device-chip ${AR.selected === d.id ? 'active' : ''} ${seen ? 'seen' : ''}" type="button" data-device="${d.id}">
        <img src="${NQ.IMG}${d.photo}" alt="${NQ.escapeHTML(d.name)}" loading="lazy">
        <span><b>${NQ.escapeHTML(d.name)}</b><small>${NQ.escapeHTML(d.type)}</small></span>
        <i class="seen-dot" title="${seen ? 'Inspeccionado' : 'Pendiente'}"></i>
      </button>`;
    }).join('');
    list.querySelectorAll('[data-device]').forEach(btn => {
      btn.onclick = () => {
        setSelected(btn.dataset.device, true);
        NQ.audio.play('click');
      };
    });
  }

  function renderInspector() {
    const host = $('#arInspector');
    if (!host) return;
    const d = dev(AR.selected);
    host.innerHTML = `
      <span class="inspector-type">${NQ.escapeHTML(d.type)}</span>
      <h3>${NQ.escapeHTML(d.name)}</h3>
      <img class="inspector-photo" src="${NQ.IMG}${d.photo}" alt="Fotografía real de ${NQ.escapeHTML(d.name)}" loading="lazy">
      <div class="fn-callout">
        <small>EQUIPO</small><b>${NQ.escapeHTML(d.name)}</b>
        <small>FUNCIÓN</small><span>${NQ.escapeHTML(d.fn)}</span>
      </div>
      <p>${NQ.escapeHTML(d.desc)}</p>
      <div class="inspector-facts">
        ${d.facts.map(f => `<div><small>${NQ.escapeHTML(f[0])}</small><b>${NQ.escapeHTML(f[1])}</b></div>`).join('')}
      </div>
      <p style="margin-top:7px"><b>IP:</b> ${NQ.escapeHTML(d.ip)} &nbsp;·&nbsp; <b>MAC:</b> ${NQ.escapeHTML(d.mac)} &nbsp;·&nbsp; <b>Puertos:</b> ${d.ports || '—'}</p>
      <div class="control-row" style="padding-bottom:0">
        <button class="mini-btn" type="button" data-ar-place="${d.id}">🧊 Colocar en simulador</button>
        <button class="mini-btn" type="button" data-ar-cam="${d.id}">📷 Ver en cámara</button>
      </div>
      <div class="inspector-credit">${NQ.creditHTML(d.photo)}</div>`;
    const place = host.querySelector('[data-ar-place]');
    const cam = host.querySelector('[data-ar-cam]');
    if (place) place.onclick = () => {
      AR.sim.palette = d.id;
      setMode('sim');
      renderPalette();
      NQ.toast(`${d.name} seleccionado. Toca la superficie para colocarlo.`, { type: 'info', icon: '🧊' });
    };
    if (cam) cam.onclick = () => {
      setMode('camera');
      applyHologram();
      NQ.toast(`${d.name} listo en el holograma de cámara.`, { type: 'info', icon: '📷' });
    };
  }

  /* ============================== COMPONENTES ============================== */
  function partsOf(id) {
    return dev(id).parts || [];
  }

  function partKey(deviceId, index) {
    return `${deviceId}:${index}`;
  }

  /* Ajusta la capa de puntos al área real que ocupa la foto dentro del holograma. */
  function layoutHoloParts() {
    const img = $('#arHolImg');
    const host = $('#arHoloParts');
    if (!img || !host) return;
    const naturalW = img.naturalWidth || 4;
    const naturalH = img.naturalHeight || 3;
    const pad = 4;
    const contentW = Math.max(1, img.clientWidth - pad * 2);
    const contentH = Math.max(1, img.clientHeight - pad * 2);
    const scale = Math.min(contentW / naturalW, contentH / naturalH);
    const renderW = naturalW * scale;
    const renderH = naturalH * scale;
    host.style.left = `${pad + (contentW - renderW) / 2}px`;
    host.style.top = `${pad + (contentH - renderH) / 2}px`;
    host.style.width = `${renderW}px`;
    host.style.height = `${renderH}px`;
  }

  function renderHoloParts() {
    const host = $('#arHoloParts');
    if (!host) return;
    const d = dev(AR.selected);
    const parts = partsOf(d.id);
    host.classList.toggle('hidden', !AR.partsVisible || parts.length === 0);
    host.innerHTML = parts.map((p, i) => {
      const seen = AR.partsSeen.has(partKey(d.id, i));
      return `<button class="holo-part ${AR.part === i ? 'active' : ''} ${seen ? 'seen' : ''}" type="button" data-part="${i}" style="left:${p.x}%;top:${p.y}%" aria-label="Componente ${i + 1}: ${NQ.escapeHTML(p.label)}" title="${NQ.escapeHTML(p.label)}">${i + 1}</button>`;
    }).join('');
    host.querySelectorAll('[data-part]').forEach(btn => {
      btn.addEventListener('pointerdown', event => event.stopPropagation());
      btn.addEventListener('click', event => {
        event.stopPropagation();
        selectPart(Number(btn.dataset.part));
      });
    });
    layoutHoloParts();
  }

  function renderPartsPanel() {
    const host = $('#arPartsPanel');
    if (!host) return;
    const d = dev(AR.selected);
    const parts = partsOf(d.id);
    const seen = parts.filter((_, i) => AR.partsSeen.has(partKey(d.id, i))).length;
    const current = AR.part !== null ? parts[AR.part] : null;
    host.innerHTML = `
      <div class="panel-title"><span>Componentes del equipo</span><small>${seen}/${parts.length} explorados</small></div>
      <div class="ar-part-chips">
        ${parts.map((p, i) => {
          const isSeen = AR.partsSeen.has(partKey(d.id, i));
          return `<button class="ar-part-chip ${AR.part === i ? 'active' : ''} ${isSeen ? 'seen' : ''}" type="button" data-part-chip="${i}"><i>${i + 1}</i>${NQ.escapeHTML(p.label)}</button>`;
        }).join('')}
      </div>
      <div class="ar-part-detail">
        ${current
          ? `<span class="apd-tag">COMPONENTE ${AR.part + 1} · ${NQ.escapeHTML(d.name)}</span><b>${NQ.escapeHTML(current.label)}</b><p><span class="apd-fn">FUNCIÓN</span> ${NQ.escapeHTML(current.desc)}</p>`
          : '<p class="empty">Toca un punto numerado sobre el equipo o elige un componente de la lista para ver su nombre y función.</p>'}
      </div>`;
    host.querySelectorAll('[data-part-chip]').forEach(btn => {
      btn.onclick = () => selectPart(Number(btn.dataset.partChip));
    });
  }

  /* Tarjeta flotante dentro de la escena de cámara: nombre + función del componente. */
  function renderHoloPopover() {
    const host = $('#holoPopover');
    if (!host) return;
    const d = dev(AR.selected);
    const parts = partsOf(d.id);
    const part = (!AR.partsVisible || AR.part === null) ? null : parts[AR.part];
    if (!part) {
      host.classList.add('hidden');
      host.innerHTML = '';
      return;
    }
    host.innerHTML = `
      <span class="hp-tag">COMPONENTE ${AR.part + 1} DE ${parts.length}</span>
      <b>${NQ.escapeHTML(d.name)} · ${NQ.escapeHTML(part.label)}</b>
      <p><span>FUNCIÓN</span> ${NQ.escapeHTML(part.desc)}</p>
      <button class="hp-close" type="button" data-hp-close="1" aria-label="Cerrar componente">×</button>`;
    host.classList.remove('hidden');
    const close = host.querySelector('[data-hp-close]');
    if (close) {
      close.addEventListener('pointerdown', event => event.stopPropagation());
      close.onclick = event => {
        event.stopPropagation();
        AR.part = null;
        renderHoloParts();
        renderPartsPanel();
        renderHoloPopover();
      };
    }
  }

  function selectPart(index) {
    const d = dev(AR.selected);
    const parts = partsOf(d.id);
    if (!parts[index]) return;
    const p = parts[index];
    AR.part = index;
    AR.partsSeen.add(partKey(d.id, index));
    renderHoloParts();
    renderPartsPanel();
    renderHoloPopover();
    setStatus(`${d.name} · ${p.label}: ${p.desc}`, '');
    NQ.audio.play('click');
    vibrate(8);
  }

  function toggleParts(force) {
    AR.partsVisible = typeof force === 'boolean' ? force : !AR.partsVisible;
    const btn = $('#arPartsBtn');
    if (btn) {
      btn.classList.toggle('active', AR.partsVisible);
      btn.setAttribute('aria-pressed', String(AR.partsVisible));
      btn.textContent = AR.partsVisible ? '🔍 Ocultar componentes' : '🔍 Mostrar componentes';
    }
    renderHoloParts();
    renderHoloPopover();
    NQ.audio.play('click');
    NQ.toast(AR.partsVisible ? 'Componentes visibles sobre el equipo.' : 'Componentes ocultos.', { type: 'info', icon: '🔍' });
  }

  function setSelected(id, markSeen) {
    if (!NQ.deviceById[id]) return;
    AR.selected = id;
    AR.sim.palette = id;
    const d = dev(id);
    const img = $('#arHolImg');
    const name = $('#arHolName');
    const type = $('#arHolType');
    if (img) img.src = `${NQ.IMG}${d.photo}`;
    if (name) name.textContent = d.name;
    if (type) type.textContent = d.type;
    renderDeviceList();
    renderInspector();
    renderPalette();
    AR.part = null;
    AR.sim.popPart = null;
    renderHoloParts();
    renderPartsPanel();
    renderHoloPopover();
    if (markSeen && !NQ.state.seenDevices.includes(id)) {
      NQ.state.seenDevices.push(id);
      NQ.addXP(5, `Equipo inspeccionado: ${d.name}`);
      NQ.toast(`Ficha desbloqueada: ${d.name}`, { type: 'mission', icon: '◈' });
      renderDeviceList();
      renderMission();
    }
    AR.holo.locked = false;
    applyHologram();
  }

  /* ============================== MISIÓN AR ============================== */
  function renderMission() {
    const host = $('#arMission');
    if (!host) return;
    const s = NQ.state;
    const items = [
      { done: s.seenDevices.length >= 3, text: `Inspecciona 3 equipos (${s.seenDevices.length}/3)` },
      { done: s.cameraUsed || s.simPlacements >= 1, text: 'Activa la cámara o coloca un equipo' },
      { done: s.simPlacements >= 3, text: `Coloca 3 equipos en el simulador (${s.simPlacements || 0}/3)` },
      { done: !!s.arAnchored, text: 'Ancla un equipo o un marcador virtual' },
      { done: s.arFaults.length >= 1, text: `Resuelve un diagnóstico (${s.arFaults.length}/3)` }
    ];
    const done = items.filter(i => i.done).length;
    host.innerHTML = `
      <div class="panel-title"><span>Misión del laboratorio</span><small>${done}/${items.length}</small></div>
      <div class="mission-list">
        ${items.map(i => `<div class="mission-row ${i.done ? 'done' : ''}"><i>${i.done ? '✓' : ''}</i>${i.text}</div>`).join('')}
      </div>
      <div class="mini-progress"><div class="bar"><i style="width:${(done / items.length) * 100}%"></i></div><small>${done === items.length ? '¡Laboratorio completado! +XP en misiones.' : 'Cada acción suma XP automáticamente.'}</small></div>
      <div class="game-actions"><button class="mini-btn" type="button" data-page="game">Ver misiones →</button></div>`;
  }

  /* ============================== CÁMARA ============================== */
  function setStatus(text, type) {
    const status = $('#arStatus');
    if (!status) return;
    status.className = `ar-status${type ? ' ' + type : ''}`;
    status.innerHTML = `<i></i> ${NQ.escapeHTML(text)}`;
  }

  function updateCameraHelp() {
    const help = $('#cameraHelp');
    if (!help) return;
    const secure = window.isSecureContext;
    const hasApi = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    if (!hasApi) {
      help.innerHTML = `<b>⚠️ Este navegador no expone getUserMedia</b>
        <p>La cámara no está disponible en este contexto. Usa Chrome, Edge, Safari o Firefox actualizado, o utiliza el simulador 3D. Mientras tanto, el laboratorio sigue funcionando con la imagen de respaldo.</p>
        <div class="help-actions"><button class="mini-btn" type="button" id="arHelpBtn">Ver guía</button><button class="mini-btn" type="button" id="arSimShortcut">Usar simulador 3D</button></div>`;
    } else if (!secure) {
      help.innerHTML = `<b>🔒 Se necesita HTTPS o localhost</b>
        <p>Estás abriendo el proyecto con <code>file://</code> o por HTTP no seguro. La cámara será bloqueada por el navegador. Abre una terminal en la carpeta y ejecuta <code>python -m http.server 8000</code>; después visita <code>http://localhost:8000</code>.</p>
        <div class="help-actions"><button class="mini-btn" type="button" id="arHelpBtn">Ver guía paso a paso</button><button class="mini-btn" type="button" id="arSimShortcut">Usar simulador 3D</button></div>`;
    } else {
      help.innerHTML = `<b>📱 Permisos de cámara</b>
        <p>El contexto es seguro. Pulsa <strong>Activar cámara</strong> y acepta el permiso. En iPhone, la cámara trasera se solicita con <code>facingMode: environment</code>. Si se deniega, revisa los permisos del sitio y vuelve a intentar.</p>
        <div class="help-actions"><button class="mini-btn" type="button" id="arHelpBtn">Ver guía</button><button class="mini-btn" type="button" id="arRetryBtn">Reintentar permiso</button></div>`;
    }
    const helpBtn = $('#arHelpBtn');
    if (helpBtn) helpBtn.onclick = showHelp;
    const retry = $('#arRetryBtn');
    if (retry) retry.onclick = () => startCamera(AR.facing);
    const shortcut = $('#arSimShortcut');
    if (shortcut) shortcut.onclick = () => setMode('sim');
  }

  function cameraError(error) {
    const name = error && error.name ? error.name : '';
    let message = 'No se pudo activar la cámara. Se mantiene la vista de respaldo.';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') message = 'Permiso de cámara denegado. Habilítalo en el candado del navegador y reintenta.';
    else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') message = 'No se encontró ninguna cámara en este dispositivo.';
    else if (name === 'NotReadableError' || name === 'TrackStartError') message = 'La cámara está siendo usada por otra aplicación.';
    else if (name === 'OverconstrainedError') message = 'La cámara solicitada no admite esa resolución o posición.';
    else if (name === 'SecurityError') message = 'El navegador bloqueó la cámara por seguridad. Usa HTTPS o localhost.';
    else if (error && error.message) message = error.message;
    const state = $('#cameraState');
    if (state) state.textContent = 'Permiso no disponible';
    setStatus(message, 'error');
    NQ.audio.play('error');
    NQ.toast(message, { type: 'error', icon: '📷', timeout: 5200 });
    updateCameraHelp();
  }

  async function startCamera(facing) {
    const video = $('#cameraVideo');
    if (!video) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cameraError(new Error('Este navegador no soporta getUserMedia. Usa el simulador 3D.'));
      return;
    }
    if (!window.isSecureContext) {
      cameraError(new Error('La cámara requiere HTTPS o localhost. Abre el proyecto con python -m http.server.'));
      setMode('camera');
      return;
    }
    stopCamera(true);
    const state = $('#cameraState');
    if (state) state.textContent = 'Solicitando permiso…';
    setStatus('Solicitando permiso de cámara…', 'warn');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      AR.stream = stream;
      AR.facing = facing;
      AR.cameraLive = true;
      video.srcObject = stream;
      video.classList.add('live');
      const stage = $('#cameraStage');
      if (stage) stage.classList.add('camera-live');
      try { await video.play(); } catch (_) { /* autoplay silencioso */ }
      const track = stream.getVideoTracks()[0];
      let width = 0, height = 0;
      if (track && track.getSettings) {
        const settings = track.getSettings();
        width = settings.width || 0;
        height = settings.height || 0;
        track.onended = () => stopCamera(true);
      }
      if (state) state.textContent = 'Cámara activa';
      const facingEl = $('#cameraFacing');
      if (facingEl) facingEl.textContent = facing === 'environment' ? 'Trasera' : 'Frontal';
      const resEl = $('#cameraRes');
      if (resEl) resEl.textContent = width ? `${width}×${height}` : 'En vivo';
      setStatus('Cámara activa · arrastra el holograma y pulsa Anclar equipo.', '');
      document.querySelectorAll('#arStart, #arStop').forEach(btn => {
        if (btn.id === 'arStop') btn.disabled = false;
        if (btn.id === 'arStart') btn.textContent = '📷 Cámara activa';
      });
      if (!NQ.state.cameraUsed) {
        NQ.state.cameraUsed = true;
        NQ.addXP(10, 'Cámara AR activada');
      } else {
        NQ.save({ rewards: false });
      }
      NQ.audio.play('scan');
      NQ.toast('Cámara activa. El equipo está anclado visualmente al espacio.', { type: 'mission', icon: '📷' });
      renderMission();
    } catch (error) {
      cameraError(error);
    }
  }

  function stopCamera(silent) {
    if (AR.stream) {
      AR.stream.getTracks().forEach(track => { try { track.stop(); } catch (_) {} });
      AR.stream = null;
    }
    AR.cameraLive = false;
    const video = $('#cameraVideo');
    if (video) {
      video.srcObject = null;
      video.classList.remove('live');
    }
    const stage = $('#cameraStage');
    if (stage) stage.classList.remove('camera-live');
    const state = $('#cameraState');
    if (state) state.textContent = 'Sin cámara';
    const res = $('#cameraRes');
    if (res) res.textContent = '—';
    const start = $('#arStart');
    if (start) start.textContent = '📷 Activar cámara';
    const stop = $('#arStop');
    if (stop) stop.disabled = true;
    setStatus('Laboratorio FIE · activa la cámara o usa el simulador 3D', 'warn');
    if (!silent) NQ.toast('Cámara detenida. El laboratorio ilustrado sigue disponible en la vista previa.', { type: 'info', icon: '📷' });
  }

  /* ============================== HOLOGRAMA ============================== */
  function syncHoloControls() {
    const scale = $('#arScale');
    if (scale) scale.value = Math.round(AR.holo.scale * 100);
    const rotate = $('#arRotate');
    if (rotate) rotate.value = Math.round(AR.holo.rotate);
    const opacity = $('#arOpacity');
    if (opacity) opacity.value = Math.round(AR.holo.opacity * 100);
  }

  function applyHologram() {
    const holo = $('#arHologram');
    if (!holo) return;
    holo.style.left = `${AR.holo.x}%`;
    holo.style.top = `${AR.holo.y}%`;
    holo.style.setProperty('--hs', AR.holo.scale.toFixed(2));
    holo.style.setProperty('--hr', `${AR.holo.rotate}deg`);
    holo.style.opacity = AR.holo.opacity;
    holo.classList.toggle('locked', AR.holo.locked);
    const anchor = $('#arAnchor');
    if (anchor) {
      anchor.style.left = `${AR.holo.x}%`;
      anchor.style.top = `${clamp(AR.holo.y + 22, 12, 88)}%`;
      anchor.classList.toggle('show', AR.holo.locked);
    }
    const anchorBtn = $('#arAnchorBtn');
    if (anchorBtn) {
      anchorBtn.textContent = AR.holo.locked ? '⌖ Liberar anclaje' : '⌖ Anclar equipo';
      anchorBtn.setAttribute('aria-pressed', String(AR.holo.locked));
    }
  }

  function resetHologram() {
    AR.holo = { x: 50, y: 47, scale: 1, rotate: 0, opacity: 0.92, locked: false };
    syncHoloControls();
    applyHologram();
    NQ.audio.play('whoosh');
    NQ.toast('Holograma centrado y desanclado.', { type: 'info', icon: '⌖' });
  }

  function bindHologram() {
    const holo = $('#arHologram');
    if (!holo) return;

    holo.addEventListener('pointerdown', event => {
      if (AR.holo.locked) return;
      event.preventDefault();
      holoPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      holo.setPointerCapture(event.pointerId);
      if (holoPointers.size === 1) {
        holoDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, hx: AR.holo.x, hy: AR.holo.y };
        holo.classList.add('dragging');
      } else if (holoPointers.size === 2) {
        const pts = [...holoPointers.values()];
        holoPinch = {
          distance: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
          angle: Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x),
          scale: AR.holo.scale,
          rotate: AR.holo.rotate
        };
        holoDrag = null;
      }
    });

    holo.addEventListener('pointermove', event => {
      if (!holoPointers.has(event.pointerId)) return;
      holoPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (holoPointers.size >= 2 && holoPinch) {
        const pts = [...holoPointers.values()];
        const distance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const angle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
        AR.holo.scale = clamp(holoPinch.scale * (distance / Math.max(1, holoPinch.distance)), 0.5, 2.2);
        AR.holo.rotate = clamp(holoPinch.rotate + ((angle - holoPinch.angle) * 180) / Math.PI, -25, 25);
        syncHoloControls();
        applyHologram();
        return;
      }

      if (!holoDrag || holoDrag.id !== event.pointerId) return;
      const stage = $('#cameraStage');
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      AR.holo.x = clamp(holoDrag.hx + ((event.clientX - holoDrag.x) / rect.width) * 100, 12, 88);
      AR.holo.y = clamp(holoDrag.hy + ((event.clientY - holoDrag.y) / rect.height) * 100, 18, 78);
      applyHologram();
    });

    const end = event => {
      holoPointers.delete(event.pointerId);
      if (holoPointers.size < 2) holoPinch = null;
      if (holoPointers.size === 0) {
        holoDrag = null;
        holo.classList.remove('dragging');
      } else if (holoPointers.size === 1) {
        const entry = [...holoPointers.entries()][0];
        holoDrag = { id: entry[0], x: entry[1].x, y: entry[1].y, hx: AR.holo.x, hy: AR.holo.y };
      }
    };
    holo.addEventListener('pointerup', end);
    holo.addEventListener('pointercancel', end);

    holo.addEventListener('wheel', event => {
      if (AR.holo.locked) return;
      event.preventDefault();
      AR.holo.scale = clamp(AR.holo.scale + (event.deltaY > 0 ? -0.06 : 0.06), 0.5, 2.2);
      syncHoloControls();
      applyHologram();
    }, { passive: false });

    holo.addEventListener('dblclick', resetHologram);

    /* Tocar la escena coloca el holograma en ese punto, como una superficie real. */
    const stage = $('#cameraStage');
    if (stage) {
      stage.addEventListener('pointerdown', event => {
        if (AR.holo.locked) return;
        if (event.target.closest('#arHologram') || event.target.closest('button') || event.target.closest('#holoPopover')) return;
        const rect = stage.getBoundingClientRect();
        AR.holo.x = clamp(((event.clientX - rect.left) / rect.width) * 100, 12, 88);
        AR.holo.y = clamp(((event.clientY - rect.top) / rect.height) * 100, 18, 78);
        applyHologram();
      });
    }
  }

  function toggleAnchor() {
    AR.holo.locked = !AR.holo.locked;
    applyHologram();
    const d = dev(AR.selected);
    if (AR.holo.locked) {
      setStatus(`${d.name} anclado al espacio · mueve la cámara alrededor del equipo.`, '');
      NQ.audio.play('correct');
      vibrate(30);
      if (!NQ.state.arAnchored) {
        NQ.state.arAnchored = true;
        NQ.addXP(12, 'Marcador AR anclado');
      } else {
        NQ.save({ rewards: false });
      }
      NQ.toast('Equipo anclado. Marcador visible en la escena.', { type: 'mission', icon: '⌖' });
    } else {
      setStatus('Equipo desanclado. Puedes volver a ubicarlo.', 'warn');
      NQ.toast('Anclaje liberado.', { type: 'info', icon: '⌖' });
    }
    renderMission();
  }

  /* ============================== CAPTURA PNG ============================== */
  function loadImage(src) {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function drawCover(ctx, img, x, y, w, h) {
    if (!img || !img.width || !img.height) return false;
    const scale = Math.max(w / img.width, h / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    return true;
  }

  function roundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  /* Fondo ilustrado de laboratorio para la captura cuando no hay cámara activa. */
  function drawLabBackdrop(ctx, w, h) {
    const wall = ctx.createLinearGradient(0, 0, 0, h * 0.66);
    wall.addColorStop(0, '#0f2f4b');
    wall.addColorStop(1, '#0a2036');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h * 0.66);
    ctx.fillStyle = '#06131f';
    ctx.fillRect(0, 0, w, h * 0.075);
    for (let i = 0; i < 4; i++) {
      const lx = w * (0.13 + i * 0.22);
      ctx.fillStyle = 'rgba(223,246,255,.85)';
      ctx.fillRect(lx, h * 0.028, w * 0.12, h * 0.016);
      const glow = ctx.createRadialGradient(lx + w * 0.06, h * 0.04, 2, lx + w * 0.06, h * 0.04, w * 0.15);
      glow.addColorStop(0, 'rgba(160,225,255,.26)');
      glow.addColorStop(1, 'rgba(160,225,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - w * 0.09, 0, w * 0.3, h * 0.34);
    }
    /* Pizarra del laboratorio */
    ctx.fillStyle = '#eaf4fd';
    roundedRect(ctx, w * 0.24, h * 0.15, w * 0.24, h * 0.28, 10);
    ctx.fill();
    ctx.strokeStyle = '#1e3a55';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#173f8f';
    ctx.font = '700 16px "Segoe UI", Arial, sans-serif';
    ctx.fillText('LABORATORIO CISCO · RED DE PRÁCTICA', w * 0.262, h * 0.205);
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(w * 0.27, h * 0.36);
    ctx.lineTo(w * 0.31, h * 0.29);
    ctx.lineTo(w * 0.35, h * 0.34);
    ctx.lineTo(w * 0.39, h * 0.27);
    ctx.lineTo(w * 0.45, h * 0.32);
    ctx.stroke();
    ctx.setLineDash([]);
    /* Suelo */
    const floor = ctx.createLinearGradient(0, h * 0.66, 0, h);
    floor.addColorStop(0, '#0c2740');
    floor.addColorStop(1, '#06131f');
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * 0.66, w, h * 0.34);
    ctx.strokeStyle = 'rgba(120,200,235,.12)';
    ctx.lineWidth = 2;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * w * 0.02, h * 0.66);
      ctx.lineTo(w * 0.5 + i * w * 0.13, h);
      ctx.stroke();
    }
    /* Rack de comunicaciones */
    ctx.fillStyle = '#0b1c2e';
    roundedRect(ctx, w * 0.8, h * 0.16, w * 0.15, h * 0.76, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(45,212,255,.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = '#15324c';
      ctx.fillRect(w * 0.815, h * (0.2 + i * 0.095), w * 0.12, h * 0.06);
      ctx.fillStyle = i % 2 ? '#34d399' : '#2dd4ff';
      ctx.beginPath();
      ctx.arc(w * 0.827, h * (0.232 + i * 0.095), 3, 0, Math.PI * 2);
      ctx.fill();
    }
    /* Mesa de laboratorio */
    ctx.fillStyle = 'rgba(190,214,232,.92)';
    roundedRect(ctx, w * 0.04, h * 0.6, w * 0.92, h * 0.065, 8);
    ctx.fill();
    ctx.fillStyle = '#1a3652';
    ctx.fillRect(w * 0.06, h * 0.665, w * 0.88, h * 0.17);
    ctx.fillStyle = 'rgba(45,212,255,.35)';
    ctx.fillRect(w * 0.06, h * 0.665, w * 0.88, 4);
  }

  async function capture() {
    const d = dev(AR.selected);
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    const video = $('#cameraVideo');
    let drew = false;
    if (AR.cameraLive && video && video.videoWidth) {
      const scale = Math.max(canvas.width / video.videoWidth, canvas.height / video.videoHeight);
      const dw = video.videoWidth * scale;
      const dh = video.videoHeight * scale;
      ctx.drawImage(video, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
      drew = true;
    }
    if (!drew) {
      drawLabBackdrop(ctx, canvas.width, canvas.height);
    }
    ctx.fillStyle = 'rgba(2,10,20,0.35)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    /* Esquinas de escaneo */
    ctx.strokeStyle = 'rgba(45,212,255,0.9)';
    ctx.lineWidth = 4;
    const m = 52, s = 44;
    [[m, m, 1, 1], [canvas.width - m, m, -1, 1], [m, canvas.height - m, 1, -1], [canvas.width - m, canvas.height - m, -1, -1]].forEach(([x, y, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(x, y + s * dy);
      ctx.lineTo(x, y);
      ctx.lineTo(x + s * dx, y);
      ctx.stroke();
    });

    /* Tarjeta del equipo */
    const img = await loadImage(`${NQ.IMG}${d.photo}`);
    const cardW = 560, cardH = 360, cardX = (canvas.width - cardW) / 2, cardY = 150;
    ctx.save();
    roundedRect(ctx, cardX, cardY, cardW, cardH, 22);
    ctx.clip();
    ctx.fillStyle = 'rgba(4,17,32,0.88)';
    ctx.fillRect(cardX, cardY, cardW, cardH);
    if (img) {
      const scale = Math.min((cardW - 30) / img.width, (cardH - 95) / img.height);
      ctx.drawImage(img, cardX + (cardW - img.width * scale) / 2, cardY + 15, img.width * scale, img.height * scale);
    }
    ctx.restore();
    roundedRect(ctx, cardX, cardY, cardW, cardH, 22);
    ctx.strokeStyle = 'rgba(45,212,255,0.85)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = 'rgba(3,15,29,0.94)';
    ctx.fillRect(cardX, cardY + cardH - 72, cardW, 72);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(d.name, canvas.width / 2, cardY + cardH - 38);
    ctx.fillStyle = '#7fe3ff';
    ctx.font = '600 15px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`${d.type} · ${d.fn}`, canvas.width / 2, cardY + cardH - 15);

    if (AR.holo.locked) {
      ctx.fillStyle = '#34d399';
      ctx.font = '700 16px "Segoe UI", Arial, sans-serif';
      ctx.fillText('⌖ MARCADOR ANCLADO', canvas.width / 2, cardY - 18);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#cfe9f8';
    ctx.font = '700 18px "Segoe UI", Arial, sans-serif';
    ctx.fillText('NetQuest V2 · Laboratorio AR', 54, canvas.height - 46);
    ctx.fillStyle = '#8fb4ca';
    ctx.font = '400 12px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`${NQ.creditText(d.photo)} · Captura local`, 54, canvas.height - 25);

    const fileName = `netquest-ar-${d.id}.png`;
    try {
      canvas.toBlob(blob => {
        if (!blob) { NQ.toast('No se pudo generar la captura.', { type: 'error', icon: '◉' }); return; }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        NQ.toast('Captura guardada: ' + fileName, { type: 'mission', icon: '◉' });
        NQ.audio.play('correct');
      }, 'image/png');
    } catch (_) {
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = fileName;
      a.click();
      NQ.toast('Captura generada.', { type: 'info', icon: '◉' });
    }
  }

  /* ============================== SIMULADOR 3D ============================== */
  function project(gx, gy) {
    const a = (AR.sim.angle * Math.PI) / 180;
    const c = Math.cos(a), s = Math.sin(a);
    const tile = 44 * AR.sim.zoom;
    return {
      x: 500 + (gx * c - gy * s) * tile,
      y: 315 + (gx * s + gy * c) * tile * 0.55
    };
  }

  function inverse(sx, sy) {
    const a = (AR.sim.angle * Math.PI) / 180;
    const c = Math.cos(a), s = Math.sin(a);
    const tile = 44 * AR.sim.zoom;
    const dx = (sx - 500) / tile;
    const dy = (sy - 315) / (tile * 0.55);
    return {
      gx: Math.round((dx * c + dy * s) * 2) / 2,
      gy: Math.round((-dx * s + dy * c) * 2) / 2
    };
  }

  function demoPlacements() {
    return [
      { uid: 'demo-switch', id: 'switch', gx: -1.5, gy: 0.5, demo: true },
      { uid: 'demo-router', id: 'router', gx: 1.5, gy: -1.5, demo: true },
      { uid: 'demo-firewall', id: 'firewall', gx: 2.5, gy: 2, demo: true },
      { uid: 'demo-server', id: 'server', gx: -2.5, gy: -2, demo: true }
    ];
  }

  /* Topología de ejemplo: el switch es el centro de la red. */
  function demoLinks() {
    return [
      { a: 'demo-switch', b: 'demo-router' },
      { a: 'demo-switch', b: 'demo-firewall' },
      { a: 'demo-switch', b: 'demo-server' }
    ];
  }

  function placementById(uid) {
    return AR.sim.placed.find(p => p.uid === uid) || null;
  }

  function linkPath(link) {
    const a = placementById(link.a);
    const b = placementById(link.b);
    if (!a || !b) return null;
    const pa = project(a.gx, a.gy);
    const pb = project(b.gx, b.gy);
    return {
      d: `M ${pa.x.toFixed(1)} ${(pa.y - 8).toFixed(1)} L ${pb.x.toFixed(1)} ${(pb.y - 8).toFixed(1)}`,
      a, b
    };
  }

  function renderGrid() {
    const grid = $('#simGrid');
    if (!grid) return;
    grid.setAttribute('preserveAspectRatio', 'none');
    const lines = [];
    for (let i = -6; i <= 6; i++) {
      const a = project(i, -6);
      const b = project(i, 6);
      const c = project(-6, i);
      const d = project(6, i);
      const main = i === 0;
      lines.push(`<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${main ? 'rgba(45,212,255,.36)' : 'rgba(100,170,215,.14)'}" stroke-width="${main ? 1.2 : 1}"/>`);
      lines.push(`<line x1="${c.x.toFixed(1)}" y1="${c.y.toFixed(1)}" x2="${d.x.toFixed(1)}" y2="${d.y.toFixed(1)}" stroke="${main ? 'rgba(45,212,255,.36)' : 'rgba(100,170,215,.14)'}" stroke-width="${main ? 1.2 : 1}"/>`);
    }
    const dots = [];
    for (let x = -5; x <= 5; x += 1) {
      for (let y = -5; y <= 5; y += 1) {
        if ((x + y) % 2) continue;
        const p = project(x, y);
        dots.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="1.4" fill="rgba(120,200,235,.22)"/>`);
      }
    }
    /* Cables reales entre equipos, con paquetes animados. */
    const cables = [];
    AR.sim.links.forEach((link, index) => {
      const path = linkPath(link);
      if (!path) return;
      cables.push(`<path class="sim-cable" d="${path.d}"/>`);
      cables.push(`<path class="sim-cable-flow" d="${path.d}" style="animation-delay:-${(index * 0.28).toFixed(2)}s"/>`);
      cables.push(`<circle class="sim-packet" r="2.7"><animateMotion dur="${(2.1 + (index % 3) * 0.35).toFixed(2)}s" repeatCount="indefinite" path="${path.d}"/></circle>`);
    });
    const ring = project(0, 0);
    grid.innerHTML = `${lines.join('')}${dots.join('')}<circle cx="${ring.x}" cy="${ring.y}" r="42" fill="none" stroke="rgba(45,212,255,.16)" stroke-dasharray="3 5"/>${cables.join('')}`;
  }

  function renderPalette() {
    const host = $('#simPalette');
    if (!host) return;
    host.innerHTML = NQ.DEVICES.filter(d => ['router', 'switch', 'firewall', 'accesspoint', 'server'].includes(d.id)).map(d => `
      <button class="sim-chip ${AR.sim.palette === d.id ? 'active' : ''}" type="button" data-sim-device="${d.id}">
        <img src="${NQ.IMG}${d.photo}" alt="">${NQ.escapeHTML(d.name)}
      </button>`).join('');
    host.querySelectorAll('[data-sim-device]').forEach(btn => {
      btn.onclick = () => {
        AR.sim.palette = btn.dataset.simDevice;
        setSelected(btn.dataset.simDevice, false);
        renderPalette();
      };
    });
  }

  function updateSimUI() {
    const connectBtn = $('#simConnectBtn');
    if (connectBtn) {
      connectBtn.classList.toggle('active', AR.sim.connectMode);
      connectBtn.setAttribute('aria-pressed', String(AR.sim.connectMode));
    }
    const stage = $('#simStage');
    if (stage) stage.classList.toggle('connect-mode', AR.sim.connectMode);
    const net = $('#simNetStatus');
    if (net) net.textContent = `${AR.sim.placed.length} equipos · ${AR.sim.links.length} cables`;
    const hint = $('#simConnectHint');
    if (hint) {
      hint.textContent = AR.sim.connectMode
        ? (AR.sim.connectFrom ? 'Toca el segundo equipo para tender el cable.' : 'Modo conexión: toca el primer equipo.')
        : 'Arrastra los equipos para reorganizar la red.';
    }
  }

  function handleNodeActivate(uid) {
    const placement = placementById(uid);
    if (!placement) return;

    if (AR.sim.connectMode) {
      if (!AR.sim.connectFrom) {
        AR.sim.connectFrom = uid;
        renderSim();
        NQ.audio.play('click');
        NQ.toast('Primer equipo elegido. Toca el segundo para tender el cable.', { type: 'info', icon: '🔗' });
        return;
      }
      if (AR.sim.connectFrom === uid) {
        AR.sim.connectFrom = null;
        renderSim();
        NQ.toast('Conexión cancelada. Elige otro equipo.', { type: 'info', icon: '🔗' });
        return;
      }
      const from = AR.sim.connectFrom;
      const exists = AR.sim.links.some(l => (l.a === from && l.b === uid) || (l.a === uid && l.b === from));
      AR.sim.connectFrom = null;
      if (exists) {
        renderSim();
        NQ.audio.play('error');
        NQ.toast('Esos equipos ya están conectados.', { type: 'info', icon: '🔗' });
        return;
      }
      AR.sim.links.push({ a: from, b: uid });
      renderSim();
      NQ.addXP(4, 'Cable de red conectado');
      NQ.audio.play('scan');
      vibrate(20);
      const a = placementById(from);
      NQ.toast(`Cable conectado: ${dev(a.id).name} ↔ ${dev(placement.id).name}`, { type: 'mission', icon: '🔗' });
      return;
    }

    AR.sim.selected = uid;
    setSelected(placement.id, true);
    renderSim();
    NQ.audio.play('click');
    NQ.toast(`Equipo seleccionado: ${dev(placement.id).name} · ${dev(placement.id).fn}`, { type: 'info', icon: '🧊' });
  }

  function bindNodeDrag(btn) {
    let drag = null;
    btn.addEventListener('pointerdown', event => {
      if (AR.sim.connectMode) return;
      if (event.button !== undefined && event.button !== 0) return;
      const placement = placementById(btn.dataset.uid);
      if (!placement) return;
      event.preventDefault();
      event.stopPropagation();
      btn.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false, uid: placement.uid };
      btn.classList.add('dragging-node');
      const pop = $('#simPopover');
      if (pop) pop.classList.add('hidden');
    });
    btn.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      const stage = $('#simStage');
      const placement = placementById(drag.uid);
      if (!stage || !placement) return;
      const rect = stage.getBoundingClientRect();
      const sx = clamp(((event.clientX - rect.left) / rect.width) * 1000, 0, 1000);
      const sy = clamp(((event.clientY - rect.top) / rect.height) * 560, 0, 560);
      const g = inverse(sx, sy);
      placement.gx = clamp(g.gx, -5.5, 5.5);
      placement.gy = clamp(g.gy, -5.5, 5.5);
      const pr = project(placement.gx, placement.gy);
      btn.style.left = `${(pr.x / 10).toFixed(2)}%`;
      btn.style.top = `${(pr.y / 5.6).toFixed(2)}%`;
      btn.style.zIndex = Math.round(pr.y);
      renderGrid();
    });
    const end = event => {
      if (!drag || drag.id !== event.pointerId) return;
      const moved = drag.moved;
      const uid = drag.uid;
      drag = null;
      btn.classList.remove('dragging-node');
      if (moved) {
        renderSim();
        NQ.audio.play('click');
      } else {
        handleNodeActivate(uid);
      }
    };
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('click', event => {
      if (AR.sim.connectMode || event.detail === 0) handleNodeActivate(btn.dataset.uid);
    });
  }

  function deselectSimNode() {
    AR.sim.selected = null;
    AR.sim.popPart = null;
    renderSim();
    NQ.audio.play('click');
  }

  /* Desplaza la ficha flotante lo justo para que no se corte en los bordes del visor. */
  function keepPopoverInStage(host) {
    host.style.setProperty('--sp-shift', '0px');
    const stage = $('#simStage');
    if (!stage) return;
    const sr = stage.getBoundingClientRect();
    if (!sr.height) return;
    const hr = host.getBoundingClientRect();
    const pad = 8;
    let shift = 0;
    if (hr.bottom > sr.bottom - pad) shift = (sr.bottom - pad) - hr.bottom;
    if (hr.top + shift < sr.top + pad) shift += (sr.top + pad) - (hr.top + shift);
    if (Math.abs(shift) > 0.5) host.style.setProperty('--sp-shift', `${Math.round(shift)}px`);
  }

  /* Ficha flotante del equipo seleccionado en el simulador: nombre, función y componentes. */
  function renderSimPopover() {
    const host = $('#simPopover');
    if (!host) return;
    const placement = placementById(AR.sim.selected);
    if (!placement) {
      host.classList.add('hidden');
      host.innerHTML = '';
      return;
    }
    const d = dev(placement.id);
    const pr = project(placement.gx, placement.gy);
    const parts = d.parts || [];
    if (AR.sim.popPart !== null && !parts[AR.sim.popPart]) AR.sim.popPart = null;
    const part = AR.sim.popPart !== null ? parts[AR.sim.popPart] : null;
    const topPct = pr.y / 5.6;
    host.style.left = `${clamp(pr.x / 10, 26, 74).toFixed(2)}%`;
    host.style.top = `${topPct.toFixed(2)}%`;
    host.classList.toggle('below', topPct < 50);
    host.classList.remove('hidden');
    host.innerHTML = `
      <div class="sp-head">
        <span class="sp-ico"><img src="${NQ.IMG}${d.photo}" alt=""></span>
        <div><b>${NQ.escapeHTML(d.name)}</b><small>${NQ.escapeHTML(d.type)}</small></div>
        <button class="sp-close" type="button" data-sp-close="1" aria-label="Cerrar ficha del equipo">×</button>
      </div>
      <div class="sp-fn"><small>FUNCIÓN</small><p>${NQ.escapeHTML(d.fn)}</p></div>
      ${parts.length ? `
        <div class="sp-parts" role="group" aria-label="Componentes de ${NQ.escapeHTML(d.name)}">
          ${parts.map((p, i) => `<button class="sp-part ${AR.sim.popPart === i ? 'active' : ''}" type="button" data-sp-part="${i}"><i>${i + 1}</i>${NQ.escapeHTML(p.label)}</button>`).join('')}
        </div>
        ${part ? `<div class="sp-part-detail"><small>COMPONENTE ${AR.sim.popPart + 1} · FUNCIÓN</small><b>${NQ.escapeHTML(part.label)}</b><p>${NQ.escapeHTML(part.desc)}</p></div>` : ''}` : ''}`;
    keepPopoverInStage(host);
    const close = host.querySelector('[data-sp-close]');
    if (close) {
      close.addEventListener('pointerdown', event => event.stopPropagation());
      close.addEventListener('click', event => { event.stopPropagation(); deselectSimNode(); });
    }
    host.querySelectorAll('[data-sp-part]').forEach(btn => {
      btn.addEventListener('pointerdown', event => event.stopPropagation());
      btn.addEventListener('click', event => {
        event.stopPropagation();
        const idx = Number(btn.dataset.spPart);
        AR.sim.popPart = AR.sim.popPart === idx ? null : idx;
        AR.partsSeen.add(partKey(d.id, idx));
        renderSimPopover();
        NQ.audio.play('click');
      });
    });
  }

  function renderSim() {
    const devices = $('#simDevices');
    if (!devices) return;
    renderGrid();
    const angle = ((AR.sim.angle % 360) + 360) % 360;
    const angleEl = $('#simAngle');
    if (angleEl) angleEl.textContent = `${Math.round(angle)}°`;
    const needle = document.querySelector('.sim-compass i');
    if (needle) needle.style.transform = `rotate(${AR.sim.angle}deg)`;
    const sorted = [...AR.sim.placed].sort((a, b) => project(a.gx, a.gy).y - project(b.gx, b.gy).y);
    devices.innerHTML = sorted.map(p => {
      const d = dev(p.id);
      const pr = project(p.gx, p.gy);
      const depth = clamp((pr.y - 100) / 460, 0, 1);
      const width = Math.round(88 * (0.78 + depth * 0.38) * (0.86 + AR.sim.zoom * 0.18));
      const linking = AR.sim.connectFrom === p.uid ? ' linking' : '';
      return `<button class="sim-node ${AR.sim.selected === p.uid ? 'selected' : ''}${linking}" type="button" data-uid="${p.uid}" style="left:${(pr.x / 10).toFixed(2)}%;top:${(pr.y / 5.6).toFixed(2)}%;width:${width}px;z-index:${Math.round(pr.y)}" aria-label="${NQ.escapeHTML(d.name)}: ${NQ.escapeHTML(d.fn)}">
        <img src="${NQ.IMG}${d.photo}" alt="${NQ.escapeHTML(d.name)}">
        <span class="sim-node-label"><b>${NQ.escapeHTML(d.name)}</b><small>${NQ.escapeHTML(d.type.split(' · ')[0])}</small></span>
      </button>`;
    }).join('');
    devices.querySelectorAll('[data-uid]').forEach(bindNodeDrag);
    renderSimPopover();
    const empty = $('#simEmpty');
    if (empty) empty.classList.toggle('hidden', AR.sim.placed.length > 0);
    const marker = $('#simMarker');
    if (marker) {
      if (AR.sim.marker) {
        const pr = project(AR.sim.marker.gx, AR.sim.marker.gy);
        marker.style.left = `${(pr.x / 10).toFixed(2)}%`;
        marker.style.top = `${(pr.y / 5.6).toFixed(2)}%`;
        marker.classList.remove('hidden');
      } else {
        marker.classList.add('hidden');
      }
    }
    updateSimUI();
  }

  function placeAt(clientX, clientY) {
    const stage = $('#simStage');
    if (!stage) return;
    if (AR.sim.connectMode) {
      if (AR.sim.connectFrom) {
        AR.sim.connectFrom = null;
        renderSim();
        NQ.toast('Conexión cancelada. Elige otro equipo.', { type: 'info', icon: '🔗' });
      } else {
        NQ.toast('Toca un equipo para iniciar la conexión.', { type: 'info', icon: '🔗' });
      }
      return;
    }
    const rect = stage.getBoundingClientRect();
    let sx = ((clientX - rect.left) / rect.width) * 1000;
    let sy = ((clientY - rect.top) / rect.height) * 560;
    sx = clamp(sx, 0, 1000);
    sy = clamp(sy, 0, 560);
    let { gx, gy } = inverse(sx, sy);
    gx = clamp(gx, -5.5, 5.5);
    gy = clamp(gy, -5.5, 5.5);
    /* Evita apilar equipos exactamente en la misma celda */
    let guard = 0;
    while (AR.sim.placed.some(p => Math.abs(p.gx - gx) < 0.6 && Math.abs(p.gy - gy) < 0.6) && guard < 12) {
      gx += 0.9;
      if (gx > 5.5) { gx = -5.5; gy += 0.9; }
      guard++;
    }
    gx = clamp(gx, -5.5, 5.5);
    gy = clamp(gy, -5.5, 5.5);
    const d = dev(AR.sim.palette);
    const uid = `p${++uidCounter}-${Date.now().toString(36)}`;
    AR.sim.placed.push({ uid, id: d.id, gx, gy });
    AR.sim.selected = uid;
    AR.sim.marker = null;
    if (!NQ.state.simulatorPlaced.includes(d.id)) NQ.state.simulatorPlaced.push(d.id);
    NQ.state.simPlacements = (NQ.state.simPlacements || 0) + 1;
    if (!NQ.state.seenDevices.includes(d.id)) NQ.state.seenDevices.push(d.id);
    setSelected(d.id, false);
    NQ.addXP(8, `Equipo colocado: ${d.name}`);
    NQ.audio.play('scan');
    NQ.toast(`${d.name} colocado en la cuadrícula. Ya puedes rotar y anclar.`, { type: 'mission', icon: '🧊' });
    renderMission();
    renderSim();
  }

  function removeSelected() {
    if (!AR.sim.selected) {
      NQ.toast('Selecciona un equipo de la escena para quitarlo.', { type: 'info', icon: '⌫' });
      return;
    }
    const index = AR.sim.placed.findIndex(p => p.uid === AR.sim.selected);
    if (index < 0) return;
    const removed = AR.sim.placed.splice(index, 1)[0];
    AR.sim.links = AR.sim.links.filter(link => link.a !== removed.uid && link.b !== removed.uid);
    if (AR.sim.connectFrom === removed.uid) AR.sim.connectFrom = null;
    AR.sim.selected = null;
    renderSim();
    NQ.toast(`Equipo retirado: ${dev(removed.id).name}`, { type: 'info', icon: '⌫' });
    NQ.audio.play('click');
  }

  function resetSim() {
    AR.sim.angle = -35;
    AR.sim.zoom = 1;
    AR.sim.placed = demoPlacements();
    AR.sim.links = demoLinks();
    AR.sim.marker = null;
    AR.sim.selected = null;
    AR.sim.popPart = null;
    AR.sim.connectMode = false;
    AR.sim.connectFrom = null;
    renderSim();
    NQ.audio.play('whoosh');
    NQ.toast('Escena de demostración restaurada en el laboratorio.', { type: 'info', icon: '↺' });
  }

  function toggleConnectMode(force) {
    AR.sim.connectMode = typeof force === 'boolean' ? force : !AR.sim.connectMode;
    if (!AR.sim.connectMode) AR.sim.connectFrom = null;
    renderSim();
    NQ.audio.play('click');
    NQ.toast(
      AR.sim.connectMode
        ? 'Modo conexión: toca el primer equipo y luego el segundo para tender el cable.'
        : 'Modo conexión desactivado.',
      { type: 'info', icon: '🔗' }
    );
  }

  function pingNetwork() {
    if (AR.sim.pinging) return;
    if (AR.sim.links.length === 0) {
      NQ.audio.play('error');
      NQ.toast('Conecta al menos dos equipos con un cable antes de probar el ping.', { type: 'error', icon: '📡' });
      return;
    }
    const stage = $('#simStage');
    const result = $('#simPingResult');
    const ms = 2 + AR.sim.links.length * 3;
    AR.sim.pinging = true;
    vibrate([15, 30, 15]);
    if (stage) stage.classList.add('pinging');
    if (result) {
      result.classList.remove('hidden');
      result.innerHTML = `<b>📡 PING</b><span>${AR.sim.placed.length} equipos · ${AR.sim.links.length} cables</span><strong>${ms} ms · 0% pérdida</strong>`;
    }
    NQ.audio.play('scan');
    setTimeout(() => {
      AR.sim.pinging = false;
      if (stage) stage.classList.remove('pinging');
      NQ.audio.play('correct');
      NQ.toast(`Ping completado: ${AR.sim.placed.length} equipos, ${AR.sim.links.length} enlaces, ${ms} ms, 0% pérdida.`, { type: 'mission', icon: '📡' });
      setTimeout(() => { if (result) result.classList.add('hidden'); }, 2600);
    }, 1600);
  }

  function anchorSim() {
    const selected = AR.sim.placed.find(p => p.uid === AR.sim.selected);
    if (selected) AR.sim.marker = { gx: selected.gx, gy: selected.gy };
    else AR.sim.marker = { gx: 0, gy: 0 };
    renderSim();
    if (!NQ.state.arAnchored) {
      NQ.state.arAnchored = true;
      NQ.addXP(12, 'Marcador 3D anclado');
    } else {
      NQ.save({ rewards: false });
    }
    NQ.audio.play('correct');
    NQ.toast('Marcador virtual anclado sobre la superficie.', { type: 'mission', icon: '⌖' });
    renderMission();
  }

  function bindSim() {
    const stage = $('#simStage');
    if (!stage) return;
    stage.addEventListener('pointerdown', event => {
      if (event.target.closest('.sim-node') || event.target.closest('.sim-popover')) return;
      event.preventDefault();
      stage.setPointerCapture(event.pointerId);
      simPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (simPointers.size === 1) {
        simDrag = { id: event.pointerId, x: event.clientX, startAngle: AR.sim.angle, moved: false };
        stage.classList.add('dragging');
      } else if (simPointers.size === 2) {
        const pts = [...simPointers.values()];
        simPinch = { distance: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), zoom: AR.sim.zoom };
        simDrag = null;
      }
    });
    stage.addEventListener('pointermove', event => {
      if (!simPointers.has(event.pointerId)) return;
      simPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (simPointers.size >= 2 && simPinch) {
        const pts = [...simPointers.values()];
        const distance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        AR.sim.zoom = clamp(simPinch.zoom * (distance / Math.max(1, simPinch.distance)), 0.6, 1.9);
        renderSim();
        return;
      }
      if (!simDrag || simDrag.id !== event.pointerId) return;
      const delta = event.clientX - simDrag.x;
      if (Math.abs(delta) > 3) simDrag.moved = true;
      AR.sim.angle = simDrag.startAngle + delta * 0.45;
      renderSim();
    });
    const finishPointer = event => {
      const wasDrag = simDrag;
      simPointers.delete(event.pointerId);
      if (simPointers.size < 2) simPinch = null;
      if (simPointers.size === 0) {
        stage.classList.remove('dragging');
        if (wasDrag && !wasDrag.moved) placeAt(event.clientX, event.clientY);
        simDrag = null;
      }
    };
    stage.addEventListener('pointerup', finishPointer);
    stage.addEventListener('pointercancel', finishPointer);
    stage.addEventListener('wheel', event => {
      event.preventDefault();
      AR.sim.zoom = clamp(AR.sim.zoom + (event.deltaY > 0 ? -0.08 : 0.08), 0.6, 1.9);
      renderSim();
    }, { passive: false });
  }

  function setMode(mode, silent) {
    AR.mode = mode;
    $$('[data-ar-mode]').forEach(btn => {
      const active = btn.dataset.arMode === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    const cameraPanel = $('#arCameraPanel');
    const simPanel = $('#arSimPanel');
    if (cameraPanel) cameraPanel.classList.toggle('hidden', mode !== 'camera');
    if (simPanel) simPanel.classList.toggle('hidden', mode !== 'sim');
    const note = $('#arModeNote');
    if (note) note.textContent = mode === 'camera' ? 'Cámara real en tu laboratorio · permisos HTTPS / localhost' : 'Simulador 3D en el laboratorio · funciona en cualquier PC';
    if (mode === 'sim') {
      if (!AR.sim.placed.length) AR.sim.placed = demoPlacements();
      if (!AR.sim.links.length) AR.sim.links = demoLinks();
      renderSim();
    } else {
      AR.sim.connectMode = false;
      AR.sim.connectFrom = null;
      renderHoloPopover();
      applyHologram();
    }
    if (!silent) NQ.audio.play('whoosh');
  }

  /* ============================== DIAGNÓSTICO ============================== */
  function renderChallenge() {
    const host = $('#arChallenge');
    if (!host) return;
    const c = CASES[AR.diagCase % CASES.length];
    const solved = NQ.state.arFaults.includes(c.id);
    host.innerHTML = `
      <div class="panel-title"><span>Diagnóstico guiado</span><small>Caso ${AR.diagCase + 1} de ${CASES.length}</small></div>
      <b style="font-size:10px">${NQ.escapeHTML(c.title)}</b>
      <p>${NQ.escapeHTML(c.scenario)}</p>
      <div class="diag-options">
        ${c.options.map((opt, i) => `<label><input type="radio" name="arDiag" value="${i}"> ${NQ.escapeHTML(opt)}</label>`).join('')}
      </div>
      <div class="control-row" style="padding:0">
        <button class="btn primary small" id="diagCheck" type="button">Comprobar diagnóstico</button>
        <button class="mini-btn ${solved ? '' : 'hidden'}" id="diagNext" type="button">Siguiente caso →</button>
      </div>
      <div class="diag-msg ${solved ? 'ok' : ''}" id="diagMsg">${solved ? '✓ Caso resuelto. Puedes avanzar al siguiente.' : 'Selecciona la causa más probable.'}</div>`;
    const check = $('#diagCheck');
    const next = $('#diagNext');
    if (next) next.onclick = () => { AR.diagCase = (AR.diagCase + 1) % CASES.length; renderChallenge(); NQ.audio.play('click'); };
    if (!check) return;
    check.onclick = () => {
      const selected = host.querySelector('input[name="arDiag"]:checked');
      const msg = $('#diagMsg');
      if (!selected) {
        if (msg) { msg.className = 'diag-msg bad'; msg.textContent = 'Selecciona una opción antes de comprobar.'; }
        NQ.audio.play('error');
        return;
      }
      if (Number(selected.value) === c.answer) {
        host.querySelectorAll('input[name="arDiag"]').forEach(input => { input.disabled = true; });
        if (msg) { msg.className = 'diag-msg ok'; msg.textContent = `✓ Correcto. ${c.explain}`; }
        NQ.audio.play('correct');
        if (!NQ.state.arFaults.includes(c.id)) {
          NQ.state.arFaults.push(c.id);
          NQ.addXP(20, `Diagnóstico resuelto: ${c.id}`);
          NQ.toast('Diagnóstico correcto: +20 XP', { type: 'mission', icon: '🔧' });
        }
        if (next) next.classList.remove('hidden');
        renderMission();
      } else {
        if (msg) { msg.className = 'diag-msg bad'; msg.textContent = 'No es la causa principal. Revisa el síntoma y vuelve a intentarlo.'; }
        NQ.audio.play('error');
      }
    };
  }

  /* ============================== AYUDA / MODAL ============================== */
  function showHelp() {
    if (typeof NQ.openModal === 'function') {
      NQ.openModal(`
        <span class="eyebrow">AYUDA · REALIDAD AUMENTADA</span>
        <h2>Cámara en móvil y PC</h2>
        <ol>
          <li>Abre una terminal en la carpeta del proyecto y ejecuta <pre>python -m http.server 8000</pre></li>
          <li>Visita <code>http://localhost:8000</code> (o publica en HTTPS).</li>
          <li>Pulsa <strong>Activar cámara</strong> y acepta el permiso del navegador.</li>
          <li>En iPhone, el permiso aparece solo tras una acción del usuario. Si lo rechazaste, ve a Ajustes del sitio y restablece el permiso.</li>
          <li>Si no hay cámara o el permiso está bloqueado, el simulador 3D y la vista de respaldo siguen funcionando.</li>
        </ol>
        <p><strong>Simulador 3D:</strong> abre por defecto y funciona sin cámara. Toca un equipo para ver su nombre y función; toca sus componentes numerados para identificar cada parte del equipo.</p>
        <p><strong>Importante:</strong> abrir <code>index.html</code> con doble clic (<code>file://</code>) no permite la cámara por seguridad del navegador. El resto de la plataforma sí funciona.</p>
      `);
    } else {
      NQ.toast('Ejecuta: python -m http.server 8000 y abre localhost:8000', { type: 'info', icon: '📷', timeout: 6000 });
    }
  }

  /* ============================== INIT ============================== */
  function init() {
    renderDeviceList();
    renderInspector();
    renderHoloParts();
    renderPartsPanel();
    renderHoloPopover();
    renderMission();
    renderPalette();
    renderChallenge();
    updateCameraHelp();
    AR.sim.placed = demoPlacements();
    AR.sim.links = demoLinks();
    applyHologram();

    $$('[data-ar-mode]').forEach(btn => {
      btn.onclick = () => setMode(btn.dataset.arMode);
    });
    setMode(AR.mode === 'camera' ? 'camera' : 'sim', true);

    const start = $('#arStart');
    if (start) start.onclick = () => startCamera(AR.facing);
    const stop = $('#arStop');
    if (stop) stop.onclick = () => stopCamera(false);
    const switchCam = $('#arSwitchCam');
    if (switchCam) switchCam.onclick = () => {
      AR.facing = AR.facing === 'environment' ? 'user' : 'environment';
      const facing = $('#cameraFacing');
      if (facing) facing.textContent = AR.facing === 'environment' ? 'Trasera' : 'Frontal';
      if (AR.cameraLive) startCamera(AR.facing);
      else NQ.toast(`Cámara ${AR.facing === 'environment' ? 'trasera' : 'frontal'} seleccionada.`, { type: 'info', icon: '↔' });
    };
    const captureBtn = $('#arCapture');
    if (captureBtn) captureBtn.onclick = capture;
    const anchorBtn = $('#arAnchorBtn');
    if (anchorBtn) anchorBtn.onclick = toggleAnchor;
    const partsBtn = $('#arPartsBtn');
    if (partsBtn) partsBtn.onclick = () => toggleParts();

    const holoImg = $('#arHolImg');
    if (holoImg) {
      holoImg.addEventListener('load', layoutHoloParts);
      if (holoImg.complete) layoutHoloParts();
    }
    window.addEventListener('resize', layoutHoloParts);

    const scale = $('#arScale');
    if (scale) scale.oninput = () => { AR.holo.scale = Number(scale.value) / 100; applyHologram(); };
    const rotate = $('#arRotate');
    if (rotate) rotate.oninput = () => { AR.holo.rotate = Number(rotate.value); applyHologram(); };
    const opacity = $('#arOpacity');
    if (opacity) opacity.oninput = () => { AR.holo.opacity = Number(opacity.value) / 100; applyHologram(); };

    bindHologram();
    bindSim();

    const zoomIn = $('#simZoomIn');
    if (zoomIn) zoomIn.onclick = () => { AR.sim.zoom = clamp(AR.sim.zoom + 0.12, 0.6, 1.9); renderSim(); };
    const zoomOut = $('#simZoomOut');
    if (zoomOut) zoomOut.onclick = () => { AR.sim.zoom = clamp(AR.sim.zoom - 0.12, 0.6, 1.9); renderSim(); };
    const anchorSimBtn = $('#simAnchorBtn');
    if (anchorSimBtn) anchorSimBtn.onclick = anchorSim;
    const connectBtn = $('#simConnectBtn');
    if (connectBtn) connectBtn.onclick = () => toggleConnectMode();
    const pingBtn = $('#simPingBtn');
    if (pingBtn) pingBtn.onclick = pingNetwork;
    const reset = $('#simReset');
    if (reset) reset.onclick = resetSim;

    const actions = document.querySelector('#arSimPanel .sim-actions');
    if (actions && !document.getElementById('simRemove')) {
      const remove = document.createElement('button');
      remove.className = 'mini-btn';
      remove.id = 'simRemove';
      remove.type = 'button';
      remove.textContent = '⌫ Quitar';
      actions.prepend(remove);
      remove.onclick = removeSelected;
    }

    NQ.onPage('ar', () => {
      renderDeviceList();
      renderInspector();
      renderHoloParts();
      renderPartsPanel();
      renderHoloPopover();
      renderMission();
      renderChallenge();
      updateCameraHelp();
      renderSim();
      applyHologram();
      if (AR.mode === 'sim') renderSim();
      else renderHoloPopover();
    });

    NQ.on('state', () => {
      if (document.body.dataset.page === 'ar') {
        renderDeviceList();
        renderMission();
      }
    });

    NQ.on('route', event => {
      if (event.detail.page !== 'ar') stopCamera(true);
    });

    window.addEventListener('beforeunload', () => stopCamera(true));
  }

  NQ.ar = { init, setMode, startCamera, stopCamera, select: setSelected, AR, renderSim, placeAt, selectPart, toggleParts, renderHoloParts, renderSimPopover, renderHoloPopover };
  NQ.initAR = init;
})();
