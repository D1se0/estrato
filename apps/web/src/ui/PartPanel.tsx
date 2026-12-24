import { useEffect, useRef } from "react";
import { chainOf, LINK_LABEL, PART_BY_ID, PARTS, REPLACEABLE_LABEL, SYSTEM_LABEL } from "../devices/laptop/catalog";
import { useExplore } from "../store/explore";

const mm = (v: number) => v.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Panel de la pieza seleccionada: solo existe mientras hay selección. */
export function PartPanel() {
  const selected = useExplore((s) => s.selected);
  const isolated = useExplore((s) => s.isolated);
  const size = useExplore((s) => s.size);
  const select = useExplore((s) => s.select);
  const setIsolated = useExplore((s) => s.setIsolated);
  const heading = useRef<HTMLHeadingElement>(null);
  const part = selected ? PART_BY_ID.get(selected) : undefined;

  // El foco va al título al abrir desde el teclado, para que el lector de pantalla lea la pieza.
  useEffect(() => {
    if (part && document.activeElement && document.activeElement !== document.body) heading.current?.focus({ preventScroll: true });
  }, [part]);

  if (!part) return null;
  const chain = chainOf(part.id);
  const children = PARTS.filter((p) => p.parentId === part.id);
  return (
    <aside className="glass panel pointer-events-auto" aria-labelledby="part-title">
      <nav aria-label="Jerarquía" className="mono crumbs">
        <ol>
          {chain.map((p, i) => (
            <li key={p.id}>
              {i < chain.length - 1 ? (
                <button type="button" onClick={() => select(p.id === "laptop" ? null : p.id)}>
                  {p.id === "laptop" ? "Equipo" : p.name}
                </button>
              ) : (
                <span aria-current="true">{p.name}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="mono text-[11px] tracking-[0.12em] text-[color:var(--ink-soft)]">
            {part.partNo} · {SYSTEM_LABEL[part.system].toUpperCase()}
          </p>
          <h2 id="part-title" ref={heading} tabIndex={-1} className="mt-1 text-[24px] font-[620] leading-tight outline-none">
            {part.name}
          </h2>
        </div>
        <button type="button" className="icon-btn" onClick={() => select(null)} aria-label="Cerrar el panel de la pieza (Esc)">
          <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M3 3l8 8M11 3l-8 8" />
          </svg>
        </button>
      </div>
      <p className="mt-3 text-[15px] leading-[1.5] text-[color:var(--ink-soft)]">{part.summary}</p>

      <dl className="facts">
        <div>
          <dt>Medidas</dt>
          <dd className="mono">{size ? `${mm(size[0])} × ${mm(size[1])} × ${mm(size[2])} mm` : "Midiendo…"}</dd>
        </div>
        <div>
          <dt>Sustitución</dt>
          <dd>{REPLACEABLE_LABEL[part.replaceable]}</dd>
        </div>
      </dl>

      {part.connectsTo.length ? (
        <section className="mt-4">
          <h3 className="section-title">Conexiones</h3>
          <ul className="links">
            {part.connectsTo.map((c) => {
              const other = PART_BY_ID.get(c.partId);
              if (!other) return null;
              return (
                <li key={c.partId + c.kind}>
                  <button type="button" onClick={() => select(other.id)}>
                    <span>{other.name}</span>
                    <span className={`mono chip chip--${c.kind}`}>{LINK_LABEL[c.kind]}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {children.length ? (
        <section className="mt-4">
          <h3 className="section-title">Contiene</h3>
          <ul className="links">
            {children.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => select(c.id)}>
                  <span>{c.name}</span>
                  <span className="mono text-[11px] text-[color:var(--ink-faint)]">{c.partNo}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-5 flex gap-2">
        <button type="button" className="seg seg--wide" aria-pressed={isolated} onClick={() => setIsolated(!isolated)}>
          {isolated ? "Mostrar el resto" : "Aislar"}
        </button>
        {part.parentId && part.parentId !== "laptop" ? (
          <button type="button" className="seg seg--wide" onClick={() => select(part.parentId!)}>
            Subir un nivel
          </button>
        ) : null}
      </div>
    </aside>
  );
}
