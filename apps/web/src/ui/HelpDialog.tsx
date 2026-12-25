import { useEffect, useRef, useState } from "react";
import { useUI } from "../i18n/ui";
import { CloseIcon } from "./icons";

export const helpControl = { open: () => {} };

/** Ayuda y atajos (tecla ?). Diálogo modal nativo: atrapa el foco y Esc lo cierra. */
export function HelpDialog() {
  const t = useUI();
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    helpControl.open = () => setOpen(true);
  }, []);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    // Clic en el fondo cierra, como Esc: el teclado ya tiene su equivalente nativo.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog ref={ref} className="dialog" aria-labelledby="help-title" onClose={() => setOpen(false)} onClick={(e) => e.target === ref.current && setOpen(false)}>
      {open ? (
        <div className="dialog__body">
          <div className="flex items-start justify-between gap-3">
            <h2 id="help-title" className="text-[22px] font-[620]">
              {t.help.title}
            </h2>
            <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label={t.help.close}>
              <CloseIcon />
            </button>
          </div>
          <p className="mt-2 text-[16px] leading-[1.5]">{t.help.intro}</p>
          <h3 className="section-title mt-5">{t.help.shortcuts}</h3>
          <dl className="keys">
            {t.help.keys.map(([k, v]) => (
              <div key={k}>
                <dt>
                  <kbd className="mono kbd kbd--lg">{k}</kbd>
                </dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[15px] leading-[1.5]">{t.help.tree}</p>
          <p className="note mt-3">{t.help.privacy}</p>
        </div>
      ) : null}
    </dialog>
  );
}
