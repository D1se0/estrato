import { BufferAttribute, BufferGeometry } from "three";

/**
 * Losa de planta rectangular con esquinas redondeadas, generada barriendo un perfil 2D
 * alrededor del contorno. Permite cantos asimétricos (p. ej. un chaflán inferior que afina
 * la silueta y un radio pequeño arriba), cosa que ExtrudeGeometry no hace.
 *
 * Unidades: las que se pasen (la escena usa 1 = 100 mm). Y es altura, el contorno vive en XZ.
 */
export type ProfilePoint = { inset: number; y: number };

export type SlabSpec = {
  width: number;
  depth: number;
  cornerRadius: number;
  /** Perfil de abajo arriba. inset = cuánto se retrae el contorno hacia dentro. */
  profile: ProfilePoint[];
  cornerSegments?: number;
  /** Tamaño de tesela para las UV (mismas unidades). */
  uvScale?: number;
  caps?: { top?: boolean; bottom?: boolean };
};

/** Arco de perfil: de (inset0,y0) girando alrededor de un centro, útil para radios de canto. */
export function profileArc(
  cx: number,
  cy: number,
  r: number,
  fromDeg: number,
  toDeg: number,
  steps: number,
): ProfilePoint[] {
  const pts: ProfilePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = ((fromDeg + ((toDeg - fromDeg) * i) / steps) * Math.PI) / 180;
    pts.push({ inset: cx - Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return pts;
}

function outline(w: number, d: number, r: number, inset: number, seg: number) {
  const rr = Math.max(r - inset, 0.0005);
  const hx = w / 2 - r;
  const hz = d / 2 - r;
  const pts: [number, number][] = [];
  // Ángulo creciente de +X hacia +Z: esquinas (+x,+z) → (-x,+z) → (-x,-z) → (+x,-z).
  const corners: [number, number, number][] = [
    [hx, hz, 0],
    [-hx, hz, Math.PI / 2],
    [-hx, -hz, Math.PI],
    [hx, -hz, (3 * Math.PI) / 2],
  ];
  for (const [cx, cz, start] of corners) {
    for (let i = 0; i <= seg; i++) {
      const a = start + (Math.PI / 2) * (i / seg);
      pts.push([cx + Math.cos(a) * rr, cz + Math.sin(a) * rr]);
    }
  }
  return pts;
}

export function sweptSlab(spec: SlabSpec): BufferGeometry {
  const { width: w, depth: d, cornerRadius: r, profile } = spec;
  const seg = spec.cornerSegments ?? 14;
  const uvs = spec.uvScale ?? 1;
  const caps = { top: true, bottom: true, ...spec.caps };

  const rings = profile.map((p) => outline(w, d, r, p.inset, seg));
  const n = rings[0]!.length;

  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];

  // Longitud acumulada del contorno exterior para la UV horizontal de los costados.
  const outer = outline(w, d, r, 0, seg);
  const along: number[] = [0];
  for (let i = 1; i <= n; i++) {
    const a = outer[i - 1]!;
    const b = outer[i % n]!;
    along.push(along[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  // Longitud acumulada a lo largo del perfil para la UV vertical.
  const down: number[] = [0];
  for (let j = 1; j < profile.length; j++) {
    const a = profile[j - 1]!;
    const b = profile[j]!;
    down.push(down[j - 1]! + Math.hypot(b.inset - a.inset, b.y - a.y));
  }

  // Costados: n+1 columnas (costura duplicada para UV continuas).
  for (let j = 0; j < profile.length; j++) {
    const ring = rings[j]!;
    for (let i = 0; i <= n; i++) {
      const p = ring[i % n]!;
      pos.push(p[0], profile[j]!.y, p[1]);
      uv.push(along[i]! / uvs, down[j]! / uvs);
    }
  }
  const cols = n + 1;
  for (let j = 0; j < profile.length - 1; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const e = c + 1;
      idx.push(a, c, b, b, c, e);
    }
  }
  const sideCount = pos.length / 3;

  const cap = (ringIndex: number, up: boolean) => {
    const ring = rings[ringIndex]!;
    const y = profile[ringIndex]!.y;
    const base = pos.length / 3;
    pos.push(0, y, 0);
    uv.push(0.5 * (w / uvs), 0.5 * (d / uvs));
    for (const p of ring) {
      pos.push(p[0], y, p[1]);
      uv.push((p[0] + w / 2) / uvs, (p[1] + d / 2) / uvs);
    }
    for (let i = 0; i < n; i++) {
      const a = base + 1 + i;
      const b = base + 1 + ((i + 1) % n);
      if (up) idx.push(base, b, a);
      else idx.push(base, a, b);
    }
  };
  if (caps.bottom) cap(0, false);
  if (caps.top) cap(profile.length - 1, true);

  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Las tapas son planas: forzamos su normal exacta para que el suavizado no las curve.
  const nrm = g.getAttribute("normal") as BufferAttribute;
  let k = sideCount;
  if (caps.bottom) for (let i = 0; i <= n; i++, k++) nrm.setXYZ(k, 0, -1, 0);
  if (caps.top) for (let i = 0; i <= n; i++, k++) nrm.setXYZ(k, 0, 1, 0);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}
