import type { System } from "./registry";

export type Replaceable = "si" | "con-cuidado" | "no";
export type LinkKind = "datos" | "energia" | "calor" | "mecanica";
export type Difficulty = "facil" | "media" | "dificil";

/** Sistemas en el orden en que se presentan: de fuera hacia dentro. */
export const SYSTEMS: System[] = ["chasis", "pantalla", "entrada", "placa", "memoria", "almacenamiento", "refrigeracion", "energia", "conectividad", "audio"];

/** Dificultad para llegar a la pieza, por el paso del taller en el que queda a la vista. */
export function difficultyOf(part: { reach: number }): Difficulty {
  if (part.reach <= 7) return "facil";
  if (part.reach <= 10) return "media";
  return "dificil";
}

/**
 * Pieza explorable (modelo de datos de la sección 3). La posición y el tamaño no se escriben aquí:
 * las cotas se miden en vivo sobre la escena y el desplazamiento viene de la capa de despiece
 * (`explode.ts`). `objects` son los nombres de objeto de la escena que forman la pieza.
 *
 * Los textos, en ambos idiomas, están en packages/content (clave `contentKey`).
 */
export type PartView = { id: "left" | "right"; objects: string[]; camera: { azimuth: number; polar: number } };

export type Part = {
  id: string;
  parentId?: string;
  system: System;
  objects: string[];
  partNo: string;
  /** Paso del taller en el que la pieza queda a la vista o sale (0: sin abrir el equipo). */
  reach: number;
  /** Se puede ampliar (más capacidad o un estándar más nuevo), no solo sustituir. */
  upgradeable?: boolean;
  connectsTo: { partId: string; kind: LinkKind }[];
  replaceable: Replaceable;
  /** Vista preferida, en grados. La distancia se ajusta al tamaño medido. */
  camera: { azimuth: number; polar: number };
  /**
   * Vistas parciales para piezas repartidas por el equipo: cada una encuadra solo sus objetos.
   * La primera es la que se abre al elegir la pieza.
   */
  views?: PartView[];
  /** Es interior: solo se ve con el equipo abierto, en rayos X o en corte. */
  interior?: boolean;
  contentKey: string;
};

const TOP = { azimuth: -24, polar: 52 };
const BELOW = { azimuth: -24, polar: 124 };
const p = (part: Omit<Part, "contentKey">): Part => ({ ...part, contentKey: part.id });

export const PARTS: Part[] = [
  p({ id: "laptop", system: "chasis", objects: ["device.laptop"], partNo: "E-000", reach: 0, connectsTo: [], replaceable: "no", camera: { azimuth: -30, polar: 68 } }),

  // Pantalla
  p({ id: "display", parentId: "laptop", system: "pantalla", objects: ["display.lid"], partNo: "E-100", reach: 13, connectsTo: [{ partId: "board", kind: "datos" }, { partId: "hinges", kind: "mecanica" }], replaceable: "con-cuidado", camera: { azimuth: -20, polar: 70 } }),
  p({ id: "display.cover", parentId: "display", system: "chasis", objects: ["display.cover", "display.hinges"], partNo: "E-101", reach: 13, connectsTo: [{ partId: "hinges", kind: "mecanica" }], replaceable: "con-cuidado", camera: TOP }),
  p({ id: "display.glass", parentId: "display", system: "pantalla", objects: ["display.glass", "display.camera"], partNo: "E-102", reach: 13, connectsTo: [{ partId: "display.lcd", kind: "mecanica" }], replaceable: "no", camera: BELOW }),
  p({ id: "display.lcd", parentId: "display", system: "pantalla", objects: ["display.lcd"], partNo: "E-103", reach: 13, connectsTo: [{ partId: "display.electronics", kind: "datos" }], replaceable: "con-cuidado", camera: BELOW }),
  p({ id: "display.backlight", parentId: "display", system: "pantalla", objects: ["display.diffuser", "display.prism", "display.lightguide", "display.ledstrip", "display.reflector"], partNo: "E-104", reach: 13, connectsTo: [{ partId: "display.electronics", kind: "energia" }], replaceable: "no", camera: BELOW }),
  p({ id: "display.frame", parentId: "display", system: "pantalla", objects: ["display.frame"], partNo: "E-105", reach: 13, connectsTo: [{ partId: "display.lcd", kind: "mecanica" }], replaceable: "no", camera: TOP }),
  p({ id: "display.electronics", parentId: "display", system: "pantalla", objects: ["display.cof", "display.sourcepcb", "cable.display.lid"], partNo: "E-106", reach: 13, connectsTo: [{ partId: "display.lcd", kind: "datos" }, { partId: "board", kind: "datos" }], replaceable: "no", camera: TOP }),
  p({ id: "display.camera", parentId: "display", system: "pantalla", objects: ["display.cameramodule", "cable.camera"], partNo: "E-107", reach: 13, connectsTo: [{ partId: "board", kind: "datos" }], replaceable: "con-cuidado", camera: TOP }),
  p({ id: "antennas", parentId: "display", system: "conectividad", objects: ["io.antennas", "cable.antenna.main.lid", "cable.antenna.aux.lid"], partNo: "E-108", reach: 13, connectsTo: [{ partId: "wifi", kind: "datos" }], replaceable: "con-cuidado", camera: TOP }),

  // Chasis de la base
  p({ id: "topcase", parentId: "laptop", system: "chasis", objects: ["chassis.topcase", "chassis.ribs"], partNo: "E-200", reach: 13, connectsTo: [{ partId: "bottomcover", kind: "mecanica" }, { partId: "keyboard", kind: "mecanica" }], replaceable: "no", camera: TOP }),
  p({ id: "hinges", parentId: "laptop", system: "chasis", objects: ["chassis.hinges"], partNo: "E-201", reach: 13, connectsTo: [{ partId: "topcase", kind: "mecanica" }, { partId: "display", kind: "mecanica" }], replaceable: "con-cuidado", interior: true, camera: TOP }),
  p({ id: "bottomcover", parentId: "laptop", system: "chasis", objects: ["chassis.bottomcover"], partNo: "E-202", reach: 4, connectsTo: [{ partId: "topcase", kind: "mecanica" }], replaceable: "si", camera: BELOW }),
  p({ id: "screws", parentId: "bottomcover", system: "chasis", objects: ["chassis.screws"], partNo: "E-203", reach: 3, connectsTo: [{ partId: "topcase", kind: "mecanica" }], replaceable: "si", camera: BELOW }),

  // Entrada
  p({ id: "keyboard", parentId: "laptop", system: "entrada", objects: ["input.keyboard", "cable.keyboard"], partNo: "E-300", reach: 12, connectsTo: [{ partId: "board", kind: "datos" }], replaceable: "con-cuidado", camera: TOP }),
  p({ id: "keycaps", parentId: "keyboard", system: "entrada", objects: ["input.keyboard.caps"], partNo: "E-301", reach: 0, connectsTo: [{ partId: "keyboard.mechanism", kind: "mecanica" }], replaceable: "si", camera: TOP }),
  p({ id: "keyboard.mechanism", parentId: "keyboard", system: "entrada", objects: ["input.keyboard.mechanism"], partNo: "E-302", reach: 12, connectsTo: [{ partId: "keyboard", kind: "mecanica" }], replaceable: "no", interior: true, camera: TOP }),
  p({ id: "trackpad", parentId: "laptop", system: "entrada", objects: ["input.trackpad", "cable.trackpad"], partNo: "E-303", reach: 12, connectsTo: [{ partId: "board", kind: "datos" }], replaceable: "con-cuidado", camera: TOP }),

  // Placa base
  p({ id: "board", parentId: "laptop", system: "placa", objects: ["board.main", "cable.display.base", "cable.fan.left", "cable.fan.right"], partNo: "E-400", reach: 11, connectsTo: [{ partId: "battery", kind: "energia" }, { partId: "cooling", kind: "calor" }, { partId: "ram", kind: "datos" }, { partId: "ssd", kind: "datos" }], replaceable: "no", interior: true, camera: BELOW }),
  p({ id: "cpu", parentId: "board", system: "placa", objects: ["board.cpu"], partNo: "E-401", reach: 11, connectsTo: [{ partId: "cooling", kind: "calor" }, { partId: "ram", kind: "datos" }], replaceable: "no", interior: true, camera: BELOW }),
  p({ id: "cpu.die", parentId: "cpu", system: "placa", objects: ["board.cpu.die"], partNo: "E-402", reach: 11, connectsTo: [{ partId: "cooling", kind: "calor" }], replaceable: "no", interior: true, camera: BELOW }),
  p({ id: "gpu", parentId: "board", system: "placa", objects: ["board.gpu"], partNo: "E-403", reach: 11, connectsTo: [{ partId: "cooling", kind: "calor" }, { partId: "board", kind: "datos" }], replaceable: "no", interior: true, camera: BELOW }),
  p({ id: "gpu.die", parentId: "gpu", system: "placa", objects: ["board.gpu.die"], partNo: "E-404", reach: 11, connectsTo: [{ partId: "cooling", kind: "calor" }], replaceable: "no", interior: true, camera: BELOW }),
  p({ id: "rtc", parentId: "board", system: "energia", objects: ["board.rtc"], partNo: "E-405", reach: 5, connectsTo: [{ partId: "board", kind: "energia" }], replaceable: "con-cuidado", interior: true, camera: BELOW }),
  p({ id: "ports", parentId: "laptop", system: "conectividad", objects: ["io.ports"], partNo: "E-410", reach: 11, connectsTo: [{ partId: "board", kind: "datos" }], replaceable: "no", camera: { azimuth: -70, polar: 74 },
    // Los puertos están en los dos cantos: encuadrar los dos a la vez los deja diminutos.
    views: [
      { id: "left", objects: ["io.hdmi", "io.usbc.left.1", "io.usbc.left.2"], camera: { azimuth: -72, polar: 76 } },
      { id: "right", objects: ["io.usba", "io.usbc.right", "io.audio"], camera: { azimuth: 72, polar: 76 } },
    ] }),

  // Módulos
  p({ id: "ram", parentId: "laptop", system: "memoria", objects: ["memory.ram.1", "memory.ram.2"], partNo: "E-500", reach: 6, upgradeable: true, connectsTo: [{ partId: "board", kind: "datos" }], replaceable: "si", interior: true, camera: BELOW }),
  p({ id: "ssd", parentId: "laptop", system: "almacenamiento", objects: ["storage.ssd"], partNo: "E-501", reach: 7, upgradeable: true, connectsTo: [{ partId: "board", kind: "datos" }], replaceable: "si", interior: true, camera: BELOW }),
  p({ id: "wifi", parentId: "laptop", system: "conectividad", objects: ["io.wifi", "cable.antenna.main", "cable.antenna.aux"], partNo: "E-502", reach: 8, upgradeable: true, connectsTo: [{ partId: "antennas", kind: "datos" }, { partId: "board", kind: "datos" }], replaceable: "si", interior: true, camera: BELOW }),

  // Refrigeración
  p({ id: "cooling", parentId: "laptop", system: "refrigeracion", objects: ["cooling"], partNo: "E-600", reach: 9, connectsTo: [{ partId: "cpu", kind: "calor" }, { partId: "gpu", kind: "calor" }], replaceable: "con-cuidado", interior: true, camera: BELOW }),
  p({ id: "fans", parentId: "cooling", system: "refrigeracion", objects: ["cooling.fan.left", "cooling.fan.right"], partNo: "E-601", reach: 9, connectsTo: [{ partId: "board", kind: "energia" }], replaceable: "con-cuidado", interior: true, camera: BELOW }),
  p({ id: "heatpipes", parentId: "cooling", system: "refrigeracion", objects: ["cooling.heatpipe.1", "cooling.heatpipe.2", "cooling.heatpipe.3", "cooling.coldplate.cpu", "cooling.coldplate.gpu"], partNo: "E-602", reach: 9, connectsTo: [{ partId: "fins", kind: "calor" }], replaceable: "no", interior: true, camera: BELOW }),
  p({ id: "fins", parentId: "cooling", system: "refrigeracion", objects: ["cooling.fins"], partNo: "E-603", reach: 9, connectsTo: [{ partId: "fans", kind: "calor" }], replaceable: "no", interior: true, camera: BELOW }),

  // Energía y audio
  p({ id: "battery", parentId: "laptop", system: "energia", objects: ["power.battery", "cable.battery"], partNo: "E-700", reach: 10, connectsTo: [{ partId: "board", kind: "energia" }], replaceable: "si", interior: true, camera: BELOW }),
  p({ id: "speakers", parentId: "laptop", system: "audio", objects: ["audio.speaker.left", "audio.speaker.right", "cable.speaker.left", "cable.speaker.right"], partNo: "E-701", reach: 12, connectsTo: [{ partId: "board", kind: "datos" }], replaceable: "si", interior: true, camera: BELOW }),
];

export const PART_BY_ID = new Map(PARTS.map((x) => [x.id, x]));

/** Cadena desde la raíz hasta la pieza (incluida). */
export function chainOf(id: string): Part[] {
  const out: Part[] = [];
  let cur = PART_BY_ID.get(id);
  while (cur) {
    out.unshift(cur);
    cur = cur.parentId ? PART_BY_ID.get(cur.parentId) : undefined;
  }
  return out;
}




/** Sistema de cada objeto con nombre (para la constelación): el de la pieza más profunda que lo contiene. */
export function systemOfObject(name: string): System | null {
  let best: Part | null = null;
  let depth = -1;
  for (const part of PARTS) {
    if (part.id === "laptop") continue;
    if (part.objects.includes(name)) {
      const d = chainOf(part.id).length;
      if (d > depth) {
        best = part;
        depth = d;
      }
    }
  }
  return best?.system ?? null;
}

/** Piezas que cumplen el filtro (sin el equipo completo). */
export function matchParts(f: { systems: System[]; difficulty: Difficulty | null; upgradeable: boolean }): Part[] {
  return PARTS.filter(
    (p) =>
      p.id !== "laptop" &&
      (f.systems.length === 0 || f.systems.includes(p.system)) &&
      (f.difficulty === null || difficultyOf(p) === f.difficulty) &&
      (!f.upgradeable || p.upgradeable === true),
  );
}

/** Descendientes de una pieza (sin incluirla). */
export function descendantsOf(id: string): Part[] {
  const out: Part[] = [];
  const walk = (pid: string) => {
    for (const c of PARTS) if (c.parentId === pid) {
      out.push(c);
      walk(c.id);
    }
  };
  walk(id);
  return out;
}
