import { useEffect, useRef } from "react";
import { KEYSTROKE } from "../devices/laptop/flows";
import { useExplore } from "../store/explore";
import { useContent } from "../i18n/locale";
import { useUI } from "../i18n/ui";
import { ChevronIcon, CloseIcon } from "./icons";

/** «¿Qué pasa cuando pulso una tecla?»: narración en seis etapas, de la tecla a la pantalla. */
export function KeystrokePanel() {
  const t = useUI();
  const content = useContent();
  const stage = useExplore((s) => s.keyStage);
  const setStage = useExplore((s) => s.setKeyStage);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (stage !== null) heading.current?.focus({ preventScroll: true });
  }, [stage]);
  if (stage === null || !content) return null;
  const text = content.keystroke.stages;
  const cur = text[stage]!;
  const last = KEYSTROKE.stages.length - 1;
  return (
    <aside className="glass panel pointer-events-auto" aria-labelledby="key-title">
      <div className="flex items-start justify-between gap-3">
        <p className="mono text-[11px] tracking-[0.12em] text-[color:var(--ink-soft)]">{t.keystroke.header}</p>
        <button type="button" className="icon-btn" onClick={() => setStage(null)} aria-label={t.keystroke.close}>
          <CloseIcon />
        </button>
      </div>
      <ol className="steps steps--6" aria-label={t.keystroke.stages}>
        {KEYSTROKE.stages.map((x, i) => (
          <li key={i}>
            <button
              type="button"
              className="steps__seg"
              data-done={i < stage || undefined}
              data-current={i === stage || undefined}
              aria-current={i === stage ? "step" : undefined}
              aria-label={t.keystroke.stage(i + 1, text[i]!.title)}
              onClick={() => setStage(i)}
            />
          </li>
        ))}
      </ol>
      <p className="mono mt-4 text-[11px] tracking-[0.12em] text-[color:var(--ink-soft)]">
        {t.keystroke.counter(stage + 1, KEYSTROKE.stages.length)}
      </p>
      <h2 id="key-title" ref={heading} tabIndex={-1} className="mt-1 text-[22px] font-[620] leading-tight outline-none">
        {cur.title}
      </h2>
      <p className="mt-3 text-[15px] leading-[1.55]">{cur.text}</p>
      <div className="mt-5 flex items-center gap-2">
        <button type="button" className="seg seg--wide" disabled={stage === 0} onClick={() => setStage(stage - 1)} aria-keyshortcuts="ArrowLeft">
          <ChevronIcon dir="left" />
          {t.keystroke.prev}
        </button>
        <button
          type="button"
          className="seg seg--wide seg--primary"
          onClick={() => setStage(stage === last ? null : stage + 1)}
          aria-keyshortcuts="ArrowRight"
        >
          {stage === last ? t.keystroke.finish : t.keystroke.next}
          <ChevronIcon />
        </button>
      </div>
    </aside>
  );
}
