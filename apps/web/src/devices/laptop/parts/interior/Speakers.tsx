import { useMemo } from "react";
import { BoxGeometry } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { rectCorners, sweptSlab } from "../../../../engine/geometry/sweptSlab";
import { LAPTOP } from "../../dimensions";
import { interiorMaterials } from "../../materials/interior";
import { laptopMaterials } from "../../materials";
import { cylinderY } from "../board/geometry";
import { fuse } from "../../../../engine/geometry/merge";

const S = LAPTOP.speakers;

/** Altavoz en caja cerrada: cuerpo de plástico, salida inferior con malla y junta de goma. */
export function Speakers() {
  const im = interiorMaterials();
  const lm = laptopMaterials();
  const g = useMemo(() => {
    const [w, d] = S.size;
    const [y0, y1] = S.y;
    const body = new RoundedBoxGeometry(w, y1 - y0 - 0.8, d, 3, 1.5);
    body.translate(0, (y0 + 0.8 + y1) / 2, 0);
    const gasket = sweptSlab({ width: 13.6, depth: 66, cornerRadius: 2, corners: rectCorners(13.6, 66, 2, 0, 0), profile: [{ inset: 0, y: y0 }, { inset: 0, y: y0 + 0.8 }], hollow: 0.9 });
    const mesh = new BoxGeometry(11.8, 0.1, 64.2);
    mesh.translate(0, y0 + 0.45, 0);
    const grommets = fuse([cylinderY(2.2, y0 + 1.6, y0 + 4, 20, 0, -d / 2 + 4), cylinderY(2.2, y0 + 1.6, y0 + 4, 20, 0, d / 2 - 4)]);
    return { body, rubber: fuse([gasket, grommets]), mesh };
  }, []);
  return (
    <group name="audio">
      {S.at.map(([x, z], i) => (
        <group key={i} name={`audio.speaker.${i ? "right" : "left"}`} position={[x, 0, z]}>
          <mesh geometry={g.body} material={im.plasticBlack} />
          <mesh geometry={g.rubber} material={lm.rubber} />
          <mesh geometry={g.mesh} material={im.mesh} />
        </group>
      ))}
    </group>
  );
}
