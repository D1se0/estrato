import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { profileArc, rectCorners, roundedOutline, sweptSlab } from "../../apps/web/src/engine/geometry/sweptSlab";

const slab = () =>
  sweptSlab({
    width: 3.12,
    depth: 2.21,
    cornerRadius: 0.08,
    profile: [{ inset: 0.03, y: 0 }, ...profileArc(0.03, 0.03, 0.03, -90, 0, 4), { inset: 0, y: 0.1 }, { inset: 0.01, y: 0.115 }],
  });

describe("sweptSlab", () => {
  it("las caras apuntan hacia fuera", () => {
    const g = slab();
    const pos = g.getAttribute("position");
    const nrm = g.getAttribute("normal");
    const idx = g.getIndex()!;
    const a = new Vector3(), b = new Vector3(), c = new Vector3(), centroid = new Vector3(), fn = new Vector3();
    let wrong = 0;
    for (let t = 0; t < idx.count; t += 3) {
      a.fromBufferAttribute(pos, idx.getX(t));
      b.fromBufferAttribute(pos, idx.getX(t + 1));
      c.fromBufferAttribute(pos, idx.getX(t + 2));
      fn.subVectors(c, b).cross(new Vector3().subVectors(a, b)).normalize();
      centroid.copy(a).add(b).add(c).divideScalar(3);
      const out = centroid.clone().sub(new Vector3(0, 0.0575, 0));
      if (fn.lengthSq() > 0 && fn.dot(out) < 0) wrong++;
    }
    expect(wrong).toBe(0);
    // La normal de un vértice del costado +X apunta hacia +X.
    let checked = 0;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getX(i) > 1.559 && pos.getY(i) > 0.035 && pos.getY(i) < 0.101) {
        expect(nrm.getX(i)).toBeGreaterThan(0.9);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("respeta la caja exterior", () => {
    const bb = slab().boundingBox!;
    expect(bb.max.x).toBeCloseTo(1.56, 4);
    expect(bb.max.z).toBeCloseTo(1.105, 4);
    expect(bb.min.y).toBeCloseTo(0, 6);
    expect(bb.max.y).toBeCloseTo(0.115, 6);
  });
});

type P2 = [number, number];
function inPoly(x: number, z: number, poly: P2[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i]!, [xj, zj] = poly[j]!;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
/** Cuenta caras cuya normal no separa «dentro» de «fuera» del sólido. */
function normalFaults(g: ReturnType<typeof sweptSlab>, solid: (p: Vector3) => boolean, eps = 1e-3) {
  const pos = g.getAttribute("position");
  const idx = g.getIndex()!;
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  let wrong = 0;
  for (let t = 0; t < idx.count; t += 3) {
    a.fromBufferAttribute(pos, idx.getX(t));
    b.fromBufferAttribute(pos, idx.getX(t + 1));
    c.fromBufferAttribute(pos, idx.getX(t + 2));
    const fn = new Vector3().subVectors(c, b).cross(new Vector3().subVectors(a, b));
    if (fn.length() < 1e-9) continue;
    fn.normalize();
    const m = a.clone().add(b).add(c).divideScalar(3);
    if (solid(m.clone().addScaledVector(fn, eps)) || !solid(m.clone().addScaledVector(fn, -eps))) wrong++;
  }
  return wrong;
}

describe("contornos generales", () => {
  it("una tecla Intro ISO (en L, con esquina cóncava) mira hacia fuera", () => {
    const corners = [
      { x: 0.75, z: -0.5, r: 0.05 },
      { x: 0.75, z: 0.5, r: 0.05 },
      { x: -0.5, z: 0.5, r: 0.05 },
      { x: -0.5, z: 0, r: 0.05 },
      { x: -0.75, z: 0, r: 0.05 },
      { x: -0.75, z: -0.5, r: 0.05 },
    ];
    const g = sweptSlab({ width: 0, depth: 0, cornerRadius: 0, corners, fanCenter: [0.2, 0], profile: [{ inset: 0, y: 0 }, { inset: 0, y: 0.1 }] });
    const plan = roundedOutline(corners, 0, 14);
    expect(normalFaults(g, (p) => p.y > 0 && p.y < 0.1 && inPoly(p.x, p.z, plan))).toBe(0);
  });

  it("carcasa hueca: caras exteriores e interiores bien orientadas", () => {
    const g = sweptSlab({ width: 2, depth: 1, cornerRadius: 0.1, hollow: 0.05, profile: [{ inset: 0, y: 0 }, { inset: 0, y: 0.2 }] });
    const outer = roundedOutline(rectCorners(2, 1, 0.1), 0, 14);
    const inner = roundedOutline(rectCorners(2, 1, 0.1), 0.05, 14);
    expect(normalFaults(g, (p) => p.y > 0 && p.y < 0.2 && inPoly(p.x, p.z, outer) && !inPoly(p.x, p.z, inner))).toBe(0);
  });
});
