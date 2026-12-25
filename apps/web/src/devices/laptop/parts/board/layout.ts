import { rng } from "../../../../engine/random";
import { LAPTOP } from "../../dimensions";

/**
 * Colocación de los componentes de la cara inferior de la placa (mm, coordenadas del mundo).
 * Todo cuelga de Y=5,8 hacia abajo. Datos puros: los usan la geometría instanciada y la serigrafía.
 */
export type SmdKind = "c0402" | "r0402" | "c0805" | "polymer" | "inductor" | "mosfet" | "crystal" | "ic" | "connector";
/** Componente SMD. `top` es la cara de montaje (por defecto, la cara inferior de la placa, Y=5,8). */
export type Smd = { kind: SmdKind; x: number; z: number; w: number; d: number; h: number; rot: number; ref?: string; top?: number };
export type Rect = { x0: number; z0: number; x1: number; z1: number };

const L = LAPTOP;
const SIZE: Record<Exclude<SmdKind, "ic" | "connector">, [number, number, number]> = {
  c0402: [1.0, 0.5, 0.5],
  r0402: [1.0, 0.5, 0.35],
  c0805: [2.0, 1.25, 0.9],
  polymer: [3.5, 2.8, 1.8],
  inductor: [6.6, 6.4, 1.9],
  mosfet: [3.3, 3.3, 0.8],
  crystal: [3.2, 2.5, 0.75],
};

const rect = (x: number, z: number, w: number, d: number, m = 0): Rect => ({ x0: x - w / 2 - m, z0: z - d / 2 - m, x1: x + w / 2 + m, z1: z + d / 2 + m });
const hit = (a: Rect, b: Rect) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;

/** Contorno de la placa como unión de rectángulos (zona central + brazos). */
export function boardRects(): Rect[] {
  const b = L.board;
  return [
    rect(b.central.x, b.central.z, b.central.w, b.central.d),
    rect(-b.arms.x, b.arms.z, b.arms.w, b.arms.d),
    rect(b.arms.x, b.arms.z, b.arms.w, b.arms.d),
  ];
}
const inside = (r: Rect, rs: Rect[]) =>
  rs.some((b) => r.x0 >= b.x0 + 1 && r.x1 <= b.x1 - 1 && r.z0 >= b.z0 + 1 && r.z1 <= b.z1 - 1) ||
  // también vale si cae en la franja delantera continua (zona central + brazos)
  (r.z0 >= L.board.arms.z - L.board.arms.d / 2 + 1 &&
    r.z1 <= L.board.arms.z + L.board.arms.d / 2 - 1 &&
    Math.abs(r.x0) <= L.board.arms.x + L.board.arms.w / 2 - 1 &&
    Math.abs(r.x1) <= L.board.arms.x + L.board.arms.w / 2 - 1);

/** Huellas ocupadas por piezas registradas y por tornillos/soportes (la serigrafía las dibuja aparte). */
export function keepouts(): Rect[] {
  const k: Rect[] = [];
  k.push(rect(L.cpu.x, L.cpu.z, L.cpu.w, L.cpu.d, 0.6), rect(L.gpu.x, L.gpu.z, L.gpu.w, L.gpu.d, 0.6));
  for (const [x, z] of L.vram.at) k.push(rect(x, z, L.vram.size[0], L.vram.size[1], 0.5));
  k.push(rect(L.vrm.x, L.vrm.z, L.vrm.w, L.vrm.d, 0.4));
  for (const [x, z] of L.ram.at) {
    k.push(rect(x, z, L.ram.module[0], L.ram.module[1], 0.5));
    k.push(rect(x, z - L.ram.module[1] / 2 - L.ram.socket.d / 2, L.ram.socket.w, L.ram.socket.d, 0.5));
  }
  k.push(rect(L.ssd.x, L.ssd.z, L.ssd.w, L.ssd.d, 0.5), rect(L.wifi.x, L.wifi.z, L.wifi.w, L.wifi.d, 0.5));
  k.push(rect(L.rtc.x, L.rtc.z, L.rtc.d, L.rtc.d, 0.5));
  for (const [x, z] of L.board.screws) k.push(rect(x, z, 6, 6));
  for (const [x, z] of bracketScrews()) k.push(rect(x, z, 5, 5));
  for (const p of L.ports.items) k.push({ x0: p.side > 0 ? 140 : -147, z0: p.z - 9, x1: p.side > 0 ? 147 : -140, z1: p.z + 9 });
  return k;
}

/** Tornillos con muelle de los soportes de las placas frías (cuatro por chip). */
export function bracketScrews(): [number, number][] {
  return [
    [-62, -74], [-6, -74], [-62, -42], [-6, -42],
    [16, -80], [60, -80], [16, -36], [60, -36],
  ];
}

/** Conectores de la placa (cara inferior salvo los marcados como superiores). */
export const CONNECTORS = {
  battery: { x: -20, z: 15, w: 7, d: 3.2, h: 1.1, ref: "J1" },
  fanLeft: { x: -70, z: -84, w: 5, d: 2.6, h: 1.2, ref: "J5" },
  fanRight: { x: 70, z: -84, w: 5, d: 2.6, h: 1.2, ref: "J6" },
  speakerLeft: { x: -100, z: 14, w: 5, d: 2.6, h: 1.2, ref: "J8" },
  speakerRight: { x: 100, z: 14, w: 5, d: 2.6, h: 1.2, ref: "J9" },
} as const;
/** Conectores de la cara superior (FPC de cero esfuerzo, 0,35 mm de alto). */
export const TOP_CONNECTORS = {
  display: { x: 40, z: -94, w: 14, d: 3.5, ref: "J2" },
  keyboard: { x: 50, z: 8, w: 18, d: 3, ref: "J3" },
  trackpad: { x: 0, z: 15, w: 10, d: 2.6, ref: "J4" },
} as const;

export function boardLayout() {
  const r = rng(1402);
  const out: Smd[] = [];
  const taken: Rect[] = [...keepouts()];
  const boards = boardRects();
  const counters: Record<string, number> = { C: 100, R: 40, L: 1, Q: 1, U: 1, Y: 1 };
  const refOf = (kind: SmdKind) => {
    const p = kind === "r0402" ? "R" : kind === "inductor" ? "L" : kind === "mosfet" ? "Q" : kind === "crystal" ? "Y" : kind === "ic" ? "U" : "C";
    return `${p}${counters[p]!++}`;
  };
  const place = (kind: SmdKind, x: number, z: number, rot = 0, dims?: [number, number, number], ref?: string, force = false) => {
    const [w0, d0, h] = dims ?? SIZE[kind as keyof typeof SIZE];
    const [w, d] = rot ? [d0, w0] : [w0, d0];
    const fp = rect(x, z, w, d, 0.25);
    if (!force && (!inside(fp, boards) || taken.some((t) => hit(t, fp)))) return false;
    taken.push(fp);
    out.push({ kind, x, z, w, d, h, rot, ref: ref ?? refOf(kind) });
    return true;
  };

  // Conectores
  for (const c of Object.values(CONNECTORS)) place("connector", c.x, c.z, 0, [c.w, c.d, c.h], c.ref, true);

  // Desacoplo: un anillo de condensadores 0402 alrededor de CPU y GPU, alternando con resistencias.
  const ring = (cx: number, cz: number, w: number, d: number, gap: number, pitch: number) => {
    const per = 2 * (w + d) + 8 * gap;
    for (let s = 0; s < per; s += pitch) {
      let x: number, z: number, rot: number;
      const hw = w / 2 + gap, hd = d / 2 + gap;
      const top = 2 * hw, side = 2 * hd;
      if (s < top) { x = cx - hw + s; z = cz - hd; rot = 1; }
      else if (s < top + side) { x = cx + hw; z = cz - hd + (s - top); rot = 0; }
      else if (s < 2 * top + side) { x = cx + hw - (s - top - side); z = cz + hd; rot = 1; }
      else { x = cx - hw; z = cz + hd - (s - 2 * top - side); rot = 0; }
      place(r() < 0.78 ? "c0402" : "r0402", x, z, rot);
    }
  };
  ring(L.cpu.x, L.cpu.z, L.cpu.w, L.cpu.d, 1.4, 1.6);
  ring(L.cpu.x, L.cpu.z, L.cpu.w, L.cpu.d, 3.0, 2.2);
  ring(L.gpu.x, L.gpu.z, L.gpu.w, L.gpu.d, 1.4, 1.6);
  ring(L.gpu.x, L.gpu.z, L.gpu.w, L.gpu.d, 3.0, 2.2);
  for (const [x, z] of L.vram.at) ring(x, z, L.vram.size[0], L.vram.size[1], 1.2, 2.4);

  // Fases de la CPU: cinco bobinas en la franja VRM, una pareja de MOSFET delante de cada una
  // y condensadores de polímero de salida al lado.
  const phases = L.vrm.phases;
  for (let i = 0; i < phases; i++) {
    const x = L.vrm.x - L.vrm.w / 2 + (L.vrm.w / phases) * (i + 0.5);
    out.push({ kind: "inductor", x, z: L.vrm.z, w: 6.6, d: 6.4, h: 1.9, rot: 0, ref: `L${counters.L!++}` });
    place("mosfet", x - 1.9, -40.2, 0);
    place("mosfet", x + 1.9, -40.2, 0);
  }
  for (let i = 0; i < 4; i++) place("polymer", -4, -38 + i * 3.4, 0);
  place("ic", -64, -32, 0, [4, 4, 0.8], "U3"); // controlador PWM

  // Fases de la GPU: tres bobinas al este de la GPU, entre las VRAM.
  for (let i = 0; i < 3; i++) {
    // La primera cabe al este; si el hueco ya está ocupado, se alinean junto a los MOSFET.
    if (!place("inductor", 66, -30, 0)) place("inductor", 20 + i * 8, -31, 0);
  }
  for (let i = 0; i < 3; i++) place("mosfet", 22 + i * 8, -25.5, 0);
  place("ic", 54, -27, 0, [3, 3, 0.8], "U4");

  // Franja delantera de E/S y energía (Z 8–18): EC, BIOS, códec, cargador, retimers USB.
  const ics: [number, number, number, number, string][] = [
    [-55, 12.5, 7, 7, "U7"], // controlador integrado (EC)
    [-42, 12.5, 5, 4, "U12"], // memoria de la BIOS
    [-8, 12.5, 5, 5, "U15"], // códec de audio
    [12, 12.5, 5, 5, "U20"], // cargador de batería
    [-132, 12, 4, 4, "U31"], // retimer USB-C izquierdo
    [-118, 12, 4, 4, "U32"],
    [-88, 12, 3, 3, "U33"], // controlador HDMI
    [120, 12, 4, 4, "U41"], // retimer USB-C derecho
    [88, 12, 3, 3, "U42"], // concentrador USB
  ];
  for (const [x, z, w, d, ref] of ics) {
    place("ic", x, z, 0, [w, d, 0.85], ref);
    // Pareja de condensadores y resistencia por cada lado del chip
    for (const dx of [-1, 1]) {
      place("c0402", x + dx * (w / 2 + 1.4), z - 1.2, 0);
      place("c0402", x + dx * (w / 2 + 1.4), z + 1.2, 0);
      place("r0402", x + dx * (w / 2 + 2.9), z, 1);
    }
  }
  // Bobinas del cargador
  place("inductor", 24, 12.5, 0);
  place("inductor", 33, 12.5, 0);
  for (let i = 0; i < 4; i++) place("mosfet", 41 + i * 4, 13.5, 0);
  for (let i = 0; i < 6; i++) place("c0805", 60 + i * 2.6, 13, 1);
  // Cristales de reloj
  place("crystal", -3, -60, 1);
  place("crystal", -125, -5 + 0, 0);
  // Relleno: resistencias y condensadores sueltos en grupos cerca de cada chip de la franja.
  for (let k = 0; k < 900 && out.length < 820; k++) {
    const [x, z, w, d] = ics[k % ics.length]!;
    const a = r() * Math.PI * 2;
    const dist = Math.max(w, d) / 2 + 2 + r() * 7;
    place(r() < 0.6 ? "c0402" : "r0402", x + Math.cos(a) * dist, z + Math.sin(a) * dist * 0.6, r() < 0.5 ? 0 : 1);
  }
  // Más desacoplo disperso en la zona central libre, en filas cortas (bancos de condensadores).
  for (let row = 0; row < 40; row++) {
    const x0 = -72 + r() * 144, z0 = -96 + r() * 110;
    for (let i = 0; i < 6; i++) place("c0402", x0 + i * 1.5, z0, 1);
  }
  return out;
}
