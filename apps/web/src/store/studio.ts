import { create } from "zustand";

export type Ambient = "clara" | "profunda";

type StudioState = {
  ambient: Ambient;
  reducedMotion: boolean;
  sceneReady: boolean;
  /** Apertura objetivo de la tapa, en grados (0 cerrada). La escena la anima. */
  lidAngle: number;
  /** Si es false, el cambio de tapa es inmediato (pruebas y movimiento reducido). */
  lidAnimate: boolean;
  setLid: (deg: number, animate?: boolean) => void;
  /**
   * El interior solo se dibuja cuando algo lo deja a la vista (despiece, rayos X, carcasa retirada).
   * Con el equipo montado está oculto por completo y dibujarlo sería trabajo perdido.
   */
  interior: boolean;
  setInterior: (v: boolean) => void;
  setAmbient: (a: Ambient) => void;
  toggleAmbient: () => void;
  setSceneReady: (v: boolean) => void;
};

const prefersReduced =
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

export const useStudio = create<StudioState>((set) => ({
  ambient: "clara",
  reducedMotion: prefersReduced,
  sceneReady: false,
  lidAngle: 110,
  lidAnimate: true,
  setLid: (lidAngle, animate = true) => set({ lidAngle, lidAnimate: animate }),
  interior: false,
  setInterior: (interior) => set({ interior }),
  setAmbient: (ambient) => set({ ambient }),
  toggleAmbient: () => set((s) => ({ ambient: s.ambient === "clara" ? "profunda" : "clara" })),
  setSceneReady: (sceneReady) => set({ sceneReady }),
}));
