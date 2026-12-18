# NetQuest VR/AR

Sitio web educativo interactivo para el aprendizaje de los fundamentos de redes de computadoras, con gamificación, realidad aumentada y un museo virtual de la Facultad de Informática y Electrónica.

Proyecto de aula de la asignatura **Tecnología y Diseño Multimedia**
Carrera de Tecnologías de la Información · Facultad de Informática y Electrónica
Escuela Superior Politécnica de Chimborazo · Periodo septiembre 2026 – febrero 2027

---

## Qué incluye

El sitio se organiza en siete vistas que comparten un mismo estado de progreso.

| Vista | Contenido |
|---|---|
| **Inicio** | Resumen de progreso, acceso a las cuatro experiencias y sugerencia del siguiente paso |
| **Lecciones y video** | Cuatro módulos sobre redes y el modelo OSI, en tres modos: explicador interactivo, video del tema y archivo local |
| **Quiz de redes** | Diez preguntas con comprobación inmediata, explicación técnica y pantalla de revisión |
| **Laboratorio RA** | Nueve equipos de red con ficha técnica, cámara con superposición, simulador tridimensional y tres casos de diagnóstico |
| **Museo Virtual FIE** | Cuatro escenas navegables, veinticinco puntos de interés, guía y simulación del recorrido de un paquete |
| **Zona gamificada** | Reto diario, racha de días consecutivos, ocho misiones y nueve insignias |
| **Mi perfil** | Nivel, puntos, progreso por módulo, exportación e importación del avance |

## Cómo ejecutarlo

El sitio **no funciona abriendo `index.html` con doble clic**: el protocolo de archivo local impide cargar el archivo de créditos y bloquea el acceso a la cámara. Hace falta un servidor estático.

```bash
# desde la carpeta del proyecto
python -m http.server 8000
```

Después abre `http://localhost:8000` en el navegador. En `localhost` el navegador considera el contexto como seguro, de modo que la cámara funciona sin certificado.

## Requisitos

- Navegador moderno con soporte de JavaScript ES6, transformaciones 3D de CSS y `localStorage`
- Ancho de pantalla desde 380 píxeles
- HTTPS o `localhost` si se quiere usar la cámara del Laboratorio RA; sin ella, el simulador tridimensional cubre la misma actividad
- Conexión a internet solo para la carga inicial

## Estructura

```
index.html              Documento principal con las siete vistas
css/styles.css          Sistema de diseño: variables de tema, retícula y componentes
css/extra.css           Componentes de RA, Museo Virtual, quiz y gamificación
js/data.js              Catálogo de contenido: módulos, preguntas, equipos y escenas
js/core.js              Estado, persistencia, niveles, insignias y misiones
js/app.js               Enrutado de vistas, tema, perfil y créditos
js/media.js             Reproductor en tres modos
js/audio.js             Efectos de sonido y síntesis de voz
js/quiz.js              Cuestionario
js/laboratorio-ra.js    Realidad aumentada: cámara, simulador y diagnóstico
js/vr-gamificacion.js   Museo Virtual FIE
js/game.js              Reto diario, racha y misiones
js/auth.js              Módulo de cuentas en la nube (desactivado)
js/firebase-config.js   Configuración del módulo de cuentas
assets/                 Fotografías, efectos de sonido y videos
```

## Módulo de cuentas

El proyecto incluye un módulo de autenticación y sincronización en la nube que **está desactivado**. El indicador `NETQUEST_FIREBASE_ENABLED` de `js/firebase-config.js` se mantiene en `false`, por lo que la aplicación funciona de forma íntegramente local y no realiza ninguna petición a servicios externos.

Se mantiene apagado por tres razones: introduciría una dependencia de terceros, el sitio pasaría a recoger datos personales que hoy no solicita, y la evaluación de usabilidad se realizó sobre el flujo sin autenticación.

## Tecnologías

HTML5, CSS3 y JavaScript ES6+, sin frameworks ni bibliotecas de terceros. La persistencia del progreso se resuelve con `localStorage` bajo una única clave.

## Editar el contenido

Todo el contenido educativo reside en `js/data.js` como estructuras de datos. Se pueden añadir lecciones, preguntas del cuestionario, equipos de red, escenas del museo o misiones editando únicamente ese archivo, sin tocar la lógica del sitio.

## Créditos

Diez de las once fotografías proceden de Wikimedia Commons bajo licencias Creative Commons; su autoría se declara en `assets/creditos_imagenes.json` y se muestra en la interfaz junto a cada imagen. La fotografía de la fachada procede del sitio oficial de la Facultad de Informática y Electrónica. Los efectos de sonido y los cuatro videos explicativos son producción propia del equipo.

