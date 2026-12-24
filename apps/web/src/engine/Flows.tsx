import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, MeshBasicMaterial,
  SphereGeometry, type Object3D,
} from "three";
import type { Vec3 } from "./explode";
import { cumulative, pointAt, type FlowPath } from "./flows";

/** Capa de flujo lista para dibujar: recorridos con su color y su ritmo. */
export type FlowLayer = {
  key: string;
  color: string;
  speed: number;
  spacing: number;
  size: number;
  paths: FlowPath[];
  /** 0–1: los tramos ya recorridos de una narración se ven más tenues y sin pulsos. */
  intensity?: number;
};

type Props = {
  root: React.RefObject<Object3D | null>;
  layers: FlowLayer[];
  /** Grupo de cada sistema de coordenadas (en mm). */
  frames: Record<FlowPath["frame"], string>;
  reduced: boolean;
};

/**
 * Pulsos que recorren caminos dentro del equipo. Se dibujan encima de todo (sin prueba de
 * profundidad): son una explicación superpuesta, no una pieza. Dos llamadas por capa y sistema:
 * la línea guía y los pulsos instanciados, que se mueven en la CPU (pocos cientos).
 */
export function Flows({ root, layers, frames, reduced }: Props) {
  const [groups, setGroups] = useState<Record<string, Object3D> | null>(null);
  useEffect(() => {
    const r = root.current;
    if (!r) return;
    const out: Record<string, Object3D> = {};
    for (const [k, name] of Object.entries(frames)) {
      const g = r.getObjectByName(name);
      if (g) out[k] = g;
    }
    setGroups(out);
  }, [root, frames]);
  if (!groups) return null;
  return (
    <>
      {layers.flatMap((l) =>
        (["base", "tapa"] as const).map((f) => {
          const paths = l.paths.filter((p) => p.frame === f);
          const g = groups[f];
          if (!paths.length || !g) return null;
          return <Fragment key={`${l.key}.${f}`}>{createPortal(<FlowLayerView layer={l} paths={paths} reduced={reduced} />, g)}</Fragment>;
        }),
      )}
    </>
  );
}

const m = new Matrix4();
const p: Vec3 = [0, 0, 0];

function FlowLayerView({ layer, paths, reduced }: { layer: FlowLayer; paths: FlowPath[]; reduced: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  const intensity = layer.intensity ?? 1;
  const built = useMemo(() => {
    const cums = paths.map((q) => cumulative(q.pts));
    const counts = cums.map((c) => Math.max(1, Math.floor(c[c.length - 1]! / layer.spacing)));
    const seg: number[] = [];
    for (const q of paths)
      for (let i = 1; i < q.pts.length; i++) seg.push(...q.pts[i - 1]!, ...q.pts[i]!);
    const lineGeo = new BufferGeometry();
    lineGeo.setAttribute("position", new Float32BufferAttribute(seg, 3));
    const color = new Color(layer.color);
    const lineMat = new LineBasicMaterial({ color, transparent: true, opacity: 0.5 * intensity, depthTest: false, depthWrite: false });
    const line = new LineSegments(lineGeo, lineMat);
    line.renderOrder = 20;
    line.name = "engine.flow.line";
    line.frustumCulled = false;
    const dot = new SphereGeometry(layer.size, 10, 8);
    const dotMat = new MeshBasicMaterial({ color, transparent: true, opacity: intensity, depthTest: false, depthWrite: false });
    const total = counts.reduce((a, b) => a + b, 0);
    const dots = new InstancedMesh(dot, dotMat, total);
    dots.renderOrder = 21;
    dots.name = "engine.flow.dots";
    dots.frustumCulled = false;
    return { cums, counts, line, dots, lineGeo, lineMat, dot, dotMat };
  }, [paths, layer.spacing, layer.size, layer.color, intensity]);
  useEffect(() => () => {
    built.lineGeo.dispose();
    built.lineMat.dispose();
    built.dot.dispose();
    built.dotMat.dispose();
    built.dots.dispose();
  }, [built]);

  const time = useRef(0);
  const place = (t: number) => {
    let k = 0;
    paths.forEach((q, i) => {
      const cum = built.cums[i]!;
      const len = cum[cum.length - 1]!;
      const n = built.counts[i]!;
      for (let j = 0; j < n; j++, k++) {
        // Los pulsos avanzan; los tenues (tramos ya contados) no se mueven.
        const d = (((t * layer.speed + (j * len) / n) % len) + len) % len;
        pointAt(q.pts, cum, d, p);
        // Se encogen al llegar al final y al salir, para no aparecer de golpe.
        const edge = Math.min(d, len - d);
        const s = Math.min(1, edge / (layer.spacing * 0.6));
        m.makeScale(s, s, s).setPosition(p[0], p[1], p[2]);
        built.dots.setMatrixAt(k, m);
      }
    });
    built.dots.instanceMatrix.needsUpdate = true;
  };

  useEffect(() => {
    place(reduced ? 0 : time.current);
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [built, reduced]);

  useFrame((_, dt) => {
    if (reduced || intensity < 1) return;
    time.current += Math.min(dt, 0.05);
    place(time.current);
    invalidate();
  });

  return (
    <>
      <primitive object={built.line} />
      {intensity >= 1 ? <primitive object={built.dots} /> : null}
    </>
  );
}
