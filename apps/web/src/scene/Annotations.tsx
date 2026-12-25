import { Html } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Box3, BufferGeometry, Float32BufferAttribute, type Group, type LineSegments, type Object3D } from "three";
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
