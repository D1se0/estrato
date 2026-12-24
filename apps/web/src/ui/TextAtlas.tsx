import { useEffect } from "react";
import { chainOf, difficultyOf, PARTS } from "../devices/laptop/catalog";
import { STEPS } from "../devices/laptop/steps";
import { loadContent, useContent, useLocale } from "../i18n/locale";
import { useUI } from "../i18n/ui";

/**
 * Sin WebGL 2: todo el contenido en texto, con la misma jerarquía que la escena. Es un documento
 * normal que se recorre con el teclado y se lee con lector de pantalla.
 */
export function TextAtlas() {
  const t = useUI();
  const content = useContent();
  const locale = useLocale((s) => s.locale);
  const setLocale = useLocale((s) => s.setLocale);
  const level = useLocale((s) => s.level);
  useEffect(() => {
    void loadContent(locale);
  }, [locale]);
  useEffect(() => {
    document.body.style.overflow = "auto";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);
  const other = locale === "es" ? "en" : "es";
  return (
    <main className="atlas mx-auto max-w-[760px] px-5 py-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[22px] font-[640] uppercase leading-none tracking-[0.18em]">Estrato</p>
          <p className="mono mt-2 text-[12px] text-[color:var(--ink-soft)]">{t.app.subtitle}</p>
        </div>
        <button type="button" className="seg" lang={other} onClick={() => setLocale(other)}>
          {t.header.otherLanguage}
        </button>
      </div>
      <h1 className="mt-10 text-[28px] font-[620] leading-tight">{t.app.noWebGLTitle}</h1>
      <p className="mt-3 text-[17px] leading-[1.55]">{t.app.noWebGLBody}</p>
      {!content ? (
        <p role="status" className="mono mt-8 text-[12px] uppercase tracking-[0.12em]">
          {t.app.loading}
        </p>
      ) : (
        <>
          <nav aria-label={t.filters.tree} className="mt-8">
            <ul className="columns-2 gap-6 text-[15px] leading-[1.9]">
              {PARTS.map((p) => (
                <li key={p.id} style={{ paddingLeft: (chainOf(p.id).length - 1) * 12 }}>
                  <a className="text-link" href={`#${p.id}`}>
                    {content.parts[p.contentKey]!.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          {PARTS.map((p) => {
            const c = content.parts[p.contentKey]!;
            return (
              <section key={p.id} id={p.id} className="mt-12" aria-labelledby={`${p.id}-h`}>
                <p className="mono text-[11px] tracking-[0.12em] text-[color:var(--ink-soft)]">
                  {p.partNo} · {t.systems[p.system].toUpperCase()} · {t.replaceable[p.replaceable].toUpperCase()} · {t.difficulty[difficultyOf(p)].toUpperCase()}
                </p>
                <h2 id={`${p.id}-h`} className="mt-1 text-[24px] font-[620]">
                  {c.name}
                </h2>
                <p className="mt-2 text-[17px] leading-[1.55]">{c.what}</p>
                <p className="analogy mt-2">{c.analogy}</p>
                <h3 className="section-title mt-4">
                  {t.part.does} · {t.levels[level]}
                </h3>
                <p className="text-[16px] leading-[1.55]">{c.levels[level]}</p>
                <h3 className="section-title mt-4">{t.part.specs}</h3>
                <table className="specs">
                  <tbody>
                    {c.specs.map((s) => (
                      <tr key={s.label}>
                        <th scope="row">{s.label}</th>
                        <td>
                          {s.value} <span className={`scope scope--${s.scope}`}>{t.part.scope[s.scope]}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {p.connectsTo.length ? (
                  <>
                    <h3 className="section-title mt-4">{t.part.connections}</h3>
                    <ul className="list-disc pl-5 text-[16px] leading-[1.5]">
                      {p.connectsTo.map((l) => (
                        <li key={l.partId}>
                          <a className="text-link" href={`#${l.partId}`}>
                            {content.parts[l.partId]?.name}
                          </a>{" "}
                          ({t.links[l.kind].toLowerCase()}): {c.connections[l.partId]}
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
                <h3 className="section-title mt-4">{t.part.failure}</h3>
                <p className="text-[16px] leading-[1.5]">{c.failure}</p>
                <h3 className="section-title mt-4">{t.part.buying}</h3>
                <p className="text-[16px] leading-[1.5]">{c.buying}</p>
                <h3 className="section-title mt-4">{t.part.fact}</h3>
                <p className="text-[16px] leading-[1.5]">
                  {c.fact}{" "}
                  {c.sources.map((s) => (
                    <a key={s.url} className="text-link text-[14px]" href={s.url} target="_blank" rel="noopener noreferrer">
                      ({s.title})
                    </a>
                  ))}
                </p>
              </section>
            );
          })}
          <section className="mt-14" aria-labelledby="steps-h">
            <h2 id="steps-h" className="text-[24px] font-[620]">
              {t.bar.workshop}
            </h2>
            <p className="note mt-2">{t.workshop.disclaimer}</p>
            <ol className="mt-4 list-decimal pl-6 text-[16px] leading-[1.5]">
              {STEPS.map((s) => {
                const c = content.steps[s.n - 1]!;
                return (
                  <li key={s.n} className="mt-4">
                    <strong>{c.title}.</strong> {c.action} <em>{t.workshop.tool}:</em> {c.tool}. <em>{t.workshop.risk}:</em> {t.workshop.riskLevels[s.risk].toLowerCase()}, {c.riskNote} {c.why}
                    {c.warning ? <p className="warning mt-2">{c.warning}</p> : null}
                  </li>
                );
              })}
            </ol>
          </section>
        </>
      )}
    </main>
  );
}
