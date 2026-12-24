import { BufferGeometry, ExtrudeGeometry, Path, Shape } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Brush, Evaluator, SUBTRACTION } from "three-bvh-csg";

/** Polígono (x, z) en unidades de escena → Shape en el plano de extrusión (u = x, v = −z). */
export function shapeFromXZ(points: [number, number][]): Shape {
  const s = new Shape();
  points.forEach(([x, z], i) => (i === 0 ? s.moveTo(x, -z) : s.lineTo(x, -z)));
  s.closePath();
  return s;
}
export function pathFromXZ(points: [number, number][]): Path {
  const p = new Path();
  points.forEach(([x, z], i) => (i === 0 ? p.moveTo(x, -z) : p.lineTo(x, -z)));
  p.closePath();
  return p;
}
export function circlePathXZ(cx: number, cz: number, r: number, seg = 10): Path {
  const p = new Path();
  for (let i = 0; i < seg; i++) {
    const a = (-i / seg) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;
    if (i === 0) p.moveTo(x, -z);
    else p.lineTo(x, -z);
  }
  p.closePath();
  return p;
}

/**
 * Placa horizontal extruida desde una Shape en planta, con bisel en todos los cantos
 * (también en los taladros). Ocupa exactamente [y0, y0 + thickness].
 */
export function horizontalPlate(shape: Shape, y0: number, thickness: number, bevel: number, bevelSegments = 2, curveSegments = 8) {
  const b = Math.min(bevel, thickness / 2 - 1e-5);
  const g = new ExtrudeGeometry(shape, {
    depth: thickness - 2 * b,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelOffset: -b,
    bevelSegments,
    curveSegments,
  });
  // Extrusión a lo largo de +Z → girar para que suba por +Y (v = −z se convierte en z).
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0 + b, 0);
  g.computeBoundingBox();
  return g;
}

/** Une varias geometrías no indexadas con los mismos atributos. */
export function merge(geos: BufferGeometry[]): BufferGeometry {
  const prepared = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of prepared) {
    if (!g.getAttribute("uv")) throw new Error("merge: falta uv");
  }
  const m = mergeGeometries(prepared, false);
  if (!m) throw new Error("merge: atributos incompatibles");
  return m;
}

/** Resta (CSG) una o varias herramientas de corte a una geometría cerrada. */
export function subtract(base: BufferGeometry, cutters: BufferGeometry[]): BufferGeometry {
  if (cutters.length === 0) return base;
  const ev = new Evaluator();
  ev.attributes = ["position", "normal", "uv"];
  ev.useGroups = false;
  const a = new Brush(base.index ? base.toNonIndexed() : base);
  const b = new Brush(merge(cutters));
  a.updateMatrixWorld();
  b.updateMatrixWorld();
  const out = ev.evaluate(a, b, SUBTRACTION);
  const g = out.geometry;
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}
