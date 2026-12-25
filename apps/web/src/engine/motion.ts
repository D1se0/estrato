import { Matrix4, Vector3 } from "three";
import { ease, type Vec3 } from "./explode";

/**
 * Movimientos del taller, independientes del dispositivo. Un valor continuo `s` (0 = montado,
 * n = paso n terminado) gobierna todos: cada movimiento ocurre dentro de su paso, en una subventana
 * `at` de ese paso. Las coordenadas son mm en el sistema del equipo (el de su base, Y hacia arriba),
 * salvo los del objeto raíz ("@root"), que son del mundo.
 */
export type Motion = {
  step: number;
  /** Subventana dentro del paso, 0–1. */
  at?: [number, number];
  /** Nombres de objeto de escena; "nombre#i" es la instancia i de una malla instanciada. */
  targets: string[];
  /** Traslación final (mm). */
  move?: Vec3;
  /** Giro (grados) alrededor de un eje que pasa por `pivot` (mm, posición de montaje; sigue a los movimientos previos). */
  turn?: { axis: Vec3; deg: number; pivot: Vec3 };
  /** Al terminar, la pieza se retira de la escena (se ha apartado de la mesa). */
  park?: boolean;
  /** Sonido que acompaña al final del movimiento (lo elige el dispositivo; el motor solo avisa). */
  cue?: string;
};

export const ROOT = "@root";

export function motionProgress(m: Motion, s: number) {
  const [a, b] = m.at ?? [0, 1];
  const local = s - (m.step - 1);
  return ease((local - a) / (b - a));
}

/** Movimientos de cada objetivo, en orden cronológico. */
export function motionsByTarget(motions: Motion[]): Map<string, Motion[]> {
  const out = new Map<string, Motion[]>();
  const sorted = [...motions].sort((x, y) => x.step - y.step || (x.at?.[0] ?? 0) - (y.at?.[0] ?? 0));
  for (const m of sorted)
    for (const t of m.targets) {
      const list = out.get(t);
      if (list) list.push(m);
      else out.set(t, [m]);
    }
  return out;
}

const tmpA = new Matrix4();
const tmpB = new Matrix4();
const pivot = new Vector3();
const axis = new Vector3();

/** Transformación acumulada (mm) de una lista de movimientos en el valor s. */
export function composite(list: Motion[] | undefined, s: number, out = new Matrix4()): Matrix4 {
  out.identity();
  if (!list) return out;
  for (const m of list) {
    const k = motionProgress(m, s);
    if (k === 0) continue;
    if (m.turn) {
      pivot.set(...m.turn.pivot).applyMatrix4(out);
      axis.set(...m.turn.axis).normalize();
      tmpA.makeTranslation(-pivot.x, -pivot.y, -pivot.z);
      tmpB.makeRotationAxis(axis, (m.turn.deg * k * Math.PI) / 180).multiply(tmpA);
      tmpA.makeTranslation(pivot.x, pivot.y, pivot.z).multiply(tmpB);
      out.premultiply(tmpA);
    }
    if (m.move) out.premultiply(tmpA.makeTranslation(m.move[0] * k, m.move[1] * k, m.move[2] * k));
  }
  return out;
}

/** ¿Se ha retirado ya el objetivo? (algún movimiento con park completado). */
export function isParked(list: Motion[] | undefined, s: number) {
  return Boolean(list?.some((m) => m.park && motionProgress(m, s) >= 1));
}

/** Avance lineal del paso hacia su objetivo, con la duración propia de cada paso (s). */
export function advanceStep(s: number, target: number, dt: number, durations: number[]) {
  if (s === target) return s;
  const dir = Math.sign(target - s);
  const idx = Math.min(durations.length - 1, Math.max(0, Math.floor(dir > 0 ? s : s - 1e-9)));
  // Saltos largos: se recorre más deprisa para no hacer esperar.
  const boost = Math.abs(target - s) > 1.05 ? 3 : 1;
  const next = s + (dir * dt * boost) / Math.max(0.2, durations[idx] ?? 2);
  return dir > 0 ? Math.min(target, next) : Math.max(target, next);
}
