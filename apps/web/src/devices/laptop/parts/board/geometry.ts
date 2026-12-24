import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, IcosahedronGeometry, Matrix4 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { circlePathXZ, horizontalPlate, shapeFromXZ } from "../../../../engine/geometry/plates";
import { roundedOutline, type Corner } from "../../../../engine/geometry/sweptSlab";
import { fuse, tint } from "../../../../engine/geometry/merge";
import { LAPTOP } from "../../dimensions";
import { bracketScrews, type Smd } from "./layout";

const L = LAPTOP;

/** Contorno de la placa en T invertida (mm, plano XZ), en el orden de recorrido que esperan los helpers. */
export function boardOutline(): [number, number][] {
  const b = L.board;
  const cx0 = b.central.x - b.central.w / 2, cx1 = b.central.x + b.central.w / 2;
  const cz0 = b.central.z - b.central.d / 2;
  const az0 = b.arms.z - b.arms.d / 2, az1 = b.arms.z + b.arms.d / 2;
  const ax = b.arms.x + b.arms.w / 2;
  const c: Corner[] = [
    { x: cx1, z: cz0, r: 2 },
    { x: cx1, z: az0, r: 3 },
    { x: ax, z: az0, r: 2 },
    { x: ax, z: az1, r: 2 },
    { x: -ax, z: az1, r: 2 },
    { x: -ax, z: az0, r: 2 },
    { x: cx0, z: az0, r: 3 },
    { x: cx0, z: cz0, r: 2 },
  ];
  return roundedOutline(c, 0, 6);
}

/**
 * Reordena los triángulos de una extrusión en tres grupos: cara inferior (0), cara superior (1) y canto (2),
 * para dar a cada cara su propia textura.
 */
export function splitFaces(g: BufferGeometry): BufferGeometry {
  const src = g.index ? g.toNonIndexed() : g;
  const pos = src.getAttribute("position");
  const nor = src.getAttribute("normal");
  const uv = src.getAttribute("uv");
  const bins: number[][] = [[], [], []];
  for (let t = 0; t < pos.count / 3; t++) {
    let ny = 0;
    for (let k = 0; k < 3; k++) ny += nor.getY(t * 3 + k);
    ny /= 3;
    bins[ny < -0.95 ? 0 : ny > 0.95 ? 1 : 2]!.push(t);
  }
  const order = bins.flat();
  const P = new Float32Array(order.length * 9), N = new Float32Array(order.length * 9), U = new Float32Array(order.length * 6);
  order.forEach((t, i) => {
    for (let k = 0; k < 3; k++) {
      const s = t * 3 + k, d = i * 3 + k;
      P.set([pos.getX(s), pos.getY(s), pos.getZ(s)], d * 3);
      N.set([nor.getX(s), nor.getY(s), nor.getZ(s)], d * 3);
      U.set([uv.getX(s), uv.getY(s)], d * 2);
    }
  });
  const out = new BufferGeometry();
  out.setAttribute("position", new BufferAttribute(P, 3));
  out.setAttribute("normal", new BufferAttribute(N, 3));
  out.setAttribute("uv", new BufferAttribute(U, 2));
  let start = 0;
  bins.forEach((b, i) => {
    out.addGroup(start * 3, b.length * 3, i);
    start += b.length;
  });
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

export function pcbGeometry() {
  const shape = shapeFromXZ(boardOutline());
  for (const [x, z] of L.board.screws) shape.holes.push(circlePathXZ(x, z, 1.7, 20));
  for (const [x, z] of bracketScrews()) shape.holes.push(circlePathXZ(x, z, 1.4, 16));
  const t = L.board.y[1] - L.board.y[0];
  return splitFaces(horizontalPlate(shape, L.board.y[0], t, 0.12, 1, 8));
}

/** Color por tipo de componente (cuerpo, terminales). */
const COLORS = {
  ceramic: "#6E6A64",
  resistor: "#141516",
  term: "#B5B8BB",
  black: "#151618",
  ferrite: "#2E3033",
  silverCan: "#A9ACAF",
  housing: "#C4C5C3",
};

function box(w: number, h: number, d: number, x = 0, y = 0, z = 0, color = COLORS.black) {
  const g = new BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return tint(g, color);
}

function rbox(w: number, h: number, d: number, r: number, color: string) {
  const g = new RoundedBoxGeometry(w, h, d, 2, r);
  return tint(g, color);
}

/** Geometría de un componente colgado bajo su cara de montaje: ocupa Y de −h a 0, centrado en XZ. */
function smdShape(s: Smd): BufferGeometry {
  const { w, d, h } = s;
  // s.w/s.d ya están en el sistema del mundo; se modela con el eje largo en X y se gira después.
  const [W, D] = s.rot ? [d, w] : [w, d];
  switch (s.kind) {
    case "c0402":
    case "c0805":
    case "r0402": {
      const term = W * 0.22;
      const body = s.kind === "r0402" ? COLORS.resistor : COLORS.ceramic;
      return fuse([
        box(W - 2 * term, h * 0.96, D * 0.96, 0, -h / 2, 0, body),
        box(term, h, D, -W / 2 + term / 2, -h / 2, 0, COLORS.term),
        box(term, h, D, W / 2 - term / 2, -h / 2, 0, COLORS.term),
      ]);
    }
    case "polymer":
      return fuse([box(W, h - 0.2, D, 0, -h / 2 - 0.1, 0, COLORS.black), box(W * 0.9, 0.2, D * 1.04, 0, -0.1, 0, COLORS.term)]);
    case "inductor": {
      const b = rbox(W, h, D, 0.35, COLORS.ferrite);
      b.translate(0, -h / 2, 0);
      return fuse([b, box(1.2, 0.25, D * 0.7, -W / 2 + 0.4, -0.12, 0, COLORS.term), box(1.2, 0.25, D * 0.7, W / 2 - 0.4, -0.12, 0, COLORS.term)]);
    }
    case "mosfet":
      return fuse([box(W, h, D * 0.82, 0, -h / 2, -D * 0.09, COLORS.black), box(W * 0.8, h * 0.4, D * 0.2, 0, -h * 0.2, D * 0.38, COLORS.term)]);
    case "crystal":
      return fuse([box(W, h * 0.85, D, 0, -h * 0.575, 0, COLORS.silverCan), box(W * 0.96, h * 0.15, D * 0.96, 0, -h * 0.075, 0, COLORS.ceramic)]);
    case "ic": {
      const b = rbox(W, h, D, 0.12, COLORS.black);
      b.translate(0, -h / 2, 0);
      const pads: BufferGeometry[] = [b];
      // Pads perimetrales de un QFN visibles en el borde
      const n = Math.max(3, Math.round(W / 0.8));
      for (let i = 0; i < n; i++) {
        const x = -W / 2 + ((i + 0.5) / n) * W;
        pads.push(box(0.3, 0.12, 0.2, x, -0.06, -D / 2 - 0.05, COLORS.term), box(0.3, 0.12, 0.2, x, -0.06, D / 2 + 0.05, COLORS.term));
      }
      return fuse(pads);
    }
    case "connector": {
      // Conector placa-cable: cuerpo claro con boca hacia abajo y pines dorados.
      const body = box(W, h, D, 0, -h / 2, 0, COLORS.housing);
      const mouth = box(W * 0.82, 0.05, D * 0.6, 0, -h - 0.02, 0, "#2A2B2C");
      const pins: BufferGeometry[] = [body, mouth];
      const n = Math.max(2, Math.round(W / 1.25));
      for (let i = 0; i < n; i++) pins.push(box(0.3, 0.15, 0.6, -W / 2 + ((i + 0.5) / n) * W, -0.08, D / 2 + 0.25, "#C9A86A"));
      return fuse(pins);
    }
  }
}

/** Todos los SMD fusionados en una sola malla con color por vértice. */
export function smdGeometry(smds: Smd[]): BufferGeometry {
  const cache = new Map<string, BufferGeometry>();
  const parts: BufferGeometry[] = [];
  const m = new Matrix4();
  for (const s of smds) {
    const key = `${s.kind}|${s.w}|${s.d}|${s.h}|${s.rot}`;
    let g = cache.get(key);
    if (!g) {
      g = smdShape(s);
      if (s.rot) g.rotateY(Math.PI / 2);
      cache.set(key, g);
    }
    const c = g.clone();
    c.applyMatrix4(m.makeTranslation(s.x, s.top ?? L.board.y[0], s.z));
    parts.push(c);
  }
  return fuse(parts);
}

/** Bolas BGA del perímetro de un encapsulado (el interior queda tapado por el relleno). */
export function bgaBalls(cx: number, cz: number, w: number, d: number, pitch: number, y: number, r: number) {
  const ball = new IcosahedronGeometry(r, 0);
  const parts: BufferGeometry[] = [];
  const m = new Matrix4();
  for (const inset of [0.9, 0.9 + pitch]) {
    for (let x = -w / 2 + inset; x <= w / 2 - inset + 1e-6; x += pitch)
      for (const z of [-d / 2 + inset, d / 2 - inset]) parts.push(ball.clone().applyMatrix4(m.makeTranslation(cx + x, y, cz + z)));
    for (let z = -d / 2 + inset + pitch; z <= d / 2 - inset - pitch + 1e-6; z += pitch)
      for (const x of [-w / 2 + inset, w / 2 - inset]) parts.push(ball.clone().applyMatrix4(m.makeTranslation(cx + x, y, cz + z)));
  }
  return fuse(parts);
}

/** Condensadores del sustrato alrededor del die (cara inferior del encapsulado). */
export function substrateCaps(cx: number, cz: number, die: [number, number], gap: number, top: number): Smd[] {
  const out: Smd[] = [];
  const hw = die[0] / 2 + gap, hd = die[1] / 2 + gap;
  for (let x = -hw; x <= hw; x += 1.1) {
    out.push({ kind: "c0402", x: cx + x, z: cz - hd, w: 0.8, d: 0.4, h: 0.32, rot: 0, top });
    out.push({ kind: "c0402", x: cx + x, z: cz + hd, w: 0.8, d: 0.4, h: 0.32, rot: 0, top });
  }
  for (let z = -hd + 1.4; z <= hd - 1.4; z += 1.1) {
    out.push({ kind: "c0402", x: cx - hw, z: cz + z, w: 0.4, d: 0.8, h: 0.32, rot: 0, top });
    out.push({ kind: "c0402", x: cx + hw, z: cz + z, w: 0.4, d: 0.8, h: 0.32, rot: 0, top });
  }
  return out;
}

export function cylinderY(r: number, y0: number, y1: number, seg = 24, x = 0, z = 0) {
  const g = new CylinderGeometry(r, r, y1 - y0, seg);
  g.translate(x, (y0 + y1) / 2, z);
  return g;
}
