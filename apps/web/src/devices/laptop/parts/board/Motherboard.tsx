import { use, useMemo } from "react";
import { BoxGeometry, type Material, MeshPhysicalMaterial, Shape } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { horizontalPlate } from "../../../../engine/geometry/plates";
import { fuse, tint } from "../../../../engine/geometry/merge";
import { rng } from "../../../../engine/random";
import { LAPTOP } from "../../dimensions";
import { canvasTexture, interiorMaterials, texturedMaterial } from "../../materials/interior";
import { bgaBalls, cylinderY, pcbGeometry, smdGeometry, substrateCaps } from "./geometry";
import { boardLayout, TOP_CONNECTORS, type Smd } from "./layout";
import { BOARD_BOUNDS, boardBottomCanvas, boardTopCanvas, dieCanvas, monoFontReady } from "./textures";

const L = LAPTOP;

/** Pasta térmica: mancha de borde irregular algo mayor que el die, aplastada por la placa fría. */
function pasteGeometry(cx: number, cz: number, die: [number, number], seed: number) {
  const r = rng(seed);
  const s = new Shape();
  const n = 48;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a), sn = Math.sin(a);
    // Mancha aplastada: cubre el centro del die y deja ver sus esquinas (como al levantar la placa fría).
    const ex = Math.sign(c) * Math.pow(Math.abs(c), 0.6) * (die[0] / 2) * (0.78 + r() * 0.12);
    const ez = Math.sign(sn) * Math.pow(Math.abs(sn), 0.6) * (die[1] / 2) * (0.8 + r() * 0.14);
    if (i === 0) s.moveTo(cx + ex, -(cz + ez));
    else s.lineTo(cx + ex, -(cz + ez));
  }
  s.closePath();
  return horizontalPlate(s, 4.4, 0.05, 0, 1, 1);
}

function packageParts(kind: "cpu" | "gpu") {
  const p = L[kind];
  const { x, z, w, d, die } = p;
  // Relleno y bolas (5,5–5,8), sustrato (4,9–5,5), die (4,45–4,9), pasta (4,40–4,45).
  const underfill = new BoxGeometry(w - 2.2, 0.3, d - 2.2);
  underfill.translate(x, 5.65, z);
  const balls = bgaBalls(x, z, w, d, 0.65, 5.66, 0.17);
  const substrate = new RoundedBoxGeometry(w, 0.6, d, 2, 0.15);
  substrate.translate(x, 5.2, z);
  const dieG = new BoxGeometry(die[0], 0.45, die[1]);
  dieG.translate(x, 4.675, z);
  const caps = substrateCaps(x, z, die, kind === "cpu" ? 2.0 : 2.4, 4.9);
  const paste = pasteGeometry(x, z, die, kind === "cpu" ? 11 : 12);
  return { underfill, balls, substrate, dieG, caps, paste };
}

export function Motherboard() {
  use(monoFontReady);
  const im = interiorMaterials();
  const built = useMemo(() => {
    const smds: Smd[] = boardLayout();
    // Memorias de vídeo: encapsulados BGA de 14 × 12
    L.vram.at.forEach(([x, z], i) => smds.push({ kind: "ic", x, z, w: L.vram.size[0], d: L.vram.size[1], h: 1.0, rot: 0, ref: `U${5 + i}` }));

    const B = BOARD_BOUNDS;
    const tex = (c: HTMLCanvasElement) => {
      const t = canvasTexture(c);
      t.repeat.set(1 / B.w, 1 / B.d);
      t.offset.set(-B.x0 / B.w, B.z1 / B.d);
      return t;
    };
    const bottomMat = texturedMaterial("pcb-inferior", tex(boardBottomCanvas(smds)), { roughness: 0.55, clearcoat: 0.3 });
    const topMat = texturedMaterial("pcb-superior", tex(boardTopCanvas()), { roughness: 0.55, clearcoat: 0.3 });
    const edgeMat = new MeshPhysicalMaterial({ name: "pcb-canto", color: "#3B3D3A", roughness: 0.7 });
    const pcb = pcbGeometry();

    const cpu = packageParts("cpu");
    const gpu = packageParts("gpu");
    const dieMat = (k: "cpu" | "gpu") => {
      const m = texturedMaterial(`die-${k}`, canvasTexture(dieCanvas(k)), { metalness: 0.9, roughness: 0.08, iridescence: 0.25 });
      const edge = new MeshPhysicalMaterial({ name: "die-canto", color: "#2C2F35", metalness: 0.5, roughness: 0.3 });
      // Grupos de BoxGeometry: +x, −x, +y, −y, +z, −z. La cara visible del die es la inferior (−y).
      return [edge, edge, edge, m, edge, edge] as Material[];
    };
    const smdAll = smdGeometry([...smds, ...cpu.caps, ...gpu.caps]);

    // Pila de botón (RTC) envuelta en termorretráctil, cara metálica abajo.
    const rtc = L.rtc;
    const rtcBody = cylinderY(rtc.d / 2, rtc.y[0] + 0.15, rtc.y[1], 40, rtc.x, rtc.z);
    const rtcFace = cylinderY(rtc.d / 2 - 1.2, rtc.y[0], rtc.y[0] + 0.15, 40, rtc.x, rtc.z);

    // Tornillos de la placa: cabeza bajo la placa con arandela
    const screwHeads = fuse(
      L.board.screws.flatMap(([x, z]) => [
        tint(cylinderY(2.3, 5.2, 5.8, 24, x, z), "#A3A6A9"),
        tint(cylinderY(0.9, 5.15, 5.2, 12, x, z), "#3A3B3C"),
      ]),
    );

    // Conectores ZIF de la cara superior (pantalla, teclado, panel táctil): cuerpo negro y pestaña.
    const zif = fuse(
      Object.values(TOP_CONNECTORS).flatMap((c) => {
        const body = new BoxGeometry(c.w, 0.3, c.d);
        body.translate(c.x, L.board.y[1] + 0.15, c.z);
        const latch = new BoxGeometry(c.w + 0.6, 0.12, 0.9);
        latch.translate(c.x, L.board.y[1] + 0.36, c.z + c.d / 2 - 0.45);
        return [tint(body, "#1A1B1C"), tint(latch, "#6A5A3C")];
      }),
    );
    const hardware = fuse([smdAll, screwHeads, zif]);
    return { pcb, mats: [bottomMat, topMat, edgeMat], cpu, gpu, cpuDie: dieMat("cpu"), gpuDie: dieMat("gpu"), hardware, rtcBody, rtcFace };
  }, []);

  const pkg = (p: ReturnType<typeof packageParts>, dieMats: Material[], id: string) => (
    <group name={id}>
      <mesh geometry={p.underfill} material={im.plasticBlack} />
      <mesh geometry={p.balls} material={im.shield} />
      <mesh geometry={p.substrate} material={im.substrate} />
      <mesh name={`${id}.die`} geometry={p.dieG} material={dieMats} />
      <mesh name={`${id}.paste`} geometry={p.paste} material={im.paste} />
    </group>
  );

  return (
    <group name="board.main">
      <mesh name="board.pcb" geometry={built.pcb} material={built.mats} castShadow receiveShadow />
      <mesh name="board.smd" geometry={built.hardware} material={im.smd} userData={{ micro: true }} />
      {pkg(built.cpu, built.cpuDie, "board.cpu")}
      {pkg(built.gpu, built.gpuDie, "board.gpu")}
      <group name="board.rtc">
        <mesh geometry={built.rtcBody} material={im.cellWrap} />
        <mesh geometry={built.rtcFace} material={im.steelSheet} />
      </group>
    </group>
  );
}

