import { describe, expect, it } from "vitest";
import { Matrix4, Vector3 } from "three";
import { advanceStep, composite, isParked, motionProgress, motionsByTarget, ROOT } from "../../apps/web/src/engine/motion";
import { actorOfRegistryPart, DURATIONS, MOTIONS, STEPS } from "../../apps/web/src/devices/laptop/disassembly";
import { LAPTOP } from "../../apps/web/src/devices/laptop/dimensions";
import { buildRegistry, INTENDED_CONTACTS, type Box } from "../../apps/web/src/devices/laptop/registry";

const parts = buildRegistry();
const allowed = new Set(INTENDED_CONTACTS.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
const byTarget = motionsByTarget(MOTIONS);

function toBase(b: Box, frame: "base" | "tapa"): Box {
  if (frame === "base") return b;
  const dy = LAPTOP.hinge.y, dz = LAPTOP.hinge.z;
  return { min: [b.min[0], b.min[1] + dy, b.min[2] + dz], max: [b.max[0], b.max[1] + dy, b.max[2] + dz] };
}

const IDENT = new Matrix4();
/** Caja orientada: centro, tres ejes unitarios y semiejes. */
type OBB = { c: Vector3; u: Vector3[]; e: number[] };
function obbOf(b: Box, m: Matrix4): OBB {
  const c = new Vector3((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2).applyMatrix4(m);
  const u = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)].map((a) => a.transformDirection(m));
  return { c, u, e: [0, 1, 2].map((k) => (b.max[k]! - b.min[k]!) / 2) };
}
/** Prueba de ejes separadores (15 ejes). Solape real mayor que eps en todos los ejes. */
function obbOverlap(A: OBB, B: OBB, eps = 1e-6) {
  const d = B.c.clone().sub(A.c);
  const axes: Vector3[] = [...A.u, ...B.u];
  for (const a of A.u) for (const b of B.u) {
    const x = a.clone().cross(b);
    if (x.lengthSq() > 1e-10) axes.push(x.normalize());
  }
  for (const L of axes) {
    const ra = A.e.reduce((s, e, i) => s + e * Math.abs(A.u[i]!.dot(L)), 0);
    const rb = B.e.reduce((s, e, i) => s + e * Math.abs(B.u[i]!.dot(L)), 0);
    if (Math.abs(d.dot(L)) >= ra + rb - eps) return false;
  }
  return true;
}

describe("taller", () => {
  it("hay 13 pasos, numerados en orden, con herramienta, riesgo y motivo", () => {
    expect(STEPS.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    for (const s of STEPS) {
      expect(s.tool.length, `paso ${s.n}`).toBeGreaterThan(2);
      expect(s.why.length, `paso ${s.n}`).toBeGreaterThan(20);
      expect(s.assemble.length, `paso ${s.n}`).toBeGreaterThan(5);
    }
  });

  it("los avisos de batería aparecen al tocarla", () => {
    for (const n of [5, 10]) expect(STEPS[n - 1]!.warning).toMatch(/hinchada/);
  });

  it("cada movimiento cae dentro de su paso", () => {
    for (const m of MOTIONS) {
      expect(m.step).toBeGreaterThanOrEqual(1);
      expect(m.step).toBeLessThanOrEqual(13);
      const [a, b] = m.at ?? [0, 1];
      expect(a).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThanOrEqual(1.0001);
      expect(b).toBeGreaterThan(a);
    }
  });

  it("0 → 13 → 0 devuelve exactamente el montaje", () => {
    let s = 0;
    for (let i = 0; i < 100000 && s !== 13; i++) s = advanceStep(s, 13, 1 / 60, DURATIONS);
    expect(s).toBe(13);
    for (let i = 0; i < 100000 && s !== 0; i++) s = advanceStep(s, 0, 1 / 60, DURATIONS);
    expect(s).toBe(0);
    for (const list of byTarget.values()) {
      expect(composite(list, s).equals(new Matrix4())).toBe(true);
      expect(isParked(list, s)).toBe(false);
    }
  });

  it("revertir a mitad de un paso no salta", () => {
    let s = 0;
    for (let i = 0; i < 40; i++) s = advanceStep(s, 1, 1 / 60, DURATIONS);
    const back = advanceStep(s, 0, 1 / 60, DURATIONS);
    expect(Math.abs(back - s)).toBeLessThan(0.02);
  });

  it("al final del paso 2 el equipo está boca abajo, y al final del 13 otra vez boca arriba", () => {
    const root = byTarget.get(ROOT)!;
    const up = (s: number) => new Vector3(0, 1, 0).transformDirection(composite(root, s)).y;
    expect(up(2)).toBeCloseTo(-1, 6);
    expect(up(13)).toBeCloseTo(1, 6);
    // Gira en el aire: el punto más bajo nunca baja de la mesa.
    const H = LAPTOP.hinge.y + LAPTOP.lid.thickness / 2;
    for (const s0 of [1, 12]) for (let s = s0; s <= s0 + 1; s += 0.002) {
      const m = composite(root, s);
      let low = Infinity;
      for (const x of [-156, 156]) for (const y of [0, H]) low = Math.min(low, new Vector3(x, y, 0).applyMatrix4(m).y);
      expect(low, `s=${s.toFixed(3)}`).toBeGreaterThan(-0.5);
    }
  });

  it("al empezar el paso 13 no queda nada en la bandeja (giraría con el equipo)", () => {
    for (const t of ["chassis.screws", "storage.ssd.screw", "io.wifi.screw"]) {
      expect(isParked(byTarget.get(t), 12.02), t).toBe(false);
      expect(isParked(byTarget.get(t), 12.03), t).toBe(true);
    }
    // Las instancias de los tornillos cuelgan del grupo que se recoge.
    expect(MOTIONS.some((m) => m.targets.some((x) => x.startsWith("chassis.screws.heads#")))).toBe(true);
  });

  it("toda pieza del registro tiene actor de taller", () => {
    for (const p of parts) expect(() => actorOfRegistryPart(p.id)).not.toThrow();
  });

  it("ninguna pieza atraviesa a otra mientras se desmonta", () => {
    const items = parts.map((p) => {
      const actor = actorOfRegistryPart(p.id);
      return { p, actor, list: actor ? byTarget.get(actor) : undefined, boxes: p.boxes.map((b) => toBase(b, p.frame)) };
    });
    const clashes = new Set<string>();
    const mat = new Matrix4();
    for (let s = 0; s <= 13.0001; s += 0.002) {
      const step = Math.min(13, Math.floor(s) + 1);
      const now = items.map((it) => {
        if (!it.list || isParked(it.list, s)) return { boxes: it.boxes.map((x) => obbOf(x, IDENT)), gone: isParked(it.list, s), moving: false };
        composite(it.list, s, mat);
        const moving = it.list.some((m) => {
          const k = motionProgress(m, s);
          return m.step === step && k > 0 && k < 1;
        });
        return { boxes: it.boxes.map((b) => obbOf(b, mat)), gone: false, moving };
      });
      for (let i = 0; i < items.length; i++) {
        if (!now[i]!.moving) continue;
        for (let j = 0; j < items.length; j++) {
          if (i === j || now[j]!.gone) continue;
          const a = items[i]!, b = items[j]!;
          if (a.actor && a.actor === b.actor) continue;
          if (a.p.parentId === b.p.id || b.p.parentId === a.p.id || allowed.has(`${a.p.id}|${b.p.id}`)) continue;
          if (now[i]!.boxes.some((x) => now[j]!.boxes.some((y) => obbOverlap(x, y)))) clashes.add(`${a.p.id} ∩ ${b.p.id} (paso ${step}, s=${s.toFixed(3)})`);
        }
      }
      if (clashes.size > 12) break;
    }
    expect([...clashes]).toEqual([]);
  }, 60000);
});
