import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { type BufferGeometry, type Material, Matrix4, Mesh, type Object3D, Quaternion, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Capa a la que pasan las mallas fusionadas: la cámara no la dibuja, el rayo de selección sí. */
export const SOURCE_LAYER = 4;

type Link = { node: Object3D; position: Vector3; quaternion: Quaternion; scale: Vector3; visible: boolean };
type Source = { mesh: Mesh; geometry: BufferGeometry; chain: Link[] };
type Entry = { merged: Mesh; carrier: Object3D; sources: Source[] };

type Props = {
  root: React.RefObject<Object3D | null>;
  /** Objetos que se mueven o se ocultan como bloque (los del despiece y el taller). */
  carriers: () => Set<Object3D>;
  /** Identidad para la selección y las apariencias: solo se fusiona dentro de la misma. */
  identity: (mesh: Mesh) => string;
  version?: unknown;
  enabled?: boolean;
};

/**
 * Fusión estática (brief §12, llamadas de dibujo en móvil): las mallas que se mueven juntas (mismo
 * portador del despiece o del taller), son de la misma pieza y comparten material se dibujan como
 * una sola, colgada del portador.
 *
 * - Las originales no se tocan: pasan a SOURCE_LAYER. Siguen recibiendo el clic (el rayo mira esa
 *   capa), el contorno y las apariencias; la fusión copia cada fotograma su material, visibilidad,
 *   orden y sombras.
 * - Un nodo con `userData.dynamic` (la tapa, que gira) también hace de portador.
 * - Cada fotograma se comprueba que entre cada original y su portador nada se ha movido, ocultado
 *   ni cambiado de material o geometría. Si algo diverge, esa fusión se deshace y las originales
 *   vuelven a dibujarse: nunca se ve un estado distinto del de las originales.
 */
export function StaticMerge({ root, carriers, identity, version, enabled = true }: Props) {
  const raycaster = useThree((s) => s.raycaster);
  const invalidate = useThree((s) => s.invalidate);
  const entries = useRef<Entry[]>([]);

  useEffect(() => {
    raycaster.layers.enable(SOURCE_LAYER);
  }, [raycaster]);

  useEffect(() => {
    const r = root.current;
    if (!r || !enabled) return;
    const set = carriers();
    const carrierOf = (o: Object3D): Object3D => {
      for (let a = o.parent; a; a = a.parent) if (a === r || set.has(a) || a.userData.dynamic) return a;
      return r;
    };
    r.updateWorldMatrix(true, true);
    const groups = new Map<string, { carrier: Object3D; meshes: Mesh[] }>();
    r.traverse((o) => {
      const m = o as Mesh;
      if (!mergeable(m) || set.has(m) || m.userData.dynamic) return;
      const carrier = carrierOf(m);
      if (!chainOf(m, carrier).every((l) => l.visible)) return;
      const key = [carrier.uuid, identity(m), (m.material as Material).uuid, m.castShadow, m.receiveShadow, m.renderOrder, m.frustumCulled, signature(m.geometry)].join("|");
      const g = groups.get(key);
      if (g) g.meshes.push(m);
      else groups.set(key, { carrier, meshes: [m] });
    });
    const made: Entry[] = [];
    const inv = new Matrix4();
    const rel = new Matrix4();
    for (const { carrier, meshes } of groups.values()) {
      if (meshes.length < 2) continue;
      inv.copy(carrier.matrixWorld).invert();
      const parts = meshes.map((m) => m.geometry.clone().applyMatrix4(rel.multiplyMatrices(inv, m.matrixWorld)));
      const geometry = mergeGeometries(parts, false);
      for (const p of parts) p.dispose();
      if (!geometry) continue;
      const first = meshes[0]!;
      const merged = new Mesh(geometry, first.material);
      merged.userData.mergedFrom = meshes.length;
      // Ya están en la nube de partículas a través de las originales.
      merged.userData.noCloud = true;
      merged.raycast = () => {};
      merged.castShadow = first.castShadow;
      merged.receiveShadow = first.receiveShadow;
      merged.renderOrder = first.renderOrder;
      merged.frustumCulled = first.frustumCulled;
      carrier.add(merged);
      for (const m of meshes) {
        m.layers.disable(0);
        m.layers.enable(SOURCE_LAYER);
      }
      made.push({ merged, carrier, sources: meshes.map((mesh) => ({ mesh, geometry: mesh.geometry, chain: chainOf(mesh, carrier) })) });
    }
    entries.current = made;
    invalidate();
    return () => {
      for (const e of entries.current) undo(e);
      entries.current = [];
      invalidate();
    };
  }, [root, carriers, identity, version, enabled, invalidate]);

  useFrame(() => {
    const list = entries.current;
    if (!list.length) return;
    let changed = false;
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i]!;
      if (!consistent(e)) {
        undo(e);
        list.splice(i, 1);
        changed = true;
        continue;
      }
      const s0 = e.sources[0]!.mesh;
      const m = e.merged;
      if (m.material !== s0.material) m.material = s0.material;
      m.renderOrder = s0.renderOrder;
      m.castShadow = s0.castShadow;
      m.receiveShadow = s0.receiveShadow;
      m.userData.onTop = s0.userData.onTop;
    }
    if (changed) invalidate();
  });
  return null;
}

function mergeable(m: Mesh) {
  if (!m.isMesh || !m.parent) return false;
  const any = m as unknown as { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
  if (any.isInstancedMesh || any.isSkinnedMesh) return false;
  if (Array.isArray(m.material) || !m.material) return false;
  // Solo la capa normal (el microdetalle y lo ya fusionado tienen la suya).
  if (m.layers.mask !== 1 || m.userData.mergedFrom) return false;
  const g = m.geometry;
  if (!g?.getAttribute("position") || g.groups.length > 0 || Object.keys(g.morphAttributes).length > 0) return false;
  return true;
}

function signature(g: BufferGeometry) {
  const attrs = Object.keys(g.attributes)
    .sort()
    .map((k) => {
      const a = g.getAttribute(k) as { itemSize: number; normalized: boolean; array?: { constructor: { name: string } } };
      return `${k}:${a.itemSize}:${a.normalized ? 1 : 0}:${a.array?.constructor.name ?? "?"}`;
    });
  return `${g.index ? "i" : "n"}:${attrs.join(",")}`;
}

/** La malla y sus antepasados hasta el portador (excluido), con su estado al fusionar. */
function chainOf(mesh: Object3D, carrier: Object3D): Link[] {
  const out: Link[] = [];
  for (let a: Object3D | null = mesh; a && a !== carrier; a = a.parent)
    out.push({ node: a, position: a.position.clone(), quaternion: a.quaternion.clone(), scale: a.scale.clone(), visible: a.visible });
  return out;
}

function consistent(e: Entry) {
  const s0 = e.sources[0]!.mesh;
  for (const s of e.sources) {
    const m = s.mesh;
    if (m.geometry !== s.geometry || m.material !== s0.material || m.renderOrder !== s0.renderOrder) return false;
    for (const l of s.chain) {
      const n = l.node;
      if (!n.parent || n.visible !== l.visible) return false;
      if (!n.position.equals(l.position) || !n.quaternion.equals(l.quaternion) || !n.scale.equals(l.scale)) return false;
    }
    // La cadena debe seguir llegando al mismo portador.
    const top = s.chain[s.chain.length - 1]!.node;
    if (top.parent !== e.carrier) return false;
  }
  return true;
}

function undo(e: Entry) {
  e.merged.removeFromParent();
  e.merged.geometry.dispose();
  for (const s of e.sources) {
    s.mesh.layers.disable(SOURCE_LAYER);
    s.mesh.layers.enable(0);
  }
}
