import type CameraControlsImpl from "camera-controls";
import type { WebGLRenderer } from "three";
import type { CameraPose } from "./CameraRig";
import { applyPose } from "./CameraRig";
import { useStudio, type Ambient } from "../store/studio";

/**
 * Puerta de pruebas `window.__lab`. Solo en desarrollo y pruebas (import.meta.env.DEV o ?lab).
 * Las funciones de despiece, selección, modos y pasos se conectan en las fases 4 y 5.
 */
type Lab = {
  ready: boolean;
  setCamera: (pose: CameraPose) => void;
  setAmbient: (a: Ambient) => void;
  freeze: () => void;
  stats: () => { calls: number; triangles: number; geometries: number; textures: number; programs: number };
};

let camera: CameraControlsImpl | null = null;
let renderer: WebGLRenderer | null = null;
let invalidate: (() => void) | null = null;

export const labEnabled =
  import.meta.env.DEV || (typeof location !== "undefined" && new URLSearchParams(location.search).has("lab"));

export function registerCamera(c: CameraControlsImpl) {
  camera = c;
}
export function registerRenderer(gl: WebGLRenderer, inv: () => void) {
  renderer = gl;
  invalidate = inv;
}

export function installLab() {
  if (!labEnabled || typeof window === "undefined") return;
  const lab: Lab = {
    ready: false,
    setCamera(pose) {
      if (camera) applyPose(camera, pose, false);
      invalidate?.();
    },
    setAmbient(a) {
      useStudio.getState().setAmbient(a);
      invalidate?.();
    },
    freeze() {
      useStudio.setState({ reducedMotion: true });
      invalidate?.();
    },
    stats() {
      const i = renderer?.info;
      return {
        calls: i?.render.calls ?? 0,
        triangles: i?.render.triangles ?? 0,
        geometries: i?.memory.geometries ?? 0,
        textures: i?.memory.textures ?? 0,
        programs: i?.programs?.length ?? 0,
      };
    },
  };
  (window as unknown as { __lab: Lab }).__lab = lab;
}

export function markLabReady() {
  const w = window as unknown as { __lab?: Lab };
  if (w.__lab) w.__lab.ready = true;
}
