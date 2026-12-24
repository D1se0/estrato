import { describe, expect, it } from "vitest";
import { ease, layerOffset, liftAt, windowProgress, dampToward } from "../../apps/web/src/engine/explode";
import { LAYERS, layerOfRegistryPart } from "../../apps/web/src/devices/laptop/explode";
import { boxesOverlap, buildRegistry, INTENDED_CONTACTS, type Box } from "../../apps/web/src/devices/laptop/registry";
import { LAPTOP } from "../../apps/web/src/devices/laptop/dimensions";

const layerById = new Map(LAYERS.map((l) => [l.id, l]));
const parts = buildRegistry();
const allowed = new Set(INTENDED_CONTACTS.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));

/** Caja en el sistema de la base: las piezas de la tapa se trasladan con la tapa cerrada. */
function toBase(b: Box, frame: "base" | "tapa"): Box {
  if (frame === "base") return b;
  const dy = LAPTOP.hinge.y, dz = LAPTOP.hinge.z;
  return { min: [b.min[0], b.min[1] + dy, b.min[2] + dz], max: [b.max[0], b.max[1] + dy, b.max[2] + dz] };
}
function moved(b: Box, off: [number, number, number]): Box {
  return { min: [b.min[0] + off[0], b.min[1] + off[1], b.min[2] + off[2]], max: [b.max[0] + off[0], b.max[1] + off[1], b.max[2] + off[2]] };
}

describe("despiece", () => {
  it("la curva arranca y termina exactamente en 0 y 1, sin rebote", () => {
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    let prev = 0;
    for (let x = 0; x <= 1.0001; x += 0.01) {
      const v = ease(x);
      expect(v).toBeGreaterThanOrEqual(prev);
      expect(v).toBeLessThanOrEqual(1);
      prev = v;
    }
  });

  it("0 → 1 → 0 devuelve exactamente la posición inicial", () => {
    // Recorre el valor amortiguado como lo hace el motor y vuelve a cero.
    let t = 0;
    for (let i = 0; i < 400; i++) t = dampToward(t, 1, 1 / 60);
    expect(t).toBe(1);
    for (let i = 0; i < 400; i++) t = dampToward(t, 0, 1 / 60);
    expect(t).toBe(0);
    for (const l of LAYERS) expect(layerOffset(l, t)).toEqual([0, 0, 0]);
    expect(liftAt(LAYERS, 0)).toBe(0);
  });

  it("interrumpir a mitad y revertir no salta", () => {
    let t = 0;
    for (let i = 0; i < 20; i++) t = dampToward(t, 1, 1 / 60);
    const mid = t;
    const next = dampToward(mid, 0, 1 / 60);
    expect(Math.abs(next - mid)).toBeLessThan(0.05);
    expect(next).toBeLessThan(mid);
  });

  it("toda pieza del registro tiene capa", () => {
    for (const p of parts) expect(layerById.has(layerOfRegistryPart(p.id)), p.id).toBe(true);
  });

  it("ninguna pieza atraviesa a otra en ningún instante del despiece", () => {
    const clashes = new Set<string>();
    const items = parts.map((p) => ({ p, layer: layerById.get(layerOfRegistryPart(p.id))! }));
    for (let t = LAYERS.reduce((m, l) => Math.min(m, l.start), 1); t <= 1.0001; t += 0.0025) {
      const boxes = items.map(({ p, layer }) => p.boxes.map((b) => moved(toBase(b, p.frame), layerOffset(layer, t))));
      for (let i = 0; i < items.length; i++)
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i]!.p, b = items[j]!.p;
          if (items[i]!.layer === items[j]!.layer) continue;
          if (a.parentId === b.id || b.parentId === a.id || allowed.has(`${a.id}|${b.id}`)) continue;
          if (boxes[i]!.some((x) => boxes[j]!.some((y) => boxesOverlap(x, y)))) clashes.add(`${a.id} ∩ ${b.id} (t=${t.toFixed(3)})`);
        }
      if (clashes.size > 10) break;
    }
    expect([...clashes]).toEqual([]);
  });

  it("piezas apiladas que se solapan en planta nunca se acercan (no hay túnel entre muestras)", () => {
    const bad: string[] = [];
    const items = parts.map((p) => ({ p, layer: layerById.get(layerOfRegistryPart(p.id))!, boxes: p.boxes.map((b) => toBase(b, p.frame)) }));
    for (const A of items)
      for (const B of items) {
        if (A === B || A.layer === B.layer || A.layer.offset[0] || B.layer.offset[0]) continue;
        const stacked = A.boxes.some((a) =>
          B.boxes.some((b) => a.min[0] < b.max[0] && b.min[0] < a.max[0] && a.min[2] < b.max[2] && b.min[2] < a.max[2] && a.min[1] >= b.max[1] - 1e-6),
        );
        if (!stacked) continue;
        for (let t = 0; t <= 1; t += 0.01) {
          if (layerOffset(A.layer, t)[1] < layerOffset(B.layer, t)[1] - 1e-9) {
            bad.push(`${A.p.id} sobre ${B.p.id} (t=${t.toFixed(2)})`);
            break;
          }
        }
      }
    expect(bad).toEqual([]);
  });

  it("los puertos salen de la pared antes de que suba la carcasa", () => {
    const top = layerById.get("chassis.topcase")!;
    for (const id of ["io.ports.left", "io.ports.right"]) {
      const l = layerById.get(id)!;
      // A t = inicio de la carcasa, el puerto ha recorrido al menos los 10,4 mm de su cuerpo + 0,6 mm.
      expect(Math.abs(l.offset[0]) * windowProgress(top.start, l.start, l.end)).toBeGreaterThanOrEqual(11);
    }
  });
});
