import { create } from "zustand";

/** Modos de visión (sección 7.4). */
export type ViewMode = "solido" | "rayosx" | "constelacion" | "corte";
export const VIEW_MODES: ViewMode[] = ["solido", "rayosx", "constelacion", "corte"];

type ExploreState = {
  /** Despiece objetivo, 0–1. El valor dibujado lo amortigua el motor por fotograma (sin setState). */
  explode: number;
  /** Si el cambio debe ser inmediato (laboratorio, movimiento reducido). */
  explodeInstant: boolean;
  /** true mientras el despiece dibujado no es cero (lo fija el motor al cruzar el cero, no por fotograma). */
  exploded: boolean;
  /** true mientras el despiece dibujado se mueve (lo fija el motor al empezar y al parar). */
  moving: boolean;
  mode: ViewMode;
  /** Pieza seleccionada (null = el equipo completo). */
  selected: string | null;
  hovered: string | null;
  isolated: boolean;
  /** Posición del plano de corte, 0–1 a lo ancho del equipo. */
  cut: number;
  /** Medidas de la pieza seleccionada (mm: ancho, fondo, alto), tomadas de la escena con todo quieto. */
  size: [number, number, number] | null;
  setExplode: (v: number, instant?: boolean) => void;
  setExploded: (v: boolean) => void;
  setMode: (m: ViewMode) => void;
  select: (id: string | null) => void;
  hover: (id: string | null) => void;
  setIsolated: (v: boolean) => void;
  setCut: (v: number) => void;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const useExplore = create<ExploreState>((set) => ({
  explode: 0,
  explodeInstant: false,
  exploded: false,
  moving: false,
  mode: "solido",
  selected: null,
  hovered: null,
  isolated: false,
  cut: 0.62,
  size: null,
  setExplode: (v, instant = false) => set({ explode: clamp01(v), explodeInstant: instant }),
  setExploded: (exploded) => set({ exploded }),
  setMode: (mode) => set({ mode }),
  // La pieza bajo el puntero depende de la selección (se baja un nivel): se recalcula al mover.
  select: (selected) => set((s) => ({ selected, hovered: null, size: s.selected === selected ? s.size : null, isolated: selected ? s.isolated && s.selected === selected : false })),
  hover: (hovered) => set({ hovered }),
  setIsolated: (isolated) => set({ isolated }),
  setCut: (cut) => set({ cut: clamp01(cut) }),
}));
