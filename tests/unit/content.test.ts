import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { deviceContent, deviceSummary, type DeviceContent } from "../../packages/content/src/schema";
import { PARTS, PART_BY_ID } from "../../apps/web/src/devices/laptop/catalog";
import { LAYERS } from "../../apps/web/src/devices/laptop/explode";
import { catalog } from "../../packages/content/src/catalog";

const load = (l: string) => JSON.parse(readFileSync(new URL(`../../packages/content/data/laptop/${l}.json`, import.meta.url), "utf8")) as unknown;
const es = load("es");
const en = load("en");

describe("contenido", () => {
  it("cumple el esquema en los dos idiomas", () => {
    for (const [l, raw] of [["es", es], ["en", en]] as const) {
      const r = deviceContent.safeParse(raw);
      expect(r.success, `${l}: ${r.success ? "" : JSON.stringify(r.error.issues.slice(0, 3))}`).toBe(true);
      expect((raw as DeviceContent).locale).toBe(l);
    }
  });

  const ES = es as DeviceContent;
  const EN = en as DeviceContent;

  it("toda pieza tiene texto en ambos idiomas, y no hay texto de piezas que no existen", () => {
    expect(PARTS.length).toBeGreaterThanOrEqual(24);
    for (const c of [ES, EN]) {
      expect(Object.keys(c.parts).sort()).toEqual(PARTS.map((p) => p.contentKey).sort());
    }
  });

  it("cada conexión del catálogo tiene su porqué, sin referencias rotas", () => {
    for (const p of PARTS) {
      for (const link of p.connectsTo) expect(PART_BY_ID.has(link.partId), `${p.id} → ${link.partId}`).toBe(true);
      for (const c of [ES, EN]) {
        expect(Object.keys(c.parts[p.contentKey]!.connections).sort(), `${c.locale} ${p.id}`).toEqual(p.connectsTo.map((x) => x.partId).sort());
      }
    }
  });

  it("los dos idiomas tienen la misma estructura: mismas fuentes, mismo número de datos y el mismo ámbito", () => {
    for (const p of PARTS) {
      const a = ES.parts[p.contentKey]!;
      const b = EN.parts[p.contentKey]!;
      expect(b.sources.map((s) => s.url), p.id).toEqual(a.sources.map((s) => s.url));
      expect(b.specs.map((s) => s.scope), p.id).toEqual(a.specs.map((s) => s.scope));
    }
    expect(EN.steps.map((s) => Boolean(s.warning))).toEqual(ES.steps.map((s) => Boolean(s.warning)));
  });

  it("los datos curiosos están respaldados por fuentes https", () => {
    for (const c of [ES, EN]) for (const p of Object.values(c.parts)) for (const s of p.sources) expect(s.url).toMatch(/^https:\/\//);
  });

  it("el taller avisa de la batería y de que cada modelo varía", () => {
    for (const c of [ES, EN]) {
      expect(c.steps[0]!.warning).toBeTruthy();
      expect(c.steps[4]!.warning).toBeTruthy();
      expect(c.steps[9]!.warning).toBeTruthy();
    }
    expect(ES.steps[4]!.warning).toMatch(/hinchada/);
    expect(EN.steps[4]!.warning).toMatch(/swollen/);
  });

  it("cada capa del despiece tiene nombre, y cada reto apunta a una pieza que existe", () => {
    for (const c of [ES, EN]) {
      for (const l of LAYERS) expect(c.layers[l.id], `${c.locale} ${l.id}`).toBeTruthy();
      for (const f of c.challenges.find) expect(PART_BY_ID.has(f.answer), f.answer).toBe(true);
    }
    expect(EN.challenges.find.map((f) => f.answer)).toEqual(ES.challenges.find.map((f) => f.answer));
  });

  it("sin texto de relleno", () => {
    const text = JSON.stringify([ES, EN]);
    expect(text).not.toMatch(/\b(lorem|ipsum|placeholder)\b/i);
    expect(text).not.toMatch(/\b(TODO|TBD|FIXME|XXX)\b/);
  });

  it("las cifras del texto cuadran con el modelo", () => {
    // La etiqueta impresa en la batería y los datos dicen lo mismo (4 celdas en serie, 70 Wh).
    const battery = readFileSync(new URL("../../apps/web/src/devices/laptop/parts/interior/Battery.tsx", import.meta.url), "utf8");
    expect(battery).toContain("15,4 V ⎓ 4 545 mAh · 70 Wh · 4S1P");
    const v = 15.4, mah = 4545;
    expect(Math.abs((v * mah) / 1000 - 70)).toBeLessThan(0.1);
    expect(ES.parts.battery!.specs.map((s) => s.value).join(" ")).toMatch(/70 Wh.*15,4 V.*4545 mAh/);
  });

  it("cada ficha del catálogo de dispositivos cumple el esquema y no se repite", () => {
    for (const d of catalog) expect(() => deviceSummary.parse(d), d.slug).not.toThrow();
    expect(new Set(catalog.map((d) => d.slug)).size).toBe(catalog.length);
    expect(new Set(catalog.map((d) => d.kind)).size).toBe(catalog.length);
    // Lo que aún no existe no aparenta tener piezas.
    for (const d of catalog.filter((x) => x.status === "en-preparacion")) expect(d.partCount, d.slug).toBe(0);
  });
  it("el catálogo anuncia tantas piezas como tiene el portátil", () => {
    const laptop = catalog.find((d) => d.status === "disponible");
    expect(laptop?.partCount).toBe(PARTS.filter((p) => p.id !== "laptop").length);
  });
});
