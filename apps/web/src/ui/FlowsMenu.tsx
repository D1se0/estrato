import { useEffect, useRef, useState } from "react";
import { FLOWS, KEYSTROKE } from "../devices/laptop/flows";
import { useExplore, type FlowId } from "../store/explore";

const SWATCH: Record<FlowId, string> = { datos: "flow-swatch--datos", energia: "flow-swatch--energia", calor: "flow-swatch--calor" };

/** Menú de flujos: capas activables y la tecla narrada. Fondo opaco: se lee sobre el modelo. */
export function FlowsMenu() {
  const flows = useExplore((s) => s.flows);
  const keyStage = useExplore((s) => s.keyStage);
  const toggleFlow = useExplore((s) => s.toggleFlow);
  const setKeyStage = useExplore((s) => s.setKeyStage);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const active = flows.length > 0 || keyStage !== null;

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        e.stopPropagation();
      }
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", esc, true);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", esc, true);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button type="button" className="seg" aria-pressed={active} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)} aria-keyshortcuts="F">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <path d="M2 5.5h7.5M2 10.5h4.5" strokeLinecap="round" />
          <circle cx="12" cy="5.5" r="1.6" fill="currentColor" stroke="none" />
          <circle cx="9" cy="10.5" r="1.6" fill="currentColor" stroke="none" />
        </svg>
        <span className="hidden md:inline">Flujos</span>
        <span className="sr-only md:hidden">Flujos</span>
        <kbd className="mono kbd hidden lg:inline">F</kbd>
      </button>
      {open ? (
        <div className="popover" role="group" aria-label="Flujos">
          <p className="section-title">Capas en marcha</p>
          <ul className="flow-list">
            {FLOWS.map((f) => {
              const on = flows.includes(f.id as FlowId);
              return (
                <li key={f.id}>
                  <button type="button" role="switch" aria-checked={on} className="flow-item" onClick={() => toggleFlow(f.id as FlowId)}>
                    <span className={`flow-swatch ${SWATCH[f.id as FlowId]}`} aria-hidden="true" />
                    <span className="flex-1 text-left">
                      <span className="block text-[14px] font-[560]">{f.label}</span>
                      <span className="block text-[12px] leading-snug text-[color:var(--ink-soft)]">{f.summary}</span>
                    </span>
                    <span className="switch" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            className="seg seg--wide mt-3 w-full"
            aria-pressed={keyStage !== null}
            onClick={() => {
              setKeyStage(keyStage === null ? 0 : null);
              setOpen(false);
            }}
          >
            {KEYSTROKE.label}
          </button>
        </div>
      ) : null}
    </div>
  );
}
