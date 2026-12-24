import { useMemo } from "react";
import { BoxGeometry, CylinderGeometry, type BufferGeometry } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { fuse } from "../../../../engine/geometry/merge";
import { LAPTOP } from "../../dimensions";
import { interiorMaterials } from "../../materials/interior";
import { cylinderY } from "../board/geometry";

const H = LAPTOP.hinge;
const HG = LAPTOP.hinges;

/** Barril de fricción a lo largo de X centrado en el eje (no cambia al girar la tapa). */
function barrel(len: number) {
  const parts: BufferGeometry[] = [];
  const core = new CylinderGeometry(1.6, 1.6, len, 24);
  core.rotateZ(Math.PI / 2);
  parts.push(core);
  for (let i = 0; i < 5; i++) {
    const w = new CylinderGeometry(2.1, 2.1, 0.5, 28);
    w.rotateZ(Math.PI / 2);
    w.translate(-len / 2 + 2 + i * ((len - 4) / 4), 0, 0);
    parts.push(w);
  }
  return fuse(parts);
}

/** Bisagras: hoja de la base atornillada bajo la cubierta, brazo hasta el eje y barril de fricción. */
export function BaseHinges() {
  const im = interiorMaterials();
  const g = useMemo(() => {
    const [lw, ld] = HG.leaf;
    const leaf = new RoundedBoxGeometry(lw, 0.6, ld, 2, 0.25);
    leaf.translate(0, HG.y[1] - 0.3, 0);
    const armH = H.y - (HG.y[1] - 0.6);
    const arm = new BoxGeometry(6, armH, 1.2);
    arm.translate(0, HG.y[1] - 0.6 + armH / 2, H.z - HG.at[0]![1]);
    const screws = fuse([-9, 9].map((x) => cylinderY(1.6, HG.y[1] - 1.1, HG.y[1] - 0.6, 20, x, 1)));
    const b = barrel(16);
    b.translate(0, H.y, H.z - HG.at[0]![1]);
    return { steel: fuse([leaf, arm, screws, b]) };
  }, []);
  return (
    <group name="chassis.hinges">
      {HG.at.map(([x, z], i) => (
        <group key={i} name={`chassis.hinge.${i ? "right" : "left"}`} position={[x, 0, z]}>
          <mesh geometry={g.steel} material={im.steelSheet} />
        </group>
      ))}
    </group>
  );
}

/** Hoja de la tapa (sistema local de la tapa): placa en la barbilla y brazo hasta el barril. */
export function LidHinges() {
  const im = interiorMaterials();
  const g = useMemo(() => {
    const leaf = new RoundedBoxGeometry(26, 0.5, 13, 2, 0.2);
    leaf.translate(0, 0.95, 9.5);
    const arm = new BoxGeometry(6, 1.0, 4.4);
    arm.translate(0, 0.7, 1.4);
    const screws = fuse([-8, 8].map((x) => cylinderY(1.4, 1.2, 1.6, 18, x, 10)));
    return { steel: fuse([leaf, arm, screws]) };
  }, []);
  return (
    <group name="display.hinges">
      {HG.at.map(([x], i) => (
        <group key={i} name={`display.hinge.${i ? "right" : "left"}`} position={[x, 0, 0]}>
          <mesh geometry={g.steel} material={im.steelSheet} />
        </group>
      ))}
    </group>
  );
}
