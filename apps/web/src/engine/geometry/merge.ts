import { BufferAttribute, type BufferGeometry, Color } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Pinta una geometría con un color por vértice (para fusionar piezas bicolor en una sola malla). */
export function tint(g: BufferGeometry, color: string | Color): BufferGeometry {
  const c = new Color(color);
  const n = g.getAttribute("position").count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new BufferAttribute(arr, 3));
  return g;
}

/** Fusiona geometrías heterogéneas (indexadas o no) conservando posición, normal, uv y color si todas lo tienen. */
export function fuse(geos: BufferGeometry[]): BufferGeometry {
  const keep = ["position", "normal", "uv", "color"].filter((k) => geos.every((g) => g.getAttribute(k)));
  const prepared = geos.map((g) => {
    const x = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(x.attributes)) if (!keep.includes(k)) x.deleteAttribute(k);
    return x;
  });
  const m = mergeGeometries(prepared, false);
  if (!m) throw new Error("fuse: atributos incompatibles");
  m.computeBoundingBox();
  m.computeBoundingSphere();
  return m;
}
