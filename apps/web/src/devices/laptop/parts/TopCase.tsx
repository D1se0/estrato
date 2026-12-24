import { useMemo } from "react";
import { ExtrudeGeometry, Shape, type BufferGeometry } from "three";
import { horizontalPlate, pathFromXZ, shapeFromXZ, subtract } from "../../../engine/geometry/plates";
import { rectCorners, roundedOutline, sweptSlab } from "../../../engine/geometry/sweptSlab";
import { mm } from "../../../engine/units";
import { LAPTOP } from "../dimensions";
import { laptopMaterials } from "../materials";
import { baseInsets, baseProfile, portOutline } from "../profiles";

/** Herramienta de corte: prisma con la sección del contorno, extruido a lo largo de `axis`. */
function prism(outline: [number, number][], length: number, opts: { chamfer?: number } = {}): ExtrudeGeometry {
  const s = new Shape();
  outline.forEach(([u, v], i) => (i === 0 ? s.moveTo(mm(u), mm(v)) : s.lineTo(mm(u), mm(v))));
  s.closePath();
  if (opts.chamfer) {
    // Doble tronco: sección +chaflán en el plano medio, sección exacta a ±chaflán.
    const c = mm(opts.chamfer);
    return new ExtrudeGeometry(s, { depth: mm(0.01), bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelSegments: 1, curveSegments: 6 });
  }
  return new ExtrudeGeometry(s, { depth: mm(length), bevelEnabled: false, curveSegments: 6 });
}

/**
 * Herramientas de corte de las paredes, en dos tandas que no se solapan entre sí: el CSG clasifica
 * por paridad de cruces, así que dos volúmenes superpuestos en un mismo pincel se anulan.
 */
function wallCutters(): { through: BufferGeometry[]; chamfers: BufferGeometry[] } {
  const { base, ports, exhaust } = LAPTOP;
  const out: BufferGeometry[] = [];
  const chamfers: BufferGeometry[] = [];
  const half = base.width / 2;
  for (const p of ports.items) {
    // Plano (u, v) de la pared lateral: u = −z (tras girar 90° en Y, u pasa a −z), v = y.
    const outline = portOutline(p.kind).map(([u, v]) => [u, v] as [number, number]);
    const through = prism(outline, 6);
    through.rotateY(Math.PI / 2); // extrusión +Z → +X; (u, v) → (−z, y)
    through.translate(mm(p.side * half - 3), mm(ports.centerY), mm(p.z));
    out.push(through);
    const ch = prism(outline, 0, { chamfer: ports.chamfer });
    ch.rotateY(Math.PI / 2);
    ch.translate(mm(p.side * half), mm(ports.centerY), mm(p.z));
    chamfers.push(ch);
  }
  // Ranuras de salida de aire en la pared trasera.
  const back = -base.depth / 2;
  for (const [x0, x1] of exhaust.xRanges) {
    const { w, h, pitch } = exhaust.slot;
    for (let x = x0 + w; x <= x1 - w; x += pitch) {
      const r = w / 2 - 0.05;
      const slot = roundedOutline(rectCorners(w, h, r, 0, 0), 0, 4);
      const g = prism(slot, 6);
      g.translate(mm(x), mm(exhaust.centerY), mm(back - 3));
      out.push(g);
    }
  }
  return { through: out, chamfers };
}

/** Carcasa superior: paredes con chaflán inferior, puertos y rejilla trasera, y la cubierta. */
export function TopCase() {
  const m = laptopMaterials();
  const { walls, deck } = useMemo(() => {
    const { base, keyboard: kb, trackpad: tp } = LAPTOP;
    const wallsRaw = sweptSlab({
      width: mm(base.width),
      depth: mm(base.depth),
      cornerRadius: mm(base.cornerRadius),
      profile: baseProfile(),
      hollow: mm(base.wall),
    });
    const cut = wallCutters();
    const walls = subtract(subtract(wallsRaw, cut.through), cut.chamfers);

    // Cubierta: con el pozo del teclado y el hueco del panel táctil. Su contorno exterior se mete
    // 0,3 mm en la pared para que el bisel quede oculto y la cara superior empiece justo donde
    // acaba la corona de la pared (sin solaparse: nada de z-fighting).
    const ins = baseInsets();
    const deckBevel = 0.3;
    const outline = roundedOutline(rectCorners(mm(base.width), mm(base.depth), mm(base.cornerRadius)), mm(ins.topInner - deckBevel), 14);
    const shape = shapeFromXZ(outline);
    const well = roundedOutline(
      rectCorners(mm(kb.size[0] + kb.wellMargin * 2), mm(kb.size[1] + kb.wellMargin * 2), mm(kb.wellRadius), mm(kb.center[0]), mm(kb.center[1])),
      0,
      8,
    );
    const pad = roundedOutline(
      rectCorners(mm(tp.size[0] + tp.clearance * 2), mm(tp.size[1] + tp.clearance * 2), mm(tp.radius + tp.clearance), mm(tp.center[0]), mm(tp.center[1])),
      0,
      8,
    );
    // Ranuras traseras por las que el brazo de cada bisagra sube hasta el eje (quedan bajo el canto de la tapa).
    const slots = LAPTOP.hinges.at.map(([x]) =>
      pathFromXZ(roundedOutline(rectCorners(mm(6.6), mm(1.8), mm(0.5), mm(x), mm(LAPTOP.hinge.z)), 0, 3)),
    );
    shape.holes.push(pathFromXZ(well), pathFromXZ(pad), ...slots);
    const deck = horizontalPlate(shape, mm(base.deck.bottom), mm(base.deck.thickness), mm(deckBevel), 3);
    return { walls, deck };
  }, []);

  return (
    <group name="chassis.topcase">
      <mesh name="chassis.topcase.walls" geometry={walls} material={m.aluminium} castShadow receiveShadow />
      <mesh name="chassis.topcase.deck" geometry={deck} material={m.aluminium} castShadow receiveShadow />
    </group>
  );
}
