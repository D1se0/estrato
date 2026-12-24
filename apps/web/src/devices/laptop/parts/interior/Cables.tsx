import { useMemo } from "react";
import { BoxGeometry, type BufferGeometry, Vector3 } from "three";
import { fuse, tint } from "../../../../engine/geometry/merge";
import { circle, filleted, rect, sweep } from "../../../../engine/geometry/sweep";
import { type Cable, CABLES } from "../../cables";
import { LID_CABLES } from "../../display";
import { interiorMaterials } from "../../materials/interior";
import { cylinderY } from "../board/geometry";

const WIRE_COLORS = ["#1A1B1C", "#6B6E71", "#C9CBCD", "#3A3C3F"];
const AXES = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };

/** Geometría de un cable: cinta FPC, coaxial o mazo de hilos con clavija. */
export function cableGeometry(c: Cable): { body: BufferGeometry; tinted: boolean } {
  const path = filleted(c.pts.map((p) => new Vector3(...p)), c.bend ?? 1, 8, 0.8);
  if (c.kind === "fpc") {
    // Cinta con refuerzo en el extremo que entra en el conector
    return { body: sweep(path, rect(c.width, c.thickness), { widthAxis: AXES.x }), tinted: false };
  }
  if (c.kind === "coax") {
    const jacket = tint(sweep(path, circle(c.width / 2, 8), { transport: true }), "#2A2B2D");
    const [x, y, z] = c.pts[0]!;
    const head = tint(cylinderY(1.05, y - 0.6, y + 0.45, 16, x, z), "#B5B8BB");
    return { body: fuse([jacket, head]), tinted: true };
  }
  const n = Math.max(2, Math.round(c.width / c.thickness));
  const r = c.thickness / 2;
  const wires: BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * c.thickness;
    const section = circle(r * 0.96, 6).map(([a, b]) => [a + off, b] as [number, number]);
    wires.push(tint(sweep(path, section, { widthAxis: AXES[c.spread ?? "x"] }), WIRE_COLORS[i % WIRE_COLORS.length]!));
  }
  if (c.plug) {
    const [x, y, z] = c.plug.at;
    const [w, h, d] = c.plug.size;
    const p = new BoxGeometry(w, h, d);
    p.translate(x, y, z);
    wires.push(tint(p, "#C4C5C3"));
  }
  return { body: fuse(wires), tinted: true };
}

export function Cables({ frame }: { frame: "base" | "tapa" }) {
  const im = interiorMaterials();
  const list = useMemo(() => [...CABLES, ...LID_CABLES].filter((c) => c.frame === frame).map((c) => ({ c, ...cableGeometry(c) })), [frame]);
  return (
    <group name={`cables.${frame}`}>
      {list.map(({ c, body, tinted }) => (
        <mesh key={c.id} name={c.id} geometry={body} material={tinted ? im.smd : im.fpc} />
      ))}
    </group>
  );
}
