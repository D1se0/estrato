import { useMemo } from "react";
import { profileArc, sweptSlab } from "../../../engine/geometry/sweptSlab";
import { mm } from "../../../engine/units";
import { LAPTOP } from "../dimensions";
import { laptopMaterials } from "../materials";

/** Carcasa exterior: base con chaflán inferior y tapa cerrada (fase 1: volumen y material). */
export function Shell() {
  const m = laptopMaterials();
  const { base, lid, closedGap } = LAPTOP;

  const baseGeo = useMemo(() => {
    const u = base.underCut;
    const r = base.topEdgeRadius;
    return sweptSlab({
      width: mm(base.width),
      depth: mm(base.depth),
      cornerRadius: mm(base.cornerRadius),
      profile: [
        { inset: mm(u.inset + 0.6), y: 0 },
        ...profileArc(mm(u.inset + 0.6), mm(0.6), mm(0.6), -90, -60, 3),
        // Chaflán inferior: sube y sale hasta la pared vertical, rematado con radio.
        ...profileArc(mm(2.2), mm(u.height), mm(2.2), -60, 0, 8).map((p) => ({ inset: p.inset, y: p.y })),
        { inset: 0, y: mm(base.height - r) },
        ...profileArc(mm(r), mm(base.height - r), mm(r), 0, 90, 6),
      ],
    });
  }, [base]);

  const lidGeo = useMemo(() => {
    const ro = lid.outerEdgeRadius;
    const ri = lid.innerEdgeRadius;
    return sweptSlab({
      width: mm(lid.width),
      depth: mm(lid.depth),
      cornerRadius: mm(lid.cornerRadius),
      profile: [
        ...profileArc(mm(ri), mm(ri), mm(ri), -90, 0, 5),
        { inset: 0, y: mm(lid.thickness - ro) },
        ...profileArc(mm(ro), mm(lid.thickness - ro), mm(ro), 0, 90, 10),
      ],
    });
  }, [lid]);

  return (
    <group name="laptop.shell">
      <mesh name="chassis.base" geometry={baseGeo} material={m.aluminium} castShadow receiveShadow />
      <mesh
        name="display.lid"
        geometry={lidGeo}
        material={m.aluminium}
        position={[0, mm(base.height + closedGap), 0]}
        castShadow
        receiveShadow
      />
    </group>
  );
}
