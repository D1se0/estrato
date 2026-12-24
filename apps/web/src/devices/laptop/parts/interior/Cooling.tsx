import { useMemo } from "react";
import { BoxGeometry, type BufferGeometry, CylinderGeometry, Path, Shape, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { fuse } from "../../../../engine/geometry/merge";
import { circlePathXZ, horizontalPlate } from "../../../../engine/geometry/plates";
import { circle, filleted, helix, rect, stadium, sweep } from "../../../../engine/geometry/sweep";
import { LAPTOP } from "../../dimensions";
import { interiorMaterials } from "../../materials/interior";
import { bracketScrews } from "../board/layout";
import { cylinderY } from "../board/geometry";

const L = LAPTOP;
const DEG = Math.PI / 180;

/**
 * Soplador centrífugo (sistema local: centro del rodete; la salida mira hacia −Z). El ventilador
 * izquierdo es el reflejo del derecho.
 *  - Voluta: espiral de r=24 (lengüeta) a r=29,5, luego conducto recto hasta el borde trasero.
 *  - Rodete: 47 aspas curvadas hacia atrás entre r=9,6 y r=21,6, con anillo de refuerzo en las puntas.
 */
const TONGUE = -40;
const SPIRAL_END = 180;
const rSpiral = (deg: number) => 24 + 5.5 * ((deg - TONGUE) / (SPIRAL_END - TONGUE));
const BACK = -31;

function spiralPoints(offset: number, step = 6) {
  const pts: [number, number][] = [];
  for (let a = TONGUE; a <= SPIRAL_END + 1e-6; a += step) {
    const r = rSpiral(a) + offset;
    pts.push([Math.cos(a * DEG) * r, Math.sin(a * DEG) * r]);
  }
  return pts;
}

/** Contorno de la carcasa (planta): voluta exterior + conducto + borde trasero + lengüeta. */
function housingOutline(): [number, number][] {
  const outer = spiralPoints(1.0);
  const endR = rSpiral(SPIRAL_END) + 1.0;
  const tongue = spiralPoints(1.0)[0]!;
  return [...outer, [-endR, BACK], [tongue[0] + 4.5, BACK], [tongue[0] + 1.0, tongue[1]]];
}

function toShape(pts: [number, number][]) {
  const s = new Shape();
  pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  s.closePath();
  return s;
}

function fanGeometry() {
  const [y0, y1] = L.fans.y;
  const plateT = 0.3;
  const wallTop = y1 - plateT;
  // Placa inferior de chapa: boca de admisión partida por tres radios que sujetan el motor.
  const bottom = toShape(housingOutline());
  const spokes = 3;
  for (let i = 0; i < spokes; i++) {
    const a0 = (i / spokes) * 360 + 8, a1 = ((i + 1) / spokes) * 360 - 8;
    const p = new Path();
    const R = 22.5, r0 = 10.5;
    for (let a = a0; a <= a1; a += 4) {
      const x = Math.cos(a * DEG) * R, z = Math.sin(a * DEG) * R;
      if (a === a0) p.moveTo(x, -z);
      else p.lineTo(x, -z);
    }
    for (let a = a1; a >= a0; a -= 6) p.lineTo(Math.cos(a * DEG) * r0, -Math.sin(a * DEG) * r0);
    p.closePath();
    bottom.holes.push(p);
  }
  const bottomPlate = horizontalPlate(bottom, y0, plateT, 0.08, 1, 6);

  // Tapa superior (lámina oscura) con boca circular.
  const top = toShape(housingOutline());
  const hole = new Path();
  for (let i = 0; i < 64; i++) {
    const a = -(i / 64) * Math.PI * 2;
    if (i) hole.lineTo(Math.cos(a) * 19, -Math.sin(a) * 19);
    else hole.moveTo(Math.cos(a) * 19, -Math.sin(a) * 19);
  }
  top.holes.push(hole);
  const topPlate = horizontalPlate(top, wallTop, plateT, 0.08, 1, 6);

  // Pared de la voluta: cinta vertical a lo largo de la espiral y el conducto.
  const wallH = wallTop - (y0 + plateT);
  const yMid = (wallTop + y0 + plateT) / 2;
  const sp = spiralPoints(0.5, 4).map(([x, z]) => new Vector3(x, yMid, z));
  const endR = rSpiral(SPIRAL_END) + 0.5;
  const wallPath = [...sp, new Vector3(-endR, yMid, BACK + 0.5)];
  const wall = sweep(wallPath, rect(wallH, 1.0), { widthAxis: new Vector3(0, 1, 0) });
  const t0 = spiralPoints(0.5)[0]!;
  const tongueWall = sweep([new Vector3(t0[0], yMid, t0[1]), new Vector3(t0[0] + 4.0, yMid, BACK + 0.5)], rect(wallH, 1.0), { widthAxis: new Vector3(0, 1, 0) });

  // Rodete
  const hub = new CylinderGeometry(9.4, 9.4, 3.4, 48);
  hub.translate(0, y0 + plateT + 0.5 + 1.7, 0);
  const hubCap = new CylinderGeometry(8.6, 9.4, 0.3, 48);
  hubCap.translate(0, y0 + plateT + 0.5 + 3.4 + 0.15, 0);
  const motor = cylinderY(10.2, y0 + plateT - 0.05, y0 + plateT + 0.5, 48);

  const bladeH = 3.5;
  const bladeY = y0 + plateT + 0.6 + bladeH / 2;
  const arc: Vector3[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const r = 9.6 + t * 12;
    const a = -t * 28 * DEG; // curvadas hacia atrás respecto al giro (+φ)
    arc.push(new Vector3(Math.cos(a) * r, bladeY, Math.sin(a) * r));
  }
  const blade = sweep(arc, rect(bladeH, 0.32), { widthAxis: new Vector3(0, 1, 0) });
  const blades: BufferGeometry[] = [];
  for (let i = 0; i < L.fans.blades; i++) {
    const b = blade.clone();
    b.rotateY((i / L.fans.blades) * Math.PI * 2);
    blades.push(b);
  }
  const ringPath: Vector3[] = [];
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    ringPath.push(new Vector3(Math.cos(a) * 21.1, bladeY + bladeH / 2 - 0.15, Math.sin(a) * 21.1));
  }
  const ring = sweep(ringPath, rect(1.4, 0.3), { thicknessAxis: new Vector3(0, 1, 0), caps: false });
  const rotor = fuse([hub, hubCap, ...blades, ring]);
  // Orejeta de chapa atornillada a una columna de la carcasa superior (esquina libre junto a la lengüeta).
  const [ex, ez] = L.anchors.fanEar;
  const earShape = new Shape();
  const ear: [number, number][] = [[t0[0] + 1.5, t0[1] - 3], [ex + 2.6, ez + 2], [ex + 2.6, ez - 2.6], [t0[0] + 4.6, BACK]];
  ear.forEach(([x, z], i) => (i ? earShape.lineTo(x, -z) : earShape.moveTo(x, -z)));
  earShape.closePath();
  earShape.holes.push(circlePathXZ(ex, ez, 1.0, 16));
  const earPlate = horizontalPlate(earShape, wallTop, plateT, 0.08, 1, 4);
  const earScrew = cylinderY(1.6, wallTop - 0.45, wallTop, 20, ex, ez);
  return { bottomPlate: fuse([bottomPlate, earPlate, earScrew]), topPlate, walls: fuse([wall, tongueWall, motor]), rotor };
}

function finStack(cx: number, cz: number) {
  const [w, d] = L.fins.size;
  const [y0, y1] = L.fins.y;
  const n = Math.floor(w / L.fins.pitch);
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const x = cx - w / 2 + (i + 0.5) * L.fins.pitch;
    const fin = new BoxGeometry(L.fins.t, y1 - y0 - 0.12, d);
    fin.translate(x, (y0 + y1 - 0.12) / 2, cz);
    // Pestaña doblada arriba: cierra el techo de la pila
    const flange = new BoxGeometry(L.fins.pitch - 0.04, 0.12, d);
    flange.translate(x + L.fins.pitch / 2 - 0.08, y1 - 0.06, cz);
    parts.push(fin, flange);
  }
  // Placa de cobre bajo las aletas, soldada sobre los tubos
  return fuse(parts);
}

/** Placa fría de cobre y su soporte de chapa con brazos hacia los cuatro tornillos con muelle. */
function coldPlate(kind: "cpu" | "gpu") {
  const p = L[kind];
  const [y0, y1] = L.coldPlate.y;
  const w = p.die[0] + 8, d = p.die[1] + 7;
  const plate = new RoundedBoxGeometry(w, y1 - y0, d, 2, 0.4);
  plate.translate(p.x, (y0 + y1) / 2, p.z);
  const screws = bracketScrews().filter(([x]) => (kind === "cpu" ? x < 0 : x > 0));
  const arms: BufferGeometry[] = [];
  for (const [sx, sz] of screws) {
    // Los brazos nacen dentro del canto de la placa fría y pasan por encima de los tubos (Y 3,5–3,8).
    const cx = p.x + Math.sign(sx - p.x) * (w / 2 - 1);
    const cz = p.z + Math.sign(sz - p.z) * (d / 2 - 1);
    const path = [new Vector3(cx, 3.65, cz), new Vector3(sx, 3.65, sz)];
    arms.push(sweep(path, rect(3.2, 0.3), { thicknessAxis: new Vector3(0, 1, 0) }));
    const pad = cylinderY(2.4, 3.5, 3.8, 24, sx, sz);
    arms.push(pad);
  }
  // Tornillo con muelle: cabeza bajo el brazo, muelle hasta la placa base
  const heads: BufferGeometry[] = [], springs: BufferGeometry[] = [];
  for (const [sx, sz] of screws) {
    heads.push(cylinderY(1.9, 3.0, 3.5, 24, sx, sz));
    const coil = helix(1.35, L.board.y[0] - 4.05, 3.5, 16).map((v) => v.add(new Vector3(sx, 4.0, sz)));
    springs.push(sweep(coil, circle(0.18, 6), { caps: false }));
    springs.push(cylinderY(0.75, 3.8, L.board.y[0], 12, sx, sz));
  }
  return { plate, steel: fuse([...arms, ...heads, ...springs]) };
}

function heatpipe(pts: [number, number][]) {
  const [y0, y1] = L.heatpipes.y;
  const y = (y0 + y1) / 2;
  const path = filleted(pts.map(([x, z]) => new Vector3(x, y, z)), L.heatpipes.bend, 12, 1.5);
  return sweep(path, stadium(L.heatpipes.width, y1 - y0, 6), { thicknessAxis: new Vector3(0, 1, 0) });
}

export function Cooling() {
  const im = interiorMaterials();
  const g = useMemo(() => {
    const fan = fanGeometry();
    const fins = fuse(L.fins.at.map(([x, z]) => finStack(x, z)));
    const cpu = coldPlate("cpu");
    const gpu = coldPlate("gpu");
    const pipes = L.heatpipes.paths.map((p) => ({ id: p.id, geometry: heatpipe(p.pts) }));
    return { fan, fins, cpu, gpu, pipes };
  }, []);

  return (
    <group name="cooling">
      {L.fans.at.map(([x, z], i) => (
        <group key={i} name={`cooling.fan.${i ? "right" : "left"}`} position={[x, 0, z]} scale={[i ? 1 : -1, 1, 1]}>
          <mesh geometry={g.fan.bottomPlate} material={im.steelSheet} receiveShadow />
          <mesh geometry={g.fan.walls} material={im.plasticBlack} />
          <mesh geometry={g.fan.topPlate} material={im.mylar} castShadow />
          <mesh name={`cooling.fan.${i ? "right" : "left"}.rotor`} geometry={g.fan.rotor} material={im.bladePlastic} rotation-y={i * 0.11} />
        </group>
      ))}
      <mesh name="cooling.fins" geometry={g.fins} material={im.finAluminium} receiveShadow />
      {(["cpu", "gpu"] as const).map((k) => (
        <group key={k} name={`cooling.coldplate.${k}`}>
          <mesh geometry={g[k].plate} material={im.copper} />
          <mesh geometry={g[k].steel} material={im.steelSheet} />
        </group>
      ))}
      {g.pipes.map((p) => (
        <mesh key={p.id} name={p.id} geometry={p.geometry} material={im.copper} receiveShadow />
      ))}
    </group>
  );
}
