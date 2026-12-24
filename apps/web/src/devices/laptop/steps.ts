/**
 * Textos y vistas de los 13 pasos del taller (sección 7.5). Módulo sin dependencias de ejecución:
 * la interfaz lo importa desde el JS inicial sin arrastrar el bloque 3D. Los movimientos están en
 * disassembly.ts.
 */
export type Risk = "bajo" | "medio" | "alto";
export type Step = {
  n: number;
  title: string;
  /** Título al recorrer el paso en sentido inverso (montaje). */
  assemble: string;
  action: string;
  /** Qué se hace al recorrer el paso en sentido inverso. */
  assembleAction: string;
  tool: string;
  risk: Risk;
  riskNote: string;
  why: string;
  /** Duración de la animación (s). */
  duration: number;
  /** Piezas que se resaltan en brasa mientras dura el paso. */
  highlight: string[];
  /** Vista con la que se sigue el paso: grados y unidades de escena, en el mundo (con el equipo ya girado si toca). */
  camera: { azimuth: number; polar: number; distance: number; target: [number, number, number] };
  /** Avisos destacados (batería, variación entre modelos). */
  warning?: string;
};

export const STEPS: Step[] = [
  {
    n: 1,
    title: "Apagar, desconectar el cargador y cerrar la tapa",
    assemble: "Abrir la tapa, conectar el cargador y encender",
    action: "Apaga el equipo del todo (no en suspensión), retira el cargador y cierra la tapa.",
    assembleAction: "Abre la tapa, conecta el cargador y enciende: si arranca normal, todo ha quedado bien conectado.",
    tool: "Ninguna",
    risk: "bajo",
    riskNote: "Con el equipo encendido o en suspensión hay tensión en la placa.",
    why: "Sin alimentación externa ni sistema en marcha, nada puede arrancar ni cortocircuitarse mientras trabajas.",
    duration: 2.6,
    highlight: ["workshop.charger"],
    camera: { azimuth: -48, polar: 62, distance: 9.5, target: [-0.7, 0.6, 0] },
    warning: "Cada modelo real es distinto: sigue siempre el manual de servicio del fabricante.",
  },
  {
    n: 2,
    title: "Girar el equipo boca abajo",
    assemble: "Volver a poner el equipo boca arriba",
    action: "Dale la vuelta sobre una superficie limpia y blanda para no rayar la tapa.",
    assembleAction: "Vuelve a poner el equipo boca arriba con cuidado de no apoyar la tapa abierta.",
    tool: "Alfombrilla o paño",
    risk: "bajo",
    riskNote: "Una superficie dura o con polvo marca el aluminio.",
    why: "Todos los tornillos de acceso están en la tapa inferior.",
    duration: 2.4,
    highlight: [],
    camera: { azimuth: -22, polar: 70, distance: 12, target: [0, 1.0, 0] },
  },
  {
    n: 3,
    title: "Sacar los tornillos",
    assemble: "Atornillar la tapa inferior",
    action: "Afloja los ocho tornillos y déjalos en la bandeja en el mismo orden en que salen.",
    assembleAction: "Atornilla los ocho tornillos cada uno en su sitio, en cruz y sin apretar de más: el aluminio se pasa de rosca.",
    tool: "Destornillador Torx T5",
    risk: "bajo",
    riskNote: "Una punta que no encaja bien redondea la cabeza del tornillo.",
    why: "Guardarlos en orden importa: en muchos equipos no todos miden lo mismo.",
    duration: 6.5,
    highlight: ["chassis.screws"],
    camera: { azimuth: -12, polar: 48, distance: 9.6, target: [-0.2, 0.1, 0.45] },
  },
  {
    n: 4,
    title: "Soltar los clips y levantar la tapa inferior",
    assemble: "Encajar los clips de la tapa inferior",
    action: "Abre una esquina con una púa de plástico, recorre el borde soltando los clips y levanta la tapa.",
    assembleAction: "Apoya el borde trasero de la tapa y presiona alrededor hasta oír cada clip encajar.",
    tool: "Púa de plástico",
    risk: "medio",
    riskNote: "Una herramienta metálica raya el borde y puede tocar componentes por dentro.",
    why: "La tapa es la única barrera hasta el interior; los clips sujetan el borde aunque ya no haya tornillos.",
    duration: 3,
    highlight: ["chassis.bottomcover"],
    camera: { azimuth: -16, polar: 50, distance: 9.4, target: [0, 0.25, -0.1] },
  },
  {
    n: 5,
    title: "Desconectar la batería",
    assemble: "Conectar la batería",
    action: "Tira del conector de la batería en línea recta, sin hacer palanca sobre los cables.",
    assembleAction: "Conecta la batería en último lugar, empujando el conector recto hasta el fondo.",
    tool: "Espátula de plástico (spudger)",
    risk: "alto",
    riskNote: "Con la batería conectada, un roce con una herramienta puede cortocircuitar la placa.",
    why: "Va antes que nada: a partir de aquí cualquier pieza que toques ya no tiene tensión.",
    duration: 2.4,
    highlight: ["cable.battery"],
    camera: { azimuth: -14, polar: 46, distance: 5.2, target: [0.2, 0.15, 0.15] },
    warning: "Nunca perfores, dobles ni calientes una batería de litio. Si está hinchada, no la toques: llévala a un servicio técnico.",
  },
  {
    n: 6,
    title: "Extraer la RAM",
    assemble: "Insertar la RAM",
    action: "Separa las dos pestañas metálicas: el módulo salta unos 25°. Sácalo en ese ángulo, cogiéndolo por los bordes.",
    assembleAction: "Inserta cada módulo a 25° hasta el fondo del zócalo y bájalo hasta que las pestañas encajen solas.",
    tool: "Dedos (descargado de electricidad estática)",
    risk: "medio",
    riskNote: "La electricidad estática puede dañar los chips; no toques los contactos dorados.",
    why: "Los módulos están encima de la placa: hay que quitarlos antes de levantarla.",
    duration: 3.4,
    highlight: ["memory.ram.1.module", "memory.ram.2.module"],
    camera: { azimuth: -72, polar: 66, distance: 5.4, target: [0.74, 0.2, -0.05] },
  },
  {
    n: 7,
    title: "Extraer el SSD",
    assemble: "Instalar el SSD",
    action: "Quita el tornillo del extremo: la tarjeta se levanta unos 20°. Tira de ella en ese ángulo para sacarla del zócalo.",
    assembleAction: "Mete la tarjeta en ángulo en el zócalo, bájala y sujétala con su tornillo.",
    tool: "Destornillador Phillips #0",
    risk: "medio",
    riskNote: "Doblar la tarjeta puede romper soldaduras de los chips de memoria.",
    why: "Está atornillada sobre la placa; además, conviene ponerla a salvo pronto porque guarda los datos.",
    duration: 3.2,
    highlight: ["storage.ssd.module", "storage.ssd.screw"],
    camera: { azimuth: -10, polar: 70, distance: 5.2, target: [-0.45, 0.2, -0.05] },
  },
  {
    n: 8,
    title: "Retirar la tarjeta Wi-Fi y soltar sus antenas",
    assemble: "Instalar la tarjeta Wi-Fi y conectar sus antenas",
    action: "Suelta los dos coaxiales haciendo palanca justo debajo del conector, quita el tornillo y saca la tarjeta en ángulo.",
    assembleAction: "Instala la tarjeta en ángulo, atorníllala y presiona los coaxiales sobre sus conectores hasta notar el clic.",
    tool: "Espátula de plástico y Phillips #0",
    risk: "medio",
    riskNote: "Los conectores coaxiales son diminutos: tirar del cable lo arranca.",
    why: "Los cables de antena siguen hacia la bisagra y la pantalla: se sueltan aquí y se sacan de sus guías después.",
    duration: 3.2,
    highlight: ["io.wifi.module"],
    camera: { azimuth: -16, polar: 70, distance: 4.8, target: [-1.05, 0.2, -0.05] },
  },
  {
    n: 9,
    title: "Desconectar ventiladores y retirar la refrigeración",
    assemble: "Colocar la refrigeración y conectar los ventiladores",
    action: "Desconecta los ventiladores y afloja los tornillos de las placas frías en el orden numerado, en cruz. Levanta el conjunto: queda la pasta térmica sobre los chips.",
    assembleAction: "Pon pasta térmica nueva, coloca la refrigeración y aprieta los tornillos en el mismo orden en cruz, poco a poco. Conecta los ventiladores.",
    tool: "Phillips #0 y alcohol isopropílico para limpiar la pasta",
    risk: "medio",
    riskNote: "Aflojar un lado entero de golpe inclina la placa fría y puede agrietar el chip.",
    why: "El orden cruzado reparte la presión. La pasta vieja se limpia y se sustituye al montar.",
    duration: 4.2,
    highlight: ["cooling"],
    camera: { azimuth: -14, polar: 50, distance: 7.4, target: [0, 0.2, -0.6] },
  },
  {
    n: 10,
    title: "Retirar la batería",
    assemble: "Colocar la batería",
    action: "Quita sus tornillos y levántala recta, sin doblarla.",
    assembleAction: "Coloca la batería en su hueco, sin forzarla, y fíjala con sus tornillos.",
    tool: "Phillips #0",
    risk: "alto",
    riskNote: "Una celda doblada o perforada puede incendiarse.",
    why: "Ya está desconectada y no hay nada encima: es el momento de sacarla entera.",
    duration: 2.8,
    highlight: ["power.battery"],
    camera: { azimuth: -14, polar: 50, distance: 7.6, target: [0, 0.2, 0.5] },
    warning: "Nunca perfores, dobles ni calientes una batería de litio. Si está hinchada, no la toques: llévala a un servicio técnico.",
  },
  {
    n: 11,
    title: "Soltar cables y extraer la placa base",
    assemble: "Colocar la placa base y conectar sus cables",
    action: "Saca de sus guías los cables de antena y de ventilador, desconecta pantalla, teclado, panel táctil y altavoces, despega los puertos de sus aberturas y levanta la placa.",
    assembleAction: "Baja la placa encajando los puertos en sus aberturas, atorníllala y conecta pantalla, teclado, panel táctil y altavoces; pasa los cables por sus guías.",
    tool: "Espátula de plástico y Phillips #0",
    risk: "medio",
    riskNote: "Los conectores ZIF del teclado y el panel táctil se abren levantando la pestaña, no tirando del cable.",
    why: "La placa es lo último que separa la carcasa de lo que va pegado a ella: teclado, panel táctil y altavoces.",
    duration: 4.4,
    highlight: ["board.main"],
    camera: { azimuth: -20, polar: 54, distance: 9.6, target: [0, 0.3, -0.25] },
  },
  {
    n: 12,
    title: "Retirar altavoces, teclado y panel táctil",
    assemble: "Colocar altavoces, teclado y panel táctil",
    action: "Desatornilla los altavoces, el panel táctil y la bandeja del teclado y sácalos hacia arriba.",
    assembleAction: "Coloca teclado, panel táctil y altavoces en sus posiciones y atorníllalos.",
    tool: "Phillips #00",
    risk: "bajo",
    riskNote: "En muchos equipos el teclado va remachado a la carcasa y no se separa.",
    why: "Estaban debajo de la placa y sus cables pasaban por ella.",
    duration: 3.6,
    highlight: ["audio.speaker.left", "audio.speaker.right", "input.keyboard", "input.trackpad"],
    camera: { azimuth: -20, polar: 54, distance: 9.6, target: [0, 0.3, 0] },
  },
  {
    n: 13,
    title: "Separar la pantalla y sus capas",
    assemble: "Montar la pantalla y unirla a la carcasa",
    action: "Vuelve a girar la carcasa, suelta las bisagras y separa la tapa. Dentro: cristal, panel LCD, láminas de luz y bastidor.",
    assembleAction: "Monta las capas de la pantalla en orden, une la tapa a las bisagras y vuelve a dar la vuelta a la carcasa.",
    tool: "Phillips #00 y ventosa",
    risk: "alto",
    riskNote: "El panel es vidrio muy fino: se raja con una torsión mínima.",
    why: "La pantalla cuelga de las bisagras de la carcasa; es lo último que queda unido.",
    duration: 4,
    highlight: ["display.lcd"],
    camera: { azimuth: -30, polar: 66, distance: 12.5, target: [0, 1.4, -0.2] },
  },
];

/** Cámara del estado montado (antes del paso 1). */
export const START_CAMERA = { azimuth: -30, polar: 68, distance: 11.2, target: [0, 0.78, -0.3] as [number, number, number] };

export const DURATIONS = STEPS.map((s) => s.duration);

