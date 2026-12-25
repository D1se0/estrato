import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { type Mesh, type Object3D, Vector3 } from "three";

/** Capa de la cámara reservada al microdetalle. */
export const MICRO_LAYER = 3;

/**
 * Tercer nivel de detalle (brief §12): las mallas bajo un objeto con `userData.micro` (componentes
 * SMD, por ejemplo) solo se dibujan de cerca. Se mueven a una capa propia y la cámara la enciende
 * cuando un milímetro ocupa al menos `minPxPerMm` píxeles en pantalla; así no se toca `visible`,
 * que ya gobiernan el despiece, el aislamiento y el taller. Fuera de esa capa tampoco se
 * seleccionan (el clic cae en la pieza de debajo) ni proyectan sombra.
 */
export function MicroDetail({ root, unit, minPxPerMm = 2.2, version }: { root: React.RefObject<Object3D | null>; unit: number; minPxPerMm?: number; version?: unknown }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as { getTarget?: (v: Vector3) => Vector3 } | null;
  const height = useThree((s) => s.size.height);
  const invalidate = useThree((s) => s.invalidate);
  const target = useMemo(() => new Vector3(), []);
  const shown = useRef<boolean | null>(null);

  useEffect(() => {
    const r = root.current;
    if (!r) return;
    r.traverse((o) => {
      let micro = false;
      for (let a: Object3D | null = o; a; a = a.parent) if (a.userData.micro) micro = true;
      if (!micro || !(o as Mesh).isMesh) return;
      o.layers.set(MICRO_LAYER);
      o.castShadow = false;
      o.userData.microMesh = true;
    });
    shown.current = null;
    invalidate();
  }, [root, version, invalidate]);

  useFrame(() => {
    if (controls?.getTarget) controls.getTarget(target);
    else target.set(0, 0, 0);
    const d = Math.max(0.01, camera.position.distanceTo(target));
    const fov = "fov" in camera ? (camera as { fov: number }).fov : 24;
    const pxPerUnit = height / (2 * d * Math.tan((fov * Math.PI) / 360));
    const show = pxPerUnit * unit >= minPxPerMm;
    if (show === shown.current) return;
    shown.current = show;
    if (show) camera.layers.enable(MICRO_LAYER);
    else camera.layers.disable(MICRO_LAYER);
    invalidate();
  });
  return null;
}
