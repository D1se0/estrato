import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { buildIndex, search } from "../devices/laptop/search";
import { useContent, useLocale } from "../i18n/locale";
import { useUI } from "../i18n/ui";
import { useExplore } from "../store/explore";
import { CloseIcon, SearchIcon } from "./icons";

/** Abre el buscador desde fuera (atajo «/», botón compacto). */
export const searchControl = { open: () => {} };

/**
 * Buscador con sinónimos («memoria», «disco duro» → SSD). Patrón combobox con lista: flechas para
 * moverse, Intro para ir a la pieza, Esc para cerrar. Al elegir, la cámara vuela hasta la pieza.
 */
export function Search({ compact }: { compact: boolean }) {
  const t = useUI();
  const content = useContent();
  const other = useLocale((s) => s.content[s.locale === "es" ? "en" : "es"] ?? null);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const index = useMemo(() => (content ? buildIndex(content, other) : []), [content, other]);
  const results = useMemo(() => search(index, q), [index, q]);
  const showField = !compact || expanded;

  // El foco se pone en el acto: si esperase a un fotograma, en un equipo lento se perdería lo que
  // se teclea justo después de «/». En modo compacto el campo aún no existe: se enfoca al montarse.
  const focusOnMount = useRef(false);
  useEffect(() => {
    searchControl.open = () => {
      if (input.current) return input.current.focus();
      focusOnMount.current = true;
      setExpanded(true);
    };
  }, []);
  useLayoutEffect(() => {
    if (showField && focusOnMount.current) {
      focusOnMount.current = false;
      input.current?.focus();
    }
  }, [showField]);
  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) {
        setOpen(false);
        if (!q) setExpanded(false);
      }
    };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open, q]);

  const choose = (id: string) => {
    const s = useExplore.getState();
    if (s.workshop) s.exitWorkshop();
    if (s.keyStage !== null) s.setKeyStage(null);
    useExplore.getState().select(id);
    setQ("");
    setOpen(false);
    setExpanded(false);
    input.current?.blur();
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      if (results.length) setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
    } else if (e.key === "Enter") {
      const hit = results[active];
      if (hit) choose(hit.id);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (q) setQ("");
      else {
        setOpen(false);
        setExpanded(false);
        input.current?.blur();
      }
    }
  };

  if (!showField)
    return (
      <button type="button" className="seg seg--plain pointer-events-auto" onClick={() => searchControl.open()} aria-label={t.search.label} aria-keyshortcuts="/">
        <SearchIcon />
      </button>
    );

  const listOpen = open && q.trim().length > 0;
  return (
    <div ref={box} className={`search pointer-events-auto ${compact ? "search--overlay" : ""}`}>
      <label className="search__field glass">
        <SearchIcon />
        <span className="sr-only">{t.search.label}</span>
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-expanded={listOpen}
          aria-controls="search-list"
          aria-autocomplete="list"
          aria-activedescendant={listOpen && results[active] ? `search-opt-${results[active]!.id}` : undefined}
          aria-keyshortcuts="/"
          placeholder={t.search.placeholder}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
        />
        <kbd className="mono kbd hidden lg:inline">/</kbd>
        {compact ? (
          <button
            type="button"
            className="icon-btn"
            aria-label={t.search.close}
            onClick={() => {
              setQ("");
              setOpen(false);
              setExpanded(false);
            }}
          >
            <CloseIcon />
          </button>
        ) : null}
      </label>
      {listOpen ? (
        <div className="search__list">
          <p className="sr-only" role="status">
            {results.length ? t.search.results(results.length) : t.search.empty(q.trim())}
          </p>
          {results.length ? (
            // Patrón combobox + listbox de WAI-ARIA: el teclado lo lleva el campo (aria-activedescendant).
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role
            <ul id="search-list" role="listbox" aria-label={t.search.label}>
              {results.map((p, i) => (
                // oxlint-disable-next-line jsx-a11y/click-events-have-key-events
                <li
                  key={p.id}
                  id={`search-opt-${p.id}`}
                  // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role
                  role="option"
                  aria-selected={i === active}
                  className="search__opt"
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => choose(p.id)}
                  onPointerEnter={() => setActive(i)}
                >
                  <span className="font-[560]">{content?.parts[p.contentKey]?.name}</span>
                  <span className="mono text-[11px] text-[color:var(--ink-soft)]">
                    {p.partNo} · {t.systems[p.system]}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p id="search-list" className="search__empty">
              {t.search.empty(q.trim())}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
