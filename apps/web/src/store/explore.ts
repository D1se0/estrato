import { create } from "zustand";
import { type Difficulty, PART_BY_ID } from "../devices/laptop/catalog";
import type { System } from "../devices/laptop/registry";

/** Filtros del catálogo de piezas (sección 7.7). Vacío = sin filtro. */
export type PartFilter = { systems: System[]; difficulty: Difficulty | null; upgradeable: boolean };
export const NO_FILTER: PartFilter = { systems: [], difficulty: null, upgradeable: false };
export const filterActive = (f: PartFilter) => f.systems.length > 0 || f.difficulty !== null || f.upgradeable;

/** Flujos activables (sección 7.6); la tecla narrada va aparte, con su etapa. */
export type FlowId = "datos" | "energia" | "calor";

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
  /** Taller guiado (sección 7.5): activo, paso objetivo 0–13 y sentido. */
  workshop: boolean;
  step: number;
  stepInstant: boolean;
  /** 1 = desmontaje, −1 = montaje. */
  direction: 1 | -1;
  playing: boolean;
  /** Objetos de escena resaltados por el paso en curso. */
  focus: string[];
  flows: FlowId[];
  /** Etapa de «¿Qué pasa cuando pulso una tecla?» (0–5), o null si no está activa. */
  keyStage: number | null;
  filter: PartFilter;
  setFilter: (f: Partial<PartFilter>) => void;
  setExplode: (v: number, instant?: boolean) => void;
  toggleFlow: (id: FlowId) => void;
  setKeyStage: (n: number | null) => void;
  enterWorkshop: () => void;
  exitWorkshop: () => void;
  setStep: (n: number, instant?: boolean) => void;
  setDirection: (d: 1 | -1) => void;
  setPlaying: (v: boolean) => void;
  setFocus: (names: string[]) => void;
  setExploded: (v: boolean) => void;
  setMode: (m: ViewMode) => void;
  select: (id: string | null) => void;
  /** Vista parcial de la pieza elegida (los puertos, lado a lado), o null para la pieza entera. */
  partView: string | null;
  setPartView: (v: string | null) => void;
  hover: (id: string | null) => void;
  setIsolated: (v: boolean) => void;
  setCut: (v: number) => void;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const NO_FLOWS = { flows: [] as FlowId[], keyStage: null };
/** Vista de los flujos: montado, rayos X, sin selección ni taller. */
const FLOW_VIEW = { mode: "rayosx" as ViewMode, explode: 0, explodeInstant: false, workshop: false, step: 0, stepInstant: true, playing: false, focus: [] as string[], selected: null, hovered: null, isolated: false, size: null };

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
  workshop: false,
  partView: null,
  setPartView: (partView) => set({ partView }),
  step: 0,
  stepInstant: false,
  direction: 1,
  playing: false,
  focus: [],
  flows: [],
  keyStage: null,
  filter: NO_FILTER,
  setFilter: (f) => set((s) => ({ filter: { ...s.filter, ...f } })),
  // Los flujos se ven con el equipo montado y en rayos X; despiezar o cambiar de modo los apaga.
  setExplode: (v, instant = false) => set((s) => ({ explode: clamp01(v), explodeInstant: instant, ...(v > 0 && (s.flows.length || s.keyStage !== null) ? NO_FLOWS : {}) })),
  toggleFlow: (id) =>
    set((s) => {
      const flows = s.flows.includes(id) ? s.flows.filter((f) => f !== id) : [...s.flows, id];
      return flows.length ? { ...FLOW_VIEW, flows } : { flows };
    }),
  setKeyStage: (keyStage) => set(keyStage === null ? { keyStage } : { ...FLOW_VIEW, keyStage: Math.max(0, Math.min(5, keyStage)) }),
  // El taller parte del equipo montado y en sólido: es un recorrido propio, no se mezcla con el despiece.
  enterWorkshop: () => set({ ...NO_FLOWS, workshop: true, step: 0, stepInstant: false, direction: 1, playing: false, mode: "solido", explode: 0, explodeInstant: false, selected: null, hovered: null, isolated: false, size: null }),
  exitWorkshop: () => set({ workshop: false, step: 0, stepInstant: true, playing: false, focus: [] }),
  setStep: (n, instant = false) => set({ step: Math.round(Math.min(13, Math.max(0, n))), stepInstant: instant }),
  setDirection: (direction) => set({ direction, playing: false }),
  setPlaying: (playing) => set({ playing }),
  setFocus: (focus) => set({ focus }),
  setExploded: (exploded) => set({ exploded }),
  setMode: (mode) => set((s) => ({ mode, ...(mode !== "rayosx" && (s.flows.length || s.keyStage !== null) ? NO_FLOWS : {}) })),
  // La pieza bajo el puntero depende de la selección (se baja un nivel): se recalcula al mover.
  select: (selected) => set((s) => ({ selected, partView: s.selected === selected ? s.partView : (selected && PART_BY_ID.get(selected)?.views?.[0]?.id) || null, hovered: null, size: s.selected === selected ? s.size : null, isolated: selected ? s.isolated && s.selected === selected : false })),
  hover: (hovered) => set({ hovered }),
  setIsolated: (isolated) => set({ isolated }),
  setCut: (cut) => set({ cut: clamp01(cut) }),
}));
