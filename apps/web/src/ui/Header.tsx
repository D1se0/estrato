import { unlockSound } from "../engine/sound";
import { useEffect, useRef, useState } from "react";
import { shareUrl } from "../app/urlState";
import { useLocale } from "../i18n/locale";
import { useUI } from "../i18n/ui";
import { useStudio } from "../store/studio";
import { AmbientToggle } from "./AmbientToggle";
import { Brand } from "./Brand";
import { collectionControl } from "./CollectionDialog";
import { helpControl } from "./HelpDialog";
import { CollectionIcon, HelpIcon, LinkIcon, MoreIcon, SoundIcon } from "./icons";
import { LearnMenu } from "./LearnMenu";
import { LidToggle } from "./LidToggle";
import { Search } from "./Search";

function LanguageToggle() {
  const t = useUI();
  const locale = useLocale((s) => s.locale);
  const setLocale = useLocale((s) => s.setLocale);
  const other = locale === "es" ? "en" : "es";
  return (
    <button type="button" className="seg seg--plain" lang={other} onClick={() => setLocale(other)} aria-label={`${other.toUpperCase()}, ${t.header.otherLanguageLabel}`}>
      <span className="mono text-[12px] tracking-[0.08em]">{other.toUpperCase()}</span>
    </button>
  );
}

function SoundToggle({ labelled = false }: { labelled?: boolean }) {
  const t = useUI();
  const on = useStudio((s) => s.sound);
  const setSound = useStudio((s) => s.setSound);
  return (
    <button
      type="button"
      className="seg seg--plain"
      aria-pressed={on}
      onClick={() => {
        // El clic es el gesto que permite al navegador reproducir audio.
        if (!on) unlockSound();
        setSound(!on);
      }}
      aria-label={labelled ? undefined : t.header.sound}
      title={t.header.soundHint}
    >
      <SoundIcon on={on} />
      {labelled ? <span>{t.header.sound}</span> : null}
    </button>
  );
}

function ShareButton({ text }: { text: boolean }) {
  const t = useUI();
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const id = setTimeout(() => setState("idle"), 2600);
    return () => clearTimeout(id);
  }, [state]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl());
      setState("ok");
    } catch {
      setState("fail");
    }
  };
  const label = state === "ok" ? t.header.shared : t.header.share;
  return (
    <>
      <button type="button" className="seg seg--plain" onClick={copy} aria-label={text ? undefined : label} title={text ? undefined : label}>
        <LinkIcon />
        <span className={text ? "whitespace-nowrap" : "sr-only"}>{label}</span>
      </button>
      <span className="sr-only" role="status">
        {state === "ok" ? t.header.shared : state === "fail" ? t.header.shareFailed : ""}
      </span>
      {state === "fail" ? <p className="toast">{t.header.shareFailed}</p> : null}
    </>
  );
}

/** Pantallas estrechas: tapa, ambiente, idioma, enlace y ayuda en un menú. */
function MoreMenu() {
  const t = useUI();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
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
  return (
    <div ref={box} className="relative">
      <button type="button" className="seg seg--plain" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)} aria-label={t.header.more}>
        <MoreIcon />
      </button>
      {open ? (
        <div className="popover popover--down popover--menu" role="group" aria-label={t.header.more}>
          <LidToggle labelled />
          <AmbientToggle labelled />
          <SoundToggle labelled />
          <LanguageRow />
          <ShareButton text />
          <button
            type="button"
            className="seg seg--plain"
            onClick={() => {
              setOpen(false);
              collectionControl.open();
            }}
          >
            <CollectionIcon />
            <span>{t.collection.title}</span>
          </button>
          <button
            type="button"
            className="seg seg--plain"
            onClick={() => {
              setOpen(false);
              helpControl.open();
            }}
          >
            <HelpIcon />
            <span>{t.help.title}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}

function LanguageRow() {
  const t = useUI();
  const locale = useLocale((s) => s.locale);
  const setLocale = useLocale((s) => s.setLocale);
  const other = locale === "es" ? "en" : "es";
  return (
    <button type="button" className="seg seg--plain" lang={other} onClick={() => setLocale(other)}>
      <span className="mono text-[12px]" aria-hidden="true">
        {other.toUpperCase()}
      </span>
      <span>{t.header.otherLanguage}</span>
    </button>
  );
}

/**
 * Cabecera: marca a la izquierda; buscador y controles en una sola superficie de cristal a la
 * derecha (el límite es de 3 superficies con desenfoque a la vez).
 */
export function Header({ width }: { width: number }) {
  const t = useUI();
  const ready = useStudio((s) => s.sceneReady);
  const narrow = width < 640;
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-3 p-4 sm:p-6 md:p-8">
      <Brand />
      <div className="glass pointer-events-auto flex items-center gap-1 p-1.5">
        {ready ? <Search compact={width < 1100} /> : null}
        {ready ? <LearnMenu iconOnly={narrow} /> : null}
        {narrow ? (
          <MoreMenu />
        ) : (
          <>
            <LidToggle />
            <AmbientToggle />
            <SoundToggle />
            <LanguageToggle />
            {ready ? <ShareButton text={false} /> : null}
            <button type="button" className="seg seg--plain" onClick={() => helpControl.open()} aria-label={t.header.help} title={t.header.help} aria-keyshortcuts="?">
              <HelpIcon />
            </button>
          </>
        )}
      </div>
    </header>
  );
}
