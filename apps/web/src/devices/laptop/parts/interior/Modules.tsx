import { useMemo } from "react";
import { BoxGeometry, type BufferGeometry, Shape } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { fuse, tint } from "../../../../engine/geometry/merge";
import { circlePathXZ, horizontalPlate } from "../../../../engine/geometry/plates";
import { LAPTOP } from "../../dimensions";
import { interiorMaterials } from "../../materials/interior";
import { cylinderY } from "../board/geometry";
import { label } from "./labels";

const L = LAPTOP;
const GOLD = "#C9A86A";

function chip(w: number, d: number, y0: number, y1: number, x: number, z: number, color = "#141517") {
  const g = new RoundedBoxGeometry(w, y1 - y0, d, 2, 0.12);
  g.translate(x, (y0 + y1) / 2, z);
  return tint(g, color);
}
function block(w: number, h: number, d: number, x: number, y: number, z: number, color: string) {
  const g = new BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return tint(g, color);
}

/** PCB de módulo con muesca de posición en el borde de contactos (sistema local: centro del módulo). */
function modulePcb(w: number, d: number, y0: number, t: number, notchX: number, edge: "back" | "west", sideNotches = false) {
  const s = new Shape();
  const hw = w / 2, hd = d / 2;
  // Contorno en plano XZ (y del Shape = −z); borde de contactos atrás (z = −hd) u oeste (x = −hw).
  const pts: [number, number][] = [];
  if (edge === "back") {
    pts.push([-hw, -hd], [notchX - 0.6, -hd], [notchX - 0.6, -hd + 3], [notchX + 0.6, -hd + 3], [notchX + 0.6, -hd], [hw, -hd]);
    if (sideNotches) pts.push([hw, 4], [hw - 1.6, 5.2], [hw - 1.6, 6.8], [hw, 8]);
    pts.push([hw, hd], [-hw, hd]);
    if (sideNotches) pts.push([-hw, 8], [-hw + 1.6, 6.8], [-hw + 1.6, 5.2], [-hw, 4]);
  } else {
    pts.push([-hw, -hd], [hw - 3, -hd], [hw, -hd + 3], [hw, hd - 3], [hw - 3, hd], [-hw, hd], [-hw, notchX + 0.6], [-hw + 3, notchX + 0.6], [-hw + 3, notchX - 0.6], [-hw, notchX - 0.6]);
  }
  pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  s.closePath();
  if (edge === "west") s.holes.push(circlePathXZ(hw - 2.2, 0, 1.6, 16));
  return horizontalPlate(s, y0, t, 0.08, 1, 4);
}

/** Dedos dorados del conector de borde (ambas caras). */
function fingers(w: number, along: "x" | "z", count: number, y0: number, t: number, x: number, z: number, len: number) {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const o = -w / 2 + 1 + ((i + 0.5) / count) * (w - 2);
    for (const y of [y0 - 0.01, y0 + t + 0.01]) {
      parts.push(along === "x" ? block(0.35, 0.02, len, x + o, y, z, GOLD) : block(len, 0.02, 0.35, x, y, z + o, GOLD));
    }
  }
  return fuse(parts);
}

export function Modules() {
  const im = interiorMaterials();
  const g = useMemo(() => {
    // SO-DIMM (sistema local: centro del módulo; contactos hacia −Z)
    const r = L.ram;
    const [w, d] = r.module;
    const pcb = modulePcb(w, d, r.pcbY, r.pcbT, -6, "back", true);
    const chips: BufferGeometry[] = [];
    for (let i = 0; i < 4; i++) {
      const x = -w / 2 + 9 + i * 17;
      chips.push(chip(11, 9, r.pcbY - 1.0, r.pcbY, x, 3));
      chips.push(chip(11, 9, r.pcbY + r.pcbT, r.pcbY + r.pcbT + 1.0, x, 3));
    }
    // SPD y PMIC
    chips.push(chip(3, 3, r.pcbY - 0.7, r.pcbY, w / 2 - 6, -9), chip(4, 4, r.pcbY - 0.8, r.pcbY, -w / 2 + 6, -9));
    const ramChips = fuse(chips);
    const ramFingers = fingers(w - 4, "x", 46, r.pcbY, r.pcbT, 0, -d / 2 + 1.6, 3);
    // Zócalo (cuerpo y pestañas metálicas)
    const sock = r.socket;
    const sockZ = -d / 2 - sock.d / 2;
    const sockBody = fuse([
      block(sock.w, L.board.y[0] - r.y[0], sock.d, 0, (L.board.y[0] + r.y[0]) / 2, sockZ, "#1C1D1F"),
      block(sock.w - 2, 0.5, 1.4, 0, r.pcbY + r.pcbT / 2, -d / 2 + 0.2, "#26272A"),
    ]);
    // Pestañas metálicas, una por lado: el taller las abre hacia fuera antes de soltar el módulo.
    const latches = ([-1, 1] as const).map((sx) => {
      const x = sx * (w / 2 - 0.5);
      return fuse([
        block(0.5, 1.4, 21.5, x, 4.7, -d / 2 + 10.75, "#A8ABAE"),
        block(1.8, 0.5, 1.5, x - sx * 0.8, 4.2, 6, "#A8ABAE"),
        block(0.5, 1.8, 1.5, x - sx * 0.5, 3.3, 6, "#A8ABAE"),
      ]);
    });
    const ramLabel = label(60, 9.6, {
      bg: "#D9DADB",
      fg: "#1B1C1E",
      lines: [
        { text: "16 GB  DDR5-5600  SO-DIMM", size: 2.1, weight: 700 },
        { text: "1Rx8 · 1,1 V · 262 pines", size: 1.5, mono: true },
      ],
    });

    // SSD M.2 2280 (sistema local: centro; contactos al oeste −X)
    const s = L.ssd;
    const ssdPcb = modulePcb(s.w - 4, s.d, s.pcbY, s.pcbT, 3.5, "west");
    const ssdParts = fuse([
      chip(8.5, 8.5, s.pcbY - 0.9, s.pcbY, -20, 0),
      chip(4.5, 7, s.pcbY - 0.8, s.pcbY, -9, 0),
      chip(13, 16, s.pcbY - 1.1, s.pcbY, 7, 0),
      chip(13, 16, s.pcbY - 1.1, s.pcbY, 23, 0),
      ...Array.from({ length: 10 }, (_, i) => block(1.0, 0.5, 0.5, -29 + (i % 5) * 1.6, s.pcbY - 0.25, -7 + Math.floor(i / 5) * 14, "#6E6A64")),
    ]);
    const ssdFingers = fingers(s.d - 3, "z", 33, s.pcbY, s.pcbT, -(s.w - 4) / 2 + 1.5, 0, 3);
    const ssdLabel = label(36, 18, {
      bg: "#2A2C2F",
      fg: "#D0D2D4",
      lines: [
        { text: "SSD NVMe · 1 TB", size: 2.6, weight: 700 },
        { text: "M.2 2280 · PCIe 4.0 ×4", size: 1.6, mono: true },
        { text: "No retirar: anula la garantía", size: 1.3 },
      ],
    });

    // Wi-Fi 2230: blindaje metálico y dos conectores coaxiales
    const wf = L.wifi;
    const wifiPcb = modulePcb(wf.w - 4, wf.d, wf.pcbY, wf.pcbT, 3.5, "west");
    const shieldCan = new RoundedBoxGeometry(17, 1.1, 18, 2, 0.2);
    shieldCan.translate(-4, wf.pcbY - 0.55, 0);
    const ufl = fuse([
      tint(cylinderY(1.0, wf.pcbY - 1.2, wf.pcbY, 20, 6, -4), "#B5B8BB"),
      tint(cylinderY(1.0, wf.pcbY - 1.2, wf.pcbY, 20, 10, -4), "#B5B8BB"),
    ]);
    const wifiLabel = label(15, 16, {
      bg: "#B4B7BA",
      fg: "#1B1C1E",
      lines: [
        { text: "WLAN", size: 2.2, weight: 700 },
        { text: "2×2 · BT", size: 1.4, mono: true },
        { text: "M.2 2230", size: 1.4, mono: true },
      ],
    });
    const wifiFingers = fingers(wf.d - 3, "z", 30, wf.pcbY, wf.pcbT, -(wf.w - 4) / 2 + 1.5, 0, 3);

    // Zócalos M.2 con separador (soldados a la placa) y tornillo de fijación (pieza aparte)
    const m2 = (len: number, pcbY: number) =>
      fuse([
        block(4, L.board.y[0] - (pcbY - 0.8), 22, -len / 2 + 2, (L.board.y[0] + pcbY - 0.8) / 2, 0, "#1C1D1F"),
        tint(cylinderY(2.4, pcbY + 0.8, L.board.y[0], 24, len / 2 - 2.2, 0), "#B5B8BB"),
      ]);
    const m2Screw = (len: number, pcbY: number) => tint(cylinderY(2.1, pcbY - 0.6, pcbY, 24, len / 2 - 2.2, 0), "#A3A6A9");
    const shift = (g: BufferGeometry, dx: number) => g.translate(dx, 0, 0);
    return {
      pcb, ramLabel, ramHw: fuse([ramChips, ramFingers]), sockBody, latches,
      ssdPcb, ssdLabel, ssdHw: fuse([shift(ssdParts, 2), shift(ssdFingers, 2)]), ssdSocket: m2(s.w, s.pcbY), ssdScrew: m2Screw(s.w, s.pcbY),
      wifiPcb, shieldCan, wifiLabel, wifiHw: fuse([ufl, shift(wifiFingers, 2)]), wifiSocket: m2(wf.w, wf.pcbY), wifiScrew: m2Screw(wf.w, wf.pcbY),
    };
  }, []);

  const pcbMat = im.pcb;
  return (
    <group name="modules">
      {L.ram.at.map(([x, z], i) => (
        <group key={i} name={`memory.ram.${i + 1}`} position={[x, 0, z]}>
          <group name={`memory.ram.${i + 1}.module`}>
            <mesh geometry={g.pcb} material={pcbMat} />
            <mesh geometry={g.ramHw} material={im.smd} />
            <mesh geometry={g.ramLabel.geo} material={g.ramLabel.mat} position={[-0.3, L.ram.pcbY - 1.02, 3]} />
          </group>
          <mesh name={`memory.ram.${i + 1}.socket`} geometry={g.sockBody} material={im.smd} />
          <mesh name={`memory.ram.${i + 1}.latch.left`} geometry={g.latches[0]} material={im.smd} />
          <mesh name={`memory.ram.${i + 1}.latch.right`} geometry={g.latches[1]} material={im.smd} />
        </group>
      ))}
      <group name="storage.ssd" position={[L.ssd.x, 0, L.ssd.z]}>
        <group name="storage.ssd.module">
          <mesh geometry={g.ssdPcb} material={pcbMat} position-x={2} />
          <mesh geometry={g.ssdHw} material={im.smd} />
          <mesh geometry={g.ssdLabel.geo} material={g.ssdLabel.mat} position={[17, L.ssd.pcbY - 1.12, 0]} />
        </group>
        <mesh name="storage.ssd.socket" geometry={g.ssdSocket} material={im.smd} />
        <mesh name="storage.ssd.screw" geometry={g.ssdScrew} material={im.smd} />
      </group>
      <group name="io.wifi" position={[L.wifi.x, 0, L.wifi.z]}>
        <group name="io.wifi.module">
          <mesh geometry={g.wifiPcb} material={pcbMat} position-x={2} />
          <mesh geometry={g.shieldCan} material={im.shield} />
          <mesh geometry={g.wifiHw} material={im.smd} />
          <mesh geometry={g.wifiLabel.geo} material={g.wifiLabel.mat} position={[-4, L.wifi.pcbY - 1.12, 0]} />
        </group>
        <mesh name="io.wifi.socket" geometry={g.wifiSocket} material={im.smd} />
        <mesh name="io.wifi.screw" geometry={g.wifiScrew} material={im.smd} />
      </group>
    </group>
  );
}
