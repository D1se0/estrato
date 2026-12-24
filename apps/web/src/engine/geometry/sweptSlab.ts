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
  /** Contorno arbitrario (sustituye a width/depth/cornerRadius). */
  corners?: Corner[];
  /** Centro del abanico de las tapas si el centroide no ve todo el contorno (formas en L). */
  fanCenter?: [number, number];
  /** Concavidad de la cara superior (teclas): profundidad en el centro. */
  topDish?: number;
  /** UV de 0 a 1 sobre la caja en planta, en lugar de UV en unidades. */
  uvNormalized?: boolean;
  /** Perfil de abajo arriba. inset = cuánto se retrae el contorno hacia dentro. */
  profile: ProfilePoint[];
  cornerSegments?: number;
  /** Tamaño de tesela para las UV (mismas unidades). */
  uvScale?: number;
  caps?: { top?: boolean; bottom?: boolean };
  /** Carcasa hueca: grosor de pared. Añade cara interior y coronas arriba y abajo en lugar de tapas. */
  hollow?: number;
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

/** Esquina de un contorno rectilíneo: posición (x, z) y radio de redondeo. */
export type Corner = { x: number; z: number; r: number };

/** Rectángulo con esquinas redondeadas, centrado, en el orden que espera el barrido. */
export function rectCorners(w: number, d: number, r: number, cx = 0, cz = 0): Corner[] {
  return [
    { x: cx + w / 2, z: cz - d / 2, r },
    { x: cx + w / 2, z: cz + d / 2, r },
    { x: cx - w / 2, z: cz + d / 2, r },
    { x: cx - w / 2, z: cz - d / 2, r },
  ];
}

/**
 * Contorno de un polígono con esquinas redondeadas, desplazado hacia dentro `inset`.
 * Los vértices van en sentido creciente de +X hacia +Z. Admite esquinas cóncavas
 * (su radio crece con el desplazamiento, como en un offset real).
 */
export function roundedOutline(corners: Corner[], inset: number, seg: number): [number, number][] {
  const n = corners.length;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = corners[(i - 1 + n) % n]!;
    const p = corners[i]!;
    const b = corners[(i + 1) % n]!;
    const d1x = p.x - a.x, d1z = p.z - a.z;
    const d2x = b.x - p.x, d2z = b.z - p.z;
    const l1 = Math.hypot(d1x, d1z), l2 = Math.hypot(d2x, d2z);
    // Normales interiores (izquierda del sentido de avance).
    const n1x = -d1z / l1, n1z = d1x / l1;
    const n2x = -d2z / l2, n2z = d2x / l2;
    const convex = d1x * d2z - d1z * d2x > 0;
    const s = convex ? 1 : -1;
    const cx = p.x + s * p.r * (n1x + n2x);
    const cz = p.z + s * p.r * (n1z + n2z);
    const rho = Math.max(p.r - s * inset, 0.0005);
    // Puntos de tangencia sobre las aristas desplazadas.
    const t1x = cx - s * n1x * rho, t1z = cz - s * n1z * rho;
    const t2x = cx - s * n2x * rho, t2z = cz - s * n2z * rho;
    const a1 = Math.atan2(t1z - cz, t1x - cx);
    let da = Math.atan2(t2z - cz, t2x - cx) - a1;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da <= -Math.PI) da += 2 * Math.PI;
    for (let k = 0; k <= seg; k++) {
      const ang = a1 + (da * k) / seg;
      pts.push([cx + Math.cos(ang) * rho, cz + Math.sin(ang) * rho]);
    }
  }
  return pts;
}

export function sweptSlab(spec: SlabSpec): BufferGeometry {
  const { width: w, depth: d, cornerRadius: r, profile } = spec;
  const seg = spec.cornerSegments ?? 14;
  const uvs = spec.uvScale ?? 1;
  const caps = { top: true, bottom: true, ...spec.caps };

  const corners = spec.corners ?? rectCorners(w, d, r);
  const rings = profile.map((p) => roundedOutline(corners, p.inset, seg));
  const n = rings[0]!.length;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const c of corners) {
    minX = Math.min(minX, c.x); maxX = Math.max(maxX, c.x);
    minZ = Math.min(minZ, c.z); maxZ = Math.max(maxZ, c.z);
  }
  const spanX = maxX - minX, spanZ = maxZ - minZ;

  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];

  // Longitud acumulada del contorno exterior para la UV horizontal de los costados.
  const outer = roundedOutline(corners, 0, seg);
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
  if (spec.hollow) {
    const t = spec.hollow;
    const inner = profile.map((p) => roundedOutline(corners, p.inset + t, seg));
    const o0 = pos.length / 3;
    for (let j = 0; j < profile.length; j++) {
      for (let i = 0; i <= n; i++) {
        const p = inner[j]![i % n]!;
        pos.push(p[0], profile[j]!.y, p[1]);
        uv.push(along[i]! / uvs, down[j]! / uvs);
      }
    }
    for (let j = 0; j < profile.length - 1; j++)
      for (let i = 0; i < n; i++) {
        const a = o0 + j * cols + i, b = a + 1, c = a + cols, e = c + 1;
        idx.push(a, b, c, b, e, c);
      }
    // Coronas: unen contorno exterior e interior en la primera y la última cota del perfil.
    const ring = (j: number, up: boolean) => {
      const y = profile[j]!.y;
      const r0 = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const a = rings[j]![i % n]!, b = inner[j]![i % n]!;
        pos.push(a[0], y, a[1], b[0], y, b[1]);
        uv.push(a[0] / uvs, a[1] / uvs, b[0] / uvs, b[1] / uvs);
      }
      for (let i = 0; i < n; i++) {
        const a = r0 + i * 2, b = a + 1, c = a + 2, e = a + 3;
        if (up) idx.push(a, b, c, c, b, e);
        else idx.push(a, c, b, c, e, b);
      }
    };
    ring(0, false);
    ring(profile.length - 1, true);
    caps.top = false;
    caps.bottom = false;
  }
  const sideCount = pos.length / 3;

  const cap = (ringIndex: number, up: boolean) => {
    const ring = rings[ringIndex]!;
    const y = profile[ringIndex]!.y;
    const base = pos.length / 3;
    // Centro del abanico: centroide del contorno (válido para contornos en estrella respecto a él).
    let mx = 0, mz = 0;
    for (const p of ring) { mx += p[0]; mz += p[1]; }
    mx /= ring.length; mz /= ring.length;
    if (spec.fanCenter) { mx = spec.fanCenter[0]; mz = spec.fanCenter[1]; }
    const dish = up && spec.topDish ? spec.topDish : 0;
    pos.push(mx, y - dish, mz);
    uv.push((mx - minX) / uvs, (mz - minZ) / uvs);
    for (const p of ring) {
      pos.push(p[0], y, p[1]);
      uv.push((p[0] - minX) / uvs, (p[1] - minZ) / uvs);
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

  if (spec.uvNormalized) {
    for (let i = 0; i < pos.length / 3; i++) {
      uv[i * 2] = (pos[i * 3]! - minX) / spanX;
      uv[i * 2 + 1] = (pos[i * 3 + 2]! - minZ) / spanZ;
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Las tapas son planas: forzamos su normal exacta para que el suavizado no las curve.
  const nrm = g.getAttribute("normal") as BufferAttribute;
  let k = sideCount;
  if (caps.bottom) for (let i = 0; i <= n; i++, k++) nrm.setXYZ(k, 0, -1, 0);
  if (caps.top) {
    if (spec.topDish) {
      // Cuenco: el centro mira arriba y el borde se inclina hacia el centro, sin facetas visibles.
      nrm.setXYZ(k++, 0, 1, 0);
      const ring = rings[profile.length - 1]!;
      let mx = 0, mz = 0;
      for (const p of ring) { mx += p[0]; mz += p[1]; }
      mx /= ring.length; mz /= ring.length;
      const halfX = spanX / 2, halfZ = spanZ / 2;
      for (const p of ring) {
        // Pendiente de un paraboloide de profundidad topDish en el borde: 2·prof/semiancho.
        const tx = -((p[0] - mx) / halfX) * ((2 * spec.topDish) / halfX);
        const tz = -((p[1] - mz) / halfZ) * ((2 * spec.topDish) / halfZ);
        const l = Math.hypot(tx, 1, tz);
        nrm.setXYZ(k++, tx / l, 1 / l, tz / l);
      }
    } else for (let i = 0; i <= n; i++, k++) nrm.setXYZ(k, 0, 1, 0);
  }
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}
