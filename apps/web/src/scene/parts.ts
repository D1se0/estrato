import { Box3, type Mesh, type Object3D } from "three";
import { chainOf, descendantsOf, matchParts, PART_BY_ID, PARTS, type Part } from "../devices/laptop/catalog";
import type { PartFilter } from "../store/explore";

/** Pieza más profunda que declara cada nombre de objeto. */
const byObject = new Map<string, Part>();
for (const part of PARTS) {
  for (const name of part.objects) {
    const cur = byObject.get(name);
    if (!cur || chainOf(part.id).length > chainOf(cur.id).length) byObject.set(name, part);
  }
}

/** Pieza más profunda que contiene el objeto (subiendo por sus antepasados). */
export function deepestPartOf(o: Object3D | null): Part | null {
  for (let a = o; a; a = a.parent) {
    const p = a.name ? byObject.get(a.name) : undefined;
    if (p) return p;
  }
  return null;
}

/** Objetos de escena de una pieza (todas las coincidencias de nombre: hay nombres repetidos, p. ej. capuchones). */
export function objectsOf(root: Object3D, partId: string, viewId?: string | null): Object3D[] {
  const part = PART_BY_ID.get(partId);
  if (!part) return [];
  const view = viewId ? part.views?.find((v) => v.id === viewId) : undefined;
  const names = new Set(view ? view.objects : part.objects);
  const out: Object3D[] = [];
  root.traverse((o) => {
    if (o.name && names.has(o.name)) out.push(o);
  });
  return out;
}

export function meshesOf(root: Object3D, partId: string): Mesh[] {
  const out: Mesh[] = [];
  for (const o of objectsOf(root, partId))
    o.traverse((c) => {
      // Las fusiones estáticas duplican a sus originales: la pieza son las originales.
      if ((c as Mesh).isMesh && !c.userData.mergedFrom) out.push(c as Mesh);
    });
  return out;
}

const tmp = new Box3();
export function boxOf(objects: Object3D[], target = new Box3()) {
  target.makeEmpty();
  for (const o of objects) {
    o.updateWorldMatrix(true, true);
    target.union(tmp.setFromObject(o));
  }
  return target;
}

/** ¿Está el objeto realmente a la vista? (visibilidad de antepasados y material). */
export function isDrawn(o: Object3D): boolean {
  for (let a: Object3D | null = o; a; a = a.parent) if (!a.visible) return false;
  const m = (o as Mesh).material;
  if (!m) return true;
  return Array.isArray(m) ? m.some((x) => x.visible) : m.visible;
}

/**
 * Recorrido de la jerarquía al hacer clic: si la selección actual está en la cadena de la pieza
 * tocada, se baja un nivel; si no, se elige el primer nivel bajo el equipo.
 */
export function nextInChain(hit: Part, selected: string | null): string {
  const chain = chainOf(hit.id).filter((p) => p.id !== "laptop");
  if (chain.length === 0) return hit.id;
  const i = selected ? chain.findIndex((p) => p.id === selected) : -1;
  if (i >= 0) return chain[Math.min(i + 1, chain.length - 1)]!.id;
  return chain[0]!.id;
}

/**
 * Mallas de las piezas que cumplen el filtro, sin las de sus descendientes que no lo cumplen (la
 * pantalla es de «pantalla», pero sus antenas son de «conectividad»).
 */
export function filterMeshes(root: Object3D, filter: PartFilter): Set<Mesh> {
  const ok = new Set(matchParts(filter).map((p) => p.id));
  const hit = new Set<Mesh>();
  for (const id of ok) for (const m of meshesOf(root, id)) hit.add(m);
  for (const id of ok) for (const d of descendantsOf(id)) if (!ok.has(d.id)) for (const m of meshesOf(root, d.id)) hit.delete(m);
  return hit;
}
