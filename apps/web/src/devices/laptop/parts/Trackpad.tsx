import { useMemo } from "react";
import { profileArc, sweptSlab } from "../../../engine/geometry/sweptSlab";
import { mm } from "../../../engine/units";
import { LAPTOP } from "../dimensions";
import { laptopMaterials } from "../materials";

/** Panel táctil: cristal con canto pulido sobre un cuerpo oscuro con la electrónica. */
export function Trackpad() {
  const m = laptopMaterials();
  const tp = LAPTOP.trackpad;
  const { glass, body } = useMemo(() => {
    const t = mm(tp.glassThickness);
    const r = mm(0.3);
    const glass = sweptSlab({
      width: mm(tp.size[0]),
      depth: mm(tp.size[1]),
      cornerRadius: mm(tp.radius),
      profile: [{ inset: mm(0.1), y: 0 }, { inset: 0, y: mm(0.15) }, { inset: 0, y: t - r }, ...profileArc(r, t - r, r, 0, 90, 4)],
    });
    const body = sweptSlab({
      width: mm(tp.size[0] - 2),
      depth: mm(tp.size[1] - 2),
      cornerRadius: mm(tp.radius - 1),
      profile: [{ inset: 0, y: 0 }, { inset: 0, y: mm(tp.top - tp.glassThickness - tp.bottom) }],
    });
    return { glass, body };
  }, [tp]);
  return (
    <group name="input.trackpad" position={[mm(tp.center[0]), 0, mm(tp.center[1])]}>
      <mesh name="input.trackpad.glass" geometry={glass} material={m.trackpadGlass} position-y={mm(tp.top - tp.glassThickness)} castShadow receiveShadow />
      <mesh name="input.trackpad.body" geometry={body} material={m.graphite} position-y={mm(tp.bottom)} />
    </group>
  );
}
