/* =========================================================================
   NetQuest V2 · data.js
   Datos educativos, dispositivos, misiones e insignias.
   Todas las fotografías son archivos reales de /assets/img.
   ========================================================================= */
(function () {
  'use strict';

  const IMG = 'assets/img/';
  const VID = 'assets/video/';

  /* Respaldo local de los créditos. La app intenta leer
     assets/creditos_imagenes.json; si se abre con file:// y el fetch falla,
     este objeto garantiza que la atribución siga visible. */
  const CREDITS_FALLBACK = {
    'hero-datacenter.jpg': { title: 'CyrusOne Carrollton · Interior', artist: 'CyrusOne Inc.', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:CyrusOne_Carrollton_-_Interior.jpg' },
    'router.jpg': { title: 'Cisco 2800 series router', artist: 'Robert', license: 'CC BY 2.0', page: 'https://commons.wikimedia.org/wiki/File:Cisco_2800_series_router_(1).jpg' },
    'switch.jpg': { title: 'AMDExtravaLANzaToronto9', artist: 'Raysonho @ Open Grid Scheduler', license: 'CC0', page: 'https://commons.wikimedia.org/wiki/File:AMDExtravaLANzaToronto9.jpg' },
    'firewall.jpg': { title: 'Cisco ASA 5510', artist: 'ShakataGaNai', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Cisco_ASA_5510.jpg' },
    'server.jpg': { title: 'NOIRLab HQ Server Racks', artist: 'NOIRLab/NSF/AURA/T. Slovinský', license: 'CC BY 4.0', page: 'https://commons.wikimedia.org/wiki/File:NOIRLab_HQ_Server_Racks_(6V6A0402-CC).jpg' },
    'accesspoint.jpg': { title: 'TP-Link outdoor Wi-Fi access point', artist: 'Alhmodeus', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:TP-Link_outdoor_Wi-Fi_access_point_20140703.jpg' },
    'datacenter.jpg': { title: 'CERN Data Centre', artist: 'Hugovanmeijeren', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Cern_datacenter.jpg' },
    'patchpanel.jpg': { title: 'Cable closet', artist: 'Dominio público', license: 'Public domain', page: 'https://commons.wikimedia.org/wiki/File:Cable_closet_bh.jpg' },
    'rj45.jpg': { title: 'Patch cable with RJ45 connector', artist: 'www.heimnetzwerke.net', license: 'CC BY 4.0', page: 'https://commons.wikimedia.org/wiki/File:Patch_cable_with_RJ45_connector.jpg' },
    'nic.jpg': { title: 'Computer network card', artist: 'Shixart1985', license: 'CC BY 2.0', page: 'https://commons.wikimedia.org/wiki/File:Computer_network_card_resting_on_a_textured_black_surface_with_clear_connections_visible_for_integration_and_functionality.jpg' },
    'museo-fachada.jpg': { title: 'Fachada FIE ESPOCH', artist: 'FIE ESPOCH', license: 'Sitio oficial', page: 'https://fie.espoch.edu.ec/', source: 'fie.espoch.edu.ec' }
  };

  const DEVICES = [
    {
      id: 'router', name: 'Router', short: 'Enrutador', type: 'Capa 3 · Red', photo: 'router.jpg',
      color: '#38bdf8',
      desc: 'Interconecta redes diferentes y elige la mejor ruta para cada paquete IP. Es la puerta de salida de la LAN hacia Internet.',
      fn: 'Encaminar paquetes entre redes.', use: 'Conectar la LAN del laboratorio con Internet.',
      ip: '192.168.1.1', mac: '02:1A:2B:3C:4D:01', ports: 5,
      facts: [['Capa OSI', '3 · Red'], ['Unidad de datos', 'Paquete'], ['Tabla clave', 'Tabla de rutas'], ['Protocolos', 'IP, ICMP, OSPF']],
      parts: [
        { label: "Puertos de red", desc: "Interfaces FastEthernet donde se conectan los cables UTP de la LAN.", x: 20, y: 47 },
        { label: "Ranuras de módulos", desc: "Bahías HWIC para añadir interfaces WAN, voz o seriales.", x: 42, y: 52 },
        { label: "Ranuras de expansión", desc: "Espacios para tarjetas adicionales y módulos de red.", x: 68, y: 57 },
        { label: "Chasis metálico", desc: "Carcasa que protege la electrónica y disipa el calor.", x: 55, y: 22 },
        { label: "Etiqueta del modelo", desc: "Identifica la serie Cisco 2800 del equipo.", x: 81, y: 68 },
        { label: "Indicadores LED", desc: "Muestran actividad, enlace y estado de alimentación.", x: 25, y: 44 },
      ],
      challenge: '¿Qué equipo decide por dónde sale un paquete hacia otra red?'
    },
    {
      id: 'switch', name: 'Switch', short: 'Conmutador', type: 'Capa 2 · Enlace', photo: 'switch.jpg',
      color: '#34d399',
      desc: 'Conecta equipos dentro de la misma LAN y reenvía tramas Ethernet usando la dirección MAC de destino. Aprende qué MAC está en cada puerto.',
      fn: 'Conmutar tramas dentro de la LAN.', use: 'Conectar computadores, servidores y puntos de acceso.',
      ip: '— (gestión 192.168.1.2)', mac: '02:1A:2B:3C:4D:02', ports: 24,
      facts: [['Capa OSI', '2 · Enlace'], ['Unidad de datos', 'Trama'], ['Tabla clave', 'Tabla MAC / CAM'], ['Estándar', 'IEEE 802.3']],
      parts: [
        { label: "Puertos RJ-45", desc: "Bocas donde se conectan los latiguillos de cobre.", x: 40, y: 48 },
        { label: "Cables UTP", desc: "Latiguillos azules que llevan los datos a los equipos.", x: 55, y: 70 },
        { label: "LEDs de estado", desc: "Indican enlace y actividad de cada puerto.", x: 29, y: 46 },
        { label: "Puertos SFP", desc: "Uplinks de fibra óptica para enlazar con otro switch.", x: 78, y: 32 },
        { label: "Orejetas de rack", desc: "Soportes metálicos para fijar el switch al bastidor.", x: 9, y: 57 },
      ],
      challenge: '¿Qué dispositivo usa direcciones MAC para reenviar tramas?'
    },
    {
      id: 'firewall', name: 'Firewall', short: 'Cortafuegos', type: 'Seguridad perimetral', photo: 'firewall.jpg',
      color: '#f87171',
      desc: 'Inspecciona el tráfico y aplica reglas de permitir o bloquear según origen, destino, puerto y protocolo. Protege el perímetro de la red.',
      fn: 'Filtrar y registrar tráfico según políticas.', use: 'Proteger la red interna y publicar servicios en una DMZ.',
      ip: '192.168.1.254', mac: '02:1A:2B:3C:4D:03', ports: 4,
      facts: [['Capa OSI', '3–7 · Inspección'], ['Unidad de decisión', 'Regla + conexión'], ['Zonas típicas', 'WAN, LAN, DMZ'], ['Buenas prácticas', 'Mínimo privilegio']],
      parts: [
        { label: "Puerto Consola", desc: "Acceso de administración por cable serie o USB.", x: 88, y: 38 },
        { label: "Puerto AUX", desc: "Puerto auxiliar para gestión remota por módem.", x: 84, y: 46 },
        { label: "Ranura Flash", desc: "Aloja la memoria con el sistema operativo y las reglas.", x: 66, y: 47 },
        { label: "Puertos de red", desc: "Interfaces para las zonas WAN, LAN y DMZ.", x: 30, y: 72 },
        { label: "LEDs de estado", desc: "ACTIVE, VPN y FLASH indican la actividad del equipo.", x: 70, y: 62 },
        { label: "Etiqueta de serie", desc: "Modelo Cisco ASA 5510 Series.", x: 79, y: 57 },
      ],
      challenge: '¿Qué equipo aplica reglas para permitir o bloquear tráfico?'
    },
    {
      id: 'server', name: 'Servidor', short: 'Server', type: 'Servicios de red', photo: 'server.jpg',
      color: '#a78bfa',
      desc: 'Proporciona servicios a los clientes de la red: web, archivos, DNS, DHCP, correo o bases de datos. Suele ubicarse en el centro de datos o en una DMZ.',
      fn: 'Ofrecer servicios y recursos a clientes.', use: 'Alojar la web del aula, DNS interno y archivos compartidos.',
      ip: '192.168.1.20', mac: '02:1A:2B:3C:4D:04', ports: 8,
      facts: [['Capa OSI', '7 · Aplicación'], ['Unidad de datos', 'Mensaje / servicio'], ['Servicios', 'DNS, HTTP, DHCP'], ['Disponibilidad', 'RAID + respaldo']],
      parts: [
        { label: "Bahías de discos", desc: "Compartimentos para discos duros extraíbles.", x: 55, y: 28 },
        { label: "Discos y números", desc: "Unidades numeradas que forman el almacenamiento.", x: 45, y: 78 },
        { label: "LEDs de actividad", desc: "Luces azules que muestran acceso a disco y estado.", x: 33, y: 67 },
        { label: "Asas y rieles", desc: "Permiten extraer el servidor del rack con seguridad.", x: 88, y: 35 },
        { label: "Panel de control", desc: "Botones de encendido, reinicio y diagnóstico.", x: 25, y: 55 },
      ],
      challenge: '¿Qué equipo aloja servicios como DNS o HTTP?'
    },
    {
      id: 'accesspoint', name: 'Access Point', short: 'Punto de acceso', type: 'Red inalámbrica', photo: 'accesspoint.jpg',
      color: '#fbbf24',
      desc: 'Extiende la LAN mediante Wi-Fi. Los clientes inalámbricos se asocian al AP, que normalmente se conecta por cable al switch.',
      fn: 'Dar conectividad inalámbrica a los clientes.', use: 'Cubrir el aula y conectar portátiles y móviles.',
      ip: '192.168.1.30', mac: '02:1A:2B:3C:4D:05', ports: 2,
      facts: [['Capa OSI', '1–2 · Física/Enlace'], ['Unidad de datos', 'Trama 802.11'], ['Estándar', 'IEEE 802.11'], ['Seguridad', 'WPA3 / WPA2']],
      parts: [
        { label: "Carcasa exterior", desc: "Cubierta resistente a la intemperie para uso exterior.", x: 55, y: 42 },
        { label: "Logotipo TP-Link", desc: "Identifica la marca y el modelo del equipo.", x: 50, y: 54 },
        { label: "Soporte metálico", desc: "Abrazadera para fijar la antena a un mástil o pared.", x: 22, y: 65 },
        { label: "Tornillos de ajuste", desc: "Fijan el soporte y permiten orientar la antena.", x: 16, y: 68 },
        { label: "Panel inferior", desc: "Zona de conexión del cable Ethernet y alimentación.", x: 40, y: 90 },
      ],
      challenge: '¿Qué equipo permite que un móvil se conecte por Wi-Fi a la LAN?'
    },
    {
      id: 'patchpanel', name: 'Patch Panel', short: 'Panel de parcheo', type: 'Cableado estructurado', photo: 'patchpanel.jpg',
      color: '#22d3ee',
      desc: 'Centraliza los cables que llegan desde las rosetas del edificio. Cada puerto está numerado y se conecta al switch con un latiguillo.',
      fn: 'Organizar y documentar el cableado horizontal.', use: 'Armario de comunicaciones de un edificio.',
      ip: '—', mac: '—', ports: 24,
      facts: [['Capa OSI', '1 · Física'], ['Categoría', 'Cat 5e / Cat 6'], ['Conector', 'RJ-45 hembra'], ['Ventaja', 'Orden y mantenimiento']],
      parts: [
        { label: "Panel de parcheo", desc: "Fila de puertos donde terminan los cables del edificio.", x: 76, y: 13 },
        { label: "Puertos RJ-45", desc: "Cada boca está numerada y corresponde a una roseta.", x: 82, y: 18 },
        { label: "Latiguillos azules", desc: "Cables de parcheo que unen el panel con el switch.", x: 45, y: 55 },
        { label: "Organizador de cables", desc: "Guía y ordena los cables dentro del rack.", x: 50, y: 28 },
        { label: "Bastidor del rack", desc: "Estructura metálica que sostiene los equipos.", x: 8, y: 40 },
        { label: "Etiquetas de puerto", desc: "Documentan a qué punto de la red va cada cable.", x: 35, y: 20 },
      ],
      challenge: '¿Dónde terminan los cables que vienen de las rosetas?'
    },
    {
      id: 'rj45', name: 'Cable RJ-45', short: 'Latiguillo UTP', type: 'Medio físico', photo: 'rj45.jpg',
      color: '#fb923c',
      desc: 'Cable de par trenzado con conector RJ-45. Transporta las señales eléctricas entre la tarjeta de red y el switch o la roseta.',
      fn: 'Transportar bits por el medio físico.', use: 'Enlazar un PC con el switch o la roseta.',
      ip: '—', mac: '—', ports: 0,
      facts: [['Capa OSI', '1 · Física'], ['Categoría', 'Cat 6'], ['Distancia', '100 m máximo'], ['Pines', '8 posiciones']],
      parts: [
        { label: "Conector RJ-45", desc: "Cuerpo transparente con 8 contactos para el cable UTP.", x: 40, y: 45 },
        { label: "Contactos dorados", desc: "Pines que transmiten las señales eléctricas.", x: 41, y: 52 },
        { label: "Clip de retención", desc: "Lengüeta que fija el conector a la boca del equipo.", x: 40, y: 62 },
        { label: "Alivio de tensión", desc: "Protege el cable de dobleces y tirones.", x: 38, y: 33 },
        { label: "Cable de par trenzado", desc: "Cuatro pares trenzados que reducen interferencias.", x: 70, y: 18 },
      ],
      challenge: '¿Qué medio transporta los bits entre la NIC y el switch?'
    },
    {
      id: 'nic', name: 'Tarjeta de red', short: 'NIC', type: 'Interfaz de red', photo: 'nic.jpg',
      color: '#60a5fa',
      desc: 'La NIC implementa las capas física y de enlace en el equipo. Tiene una dirección MAC única y puede ser cableada o inalámbrica.',
      fn: 'Convertir datos en señales de red.', use: 'Conectar un equipo a la LAN por cable.',
      ip: '192.168.1.10', mac: '02:1A:2B:3C:4D:10', ports: 1,
      facts: [['Capa OSI', '1–2 · Física/Enlace'], ['Identificador', 'Dirección MAC'], ['Velocidad', '1 Gbps / 2.5 Gbps'], ['Interfaz', 'RJ-45 / Wi-Fi']],
      parts: [
        { label: "Puerto RJ-45", desc: "Boca donde entra el cable de red.", x: 52, y: 52 },
        { label: "Placa de circuito", desc: "Electrónica que procesa las tramas Ethernet.", x: 70, y: 38 },
        { label: "Bracket metálico", desc: "Anclaje que fija la tarjeta a la caja del PC.", x: 30, y: 47 },
        { label: "Etiqueta LINE", desc: "Indica el puerto de línea telefónica o de red.", x: 46, y: 49 },
        { label: "Bus PCI", desc: "Conector dorado que enlaza la NIC con la placa base.", x: 24, y: 58 },
      ],
      challenge: '¿Qué componente del PC tiene la dirección MAC?'
    },
    {
      id: 'datacenter', name: 'Centro de datos', short: 'Data center', type: 'Infraestructura', photo: 'datacenter.jpg',
      color: '#94a3b8',
      desc: 'Instalación que aloja servidores, almacenamiento y equipos de red con energía redundante, refrigeración y control de acceso.',
      fn: 'Alojar y mantener servicios críticos.', use: 'Sala de servidores del CERN o de una empresa.',
      ip: '—', mac: '—', ports: 0,
      facts: [['Capa OSI', 'Infraestructura'], ['Elementos', 'Racks, UPS, HVAC'], ['Cableado', 'Fibra + cobre'], ['Buenas prácticas', 'Pasillo frío/caliente']],
      parts: [
        { label: "Racks de servidores", desc: "Filas de armarios con servidores y almacenamiento.", x: 50, y: 52 },
        { label: "Pasillo técnico", desc: "Zona de acceso y circulación de aire frío.", x: 30, y: 75 },
        { label: "Suelo elevado", desc: "Placas técnicas que ocultan cableado y refrigeración.", x: 18, y: 88 },
        { label: "Salida de emergencia", desc: "Señalización de evacuación y seguridad de la sala.", x: 81, y: 27 },
        { label: "Iluminación y techo", desc: "Control de temperatura, luz y detección de incendios.", x: 50, y: 8 },
        { label: "Racks de comunicaciones", desc: "Equipos de red y cableado estructurado del CPD.", x: 88, y: 52 },
      ],
      challenge: '¿Dónde se alojan los servidores y equipos de red críticos?'
    }
  ];

  const deviceById = Object.fromEntries(DEVICES.map(d => [d.id, d]));

  const MODULES = [
    {
      id: 0, num: '01', slug: 'osi', title: 'Fundamentos y modelo OSI',
      short: 'Cómo viaja la información',
      eyebrow: 'MÓDULO 01 · FUNDAMENTOS',
      intro: 'Comprende qué es una red y cómo el modelo OSI divide la comunicación en siete capas para que los datos viajen de forma ordenada.',
      level: 'Inicial', minutes: 14,
      video: 'tema1-osi.mp4', poster: 'nic.jpg',
      hero: 'switch.jpg',
      videoTitle: 'Del cable a la aplicación: las 7 capas',
      videoSubtitle: 'Video explicativo IA · con versión interactiva de respaldo',
      chapters: [
        { title: '¿Qué es una red?', seconds: 24, image: 'switch.jpg', text: 'Una red conecta dispositivos mediante un medio físico o inalámbrico. Los equipos comparten datos siguiendo reglas llamadas protocolos. En una LAN del aula, el switch es el punto donde se concentran los cables.' },
        { title: 'Las 7 capas', seconds: 32, image: 'nic.jpg', text: 'El modelo OSI organiza la comunicación en siete capas: física, enlace, red, transporte, sesión, presentación y aplicación. Cada capa ofrece un servicio a la capa superior.' },
        { title: 'Encapsulación', seconds: 28, image: 'rj45.jpg', text: 'Cuando envías un mensaje, cada capa agrega su encabezado. Los datos se convierten en segmento, paquete, trama y finalmente bits que viajan por el cable.' },
        { title: 'Resumen', seconds: 18, image: 'router.jpg', text: 'Recuerda el orden: Física, Enlace, Red, Transporte, Sesión, Presentación y Aplicación. El switch trabaja en capa 2 y el router en capa 3.' }
      ],
      concepts: [
        { term: 'LAN', def: 'Red de área local, como la de un aula o una casa.' },
        { term: 'WAN', def: 'Red amplia que conecta redes a larga distancia, como Internet.' },
        { term: 'Protocolo', def: 'Conjunto de reglas que permite que dos equipos se entiendan.' },
        { term: 'Encapsulación', def: 'Proceso de añadir encabezados al pasar por cada capa OSI.' }
      ],
      gallery: [
        { file: 'switch.jpg', caption: 'Un switch concentra los cables UTP de la LAN.' },
        { file: 'nic.jpg', caption: 'La NIC implementa las dos primeras capas del modelo OSI.' }
      ],
      takeaways: ['Red = dispositivos + medio + protocolos.', 'El modelo OSI tiene 7 capas.', 'El switch es capa 2; el router, capa 3.'],
      practice: 'Abre el Laboratorio RA y coloca un switch. Después entra al Museo Virtual FIE con Mateo, visita el laboratorio Cisco y sigue un paquete por la red.'
    },
    {
      id: 1, num: '02', slug: 'ip', title: 'Direccionamiento IP y subnetting',
      short: 'IPv4, máscaras y subredes',
      eyebrow: 'MÓDULO 02 · DIRECCIONAMIENTO',
      intro: 'Aprende a identificar una red, una máscara, una puerta de enlace y a comprobar si dos equipos pueden comunicarse dentro de la misma subred.',
      level: 'Intermedio', minutes: 16,
      video: 'tema2-ip-subnetting.mp4', poster: 'rj45.jpg',
      hero: 'patchpanel.jpg',
      videoTitle: 'IPv4 sin miedo: máscara, gateway y subredes',
      videoSubtitle: 'Video explicativo IA · con calculadora de subred integrada',
      chapters: [
        { title: 'La dirección IPv4', seconds: 26, image: 'rj45.jpg', text: 'Una IPv4 tiene 32 bits y se escribe como cuatro octetos, por ejemplo 192.168.1.10. Identifica una interfaz dentro de una red.' },
        { title: 'Máscara y red', seconds: 30, image: 'patchpanel.jpg', text: 'La máscara indica qué bits identifican la red y qué bits al equipo. Una /24 equivale a 255.255.255.0 y deja 254 direcciones útiles.' },
        { title: 'Puerta de enlace', seconds: 24, image: 'router.jpg', text: 'La puerta de enlace es la IP del router que permite salir de la subred. Los equipos de la LAN normalmente usan la misma puerta de enlace.' },
        { title: 'Subnetting básico', seconds: 34, image: 'server.jpg', text: 'Dividir una red en subredes permite separar áreas y reducir el dominio de broadcast. Con una /26 tendrías 4 subredes /26 dentro de una /24.' }
      ],
      concepts: [
        { term: 'IP privada', def: 'Rango no enrutable en Internet: 10.0.0.0/8, 172.16.0.0/12 y 192.168.0.0/16.' },
        { term: 'Máscara', def: 'Separa la porción de red y la porción de host de una dirección.' },
        { term: 'Gateway', def: 'Router que permite salir de la subred local.' },
        { term: 'DHCP', def: 'Servicio que entrega IP, máscara, gateway y DNS automáticamente.' }
      ],
      gallery: [
        { file: 'rj45.jpg', caption: 'El cable físico no basta: cada extremo necesita una IP válida.' },
        { file: 'patchpanel.jpg', caption: 'Documentar puertos evita duplicar direcciones y facilita el diagnóstico.' }
      ],
      takeaways: ['Misma subred = mismo prefijo de red.', 'La puerta de enlace debe estar dentro de la subred.', 'Nunca dupliques una IP activa.'],
      practice: 'En el Laboratorio RA, activa la capa de red y provoca el fallo de IP. Compara la IP del servidor con la subred del router.'
    },
    {
      id: 2, num: '03', slug: 'hardware', title: 'Hardware y topologías de red',
      short: 'Router, switch, firewall, AP y servidor',
      eyebrow: 'MÓDULO 03 · HARDWARE',
      intro: 'Identifica físicamente los equipos de una red real y entiende qué rol cumple cada uno dentro de una topología de laboratorio o de empresa.',
      level: 'Intermedio', minutes: 18,
      video: 'tema3-hardware-topologias.mp4', poster: 'router.jpg',
      hero: 'datacenter.jpg',
      videoTitle: 'Tour por el hardware de red',
      videoSubtitle: 'Video explicativo IA · fotografías reales y fichas técnicas',
      chapters: [
        { title: 'Switch de acceso', seconds: 28, image: 'switch.jpg', text: 'El switch de acceso conecta los equipos finales. Aprende las MAC de cada puerto y reenvía solo al destino correcto, evitando saturar la LAN.' },
        { title: 'Router y firewall', seconds: 32, image: 'router.jpg', text: 'El router conecta redes y el firewall filtra el tráfico. En el borde de la red, el firewall revisa las conexiones antes de que lleguen a los servidores.' },
        { title: 'Wi-Fi y servidores', seconds: 28, image: 'accesspoint.jpg', text: 'El access point extiende la LAN por radio. Los servidores ofrecen servicios y suelen estar en racks con energía redundante y refrigeración.' },
        { title: 'Topologías', seconds: 26, image: 'datacenter.jpg', text: 'Estrella, árbol y malla son topologías habituales. En una red empresarial, los switches se organizan en acceso, distribución y núcleo.' }
      ],
      concepts: [
        { term: 'Topología estrella', def: 'Todos los equipos se conectan a un nodo central, normalmente un switch.' },
        { term: 'Capa de acceso', def: 'Switches que conectan los equipos finales del edificio.' },
        { term: 'DMZ', def: 'Zona aislada para publicar servicios expuestos a Internet.' },
        { term: 'PoE', def: 'Alimentación eléctrica por el mismo cable Ethernet, útil para AP y cámaras.' }
      ],
      gallery: [
        { file: 'router.jpg', caption: 'Router Cisco 2800: salida hacia otras redes.' },
        { file: 'firewall.jpg', caption: 'Firewall Cisco ASA: control del perímetro.' },
        { file: 'accesspoint.jpg', caption: 'Punto de acceso TP-Link: cobertura inalámbrica.' },
        { file: 'server.jpg', caption: 'Gabinete de servidores con indicadores de actividad.' }
      ],
      takeaways: ['Switch = dentro de la LAN; router = entre redes.', 'El firewall aplica reglas, no solo bloquea.', 'El AP conecta clientes Wi-Fi al switch.'],
      practice: 'En el simulador AR, coloca Router, Switch y Firewall sobre la superficie. Inspecciona cada ficha técnica para completar la misión.'
    },
    {
      id: 3, num: '04', slug: 'troubleshooting', title: 'Diagnóstico y troubleshooting',
      short: 'Método para resolver fallos',
      eyebrow: 'MÓDULO 04 · DIAGNÓSTICO',
      intro: 'Aplica un método ordenado para resolver problemas de conectividad: comprueba lo físico, lo lógico y los servicios, sin cambiar cosas al azar.',
      level: 'Avanzado', minutes: 20,
      video: 'tema4-troubleshooting.mp4', poster: 'firewall.jpg',
      hero: 'server.jpg',
      videoTitle: 'Diagnóstico de red paso a paso',
      videoSubtitle: 'Video explicativo IA · casos reales de laboratorio',
      chapters: [
        { title: 'Del síntoma a la causa', seconds: 28, image: 'patchpanel.jpg', text: 'Primero define el síntoma: ¿no hay enlace? ¿hay enlace pero no hay IP? ¿hay IP pero no responde el servicio? Cada respuesta apunta a una capa distinta.' },
        { title: 'Capa física y enlace', seconds: 30, image: 'switch.jpg', text: 'Revisa alimentación, luces de puerto, cable y puerto correcto. Un cable desconectado o un puerto erróneo detiene todo lo demás.' },
        { title: 'Red y servicios', seconds: 34, image: 'router.jpg', text: 'Comprueba IP, máscara, puerta de enlace y DNS. Luego prueba ping a la puerta de enlace, ping a Internet y resolución de nombres.' },
        { title: 'Seguridad y documentación', seconds: 28, image: 'firewall.jpg', text: 'Un firewall puede bloquear un puerto aunque la IP esté bien. Registra cambios, revisa reglas y documenta la solución para el siguiente incidente.' }
      ],
      concepts: [
        { term: 'Ping', def: 'Prueba ICMP para saber si un host responde en la red.' },
        { term: 'Traceroute', def: 'Muestra los saltos que sigue un paquete hasta el destino.' },
        { term: 'ipconfig /all', def: 'Muestra IP, máscara, gateway y DNS en Windows.' },
        { term: 'Método', def: 'Síntoma → capa → prueba → causa → corrección → verificación.' }
      ],
      gallery: [
        { file: 'patchpanel.jpg', caption: 'Un puerto mal documentado parece un fallo de red.' },
        { file: 'server.jpg', caption: 'Verifica el servicio y los registros antes de reiniciar.' }
      ],
      takeaways: ['Empieza por lo físico y avanza por capas.', 'Prueba una cosa a la vez y documenta.', 'Verifica siempre después de corregir.'],
      practice: 'Completa la misión del Museo Virtual FIE y resuelve el diagnóstico del Laboratorio RA.'
    }
  ];

  const QUIZ = [
    { q: '¿Qué capa del modelo OSI se encarga del encaminamiento de paquetes?', options: ['Física', 'Enlace de datos', 'Red', 'Presentación'], answer: 2, explain: 'La capa 3 o de red usa direcciones IP y tablas de rutas para encaminar paquetes entre redes.', image: 'router.jpg', topic: 'Modelo OSI' },
    { q: '¿Qué dispositivo reenvía tramas dentro de una LAN usando direcciones MAC?', options: ['Switch', 'Router', 'Módem', 'Firewall'], answer: 0, explain: 'El switch de capa 2 aprende las MAC por puerto y reenvía la trama solo hacia el destino.', image: 'switch.jpg', topic: 'Hardware' },
    { q: '¿Cuál de estas direcciones IPv4 es privada?', options: ['8.8.8.8', '192.168.1.10', '1.1.1.1', '200.10.10.1'], answer: 1, explain: '192.168.1.10 pertenece al rango privado 192.168.0.0/16, reservado para redes internas.', image: 'rj45.jpg', topic: 'Direccionamiento IP' },
    { q: '¿Cuántas capas tiene el modelo OSI?', options: ['4', '5', '6', '7'], answer: 3, explain: 'El modelo OSI se organiza en siete capas, de la física a la aplicación.', image: 'nic.jpg', topic: 'Modelo OSI' },
    { q: '¿Qué función cumple un firewall?', options: ['Almacenar archivos', 'Filtrar tráfico según reglas', 'Asignar direcciones MAC', 'Amplificar la señal Wi-Fi'], answer: 1, explain: 'El firewall permite o bloquea conexiones según políticas de origen, destino, puerto y protocolo.', image: 'firewall.jpg', topic: 'Seguridad' },
    { q: '¿Qué servicio traduce nombres de dominio a direcciones IP?', options: ['DHCP', 'FTP', 'DNS', 'SMTP'], answer: 2, explain: 'DNS resuelve nombres como ejemplo.com a la dirección IP del servidor correspondiente.', image: 'server.jpg', topic: 'Servicios' },
    { q: '¿Cuál es la función principal de un router?', options: ['Conectar redes diferentes', 'Crear documentos', 'Mostrar páginas web', 'Reparar cables'], answer: 0, explain: 'El router conecta redes IP y decide por qué interfaz reenviar cada paquete.', image: 'router.jpg', topic: 'Hardware' },
    { q: '¿Qué capa OSI transmite bits por el medio físico?', options: ['Aplicación', 'Transporte', 'Red', 'Física'], answer: 3, explain: 'La capa física transmite bits como señales eléctricas, ópticas o de radio.', image: 'patchpanel.jpg', topic: 'Modelo OSI' },
    { q: '¿Qué protocolo asigna automáticamente IP, máscara y puerta de enlace?', options: ['DHCP', 'HTTP', 'SSH', 'ARP'], answer: 0, explain: 'DHCP entrega parámetros IP a los clientes sin configuración manual.', image: 'accesspoint.jpg', topic: 'Servicios' },
    { q: '¿Qué máscara corresponde a una red IPv4 /24?', options: ['255.0.0.0', '255.255.0.0', '255.255.255.0', '255.255.255.255'], answer: 2, explain: 'El prefijo /24 equivale a 255.255.255.0 y deja 254 direcciones utilizables.', image: 'datacenter.jpg', topic: 'Direccionamiento IP' }
  ];

  const TOURS = [
    {
      id: 'sala', name: 'Sala de servidores', image: 'datacenter.jpg',
      caption: 'CERN Data Centre · Hugovanmeijeren · CC BY-SA 3.0',
      intro: 'Recorre una sala de servidores real. Inspecciona los racks, descubre el cableado y sigue el recorrido de un paquete.',
      points: [
        { x: 18, y: 50, title: 'Rack de servidores', device: 'server', text: 'Cada rack aloja servidores y almacenamiento. Los pasillos frío y caliente mantienen una refrigeración eficiente.' },
        { x: 42, y: 34, title: 'Bandejas de cableado', device: 'patchpanel', text: 'Los cables de cobre y fibra viajan ordenados por bandejas superiores para facilitar el mantenimiento.' },
        { x: 68, y: 55, title: 'Zona de red', device: 'switch', text: 'Aquí se concentran los switches que reciben el tráfico de todos los servidores y lo envían al núcleo.' },
        { x: 84, y: 41, title: 'Borde de seguridad', device: 'firewall', text: 'El firewall separa la sala del resto de la red y aplica reglas antes de permitir una conexión.' }
      ],
      flow: [
        { label: 'Cliente', x: 8, y: 74, device: 'nic' },
        { label: 'Switch de acceso', x: 32, y: 50, device: 'switch' },
        { label: 'Router', x: 56, y: 38, device: 'router' },
        { label: 'Servidor', x: 82, y: 56, device: 'server' }
      ]
    },
    {
      id: 'cableado', name: 'Armario de cableado', image: 'patchpanel.jpg',
      caption: 'Cable closet · Dominio público · Wikimedia Commons',
      intro: 'Explora un armario de comunicaciones. El orden del cableado es la base de un diagnóstico rápido.',
      points: [
        { x: 28, y: 48, title: 'Patch panel', device: 'patchpanel', text: 'Cada puerto del panel está numerado y corresponde a una roseta del edificio. Es el mapa físico de la red.' },
        { x: 56, y: 38, title: 'Latiguillos RJ-45', device: 'rj45', text: 'Cables cortos que conectan el panel con los puertos del switch. Mantenerlos ordenados evita errores.' },
        { x: 76, y: 62, title: 'Switch de planta', device: 'switch', text: 'Recibe las conexiones del panel y conmuta las tramas hacia el equipo correcto.' }
      ],
      flow: [
        { label: 'PC del aula', x: 10, y: 70, device: 'nic' },
        { label: 'Roseta', x: 31, y: 57, device: 'rj45' },
        { label: 'Patch panel', x: 53, y: 42, device: 'patchpanel' },
        { label: 'Switch', x: 77, y: 58, device: 'switch' }
      ]
    },
    {
      id: 'borde', name: 'Borde de red', image: 'firewall.jpg',
      caption: 'Cisco ASA 5510 · ShakataGaNai · CC BY-SA 3.0',
      intro: 'El punto donde la red interna se encuentra con Internet. Aquí se aplican las reglas de seguridad y se decide qué tráfico pasa.',
      points: [
        { x: 30, y: 46, title: 'Firewall', device: 'firewall', text: 'Revisa cada conexión contra su tabla de reglas. Si no hay una regla que permita, el tráfico se descarta.' },
        { x: 62, y: 60, title: 'Puertos y zonas', device: 'router', text: 'Cada interfaz conecta una zona: WAN, LAN o DMZ. La segmentación limita el impacto de un incidente.' },
        { x: 82, y: 40, title: 'Servidor publicado', device: 'server', text: 'Un servidor de la DMZ puede ser accesible desde Internet, pero no debe iniciar conexiones hacia la LAN.' }
      ],
      flow: [
        { label: 'Internet', x: 8, y: 42, device: 'router' },
        { label: 'Firewall', x: 34, y: 48, device: 'firewall' },
        { label: 'Router interno', x: 58, y: 38, device: 'router' },
        { label: 'Servidor web', x: 82, y: 57, device: 'server' }
      ]
    }
  ];

  /* ============================ MUSEO VIRTUAL FIE ============================
     Recorrido guiado por RV: fachada real de la FIE ESPOCH, vestíbulo y
     laboratorio Cisco ilustrados, y galería fotográfica del centro de datos.
     Cada estación usa las fotografías reales de /assets/img (DEVICES). */
  const MUSEUM_SCENES = [
    {
      id: 'fachada', tab: '🏛️ Fachada', icon: '🏛️', name: 'Fachada FIE ESPOCH',
      kicker: 'EXTERIOR DEL EDIFICIO', type: 'photo', image: 'museo-fachada.jpg',
      alt: 'Fachada real del edificio de la Facultad de Informática y Electrónica (FIE) de la ESPOCH',
      title: 'Edificio de la FIE ESPOCH',
      intro: 'Fotografía real de la fachada del edificio que comparten las carreras de la Facultad de Informática y Electrónica. Mateo te espera en la entrada para acompañarte al museo virtual.',
      guide: '¡Hola! Soy Mateo, tu guía. Este es el edificio real de la FIE ESPOCH. Explora la fachada y pulsa «Entrar al museo» para comenzar el recorrido.',
      cta: { label: 'Entrar al museo', go: 'lobby', enter: true },
      points: [
        { x: 62, y: 51, title: 'Letrero FIE', icon: '🏷️',
          text: 'En lo alto de la torre de vidrio y ladrillo rojo se lee «FIE». Allí funciona la Facultad de Informática y Electrónica de la ESPOCH.',
          guide: '¿Ves el letrero FIE en la torre? Ahí se forman los ingenieros que diseñan y administran redes.' },
        { x: 64, y: 74, title: 'Entrada principal', icon: '🚪', enter: true,
          text: 'La marquesina de la entrada cubre el acceso principal del edificio. Cruza estas puertas para llegar al vestíbulo del museo.',
          guide: 'La entrada está bajo la marquesina. Pulsa el botón para cruzar las puertas: el museo te espera dentro.' },
        { x: 45, y: 48, title: 'Torre de laboratorios', icon: '🏢',
          text: 'La torre central concentra aulas y laboratorios de la facultad, entre ellos el laboratorio Cisco donde se practican redes, cableado y seguridad.',
          guide: 'En esta torre están los laboratorios. El laboratorio Cisco es el corazón de nuestro museo.' },
        { x: 23, y: 50, title: 'Ala izquierda', icon: '🏫',
          text: 'El bloque de hormigón blanco y ladrillo rojo completa el edificio. Las dos alas se conectan con la torre central.',
          guide: 'El ala izquierda combina hormigón blanco y ladrillo rojo. Todo el conjunto forma el edificio de la FIE.' }
      ],
      flow: []
    },
    {
      id: 'lobby', tab: '🛎️ Vestíbulo', icon: '🛎️', name: 'Vestíbulo del museo',
      kicker: 'RECEPCIÓN · MUSEO VIRTUAL FIE', type: 'scene', thumbIcon: '🛎️', homeFocus: 0.62,
      title: 'Vestíbulo del Museo FIE',
      intro: 'Escena ilustrada del vestíbulo. A la izquierda está recepción; al fondo, el letrero de la FIE y el mural de la red; a la derecha, la puerta al laboratorio Cisco.',
      guide: 'Ya estamos dentro del museo. A la izquierda tienes recepción, al fondo el mural de las redes y a la derecha la puerta al laboratorio Cisco.',
      cta: { label: 'Ir al laboratorio Cisco', go: 'cisco' },
      points: [
        { x: 50, y: 24, title: 'Letrero FIE', icon: '🏷️',
          text: 'El vestíbulo recibe a los visitantes con el letrero de la FIE. Desde aquí empieza el recorrido por la historia de las redes y sus equipos.',
          guide: 'Fíjate en el letrero: el museo pertenece a la Facultad de Informática y Electrónica de la ESPOCH.' },
        { x: 50, y: 48, title: 'Mural «Redes que conectan»', icon: '🖼️',
          text: 'El mural resume el camino de los datos: un PC con su NIC, un switch, un router, un firewall y un servidor. Cada nodo cumple una función distinta.',
          guide: 'Este mural es el mapa de la red: PC, switch, router, firewall y servidor. Los verás en persona en el laboratorio.' },
        { x: 19, y: 58, title: 'Recepción del museo', icon: '🛎️',
          text: 'En recepción se entrega el plano del museo: fachada, vestíbulo, laboratorio Cisco y galería del centro de datos. También puedes pedir apoyo al guía.',
          guide: 'En recepción te dan la bienvenida. Pregunta lo que quieras: recorreremos el laboratorio Cisco juntos.' },
        { x: 77, y: 43, title: 'Puerta al laboratorio Cisco', icon: '🚪', go: 'cisco', goLabel: 'Ir al laboratorio Cisco',
          text: 'Detrás de estas puertas de vidrio está el laboratorio Cisco: mesas de trabajo, rack de comunicaciones y equipos reales para identificar.',
          guide: '¿Ves la puerta iluminada? Ahí dentro está el laboratorio Cisco, con routers, switches, firewall y servidores reales.' },
        { x: 43.5, y: 70, title: 'Mateo, tu guía', icon: '👋',
          text: 'Mateo es el ingeniero guía del museo. Te acompaña en cada escena, te explica los equipos y responde con la guía de voz.',
          guide: '¡Ese soy yo! Pulsa «Guía de voz» cuando quieras escuchar mis explicaciones.' }
      ],
      flow: []
    },
    {
      id: 'cisco', tab: '🧪 Laboratorio Cisco', icon: '🧪', name: 'Laboratorio Cisco',
      kicker: 'EXPOSICIÓN DE EQUIPOS REALES', type: 'scene', thumbIcon: '🧪',
      title: 'Laboratorio Cisco de la FIE',
      intro: 'Escena ilustrada del laboratorio con estaciones que muestran fotografías reales de cada equipo. Toca una estación para ver su nombre, su función y su ficha técnica.',
      guide: 'Bienvenido al laboratorio Cisco. Cada estación tiene la fotografía real de un equipo: tócalas para identificar su nombre y su función, y sigue el paquete por la red.',
      cta: { label: 'Seguir el paquete por la red', action: 'flow' },
      points: [
        { x: 8, y: 53, title: 'PC · Tarjeta de red (NIC)', station: 'PC · NIC', tag: 'Interfaz del equipo', device: 'nic',
          text: 'El PC del laboratorio se conecta a la red mediante su tarjeta de red (NIC). La NIC tiene una dirección MAC única y envía los datos como señales eléctricas por el cable.',
          guide: 'Empezamos por el PC. Su tarjeta de red, la NIC, es la puerta de entrada de los datos al cable.' },
        { x: 22, y: 55, title: 'Switch de acceso', station: 'Switch', tag: 'Capa 2 · LAN', device: 'switch',
          text: 'El switch concentra los latiguillos del laboratorio. Aprende en qué puerto está la MAC de cada equipo y reenvía cada trama solo hacia su destino.',
          guide: 'Este es el switch. Trabaja en la capa 2 y decide por qué puerto enviar cada trama según la dirección MAC.' },
        { x: 36, y: 53, title: 'Router Cisco 2800', station: 'Router', tag: 'Cisco 2800 · Capa 3', device: 'router',
          text: 'El router interconecta la LAN del laboratorio con otras redes. Consulta su tabla de rutas y elige la mejor salida para cada paquete IP.',
          guide: 'Aquí está el router Cisco 2800. Es la capa 3: conecta redes distintas y elige la ruta de cada paquete.' },
        { x: 50, y: 55, title: 'Firewall Cisco ASA 5510', station: 'Firewall ASA', tag: 'Seguridad perimetral', device: 'firewall',
          text: 'El firewall revisa cada conexión contra sus reglas y decide si permite o bloquea el tráfico. Separa la red interna de Internet y de la DMZ.',
          guide: 'El firewall Cisco ASA protege el perímetro: solo deja pasar el tráfico que sus reglas permiten.' },
        { x: 57, y: 15, title: 'Access Point inalámbrico', station: 'Access Point', tag: 'Wi-Fi · 802.11', device: 'accesspoint',
          text: 'El access point extiende la LAN por radio. Los portátiles y móviles se asocian a él por Wi-Fi y el AP reenvía su tráfico al switch por cable.',
          guide: 'En la pared está el access point: da cobertura Wi-Fi y se conecta por cable al switch.' },
        { x: 11, y: 25, title: 'Patch panel', station: 'Patch Panel', tag: 'Cableado estructurado', device: 'patchpanel',
          text: 'El patch panel está montado en la pared del laboratorio. Cada puerto numerado corresponde a una roseta del edificio y se une al switch con un latiguillo.',
          guide: 'El patch panel ordena y documenta el cableado. Cada puerto te dice a qué roseta del edificio va.' },
        { x: 67.5, y: 27, title: 'Cable RJ-45', station: 'Cable RJ-45', tag: 'Medio físico · UTP', device: 'rj45',
          text: 'Los latiguillos de par trenzado con conector RJ-45 llevan las señales entre la NIC, las rosetas, el patch panel y el switch. Su alcance recomendado es de 100 metros.',
          guide: 'Estos cables RJ-45 son el medio físico: transportan los bits entre el PC y el switch.' },
        { x: 87.5, y: 47, title: 'Servidor del laboratorio', station: 'Servidor', tag: 'Servicios de red', device: 'server',
          text: 'El servidor del rack ofrece servicios a los clientes de la red: web, archivos, DNS o DHCP. Se aloja en el rack con energía y refrigeración controladas.',
          guide: 'En el rack está el servidor: aloja los servicios que usan los equipos de la red.' }
      ],
      flow: [
        { label: 'PC · NIC', x: 8, y: 68, device: 'nic' },
        { label: 'Switch', x: 22, y: 70, device: 'switch' },
        { label: 'Router', x: 36, y: 68, device: 'router' },
        { label: 'Firewall', x: 50, y: 70, device: 'firewall' },
        { label: 'Servidor', x: 87.5, y: 58, device: 'server' }
      ]
    },
    {
      id: 'galeria', tab: '🗄️ Galería', icon: '🗄️', name: 'Galería · Centro de datos',
      kicker: 'FOTOGRAFÍA REAL · CERN', type: 'photo', image: 'datacenter.jpg',
      alt: 'Sala de servidores real del CERN con pasillo técnico y racks',
      title: 'Galería del centro de datos',
      intro: 'La galería del museo muestra una sala de servidores real (CERN Data Centre). Observa los racks, el cableado y sigue el recorrido completo de un paquete.',
      guide: 'Cerramos el recorrido en la galería: una sala de servidores real. Mira los racks y pulsa «Seguir el paquete» para ver el viaje completo de los datos.',
      cta: { label: 'Seguir el paquete en la galería', action: 'flow' },
      points: [
        { x: 30, y: 54, title: 'Racks de servidores', device: 'server',
          text: 'Cada rack aloja servidores y almacenamiento. Los pasillos frío y caliente mantienen una refrigeración eficiente.',
          guide: 'Estos racks agrupan servidores y almacenamiento. El aire frío entra por el pasillo y enfría los equipos.' },
        { x: 55, y: 55, title: 'Cableado estructurado', device: 'patchpanel',
          text: 'Los cables de cobre y fibra viajan ordenados por bandejas y canaletas para facilitar el mantenimiento y el diagnóstico.',
          guide: 'El cableado del centro de datos está ordenado y documentado para poder mantenerlo sin errores.' },
        { x: 88, y: 52, title: 'Racks de comunicaciones', device: 'switch',
          text: 'Aquí se concentran los switches que reciben el tráfico de todos los servidores y lo envían hacia el núcleo y el borde de la red.',
          guide: 'En los racks de comunicaciones viven los switches que conectan todos los servidores entre sí.' },
        { x: 50, y: 9, title: 'Techo y refrigeración', device: 'datacenter',
          text: 'El techo técnico aloja iluminación, detección de incendios y conductos de aire acondicionado. La sala se mantiene a temperatura y humedad controladas.',
          guide: 'El techo y la refrigeración mantienen la sala en condiciones estables para los equipos críticos.' }
      ],
      flow: [
        { label: 'Cliente', x: 4, y: 74, device: 'nic' },
        { label: 'Switch de acceso', x: 25, y: 50, device: 'switch' },
        { label: 'Router', x: 52, y: 38, device: 'router' },
        { label: 'Servidor', x: 91, y: 63, device: 'server' }
      ]
    }
  ];

  const BADGES = [
    { id: 'beginner', icon: '🚀', name: 'Primeros pasos', desc: 'Completa tu primera lección.' },
    { id: 'video', icon: '🎬', name: 'Cine de redes', desc: 'Termina un video explicativo.' },
    { id: 'quiz', icon: '🧠', name: 'Evaluador', desc: 'Termina el quiz de 10 preguntas.' },
    { id: 'expert', icon: '🏆', name: 'Experto OSI', desc: 'Obtén 80 puntos o más en el quiz.' },
    { id: 'scholar', icon: '🎓', name: 'Estudiante estrella', desc: 'Completa los cuatro módulos.' },
    { id: 'ar', icon: '📱', name: 'Explorador AR', desc: 'Coloca un equipo en el simulador o usa la cámara.' },
    { id: 'vr', icon: '🕶️', name: 'Piloto de RV', desc: 'Sigue un paquete en el laboratorio Cisco o en la galería.' },
    { id: 'streak', icon: '🔥', name: 'Constancia', desc: 'Mantén una racha de 3 días.' },
    { id: 'master', icon: '🛰️', name: 'Arquitecto de red', desc: 'Alcanza el nivel 5.' }
  ];

  const MISSIONS = [
    { id: 'm1', title: 'Completa tu primera lección', hint: 'Lecciones multimedia', xp: 40, check: s => s.completedLessons.length >= 1 },
    { id: 'm2', title: 'Termina un video explicativo', hint: 'Lecciones multimedia', xp: 35, check: s => s.watchedVideos.length >= 1 },
    { id: 'm3', title: 'Inspecciona 3 equipos', hint: 'Laboratorio RA', xp: 40, check: s => s.seenDevices.length >= 3 },
    { id: 'm4', title: 'Coloca 3 equipos en el simulador AR', hint: 'Laboratorio RA', xp: 45, check: s => (s.simPlacements || 0) >= 3 },
    { id: 'm5', title: 'Explora 3 puntos de interés', hint: 'Museo Virtual', xp: 40, check: s => s.pois.length >= 3 },
    { id: 'm6', title: 'Sigue un paquete en RV', hint: 'Museo Virtual', xp: 50, check: s => s.vrFlows >= 1 },
    { id: 'm7', title: 'Obtén 80+ en el quiz', hint: 'Quiz de redes', xp: 60, check: s => s.bestQuiz >= 80 },
    { id: 'm8', title: 'Completa los 4 módulos', hint: 'Lecciones multimedia', xp: 90, check: s => s.completedLessons.length >= MODULES.length }
  ];

  const DAILY_CHALLENGES = [
    { q: 'Un PC no obtiene IP y muestra 169.254.x.x. ¿Qué servicio revisarías primero?', options: ['DNS', 'DHCP', 'FTP', 'SMTP'], answer: 1, explain: 'La dirección 169.254.x.x (APIPA) indica que el cliente no recibió respuesta de un servidor DHCP.' },
    { q: '¿Qué comando comprueba si un host responde en la red?', options: ['ping', 'copy', 'dir', 'chmod'], answer: 0, explain: 'ping envía paquetes ICMP Echo Request y espera una respuesta del host.' },
    { q: '¿Qué capa OSI usa una dirección MAC?', options: ['Capa 1', 'Capa 2', 'Capa 3', 'Capa 4'], answer: 1, explain: 'La dirección MAC identifica una interfaz en la capa de enlace (capa 2).' },
    { q: 'La IP 192.168.1.50/24 y la puerta de enlace 192.168.2.1. ¿Qué ocurre?', options: ['Todo funciona', 'La puerta de enlace está en otra subred', 'El DNS falla', 'La MAC es inválida'], answer: 1, explain: 'La puerta de enlace debe pertenecer a la misma subred /24 que el equipo.' },
    { q: '¿Qué equipo separa la LAN de Internet y aplica reglas?', options: ['Switch', 'Access Point', 'Firewall', 'Patch panel'], answer: 2, explain: 'El firewall se sitúa en el borde y filtra las conexiones según políticas.' },
    { q: '¿Qué dispositivo entrega Wi-Fi a los clientes?', options: ['Access Point', 'Patch panel', 'NIC', 'Servidor DNS'], answer: 0, explain: 'El access point permite que los clientes inalámbricos se unan a la LAN.' },
    { q: '¿Cuántas direcciones utilizables tiene una red /24?', options: ['256', '254', '128', '512'], answer: 1, explain: 'De 256 direcciones se reservan una de red y una de broadcast: 254 utilizables.' }
  ];

  window.NQ = window.NQ || {};
  Object.assign(window.NQ, {
    IMG,
    VID,
    CREDITS_FALLBACK,
    DEVICES,
    deviceById,
    MODULES,
    QUIZ,
    TOURS,
    MUSEUM_SCENES,
    BADGES,
    MISSIONS,
    DAILY_CHALLENGES
  });
})();
