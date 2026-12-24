import { useEffect, useRef } from "react";
import { STEPS } from "../devices/laptop/steps";
import { useExplore } from "../store/explore";
import { useContent } from "../i18n/locale";
import { useUI } from "../i18n/ui";
import { ChevronIcon, CloseIcon } from "./icons";

/**
 * Paso que la tarjeta describe. Desmontando: el último que se ha hecho (o el primero, antes de
 * empezar). Montando: el siguiente que se va a deshacer.
 */
export function activeStep(step: number, direction: 1 | -1) {
  const n = direction > 0 ? Math.max(1, Math.ceil(step)) : Math.min(STEPS.length, Math.floor(step) + 1);
  return STEPS[n - 1]!;
}

/** Siguiente paso objetivo en el sentido elegido (null si ya no hay más). */
export function nextTarget(step: number, direction: 1 | -1) {
  const n = step + direction;
  return n < 0 || n > STEPS.length ? null : n;
}

/** Reproducción automática: avanza un paso cada vez que el anterior termina, con una pausa para leer. */
function useAutoplay() {
  const playing = useExplore((s) => s.playing);
  const moving = useExplore((s) => s.moving);
  const step = useExplore((s) => s.step);
  const direction = useExplore((s) => s.direction);
  useEffect(() => {
    if (!playing || moving) return;
    const next = nextTarget(step, direction);
    if (next === null) {
      useExplore.getState().setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => useExplore.getState().setStep(next), step === 0 || step === STEPS.length ? 300 : 1400);
    return () => window.clearTimeout(id);
  }, [playing, moving, step, direction]);
}

/** Taller guiado: tarjeta del paso, progreso y controles. Sustituye al panel de pieza. */
export function WorkshopPanel() {
  const t = useUI();
  const content = useContent();
  const workshop = useExplore((s) => s.workshop);
  const step = useExplore((s) => s.step);
  const direction = useExplore((s) => s.direction);
  const playing = useExplore((s) => s.playing);
  const s = useExplore.getState();
  const heading = useRef<HTMLHeadingElement>(null);
  useAutoplay();

  useEffect(() => {
    if (workshop) heading.current?.focus({ preventScroll: true });
  }, [workshop]);

  if (!workshop || !content) return null;
  const cur = activeStep(step, direction);
  const text = content.steps[cur.n - 1]!;
  const assembling = direction < 0;
  const done = assembling ? step === 0 : step === STEPS.length;
  const prev = nextTarget(step, assembling ? 1 : -1);
  const next = nextTarget(step, direction);
  const pending = !assembling && step === 0;
  const startLabel = assembling ? t.workshop.assembleBtn : step === 0 ? t.workshop.start : t.workshop.following;

  return (
    <aside className="glass panel workshop pointer-events-auto" aria-labelledby="step-title">
      <div className="flex items-center justify-between gap-3">
        <div role="group" aria-label={t.workshop.direction} className="flex gap-1">
          <button type="button" className="seg seg--sm" aria-pressed={!assembling} onClick={() => s.setDirection(1)}>
            {t.workshop.disassembly}
          </button>
          <button type="button" className="seg seg--sm" aria-pressed={assembling} onClick={() => s.setDirection(-1)} disabled={step === 0}>
            {t.workshop.assembly}
          </button>
        </div>
        <button type="button" className="icon-btn" onClick={() => s.exitWorkshop()} aria-label={t.workshop.exit}>
          <CloseIcon />
        </button>
      </div>

      <ol className="steps" aria-label={t.workshop.progress}>
        {STEPS.map((x) => (
          <li key={x.n}>
            <button
              type="button"
              className="steps__seg"
              data-done={x.n <= step || undefined}
              data-current={x.n === cur.n || undefined}
              aria-label={t.workshop.goTo(x.n, content.steps[x.n - 1]!.title)}
              aria-current={x.n === cur.n ? "step" : undefined}
              onClick={() => s.setStep(x.n)}
            />
          </li>
        ))}
      </ol>

      <p className="mono mt-4 text-[11px] tracking-[0.12em] text-[color:var(--ink-soft)]">
        {t.workshop.counter(cur.n, STEPS.length, assembling)}
        {pending ? t.workshop.next : ""}
      </p>
      <h2 id="step-title" ref={heading} tabIndex={-1} className="mt-1 text-[22px] font-[620] leading-tight outline-none">
        {assembling ? text.assemble : text.title}
      </h2>
      <p className="mt-3 text-[15px] leading-[1.5] text-[color:var(--ink-soft)]">
        {assembling ? text.assembleAction : text.action}
      </p>

      <dl className="facts">
        <div>
          <dt>{t.workshop.tool}</dt>
          <dd>{text.tool}</dd>
        </div>
        <div>
          <dt>{t.workshop.risk}</dt>
          <dd>
            <span className={`chip chip--risk chip--${cur.risk}`}>{t.workshop.riskLevels[cur.risk]}</span>
            <span className="mt-1 block text-[12px] leading-snug text-[color:var(--ink-soft)]">{text.riskNote}</span>
          </dd>
        </div>
      </dl>
      <section className="mt-4">
        <h3 className="section-title">{t.workshop.why}</h3>
        <p className="text-[14px] leading-[1.5]">{text.why}</p>
      </section>
      {text.warning ? (
        <p className="warning mt-4" role="note">
          {text.warning}
        </p>
      ) : null}

      <div className="mt-5 flex items-center gap-2">
        <button type="button" className="seg seg--wide" onClick={() => prev !== null && s.setStep(prev)} disabled={prev === null} aria-keyshortcuts="ArrowLeft">
          <ChevronIcon dir="left" />
          {t.workshop.prev}
        </button>
        <button
          type="button"
          className="seg"
          aria-pressed={playing}
          onClick={() => s.setPlaying(!playing)}
          disabled={done && !playing}
          aria-label={playing ? t.workshop.pause : t.workshop.play}
          aria-keyshortcuts="Space"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
            {playing ? <path d="M4 3h2v8H4zM8 3h2v8H8z" /> : <path d="M4.5 2.8v8.4L11 7z" />}
          </svg>
        </button>
        <button type="button" className="seg seg--wide seg--primary" onClick={() => next !== null && s.setStep(next)} disabled={next === null} aria-keyshortcuts="ArrowRight">
          {startLabel}
          <ChevronIcon />
        </button>
      </div>
      <p className="note mt-3">
        {t.workshop.disclaimer}
      </p>
    </aside>
  );
}
