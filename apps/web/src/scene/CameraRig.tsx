import { CameraControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type CameraControlsImpl from "camera-controls";
import { useStudio } from "../store/studio";
import { registerCamera } from "./lab";

export type CameraPose = { azimuth: number; polar: number; distance: number; target?: [number, number, number] };

/** Pose inicial: tres cuartos desde la izquierda, ligeramente picado. Grados y unidades de escena. */
export const HOME_POSE: CameraPose = { azimuth: -30, polar: 68, distance: 11.2, target: [0, 0.78, -0.3] };

const DEG = Math.PI / 180;

/** Radio de la esfera que envuelve el portátil abierto a 110°, en unidades de escena. */
const SUBJECT_RADIUS = 2.3;

/** Distancia mínima para que el objeto quepa también a lo ancho (pantallas verticales). */
export function fitDistance(base: number, fovDeg: number, aspect: number, margin = 1.08) {
  const hHalf = Math.atan(Math.tan((fovDeg * DEG) / 2) * aspect);
  return Math.max(base, (SUBJECT_RADIUS * margin) / Math.tan(hHalf));
}

export function applyPose(c: CameraControlsImpl, pose: CameraPose, animate: boolean) {
  const t = pose.target ?? HOME_POSE.target ?? [0, 0, 0];
  void c.setTarget(t[0], t[1], t[2], animate);
  void c.rotateTo(pose.azimuth * DEG, pose.polar * DEG, animate);
  void c.dollyTo(pose.distance, animate);
}

/** Órbita con inercia y límites. Los vuelos son interrumpibles por diseño de camera-controls. */
export function CameraRig() {
  const ref = useRef<CameraControlsImpl>(null);
  const invalidate = useThree((s) => s.invalidate);
  const reduced = useStudio((s) => s.reducedMotion);
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const fov = useThree((s) => ("fov" in s.camera ? (s.camera as { fov: number }).fov : 24));

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    applyPose(c, { ...HOME_POSE, distance: fitDistance(HOME_POSE.distance, fov, aspect) }, false);
    registerCamera(c);
    invalidate();
    // Solo al montar: un cambio de tamaño posterior no debe arrebatar la cámara al usuario.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invalidate]);

  return (
    <CameraControls
      ref={ref}
      makeDefault
      minDistance={2.2}
      maxDistance={22}
      minPolarAngle={8 * DEG}
      maxPolarAngle={165 * DEG}
      smoothTime={reduced ? 0 : 0.32}
      draggingSmoothTime={reduced ? 0 : 0.14}
      dollySpeed={0.6}
      truckSpeed={0}
    />
  );
}
