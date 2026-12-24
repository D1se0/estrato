import type { Vec3 } from "./explode";

/** Un flujo: recorridos (mm) con pulsos que avanzan a velocidad constante. */
export type FlowPath = { frame: "base" | "tapa"; pts: Vec3[] };
export type FlowDef = {
  id: string;
  label: string;
  summary: string;
  /** "ink": tono de tinta del ambiente; "ember": reservado al calor. */
  tone: "ink" | "ember";
  /** mm por segundo. */
  speed: number;
  /** mm entre pulsos. */
  spacing: number;
  /** Radio del pulso (mm). */
  size: number;
  paths: FlowPath[];
};

/** Longitudes acumuladas de una polilínea. */
export function cumulative(pts: Vec3[]) {
  const out = [0];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    out.push(out[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  }
  return out;
}

/** Punto a la distancia d de la polilínea (d en 0..longitud). */
export function pointAt(pts: Vec3[], cum: number[], d: number, out: Vec3 = [0, 0, 0]): Vec3 {
  const total = cum[cum.length - 1]!;
  const x = Math.min(Math.max(d, 0), total);
  let i = 1;
  while (i < cum.length - 1 && cum[i]! < x) i++;
  const a = pts[i - 1]!, b = pts[i]!;
  const seg = cum[i]! - cum[i - 1]!;
  const k = seg > 0 ? (x - cum[i - 1]!) / seg : 0;
  out[0] = a[0] + (b[0] - a[0]) * k;
  out[1] = a[1] + (b[1] - a[1]) * k;
  out[2] = a[2] + (b[2] - a[2]) * k;
  return out;
}
