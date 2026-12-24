import { useEffect } from "react";
import { PART_BY_ID } from "../devices/laptop/catalog";
import { useExplore, VIEW_MODES } from "../store/explore";

/** Esc vuelve un nivel: aislamiento → pieza padre → nada seleccionado → modo sólido. */
export function goBack() {
  const s = useExplore.getState();
  if (s.workshop) return s.exitWorkshop();
  if (s.keyStage !== null) return s.setKeyStage(null);
  if (s.flows.length) return s.flows.forEach((f) => s.toggleFlow(f));
  if (s.isolated) return s.setIsolated(false);
  if (s.selected) {
    const parent = PART_BY_ID.get(s.selected)?.parentId;
    return s.select(parent && parent !== "laptop" ? parent : null);
  }
  if (s.mode !== "solido") return s.setMode("solido");
}

/** Atajos: 1–4 modos, E despiece, T taller (← → pasos, espacio reproduce), Esc atrás. No actúan mientras se escribe en un campo. */
export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) {
        if (e.key !== "Escape") return;
      }
      const s = useExplore.getState();
      if (s.workshop) {
        // En el taller: ← → recorren los pasos en el sentido elegido, espacio reproduce o pausa.
        const fwd = s.direction;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          const n = s.step + (e.key === "ArrowRight" ? fwd : -fwd);
          if (n >= 0 && n <= 13) s.setStep(n);
          e.preventDefault();
          return;
        }
        if (e.key === " " && !(t && t.tagName === "BUTTON")) {
          s.setPlaying(!s.playing);
          e.preventDefault();
          return;
        }
      }
      if (s.keyStage !== null && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        const n = s.keyStage + (e.key === "ArrowRight" ? 1 : -1);
        if (n >= 0 && n <= 5) s.setKeyStage(n);
        e.preventDefault();
        return;
      }
      if (e.key === "f" || e.key === "F") {
        // F enciende o apaga la capa de datos; el resto, desde el menú.
        s.toggleFlow("datos");
      } else if (e.key === "t" || e.key === "T") {
        if (s.workshop) s.exitWorkshop();
        else s.enterWorkshop();
      } else if (s.workshop && (/^[1-4]$/.test(e.key) || e.key === "e" || e.key === "E")) {
        return;
      } else if (/^[1-4]$/.test(e.key)) {
        s.setMode(VIEW_MODES[Number(e.key) - 1]!);
      } else if (e.key === "e" || e.key === "E") {
        s.setExplode(s.explode > 0 ? 0 : 1);
      } else if (e.key === "Escape") {
        goBack();
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
