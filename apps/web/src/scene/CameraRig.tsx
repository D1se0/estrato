import { CameraControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type CameraControlsImpl from "camera-controls";
import { useStudio } from "../store/studio";
import { registerCamera } from "./lab";
import { cameraHandle, followControl } from "../engine/runtime";
import { Vector3 } from "three";

export { applyPose, fitDistance, HOME_POSE, type CameraPose } from "./pose";
import { applyPose, fitDistance, HOME_POSE, MAX_DISTANCE } from "./pose";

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
    // En vertical, más margen: el portátil gira a tres cuartos y su esquina izquierda se acerca al borde.
    applyPose(c, { ...HOME_POSE, distance: fitDistance(HOME_POSE.distance, fov, aspect, aspect < 0.8 ? 1.22 : 1.08) }, false);
    registerCamera(c);
    const v = new Vector3();
    const r = (x: number, k = 100) => Math.round(x * k) / k;
    cameraHandle.read = () => {
      c.getTarget(v);
      return { azimuth: r(c.azimuthAngle / DEG, 10), polar: r(c.polarAngle / DEG, 10), distance: r(c.distance), target: [r(v.x), r(v.y), r(v.z)] };
    };
    cameraHandle.write = (pose) => {
      followControl.cancel();
      applyPose(c, pose, false);
      invalidate();
    };
    cameraHandle.onRest = (cb) => {
      c.addEventListener("rest", cb);
      return () => c.removeEventListener("rest", cb);
    };
    cameraHandle.ready = true;
    invalidate();
    // Solo al montar: un cambio de tamaño posterior no debe arrebatar la cámara al usuario.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invalidate]);

  return (
    <CameraControls
      ref={ref}
      makeDefault
      minDistance={2.2}
      maxDistance={MAX_DISTANCE}
      minPolarAngle={8 * DEG}
      maxPolarAngle={165 * DEG}
      smoothTime={reduced ? 0 : 0.32}
      draggingSmoothTime={reduced ? 0 : 0.14}
      dollySpeed={0.6}
      truckSpeed={0}
    />
  );
}
