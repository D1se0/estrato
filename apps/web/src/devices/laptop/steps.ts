/**
 * Riesgo, duración y vista de los 13 pasos del taller (sección 7.5); los textos están en
 * packages/content. Módulo sin dependencias de ejecución:
 * la interfaz lo importa desde el JS inicial sin arrastrar el bloque 3D. Los movimientos están en
 * disassembly.ts.
 */
export type Risk = "bajo" | "medio" | "alto";
export type Step = {
  n: number;
  risk: Risk;
  /** Duración de la animación (s). */
  duration: number;
  /** Piezas que se resaltan en brasa mientras dura el paso. */
  highlight: string[];
  /** Vista con la que se sigue el paso: grados y unidades de escena, en el mundo (con el equipo ya girado si toca). */
  camera: { azimuth: number; polar: number; distance: number; target: [number, number, number] };
};

// Pasos 6–8: plano abierto. Se ve el hueco que deja el módulo, su salida (sale de la escena) y la
// bandeja, delante a la izquierda, donde quedan los tornillos.
export const STEPS: Step[] = [
  {
    n: 1,
    risk: "bajo",
    duration: 2.6,
    highlight: ["workshop.charger"],
    camera: { azimuth: -48, polar: 62, distance: 9.5, target: [-0.7, 0.6, 0] },
  },
  {
    n: 2,
    risk: "bajo",
    duration: 2.4,
    highlight: [],
    // Se mira donde acaba el equipo (boca abajo, sobre la mesa); el giro, que lo levanta, cabe igual.
    camera: { azimuth: -22, polar: 64, distance: 10.5, target: [0, 0.45, 0.2] },
  },
  {
    n: 3,
    risk: "bajo",
    duration: 6.5,
    highlight: ["chassis.screws"],
    camera: { azimuth: -12, polar: 48, distance: 9.6, target: [-0.2, 0.1, 0.45] },
  },
  {
    n: 4,
    risk: "medio",
    duration: 3,
    highlight: ["chassis.bottomcover"],
    camera: { azimuth: -16, polar: 50, distance: 9.4, target: [0, 0.25, -0.1] },
  },
  {
    n: 5,
    risk: "alto",
    duration: 2.4,
    highlight: ["cable.battery"],
    camera: { azimuth: -14, polar: 46, distance: 5.2, target: [0.2, 0.15, 0.15] },
  },
  {
    n: 6,
    risk: "medio",
    duration: 3.4,
    highlight: ["memory.ram.1.module", "memory.ram.2.module"],
    camera: { azimuth: -48, polar: 60, distance: 7.2, target: [0.2, 0.2, 0.55] },
  },
  {
    n: 7,
    risk: "medio",
    duration: 3.2,
    highlight: ["storage.ssd.module", "storage.ssd.screw"],
    camera: { azimuth: -12, polar: 60, distance: 6.8, target: [-0.5, 0.2, 0.6] },
  },
  {
    n: 8,
    risk: "medio",
    duration: 3.2,
    highlight: ["io.wifi.module"],
    camera: { azimuth: -16, polar: 60, distance: 6.8, target: [-0.85, 0.2, 0.6] },
  },
  {
    n: 9,
    risk: "medio",
    duration: 4.2,
    highlight: ["cooling"],
    camera: { azimuth: -14, polar: 50, distance: 7.4, target: [0, 0.2, -0.6] },
  },
  {
    n: 10,
    risk: "alto",
    duration: 2.8,
    highlight: ["power.battery"],
    camera: { azimuth: -14, polar: 50, distance: 7.6, target: [0, 0.2, 0.5] },
  },
  {
    n: 11,
    risk: "medio",
    duration: 4.4,
    highlight: ["board.main"],
    camera: { azimuth: -20, polar: 54, distance: 9.6, target: [0, 0.3, -0.25] },
  },
  {
    n: 12,
    risk: "bajo",
    duration: 3.6,
    highlight: ["audio.speaker.left", "audio.speaker.right", "input.keyboard", "input.trackpad"],
    camera: { azimuth: -20, polar: 54, distance: 9.6, target: [0, 0.3, 0] },
  },
  {
    n: 13,
    risk: "alto",
    duration: 4,
    highlight: ["display.lcd"],
    camera: { azimuth: -30, polar: 66, distance: 12.5, target: [0, 1.4, -0.2] },
  },
];

/** Cámara del estado montado (antes del paso 1). */
export const START_CAMERA = { azimuth: -30, polar: 68, distance: 11.2, target: [0, 0.78, -0.3] as [number, number, number] };

export const DURATIONS = STEPS.map((s) => s.duration);

