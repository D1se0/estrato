import { rng } from "../../../../engine/random";
import { LAPTOP } from "../../dimensions";
import { bracketScrews, CONNECTORS, TOP_CONNECTORS, type Smd } from "./layout";

/**
 * Lienzos de la placa: máscara de soldadura grafito, planos de cobre, pistas en buses con quiebros
 * a 45°, vías, serigrafía y pads dorados. Se dibuja en mm con una escala de PPM píxeles por mm.
 * La cara inferior se ve desde abajo con el frente arriba: su texto se dibuja reflejado en vertical.
 */
export const PPM = 8;
const L = LAPTOP;
export const BOARD_BOUNDS = (() => {
  const xr = L.board.arms.x + L.board.arms.w / 2;
  const z0 = L.board.central.z - L.board.central.d / 2;
  const z1 = L.board.arms.z + L.board.arms.d / 2;
  return { x0: -xr, x1: xr, z0, z1, w: 2 * xr, d: z1 - z0 };
})();

export const MONO = '"Martian Mono", ui-monospace, monospace';
export const monoFontReady: Promise<unknown> =
  typeof document !== "undefined" && document.fonts
    ? Promise.all([document.fonts.load(`500 12px ${MONO}`), document.fonts.load(`600 12px ${MONO}`)]).catch(() => undefined)
    : Promise.resolve();

const MASK = "#26292B";
const COPPER_UNDER_MASK = "#2C3134";
const TRACE = "#353B3F";
const SILK = "#C5C8CB";
const GOLD = "#C9A86A";

type Ctx = CanvasRenderingContext2D;

function setup(face: "bottom" | "top") {
  const B = BOARD_BOUNDS;
  const c = document.createElement("canvas");
  c.width = Math.round(B.w * PPM);
  c.height = Math.round(B.d * PPM);
  const ctx = c.getContext("2d")!;
  // Coordenadas del lienzo en mm del mundo: x → x, z → y.
  ctx.setTransform(PPM, 0, 0, PPM, -B.x0 * PPM, -B.z0 * PPM);
  ctx.fillStyle = MASK;
  ctx.fillRect(B.x0, B.z0, B.w, B.d);
  void face;
  return { c, ctx };
}

/** Texto de serigrafía legible desde el lado que corresponde. */
function silkText(ctx: Ctx, text: string, x: number, z: number, size: number, face: "bottom" | "top", align: CanvasTextAlign = "center", weight = 500) {
  ctx.save();
  ctx.translate(x, z);
  if (face === "bottom") ctx.scale(1, -1);
  ctx.font = `${weight} ${size}px ${MONO}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = SILK;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function planes(ctx: Ctx, r: () => number) {
  // Planos de cobre bajo la máscara: grandes polígonos algo más claros con alivios alrededor.
  ctx.fillStyle = COPPER_UNDER_MASK;
  const B = BOARD_BOUNDS;
  for (let i = 0; i < 9; i++) {
    const x = B.x0 + r() * B.w, z = B.z0 + r() * B.d;
    const w = 20 + r() * 50, d = 10 + r() * 30;
    ctx.beginPath();
    ctx.moveTo(x, z);
    ctx.lineTo(x + w, z);
    ctx.lineTo(x + w, z + d * 0.6);
    ctx.lineTo(x + w - d * 0.4, z + d);
    ctx.lineTo(x, z + d);
    ctx.closePath();
    ctx.fill();
  }
}

/** Bus de pistas paralelas de A a B con un quiebro a 45°. */
function bus(ctx: Ctx, ax: number, az: number, bx: number, bz: number, n: number, pitch: number, width = 0.12, color = TRACE) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  const dx = bx - ax, dz = bz - az;
  const horizontalFirst = Math.abs(dx) > Math.abs(dz);
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * pitch;
    ctx.beginPath();
    if (horizontalFirst) {
      const jog = Math.abs(dz);
      const mid = ax + Math.sign(dx) * Math.max(0, Math.abs(dx) - jog) * 0.5;
      ctx.moveTo(ax, az + o);
      ctx.lineTo(mid + Math.sign(dx) * o * 0.4, az + o);
      ctx.lineTo(mid + Math.sign(dx) * (jog + o * 0.4), bz + o);
      ctx.lineTo(bx, bz + o);
    } else {
      const jog = Math.abs(dx);
      const mid = az + Math.sign(dz) * Math.max(0, Math.abs(dz) - jog) * 0.5;
      ctx.moveTo(ax + o, az);
      ctx.lineTo(ax + o, mid + Math.sign(dz) * o * 0.4);
      ctx.lineTo(bx + o, mid + Math.sign(dz) * (jog + o * 0.4));
      ctx.lineTo(bx + o, bz);
    }
    ctx.stroke();
  }
}

function vias(ctx: Ctx, r: () => number, x0: number, z0: number, x1: number, z1: number, n: number, tented = true) {
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
    ctx.beginPath();
    ctx.arc(x, z, 0.28, 0, Math.PI * 2);
    ctx.fillStyle = tented ? "#343A3E" : GOLD;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, z, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = "#141618";
    ctx.fill();
  }
}

function viaGrid(ctx: Ctx, cx: number, cz: number, w: number, d: number, pitch: number) {
  ctx.fillStyle = "#30363A";
  for (let x = cx - w / 2; x <= cx + w / 2; x += pitch)
    for (let z = cz - d / 2; z <= cz + d / 2; z += pitch) {
      ctx.beginPath();
      ctx.arc(x, z, 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
}

function goldRing(ctx: Ctx, x: number, z: number, r0: number, r1: number) {
  ctx.beginPath();
  ctx.arc(x, z, r1, 0, Math.PI * 2);
  ctx.arc(x, z, r0, 0, Math.PI * 2, true);
  ctx.fillStyle = GOLD;
  ctx.fill();
  // Anillo de vías de cosido alrededor del taladro
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * (r0 + r1) / 2, z + Math.sin(a) * (r0 + r1) / 2, 0.18, 0, Math.PI * 2);
    ctx.fillStyle = "#7E6A40";
    ctx.fill();
  }
}

function outline(ctx: Ctx, x: number, z: number, w: number, d: number, m: number, pin1 = false) {
  ctx.strokeStyle = SILK;
  ctx.lineWidth = 0.13;
  ctx.strokeRect(x - w / 2 - m, z - d / 2 - m, w + 2 * m, d + 2 * m);
  if (pin1) {
    ctx.beginPath();
    ctx.arc(x - w / 2 - m - 0.6, z - d / 2 - m - 0.6, 0.3, 0, Math.PI * 2);
    ctx.fillStyle = SILK;
    ctx.fill();
  }
}

/** Esquinas en L: marca de colocación de los módulos grandes, como en placas reales. */
function corners(ctx: Ctx, x: number, z: number, w: number, d: number, m: number, len = 2) {
  ctx.strokeStyle = SILK;
  ctx.lineWidth = 0.15;
  const x0 = x - w / 2 - m, x1 = x + w / 2 + m, z0 = z - d / 2 - m, z1 = z + d / 2 + m;
  ctx.beginPath();
  for (const [cx, cz, sx, sz] of [[x0, z0, 1, 1], [x1, z0, -1, 1], [x1, z1, -1, -1], [x0, z1, 1, -1]] as const) {
    ctx.moveTo(cx + sx * len, cz);
    ctx.lineTo(cx, cz);
    ctx.lineTo(cx, cz + sz * len);
  }
  ctx.stroke();
}

function fiducial(ctx: Ctx, x: number, z: number) {
  ctx.beginPath();
  ctx.arc(x, z, 1.2, 0, Math.PI * 2);
  ctx.fillStyle = "#15171A";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, z, 0.5, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
}

function testPoint(ctx: Ctx, x: number, z: number, label: string, face: "bottom" | "top") {
  ctx.beginPath();
  ctx.arc(x, z, 0.5, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
  silkText(ctx, label, x, z + 1.3, 0.75, face);
}

export function boardBottomCanvas(smds: Smd[]) {
  const face = "bottom" as const;
  const r = rng(77);
  const { c, ctx } = setup(face);
  planes(ctx, r);

  const { cpu, gpu, vram, ram, ssd, wifi } = L;
  // Buses: memoria (CPU → zócalos), PCIe (CPU → GPU, CPU → SSD), GPU → VRAM, CPU → E/S delantera.
  const ramA = ram.at[0]!, ramB = ram.at[1]!;
  const sockZ = (z: number) => z - ram.module[1] / 2 - ram.socket.d / 2;
  bus(ctx, cpu.x - 14, cpu.z + cpu.d / 2 + 3, ramA[0], sockZ(ramA[1]) - 3, 22, 0.42);
  bus(ctx, cpu.x - cpu.w / 2 - 3, cpu.z + 6, ramB[0] + 20, sockZ(ramB[1]) - 3, 22, 0.42);
  bus(ctx, cpu.x + cpu.w / 2 + 3, cpu.z - 4, gpu.x - gpu.w / 2 - 3, gpu.z - 6, 16, 0.5);
  bus(ctx, cpu.x + 12, cpu.z + cpu.d / 2 + 3, ssd.x - ssd.w / 2 + 2, ssd.z - ssd.d / 2 - 2, 8, 0.5);
  for (const [x, z] of vram.at) bus(ctx, gpu.x + Math.sign(x - gpu.x) * 10, gpu.z + Math.sign(z - gpu.z) * 10, x, z, 10, 0.4);
  bus(ctx, cpu.x - 6, cpu.z + cpu.d / 2 + 3, -55, 8, 10, 0.5);
  bus(ctx, ssd.x + ssd.w / 2 - 6, ssd.z + ssd.d / 2 + 2, wifi.x, wifi.z + wifi.d / 2 + 2, 6, 0.5);
  bus(ctx, 60, 12, 140, 12, 8, 0.45);
  bus(ctx, -60, 12, -140, 12, 10, 0.45);

  // Campos de vías bajo BGA y dispersos
  viaGrid(ctx, cpu.x, cpu.z, cpu.w - 2, cpu.d - 2, 1.0);
  viaGrid(ctx, gpu.x, gpu.z, gpu.w - 2, gpu.d - 2, 1.0);
  for (const [x, z] of vram.at) viaGrid(ctx, x, z, vram.size[0] - 2, vram.size[1] - 2, 1.1);
  vias(ctx, r, -74, -98, 74, 18, 900);
  vias(ctx, r, -145, -28, -74, 18, 260);
  vias(ctx, r, 74, -28, 145, 18, 260);

  // Taladros de tornillo con corona dorada
  for (const [x, z] of L.board.screws) goldRing(ctx, x, z, 1.7, 3.3);
  for (const [x, z] of bracketScrews()) goldRing(ctx, x, z, 1.4, 2.6);

  // Serigrafía: huellas de módulos grandes, referencias, polaridad
  corners(ctx, cpu.x, cpu.z, cpu.w, cpu.d, 1.0, 3);
  corners(ctx, gpu.x, gpu.z, gpu.w, gpu.d, 1.0, 3);
  silkText(ctx, "U1", cpu.x - cpu.w / 2 - 1, cpu.z - cpu.d / 2 - 2.4, 1.5, face, "left", 600);
  silkText(ctx, "U2", gpu.x - gpu.w / 2 - 1, gpu.z - gpu.d / 2 - 2.4, 1.5, face, "left", 600);
  vram.at.forEach(([x, z], i) => silkText(ctx, `U${5 + i}`, x, z + vram.size[1] / 2 + 1.6, 1.0, face));
  ram.at.forEach(([x, z], i) => {
    corners(ctx, x, z, ram.module[0], ram.module[1], 0.8, 4);
    silkText(ctx, `DIMM${i}`, x + ram.module[0] / 2 - 1, sockZ(z) - 3.6, 1.4, face, "right", 600);
  });
  corners(ctx, ssd.x, ssd.z, ssd.w, ssd.d, 0.8, 3);
  silkText(ctx, "M2_SSD · 2280", ssd.x, ssd.z + ssd.d / 2 + 2, 1.2, face, "center", 600);
  corners(ctx, wifi.x, wifi.z, wifi.w, wifi.d, 0.8, 3);
  silkText(ctx, "M2_WLAN · 2230", wifi.x, wifi.z + wifi.d / 2 + 2, 1.1, face, "center", 600);
  silkText(ctx, "BT1", L.rtc.x, L.rtc.z + L.rtc.d / 2 + 1.6, 1.1, face);
  for (const s of smds) {
    if (s.top !== undefined) continue;
    if (s.kind === "ic" || s.kind === "connector") {
      outline(ctx, s.x, s.z, s.w, s.d, 0.4, s.kind === "ic");
      if (s.ref) silkText(ctx, s.ref, s.x, s.z + s.d / 2 + 1.5, 1.0, face);
    } else if (s.kind === "inductor") {
      outline(ctx, s.x, s.z, s.w, s.d, 0.3);
      if (s.ref) silkText(ctx, s.ref, s.x, s.z - s.d / 2 - 1.2, 0.9, face);
    } else if (s.kind === "polymer") {
      ctx.fillStyle = SILK;
      ctx.fillRect(s.x - s.w / 2 - 0.8, s.z - s.d / 2, 0.35, s.d);
    }
  }
  const conn: Record<string, string> = { battery: "BATT", fanLeft: "FAN1", fanRight: "FAN2", speakerLeft: "SPK_L", speakerRight: "SPK_R" };
  for (const [k, v] of Object.entries(CONNECTORS)) silkText(ctx, conn[k]!, v.x, v.z - v.d / 2 - 1.4, 0.9, face, "center", 600);

  // Leyendas de placa (genéricas, sin marca)
  silkText(ctx, "MB-14 · REV 1.2", -70, -94, 2.0, face, "left", 600);
  silkText(ctx, "2026.11  ·  10L HDI  ·  94V-0", -70, -91, 1.1, face, "left");
  silkText(ctx, "↑ AIR", 0, -94, 1.4, face);
  fiducial(ctx, -71, -96);
  fiducial(ctx, 71, -96);
  fiducial(ctx, -143, 16);
  fiducial(ctx, 143, -26);
  for (let i = 0; i < 14; i++) testPoint(ctx, -66 + r() * 132, -88 + r() * 100, `TP${10 + i}`, face);
  return c;
}

export function boardTopCanvas() {
  const face = "top" as const;
  const r = rng(91);
  const { c, ctx } = setup(face);
  planes(ctx, r);
  bus(ctx, -60, -60, 60, -60, 18, 0.5);
  bus(ctx, -30, -20, -120, 0, 14, 0.45);
  bus(ctx, 30, -20, 120, 0, 14, 0.45);
  bus(ctx, 0, -40, 40, -90, 12, 0.5);
  bus(ctx, 0, -10, 50, 6, 10, 0.4);
  vias(ctx, r, -74, -98, 74, 18, 900);
  vias(ctx, r, -145, -28, -74, 18, 260);
  vias(ctx, r, 74, -28, 145, 18, 260);
  for (const [x, z] of L.board.screws) goldRing(ctx, x, z, 1.7, 3.3);
  for (const [x, z] of bracketScrews()) goldRing(ctx, x, z, 1.4, 2.6);
  // Placas de refuerzo bajo CPU y GPU (cara superior): contorno serigrafiado
  outline(ctx, L.cpu.x, L.cpu.z, 34, 22, 0);
  outline(ctx, L.gpu.x, L.gpu.z, 30, 30, 0);
  const names: Record<string, string> = { display: "EDP", keyboard: "KB", trackpad: "TP" };
  for (const [k, v] of Object.entries(TOP_CONNECTORS)) {
    outline(ctx, v.x, v.z, v.w, v.d, 0.5, true);
    silkText(ctx, `${v.ref} ${names[k]}`, v.x, v.z + v.d / 2 + 1.6, 1.0, face, "center", 600);
  }
  silkText(ctx, "MB-14 · TOP", 0, -84, 2.0, face, "center", 600);
  silkText(ctx, "NO PRESIONAR EN ESTA ZONA", 0, -78, 1.0, face);
  fiducial(ctx, -71, -96);
  fiducial(ctx, 71, -96);
  return c;
}

/** Cara posterior del die vista a través del acabado: bloques funcionales (núcleos, caché, gráficos, E/S). */
export function dieCanvas(kind: "cpu" | "gpu") {
  const W = 512, H = kind === "cpu" ? 236 : 416;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#55585E";
  ctx.fillRect(0, 0, W, H);
  const r = rng(kind === "cpu" ? 3 : 4);
  const block = (x: number, y: number, w: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x * W, y * H, w * W, h * H);
    // microestructura: celdas regulares
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    const step = 6;
    for (let yy = y * H; yy < (y + h) * H; yy += step)
      for (let xx = x * W; xx < (x + w) * W; xx += step) if (r() < 0.5) ctx.fillRect(xx, yy, step - 2, step - 2);
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x * W + 1, y * H + 1, w * W - 2, h * H - 2);
  };
  if (kind === "cpu") {
    for (let i = 0; i < 6; i++) block(0.03 + i * 0.075, 0.08, 0.068, 0.5, "#4A5260");
    for (let i = 0; i < 2; i++) block(0.49 + i * 0.09, 0.08, 0.08, 0.5, "#525866");
    block(0.03, 0.62, 0.53, 0.14, "#5A606B");
    block(0.68, 0.08, 0.29, 0.68, "#454D5C");
    block(0.03, 0.8, 0.94, 0.12, "#40444C");
  } else {
    for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 6; gx++) block(0.05 + gx * 0.15, 0.06 + gy * 0.17, 0.13, 0.15, "#48505E");
    block(0.05, 0.76, 0.9, 0.08, "#5A606B");
    block(0.05, 0.87, 0.9, 0.08, "#40444C");
  }
  return c;
}
