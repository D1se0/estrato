import { useMemo } from "react";
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Path, Shape, type BufferGeometry, type Material } from "three";
import { merge } from "../../../engine/geometry/plates";
import { mm } from "../../../engine/units";
import { LAPTOP, type PortKind } from "../dimensions";
import { laptopMaterials } from "../materials";
import { portOutline } from "../profiles";

/** Tubo con la sección del contorno: carcasa metálica del conector, abierta hacia fuera. */
function shell(kind: PortKind, depth: number, wall = 0.3): ExtrudeGeometry {
  const outer = portOutline(kind, 0);
  const inner = portOutline(kind, -wall);
  const s = new Shape();
  outer.forEach(([u, v], i) => (i === 0 ? s.moveTo(mm(u), mm(v)) : s.lineTo(mm(u), mm(v))));
  s.closePath();
  const h = new Path();
  inner.forEach(([u, v], i) => (i === 0 ? h.moveTo(mm(u), mm(v)) : h.lineTo(mm(u), mm(v))));
  h.closePath();
  s.holes.push(h);
  const g = new ExtrudeGeometry(s, { depth: mm(depth), bevelEnabled: false, curveSegments: 6 });
  g.rotateY(Math.PI / 2); // a lo largo de +X
  return g;
}

/** Fondo ciego del conector. */
function backPlate(kind: PortKind): ExtrudeGeometry {
  const s = new Shape();
  portOutline(kind, 0).forEach(([u, v], i) => (i === 0 ? s.moveTo(mm(u), mm(v)) : s.lineTo(mm(u), mm(v))));
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: mm(0.4), bevelEnabled: false });
  g.rotateY(Math.PI / 2);
  return g;
}

type Piece = { geometry: BufferGeometry; material: Material; x: number; y: number; z: number };

/**
 * Conectores tras sus aberturas: carcasa de acero, lengüeta de plástico y contactos dorados.
 * Se construyen en el lado +X y se reflejan para el lado izquierdo.
 */
function portPieces(kind: PortKind): Piece[] {
  const m = laptopMaterials();
  const depth = LAPTOP.ports.depth;
  const out: Piece[] = [];
  // El conector empieza 0,5 mm por dentro de la cara exterior para que el canto de la pared se lea.
  const start = -depth;
  const sh = kind === "audio" ? null : shell(kind, depth - 0.5);
  if (sh) out.push({ geometry: sh, material: m.steel, x: start, y: 0, z: 0 });
  out.push({ geometry: backPlate(kind), material: m.darkPlastic, x: start - 0.4, y: 0, z: 0 });

  if (kind === "usbc") {
    out.push({ geometry: new BoxGeometry(mm(7), mm(0.7), mm(6.6)), material: m.darkPlastic, x: start + 3.5, y: 0, z: 0 });
    // Contactos: 12 pistas por cara.
    for (let i = 0; i < 12; i++)
      for (const side of [1, -1])
        out.push({ geometry: new BoxGeometry(mm(3.2), mm(0.04), mm(0.28)), material: m.gold, x: start + 5.1, y: side * 0.37, z: -2.75 + i * 0.5 });
  }
  if (kind === "usba") {
    // Lengüeta en la mitad superior, contactos hacia abajo.
    out.push({ geometry: new BoxGeometry(mm(8.5), mm(1.9), mm(11.2)), material: m.darkPlastic, x: start + 4.25, y: 0.95, z: 0 });
    for (let i = 0; i < 4; i++) out.push({ geometry: new BoxGeometry(mm(4), mm(0.06), mm(1.1)), material: m.gold, x: start + 6.2, y: -0.03, z: -3.5 + i * 2.33 });
  }
  if (kind === "hdmi") {
    out.push({ geometry: new BoxGeometry(mm(7.5), mm(1.5), mm(10.6)), material: m.darkPlastic, x: start + 3.75, y: 0.2, z: 0 });
    for (let i = 0; i < 10; i++)
      for (const side of [1, -1])
        out.push({ geometry: new BoxGeometry(mm(2.6), mm(0.04), mm(0.3)), material: m.gold, x: start + 5.9, y: 0.2 + side * 0.77, z: -4.5 + i * 1 + (side > 0 ? 0 : 0.5) });
  }
  if (kind === "audio") {
    // Casquillo de plástico negro con boca metálica.
    const r = LAPTOP.ports.openings.audio.r;
    const bore = new CylinderGeometry(mm(r), mm(r), mm(depth - 0.5), 28, 1, true);
    bore.rotateZ(Math.PI / 2);
    out.push({ geometry: bore, material: m.darkPlastic, x: start + (depth - 0.5) / 2, y: 0, z: 0 });
    const ring = new CylinderGeometry(mm(r + 0.05), mm(r + 0.05), mm(1.2), 28, 1, true);
    ring.rotateZ(Math.PI / 2);
    out.push({ geometry: ring, material: m.steel, x: -1.1, y: 0, z: 0 });
  }
  return out;
}

/** Une las piezas de un conector por material: una malla por material y conector. */
function mergeByMaterial(pieces: Piece[]): Piece[] {
  const groups = new Map<Material, BufferGeometry[]>();
  for (const p of pieces) {
    const g = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone();
    g.translate(mm(p.x), mm(p.y), mm(p.z));
    const list = groups.get(p.material) ?? [];
    list.push(g);
    groups.set(p.material, list);
  }
  return [...groups].map(([material, geos]) => ({ geometry: merge(geos), material, x: 0, y: 0, z: 0 }));
}

export function Ports() {
  const { ports, base } = LAPTOP;
  const byKind = useMemo(() => {
    const map = new Map<PortKind, Piece[]>();
    for (const p of ports.items) if (!map.has(p.kind)) map.set(p.kind, mergeByMaterial(portPieces(p.kind)));
    return map;
  }, [ports]);
  return (
    <group name="io.ports">
      {ports.items.map((p) => (
        <group
          key={p.id}
          name={p.id}
          position={[mm(p.side * base.width / 2), mm(ports.centerY), mm(p.z)]}
          scale={[p.side, 1, 1]}
        >
          {byKind.get(p.kind)!.map((piece, i) => (
            <mesh key={i} geometry={piece.geometry} material={piece.material} position={[mm(piece.x), mm(piece.y), mm(piece.z)]} />
          ))}
        </group>
      ))}
    </group>
  );
}
