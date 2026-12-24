import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { profileArc, sweptSlab } from "../../apps/web/src/engine/geometry/sweptSlab";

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
