import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { DeviceContent } from "../../packages/content/src/schema";
import { buildIndex, normalize, search } from "../../apps/web/src/devices/laptop/search";
import { parseShared } from "../../apps/web/src/app/urlState";
import { shuffled, ORDER_STEPS } from "../../apps/web/src/store/learn";
import { matchParts } from "../../apps/web/src/devices/laptop/catalog";

const load = (l: string) => JSON.parse(readFileSync(new URL(`../../packages/content/data/laptop/${l}.json`, import.meta.url), "utf8")) as DeviceContent;
const es = buildIndex(load("es"), load("en"));
const en = buildIndex(load("en"), load("es"));
const first = (idx: typeof es, q: string) => search(idx, q)[0]?.id;

describe("buscador", () => {
  it("normaliza tildes y mayúsculas", () => {
    expect(normalize("  Refrigeración  TÉRMICA ")).toBe("refrigeracion termica");
  });
  it("entiende sinónimos (sección 7.7)", () => {
    expect(first(es, "memoria")).toBe("ram");
    expect(first(es, "ram")).toBe("ram");
    expect(first(es, "disco duro")).toBe("ssd");
    expect(first(es, "disco")).toBe("ssd");
    expect(first(es, "ventilador")).toBe("fans");
    expect(first(es, "bateria")).toBe("battery");
    expect(first(es, "E-401")).toBe("cpu");
    expect(first(en, "hard drive")).toBe("ssd");
    expect(first(en, "memory")).toBe("ram");
    // Con el otro idioma cargado, también vale su vocabulario.
    expect(first(es, "fan")).toBe("fans");
  });
  it("una búsqueda sin sentido no devuelve nada", () => {
    expect(search(es, "zzqx")).toEqual([]);
    expect(search(es, "  ")).toEqual([]);
  });
});

describe("filtros", () => {
  it("por sistema, dificultad y ampliable", () => {
    expect(matchParts({ systems: ["memoria"], difficulty: null, upgradeable: false }).map((p) => p.id)).toEqual(["ram"]);
    expect(matchParts({ systems: [], difficulty: null, upgradeable: true }).map((p) => p.id).sort()).toEqual(["ram", "ssd", "wifi"]);
    const easy = matchParts({ systems: [], difficulty: "facil", upgradeable: false }).map((p) => p.id);
    expect(easy).toContain("ram");
    expect(easy).not.toContain("cpu");
    expect(matchParts({ systems: ["audio"], difficulty: "facil", upgradeable: false })).toEqual([]);
  });
});

describe("enlace compartible", () => {
  it("lee pieza, modo, despiece y cámara, y descarta lo que no es válido", () => {
    const s = parseShared("?pieza=ram&modo=rayosx&despiece=40&camara=-30,68,11.2,0,0.78,-0.3&lab");
    expect(s).toEqual({ part: "ram", mode: "rayosx", explode: 0.4, camera: { azimuth: -30, polar: 68, distance: 11.2, target: [0, 0.78, -0.3] } });
    const bad = parseShared("?pieza=nada&modo=raro&despiece=x&camara=1,2");
    expect(bad).toEqual({ part: null, mode: null, explode: null, camera: null });
    expect(parseShared("?despiece=250&camara=0,60,99,0,0,0").explode).toBe(1);
    expect(parseShared("?camara=0,60,99,0,0,0").camera!.distance).toBe(30);
  });
});

describe("retos", () => {
  it("el barajado es determinista, conserva los pasos y nunca sale ya ordenado", () => {
    for (let seed = 1; seed < 40; seed++) {
      const a = shuffled(ORDER_STEPS, seed);
      expect(a).toEqual(shuffled(ORDER_STEPS, seed));
      expect(a.slice().sort((x, y) => x - y)).toEqual(ORDER_STEPS);
      expect(a).not.toEqual(ORDER_STEPS);
    }
  });
});
