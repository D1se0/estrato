import type CameraControlsImpl from "camera-controls";

/**
 * Poses de cámara sin dependencias de ejecución: el laboratorio las usa desde el JS inicial sin
 * arrastrar el bloque 3D.
 */
export type CameraPose = { azimuth: number; polar: number; distance: number; target?: [number, number, number] };

/** Pose inicial: tres cuartos desde la izquierda, ligeramente picado. Grados y unidades de escena. */
export const HOME_POSE: CameraPose = { azimuth: -30, polar: 68, distance: 11.2, target: [0, 0.78, -0.3] };

const DEG = Math.PI / 180;

/** Radio de la esfera que envuelve el portátil abierto a 110°, en unidades de escena. */
const SUBJECT_RADIUS = 2.3;
/** Tope de la órbita. En vertical (390 × 844) el equipo entero necesita unos 28 de distancia. */
export const MAX_DISTANCE = 30;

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

