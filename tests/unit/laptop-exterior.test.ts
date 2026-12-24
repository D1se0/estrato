import { describe, expect, it } from "vitest";
import { LAPTOP } from "../../apps/web/src/devices/laptop/dimensions";
import { buildLayout } from "../../apps/web/src/devices/laptop/parts/keyboard/layout";

describe("puertos", () => {
  const { base, ports } = LAPTOP;
  const flatBottom = base.underCut.height;
  const flatTop = base.height - base.topEdgeRadius;

  it("cada abertura (con su chaflán) cabe en el tramo recto de la pared", () => {
    for (const p of ports.items) {
      const o = ports.openings[p.kind];
      const lo = ports.centerY - o.h / 2 - ports.chamfer;
      const hi = ports.centerY + o.h / 2 + ports.chamfer;
      expect(lo, p.id).toBeGreaterThanOrEqual(flatBottom - 0.2);
      expect(hi, p.id).toBeLessThanOrEqual(flatTop);
    }
  });

  it("el cuerpo del conector no toca la cubierta", () => {
    for (const p of ports.items) {
      const o = ports.openings[p.kind];
      expect(ports.centerY + o.h / 2, p.id).toBeLessThan(base.deck.bottom);
    }
  });

  it("las aberturas de un mismo lado no se solapan (≥2 mm entre ellas)", () => {
    for (const side of [-1, 1]) {
      const spans = ports.items
        .filter((p) => p.side === side)
        .map((p) => {
          const w = ports.openings[p.kind].w / 2 + ports.chamfer;
          return [p.z - w, p.z + w] as const;
        })
        .sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < spans.length; i++) expect(spans[i]![0] - spans[i - 1]![1]).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("teclado ISO español", () => {
  const keys = buildLayout();
  const k = LAPTOP.keyboard;

  it("tiene la Ñ, la Ç, el Intro en L y 80 teclas", () => {
    expect(keys.find((x) => x.legend.main === "Ñ")).toBeTruthy();
    expect(keys.find((x) => x.id === "key.cedilla")).toBeTruthy();
    expect(keys.find((x) => x.shape === "iso-enter")).toBeTruthy();
    expect(keys.find((x) => x.id === "key.menor")?.legend.shift).toBe(">");
    expect(keys).toHaveLength(80);
  });

  it("ningún capuchón se sale del teclado ni se solapa con otro", () => {
    const half = [k.size[0] / 2, k.size[1] / 2];
    for (const a of keys) {
      expect(a.x - a.w / 2).toBeGreaterThanOrEqual(k.center[0] - half[0]! - 1e-6);
      expect(a.x + a.w / 2).toBeLessThanOrEqual(k.center[0] + half[0]! + 1e-6);
      expect(a.z - a.h / 2).toBeGreaterThanOrEqual(k.center[1] - half[1]! - 1e-6);
      expect(a.z + a.h / 2).toBeLessThanOrEqual(k.center[1] + half[1]! + 1e-6);
    }
    // El Intro en L ocupa su caja salvo la esquina inferior izquierda: se comprueba como caja
    // y se excluye el par Intro–Ç, que comparte fila con la parte estrecha.
    for (let i = 0; i < keys.length; i++)
      for (let j = i + 1; j < keys.length; j++) {
        const a = keys[i]!, b = keys[j]!;
        if ([a.id, b.id].includes("key.intro") && [a.id, b.id].includes("key.cedilla")) continue;
        const ox = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2);
        const oz = Math.min(a.z + a.h / 2, b.z + b.h / 2) - Math.max(a.z - a.h / 2, b.z - b.h / 2);
        expect(ox > 1e-6 && oz > 1e-6, `${a.id} ∩ ${b.id}`).toBe(false);
      }
  });

  it("la Ç no invade la parte estrecha del Intro", () => {
    const enter = keys.find((x) => x.id === "key.intro")!;
    const c = keys.find((x) => x.id === "key.cedilla")!;
    const narrowLeft = enter.x + enter.w / 2 - (1.25 * k.unit - k.gap);
    expect(c.x + c.w / 2).toBeLessThanOrEqual(narrowLeft - k.gap + 1e-6);
  });
});

describe("tapa y bisagra", () => {
  it("al girar, el canto redondeado de la tapa no baja de la cara superior de la base", () => {
    const { hinge, lid, base, closedGap } = LAPTOP;
    // El canto trasero es un semicírculo centrado en el eje: su punto más bajo está a radio del eje.
    expect(hinge.y - lid.edgeRadius).toBeCloseTo(base.height + closedGap, 6);
    expect(hinge.z - lid.edgeRadius).toBeCloseTo(-base.depth / 2, 6);
  });
});
