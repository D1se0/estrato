import { BoxGeometry, type BufferGeometry, LatheGeometry, Vector2, Vector3 } from "three";
import { fuse } from "../../../../engine/geometry/merge";
import { circle, filleted, sweep } from "../../../../engine/geometry/sweep";
import { LAPTOP } from "../../dimensions";
import type { Key } from "./layout";

/**
 * Mecanismo de tecla de tijera (mm, coordenadas del mundo):
 *  - placa base de chapa (7,2–7,5) y membrana de tres capas (7,5–7,8);
 *  - cúpula de goma centrada (7,8–9,6) que empuja el capuchón de vuelta;
 *  - tijera: dos marcos que se cruzan en el pivote central;
 *  - estabilizadores de alambre en las teclas largas.
 */
const K = LAPTOP.keyboard;
export const MECH = { plate: [K.plateBottom, 7.5] as [number, number], membrane: [7.5, 7.8] as [number, number], domeTop: 9.6, scissorDepth: 9.5 };

export function domeGeometry() {
  const y0 = MECH.membrane[1];
  const pts = [
    new Vector2(0.001, y0 + 1.55),
    new Vector2(1.35, y0 + 1.55),
    new Vector2(1.5, y0 + 1.4),
    new Vector2(1.7, y0 + 0.9),
    new Vector2(2.4, y0 + 0.35),
    new Vector2(2.9, y0 + 0.12),
    new Vector2(2.95, y0),
  ];
  const g = new LatheGeometry(pts, 16);
  // Lathe gira alrededor de Y y, con estos puntos de arriba abajo, las normales miran hacia dentro: se invierte.
  const idx = g.index!;
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i);
    idx.setX(i, idx.getX(i + 2));
    idx.setX(i + 2, a);
  }
  g.computeVertexNormals();
  return g;
}

/** Tijera de 1u centrada en el origen (en planta); se escala en Z para las teclas bajas. */
export function scissorGeometry() {
  const parts: BufferGeometry[] = [];
  const d = MECH.scissorDepth;
  const tilt = 0.17;
  const yC = MECH.membrane[1] + 0.85;
  const frame = (half: number, crossAt: number, sign: number) => {
    const bars: BufferGeometry[] = [];
    for (const sx of [-1, 1]) {
      const b = new BoxGeometry(0.9, 0.45, d);
      b.translate(sx * half, 0, 0);
      bars.push(b);
    }
    const cross = new BoxGeometry(2 * half + 0.9, 0.45, 0.9);
    cross.translate(0, 0, crossAt);
    bars.push(cross);
    const f = fuse(bars);
    f.rotateX(sign * tilt);
    f.translate(0, yC, 0);
    return f;
  };
  parts.push(frame(4.9, d / 2 - 0.45, 1), frame(3.6, -d / 2 + 0.45, -1));
  // Pivotes
  for (const sx of [-1, 1]) {
    const p = new BoxGeometry(0.6, 0.6, 0.6);
    p.translate(sx * 4.25, yC, 0);
    parts.push(p);
  }
  return fuse(parts);
}

/** Estabilizadores de alambre para teclas de 2u o más (espacio, mayúsculas, retroceso, Intro). */
export function stabilizers(keys: Key[]) {
  const u = K.unit;
  const y0 = MECH.membrane[1] + 0.3;
  const wires: BufferGeometry[] = [];
  for (const k of keys) {
    if (k.w < 1.9 * u || k.shape) continue;
    const hx = k.w / 2 - 4.5;
    const z = k.z + 3.2;
    const pts = [
      new Vector3(k.x - hx, y0 + 1.2, z - 2.2),
      new Vector3(k.x - hx, y0, z),
      new Vector3(k.x + hx, y0, z),
      new Vector3(k.x + hx, y0 + 1.2, z - 2.2),
    ];
    wires.push(sweep(filleted(pts, 0.8, 6), circle(0.32, 8), { transport: true }));
    for (const sx of [-1, 1]) {
      const clip = new BoxGeometry(2.2, 1.2, 2.2);
      clip.translate(k.x + sx * hx, y0 + 0.4, z - 1.4);
      wires.push(clip);
    }
  }
  return wires.length ? fuse(wires) : null;
}
