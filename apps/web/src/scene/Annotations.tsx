import { Html } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Box3, BufferGeometry, Float32BufferAttribute, type Group, type LineSegments, type Object3D, Vector3 } from "three";
import { PART_BY_ID } from "../devices/laptop/catalog";
import { MM } from "../engine/units";
import { useContent, useLocale } from "../i18n/locale";
import { numberLocale } from "../i18n/ui";
import { useExplore } from "../store/explore";
import { useStudio } from "../store/studio";
import { boxOf, objectsOf } from "./parts";

const fmt = (units: number) =>
  `${(units / MM).toLocaleString(numberLocale(useLocale.getState().locale), { maximumFractionDigits: 1, minimumFractionDigits: 1 })} mm`;

/** Nombre de la pieza bajo el puntero, junto a ella. Sin cristal: el límite de superficies con desenfoque es 3. */
function HoverLabel({ root }: { root: React.RefObject<Object3D | null> }) {
  const hovered = useExplore((s) => s.hovered);
  const selected = useExplore((s) => s.selected);
  const anchor = useRef<Group>(null);
  const box = useMemo(() => new Box3(), []);
  const content = useContent();
  const part = hovered && hovered !== selected ? PART_BY_ID.get(hovered) : undefined;
  useFrame(() => {
    const r = root.current;
    const g = anchor.current;
    if (!r || !g || !part) return;
    boxOf(objectsOf(r, part.id), box);
    if (box.isEmpty()) return;
    g.position.set((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
  });
  if (!part) return null;
  return (
    <group ref={anchor}>
      <Html center zIndexRange={[20, 10]} style={{ pointerEvents: "none", transform: "translateY(-22px)" }}>
        <div className="label-tag" role="presentation">
          <span className="mono label-tag__no">{part.partNo}</span>
          <span>{content?.parts[part.contentKey]?.name}</span>
        </div>
      </Html>
    </group>
  );
}

/**
 * Cotas vivas de la pieza seleccionada: ancho, fondo y alto medidos sobre la escena, con líneas de
 * cota y testigos. Siguen a la pieza mientras se mueve.
 */
function Dimensions({ root }: { root: React.RefObject<Object3D | null> }) {
  const selected = useExplore((s) => s.selected);
  const mode = useExplore((s) => s.mode);
  const ambient = useStudio((s) => s.ambient);
  const invalidate = useThree((s) => s.invalidate);
  const lines = useRef<LineSegments>(null);
  const w = useRef<Group>(null);
  const d = useRef<Group>(null);
  const h = useRef<Group>(null);
  const box = useMemo(() => new Box3(), []);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const [pa, pb, pc] = useMemo(() => [new Vector3(), new Vector3(), new Vector3()], []);
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(new Float32Array(3 * 2 * 15), 3));
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  // El texto se escribe directamente en el DOM: puede cambiar en cada fotograma del despiece.
  const spans = useRef<(HTMLSpanElement | null)[]>([]);

  const show = Boolean(selected) && selected !== "laptop" && mode !== "constelacion";
  useEffect(() => invalidate(), [show, invalidate]);

  useFrame(() => {
    const r = root.current;
    // Mide siempre que hay selección (el panel muestra las medidas); dibuja las cotas solo si se ven.
    if (!r || !selected) return;
    // Con una vista parcial (un canto de los puertos) se mide lo que se ve, no la pieza entera.
    boxOf(objectsOf(r, selected, useExplore.getState().partView), box);
    if (box.isEmpty()) return;
    const { min, max } = box;
    const sx = max.x - min.x, sy = max.y - min.y, sz = max.z - min.z;
    const g = Math.max(0.04, Math.max(sx, sz) * 0.06);
    const t = g * 0.35;
    // Ancho: delante, abajo. Fondo: a la derecha, abajo. Alto: delante a la derecha.
    const yb = min.y, zf = max.z + g, xr = max.x + g;
    const seg = [
      [min.x, yb, zf, max.x, yb, zf],
      [min.x, yb, max.z, min.x, yb, zf + t],
      [max.x, yb, max.z, max.x, yb, zf + t],
      [xr, yb, min.z, xr, yb, max.z],
      [max.x, yb, min.z, xr + t, yb, min.z],
      [max.x, yb, max.z, xr + t, yb, max.z],
      [xr, min.y, zf, xr, max.y, zf],
      [max.x, min.y, max.z, xr + t, min.y, zf + t],
      [max.x, max.y, max.z, xr + t, max.y, zf + t],
      // Remates en las puntas de las líneas de cota.
      [min.x, yb - t, zf, min.x, yb + t, zf],
      [max.x, yb - t, zf, max.x, yb + t, zf],
      [xr, yb - t, min.z, xr, yb + t, min.z],
      [xr, yb - t, max.z, xr, yb + t, max.z],
      [xr - t, min.y, zf, xr + t, min.y, zf],
      [xr - t, max.y, zf, xr + t, max.y, zf],
    ].flat();
    if (!useExplore.getState().moving) {
      const mm = [sx, sz, sy].map((v) => Math.round((v / MM) * 10) / 10) as [number, number, number];
      const cur = useExplore.getState().size;
      if (!cur || cur.some((v, i) => v !== mm[i])) useExplore.setState({ size: mm });
    }
    if (!show || !lines.current) return;
    const toPx = (v: Vector3) => {
      v.project(camera);
      return { x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height };
    };
    const attr = geometry.getAttribute("position") as Float32BufferAttribute;
    (attr.array as Float32Array).set(seg);
    attr.needsUpdate = true;
    geometry.computeBoundingSphere();
    w.current?.position.set((min.x + max.x) / 2, yb, zf);
    d.current?.position.set(xr, yb, (min.z + max.z) / 2);
    h.current?.position.set(xr, (min.y + max.y) / 2, zf);
    [fmt(sx), fmt(sz), fmt(sy)].forEach((v, i) => {
      const el = spans.current[i];
      if (el && el.textContent !== v) el.textContent = v;
    });
    // Legibilidad: una cota vista casi de punta (su línea en pantalla mide menos de un tercio de
    // lo que mediría de frente) no se rotula, y si dos etiquetas se pisan queda la de la línea más
    // larga. Una cota corta de verdad (el grosor de un cristal) sí se rotula. El valor sigue en el
    // panel («Medidas»).
    const fov = "fov" in camera ? (camera as unknown as { fov: number }).fov : 24;
    const pxPerUnit = (p: Vector3) => size.height / (2 * Math.max(1e-6, camera.position.distanceTo(p)) * Math.tan((fov * Math.PI) / 360));
    const lens = [sx, sz, sy];
    const ends: [number, number, number, number, number, number][] = [
      [min.x, yb, zf, max.x, yb, zf],
      [xr, yb, min.z, xr, yb, max.z],
      [xr, min.y, zf, xr, max.y, zf],
    ];
    const mids = [w.current, d.current, h.current];
    const tags = ends.map(([ax, ay, az, bx, by, bz], i) => {
      const el = spans.current[i];
      const a = toPx(pa.set(ax, ay, az));
      const b = toPx(pb.set(bx, by, bz));
      const facing = lens[i]! * pxPerUnit(pc.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2));
      const c = mids[i] ? toPx(pc.copy(mids[i]!.position)) : { x: 0, y: 0 };
      const len = Math.hypot(a.x - b.x, a.y - b.y);
      const tw = el?.offsetWidth ?? 0;
      const th = el?.offsetHeight ?? 0;
      return { el, len, c, tw, th, show: len >= facing / 3 };
    });
    const order = [0, 1, 2].sort((i, j) => tags[j]!.len - tags[i]!.len);
    for (let k = 0; k < order.length; k++) {
      const t = tags[order[k]!]!;
      if (!t.show) continue;
      for (let q = 0; q < k; q++) {
        const o = tags[order[q]!]!;
        if (o.show && Math.abs(o.c.x - t.c.x) < (o.tw + t.tw) / 2 + 4 && Math.abs(o.c.y - t.c.y) < (o.th + t.th) / 2 + 2) t.show = false;
      }
    }
    for (const t of tags) if (t.el) t.el.style.visibility = t.show ? "" : "hidden";
  });

  const color = ambient === "clara" ? "#3D4043" : "#D3D5D6";
  const tag = (ref: React.RefObject<Group | null>, i: number) => (
    <group ref={ref}>
      <Html center zIndexRange={[18, 10]} style={{ pointerEvents: "none" }}>
        <span className="mono dim-tag" aria-hidden="true" ref={(el) => void (spans.current[i] = el)} />
      </Html>
    </group>
  );
  return (
    <group name="engine.dimensions" visible={show}>
      <lineSegments ref={lines} geometry={geometry} raycast={() => null} renderOrder={5} frustumCulled={false}>
        <lineBasicMaterial color={color} transparent opacity={0.8} depthTest={false} />
      </lineSegments>
      {show && tag(w, 0)}
      {show && tag(d, 1)}
      {show && tag(h, 2)}
    </group>
  );
}

export function Annotations({ root }: { root: React.RefObject<Object3D | null> }) {
  return (
    <>
      <HoverLabel root={root} />
      <Dimensions root={root} />
    </>
  );
}
