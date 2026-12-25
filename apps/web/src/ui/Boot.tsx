import { useEffect } from "react";
import { skipIntro, useBoot } from "../app/intro";
import { useContent } from "../i18n/locale";
import { useUI } from "../i18n/ui";
import { useStudio } from "../store/studio";

/**
 * Pantalla de arranque. El progreso es real: cada tramo se completa cuando termina su tarea
 * (bloque 3D descargado, textos cargados, escena montada), con un peso aproximado a su duración.
 * Durante la entrada solo queda el botón para saltarla; cualquier tecla o clic también la salta.
 */
export function Boot() {
  const t = useUI();
  const moduleLoaded = useBoot((s) => s.moduleLoaded);
  const phase = useBoot((s) => s.phase);
  const content = useContent();
  const ready = useStudio((s) => s.sceneReady);
  const lost = useStudio((s) => s.glLost);
  const loading = !ready || !content;

  useEffect(() => {
    if (phase === "done") return;
    const skip = (e: Event) => {
      if (e instanceof KeyboardEvent && (e.ctrlKey || e.metaKey || e.altKey || e.key === "Tab")) return;
      skipIntro();
    };
    window.addEventListener("keydown", skip);
    window.addEventListener("pointerdown", skip);
    return () => {
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
    };
  }, [phase]);

  if (loading) {
    const done = [moduleLoaded, Boolean(content), ready];
    const weights = [0.6, 0.1, 0.3];
    const pct = Math.round(done.reduce((a, d, i) => a + (d ? weights[i]! : 0), 0) * 100);
    const step = done.findIndex((d) => !d);
    return (
      <div className="boot" role="status" aria-live="polite">
        <div className="boot__inner">
          <p className="boot__brand" aria-hidden="true">ESTRATO</p>
          <p className="mono boot__label">{lost ? t.app.glLost : t.app.loadingSteps[Math.max(0, step)]}</p>
          <div className="boot__bar" role="progressbar" aria-label={t.app.loading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={t.app.loadingProgress(pct)}>
            <span style={{ transform: `scaleX(${Math.max(0.02, pct / 100)})` }} />
          </div>
        </div>
      </div>
    );
  }
  if (phase === "done") return null;
  return (
    <div className="boot-skip">
      <button type="button" className="seg seg--wide" onClick={skipIntro}>
        {t.app.skipIntro}
      </button>
    </div>
  );
}
