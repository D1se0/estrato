import { useLayoutEffect, useMemo, useRef } from "react";
import { CircleGeometry, ExtrudeGeometry, InstancedMesh, Object3D, Path, Shape } from "three";
import { circlePathXZ, horizontalPlate, pathFromXZ, shapeFromXZ } from "../../../engine/geometry/plates";
import { profileArc, rectCorners, roundedOutline, sweptSlab } from "../../../engine/geometry/sweptSlab";
import { mm } from "../../../engine/units";
import { LAPTOP } from "../dimensions";
import { laptopMaterials } from "../materials";
import { baseInsets } from "../profiles";

/** Ranuras de admisión dentro de un círculo: columnas alternas, solo las que caben enteras. */
function intakeSlots(cx: number, cz: number) {
  const { radius, slot } = LAPTOP.bottomCover.intake;
  const out: [number, number][][] = [];
  const cols = Math.floor((radius * 2) / slot.pitchX);
  for (let i = 0; i <= cols; i++) {
    const x = cx - radius + i * slot.pitchX + (radius * 2 - cols * slot.pitchX) / 2;
    const offset = i % 2 ? slot.pitchZ / 2 : 0;
    for (let z = cz - radius + offset; z <= cz + radius; z += slot.pitchZ) {
      const z0 = z, z1 = z + slot.l;
      const fits = [z0, z1].every((zz) => Math.hypot(x - cx, zz - cz) <= radius - slot.w);
      if (fits) out.push(roundedOutline(rectCorners(mm(slot.w), mm(slot.l), mm(slot.w / 2 - 0.02), mm(x), mm((z0 + z1) / 2)), 0, 3));
    }
  }
  return out;
}

/** Cabeza de tornillo Torx: disco con canto redondeado y huella de seis lóbulos real. */
function torxHead() {
  const { diameter, height } = LAPTOP.bottomCover.screwHead;
  const r = mm(diameter / 2);
  const s = new Shape();
  s.absarc(0, 0, r, 0, Math.PI * 2, false);
  const star = new Path();
  const lobes = 6, ro = mm(0.95), ri = mm(0.62), steps = 48;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rr = ri + (ro - ri) * (0.5 + 0.5 * Math.cos(a * lobes));
    const x = Math.cos(-a) * rr, y = Math.sin(-a) * rr;
    if (i === 0) star.moveTo(x, y);
    else star.lineTo(x, y);
  }
  s.holes.push(star);
  const b = mm(0.18);
  const g = new ExtrudeGeometry(s, { depth: mm(height) - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 16 });
  // Cara con la huella hacia −Y (se ve desde abajo).
  g.rotateX(Math.PI / 2);
  g.translate(0, -b, 0);
  return g;
}

function Instances({ geometry, material, positions, y, name }: { geometry: import("three").BufferGeometry; material: import("three").Material; positions: [number, number][]; y: number; name: string }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    positions.forEach(([x, z], i) => {
      o.position.set(mm(x), y, mm(z));
      o.rotation.y = (i * 0.83) % (Math.PI / 3); // cada tornillo apretado en un ángulo distinto
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [positions, y]);
  return <instancedMesh ref={ref} name={name} args={[geometry, material, positions.length]} castShadow />;
}

/** Tapa inferior: placa con rejillas perforadas, tornillos Torx y patas de goma. */
export function BottomCover() {
  const m = laptopMaterials();
  const bc = LAPTOP.bottomCover;
  const { plate, head, recess, feet, seal } = useMemo(() => {
    const { base } = LAPTOP;
    const ins = baseInsets();
    const outline = roundedOutline(rectCorners(mm(base.width), mm(base.depth), mm(base.cornerRadius)), mm(ins.bottomInner + bc.gap), 14);
    const shape = shapeFromXZ(outline);
    for (const [cx, cz] of bc.intake.centers) for (const s of intakeSlots(cx, cz)) shape.holes.push(pathFromXZ(s));
    const sg = bc.speakerGrille;
    for (const [cx, cz] of sg.centers) {
      const nx = Math.floor(sg.size[0] / sg.pitch);
      const nz = Math.floor(sg.size[1] / sg.pitch);
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          const x = cx - ((nx - 1) * sg.pitch) / 2 + i * sg.pitch + (j % 2 ? sg.pitch / 4 : -sg.pitch / 4);
          const z = cz - ((nz - 1) * sg.pitch) / 2 + j * sg.pitch;
          shape.holes.push(circlePathXZ(mm(x), mm(z), mm(sg.hole / 2), 8));
        }
    }
    const plate = horizontalPlate(shape, 0, mm(bc.thickness), mm(bc.edgeRadius), 2, 6);

    const head = torxHead();
    // Fondo de la huella: disco oscuro dentro de la cabeza.
    const recess = new CircleGeometry(mm(1.0), 16);
    recess.rotateX(Math.PI / 2);
    recess.translate(0, -mm(0.2), 0);

    const feet = bc.feet.map((f) => {
      const r = mm(f.height * 0.7);
      const g = sweptSlab({
        width: mm(f.length),
        depth: mm(f.width),
        cornerRadius: mm(f.width / 2 - 0.05),
        profile: [...profileArc(r, -mm(f.height) + r, r, -90, 0, 6), { inset: 0, y: mm(0.1) }],
      });
      g.translate(mm(f.x), 0, mm(f.z));
      return g;
    });
    // Junta de espuma pegada al perímetro de la tapa. Se mete en la rendija entre tapa y pared
    // (a 0,3 mm de profundidad), así que por la junta exterior se ve oscura, como en un equipo real.
    const seal = sweptSlab({
      width: mm(base.width),
      depth: mm(base.depth),
      cornerRadius: mm(base.cornerRadius),
      hollow: mm(2.2),
      profile: [
        { inset: mm(ins.bottomInner - 0.3), y: mm(0.3) },
        { inset: mm(ins.bottomInner - 0.3), y: mm(bc.thickness + 0.6) },
      ],
    });
    return { plate, head, recess, feet, seal };
  }, [bc]);

  // Los tornillos son hermanos de la tapa, no hijos: el taller los saca uno a uno a la bandeja
  // mientras la tapa sigue en su sitio, y luego aparta la tapa sin llevárselos.
  return (
    <>
      <group name="chassis.bottomcover">
        <mesh name="chassis.bottomcover.plate" geometry={plate} material={m.aluminium} castShadow receiveShadow />
        <mesh name="chassis.bottomcover.seal" geometry={seal} material={m.darkPlastic} />
        {feet.map((g, i) => (
          <mesh key={i} name={`chassis.foot.${i}`} geometry={g} material={m.rubber} castShadow />
        ))}
      </group>
      <group name="chassis.screws">
        <Instances geometry={head} material={m.screwSteel} positions={bc.screws} y={0} name="chassis.screws.heads" />
        <Instances geometry={recess} material={m.darkPlastic} positions={bc.screws} y={0} name="chassis.screws.recess" />
      </group>
    </>
  );
}
