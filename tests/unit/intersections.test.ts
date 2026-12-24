import { describe, expect, it } from "vitest";
import { boxesOverlap, buildRegistry, INTENDED_CONTACTS } from "../../apps/web/src/devices/laptop/registry";
import { LAPTOP } from "../../apps/web/src/devices/laptop/dimensions";

const parts = buildRegistry();
const allowed = new Set(INTENDED_CONTACTS.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));

describe("interior sin intersecciones no declaradas", () => {
  it("ningún par de piezas se solapa salvo los contactos declarados", () => {
    const clashes: string[] = [];
    for (let i = 0; i < parts.length; i++)
      for (let j = i + 1; j < parts.length; j++) {
        const a = parts[i]!, b = parts[j]!;
        if (a.frame !== b.frame) continue;
        if (a.parentId === b.id || b.parentId === a.id) continue;
        if (allowed.has(`${a.id}|${b.id}`)) continue;
        if (a.boxes.some((ba) => b.boxes.some((bb) => boxesOverlap(ba, bb)))) clashes.push(`${a.id} ∩ ${b.id}`);
      }
    expect(clashes).toEqual([]);
  });

  it("todo cabe dentro de la carcasa (paredes de 1,2 mm, entre la tapa inferior y la cubierta)", () => {
    const { base, bottomCover } = LAPTOP;
    const innerX = base.width / 2 - base.wall;
    const innerZ = base.depth / 2 - base.wall;
    for (const p of parts) {
      if (p.frame !== "base" || p.id.startsWith("io.") || p.id === "chassis.bottomcover") continue;
      for (const b of p.boxes) {
        expect(b.min[0], p.id).toBeGreaterThanOrEqual(-innerX);
        expect(b.max[0], p.id).toBeLessThanOrEqual(innerX);
        expect(b.min[2], p.id).toBeGreaterThanOrEqual(-innerZ);
        expect(b.max[2], p.id).toBeLessThanOrEqual(innerZ);
        expect(b.min[1], p.id).toBeGreaterThanOrEqual(bottomCover.thickness);
      }
    }
  });

  it("los contactos declarados existen de verdad", () => {
    for (const [a, b] of INTENDED_CONTACTS) {
      expect(parts.find((p) => p.id === a), a).toBeTruthy();
      expect(parts.find((p) => p.id === b), b).toBeTruthy();
    }
  });
});

describe("pila de la pantalla", () => {
  it("todo cabe en la cavidad de la tapa", async () => {
    const { STACK } = await import("../../apps/web/src/devices/laptop/display");
    const c = STACK.cavity;
    for (const p of parts.filter((q) => q.frame === "tapa")) {
      for (const b of p.boxes) {
        // Los extremos de cable y el brazo de bisagra entran en el canto macizo, alrededor del eje.
        const nearAxis = b.min[2] < c.z[0] && b.max[2] <= 4;
        if (!nearAxis) expect(b.min[2], p.id).toBeGreaterThanOrEqual(c.z[0]);
        expect(b.max[2], p.id).toBeLessThanOrEqual(c.z[1]);
        expect(Math.abs(b.min[0]), p.id).toBeLessThanOrEqual(c.x);
        expect(Math.abs(b.max[0]), p.id).toBeLessThanOrEqual(c.x);
        expect(b.min[1], p.id).toBeGreaterThanOrEqual(c.y[0] - 1e-9);
        expect(b.max[1], p.id).toBeLessThanOrEqual(c.y[1] + 1e-9);
      }
    }
  });
});
