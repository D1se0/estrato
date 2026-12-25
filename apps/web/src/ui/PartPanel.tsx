import { useEffect, useRef } from "react";
import type { ReadingLevel } from "@estrato/content";
import { chainOf, difficultyOf, PART_BY_ID, PARTS } from "../devices/laptop/catalog";
import { useContent, useLocale } from "../i18n/locale";
import { numberLocale, useUI } from "../i18n/ui";
import { useExplore } from "../store/explore";
import { CloseIcon } from "./icons";

const LEVELS: ReadingLevel[] = ["basico", "intermedio", "tecnico"];

/** Selector de nivel de lectura: grupo de radio con flechas, como pide el patrón ARIA. */
export function LevelSwitch({ id }: { id: string }) {
  const t = useUI();
  const level = useLocale((s) => s.level);
  const setLevel = useLocale((s) => s.setLevel);
  const onKey = (e: React.KeyboardEvent) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    const next = LEVELS[(LEVELS.indexOf(level) + d + LEVELS.length) % LEVELS.length]!;
    setLevel(next);
    document.getElementById(`${id}-${next}`)?.focus();
  };
  return (
    // El foco lo llevan los radios (tabindex itinerante), no el grupo.
    // oxlint-disable-next-line jsx-a11y/interactive-supports-focus
    <div role="radiogroup" aria-label={t.part.level} className="levels" onKeyDown={onKey}>
      {LEVELS.map((l) => (
        <button
          key={l}
          id={`${id}-${l}`}
          type="button"
          role="radio"
          aria-checked={level === l}
          tabIndex={level === l ? 0 : -1}
          className="levels__opt"
          onClick={() => setLevel(l)}
        >
          {t.levels[l]}
        </button>
      ))}
    </div>
  );
}

/** Panel de la pieza seleccionada: solo existe mientras hay selección. */
export function PartPanel() {
  const t = useUI();
  const content = useContent();
  const locale = useLocale((s) => s.locale);
  const level = useLocale((s) => s.level);
  const selected = useExplore((s) => s.selected);
  const isolated = useExplore((s) => s.isolated);
  const size = useExplore((s) => s.size);
  const select = useExplore((s) => s.select);
  const setIsolated = useExplore((s) => s.setIsolated);
  const partView = useExplore((s) => s.partView);
  const setPartView = useExplore((s) => s.setPartView);
  const heading = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLElement>(null);
  const part = selected ? PART_BY_ID.get(selected) : undefined;

  // El foco va al título al abrir desde el teclado, para que el lector de pantalla lea la pieza.
  useEffect(() => {
    body.current?.scrollTo({ top: 0 });
    if (part && document.activeElement && document.activeElement !== document.body) heading.current?.focus({ preventScroll: true });
  }, [part]);

  if (!part || !content) return null;
  const text = content.parts[part.contentKey]!;
  const name = (id: string) => content.parts[id]?.name ?? id;
  const chain = chainOf(part.id);
  const children = PARTS.filter((p) => p.parentId === part.id);
  const mm = (v: number) => v.toLocaleString(numberLocale(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const goToStep = () => {
    const s = useExplore.getState();
    s.enterWorkshop();
    useExplore.getState().setStep(part.reach);
  };

  return (
    <aside ref={body} className="glass panel pointer-events-auto" aria-labelledby="part-title">
      <nav aria-label={t.part.hierarchy} className="mono crumbs">
        <ol>
          {chain.map((p, i) => (
            <li key={p.id}>
              {i < chain.length - 1 ? (
                <button type="button" onClick={() => select(p.id === "laptop" ? null : p.id)}>
                  {p.id === "laptop" ? t.part.device : name(p.id)}
                </button>
              ) : (
                <span aria-current="true">{name(p.id)}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="mono text-[11px] tracking-[0.12em] text-[color:var(--ink-soft)]">
            {part.partNo} · {t.systems[part.system].toUpperCase()}
          </p>
          <h2 id="part-title" ref={heading} tabIndex={-1} className="mt-1 text-[24px] font-[620] leading-tight outline-none">
            {text.name}
          </h2>
        </div>
        <button type="button" className="icon-btn" onClick={() => select(null)} aria-label={t.part.close}>
          <CloseIcon />
        </button>
      </div>
      <p className="mt-3 text-[16px] leading-[1.5]">{text.what}</p>
      <p className="analogy mt-3">
        <span className="sr-only">{t.part.analogy} </span>
        {text.analogy}
      </p>
      <div className="mt-4 flex gap-2">
        <button type="button" className="seg seg--wide seg--sm" aria-pressed={isolated} onClick={() => setIsolated(!isolated)}>
          {isolated ? t.part.showAll : t.part.isolate}
        </button>
        {part.parentId && part.parentId !== "laptop" ? (
          <button type="button" className="seg seg--wide seg--sm" onClick={() => select(part.parentId!)}>
            {t.part.up}
          </button>
        ) : null}
      </div>

      {part.views ? (
        <div className="mt-2 flex gap-2" role="group" aria-label={t.part.views}>
          {part.views.map((v) => (
            <button key={v.id} type="button" className="seg seg--wide seg--sm" aria-pressed={partView === v.id} onClick={() => setPartView(v.id)}>
              {t.part.view[v.id]}
            </button>
          ))}
        </div>
      ) : null}

      <section className="mt-5" aria-labelledby="does-title">
        <div className="flex items-center justify-between gap-3">
          <h3 id="does-title" className="section-title !mb-0">
            {t.part.does}
          </h3>
          <LevelSwitch id="part-level" />
        </div>
        <p className="mt-2 text-[16px] leading-[1.55]" aria-live="polite">
          {text.levels[level]}
        </p>
      </section>

      <dl className="facts">
        <div className="col-span-2">
          <dt>
            {t.part.size}
            {part.views && partView ? ` · ${t.part.view[partView as "left" | "right"]}` : ""}
          </dt>
          <dd className="mono">{size ? `${mm(size[0])} × ${mm(size[1])} × ${mm(size[2])} mm` : t.part.measuring}</dd>
        </div>
        <div>
          <dt>{t.part.replace}</dt>
          <dd>{t.replaceable[part.replaceable]}</dd>
        </div>
        {part.id !== "laptop" ? (
          <div className="col-span-2">
            <dt>{t.part.access}</dt>
            <dd className="flex flex-wrap items-center gap-x-2">
              <span>
                {t.difficulty[difficultyOf(part)]} · {t.part.accessStep(part.reach)}
              </span>
              {part.reach > 0 ? (
                <button type="button" className="text-link" onClick={goToStep}>
                  {t.part.goToStep(part.reach)}
                </button>
              ) : null}
            </dd>
          </div>
        ) : null}
      </dl>

      <section className="mt-5" aria-labelledby="specs-title">
        <h3 id="specs-title" className="section-title">
          {t.part.specs}
        </h3>
        <table className="specs">
          <tbody>
            {text.specs.map((s) => (
              <tr key={s.label}>
                <th scope="row">{s.label}</th>
                <td>
                  <span className="mono">{s.value}</span>
                  <span className={`scope scope--${s.scope}`}>{t.part.scope[s.scope]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="note mt-2">{t.part.scopeNote}</p>
      </section>

      {part.connectsTo.length ? (
        <section className="mt-5" aria-labelledby="links-title">
          <h3 id="links-title" className="section-title">
            {t.part.connections}
          </h3>
          <ul className="links">
            {part.connectsTo.map((c) => {
              const other = PART_BY_ID.get(c.partId);
              if (!other) return null;
              return (
                <li key={c.partId + c.kind}>
                  <button type="button" onClick={() => select(other.id)}>
                    <span className="flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-[560]">{name(other.id)}</span>
                        <span className={`mono chip chip--${c.kind}`}>{t.links[c.kind]}</span>
                      </span>
                      <span className="mt-0.5 block text-[13.5px] leading-snug text-[color:var(--ink-soft)]">{text.connections[c.partId]}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {children.length ? (
        <section className="mt-5" aria-labelledby="contains-title">
          <h3 id="contains-title" className="section-title">
            {t.part.contains}
          </h3>
          <ul className="links">
            {children.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => select(c.id)}>
                  <span>{name(c.id)}</span>
                  <span className="mono text-[12px] text-[color:var(--ink-soft)]">{c.partNo}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-5" aria-labelledby="fail-title">
        <h3 id="fail-title" className="section-title">
          {t.part.failure}
        </h3>
        <p className="text-[15px] leading-[1.5]">{text.failure}</p>
      </section>
      <section className="mt-4" aria-labelledby="buy-title">
        <h3 id="buy-title" className="section-title">
          {t.part.buying}
        </h3>
        <p className="text-[15px] leading-[1.5]">{text.buying}</p>
      </section>
      <section className="fact mt-5" aria-labelledby="fact-title">
        <h3 id="fact-title" className="section-title">
          {t.part.fact}
        </h3>
        <p className="text-[15px] leading-[1.5]">{text.fact}</p>
        <p className="note mt-2">
          {t.part.sources}:{" "}
          {text.sources.map((s, i) => (
            <span key={s.url}>
              {i > 0 ? " · " : null}
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-link">
                {s.title}
              </a>
            </span>
          ))}
        </p>
      </section>

    </aside>
  );
}
