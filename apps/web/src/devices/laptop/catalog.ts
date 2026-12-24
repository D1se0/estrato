import type { System } from "./registry";

export type Replaceable = "si" | "con-cuidado" | "no";
export type LinkKind = "datos" | "energia" | "calor" | "mecanica";

/**
 * Pieza explorable (modelo de datos de la sección 3). La posición y el tamaño no se escriben aquí:
 * las cotas se miden en vivo sobre la escena y el desplazamiento viene de la capa de despiece
 * (`explode.ts`). `objects` son los nombres de objeto de la escena que forman la pieza.
 *
 * El texto definitivo y bilingüe llega en la fase 6 (`contentKey`); aquí va un resumen en español.
 */
export type Part = {
  id: string;
  parentId?: string;
  system: System;
  objects: string[];
  name: string;
  partNo: string;
  summary: string;
  connectsTo: { partId: string; kind: LinkKind }[];
  replaceable: Replaceable;
  /** Vista preferida, en grados. La distancia se ajusta al tamaño medido. */
  camera: { azimuth: number; polar: number };
  /** Es interior: solo se ve con el equipo abierto, en rayos X o en corte. */
  interior?: boolean;
  contentKey: string;
};

const TOP = { azimuth: -24, polar: 52 };
const BELOW = { azimuth: -24, polar: 124 };
const p = (part: Omit<Part, "contentKey">): Part => ({ ...part, contentKey: part.id });

export const PARTS: Part[] = [
  p({ id: "laptop", system: "chasis", objects: ["device.laptop"], name: "Portátil de 14″", partNo: "E-000", summary: "Equipo completo: base con la electrónica y tapa con la pantalla, unidas por dos bisagras.", connectsTo: [], replaceable: "no", camera: { azimuth: -30, polar: 68 } }),

  // Pantalla
  p({ id: "display", parentId: "laptop", system: "pantalla", objects: ["display.lid"], name: "Conjunto de pantalla", partNo: "E-100", summary: "La tapa entera: carcasa de aluminio, panel LCD con su retroiluminación, cámara y antenas.", connectsTo: [{ partId: "board", kind: "datos" }, { partId: "hinges", kind: "mecanica" }], replaceable: "con-cuidado", camera: { azimuth: -20, polar: 70 } }),
  p({ id: "display.cover", parentId: "display", system: "chasis", objects: ["display.cover", "display.hinges"], name: "Tapa exterior", partNo: "E-101", summary: "Carcasa trasera de aluminio. Protege el panel y aloja las bisagras y las antenas.", connectsTo: [{ partId: "hinges", kind: "mecanica" }], replaceable: "con-cuidado", camera: TOP }),
  p({ id: "display.glass", parentId: "display", system: "pantalla", objects: ["display.glass", "display.camera"], name: "Cristal frontal", partNo: "E-102", summary: "Cristal pegado al marco. Lleva impreso el borde negro y deja ver el panel y la cámara.", connectsTo: [], replaceable: "no", camera: BELOW }),
  p({ id: "display.lcd", parentId: "display", system: "pantalla", objects: ["display.lcd"], name: "Panel LCD", partNo: "E-103", summary: "Capa de cristal líquido entre dos vidrios polarizados. No emite luz: filtra la de la retroiluminación píxel a píxel.", connectsTo: [{ partId: "display.electronics", kind: "datos" }], replaceable: "con-cuidado", camera: BELOW }),
  p({ id: "display.backlight", parentId: "display", system: "pantalla", objects: ["display.diffuser", "display.prism", "display.lightguide", "display.ledstrip", "display.reflector"], name: "Retroiluminación", partNo: "E-104", summary: "Tira de LED en el borde inferior, guía de luz que la reparte, láminas prismática y difusora que la igualan y reflector detrás.", connectsTo: [{ partId: "display.electronics", kind: "energia" }], replaceable: "no", camera: BELOW }),
  p({ id: "display.frame", parentId: "display", system: "pantalla", objects: ["display.frame"], name: "Bastidor metálico", partNo: "E-105", summary: "Bandeja de acero fino que mantiene juntas y planas todas las láminas del panel.", connectsTo: [], replaceable: "no", camera: TOP }),
  p({ id: "display.electronics", parentId: "display", system: "pantalla", objects: ["display.cof", "display.sourcepcb", "cable.display.lid"], name: "Placa fuente y eDP", partNo: "E-106", summary: "Controladores del panel montados en película flexible y conector eDP por donde llega la imagen desde la placa base.", connectsTo: [{ partId: "display.lcd", kind: "datos" }, { partId: "board", kind: "datos" }], replaceable: "no", camera: TOP }),
  p({ id: "display.camera", parentId: "display", system: "pantalla", objects: ["display.cameramodule", "cable.camera"], name: "Cámara y micrófonos", partNo: "E-107", summary: "Módulo de cámara con dos micrófonos en el marco superior, unido a la placa por un cable fino.", connectsTo: [{ partId: "board", kind: "datos" }], replaceable: "con-cuidado", camera: TOP }),
  p({ id: "antennas", parentId: "display", system: "conectividad", objects: ["io.antennas", "cable.antenna.main.lid", "cable.antenna.aux.lid"], name: "Antenas Wi-Fi", partNo: "E-108", summary: "Dos antenas de cobre junto a la bisagra, lejos del metal de la base, con cables coaxiales hasta la tarjeta.", connectsTo: [{ partId: "wifi", kind: "datos" }], replaceable: "con-cuidado", camera: TOP }),

  // Chasis de la base
  p({ id: "topcase", parentId: "laptop", system: "chasis", objects: ["chassis.topcase", "chassis.ribs"], name: "Carcasa superior", partNo: "E-200", summary: "Pieza de aluminio que forma el reposamuñecas, las paredes y los puertos. Sus nervios dan rigidez y sus torretas reciben los tornillos.", connectsTo: [{ partId: "bottomcover", kind: "mecanica" }, { partId: "keyboard", kind: "mecanica" }], replaceable: "no", camera: TOP }),
  p({ id: "hinges", parentId: "laptop", system: "chasis", objects: ["chassis.hinges"], name: "Bisagras", partNo: "E-201", summary: "Dos ejes de fricción: sostienen la tapa en cualquier ángulo entre 0° y 135°.", connectsTo: [{ partId: "topcase", kind: "mecanica" }, { partId: "display", kind: "mecanica" }], replaceable: "con-cuidado", interior: true, camera: TOP }),
  p({ id: "bottomcover", parentId: "laptop", system: "chasis", objects: ["chassis.bottomcover"], name: "Tapa inferior", partNo: "E-202", summary: "Chapa de aluminio con rejillas de entrada de aire y de altavoz, patas de goma y ocho tornillos.", connectsTo: [{ partId: "topcase", kind: "mecanica" }], replaceable: "si", camera: BELOW }),
  p({ id: "screws", parentId: "bottomcover", system: "chasis", objects: ["chassis.screws"], name: "Tornillos", partNo: "E-203", summary: "Ocho tornillos Phillips M2 que cierran la tapa inferior contra las torretas de la carcasa.", connectsTo: [{ partId: "topcase", kind: "mecanica" }], replaceable: "si", camera: BELOW }),

  // Entrada
  p({ id: "keyboard", parentId: "laptop", system: "entrada", objects: ["input.keyboard", "cable.keyboard"], name: "Teclado", partNo: "E-300", summary: "Teclado de tijera: placa de acero, membrana con los contactos, cúpulas de goma y capuchones.", connectsTo: [{ partId: "board", kind: "datos" }], replaceable: "con-cuidado", camera: TOP }),
  p({ id: "keycaps", parentId: "keyboard", system: "entrada", objects: ["input.keyboard.caps"], name: "Capuchones", partNo: "E-301", summary: "Teclas de plástico encajadas a presión sobre las tijeras.", connectsTo: [], replaceable: "si", camera: TOP }),
  p({ id: "keyboard.mechanism", parentId: "keyboard", system: "entrada", objects: ["input.keyboard.mechanism"], name: "Tijeras y cúpulas", partNo: "E-302", summary: "Cada tecla baja guiada por una tijera y aprieta una cúpula de goma que cierra el contacto de la membrana.", connectsTo: [], replaceable: "no", interior: true, camera: TOP }),
  p({ id: "trackpad", parentId: "laptop", system: "entrada", objects: ["input.trackpad", "cable.trackpad"], name: "Panel táctil", partNo: "E-303", summary: "Cristal sobre una placa capacitiva que detecta los dedos; el clic es mecánico, en el borde trasero.", connectsTo: [{ partId: "board", kind: "datos" }], replaceable: "con-cuidado", camera: TOP }),

  // Placa base
  p({ id: "board", parentId: "laptop", system: "placa", objects: ["board.main", "cable.display.base", "cable.fan.left", "cable.fan.right"], name: "Placa base", partNo: "E-400", summary: "Placa de circuito de varias capas que une todo: procesador, gráfica, memoria de vídeo, regulación de energía y conectores.", connectsTo: [{ partId: "battery", kind: "energia" }, { partId: "cooling", kind: "calor" }, { partId: "ram", kind: "datos" }, { partId: "ssd", kind: "datos" }], replaceable: "no", interior: true, camera: BELOW }),
  p({ id: "cpu", parentId: "board", system: "placa", objects: ["board.cpu"], name: "Procesador", partNo: "E-401", summary: "Encapsulado BGA soldado a la placa. El núcleo de silicio (die) va sobre un sustrato que reparte sus contactos.", connectsTo: [{ partId: "cooling", kind: "calor" }, { partId: "ram", kind: "datos" }], replaceable: "no", interior: true, camera: BELOW }),
  p({ id: "cpu.die", parentId: "cpu", system: "placa", objects: ["board.cpu.die"], name: "Núcleo del procesador", partNo: "E-402", summary: "Pieza de silicio donde están los transistores. Representación simplificada: las zonas no son un plano real.", connectsTo: [{ partId: "cooling", kind: "calor" }], replaceable: "no", interior: true, camera: BELOW }),
  p({ id: "gpu", parentId: "board", system: "placa", objects: ["board.gpu"], name: "Gráfica", partNo: "E-403", summary: "Procesador gráfico dedicado con cuatro chips de memoria de vídeo alrededor.", connectsTo: [{ partId: "cooling", kind: "calor" }], replaceable: "no", interior: true, camera: BELOW }),
  p({ id: "gpu.die", parentId: "gpu", system: "placa", objects: ["board.gpu.die"], name: "Núcleo gráfico", partNo: "E-404", summary: "Silicio de la gráfica. Representación simplificada.", connectsTo: [{ partId: "cooling", kind: "calor" }], replaceable: "no", interior: true, camera: BELOW }),
  p({ id: "rtc", parentId: "board", system: "energia", objects: ["board.rtc"], name: "Pila del reloj", partNo: "E-405", summary: "Pila de botón que mantiene la hora y la configuración cuando no hay batería.", connectsTo: [], replaceable: "con-cuidado", interior: true, camera: BELOW }),
  p({ id: "ports", parentId: "laptop", system: "conectividad", objects: ["io.ports"], name: "Puertos", partNo: "E-410", summary: "HDMI, USB-C y audio a la izquierda y derecha, soldados a los brazos de la placa.", connectsTo: [{ partId: "board", kind: "datos" }], replaceable: "no", camera: { azimuth: -70, polar: 74 } }),

  // Módulos
  p({ id: "ram", parentId: "laptop", system: "memoria", objects: ["memory.ram.1", "memory.ram.2"], name: "Memoria RAM", partNo: "E-500", summary: "Dos módulos SO-DIMM en zócalos con pestañas. Guardan los datos en uso y se borran al apagar.", connectsTo: [{ partId: "board", kind: "datos" }], replaceable: "si", interior: true, camera: BELOW }),
  p({ id: "ssd", parentId: "laptop", system: "almacenamiento", objects: ["storage.ssd"], name: "Unidad SSD", partNo: "E-501", summary: "Tarjeta M.2 2280 con memoria flash y controlador. Guarda los datos aunque se apague el equipo.", connectsTo: [{ partId: "board", kind: "datos" }], replaceable: "si", interior: true, camera: BELOW }),
  p({ id: "wifi", parentId: "laptop", system: "conectividad", objects: ["io.wifi", "cable.antenna.main", "cable.antenna.aux"], name: "Tarjeta Wi-Fi", partNo: "E-502", summary: "Tarjeta M.2 2230 bajo una pantalla metálica, con dos cables coaxiales hacia las antenas de la tapa.", connectsTo: [{ partId: "antennas", kind: "datos" }, { partId: "board", kind: "datos" }], replaceable: "si", interior: true, camera: BELOW }),

  // Refrigeración
  p({ id: "cooling", parentId: "laptop", system: "refrigeracion", objects: ["cooling"], name: "Refrigeración", partNo: "E-600", summary: "Placas frías sobre los chips, tres tubos de calor, dos ventiladores centrífugos y aletas junto a las salidas traseras.", connectsTo: [{ partId: "cpu", kind: "calor" }, { partId: "gpu", kind: "calor" }], replaceable: "con-cuidado", interior: true, camera: BELOW }),
  p({ id: "fans", parentId: "cooling", system: "refrigeracion", objects: ["cooling.fan.left", "cooling.fan.right"], name: "Ventiladores", partNo: "E-601", summary: "Soplantes centrífugos: aspiran por abajo y empujan el aire de lado, a través de las aletas.", connectsTo: [{ partId: "board", kind: "energia" }], replaceable: "con-cuidado", interior: true, camera: BELOW }),
  p({ id: "heatpipes", parentId: "cooling", system: "refrigeracion", objects: ["cooling.heatpipe.1", "cooling.heatpipe.2", "cooling.heatpipe.3", "cooling.coldplate.cpu", "cooling.coldplate.gpu"], name: "Tubos de calor", partNo: "E-602", summary: "Tubos de cobre sellados con un poco de líquido: se evapora en el chip y se condensa en las aletas.", connectsTo: [{ partId: "fins", kind: "calor" }], replaceable: "no", interior: true, camera: BELOW }),
  p({ id: "fins", parentId: "cooling", system: "refrigeracion", objects: ["cooling.fins"], name: "Aletas", partNo: "E-603", summary: "Láminas de aluminio muy juntas que pasan el calor de los tubos al aire.", connectsTo: [], replaceable: "no", interior: true, camera: BELOW }),

  // Energía y audio
  p({ id: "battery", parentId: "laptop", system: "energia", objects: ["power.battery", "cable.battery"], name: "Batería", partNo: "E-700", summary: "Cuatro celdas de polímero de litio con su placa de protección. Va atornillada, no pegada.", connectsTo: [{ partId: "board", kind: "energia" }], replaceable: "si", interior: true, camera: BELOW }),
  p({ id: "speakers", parentId: "laptop", system: "audio", objects: ["audio.speaker.left", "audio.speaker.right", "cable.speaker.left", "cable.speaker.right"], name: "Altavoces", partNo: "E-701", summary: "Dos cajas cerradas que suenan hacia abajo, por las rejillas laterales de la tapa inferior.", connectsTo: [{ partId: "board", kind: "datos" }], replaceable: "si", interior: true, camera: BELOW }),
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

export const SYSTEM_LABEL: Record<System, string> = {
  chasis: "Chasis",
  pantalla: "Pantalla",
  entrada: "Entrada",
  placa: "Placa base",
  memoria: "Memoria",
  almacenamiento: "Almacenamiento",
  refrigeracion: "Refrigeración",
  energia: "Energía",
  conectividad: "Conectividad",
  audio: "Audio",
};

export const REPLACEABLE_LABEL: Record<Replaceable, string> = {
  si: "Sustituible",
  "con-cuidado": "Sustituible con cuidado",
  no: "No sustituible",
};

export const LINK_LABEL: Record<LinkKind, string> = { datos: "Datos", energia: "Energía", calor: "Calor", mecanica: "Mecánica" };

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
