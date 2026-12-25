import { create } from "zustand";

/**
 * Calidad adaptativa (brief §12). Escalones, en el orden en que se sacrifican:
 * 0 completa · 1 DPR 1 · 2 sin oclusión ambiental · 3 sin partículas · 4 sin sombras.
 * Solo baja, nunca sube: así no oscila entre niveles. ?calidad=n lo fija (pruebas y comparaciones);
 * con ?lab queda fijo en 0 para que las capturas sean deterministas.
 */
export type QualityLevel = 0 | 1 | 2 | 3 | 4;

const params = typeof location !== "undefined" ? new URLSearchParams(location.search) : new URLSearchParams();
const forced = params.get("calidad");
const fixedLevel = forced !== null && /^[0-4]$/.test(forced) ? (Number(forced) as QualityLevel) : params.has("lab") ? 0 : null;

type QualityState = {
  level: QualityLevel;
  /** El nivel no se adapta (forzado por URL o laboratorio). */
  fixed: boolean;
  /** Última media medida, en fotogramas por segundo (0 si aún no hay medida). */
  fps: number;
  lower: (fps: number) => void;
};

export const useQuality = create<QualityState>((set) => ({
  level: fixedLevel ?? 0,
  fixed: fixedLevel !== null,
  fps: 0,
  lower: (fps) => set((s) => (s.fixed || s.level >= 4 ? { fps } : { fps, level: (s.level + 1) as QualityLevel })),
}));

/** Pantalla táctil: DPR máximo 1,5 y objetivo de 30 fps (brief §12). */
export const coarsePointer = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches === true;
export const MAX_DPR = coarsePointer ? 1.5 : 2;
export const TARGET_FPS = coarsePointer ? 30 : 60;
