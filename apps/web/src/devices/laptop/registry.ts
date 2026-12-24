import { CABLES, cableBoxes } from "./cables";
import { LAPTOP } from "./dimensions";
import { LID_CABLES, lidBoxes } from "./display";
import { bracketScrews } from "./parts/board/layout";

/**
 * Registro de piezas del portátil: identificador, sistema, padre y volumen ocupado (cajas en mm).
 * Las piezas de la base están en coordenadas del mundo con el equipo montado; las de la tapa, en el
 * sistema local de la tapa (origen en el eje de la bisagra, cerrada). La prueba de intersecciones
 * recorre este registro, y los componentes 3D leen de aquí sus posiciones.
 */
export type System =
  | "chasis" | "pantalla" | "entrada" | "placa" | "memoria"
  | "almacenamiento" | "refrigeracion" | "energia" | "conectividad" | "audio";

export type Box = { min: [number, number, number]; max: [number, number, number] };
export type Frame = "base" | "tapa";
export type RegistryPart = { id: string; system: System; parentId?: string; frame: Frame; boxes: Box[] };

/** Caja a partir de centro en planta (x, z), tamaño (w, d) y rango Y. */
export const box = (x: number, z: number, w: number, d: number, y0: number, y1: number): Box => ({
  min: [x - w / 2, y0, z - d / 2],
  max: [x + w / 2, y1, z + d / 2],
});

const L = LAPTOP;

function heatpipeBoxes(pts: [number, number][]): Box[] {
  const w = L.heatpipes.width / 2;
  const [y0, y1] = L.heatpipes.y;
  const out: Box[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1]!;
    const [bx, bz] = pts[i]!;
    out.push({ min: [Math.min(ax, bx) - w, y0, Math.min(az, bz) - w], max: [Math.max(ax, bx) + w, y1, Math.max(az, bz) + w] });
  }
  return out;
}

export function buildRegistry(): RegistryPart[] {
  const kb0 = L.keyboard;
  const parts: RegistryPart[] = [];
  const add = (id: string, system: System, boxes: Box[], parentId?: string, frame: Frame = "base") =>
    parts.push({ id, system, boxes, parentId, frame });

  const b = L.board;
  add("board.main", "placa", [
    box(b.central.x, b.central.z, b.central.w, b.central.d, b.y[0], b.y[1]),
    box(-b.arms.x, b.arms.z, b.arms.w, b.arms.d, b.y[0], b.y[1]),
    box(b.arms.x, b.arms.z, b.arms.w, b.arms.d, b.y[0], b.y[1]),
  ]);
  add("board.cpu", "placa", [box(L.cpu.x, L.cpu.z, L.cpu.w, L.cpu.d, L.cpu.y[0], L.cpu.y[1])], "board.main");
  add("board.gpu", "placa", [box(L.gpu.x, L.gpu.z, L.gpu.w, L.gpu.d, L.gpu.y[0], L.gpu.y[1])], "board.main");
  L.vram.at.forEach(([x, z], i) => add(`board.vram.${i + 1}`, "placa", [box(x, z, L.vram.size[0], L.vram.size[1], L.vram.y[0], L.vram.y[1])], "board.main"));
  add("power.vrm", "energia", [box(L.vrm.x, L.vrm.z, L.vrm.w, L.vrm.d, L.vrm.y[0], L.vrm.y[1])], "board.main");
  add("board.rtc", "energia", [box(L.rtc.x, L.rtc.z, L.rtc.d, L.rtc.d, L.rtc.y[0], L.rtc.y[1])], "board.main");

  L.ram.at.forEach(([x, z], i) => {
    const [w, d] = L.ram.module;
    // Módulo y zócalo con pestañas: ocupan su caja de 69,6 × 30 más el cuerpo del zócalo detrás.
    // El módulo y su zócalo son piezas distintas: el zócalo va soldado a la placa y el módulo sale.
    add(`memory.ram.${i + 1}`, "memoria", [box(x, z, w, d, L.ram.pcbY - 1.0, L.ram.pcbY + L.ram.pcbT + 1.0)], "board.main");
    add(`memory.ram.${i + 1}.socket`, "memoria", [box(x, z - d / 2 - L.ram.socket.d / 2, L.ram.socket.w, L.ram.socket.d, L.ram.y[0], L.ram.y[1])], "board.main");
  });
  // Tarjetas M.2: la tarjeta (con sus chips, por debajo) y, aparte, el zócalo y el separador del
  // tornillo, que van soldados a la placa.
  for (const [id, sys, m] of [["storage.ssd", "almacenamiento", L.ssd], ["io.wifi", "conectividad", L.wifi]] as const) {
    const x0 = m.x - m.w / 2;
    add(id, sys, [{ min: [x0 + 4, m.pcbY - 1.2, m.z - m.d / 2], max: [m.x + m.w / 2, m.pcbY + m.pcbT, m.z + m.d / 2] }], "board.main");
    add(`${id}.socket`, sys, [
      { min: [x0, m.pcbY - 0.8, m.z - 11], max: [x0 + 4, L.board.y[0], m.z + 11] },
      box(m.x + m.w / 2 - 2.2, m.z, 4.8, 4.8, m.pcbY + m.pcbT, L.board.y[0]),
    ], "board.main");
  }

  const half = L.base.width / 2;
  for (const p of L.ports.items) {
    const o = L.ports.openings[p.kind];
    const x0 = p.side * half - p.side * (L.ports.depth + 0.4);
    const x1 = p.side * half - p.side * 0.5;
    parts.push({
      id: p.id,
      system: "conectividad",
      parentId: "board.main",
      frame: "base",
      boxes: [{ min: [Math.min(x0, x1), L.ports.centerY - o.h / 2, p.z - o.w / 2], max: [Math.max(x0, x1), L.ports.centerY + o.h / 2, p.z + o.w / 2] }],
    });
  }

  L.fans.at.forEach(([x, z], i) => add(`cooling.fan.${i ? "right" : "left"}`, "refrigeracion", [box(x, z, L.fans.size, L.fans.size, L.fans.y[0], L.fans.y[1])]));
  L.fins.at.forEach(([x, z], i) => add(`cooling.fins.${i ? "right" : "left"}`, "refrigeracion", [box(x, z, L.fins.size[0], L.fins.size[1], L.fins.y[0], L.fins.y[1])]));
  const cp = L.coldPlate;
  add("cooling.coldplate.cpu", "refrigeracion", [box(L.cpu.x, L.cpu.z, L.cpu.die[0] + 8, L.cpu.die[1] + 7, cp.y[0], cp.y[1])]);
  add("cooling.coldplate.gpu", "refrigeracion", [box(L.gpu.x, L.gpu.z, L.gpu.die[0] + 8, L.gpu.die[1] + 7, cp.y[0], cp.y[1])]);
  // Tornillos con muelle de los soportes: columna de la cabeza (Y 3,0) a la placa.
  for (const [x, z] of bracketScrews()) add(`cooling.bracket.screw.${x}.${z}`, "refrigeracion", [box(x, z, 4.8, 4.8, 3.0, L.board.y[0])], "board.main");
  for (const hp of L.heatpipes.paths) add(hp.id, "refrigeracion", heatpipeBoxes(hp.pts));

  add("power.battery", "energia", [box(L.battery.x, L.battery.z, L.battery.w, L.battery.d, L.battery.y[0], L.battery.y[1])]);
  L.speakers.at.forEach(([x, z], i) => add(`audio.speaker.${i ? "right" : "left"}`, "audio", [box(x, z, L.speakers.size[0], L.speakers.size[1], L.speakers.y[0], L.speakers.y[1])]));
  // Bisagras: hoja bajo la cubierta y brazo que sube por la ranura de la cubierta hasta el eje.
  // El barril (en el eje) queda dentro del canto trasero de la tapa, que es macizo: ver DECISIONS.md.
  L.hinges.at.forEach(([x, z], i) =>
    add(`chassis.hinge.${i ? "right" : "left"}`, "chasis", [
      box(x, z, L.hinges.leaf[0], L.hinges.leaf[1], L.hinges.y[0], L.hinges.y[1]),
      box(x, L.hinge.z, 6, 1.2, L.hinges.y[1], L.base.height),
    ]),
  );
  // Cubierta (reposamanos) con sus huecos: teclado, panel táctil y ranuras de bisagra.
  const dk = L.base.deck;
  const deckBoxes: Box[] = [];
  const kbX0 = kb0.center[0] - kb0.size[0] / 2 - kb0.wellMargin, kbX1 = kb0.center[0] + kb0.size[0] / 2 + kb0.wellMargin;
  const kbZ0 = kb0.center[1] - kb0.size[1] / 2 - kb0.wellMargin, kbZ1 = kb0.center[1] + kb0.size[1] / 2 + kb0.wellMargin;
  const tpZ0 = L.trackpad.center[1] - L.trackpad.size[1] / 2 - L.trackpad.clearance;
  const tpX = L.trackpad.size[0] / 2 + L.trackpad.clearance;
  const inX = L.base.width / 2 - L.base.wall, inZ = L.base.depth / 2 - L.base.wall;
  const slotX = L.hinges.at.map(([x]) => x);
  // Franja trasera troceada entre ranuras
  const cuts = [-inX, ...slotX.flatMap((x) => [x - 3.3, x + 3.3]), inX];
  for (let k = 0; k < cuts.length; k += 2) deckBoxes.push({ min: [cuts[k]!, dk.bottom, -inZ], max: [cuts[k + 1]!, dk.bottom + dk.thickness, kbZ0] });
  deckBoxes.push({ min: [-inX, dk.bottom, kbZ0], max: [kbX0, dk.bottom + dk.thickness, kbZ1] });
  deckBoxes.push({ min: [kbX1, dk.bottom, kbZ0], max: [inX, dk.bottom + dk.thickness, kbZ1] });
  deckBoxes.push({ min: [-inX, dk.bottom, kbZ1], max: [-tpX, dk.bottom + dk.thickness, inZ] });
  deckBoxes.push({ min: [tpX, dk.bottom, kbZ1], max: [inX, dk.bottom + dk.thickness, inZ] });
  deckBoxes.push({ min: [-tpX, dk.bottom, kbZ1], max: [tpX, dk.bottom + dk.thickness, tpZ0] });
  add("chassis.topcase.deck", "chasis", deckBoxes);
  add("chassis.bottomcover", "chasis", [{ min: [-inX, 0, -inZ], max: [inX, L.bottomCover.thickness, inZ] }]);

  // Torretas de la carcasa superior (de la tapa inferior a la cubierta) y de la placa (de la placa a la cubierta).
  const bo = L.bottomCover.boss.outer;
  for (const [x, z] of L.bottomCover.screws)
    add(`chassis.boss.${x}.${z}`, "chasis", [box(x, z, bo, bo, L.bottomCover.thickness, L.base.deck.bottom)], "chassis.topcase");
  for (const [x, z] of L.board.screws)
    add(`chassis.boardboss.${x}.${z}`, "chasis", [box(x, z, bo, bo, L.board.y[1], L.base.deck.bottom)], "chassis.topcase");

  const an = L.anchors;
  L.fans.at.forEach(([fx, fz], i) => {
    const x = fx + (i ? 1 : -1) * an.fanEar[0], z = fz + an.fanEar[1];
    add(`chassis.post.fan.${i ? "right" : "left"}`, "chasis", [box(x, z, an.post, an.post, L.fans.y[1], L.base.deck.bottom)], `cooling.fan.${i ? "right" : "left"}`);
  });
  for (const [x, z] of an.battery) {
    add(`power.battery.ear.${x}.${z}`, "energia", [box(x, z, 6, 6, 6.3, L.battery.y[1])], "power.battery");
    add(`chassis.post.battery.${x}.${z}`, "chasis", [box(x, z, an.post, an.post, L.battery.y[1], L.base.deck.bottom)], `power.battery.ear.${x}.${z}`);
  }
  an.speaker.forEach(([x, z]) =>
    add(`chassis.post.speaker.${x}.${z}`, "chasis", [box(x, z, an.post, an.post, L.speakers.y[0] + 4, L.base.deck.bottom)], `audio.speaker.${x < 0 ? "left" : "right"}`),
  );

  const r = L.ribs;
  const ribBoxes: Box[] = [];
  for (const s of [-1, 1]) {
    const xa = s > 0 ? r.x[0] : -r.x[1], xb = s > 0 ? r.x[1] : -r.x[0];
    for (const z of r.alongX) ribBoxes.push({ min: [xa, r.y[0], z - r.t / 2], max: [xb, r.y[1], z + r.t / 2] });
    for (const x of r.alongZ) ribBoxes.push({ min: [s * x - r.t / 2, r.y[0], r.z[0]], max: [s * x + r.t / 2, r.y[1], r.z[1]] });
  }
  add("chassis.ribs", "chasis", ribBoxes, "chassis.topcase");

  for (const c of [...CABLES, ...LID_CABLES]) add(c.id, c.system, cableBoxes(c), undefined, c.frame);
  for (const p of lidBoxes()) add(p.id, "pantalla", p.boxes, p.parentId, "tapa");

  const kb = L.keyboard;
  add("input.keyboard", "entrada", [
    box(kb.center[0], kb.center[1], kb.size[0] + kb.wellMargin * 2 - 0.6, kb.size[1] + kb.wellMargin * 2 - 0.6, kb.plateBottom, L.base.deck.bottom),
  ]);
  const tp = L.trackpad;
  add("input.trackpad", "entrada", [box(tp.center[0], tp.center[1], tp.size[0] - 2, tp.size[1] - 2, tp.bottom, tp.top - tp.glassThickness)]);
  return parts;
}

/**
 * Contactos intencionados: piezas que se tocan o se encajan a propósito. Cualquier otro solape de cajas
 * es un error.
 */
export const INTENDED_CONTACTS: [string, string, string][] = [
  ...[...CABLES, ...LID_CABLES].flatMap((c) => c.ends.map((e) => [c.id, e, "el cable termina en su conector"] as [string, string, string])),
  ...LAPTOP.ram.at.map((_, i) => [`memory.ram.${i + 1}`, `memory.ram.${i + 1}.socket`, "el canto del módulo entra en la ranura del zócalo y gira en ella"] as [string, string, string]),
  ["storage.ssd", "storage.ssd.socket", "el canto de la tarjeta entra en su zócalo M.2 y gira en él"],
  ["io.wifi", "io.wifi.socket", "el canto de la tarjeta entra en su zócalo M.2 y gira en él"],
];

export function boxesOverlap(a: Box, b: Box, eps = 1e-6) {
  return a.min.every((v, i) => v < b.max[i]! - eps) && b.min.every((v, i) => v < a.max[i]! - eps);
}
