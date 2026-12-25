import type { Vec3 } from "../../engine/explode";
import { ROOT, type Motion } from "../../engine/motion";
import { LAPTOP } from "./dimensions";
import { LAYERS, layerOfRegistryPart } from "./explode";
import { bracketScrews } from "./parts/board/layout";

export { DURATIONS, START_CAMERA, STEPS, type Risk, type Step } from "./steps";

/**
 * Desmontaje guiado (sección 7.5). Datos puros: el motor (`engine/motion.ts`) los interpreta.
 *
 * Coordenadas: mm en el sistema del equipo (el de la base). En el paso 2 el equipo se da la vuelta
 * girando sobre su eje Z, así que a partir de ahí «hacia arriba en el mundo» es −Y del equipo y la
 * izquierda del mundo es +X. Solo los movimientos de "@root" van en coordenadas de mundo.
 *
 * Reglas que comprueba `tests/unit/workshop.test.ts`: s = 0 devuelve el montaje exacto, y ninguna
 * pieza atraviesa a otra mientras se mueve.
 */

/** Altura del equipo cerrado y su eje de giro al darle la vuelta. */
const H = LAPTOP.hinge.y + LAPTOP.lid.thickness / 2;
const PIVOT_Y = H / 2;
/** Altura a la que se levanta para girarlo sin tocar la mesa (mm). */
const FLIP_LIFT = 168;

/** Punto del mundo (mm) → sistema del equipo boca abajo. */
const flipped = (x: number, y: number, z: number): Vec3 => [-x, H - y, z];

/** Bandeja de tornillos: en la mesa, delante del equipo y a la izquierda, lejos de la tarjeta (mundo, mm). */
export const TRAY = { center: [-60, 0, 168] as Vec3, size: [72, 40] as [number, number], wall: 4 };
const slot = (i: number): Vec3 => {
  const col = i % 5;
  const row = Math.floor(i / 5);
  return [TRAY.center[0] - 26 + col * 13, 2.2, TRAY.center[2] - 8 + row * 16];
};

/** Retirada común: sube un poco más y se aparta al fondo de la mesa (en el equipo boca abajo). */
const AWAY: Vec3 = [0, -90, -320];
/** «Hacia arriba en el mundo» con el equipo boca abajo. */
const up = (mm: number): Vec3 => [0, -mm, 0];

/** Marcadores numerados: orden cruzado de los tornillos de las placas frías (paso 9). */
export const MARKERS: { step: number; at: [number, number]; points: { pos: Vec3; label: string }[] }[] = [
  {
    step: 9,
    at: [0.04, 0.42],
    points: (() => {
      const b = bracketScrews();
      // CPU: 1-2 en diagonal y 3-4 en la otra; GPU igual.
      const order = [0, 3, 1, 2, 4, 7, 5, 6];
      return order.map((i, k) => ({ pos: [b[i]![0], 3.2, b[i]![1]] as Vec3, label: String(k + 1) }));
    })(),
  },
];

function screwMotions(): Motion[] {
  const out: Motion[] = [];
  LAPTOP.bottomCover.screws.forEach(([sx, sz], i) => {
    const t0 = 0.02 + i * 0.1;
    const targets = [`chassis.screws.heads#${i}`, `chassis.screws.recess#${i}`];
    const [tx, ty, tz] = flipped(...slot(i));
    out.push({ step: 3, at: [t0, t0 + 0.1], targets, turn: { axis: [0, 1, 0], deg: -1440, pivot: [sx, 0, sz] }, move: up(3), cue: "tornillo" });
    out.push({ step: 3, at: [t0 + 0.08, t0 + 0.13], targets, move: up(22) });
    out.push({ step: 3, at: [t0 + 0.12, t0 + 0.22], targets, move: [tx - sx, ty + 25, tz - sz] });
  });
  return out;
}

/** Tornillo de un módulo M.2: sale girando y va a la bandeja. */
function m2Screw(step: number, name: string, x: number, z: number, slotIndex: number, at: [number, number]): Motion[] {
  const y = LAPTOP.ssd.pcbY - 0.3;
  const [tx, ty, tz] = flipped(...slot(slotIndex));
  const mid = at[0] + (at[1] - at[0]) * 0.55;
  return [
    { step, at: [at[0], mid], targets: [name], turn: { axis: [0, 1, 0], deg: -1080, pivot: [x, y, z] }, move: up(3), cue: "tornillo" },
    { step, at: [mid, at[1]], targets: [name], move: [tx - x, ty - y + 3, tz - z] },
  ];
}

function ramMotions(): Motion[] {
  const r = LAPTOP.ram;
  const out: Motion[] = [];
  const tilt = 25;
  const rad = (tilt * Math.PI) / 180;
  r.at.forEach(([cx, cz], i) => {
    const id = `memory.ram.${i + 1}`;
    const delay = i * 0.08;
    out.push({ step: 6, at: [delay, delay + 0.2], targets: [`${id}.latch.left`], move: [-1.6, 0, 0] });
    out.push({ step: 6, at: [delay, delay + 0.2], targets: [`${id}.latch.right`], move: [1.6, 0, 0] });
    const pivot: Vec3 = [cx, r.pcbY + r.pcbT / 2, cz - r.module[1] / 2];
    out.push({ step: 6, at: [delay + 0.2, delay + 0.4], targets: [`${id}.module`], turn: { axis: [1, 0, 0], deg: tilt, pivot } });
    out.push({ step: 6, at: [delay + 0.42, delay + 0.66], targets: [`${id}.module`], move: [0, -Math.sin(rad) * 34, Math.cos(rad) * 34] });
    out.push({ step: 6, at: [delay + 0.68, delay + 0.9], targets: [`${id}.module`], move: AWAY, park: true });
  });
  return out;
}

/** Tarjeta M.2: se inclina sobre su zócalo (extremo oeste) y sale en ese ángulo. */
function m2Card(step: number, name: string, x: number, z: number, len: number, at: [number, number, number, number]): Motion[] {
  const tilt = 20;
  const rad = (tilt * Math.PI) / 180;
  const pivot: Vec3 = [x - len / 2 + 2, LAPTOP.ssd.pcbY + 0.4, z];
  const slide = len * 0.36;
  return [
    { step, at: [at[0], at[1]], targets: [name], turn: { axis: [0, 0, 1], deg: -tilt, pivot } },
    { step, at: [at[1], at[2]], targets: [name], move: [Math.cos(rad) * slide, -Math.sin(rad) * slide, 0] },
    { step, at: [at[2], at[3]], targets: [name], move: AWAY, park: true },
  ];
}

/** Capas de la pantalla en el paso 13: misma regla de orden que el despiece, relativas al cristal. */
function displayMotions(): Motion[] {
  const lidLayers = LAYERS.filter((l) => l.offset[1] >= 195).sort((a, b) => b.offset[1] - a.offset[1]);
  const glass = 195;
  const lift = 70;
  const out: Motion[] = [];
  lidLayers.forEach((l, i) => {
    out.push({ step: 13, at: [0.34, 0.56], targets: l.members, move: [0, lift, 0] });
    const rise = l.offset[1] - glass;
    if (rise > 0) out.push({ step: 13, at: [0.56 + i * 0.02, 0.86 + i * 0.02], targets: l.members, move: [0, rise * 0.9, 0] });
  });
  return out;
}

const S = LAPTOP;
const leftPorts = LAPTOP.ports.items.filter((p) => p.side < 0).map((p) => p.id);
const rightPorts = LAPTOP.ports.items.filter((p) => p.side > 0).map((p) => p.id);
/** Lo que va soldado a la placa y sale con ella. */
const BOARD_SET = [
  "board.main",
  ...leftPorts,
  ...rightPorts,
  "memory.ram.1.socket", "memory.ram.1.latch.left", "memory.ram.1.latch.right",
  "memory.ram.2.socket", "memory.ram.2.latch.left", "memory.ram.2.latch.right",
  "storage.ssd.socket", "io.wifi.socket",
];

export const MOTIONS: Motion[] = [
  // 1 · Cargador fuera (la tapa y la pantalla las mueve el propio dispositivo: ver Explorer).
  { step: 1, at: [0.04, 0.3], targets: ["workshop.charger"], move: [-46, 0, 0], park: true },
  // 2 · Vuelta completa sobre el eje Z, levantándolo para no rozar la mesa.
  // Gira sobre el eje largo (Z): la mitad del ancho (156 mm) barre hacia abajo, así que primero sube.
  { step: 2, at: [0, 0.3], targets: [ROOT], move: [0, FLIP_LIFT, 0] },
  { step: 2, at: [0.18, 0.84], targets: [ROOT], turn: { axis: [0, 0, 1], deg: 180, pivot: [0, PIVOT_Y, 0] } },
  { step: 2, at: [0.72, 1], targets: [ROOT], move: [0, -FLIP_LIFT, 0] },
  // 3 · Tornillos a la bandeja.
  ...screwMotions(),
  // 4 · Tapa inferior: se levanta por el borde delantero, sube y se aparta.
  { step: 4, at: [0.04, 0.32], targets: ["chassis.bottomcover"], turn: { axis: [1, 0, 0], deg: 7, pivot: [0, 0, -LAPTOP.base.depth / 2] }, cue: "clip" },
  { step: 4, at: [0.3, 0.62], targets: ["chassis.bottomcover"], move: up(70) },
  { step: 4, at: [0.62, 1], targets: ["chassis.bottomcover"], move: AWAY, park: true },
  // 5 · Batería desconectada: el conector sale de la placa en línea recta.
  { step: 5, at: [0.2, 0.75], targets: ["cable.battery"], move: up(2.6), cue: "conector" },
  // 6 · RAM.
  ...ramMotions(),
  // 7 · SSD.
  ...m2Screw(7, "storage.ssd.screw", S.ssd.x + S.ssd.w / 2 - 2.2, S.ssd.z, 8, [0.02, 0.4]),
  ...m2Card(7, "storage.ssd.module", S.ssd.x, S.ssd.z, S.ssd.w, [0.4, 0.58, 0.8, 1]),
  // 8 · Wi-Fi (los coaxiales se quedan en sus guías: pasan bajo el tubo de calor).
  ...m2Screw(8, "io.wifi.screw", S.wifi.x + S.wifi.w / 2 - 2.2, S.wifi.z, 9, [0.12, 0.46]),
  ...m2Card(8, "io.wifi.module", S.wifi.x, S.wifi.z, S.wifi.w, [0.44, 0.6, 0.8, 1]),
  // 9 · Refrigeración: se despega de la pasta, sube y se aparta.
  { step: 9, at: [0.44, 0.58], targets: ["cooling"], move: up(3), cue: "clip" },
  { step: 9, at: [0.58, 0.8], targets: ["cooling"], move: up(55) },
  { step: 9, at: [0.8, 1], targets: ["cooling"], move: AWAY, park: true },
  // 10 · Batería, con su cable.
  { step: 10, at: [0.12, 0.55], targets: ["power.battery", "cable.battery"], move: up(55) },
  { step: 10, at: [0.55, 1], targets: ["power.battery", "cable.battery"], move: AWAY, park: true },
  // 11 · Cables fuera de sus guías, puertos despegados y placa fuera.
  { step: 11, at: [0, 0.16], targets: ["cable.antenna.main", "cable.antenna.aux"], move: up(40), cue: "conector" },
  { step: 11, at: [0.16, 0.28], targets: ["cable.antenna.main", "cable.antenna.aux"], move: AWAY, park: true },
  { step: 11, at: [0.12, 0.26], targets: ["cable.fan.left", "cable.fan.right"], move: up(40), cue: "conector" },
  { step: 11, at: [0.26, 0.36], targets: ["cable.fan.left", "cable.fan.right"], move: AWAY, park: true },
  // Lo justo para que la boca del puerto salga de la pared (1,2 mm) sin tocar las torretas que hay detrás.
  { step: 11, at: [0.34, 0.48], targets: leftPorts, move: [1.25, 0, 0] },
  { step: 11, at: [0.34, 0.48], targets: rightPorts, move: [-1.25, 0, 0] },
  { step: 11, at: [0.48, 0.58], targets: BOARD_SET, move: up(3) },
  { step: 11, at: [0.58, 0.76], targets: BOARD_SET, move: up(55) },
  { step: 11, at: [0.76, 0.92], targets: BOARD_SET, move: AWAY, park: true },
  { step: 11, at: [0.78, 0.9], targets: ["cable.display.base"], move: up(40), cue: "conector" },
  { step: 11, at: [0.9, 1], targets: ["cable.display.base"], move: AWAY, park: true },
  // 12 · Altavoces, panel táctil y teclado (el cable del panel pasa bajo el teclado: va antes).
  { step: 12, at: [0, 0.22], targets: ["audio.speaker.left", "audio.speaker.right", "cable.speaker.left", "cable.speaker.right"], move: up(45) },
  { step: 12, at: [0.22, 0.34], targets: ["audio.speaker.left", "audio.speaker.right", "cable.speaker.left", "cable.speaker.right"], move: AWAY, park: true },
  { step: 12, at: [0.3, 0.52], targets: ["input.trackpad", "cable.trackpad"], move: up(45) },
  { step: 12, at: [0.52, 0.64], targets: ["input.trackpad", "cable.trackpad"], move: AWAY, park: true },
  { step: 12, at: [0.62, 0.86], targets: ["input.keyboard", "cable.keyboard"], move: up(45) },
  { step: 12, at: [0.86, 1], targets: ["input.keyboard", "cable.keyboard"], move: AWAY, park: true },
  // 13 · Se recoge la bandeja con sus tornillos (girarían con el equipo), vuelta atrás y pantalla por capas.
  { step: 13, at: [0, 0.03], targets: ["chassis.screws", "storage.ssd.screw", "io.wifi.screw"], park: true },
  // Vuelta atrás y pantalla por capas.
  { step: 13, at: [0, 0.1], targets: [ROOT], move: [0, FLIP_LIFT, 0] },
  { step: 13, at: [0.06, 0.28], targets: [ROOT], turn: { axis: [0, 0, 1], deg: -180, pivot: [0, PIVOT_Y, 0] } },
  { step: 13, at: [0.24, 0.34], targets: [ROOT], move: [0, -FLIP_LIFT, 0] },
  ...displayMotions(),
];

/** Ventana del paso 1 en la que se cierra la tapa, y en la que se apaga la pantalla. */
export const LID_CLOSE_IN_STEP: [number, number] = [0.3, 0.95];
export const SCREEN_OFF_IN_STEP: [number, number] = [0, 0.3];

/**
 * Pieza del registro → objeto de escena que la mueve en el taller (null: se queda en la carcasa).
 * Lo usa la prueba de no interpenetración.
 */
export function actorOfRegistryPart(id: string): string | null {
  if (/^chassis\.(topcase|boss|boardboss|post|ribs|hinge)/.test(id)) return null;
  if (id === "chassis.bottomcover") return id;
  const ram = /^memory\.ram\.(\d)(\.socket)?$/.exec(id);
  if (ram) return ram[2] ? `memory.ram.${ram[1]}.socket` : `memory.ram.${ram[1]}.module`;
  if (id === "storage.ssd") return "storage.ssd.module";
  if (id === "io.wifi") return "io.wifi.module";
  if (id === "storage.ssd.socket") return "storage.ssd.socket";
  if (id === "io.wifi.socket") return "io.wifi.socket";
  if (id.startsWith("power.battery")) return "power.battery";
  if (id.startsWith("cooling.")) return "cooling";
  if (/^(cable\.|io\.(hdmi|usbc|usba|audio)|audio\.speaker|input\.(keyboard|trackpad)$)/.test(id) && !/^cable\.(display\.lid|camera|antenna\..*\.lid)$/.test(id)) return id;
  if (/^(board\.|power\.vrm)/.test(id)) return "board.main";
  // Tapa: el primer objeto de su capa de despiece (todos los de una capa se mueven igual).
  const layer = LAYERS.find((l) => l.id === layerOfRegistryPart(id));
  if (layer && layer.offset[1] >= 195) return layer.members[0] ?? null;
  throw new Error(`Pieza sin actor de taller: ${id}`);
}
