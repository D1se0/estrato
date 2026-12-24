import { useMemo } from "react";
import { BoxGeometry, type BufferGeometry, LatheGeometry, Vector2 } from "three";
import { fuse } from "../../../../engine/geometry/merge";
import { LAPTOP } from "../../dimensions";
import { laptopMaterials } from "../../materials";

const L = LAPTOP;

/** Torreta roscada: tubo con base ensanchada donde nace de la cubierta. */
function boss(y0: number, y1: number, ro: number, ri: number) {
  const pts = [new Vector2(ri, y0), new Vector2(ro, y0), new Vector2(ro, y1 - 1.2), new Vector2(ro + 0.8, y1), new Vector2(ri, y1)];
  return new LatheGeometry(pts, 24);
}

/** Nervios y torretas de la carcasa superior (cuelgan de la cubierta, Y=10). */
export function TopCaseInterior() {
  const m = laptopMaterials();
  const g = useMemo(() => {
    const parts: BufferGeometry[] = [];
    const deck = L.base.deck.bottom;
    const { outer, inner } = L.bottomCover.boss;
    for (const [x, z] of L.bottomCover.screws) {
      const b = boss(L.bottomCover.thickness + 0.1, deck, outer / 2, inner / 2);
      b.translate(x, 0, z);
      parts.push(b);
    }
    for (const [x, z] of L.board.screws) {
      const b = boss(L.board.y[1], deck, outer / 2, inner / 2);
      b.translate(x, 0, z);
      parts.push(b);
    }
    // Columnas de anclaje: ventiladores (orejeta), batería (orejetas) y altavoces (pasador con goma).
    const an = L.anchors;
    const post = (x: number, z: number, y0: number) => {
      const b = boss(y0, deck, an.post / 2, 0.6);
      b.translate(x, 0, z);
      parts.push(b);
    };
    L.fans.at.forEach(([fx, fz], i) => post(fx + (i ? 1 : -1) * an.fanEar[0], fz + an.fanEar[1], L.fans.y[1]));
    for (const [x, z] of an.battery) post(x, z, L.battery.y[1]);
    for (const [x, z] of an.speaker) post(x, z, L.speakers.y[0] + 4);

    const r = L.ribs;
    for (const s of [-1, 1]) {
      for (const z of r.alongX) {
        const b = new BoxGeometry(r.x[1] - r.x[0], r.y[1] - r.y[0], r.t);
        b.translate((s * (r.x[0] + r.x[1])) / 2, (r.y[0] + r.y[1]) / 2, z);
        parts.push(b);
      }
      for (const x of r.alongZ) {
        const b = new BoxGeometry(r.t, r.y[1] - r.y[0], r.z[1] - r.z[0]);
        b.translate(s * x, (r.y[0] + r.y[1]) / 2, (r.z[0] + r.z[1]) / 2);
        parts.push(b);
      }
    }
    return fuse(parts);
  }, []);
  return <mesh name="chassis.ribs" geometry={g} material={m.aluminium} receiveShadow />;
}
