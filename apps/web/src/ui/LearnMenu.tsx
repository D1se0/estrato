import { useEffect, useRef, useState } from "react";
import { useUI } from "../i18n/ui";
import { useExplore } from "../store/explore";
import { useLearn } from "../store/learn";
import { LearnIcon } from "./icons";
import { LevelSwitch } from "./PartPanel";

/** Menú «Aprender»: nivel de lectura y los dos retos. Fondo opaco: se lee sobre el modelo. */
export function LearnMenu({ iconOnly }: { iconOnly: boolean }) {
  const t = useUI();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const challenge = useLearn((s) => s.challenge);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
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
  const start = (kind: "find" | "order") => {
    const s = useExplore.getState();
    if (s.workshop) s.exitWorkshop();
    if (s.keyStage !== null) s.setKeyStage(null);
    useExplore.getState().select(null);
    if (kind === "find") useLearn.getState().startFind(0);
    else useLearn.getState().startOrder();
    setOpen(false);
  };
  return (
    <div ref={box} className="relative">
      <button type="button" className="seg seg--plain" aria-expanded={open} aria-haspopup="true" aria-pressed={challenge !== null} onClick={() => setOpen(!open)} aria-label={iconOnly ? t.learn.open : undefined}>
        <LearnIcon />
        <span className={iconOnly ? "sr-only" : "hidden whitespace-nowrap lg:inline"}>{t.learn.title}</span>
      </button>
      {open ? (
        <div className="popover popover--down" role="group" aria-label={t.learn.title}>
          <p className="section-title">{t.learn.level}</p>
          <LevelSwitch id="menu-level" />
          <p className="section-title mt-4">{t.learn.challenge}</p>
          <div className="grid gap-2">
            <button type="button" className="seg seg--wide w-full justify-start" onClick={() => start("find")}>
              {t.learn.find}
            </button>
            <button type="button" className="seg seg--wide w-full justify-start" onClick={() => start("order")}>
              {t.learn.order}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
