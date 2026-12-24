import { BufferAttribute, BufferGeometry, Vector3 } from "three";

/**
 * Barrido de una sección 2D a lo largo de un recorrido 3D. La sección es (ancho, grosor) en un plano
 * perpendicular al recorrido. Se fija un eje para que la sección no gire de forma arbitraria:
 *  - thicknessAxis: el grosor sigue ese eje (tubos aplanados que corren en un plano horizontal);
 *  - widthAxis: el ancho sigue ese eje (cintas que se doblan en un plano vertical, como un FPC).
 */
export type SweepOptions = {
  thicknessAxis?: Vector3;
  widthAxis?: Vector3;
  /** Marco de transporte paralelo (mínima torsión): para secciones circulares con quiebros en 3D. */
  transport?: boolean;
  closed?: boolean;
  caps?: boolean;
};

export function sweep(path: Vector3[], section: [number, number][], opts: SweepOptions = {}): BufferGeometry {
  const n = path.length;
  const m = section.length;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const t = new Vector3(), w = new Vector3(), h = new Vector3(), p = new Vector3();
  let along = 0;
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)]!;
    const b = path[Math.min(n - 1, i + 1)]!;
    t.subVectors(b, a).normalize();
    if (opts.transport) {
      if (i === 0) {
        const ref = Math.abs(t.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
        w.crossVectors(t, ref).normalize();
      } else {
        // Proyecta el ancho anterior sobre el plano normal a la nueva tangente.
        w.addScaledVector(t, -w.dot(t)).normalize();
      }
      h.crossVectors(w, t).normalize();
    } else if (opts.widthAxis) {
      w.copy(opts.widthAxis).addScaledVector(t, -opts.widthAxis.dot(t)).normalize();
      h.crossVectors(t, w).normalize();
    } else {
      const ax = opts.thicknessAxis ?? new Vector3(0, 1, 0);
      w.crossVectors(t, ax).normalize();
      h.crossVectors(w, t).normalize();
    }
    if (i > 0) along += path[i]!.distanceTo(path[i - 1]!);
    for (let k = 0; k < m; k++) {
      const [cw, ch] = section[k]!;
      p.copy(path[i]!).addScaledVector(w, cw).addScaledVector(h, ch);
      pos.push(p.x, p.y, p.z);
      uv.push(k / (m - 1), along);
    }
  }
  const ring = opts.closed === false ? m - 1 : m;
  for (let i = 0; i < n - 1; i++)
    for (let k = 0; k < ring; k++) {
      const a = i * m + k, b = i * m + ((k + 1) % m), c = a + m, d = b + m;
      idx.push(a, b, c, b, d, c);
    }
  if (opts.caps !== false) {
    for (const [i, flip] of [[0, true], [n - 1, false]] as const) {
      const base = pos.length / 3;
      let cx = 0, cy = 0, cz = 0;
      for (let k = 0; k < m; k++) { cx += pos[(i * m + k) * 3]!; cy += pos[(i * m + k) * 3 + 1]!; cz += pos[(i * m + k) * 3 + 2]!; }
      pos.push(cx / m, cy / m, cz / m);
      uv.push(0.5, 0.5);
      for (let k = 0; k < m; k++) {
        pos.push(pos[(i * m + k) * 3]!, pos[(i * m + k) * 3 + 1]!, pos[(i * m + k) * 3 + 2]!);
        uv.push(0, 0);
      }
      for (let k = 0; k < m; k++) {
        const a = base + 1 + k, b = base + 1 + ((k + 1) % m);
        if (flip) idx.push(base, a, b);
        else idx.push(base, b, a);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingBox();
  return g;
}

/** Polilínea con esquinas redondeadas (radio de curvatura), muestreada para el barrido. */
export function filleted(points: Vector3[], radius: number, seg = 10, step = 0): Vector3[] {
  if (points.length < 3) return densify(points, step);
  const out: Vector3[] = [points[0]!.clone()];
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1]!, p = points[i]!, b = points[i + 1]!;
    const da = new Vector3().subVectors(a, p);
    const db = new Vector3().subVectors(b, p);
    const r = Math.min(radius, da.length() / 2, db.length() / 2);
    da.normalize();
    db.normalize();
    const p0 = p.clone().addScaledVector(da, r);
    const p1 = p.clone().addScaledVector(db, r);
    // Curva de Bézier cuadrática con control en la esquina: suave y sin rebotes.
    for (let k = 0; k <= seg; k++) {
      const s = k / seg;
      out.push(
        new Vector3()
          .addScaledVector(p0, (1 - s) * (1 - s))
          .addScaledVector(p, 2 * s * (1 - s))
          .addScaledVector(p1, s * s),
      );
    }
  }
  out.push(points[points.length - 1]!.clone());
  return densify(out, step);
}

function densify(points: Vector3[], step: number): Vector3[] {
  if (!step) return points;
  const out: Vector3[] = [points[0]!];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!, b = points[i]!;
    const k = Math.max(1, Math.ceil(a.distanceTo(b) / step));
    for (let j = 1; j <= k; j++) out.push(a.clone().lerp(b, j / k));
  }
  return out;
}

/** Sección de estadio (tubo aplanado), centrada. */
export function stadium(w: number, h: number, seg = 6): [number, number][] {
  const r = h / 2;
  const cx = w / 2 - r;
  const pts: [number, number][] = [];
  for (let i = 0; i <= seg; i++) {
    const a = -Math.PI / 2 + (i / seg) * Math.PI;
    pts.push([cx + Math.cos(a) * r, Math.sin(a) * r]);
  }
  for (let i = 0; i <= seg; i++) {
    const a = Math.PI / 2 + (i / seg) * Math.PI;
    pts.push([-cx + Math.cos(a) * r, Math.sin(a) * r]);
  }
  return pts;
}

/** Sección circular. */
export function circle(r: number, seg = 10): [number, number][] {
  return Array.from({ length: seg }, (_, i) => {
    const a = (i / seg) * Math.PI * 2;
    return [Math.cos(a) * r, Math.sin(a) * r] as [number, number];
  });
}

/** Sección rectangular con esquinas vivas mínimas (cintas). */
export function rect(w: number, h: number): [number, number][] {
  return [[w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2]];
}

/** Hélice (muelles) a lo largo de +Y. */
export function helix(radius: number, height: number, turns: number, seg = 14): Vector3[] {
  const n = Math.ceil(turns * seg);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / seg) * Math.PI * 2;
    return new Vector3(Math.cos(a) * radius, (i / n) * height, Math.sin(a) * radius);
  });
}
