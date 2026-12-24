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
  setLid: (deg: number) => void;
  /** Ángulo actual de la tapa (grados), leído de la escena. */
  lid: () => number;
  freeze: () => void;
  redraw: () => void;
  meshes: () => { name: string; triangles: number; instances: number }[];
  /** Oculta los objetos cuyo nombre empieza por alguno de los prefijos (para inspeccionar el interior). */
  hide: (prefixes: string[]) => number;
  show: () => void;
  stats: () => { calls: number; triangles: number; geometries: number; textures: number; programs: number };
};

let camera: CameraControlsImpl | null = null;
let renderer: WebGLRenderer | null = null;
let invalidate: (() => void) | null = null;
let scene: import("three").Scene | null = null;

export const labEnabled =
  import.meta.env.DEV || (typeof location !== "undefined" && new URLSearchParams(location.search).has("lab"));

export function registerCamera(c: CameraControlsImpl) {
  camera = c;
}
export function registerRenderer(gl: WebGLRenderer, inv: () => void, sc?: import("three").Scene) {
  renderer = gl;
  scene = sc ?? null;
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
    setLid(deg) {
      useStudio.getState().setLid(deg, false);
      invalidate?.();
    },
    lid() {
      const g = scene?.getObjectByName("display.lid");
      return g ? Math.round((-g.rotation.x * 180) / Math.PI * 10) / 10 : NaN;
    },
    redraw() {
      invalidate?.();
    },
    freeze() {
      useStudio.setState({ reducedMotion: true });
      invalidate?.();
    },
    meshes() {
      const out: { name: string; triangles: number; instances: number }[] = [];
      scene?.traverse((o) => {
        const m = o as import("three").Mesh;
        if (!m.isMesh || !m.geometry) return;
        const g = m.geometry;
        const tris = (g.index ? g.index.count : g.getAttribute("position").count) / 3;
        const inst = (m as unknown as import("three").InstancedMesh).isInstancedMesh ? (m as unknown as import("three").InstancedMesh).count : 1;
        out.push({ name: m.name || m.parent?.name || "(sin nombre)", triangles: tris * inst, instances: inst });
      });
      return out.sort((a, b) => b.triangles - a.triangles).slice(0, 15);
    },
    hide(prefixes) {
      // Retirar piezas de la carcasa deja el interior a la vista: se activa su dibujo.
      useStudio.getState().setInterior(true);
      let n = 0;
      scene?.traverse((o) => {
        if (o.name && prefixes.some((p) => o.name === p || o.name.startsWith(p + "."))) {
          o.visible = false;
          n++;
        }
      });
      invalidate?.();
      return n;
    },
    show() {
      const gated = ["laptop.interior", "display.interior", "input.keyboard.mechanism"];
      const interior = useStudio.getState().interior;
      scene?.traverse((o) => {
        if (o.name) o.visible = gated.includes(o.name) ? interior : true;
      });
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
