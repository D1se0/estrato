import { CameraControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type CameraControlsImpl from "camera-controls";
import { useStudio } from "../store/studio";
import { registerCamera } from "./lab";

export { applyPose, fitDistance, HOME_POSE, type CameraPose } from "./pose";
import { applyPose, fitDistance, HOME_POSE } from "./pose";

const DEG = Math.PI / 180;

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
