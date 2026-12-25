import { create } from "zustand";
import { LAPTOP } from "../devices/laptop/dimensions";
import { renderHandle, screenGlow } from "../engine/runtime";
import { useExplore } from "../store/explore";
import { useStudio } from "../store/studio";

/**
 * Entrada (brief §7.1): las partículas dibujan el portátil, se condensan en sólido, la tapa se abre y
 * la pantalla se enciende; la interfaz aparece después. Dura 3,6 s, se salta con cualquier tecla, clic
 * o el botón, y se ve una vez por sesión. Sin entrada: movimiento reducido, enlace compartido con
 * estado, laboratorio de pruebas (?lab) o ?intro=0. ?intro=1 la fuerza (pruebas de la propia entrada);
 * ?intro=pausa la prepara sin arrancarla, para fotografiar cada momento con __lab.introStage(n).
 */
export type IntroPhase = "pending" | "playing" | "done";

const KEY = "estrato.intro";
const SHARED = ["pieza", "modo", "despiece", "camara"];

function initialPhase(): IntroPhase {
  if (typeof window === "undefined") return "done";
  const q = new URLSearchParams(location.search);
  if (q.get("intro") === "1" || q.get("intro") === "pausa") return "pending";
  if (q.get("intro") === "0" || q.has("lab")) return "done";
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return "done";
  if (SHARED.some((k) => q.has(k))) return "done";
  try {
    if (sessionStorage.getItem(KEY)) return "done";
  } catch {
    // Almacenamiento bloqueado: la entrada se ve cada vez, sin más consecuencias.
  }
  return "pending";
}

type BootState = {
  phase: IntroPhase;
  /** El bloque 3D ya se ha descargado y evaluado. */
  moduleLoaded: boolean;
};

export const useBoot = create<BootState>(() => ({ phase: initialPhase(), moduleLoaded: false }));

export const markModuleLoaded = () => useBoot.setState({ moduleLoaded: true });

/** Estado inicial de la entrada, antes de montar la escena: tapa cerrada, pantalla apagada, nube. */
export function prepareIntro() {
  if (useBoot.getState().phase !== "pending") return;
  useStudio.getState().setLid(0, false);
  useExplore.getState().setMode("constelacion");
  screenGlow.value = 0;
}

let timers: number[] = [];
let raf = 0;

function at(ms: number, fn: () => void) {
  timers.push(window.setTimeout(fn, ms));
}

/** Enciende la pantalla con una curva suave (arranque y parada lentos). */
function fadeScreen(ms: number) {
  const t0 = performance.now();
  const tick = () => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    screenGlow.value = k * k * (3 - 2 * k);
    renderHandle.invalidate();
    if (k < 1) raf = requestAnimationFrame(tick);
  };
  tick();
}

function finish(skipped: boolean) {
  timers.forEach(clearTimeout);
  timers = [];
  cancelAnimationFrame(raf);
  if (skipped) {
    useExplore.getState().setMode("solido");
    useStudio.getState().setLid(LAPTOP.hinge.rest, false);
  }
  screenGlow.value = 1;
  renderHandle.invalidate();
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    // Sin almacenamiento: se repetirá en la próxima visita.
  }
  useBoot.setState({ phase: "done" });
}

const paused = typeof location !== "undefined" && new URLSearchParams(location.search).get("intro") === "pausa";

/**
 * Momentos de la entrada, para capturas: 0 nube de partículas, 1 condensada en sólido con la tapa
 * cerrada, 2 tapa abierta con la pantalla apagada, 3 pantalla encendida.
 */
export function introStage(n: 0 | 1 | 2 | 3) {
  useExplore.getState().setMode(n === 0 ? "constelacion" : "solido");
  useStudio.getState().setLid(n >= 2 ? LAPTOP.hinge.rest : 0, false);
  screenGlow.value = n === 3 ? 1 : 0;
  renderHandle.invalidate();
}

/** Arranca la secuencia con la escena lista. */
export function playIntro() {
  if (useBoot.getState().phase !== "pending" || paused) return;
  useBoot.setState({ phase: "playing" });
  at(1400, () => useExplore.getState().setMode("solido"));
  at(2000, () => useStudio.getState().setLid(LAPTOP.hinge.rest, true));
  at(2700, () => fadeScreen(700));
  at(3600, () => finish(false));
}

export function skipIntro() {
  if (useBoot.getState().phase === "done") return;
  finish(true);
}
