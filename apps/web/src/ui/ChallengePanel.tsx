import { useEffect, useRef } from "react";
import { chainOf, PART_BY_ID } from "../devices/laptop/catalog";
import { useContent } from "../i18n/locale";
import { useUI } from "../i18n/ui";
import { useExplore } from "../store/explore";
import { ORDER_STEPS, useLearn } from "../store/learn";
import { ChevronIcon, CloseIcon } from "./icons";

/** «Encuentra la pieza que…»: la respuesta es la pieza que se elige en la escena, el árbol o el buscador. */
function FindChallenge() {
  const t = useUI();
  const content = useContent();
  const c = useLearn((s) => s.challenge);
  const selected = useExplore((s) => s.selected);
  const heading = useRef<HTMLHeadingElement>(null);
  const list = content?.challenges.find ?? [];
  const index = c?.kind === "find" ? c.index % Math.max(1, list.length) : 0;
  const item = list[index];

  useEffect(() => heading.current?.focus({ preventScroll: true }), [index]);
  // Cada selección nueva es un intento. La cadena de selección (placa → CPU) también cuenta:
  // se acepta si la respuesta es la pieza elegida.
  useEffect(() => {
    if (!selected || !item) return;
    // Un antepasado de la respuesta es el camino hacia ella (un clic baja un nivel), no un fallo.
    if (selected !== item.answer && chainOf(item.answer).some((p) => p.id === selected)) return;
    useLearn.getState().answer(selected, item.answer);
  }, [selected, item]);

  if (c?.kind !== "find" || !item || !content) return null;
  const name = (id: string) => content.parts[PART_BY_ID.get(id)?.contentKey ?? id]?.name ?? id;
  const done = c.result !== "pending";
  return (
    <>
      <p className="mono mt-1 text-[11px] tracking-[0.12em] text-[color:var(--ink-soft)]">
        {t.learn.challenge} · {t.learn.counter(index + 1, list.length)}
      </p>
      <h2 id="challenge-title" ref={heading} tabIndex={-1} className="mt-1 text-[22px] font-[620] leading-tight outline-none">
        {item.prompt}
      </h2>
      {!done ? <p className="mt-3 text-[15px] leading-[1.5] text-[color:var(--ink-soft)]">{t.learn.hint}</p> : null}
      <div aria-live="polite">
        {c.wrong && !done ? (
          <p className="verdict verdict--bad mt-4">
            <strong>{t.learn.wrong(name(c.wrong))}.</strong> {t.learn.tryAgain}
          </p>
        ) : null}
        {done ? (
          <div className={`verdict ${c.result === "ok" ? "verdict--ok" : ""} mt-4`}>
            <p>
              <strong>{c.result === "ok" ? t.learn.correct : name(item.answer)}.</strong> {item.why}
            </p>
          </div>
        ) : null}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {!done ? (
          <button type="button" className="seg seg--wide" onClick={() => useLearn.getState().reveal()}>
            {t.learn.reveal}
          </button>
        ) : (
          <button type="button" className="seg seg--wide" onClick={() => useExplore.getState().select(item.answer)} disabled={selected === item.answer}>
            {t.learn.seePart}
          </button>
        )}
        <button
          type="button"
          className="seg seg--wide seg--primary"
          onClick={() => {
            useExplore.getState().select(null);
            useLearn.getState().startFind();
          }}
        >
          {t.learn.next}
          <ChevronIcon />
        </button>
      </div>
    </>
  );
}

/** «Ordena el desmontaje»: lista reordenable con botones (sin arrastrar), comprobación razonada. */
function OrderChallenge() {
  const t = useUI();
  const content = useContent();
  const c = useLearn((s) => s.challenge);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  if (c?.kind !== "order" || !content) return null;
  const title = (n: number) => content.steps[n - 1]!.title;
  const wrong = c.items.filter((n, i) => ORDER_STEPS[i] !== n).length;
  const move = (from: number, to: number) => {
    useLearn.getState().move(from, to);
    // El foco sigue al paso que se mueve.
    requestAnimationFrame(() => document.getElementById(`order-${c.items[from]}-${to < from ? "up" : "down"}`)?.focus());
  };
  return (
    <>
      <p className="mono mt-1 text-[11px] tracking-[0.12em] text-[color:var(--ink-soft)]">{t.learn.challenge}</p>
      <h2 id="challenge-title" ref={heading} tabIndex={-1} className="mt-1 text-[22px] font-[620] leading-tight outline-none">
        {content.challenges.order.prompt}
      </h2>
      <ol className="order mt-4">
        {c.items.map((n, i) => {
          const ok = ORDER_STEPS[i] === n;
          return (
            <li key={n} className="order__item" data-state={c.checked ? (ok ? "ok" : "bad") : undefined}>
              <span className="mono order__pos" aria-hidden="true">
                {i + 1}
              </span>
              <span className="flex-1 text-[14px] leading-snug">
                {title(n)}
                {c.checked && !ok ? (
                  <span className="mono mt-0.5 block text-[11px] text-[color:var(--ink-soft)]">{t.learn.correctPosition(ORDER_STEPS.indexOf(n) + 1)}</span>
                ) : null}
              </span>
              <span className="flex gap-1">
                <button type="button" id={`order-${n}-up`} className="icon-btn" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`${t.learn.position(i + 1)}. ${t.learn.moveUp(title(n))}`}>
                  <ChevronIcon dir="up" />
                </button>
                <button type="button" id={`order-${n}-down`} className="icon-btn" disabled={i === c.items.length - 1} onClick={() => move(i, i + 1)} aria-label={`${t.learn.position(i + 1)}. ${t.learn.moveDown(title(n))}`}>
                  <ChevronIcon dir="down" />
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      <div aria-live="polite">
        {c.checked ? (
          <div className={`verdict ${wrong === 0 ? "verdict--ok" : "verdict--bad"} mt-4`}>
            <p>
              <strong>{wrong === 0 ? t.learn.orderOk : t.learn.orderBad(wrong)}.</strong> {content.challenges.order.why}
            </p>
          </div>
        ) : null}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button type="button" className="seg seg--wide" onClick={() => useLearn.getState().startOrder()}>
          {t.learn.shuffle}
        </button>
        <button type="button" className="seg seg--wide seg--primary" onClick={() => useLearn.getState().check()}>
          {t.learn.check}
        </button>
      </div>
    </>
  );
}

export function ChallengePanel() {
  const t = useUI();
  const c = useLearn((s) => s.challenge);
  if (!c) return null;
  return (
    <aside className="glass panel pointer-events-auto" aria-labelledby="challenge-title">
      <div className="flex items-center justify-between gap-3">
        <p className="mono text-[11px] tracking-[0.12em] text-[color:var(--ink-soft)]">{c.kind === "find" ? t.learn.find.toUpperCase() : t.learn.order.toUpperCase()}</p>
        <button type="button" className="icon-btn" onClick={() => useLearn.getState().close()} aria-label={t.learn.close}>
          <CloseIcon />
        </button>
      </div>
      {c.kind === "find" ? <FindChallenge /> : <OrderChallenge />}
    </aside>
  );
}
