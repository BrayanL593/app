/* =========================================================================
   NetQuest V2 · firebase-config.js
   -------------------------------------------------------------------------
   Pega aquí la configuración de tu proyecto de Firebase.

   Cómo obtenerla:
   1. Entra a https://console.firebase.google.com/
   2. Crea un proyecto (o abre el que ya tengas).
   3. Añade una aplicación web con el icono </>.
   4. Copia el objeto firebaseConfig que te muestra Firebase y reemplaza
      los valores de abajo.
   5. En Authentication habilita Correo/contraseña y, si quieres, Google.
   6. Crea una base de datos Firestore y publica las reglas de
      firestore.rules.
   7. Abre el sitio con localhost o HTTPS y prueba crear una cuenta.

   IMPORTANTE:
   - Estos datos son públicos por diseño en Firebase. La seguridad real
     está en las reglas de Firestore y en las restricciones de la API key.
   - Si dejas los valores de ejemplo, el sitio seguirá funcionando en modo
     invitado con el progreso local de siempre.
   ========================================================================= */
window.NETQUEST_FIREBASE_CONFIG = {
  apiKey: "PEGA_AQUI_TU_API_KEY",
  authDomain: "tu-proyecto.firebaseapp.com",
  projectId: "tu-proyecto",
  storageBucket: "tu-proyecto.appspot.com",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:xxxxxxxxxxxxxxxx"
};

/* Cambia a false si quieres desactivar Firebase sin borrar la configuración. */
window.NETQUEST_FIREBASE_ENABLED = false;
