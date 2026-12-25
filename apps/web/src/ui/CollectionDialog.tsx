import { useEffect, useRef, useState } from "react";
import { catalog } from "@estrato/content/catalog";
import { useLocale } from "../i18n/locale";
import { useUI } from "../i18n/ui";
import { DeviceSilhouette } from "./DeviceSilhouette";
import { CloseIcon } from "./icons";

export const collectionControl = { open: () => {} };

/**
 * Colección del atlas: el portátil (el único que se explora hoy) y los dispositivos que vendrán,
 * en penumbra. Las fichas de «próximamente» no son botones: informan y no prometen una acción.
 */
export function CollectionDialog() {
  const t = useUI();
  const c = t.collection;
  const locale = useLocale((s) => s.locale);
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    collectionControl.open = () => setOpen(true);
  }, []);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const available = catalog.filter((d) => d.status === "disponible").length;

  return (
    // Clic en el fondo cierra, como Esc: el teclado ya tiene su equivalente nativo.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog ref={ref} className="dialog dialog--wide" aria-labelledby="collection-title" onClose={() => setOpen(false)} onClick={(e) => e.target === ref.current && setOpen(false)}>
      {open ? (
        <div className="dialog__body">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="mono text-[11px] tracking-[0.14em] text-[color:var(--ink-soft)] uppercase">{c.count(available, catalog.length)}</p>
              <h2 id="collection-title" className="mt-1 text-[24px] font-[620]">
                {c.title}
              </h2>
            </div>
            <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label={t.help.close}>
              <CloseIcon />
            </button>
          </div>
          <p className="mt-2 max-w-[60ch] text-[16px] leading-[1.5]">{c.intro}</p>

          <ul className="collection" aria-label={c.title}>
            {catalog.map((d, i) => {
              const soon = d.status === "en-preparacion";
              const titleId = `device-${d.slug}`;
              return (
                <li key={d.slug} className="device-card" data-soon={soon || undefined} style={{ "--i": i } as React.CSSProperties}>
                  <div className="device-card__stage">
                    <DeviceSilhouette kind={d.kind} lit={!soon} />
                    <span className="device-card__tag mono">{soon ? c.soon : c.here}</span>
                  </div>
                  <div className="device-card__text">
                    <p className="mono device-card__no">{String(i + 1).padStart(2, "0")}</p>
                    <h3 id={titleId} className="device-card__name">
                      {d.name[locale]}
                      {soon ? <span className="sr-only"> · {c.soon}</span> : null}
                    </h3>
                    <p className="device-card__teaser">{d.tagline[locale]}</p>
                    <p className="sr-only">{c.inside}:</p>
                    <ul className="device-card__chips">
                      {d.highlights.map((h) => (
                        <li key={h.es}>{h[locale]}</li>
                      ))}
                    </ul>
                    {soon ? null : (
                      <button type="button" className="seg seg--wide seg--sm mt-3" onClick={() => setOpen(false)}>
                        {c.explore}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </dialog>
  );
}
