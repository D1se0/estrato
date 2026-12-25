import type { Box } from "./registry";
import type { Cable } from "./cables";

/**
 * Pila de la pantalla en el sistema local de la tapa (mm): origen en el eje de bisagra, tapa cerrada,
 * pantalla hacia −Y. El cristal ocupa Y −2,38…−1,83; la cavidad de la carcasa llega a Y=1,7.
 * Capas de delante atrás: LCD (con polarizadores), difusor, lámina prismática, guía de luz con su
 * tira LED en el canto inferior, reflector y bastidor de chapa.
 */
const X = 151.6;
export const STACK = {
  /** Cavidad de la carcasa: pared interior retranqueada 3,6 mm desde el canto. */
  cavity: { inset: 3.6, x: 152.4, z: [1.1, 214.9] as [number, number], y: [-1.83, 1.7] as [number, number] },
  lcd: { x: X, z: [15.0, 210.3] as [number, number], y: [-1.83, -1.05] as [number, number] },
  diffuser: { x: X, z: [17.5, 210.3] as [number, number], y: [-1.05, -0.95] as [number, number] },
  prism: { x: X, z: [17.5, 210.3] as [number, number], y: [-0.95, -0.85] as [number, number] },
  lightGuide: { x: X, z: [17.5, 210.3] as [number, number], y: [-0.85, -0.25] as [number, number] },
  reflector: { x: X, z: [17.5, 210.3] as [number, number], y: [-0.25, -0.15] as [number, number] },
  /** Bastidor: aro lateral (Y −1,05…−0,15) y fondo (−0,15…0,15). */
  frame: { x: 152.2, z: [16.0, 210.7] as [number, number], wall: 0.3, y: [-1.05, 0.15] as [number, number] },
  led: { z: [16.4, 17.4] as [number, number], y: [-0.85, -0.25] as [number, number], pitch: 7.5, size: [3.0, 1.0] as [number, number] },
  ledFpc: { z: [16.35, 17.45] as [number, number], y: [-0.25, -0.15] as [number, number] },
  /** Tiras COF del driver: bajan del borde del LCD por detrás del bastidor hasta la placa de fuente. */
  cof: { xs: [-105, -35, 35, 105], w: 22, z: 15.5, y: [-1.05, 0.25] as [number, number] },
  sourcePcb: { x: 140, z: [19, 25] as [number, number], y: [0.25, 0.85] as [number, number] },
  edp: { x: 40, z: 22, w: 12, d: 4, y: [0.85, 1.35] as [number, number] },
  camera: { x: 30, z: [211.1, 214.6] as [number, number], y: [-0.9, -0.3] as [number, number], lensR: 1.3, micX: 24 },
  antennas: [
    { id: "io.antenna.main", x: [95, 120] as [number, number], z: [3, 12] as [number, number], y: [0.2, 0.4] as [number, number] },
    { id: "io.antenna.aux", x: [125, 150] as [number, number], z: [3, 12] as [number, number], y: [0.2, 0.4] as [number, number] },
  ],
};

export const LID_CABLES: Cable[] = [
  { id: "cable.display.lid", system: "pantalla", frame: "tapa", kind: "fpc", width: 12, thickness: 0.12, pts: [[40, 1.1, 22], [40, 1.1, 6], [40, 0.3, 1.5]], ends: ["display.edp"], bend: 2 },
  // Como en los equipos reales, el cable de la cámara corre por el canto del panel, no por el centro de la tapa.
  { id: "cable.camera", system: "pantalla", frame: "tapa", kind: "fpc", width: 4, thickness: 0.12, pts: [[-10, -0.3, 213], [-10, 0.25, 213], [-146, 0.25, 213], [-146, 0.25, 30], [-130, 0.25, 25.4]], ends: ["display.camera", "display.sourcepcb"], bend: 1.5 },
  { id: "cable.antenna.main.lid", system: "conectividad", frame: "tapa", kind: "coax", width: 1.13, thickness: 1.13, pts: [[77.6, 1.1, 1.7], [77.6, 1.1, 5], [98, 1.1, 5]], ends: ["io.antenna.main"], bend: 1.5 },
  { id: "cable.antenna.aux.lid", system: "conectividad", frame: "tapa", kind: "coax", width: 1.13, thickness: 1.13, pts: [[79, 1.1, 1.7], [79, 1.1, 3.2], [128, 1.1, 3.2]], ends: ["io.antenna.aux"], bend: 1.2 },
];

const slab = (x0: number, x1: number, y: [number, number], z: [number, number]): Box => ({ min: [x0, y[0], z[0]], max: [x1, y[1], z[1]] });

export function lidBoxes(): { id: string; boxes: Box[]; parentId?: string }[] {
  const S = STACK;
  const layer = (k: "lcd" | "diffuser" | "prism" | "lightGuide" | "reflector") => slab(-S[k].x, S[k].x, S[k].y, S[k].z);
  const f = S.frame;
  const out: { id: string; boxes: Box[]; parentId?: string }[] = [
    { id: "display.lcd", boxes: [layer("lcd")] },
    { id: "display.diffuser", boxes: [layer("diffuser")] },
    { id: "display.prism", boxes: [layer("prism")] },
    { id: "display.lightguide", boxes: [layer("lightGuide")] },
    { id: "display.reflector", boxes: [layer("reflector")] },
    {
      id: "display.frame",
      boxes: [
        slab(-f.x, f.x, [-0.15, 0.15], f.z),
        slab(-f.x, -f.x + f.wall, [f.y[0], -0.15], f.z),
        slab(f.x - f.wall, f.x, [f.y[0], -0.15], f.z),
        slab(-f.x, f.x, [f.y[0], -0.15], [f.z[1] - f.wall, f.z[1]]),
        slab(-f.x, f.x, [f.y[0], -0.15], [f.z[0], f.z[0] + f.wall]),
      ],
    },
    { id: "display.ledstrip", boxes: [slab(-X, X, S.led.y, S.led.z), slab(-X, X, S.ledFpc.y, S.ledFpc.z)], parentId: "display.frame" },
    { id: "display.cof", boxes: S.cof.xs.map((x) => slab(x - S.cof.w / 2, x + S.cof.w / 2, S.cof.y, [S.cof.z - 0.05, S.cof.z + 0.05])), parentId: "display.lcd" },
    { id: "display.sourcepcb", boxes: [slab(-S.sourcePcb.x, S.sourcePcb.x, S.sourcePcb.y, S.sourcePcb.z)], parentId: "display.cof" },
    { id: "display.edp", boxes: [slab(S.edp.x - S.edp.w / 2, S.edp.x + S.edp.w / 2, S.edp.y, [S.edp.z - S.edp.d / 2, S.edp.z + S.edp.d / 2])], parentId: "display.sourcepcb" },
    { id: "display.camera", boxes: [slab(-S.camera.x, S.camera.x, S.camera.y, S.camera.z), slab(-S.camera.lensR, S.camera.lensR, [-1.83, -0.9], [212.25 - S.camera.lensR, 212.25 + S.camera.lensR])] },
    ...S.antennas.map((a) => ({ id: a.id, boxes: [slab(a.x[0], a.x[1], a.y, a.z)] })),
    // Hojas de bisagra de la tapa (hoja + brazo hacia el barril)
    ...[-62, 62].map((x, i) => ({
      id: `display.hinge.${i ? "right" : "left"}`,
      boxes: [slab(x - 13, x + 13, [0.7, 1.6], [3, 16]), slab(x - 3, x + 3, [0.2, 1.2], [1.1, 3.6])],
    })),
  ];
  return out;
}
