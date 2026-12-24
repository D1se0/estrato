import { useEffect, useRef } from "react";
import { KEYSTROKE } from "../devices/laptop/flows";
import { useExplore } from "../store/explore";

/** «¿Qué pasa cuando pulso una tecla?»: narración en seis etapas, de la tecla a la pantalla. */
export function KeystrokePanel() {
  const stage = useExplore((s) => s.keyStage);
  const setStage = useExplore((s) => s.setKeyStage);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (stage !== null) heading.current?.focus({ preventScroll: true });
  }, [stage]);
  if (stage === null) return null;
  const cur = KEYSTROKE.stages[stage]!;
  const last = KEYSTROKE.stages.length - 1;
  return (
    <aside className="glass panel pointer-events-auto" aria-labelledby="key-title">
      <div className="flex items-start justify-between gap-3">
        <p className="mono text-[11px] tracking-[0.12em] text-[color:var(--ink-soft)]">FLUJO · DE LA TECLA A LA PANTALLA</p>
        <button type="button" className="icon-btn" onClick={() => setStage(null)} aria-label="Cerrar el recorrido (Esc)">
          <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M3 3l8 8M11 3l-8 8" />
          </svg>
        </button>
      </div>
      <ol className="steps steps--6" aria-label="Etapas">
        {KEYSTROKE.stages.map((x, i) => (
          <li key={i}>
            <button
              type="button"
              className="steps__seg"
              data-done={i < stage || undefined}
              data-current={i === stage || undefined}
              aria-current={i === stage ? "step" : undefined}
              aria-label={`Etapa ${i + 1}: ${x.title}`}
              onClick={() => setStage(i)}
            />
          </li>
        ))}
      </ol>
      <p className="mono mt-4 text-[11px] tracking-[0.12em] text-[color:var(--ink-soft)]">
        {stage + 1} DE {KEYSTROKE.stages.length}
      </p>
      <h2 id="key-title" ref={heading} tabIndex={-1} className="mt-1 text-[22px] font-[620] leading-tight outline-none">
        {cur.title}
      </h2>
      <p className="mt-3 text-[15px] leading-[1.55]">{cur.text}</p>
      <div className="mt-5 flex items-center gap-2">
        <button type="button" className="seg seg--wide" disabled={stage === 0} onClick={() => setStage(stage - 1)} aria-keyshortcuts="ArrowLeft">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M8.5 3 4.5 7l4 4" />
          </svg>
          Anterior
        </button>
        <button
          type="button"
          className="seg seg--wide seg--primary"
          onClick={() => setStage(stage === last ? null : stage + 1)}
          aria-keyshortcuts="ArrowRight"
        >
          {stage === last ? "Terminar" : "Siguiente"}
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="m5.5 3 4 4-4 4" />
          </svg>
        </button>
      </div>
    </aside>
  );
}
