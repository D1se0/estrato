import { create } from "zustand";

export type Ambient = "clara" | "profunda";

type StudioState = {
  ambient: Ambient;
  reducedMotion: boolean;
  sceneReady: boolean;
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
  setAmbient: (ambient) => set({ ambient }),
  toggleAmbient: () => set((s) => ({ ambient: s.ambient === "clara" ? "profunda" : "clara" })),
  setSceneReady: (sceneReady) => set({ sceneReady }),
}));
