import type { Vec3 } from "../../engine/explode";
import type { FlowDef } from "../../engine/flows";
export type { FlowId } from "../../store/explore";

/**
 * Flujos (sección 7.6). Recorridos en mm, en el sistema de la base o en el de la tapa (origen en el
 * eje de la bisagra). Pasan por los componentes reales del modelo: las coordenadas salen de
 * dimensions.ts, board/layout.ts y display.ts. Datos y energía comparten tinta y se distinguen por el
 * pulso: los datos, pequeños, juntos y rápidos; la energía, gruesa, espaciada y lenta. La brasa queda
 * para el calor.
 */

const CPU: Vec3 = [-34, 4.6, -58];
const GPU: Vec3 = [38, 4.6, -58];

export const FLOWS: FlowDef[] = [
  {
    id: "datos",
    label: "Datos",
    summary: "El SSD entrega los datos a la RAM, y de ahí pasan a la CPU, que es la única que los procesa.",
    tone: "ink",
    speed: 70,
    spacing: 10,
    size: 1.0,
    paths: [
      // Controlador del SSD → bus PCIe por la placa → RAM.
      { frame: "base", pts: [[27, 3.4, -8], [18, 5.3, -8], [-14, 5.3, -14], [-37, 5.3, -14], [-37, 3.2, -8]] },
      // RAM → controlador de memoria de la CPU.
      { frame: "base", pts: [[-37, 3.2, -14], [-37, 5.3, -24], [-34, 5.3, -46], CPU] },
    ],
  },
  {
    id: "energia",
    label: "Energía",
    summary: "El cargador entra por el USB-C, carga la batería y los reguladores convierten su tensión en la que piden CPU y memoria.",
    tone: "ink",
    speed: 30,
    spacing: 24,
    size: 2.4,
    paths: [
      // USB-C → circuito de carga → conector de la batería → batería.
      { frame: "base", pts: [[-153, 7.15, -1], [-140, 7.15, -1], [-136, 5.3, 4], [-60, 5.3, 12], [-20, 4.6, 15], [-20, 4, 30], [0, 4, 52]] },
      // Batería → reguladores (VRM) → CPU.
      { frame: "base", pts: [[-20, 4.6, 15], [-34, 5.3, -6], [-34, 5.3, -28], [-34, 5, -32], [-34, 5.3, -46], CPU] },
    ],
  },
  {
    id: "calor",
    label: "Calor",
    summary: "El calor sale del die, cruza la pasta térmica hasta la placa fría de cobre, viaja por los tubos de calor hasta las aletas y el ventilador lo expulsa por detrás.",
    tone: "ember",
    speed: 24,
    spacing: 12,
    size: 1.6,
    paths: [
      { frame: "base", pts: [CPU, [-34, 3.8, -58], [-44, 2.45, -52], [-44, 2.45, -96.5], [-104, 2.45, -96.5], [-104, 5, -100], [-104, 5, -124]] },
      { frame: "base", pts: [CPU, [-30, 3.8, -58], [-28, 2.45, -52], [-28, 2.45, -103], [-96, 2.45, -103], [-96, 5, -104], [-96, 5, -124]] },
      { frame: "base", pts: [GPU, [38, 3.8, -58], [38, 2.45, -50], [38, 2.45, -99.5], [104, 2.45, -99.5], [104, 5, -100], [104, 5, -124]] },
      // Aire que mueven los ventiladores hacia las aletas.
      { frame: "base", pts: [[-108, 4, -62], [-106, 4.4, -84], [-104, 5, -100]] },
      { frame: "base", pts: [[108, 4, -62], [106, 4.4, -84], [104, 5, -100]] },
    ],
  },
];

/** «¿Qué pasa cuando pulso una tecla?»: seis etapas narradas, cada una con su tramo de recorrido. */
export const KEYSTROKE = {
  id: "tecla",
  label: "¿Qué pasa cuando pulso una tecla?",
  speed: 55,
  spacing: 12,
  size: 1.8,
  stages: [
    {
      title: "La tecla baja",
      text: "El mecanismo de tijera mantiene el capuchón horizontal mientras baja 1,2 mm y la cúpula de goma cede bajo el dedo.",
      camera: { azimuth: -20, polar: 38, distance: 5.2, target: [-0.85, 0.95, -0.15] as [number, number, number] },
      // Del dedo a la membrana: el pulso baja sobre la tecla (el recorrido real son 1,2 mm).
      paths: [{ frame: "base" as const, pts: [[-95, 40, -12], [-95, 12.6, -12], [-95, 9.2, -12]] as [number, number, number][] }],
    },
    {
      title: "Se cierra un contacto en la membrana",
      text: "La cúpula aprieta dos láminas con pistas impresas: se toca el cruce de una fila y una columna de la matriz.",
      camera: { azimuth: -18, polar: 42, distance: 6.8, target: [-0.3, 0.9, -0.1] as [number, number, number] },
      paths: [{ frame: "base" as const, pts: [[-95, 9.2, -12], [-20, 9.2, -12], [50, 9.2, -12], [50, 9.2, 17.5]] as [number, number, number][] }],
    },
    {
      title: "El controlador lee la matriz",
      text: "El controlador de teclado barre filas y columnas mil veces por segundo, detecta el cruce y envía el código de la tecla por el cable plano a la placa base.",
      camera: { azimuth: -12, polar: 46, distance: 6.4, target: [0.2, 0.7, -0.05] as [number, number, number] },
      paths: [{ frame: "base" as const, pts: [[50, 9.2, 17.5], [50, 7.1, 17.5], [50, 6.9, 8], [50, 5.4, 2], [-10, 5.4, -20], [-34, 5.3, -46], [-34, 4.6, -58]] as [number, number, number][] }],
    },
    {
      title: "La CPU lo procesa",
      text: "Una interrupción avisa a la CPU. El sistema operativo traduce el código a una letra y se la pasa a la aplicación, que la guarda en la RAM.",
      camera: { azimuth: -16, polar: 40, distance: 6.4, target: [-0.3, 0.6, -0.4] as [number, number, number] },
      paths: [{ frame: "base" as const, pts: [[-34, 4.6, -58], [-34, 5.3, -46], [-37, 5.3, -24], [-37, 3.2, -14], [-37, 5.3, -24], [-34, 5.3, -46], [-34, 4.6, -58]] as [number, number, number][] }],
    },
    {
      title: "La GPU dibuja el fotograma",
      text: "La CPU encarga el dibujo a la GPU, que compone la ventana con la letra nueva en su memoria de vídeo (VRAM).",
      camera: { azimuth: -14, polar: 40, distance: 6.4, target: [0.2, 0.6, -0.6] as [number, number, number] },
      paths: [{ frame: "base" as const, pts: [[-34, 4.6, -58], [-10, 5.3, -64], [20, 5.3, -64], [38, 4.6, -58], [56, 5.3, -64], [66, 5.2, -68]] as [number, number, number][] }],
    },
    {
      title: "La imagen llega al panel",
      text: "La señal sale por el cable eDP, cruza la bisagra y llega a la placa fuente del panel: los cristales líquidos giran y la letra aparece. Todo en unas decenas de milisegundos.",
      camera: { azimuth: -24, polar: 70, distance: 11, target: [0, 1.25, -0.6] as [number, number, number] },
      paths: [
        { frame: "base" as const, pts: [[38, 4.6, -58], [40, 5.3, -80], [40, 6.92, -94], [40, 6.92, -106.6], [40, 9.7, -106.6]] as [number, number, number][] },
        { frame: "tapa" as const, pts: [[40, 0.3, 1.5], [40, 1.1, 6], [40, 1.1, 22], [40, 0.2, 25], [0, -1.4, 40], [0, -1.4, 110]] as [number, number, number][] },
      ],
    },
  ],
};


