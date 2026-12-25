import { useFrame } from "@react-three/fiber";
import { forwardRef, useMemo } from "react";
import { CircleGeometry, RingGeometry, type Group } from "three";
import { profileArc, rectCorners, sweptSlab } from "../../../engine/geometry/sweptSlab";
import { mm } from "../../../engine/units";
import { LAPTOP } from "../dimensions";
import { displayGlassMaterial, laptopMaterials } from "../materials";
import { screenTexture } from "../materials/screen";
import { STACK } from "../display";
import { useStudio } from "../../../store/studio";
import { MM } from "../../../engine/units";
import { screenGlow } from "../../../engine/runtime";
import { Cables } from "./interior/Cables";
import { DisplayStack } from "./interior/DisplayStack";
import { LidHinges } from "./interior/Hinges";

/**
 * Tapa de la pantalla. Sistema local: origen en el eje de la bisagra; cerrada, la tapa se extiende
 * hacia +Z y su cara de pantalla mira hacia −Y. Abrir = girar en X hacia valores negativos.
 */
export const Lid = forwardRef<Group>(function Lid(_, ref) {
  const m = laptopMaterials();
  const interior = useStudio((s) => s.interior);
  const { lid } = LAPTOP;
  const parts = useMemo(() => {
    const e = lid.edgeRadius;
    const gl = lid.glass;
    const recessFloor = -lid.thickness / 2 + gl.recess + gl.thickness;
    const recessWall = gl.inset - 0.15;
    const back = -e; // el canto trasero queda centrado en el eje
    const centerZ = back + lid.depth / 2;

    // Carcasa A: canto en semicírculo, cara de pantalla con un rebaje donde se asienta el cristal.
    const cover = sweptSlab({
      width: mm(lid.width),
      depth: mm(lid.depth),
      cornerRadius: mm(lid.cornerRadius),
      corners: rectCorners(mm(lid.width), mm(lid.depth), mm(lid.cornerRadius), 0, mm(centerZ)),
      // Carcasa hueca: el perfil empieza en la cara interior del fondo (Y=1,7), baja por la pared
      // interior de la cavidad hasta la repisa donde apoya el cristal y sigue por el canto exterior.
      profile: [
        { inset: mm(STACK.cavity.inset), y: mm(STACK.cavity.y[1]) },
        { inset: mm(STACK.cavity.inset), y: mm(recessFloor) },
        { inset: mm(recessWall), y: mm(recessFloor) },
        { inset: mm(recessWall), y: mm(-lid.thickness / 2 + 0.15) },
        ...profileArc(mm(recessWall - 0.15), mm(-lid.thickness / 2 + 0.15), mm(0.15), 180, 270, 3),
        ...profileArc(mm(e), 0, mm(e), -90, 90, 18),
      ],
    });

    // Cristal frontal: negro brillante; su cara inferior lleva la imagen del panel.
    const glassW = lid.width - gl.inset * 2;
    const glassD = lid.depth - gl.inset * 2;
    const glass = sweptSlab({
      width: mm(glassW),
      depth: mm(glassD),
      cornerRadius: mm(lid.cornerRadius - gl.inset),
      corners: rectCorners(mm(glassW), mm(glassD), mm(lid.cornerRadius - gl.inset), 0, mm(centerZ)),
      profile: [
        ...profileArc(mm(0.25), mm(0.25), mm(0.25), -90, 0, 3),
        { inset: 0, y: mm(gl.thickness) },
      ],
      uvNormalized: true,
    });
    glass.translate(0, mm(-lid.thickness / 2 + gl.recess), 0);
    // UV normalizadas: v=0 en la bisagra. Con flipY (por defecto) la parte alta del lienzo queda lejos de ella.
    const screen = screenTexture();
    const glassMat = displayGlassMaterial(screen);

    // Módulo de cámara en el marco superior.
    const camZ = back + lid.depth - gl.inset - lid.active.topBezel / 2;
    const camY = -lid.thickness / 2 + gl.recess - 0.001;
    const lens = new CircleGeometry(mm(lid.camera.lens / 2), 32);
    const ring = new RingGeometry(mm(lid.camera.lens / 2), mm(lid.camera.ring / 2), 40);
    const led = new CircleGeometry(mm(0.45), 16);
    const mic = new CircleGeometry(mm(0.35), 12);
    for (const g of [lens, ring, led, mic]) g.rotateX(Math.PI / 2); // normal hacia −Y
    return { cover, glass, glassMat, lens, ring, led, mic, camZ, camY };
  }, [lid]);

  // La entrada enciende la pantalla al abrir la tapa.
  useFrame(() => {
    parts.glassMat.emissiveIntensity = 1.05 * screenGlow.value;
  });

  return (
    <group ref={ref} name="display.lid" position={[0, mm(LAPTOP.hinge.y), mm(LAPTOP.hinge.z)]} userData={{ dynamic: true }}>
      <mesh name="display.cover" geometry={parts.cover} material={m.aluminium} castShadow receiveShadow />
      <mesh name="display.glass" geometry={parts.glass} material={parts.glassMat} receiveShadow />
      <group name="display.camera" position={[0, mm(parts.camY), mm(parts.camZ)]}>
        <mesh geometry={parts.ring} material={m.lensRing} />
        <mesh geometry={parts.lens} material={m.lens} />
        <mesh geometry={parts.led} material={m.lens} position-x={mm(lid.camera.ledOffset)} />
        {[-STACK.camera.micX, STACK.camera.micX].map((x) => (
          <mesh key={x} geometry={parts.mic} material={m.lens} position-x={mm(x)} />
        ))}
      </group>
      <group name="display.interior" scale={MM} visible={interior}>
        <DisplayStack />
        <LidHinges />
        <Cables frame="tapa" />
      </group>
    </group>
  );
});
