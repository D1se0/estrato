import { profileArc, type ProfilePoint } from "../../engine/geometry/sweptSlab";
import { mm } from "../../engine/units";
import { LAPTOP, type PortKind } from "./dimensions";

/** Perfil exterior de la base (de abajo arriba): chaflán inferior, pared recta y radio superior. */
export function baseProfile(): ProfilePoint[] {
  const { base } = LAPTOP;
  const u = base.underCut;
  const r = base.topEdgeRadius;
  return [
    { inset: mm(u.inset + 0.6), y: 0 },
    ...profileArc(mm(u.inset + 0.6), mm(0.6), mm(0.6), -90, -60, 3),
    ...profileArc(mm(2.2), mm(u.height), mm(2.2), -60, 0, 8),
    { inset: 0, y: mm(base.height - r) },
    ...profileArc(mm(r), mm(base.height - r), mm(r), 0, 90, 6),
  ];
}

/** Retranqueo del contorno interior de la pared en la base (Y=0) y en la cubierta. */
export function baseInsets() {
  const { base } = LAPTOP;
  return {
    bottomOuter: base.underCut.inset + 0.6,
    bottomInner: base.underCut.inset + 0.6 + base.wall,
    topInner: base.topEdgeRadius + base.wall,
  };
}

/**
 * Contorno de la abertura de un puerto en el plano de la pared (u horizontal, v vertical), mm,
 * centrado en (0, 0). Lista de puntos en sentido antihorario.
 */
export function portOutline(kind: PortKind, grow = 0): [number, number][] {
  const o = LAPTOP.ports.openings[kind];
  const w = o.w / 2 + grow;
  const h = o.h / 2 + grow;
  const pts: [number, number][] = [];
  if (kind === "hdmi") {
    // Trapecio con las esquinas inferiores achaflanadas (tipo A).
    const ch = 1.3;
    pts.push([-w, h], [-w, -h + ch], [-w + ch, -h], [w - ch, -h], [w, -h + ch], [w, h]);
    return pts.reverse();
  }
  const r = Math.min(o.r + grow, w, h);
  const seg = kind === "audio" ? 28 : 8;
  const corners: [number, number, number][] = [
    [w - r, h - r, 0],
    [-w + r, h - r, Math.PI / 2],
    [-w + r, -h + r, Math.PI],
    [w - r, -h + r, Math.PI * 1.5],
  ];
  for (const [cx, cy, a0] of corners)
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (i / seg) * (Math.PI / 2);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  return pts;
}
