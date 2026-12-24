import type { System } from "./registry";

/**
 * Cables y cintas flexibles de la base (mm, mundo) y de la tapa (sistema local de la tapa).
 * Los usan la geometría (barrido) y la prueba de intersecciones (cajas por tramo).
 */
export type CableKind = "fpc" | "coax" | "wires";
export type Cable = {
  id: string;
  system: System;
  frame: "base" | "tapa";
  kind: CableKind;
  /** FPC: ancho y grosor. Coaxial: diámetro en `width`. Mazo de hilos: ancho del mazo y diámetro de hilo. */
  width: number;
  thickness: number;
  pts: [number, number, number][];
  /** Pieza a la que se conecta cada extremo (contactos declarados). */
  ends: string[];
  /** Radio de curvatura en los quiebros. */
  bend?: number;
  /** Eje en el que se reparten los hilos de un mazo (por defecto X). */
  spread?: "x" | "y" | "z";
  /** Clavija al final del recorrido (mazos de hilos): centro y tamaño. */
  plug?: { at: [number, number, number]; size: [number, number, number] };
};

const plugUnder = (x: number, z: number, w: number): Cable["plug"] => ({ at: [x, 4.1, z], size: [w + 0.4, 1.0, 3.0] });

export const CABLES: Cable[] = [
  // Base
  { id: "cable.display.base", system: "pantalla", frame: "base", kind: "fpc", width: 12, thickness: 0.12, pts: [[40, 6.92, -94], [40, 6.92, -106.6], [40, 9.7, -106.6]], ends: ["board.main"], bend: 1.2 },
  { id: "cable.keyboard", system: "entrada", frame: "base", kind: "fpc", width: 16, thickness: 0.12, pts: [[50, 6.92, 8], [50, 6.92, 14], [50, 7.1, 17.5]], ends: ["board.main", "input.keyboard"], bend: 2 },
  { id: "cable.trackpad", system: "entrada", frame: "base", kind: "fpc", width: 8, thickness: 0.12, pts: [[0, 6.92, 15], [0, 6.92, 27.5], [0, 7.5, 30.5]], ends: ["board.main", "input.trackpad"], bend: 2 },
  { id: "cable.battery", system: "energia", frame: "base", kind: "wires", width: 5, thickness: 0.6, pts: [[-20, 4.1, 16.4], [-20, 4.1, 24]], ends: ["board.main", "power.battery"], plug: plugUnder(-20, 15, 7) },
  { id: "cable.fan.left", system: "refrigeracion", frame: "base", kind: "wires", width: 1.8, thickness: 0.6, pts: [[-77.5, 4.85, -84], [-73, 4.85, -84], [-73, 4.1, -84], [-72.6, 4.1, -84]], ends: ["cooling.fan.left", "board.main"], bend: 0.4, spread: "z", plug: plugUnder(-70, -84, 5) },
  { id: "cable.fan.right", system: "refrigeracion", frame: "base", kind: "wires", width: 1.8, thickness: 0.6, pts: [[77.5, 4.85, -84], [73, 4.85, -84], [73, 4.1, -84], [72.6, 4.1, -84]], ends: ["cooling.fan.right", "board.main"], bend: 0.4, spread: "z", plug: plugUnder(70, -84, 5) },
  { id: "cable.speaker.left", system: "audio", frame: "base", kind: "wires", width: 1.2, thickness: 0.6, pts: [[-136, 4.4, 22.5], [-136, 4.4, 19.8], [-100, 4.4, 19.8], [-100, 4.1, 15.6]], ends: ["audio.speaker.left", "board.main"], bend: 2, spread: "y", plug: plugUnder(-100, 14, 5) },
  { id: "cable.speaker.right", system: "audio", frame: "base", kind: "wires", width: 1.2, thickness: 0.6, pts: [[136, 4.4, 22.5], [136, 4.4, 19.8], [100, 4.4, 19.8], [100, 4.1, 15.6]], ends: ["audio.speaker.right", "board.main"], bend: 2, spread: "y", plug: plugUnder(100, 14, 5) },
  { id: "cable.antenna.main", system: "conectividad", frame: "base", kind: "coax", width: 1.13, thickness: 1.13, pts: [[114, 3.8, -12], [114, 3.8, -25.6], [74.6, 3.8, -25.6], [74.6, 3.8, -107.8], [77.6, 3.8, -107.8], [77.6, 9.4, -107.8]], ends: ["io.wifi"], bend: 3 },
  { id: "cable.antenna.aux", system: "conectividad", frame: "base", kind: "coax", width: 1.13, thickness: 1.13, pts: [[118, 3.8, -12], [118, 3.8, -27], [76, 3.8, -27], [76, 3.8, -106.4], [79, 3.8, -106.4], [79, 9.4, -106.4]], ends: ["io.wifi"], bend: 3 },
];

/** Cajas por tramo para la prueba de intersecciones (inflado por medio ancho y medio grosor). */
export function cableBoxes(c: Cable) {
  const hw = c.kind === "coax" ? c.width / 2 : c.width / 2;
  const ht = c.kind === "coax" ? c.width / 2 : c.kind === "wires" ? c.thickness / 2 : c.thickness / 2;
  const boxes: { min: [number, number, number]; max: [number, number, number] }[] = [];
  for (let i = 1; i < c.pts.length; i++) {
    const a = c.pts[i - 1]!, b = c.pts[i]!;
    // El ancho se mide perpendicular al tramo en el plano horizontal; el grosor, en vertical o a lo largo de Z.
    const alongX = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]);
    const ex = c.kind === "fpc" ? hw : alongX ? 0 : hw;
    const ez = c.kind === "fpc" ? ht : alongX ? hw : ht;
    const ey = ht;
    boxes.push({
      min: [Math.min(a[0], b[0]) - ex, Math.min(a[1], b[1]) - ey, Math.min(a[2], b[2]) - ez],
      max: [Math.max(a[0], b[0]) + ex, Math.max(a[1], b[1]) + ey, Math.max(a[2], b[2]) + ez],
    });
  }
  if (c.plug) {
    const [x, y, z] = c.plug.at;
    const [w, h, d] = c.plug.size;
    boxes.push({ min: [x - w / 2, y - h / 2, z - d / 2], max: [x + w / 2, y + h / 2, z + d / 2] });
  }
  return boxes;
}
