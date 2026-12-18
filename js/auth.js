/* =========================================================================
   NetQuest V2 · auth.js
   Inicio de sesión con Firebase Authentication y sincronización del
   progreso con Firestore. Si Firebase no está configurado, la aplicación
   sigue funcionando en modo invitado con el progreso local de core.js.
   ========================================================================= */
(function () {
  'use strict';

  const NQ = window.NQ;
  if (!NQ) {
    console.warn('[NetQuest] auth.js necesita que core.js esté cargado primero.');
    return;
  }

  const CFG = window.NETQUEST_FIREBASE_CONFIG || {};
  const REQUIRED_KEYS = ['apiKey', 'authDomain', 'projectId', 'appId'];
  const PLACEHOLDER = /(PEGA|TU_|tu-proyecto|xxxxxxxx|000000000000)/i;
  const SDK_VERSION = '10.12.5';
  const SDK_BASE = `https://www.gstatic.com/firebasejs/${SDK_VERSION}/`;

  const CONFIGURED = window.NETQUEST_FIREBASE_ENABLED !== false &&
    REQUIRED_KEYS.every(key => typeof CFG[key] === 'string' && CFG[key].trim() && !PLACEHOLDER.test(CFG[key]));

  const ERRORS = {
    'auth/invalid-email': 'El correo no tiene un formato válido.',
    'auth/user-disabled': 'Esta cuenta está deshabilitada.',
    'auth/user-not-found': 'No existe una cuenta con ese correo.',
    'auth/wrong-password': 'La contraseña no es correcta.',
    'auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'auth/invalid-login-credentials': 'Correo o contraseña incorrectos.',
    'auth/email-already-in-use': 'Ese correo ya tiene una cuenta. Inicia sesión.',
    'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
    'auth/too-many-requests': 'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
    'auth/network-request-failed': 'Sin conexión. Revisa tu red e inténtalo de nuevo.',
    'auth/popup-closed-by-user': 'Cerraste la ventana de Google antes de completar el acceso.',
    'auth/cancelled-popup-request': 'La ventana de Google se cerró antes de completar el acceso.',
    'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes o usa correo y contraseña.',
    'auth/unauthorized-domain': 'Este dominio no está autorizado en Firebase. Agrega localhost o tu dominio en Authentication > Settings > Authorized domains.',
    'auth/operation-not-allowed': 'El proveedor de acceso no está habilitado en Firebase.',
    'auth/account-exists-with-different-credential': 'Ese correo ya usa otro método de acceso.',
    'auth/requires-recent-login': 'Por seguridad, vuelve a iniciar sesión y repite la operación.',
    'permission-denied': 'No tienes permiso para guardar el progreso. Revisa las reglas de Firestore.',
    'unavailable': 'No se pudo conectar con el servidor. Se reintentará cuando vuelva la conexión.'
  };

  const S = {
    configured: CONFIGURED,
    ready: false,
    loading: CONFIGURED,
    loadError: '',
    error: '',
    user: null,
    auth: null,
    db: null,
    sync: CONFIGURED ? 'idle' : 'local',
    busy: false,
    suppress: false,
    syncing: false,
    queued: false,
    timer: 0,
    sdkPromise: null
  };

  const el = {};
  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));

  /* ============================== UTILIDADES ============================== */
  function toast(message, options) {
    if (typeof NQ.toast === 'function') NQ.toast(message, options || {});
  }

  function play(name) {
    if (NQ.audio && typeof NQ.audio.play === 'function') NQ.audio.play(name);
  }

  function initialOf(value) {
    const text = String(value || 'N').trim();
    return (text.charAt(0) || 'N').toUpperCase();
  }

  function firstNameOf(value) {
    const text = String(value || '').trim();
    return text ? text.split(/\s+/)[0] : 'Cuenta';
  }

  function errorText(error) {
    if (!error) return 'Ocurrió un error. Inténtalo de nuevo.';
    const code = String(error.code || '');
    if (ERRORS[code]) return ERRORS[code];
    const message = String(error.message || '');
    if (message === 'Firebase no está configurado.') return message;
    if (/permission-denied/i.test(message)) return ERRORS['permission-denied'];
    if (/network|offline|unavailable/i.test(message)) return ERRORS['auth/network-request-failed'];
    return message || 'Ocurrió un error. Inténtalo de nuevo.';
  }

  function toggle(node, show) {
    if (!node) return;
    node.classList.toggle('hidden', !show);
  }

  /* ============================== ESTADO DE LA CUENTA ============================== */
  function statusLabel() {
    if (!S.user) {
      if (S.loadError) return 'Sin conexión';
      if (S.loading) return 'Conectando…';
      return S.configured ? 'Modo invitado' : 'Modo local';
    }
    if (S.sync === 'saving') return 'Sincronizando…';
    if (S.sync === 'error') return 'Sin conexión';
    if (S.sync === 'synced') return 'Sincronizado';
    if (S.sync === 'loading') return 'Cargando…';
    return 'Conectado';
  }

  function syncKind() {
    if (S.sync === 'saving' || S.sync === 'loading') return 'saving';
    if (S.sync === 'error') return 'error';
    if (S.sync === 'synced') return 'synced';
    return '';
  }

  function hintText() {
    if (!S.configured) {
      return 'Firebase aún no está configurado. El progreso se guarda solo en este dispositivo. Completa js/firebase-config.js para activar el login.';
    }
    if (S.loadError) return S.loadError;
    if (S.error) return S.error;
    if (S.user) {
      if (S.sync === 'saving') return 'Guardando los últimos cambios en la nube…';
      return 'Tu progreso se guarda en la nube y también en este dispositivo.';
    }
    return 'Inicia sesión para guardar tu avance en la nube y continuar en otro dispositivo.';
  }

  function renderConfigNote() {
    if (!el.authConfigNote) return;
    if (!S.configured) {
      el.authConfigNote.innerHTML = '<b>Firebase no está configurado.</b><span>Abre <code>js/firebase-config.js</code>, pega los datos de tu proyecto y recarga. Mientras tanto puedes usar el modo invitado.</span>';
      el.authConfigNote.classList.remove('hidden');
      return;
    }
    if (S.loadError) {
      el.authConfigNote.innerHTML = '<b>No se pudo conectar con Firebase.</b><span></span>';
      const span = el.authConfigNote.querySelector('span');
      if (span) span.textContent = S.loadError;
      el.authConfigNote.classList.remove('hidden');
      return;
    }
    el.authConfigNote.classList.add('hidden');
  }

  function render() {
    const user = S.user;
    const displayName = user ? (user.displayName || NQ.state.name || user.email || 'Estudiante') : 'Invitado';
    const email = user ? (user.email || '') : '';
    const avatar = initialOf(displayName);

    if (el.authAvatar) el.authAvatar.textContent = user ? avatar : '?';
    if (el.authChipName) el.authChipName.textContent = user ? firstNameOf(displayName) : 'Iniciar sesión';
    if (el.authBtn) {
      el.authBtn.classList.toggle('is-user', !!user);
      el.authBtn.title = user ? `${displayName}${email ? ' · ' + email : ''}` : 'Iniciar sesión o crear cuenta';
      el.authBtn.setAttribute('aria-label', user ? `Cuenta de ${displayName}` : 'Iniciar sesión');
    }
    if (el.authDot) {
      el.authDot.className = 'auth-dot ' + syncKind();
      el.authDot.style.display = user ? '' : 'none';
    }

    if (el.accountStatus) el.accountStatus.textContent = statusLabel();
    if (el.accountAvatar) el.accountAvatar.textContent = user ? avatar : '?';
    if (el.accountName) el.accountName.textContent = user ? displayName : 'Invitado';
    if (el.accountEmail) el.accountEmail.textContent = user ? email : 'Tu progreso se guarda en este dispositivo.';
    toggle(el.accountLoginBtn, !user);
    toggle(el.accountLogoutBtn, !!user);
    toggle(el.accountSyncBtn, !!user);
    if (el.accountSyncBtn) el.accountSyncBtn.disabled = !!S.syncing;
    if (el.accountHint) {
      el.accountHint.textContent = hintText();
      el.accountHint.classList.toggle('error', !!S.error || !!S.loadError);
    }

    renderConfigNote();

    const disabled = !S.configured || !!S.loadError;
    [el.loginSubmit, el.registerSubmit, el.googleBtn, el.forgotBtn].forEach(button => {
      if (button) button.disabled = disabled || S.busy;
    });
    if (el.accountSyncBtn) el.accountSyncBtn.disabled = disabled || S.syncing || !user;
  }

  /* ============================== MENSAJES / BOTONES ============================== */
  function clearMessage() {
    if (!el.authMessage) return;
    el.authMessage.textContent = '';
    el.authMessage.className = 'auth-message hidden';
  }

  function showMessage(text, kind) {
    if (!el.authMessage) return;
    el.authMessage.textContent = text;
    el.authMessage.className = 'auth-message ' + (kind || 'info');
  }

  function setBusy(button, busy, label) {
    if (!button) return;
    if (busy) {
      if (!button.dataset.originalLabel) button.dataset.originalLabel = button.textContent;
      button.textContent = label;
      button.disabled = true;
    } else {
      if (button.dataset.originalLabel) {
        button.textContent = button.dataset.originalLabel;
        delete button.dataset.originalLabel;
      }
      button.disabled = false;
    }
  }

  async function runAction(button, label, action) {
    clearMessage();
    S.busy = true;
    setBusy(button, true, label);
    render();
    try {
      await action();
    } catch (error) {
      showMessage(errorText(error), 'error');
      play('error');
      console.warn('[NetQuest] Error de autenticación', error);
    } finally {
      S.busy = false;
      setBusy(button, false);
      render();
    }
  }

  /* ============================== MODAL ============================== */
  function setTab(tab) {
    const target = tab === 'register' ? 'register' : 'login';
    $$('[data-auth-tab]').forEach(button => {
      const active = button.dataset.authTab === target;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
    });
    toggle(el.loginForm, target === 'login');
    toggle(el.registerForm, target === 'register');
    if (el.authTitle) el.authTitle.textContent = target === 'login' ? 'Inicia sesión' : 'Crea tu cuenta';
    if (el.authSubtitle) {
      el.authSubtitle.textContent = target === 'login'
        ? 'Sincroniza tu XP, lecciones e insignias en todos tus dispositivos.'
        : 'Guarda tu avance y continúa en otro dispositivo cuando quieras.';
    }
    clearMessage();
  }

  function openAuth(tab) {
    if (S.user) {
      NQ.go('profile');
      return;
    }
    setTab(tab || 'login');
    clearMessage();
    if (!el.authModal) return;
    if (typeof el.authModal.showModal === 'function') {
      if (!el.authModal.open) el.authModal.showModal();
    } else {
      el.authModal.setAttribute('open', '');
    }
    if (el.authCard) el.authCard.scrollTop = 0;
    setTimeout(() => {
      const input = tab === 'register' ? el.registerName : el.loginEmail;
      if (input) input.focus({ preventScroll: true });
    }, 60);
  }

  function closeAuth() {
    if (!el.authModal) return;
    if (typeof el.authModal.close === 'function' && el.authModal.open) el.authModal.close();
    else el.authModal.removeAttribute('open');
    if (el.loginPassword) el.loginPassword.value = '';
    if (el.registerPassword) el.registerPassword.value = '';
    if (el.registerConfirm) el.registerConfirm.value = '';
  }

  /* ============================== FIREBASE SDK ============================== */
  function loadScript(file) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SDK_BASE + file;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`No se pudo cargar ${file}. Revisa tu conexión a Internet.`));
      document.head.appendChild(script);
    });
  }

  function loadFirebase() {
    if (window.firebase && window.firebase.auth) return Promise.resolve();
    if (S.sdkPromise) return S.sdkPromise;
    S.sdkPromise = loadScript('firebase-app-compat.js')
      .then(() => loadScript('firebase-auth-compat.js'))
      .then(() => loadScript('firebase-firestore-compat.js'));
    return S.sdkPromise;
  }

  function initFirebase() {
    try {
      if (!window.firebase || !window.firebase.auth) throw new Error('El SDK de Firebase no está disponible.');
      if (!window.firebase.apps.length) window.firebase.initializeApp(CFG);
      S.auth = window.firebase.auth();
      S.db = window.firebase.firestore();
      S.auth.setPersistence(window.firebase.auth.Auth.Persistence.LOCAL).catch(() => {});
      S.auth.onAuthStateChanged(handleUser);
      S.auth.getRedirectResult().then(result => {
        if (result && result.user) toast('Sesión iniciada con Google.', { type: 'mission', icon: '🔐' });
      }).catch(error => showMessage(errorText(error), 'error'));
      S.loading = false;
      S.ready = true;
      render();
    } catch (error) {
      S.loading = false;
      S.loadError = errorText(error) || 'No se pudo inicializar Firebase. Revisa js/firebase-config.js.';
      render();
      console.warn('[NetQuest] Firebase no se pudo inicializar', error);
    }
  }

  /* ============================== SINCRONIZACIÓN ============================== */
  function cleanState(state) {
    const copy = JSON.parse(JSON.stringify(state));
    delete copy.exportedAt;
    return copy;
  }

  function mergeStates(local, remote) {
    const merged = Object.assign({}, local, remote);

    const numbers = ['xp', 'bestQuiz', 'lastQuiz', 'quizAttempts', 'simPlacements', 'vrFlows', 'streakCount'];
    numbers.forEach(key => {
      merged[key] = Math.max(Number(local[key]) || 0, Number(remote[key]) || 0);
    });

    const arrays = ['completedLessons', 'watchedVideos', 'badges', 'missions', 'seenDevices', 'arFaults', 'simulatorPlaced', 'pois', 'vrFlowScenes', 'museumScenes'];
    arrays.forEach(key => {
      const a = Array.isArray(local[key]) ? local[key] : [];
      const b = Array.isArray(remote[key]) ? remote[key] : [];
      merged[key] = Array.from(new Set([...a, ...b]));
    });

    ['dailyDone', 'cameraUsed', 'arAnchored', 'migratedFromV1'].forEach(key => {
      merged[key] = !!(local[key] || remote[key]);
    });

    ['streakDate', 'dailyDate'].forEach(key => {
      const values = [local[key], remote[key]].filter(Boolean).sort();
      merged[key] = values.length ? values[values.length - 1] : '';
    });

    const localName = String(local.name || '').trim();
    const remoteName = String(remote.name || '').trim();
    merged.name = (localName && localName !== 'Estudiante NetQuest')
      ? localName
      : (remoteName || localName || 'Estudiante NetQuest');

    ['audio', 'theme', 'lastPage'].forEach(key => {
      if (local[key] !== undefined) merged[key] = local[key];
    });

    merged.version = Math.max(Number(local.version) || 2, Number(remote.version) || 2);
    merged.createdAt = Math.min(Number(local.createdAt) || Date.now(), Number(remote.createdAt) || Date.now());
    merged.updatedAt = Date.now();
    return merged;
  }

  async function hydrateFromCloud(user) {
    if (!S.db) {
      S.sync = 'error';
      S.error = 'Firestore no está disponible. El progreso se guarda solo en este dispositivo.';
      render();
      return;
    }

    S.suppress = true;
    try {
      const snapshot = await S.db.collection('progress').doc(user.uid).get();
      if (snapshot.exists) {
        const payload = snapshot.data() || {};
        const remote = payload.state && typeof payload.state === 'object' ? payload.state : payload;
        const merged = mergeStates(NQ.state, remote);
        if (user.displayName) merged.name = user.displayName;
        else if ((!merged.name || merged.name === 'Estudiante NetQuest') && user.email) merged.name = user.email.split('@')[0];
        Object.assign(NQ.state, merged);
      } else if (user.displayName) {
        NQ.state.name = user.displayName;
      }

      NQ.save({ rewards: false });
      NQ.updateChrome();
      NQ.emit('state', { state: NQ.state });
      NQ.bootstrapRewards();
      await syncNow(true);
      S.sync = 'synced';
      S.error = '';
      render();
      toast('Progreso sincronizado con tu cuenta.', { type: 'mission', icon: '☁️' });
    } catch (error) {
      S.sync = 'error';
      S.error = errorText(error);
      render();
      toast('No se pudo cargar el progreso en la nube. Sigues en modo local.', { type: 'error', icon: '⚠️' });
      console.warn('[NetQuest] Error al cargar el progreso', error);
    } finally {
      S.suppress = false;
    }
  }

  async function syncNow(force) {
    if (!S.user || !S.db) return;
    if (S.suppress && !force) return;
    if (S.syncing) {
      S.queued = true;
      return;
    }

    S.syncing = true;
    S.sync = 'saving';
    render();

    try {
      const user = S.user;
      await S.db.collection('progress').doc(user.uid).set({
        state: cleanState(NQ.state),
        name: NQ.state.name || user.displayName || '',
        email: user.email || '',
        updatedAt: window.firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });

      await S.db.collection('users').doc(user.uid).set({
        name: NQ.state.name || user.displayName || '',
        email: user.email || '',
        role: 'estudiante',
        lastLogin: window.firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });

      S.sync = 'synced';
      S.error = '';
    } catch (error) {
      S.sync = 'error';
      S.error = errorText(error);
      console.warn('[NetQuest] No se pudo sincronizar el progreso', error);
    } finally {
      S.syncing = false;
      render();
      if (S.queued) {
        S.queued = false;
        scheduleSync();
      }
    }
  }

  function scheduleSync() {
    if (!S.user || !S.db || S.suppress) return;
    clearTimeout(S.timer);
    S.timer = setTimeout(() => syncNow(), 1100);
  }

  function handleUser(user) {
    S.user = user || null;
    S.ready = true;
    S.loading = false;
    if (S.user) {
      S.sync = 'loading';
      render();
      hydrateFromCloud(S.user);
    } else {
      S.sync = S.configured ? 'guest' : 'local';
      S.error = '';
      render();
    }
  }

  /* ============================== ACCIONES ============================== */
  async function signIn(email, password) {
    if (!S.auth) throw new Error('Firebase no está configurado.');
    await S.auth.signInWithEmailAndPassword(email, password);
  }

  async function signUp(name, email, password) {
    if (!S.auth) throw new Error('Firebase no está configurado.');
    const credential = await S.auth.createUserWithEmailAndPassword(email, password);
    if (credential.user && credential.user.updateProfile) {
      await credential.user.updateProfile({ displayName: name });
    }
    NQ.state.name = name;
    if (S.db) {
      try {
        await S.db.collection('users').doc(credential.user.uid).set({
          name,
          email,
          role: 'estudiante',
          createdAt: window.firebase.firestore.FieldValue.serverTimestamp(),
          lastLogin: window.firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
      } catch (error) {
        console.warn('[NetQuest] No se pudo crear el perfil en Firestore', error);
      }
    }
    NQ.save({ rewards: false });
  }

  async function signInGoogle() {
    if (!S.auth) throw new Error('Firebase no está configurado.');
    const provider = new window.firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await S.auth.signInWithPopup(provider);
    } catch (error) {
      if (error && error.code === 'auth/popup-blocked') {
        await S.auth.signInWithRedirect(provider);
        return;
      }
      throw error;
    }
  }

  async function resetPassword(email) {
    if (!S.auth) throw new Error('Firebase no está configurado.');
    await S.auth.sendPasswordResetEmail(email);
  }

  async function doLogout() {
    if (!S.auth) return;
    await S.auth.signOut();
    S.user = null;
    S.sync = S.configured ? 'guest' : 'local';
    render();
    toast('Sesión cerrada. Tu progreso local se conserva.', { type: 'info', icon: '👋' });
  }

  /* ============================== EVENTOS ============================== */
  function submitLogin(event) {
    event.preventDefault();
    const email = (el.loginEmail && el.loginEmail.value || '').trim();
    const password = el.loginPassword && el.loginPassword.value || '';
    if (!email || !password) {
      showMessage('Escribe tu correo y tu contraseña.', 'info');
      return;
    }
    runAction(el.loginSubmit, 'Entrando…', async () => {
      await signIn(email, password);
      closeAuth();
      play('correct');
      toast('Sesión iniciada. Sincronizando tu progreso…', { type: 'mission', icon: '🔐' });
    });
  }

  function submitRegister(event) {
    event.preventDefault();
    const name = (el.registerName && el.registerName.value || '').trim().slice(0, 40);
    const email = (el.registerEmail && el.registerEmail.value || '').trim();
    const password = el.registerPassword && el.registerPassword.value || '';
    const confirm = el.registerConfirm && el.registerConfirm.value || '';

    if (!name) {
      showMessage('Escribe el nombre con el que quieres aparecer.', 'info');
      if (el.registerName) el.registerName.focus();
      return;
    }
    if (!email || !email.includes('@')) {
      showMessage('Escribe un correo electrónico válido.', 'info');
      if (el.registerEmail) el.registerEmail.focus();
      return;
    }
    if (password.length < 6) {
      showMessage('La contraseña debe tener al menos 6 caracteres.', 'info');
      if (el.registerPassword) el.registerPassword.focus();
      return;
    }
    if (password !== confirm) {
      showMessage('Las dos contraseñas no coinciden.', 'info');
      if (el.registerConfirm) el.registerConfirm.focus();
      return;
    }

    runAction(el.registerSubmit, 'Creando cuenta…', async () => {
      await signUp(name, email, password);
      closeAuth();
      play('levelup');
      toast('Cuenta creada. Tu progreso se sincronizará automáticamente.', { type: 'mission', icon: '🎉' });
    });
  }

  function bindUI() {
    if (el.authBtn) {
      el.authBtn.addEventListener('click', () => {
        if (S.user) NQ.go('profile');
        else openAuth('login');
      });
    }
    if (el.accountLoginBtn) el.accountLoginBtn.addEventListener('click', () => openAuth('login'));

    if (el.authClose) el.authClose.addEventListener('click', closeAuth);
    if (el.guestBtn) el.guestBtn.addEventListener('click', () => {
      closeAuth();
      toast(S.configured
        ? 'Modo invitado. Puedes crear una cuenta cuando quieras.'
        : 'Modo local. Firebase aún no está configurado.', { type: 'info', icon: '👤' });
    });

    if (el.authModal) {
      el.authModal.addEventListener('click', event => {
        if (event.target === el.authModal) closeAuth();
      });
    }

    $$('[data-auth-tab]').forEach(button => {
      button.addEventListener('click', () => setTab(button.dataset.authTab));
    });

    if (el.loginForm) el.loginForm.addEventListener('submit', submitLogin);
    if (el.registerForm) el.registerForm.addEventListener('submit', submitRegister);

    if (el.forgotBtn) {
      el.forgotBtn.addEventListener('click', () => {
        const email = (el.loginEmail && el.loginEmail.value || '').trim();
        if (!email) {
          showMessage('Escribe tu correo arriba y vuelve a pulsar “¿Olvidaste tu contraseña?”.', 'info');
          if (el.loginEmail) el.loginEmail.focus();
          return;
        }
        runAction(el.forgotBtn, 'Enviando…', async () => {
          await resetPassword(email);
          showMessage('Te enviamos un enlace para restablecer la contraseña. Revisa tu correo y la carpeta de spam.', 'success');
        });
      });
    }

    if (el.googleBtn) {
      el.googleBtn.addEventListener('click', () => {
        runAction(el.googleBtn, 'Conectando…', async () => {
          await signInGoogle();
          closeAuth();
          play('correct');
          toast('Sesión iniciada con Google.', { type: 'mission', icon: '🔐' });
        });
      });
    }

    if (el.accountLogoutBtn) {
      el.accountLogoutBtn.addEventListener('click', () => {
        runAction(el.accountLogoutBtn, 'Saliendo…', doLogout);
      });
    }

    if (el.accountSyncBtn) {
      el.accountSyncBtn.addEventListener('click', () => {
        runAction(el.accountSyncBtn, 'Guardando…', async () => {
          await syncNow(true);
          if (S.sync === 'synced') toast('Progreso sincronizado.', { type: 'mission', icon: '☁️' });
          else if (S.error) showMessage(S.error, 'error');
        });
      });
    }

    NQ.on('save', () => {
      if (S.user && !S.suppress) scheduleSync();
    });
    NQ.on('state', render);
    NQ.on('route', render);

    window.addEventListener('online', () => {
      if (S.user) scheduleSync();
    });
    window.addEventListener('offline', () => {
      if (S.user) {
        S.sync = 'error';
        S.error = 'Sin conexión. Los cambios se sincronizarán cuando vuelvas a estar en línea.';
        render();
      }
    });
  }

  function cacheElements() {
    el.authBtn = $('#authBtn');
    el.authAvatar = $('#authAvatar');
    el.authChipName = $('#authChipName');
    el.authDot = $('#authDot');

    el.authModal = $('#authModal');
    el.authCard = $('.auth-card');
    el.authClose = $('#authClose');
    el.authTitle = $('#authTitle');
    el.authSubtitle = $('#authSubtitle');
    el.authMessage = $('#authMessage');
    el.authConfigNote = $('#authConfigNote');
    el.loginForm = $('#loginForm');
    el.loginEmail = $('#loginEmail');
    el.loginPassword = $('#loginPassword');
    el.loginRemember = $('#loginRemember');
    el.loginSubmit = $('#loginSubmit');
    el.forgotBtn = $('#forgotBtn');
    el.registerForm = $('#registerForm');
    el.registerName = $('#registerName');
    el.registerEmail = $('#registerEmail');
    el.registerPassword = $('#registerPassword');
    el.registerConfirm = $('#registerConfirm');
    el.registerSubmit = $('#registerSubmit');
    el.googleBtn = $('#googleBtn');
    el.guestBtn = $('#guestBtn');

    el.accountStatus = $('#accountStatus');
    el.accountAvatar = $('#accountAvatar');
    el.accountName = $('#accountName');
    el.accountEmail = $('#accountEmail');
    el.accountLoginBtn = $('#accountLoginBtn');
    el.accountLogoutBtn = $('#accountLogoutBtn');
    el.accountSyncBtn = $('#accountSyncBtn');
    el.accountHint = $('#accountHint');
  }

  function init() {
    cacheElements();
    if (!el.authBtn && !el.authModal && !el.accountStatus) return;
    bindUI();
    render();

    if (!S.configured) {
      S.loading = false;
      S.ready = true;
      return;
    }

    loadFirebase().then(initFirebase).catch(error => {
      S.loading = false;
      S.loadError = errorText(error) || 'No se pudo cargar Firebase. Revisa tu conexión a Internet.';
      render();
      console.warn('[NetQuest] Error al cargar el SDK de Firebase', error);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  window.NQAuth = {
    open: openAuth,
    close: closeAuth,
    logout: doLogout,
    sync: () => syncNow(true),
    get user() { return S.user; },
    get configured() { return S.configured; }
  };
})();
