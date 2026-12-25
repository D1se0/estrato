import type { DeviceSummary } from "./schema.js";

/** Catálogo de dispositivos. Solo el portátil está construido; el resto se anuncia sin aparentar que funciona. */
export const catalog: DeviceSummary[] = [
  {
    slug: "portatil-14",
    kind: "portatil",
    status: "disponible",
    name: { es: "Portátil de 14 pulgadas", en: "14-inch laptop" },
    tagline: {
      es: "Un portátil genérico de gama media-alta, pieza a pieza.",
      en: "A generic upper-midrange laptop, part by part.",
    },
    // Piezas explorables, sin contar el equipo entero (lo comprueba tests/unit/content.test.ts).
    partCount: 33,
  },
  ...(["sobremesa", "grafica", "placa-base", "movil", "consola"] as const).map((kind) => ({
    slug: kind,
    kind,
    status: "en-preparacion" as const,
    name: {
      sobremesa: { es: "Ordenador de sobremesa", en: "Desktop computer" },
      grafica: { es: "Tarjeta gráfica", en: "Graphics card" },
      "placa-base": { es: "Placa base", en: "Motherboard" },
      movil: { es: "Teléfono móvil", en: "Smartphone" },
      consola: { es: "Consola", en: "Games console" },
    }[kind],
    tagline: { es: "En preparación.", en: "In preparation." },
    partCount: 0,
  })),
];
