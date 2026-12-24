import { useMemo } from "react";
import { BoxGeometry, type BufferGeometry, CylinderGeometry, MeshPhysicalMaterial, RepeatWrapping } from "three";
import { fuse, tint } from "../../../../engine/geometry/merge";
import { rectCorners, sweptSlab } from "../../../../engine/geometry/sweptSlab";
import { rng } from "../../../../engine/random";
import { STACK } from "../../display";
import { canvasTexture, interiorMaterials } from "../../materials/interior";

const S = STACK;
const slab = (x: number, y: [number, number], z: [number, number]) => {
  const g = new BoxGeometry(2 * x, y[1] - y[0], z[1] - z[0]);
  g.translate(0, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  return g;
};
const at = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) => {
  const g = new BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return tint(g, color);
};

/** Patrón de puntos de la guía de luz: más densos lejos de los LED para repartir la luz. */
function dotsTexture() {
  const W = 1024, H = 660;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#AEB6BA";
  ctx.fillRect(0, 0, W, H);
  const r = rng(8);
  ctx.fillStyle = "#E6ECEE";
  for (let y = 4; y < H; y += 7)
    for (let x = 4 + ((y / 7) % 2) * 3.5; x < W; x += 7) {
      // v=0 junto a los LED (canto inferior) → puntos pequeños; lejos → grandes.
      const t = 1 - y / H;
      const rad = 0.6 + t * 2.1 + r() * 0.2;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  const tex = canvasTexture(c);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  return tex;
}

/** Capas de la pantalla, cámara y micrófonos, placa de fuente y antenas (sistema local de la tapa, mm). */
export function DisplayStack() {
  const im = interiorMaterials();
  const g = useMemo(() => {
    const lcd = slab(S.lcd.x, S.lcd.y, S.lcd.z);
    const diffuser = slab(S.diffuser.x, S.diffuser.y, S.diffuser.z);
    const prism = slab(S.prism.x, S.prism.y, S.prism.z);
    const lgp = slab(S.lightGuide.x, S.lightGuide.y, S.lightGuide.z);
    const reflector = slab(S.reflector.x, S.reflector.y, S.reflector.z);
    const lgpMat = new MeshPhysicalMaterial({ name: "guia-de-luz", map: dotsTexture(), transparent: true, opacity: 0.6, roughness: 0.1, clearcoat: 1, depthWrite: false });

    const f = S.frame;
    const fz = (f.z[0] + f.z[1]) / 2, fd = f.z[1] - f.z[0];
    const ring = sweptSlab({
      width: 2 * f.x,
      depth: fd,
      cornerRadius: 1.2,
      corners: rectCorners(2 * f.x, fd, 1.2, 0, fz),
      profile: [{ inset: 0, y: f.y[0] }, { inset: 0, y: -0.15 }],
      hollow: f.wall,
    });
    const back = slab(f.x, [-0.15, 0.15], f.z);
    const frame = fuse([ring, back]);

    // Tira LED: FPC con LED laterales cada 7,5 mm que emiten hacia el canto de la guía.
    const ledFpc = slab(S.lightGuide.x, S.ledFpc.y, S.ledFpc.z);
    const leds: BufferGeometry[] = [];
    for (let x = -S.lightGuide.x + 4; x <= S.lightGuide.x - 4; x += S.led.pitch) {
      const l = new BoxGeometry(S.led.size[0], S.led.y[1] - S.led.y[0], S.led.size[1]);
      l.translate(x, (S.led.y[0] + S.led.y[1]) / 2, (S.led.z[0] + S.led.z[1]) / 2);
      leds.push(l);
    }

    // COF del driver de columnas y placa de fuente con el conector eDP.
    const cof = fuse(
      S.cof.xs.flatMap((x) => [
        at(S.cof.w, S.cof.y[1] - S.cof.y[0], 0.1, x, (S.cof.y[0] + S.cof.y[1]) / 2, S.cof.z, "#4A3D2C"),
        at(10, 0.25, 0.4, x, -0.3, S.cof.z + 0.25, "#151618"),
      ]),
    );
    const sp = S.sourcePcb;
    const sourceParts: BufferGeometry[] = [at(2 * sp.x, sp.y[1] - sp.y[0], sp.z[1] - sp.z[0], 0, (sp.y[0] + sp.y[1]) / 2, (sp.z[0] + sp.z[1]) / 2, "#26292C")];
    const r = rng(21);
    for (let i = 0; i < 26; i++) {
      const x = -sp.x + 6 + r() * (2 * sp.x - 12);
      if (Math.abs(x - S.edp.x) < 9) continue;
      sourceParts.push(at(1.0, 0.4, 0.5, x, sp.y[1] + 0.2, sp.z[0] + 1 + r() * 4, "#6E6A64"));
    }
    sourceParts.push(at(6, 0.5, 4, -60, sp.y[1] + 0.25, 22, "#151618")); // controlador de temporización
    const e = S.edp;
    sourceParts.push(at(e.w, e.y[1] - e.y[0], e.d, e.x, (e.y[0] + e.y[1]) / 2, e.z, "#B5B8BB"));
    const source = fuse(sourceParts);

    // Cámara: placa con objetivo hacia el cristal y dos micrófonos MEMS.
    const c = S.camera;
    const camZ = (c.z[0] + c.z[1]) / 2;
    const lens = new CylinderGeometry(c.lensR, c.lensR, c.y[0] + 1.83, 24);
    lens.translate(0, (-1.83 + c.y[0]) / 2, 212.25);
    const camParts = fuse([
      at(2 * c.x, c.y[1] - c.y[0], c.z[1] - c.z[0], 0, (c.y[0] + c.y[1]) / 2, camZ, "#26292C"),
      tint(lens, "#141517"),
      at(4.5, 0.25, 3.2, 0, c.y[1] + 0.12, camZ, "#151618"),
      ...[-c.micX, c.micX].map((x) => at(3.5, 0.6, 2.6, x, c.y[0] - 0.3 + 0.001, camZ, "#9EA1A4")),
    ]);
    camParts.computeBoundingBox();

    // Antenas: FPC negra con pista de cobre en meandro.
    const antennas = S.antennas.map((a) => {
      const w = a.x[1] - a.x[0], d = a.z[1] - a.z[0];
      const cx = (a.x[0] + a.x[1]) / 2, cz = (a.z[0] + a.z[1]) / 2;
      const base = at(w, 0.12, d, cx, a.y[0] + 0.06, cz, "#1D1E20");
      const trace: BufferGeometry[] = [base];
      for (let i = 0; i < 7; i++) trace.push(at(0.8, 0.05, d - 2.5, a.x[0] + 2 + i * 3.4, a.y[0] + 0.145, cz, "#B87B5A"));
      for (let i = 0; i < 6; i++) trace.push(at(3.4, 0.05, 0.8, a.x[0] + 3.7 + i * 3.4, a.y[0] + 0.145, i % 2 ? a.z[0] + 1.25 : a.z[1] - 1.25, "#B87B5A"));
      return fuse(trace);
    });
    return { lcd, diffuser, prism, lgp, lgpMat, reflector, frame, ledFpc, leds: fuse(leds), cof, source, cam: camParts, antennas: fuse(antennas) };
  }, []);

  return (
    <group name="display.stack">
      <mesh name="display.lcd" geometry={g.lcd} material={im.lcd} />
      <mesh name="display.diffuser" geometry={g.diffuser} material={im.diffuser} />
      <mesh name="display.prism" geometry={g.prism} material={im.membrane} />
      <mesh name="display.lightguide" geometry={g.lgp} material={g.lgpMat} />
      <mesh name="display.reflector" geometry={g.reflector} material={im.reflector} />
      <mesh name="display.frame" geometry={g.frame} material={im.steelSheet} castShadow />
      <group name="display.ledstrip">
        <mesh geometry={g.ledFpc} material={im.fpc} />
        <mesh geometry={g.leds} material={im.led} />
      </group>
      <mesh name="display.cof" geometry={g.cof} material={im.smd} />
      <mesh name="display.sourcepcb" geometry={g.source} material={im.smd} />
      <mesh name="display.cameramodule" geometry={g.cam} material={im.smd} />
      <mesh name="io.antennas" geometry={g.antennas} material={im.smd} />
    </group>
  );
}
