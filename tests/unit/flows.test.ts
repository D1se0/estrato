import { describe, expect, it } from "vitest";
import { cumulative, pointAt } from "../../apps/web/src/engine/flows";
import { FLOWS, KEYSTROKE } from "../../apps/web/src/devices/laptop/flows";
import { LAPTOP } from "../../apps/web/src/devices/laptop/dimensions";

const inBase = ([x, y, z]: number[]) =>
  Math.abs(x!) <= LAPTOP.base.width / 2 && y! >= 0 && y! <= LAPTOP.base.height + 2 && Math.abs(z!) <= LAPTOP.base.depth / 2 + 16;

describe("flujos", () => {
  it("los tres flujos existen y solo el calor usa brasa", () => {
    expect(FLOWS.map((f) => f.id).sort()).toEqual(["calor", "datos", "energia"]);
    for (const f of FLOWS) expect(f.tone === "ember").toBe(f.id === "calor");
  });

  it("los recorridos de la base quedan dentro del equipo (salvo el aire expulsado, por detrás, y el dedo, encima)", () => {
    for (const f of [...FLOWS.flatMap((x) => x.paths), ...KEYSTROKE.stages.flatMap((s) => s.paths)])
      if (f.frame === "base") for (const p of f.pts) expect(inBase(p) || p[1]! > LAPTOP.base.height, JSON.stringify(p)).toBe(true);
  });

  it("la tecla narrada tiene seis etapas encadenadas: cada una arranca en el recorrido de la anterior", () => {
    expect(KEYSTROKE.stages).toHaveLength(6);
    for (let i = 1; i < KEYSTROKE.stages.length; i++) {
      const start = KEYSTROKE.stages[i]!.paths[0]!.pts[0]!;
      const prev = KEYSTROKE.stages[i - 1]!.paths.flatMap((p) => p.pts);
      expect(prev.some((q) => q.every((v, k) => Math.abs(v - start[k]!) < 1e-9)), `etapa ${i + 1}`).toBe(true);
    }
  });

  it("pointAt recorre la polilínea de extremo a extremo", () => {
    const pts: [number, number, number][] = [[0, 0, 0], [10, 0, 0], [10, 5, 0]];
    const cum = cumulative(pts);
    expect(cum).toEqual([0, 10, 15]);
    expect(pointAt(pts, cum, 0)).toEqual([0, 0, 0]);
    expect(pointAt(pts, cum, 12.5)).toEqual([10, 2.5, 0]);
    expect(pointAt(pts, cum, 99)).toEqual([10, 5, 0]);
  });
});
