import { useEffect, useMemo, useRef, useState } from "react";
import { catalog } from "@estrato/content/catalog";
import type { DeviceKind } from "@estrato/content";
import { difficultyOf, matchParts, PARTS, SYSTEMS, type Difficulty, type Part } from "../devices/laptop/catalog";
import type { System } from "../devices/laptop/registry";
import { useContent, useLocale } from "../i18n/locale";
import { useUI } from "../i18n/ui";
import { filterActive, NO_FILTER, useExplore } from "../store/explore";
import { CloseIcon, PartsIcon, SystemIcon } from "./icons";

/** Abre o cierra el cajón de piezas desde fuera (botón móvil, ayuda). */
export const drawerControl = { toggle: () => {}, open: () => {} };

/** Siluetas de los dispositivos del catálogo. Las que no están disponibles se dibujan como constelación. */
function Silhouette({ kind, dim }: { kind: DeviceKind; dim: boolean }) {
  const paths: Record<DeviceKind, string> = {
    portatil: "M6 22h36l-3 4H9zM10 21V9a1 1 0 0 1 1-1h26a1 1 0 0 1 1 1v12",
    sobremesa: "M14 6h20v20H14zM18 10h12M18 14h12M24 26v2M17 28h14",
    grafica: "M4 10h40v12H4zM4 22v4M12 22v3h20v-3M15 16a3 3 0 1 0 6 0a3 3 0 1 0-6 0M27 16a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
    "placa-base": "M10 5h28v24H10zM15 10h8v8h-8zM28 10h6M28 14h6M15 23h18",
    movil: "M17 4h14a2 2 0 0 1 2 2v22a2 2 0 0 1-2 2H17a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 26h4",
    consola: "M8 12h32a4 4 0 0 1 4 4v4a6 6 0 0 1-10 2l-2-2H16l-2 2a6 6 0 0 1-10-2v-4a4 4 0 0 1 4-4zM12 16v4M10 18h4M34 17h.1M37 19h.1",
  };
  return (
    <svg width="48" height="32" viewBox="0 0 48 32" fill="none" stroke="currentColor" strokeWidth={dim ? 1 : 1.4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dim ? "0.1 3" : undefined} aria-hidden="true">
      <path d={paths[kind]} />
    </svg>
  );
}

/** Catálogo de dispositivos: solo el portátil está construido; el resto se anuncia sin aparentar que funciona. */
function DeviceSwitch() {
  const t = useUI();
  const locale = useLocale((s) => s.locale);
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
  const here = catalog[0]!;
  return (
    <div ref={box} className="relative">
      <button type="button" className="device-btn" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)} aria-label={`${here.name[locale]}. ${t.catalog.open}`}>
        <Silhouette kind={here.kind} dim={false} />
        <span className="text-[13px] font-[560] leading-tight">{here.name[locale]}</span>
      </button>
      {open ? (
        <div className="popover popover--side" role="group" aria-label={t.catalog.title}>
          <p className="section-title">{t.catalog.title}</p>
          <ul className="devices">
            {catalog.map((d) => {
              const ready = d.status === "disponible";
              return (
                <li key={d.slug}>
                  <button
                    type="button"
                    className="device"
                    aria-disabled={!ready}
                    aria-current={d.slug === here.slug ? "page" : undefined}
                    onClick={() => ready && setOpen(false)}
                  >
                    <span className={ready ? "" : "opacity-55"}>
                      <Silhouette kind={d.kind} dim={!ready} />
                    </span>
                    <span className="flex-1 text-left">
                      <span className={`block text-[14px] font-[560] ${ready ? "" : "text-[color:var(--ink-soft)]"}`}>{d.name[locale]}</span>
                      <span className="mono block text-[11px] text-[color:var(--ink-soft)]">{d.slug === here.slug ? t.catalog.current : ready ? t.catalog.available : t.catalog.soon}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/** Profundidad de la pieza bajo el equipo, para sangrar el árbol. */
function depthOf(p: Part) {
  let d = 0;
  for (let c: Part | undefined = p; c?.parentId && c.parentId !== "laptop"; c = PARTS.find((x) => x.id === c!.parentId)) d++;
  return d;
}
/** Piezas en orden de árbol (padre, después sus hijos). */
const TREE: Part[] = (() => {
  const out: Part[] = [];
  const walk = (pid: string) => {
    for (const c of PARTS) if (c.parentId === pid) {
      out.push(c);
      walk(c.id);
    }
  };
  walk("laptop");
  return out;
})();

/**
 * Cajón de piezas: filtros (sistema, dificultad, ampliable) y árbol de piezas navegable con teclado,
 * equivalente a la escena. Superficie sólida: el cristal se reserva para cabecera, barra y panel.
 */
function Drawer({ onClose }: { onClose: () => void }) {
  const t = useUI();
  const content = useContent();
  const filter = useExplore((s) => s.filter);
  const setFilter = useExplore((s) => s.setFilter);
  const selected = useExplore((s) => s.selected);
  const match = useMemo(() => new Set(matchParts(filter).map((p) => p.id)), [filter]);
  const active = filterActive(filter);
  const shown = active ? TREE.filter((p) => match.has(p.id)) : TREE;
  const list = useRef<HTMLUListElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);

  const toggleSystem = (s: System) => setFilter({ systems: filter.systems.includes(s) ? filter.systems.filter((x) => x !== s) : [...filter.systems, s] });
  const choose = (id: string) => {
    const s = useExplore.getState();
    if (s.workshop) s.exitWorkshop();
    useExplore.getState().select(id);
    if (window.matchMedia("(max-width: 899px)").matches) onClose();
  };
  // Árbol: flechas arriba y abajo recorren las piezas, Inicio y Fin van a los extremos.
  const onTreeKey = (e: React.KeyboardEvent) => {
    const items = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    items[Math.max(0, Math.min(items.length - 1, to))]?.focus();
  };

  return (
    <aside className="drawer solid pointer-events-auto" aria-labelledby="drawer-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="drawer-title" ref={title} tabIndex={-1} className="text-[18px] font-[620] outline-none">
          {t.filters.title}
        </h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label={t.filters.close}>
          <CloseIcon />
        </button>
      </div>

      <fieldset className="mt-3">
        <legend className="section-title">{t.filters.systems}</legend>
        <div className="chips">
          {SYSTEMS.map((s) => (
            <button key={s} type="button" className="fchip" aria-pressed={filter.systems.includes(s)} onClick={() => toggleSystem(s)}>
              <SystemIcon system={s} />
              {t.systems[s]}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-3">
        <legend className="section-title">{t.filters.difficulty}</legend>
        <div className="chips">
          {([null, "facil", "media", "dificil"] as (Difficulty | null)[]).map((d) => (
            <button key={d ?? "any"} type="button" className="fchip" aria-pressed={filter.difficulty === d} onClick={() => setFilter({ difficulty: d })}>
              {d ? t.difficulty[d] : t.filters.any}
            </button>
          ))}
        </div>
        <p className="note mt-1">{t.filters.difficultyNote}</p>
      </fieldset>
      <button type="button" role="switch" aria-checked={filter.upgradeable} className="flow-item mt-2" onClick={() => setFilter({ upgradeable: !filter.upgradeable })}>
        <span className="flex-1 text-left text-[14px]">{t.filters.upgradeable}</span>
        <span className="switch" aria-hidden="true" />
      </button>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[color:rgb(from_var(--ink)_r_g_b/0.12)] pt-3">
        <p className="mono text-[11.5px] text-[color:var(--ink-soft)]" aria-live="polite">
          {t.filters.count(active ? match.size : TREE.length, TREE.length)}
        </p>
        {active ? (
          <button type="button" className="text-link text-[13px]" onClick={() => setFilter(NO_FILTER)}>
            {t.filters.clear}
          </button>
        ) : null}
      </div>
      {shown.length ? (
        // Delegación: las flechas mueven el foco entre los botones de la lista.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
        <ul ref={list} className="tree" aria-label={t.filters.tree} onKeyDown={onTreeKey}>
          {shown.map((p) => (
            <li key={p.id} style={{ paddingLeft: active ? 0 : depthOf(p) * 14 }}>
              <button type="button" className="tree__item" aria-current={selected === p.id ? "true" : undefined} onClick={() => choose(p.id)}>
                <SystemIcon system={p.system} />
                <span className="flex-1 truncate text-left">{content?.parts[p.contentKey]?.name}</span>
                <span className="mono text-[11px] text-[color:var(--ink-soft)]" title={t.difficulty[difficultyOf(p)]}>
                  {p.partNo}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="note mt-3">{t.filters.none}</p>
      )}
    </aside>
  );
}

/**
 * Columna izquierda: dispositivo, sistemas plegados en iconos con etiqueta (cada uno filtra) y el
 * cajón de piezas. En pantallas estrechas solo queda el botón del cajón, que se abre como hoja.
 */
export function PartsRail({ narrow }: { narrow: boolean }) {
  const t = useUI();
  const [open, setOpen] = useState(false);
  const filter = useExplore((s) => s.filter);
  const setFilter = useExplore((s) => s.setFilter);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    drawerControl.toggle = () => setOpen((o) => !o);
    drawerControl.open = () => setOpen(true);
  }, []);
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => button.current?.focus({ preventScroll: true }));
  };
  // En el móvil, al elegir una pieza la hoja de la pieza sustituye al cajón.
  const selected = useExplore((s) => s.selected);
  useEffect(() => {
    if (narrow && selected) setOpen(false);
  }, [narrow, selected]);

  if (open)
    return (
      <div className={narrow ? "drawer-dock drawer-dock--sheet" : "drawer-dock"}>
        <Drawer onClose={close} />
      </div>
    );
  if (narrow)
    return (
      <div className="drawer-dock drawer-dock--fab">
        <button ref={button} type="button" className="fab solid pointer-events-auto" onClick={() => setOpen(true)} aria-label={t.filters.open} aria-pressed={filterActive(filter)}>
          <PartsIcon />
        </button>
      </div>
    );
  return (
    <nav className="rail solid pointer-events-auto" aria-label={t.filters.systems}>
      <DeviceSwitch />
      <ul className="rail__systems">
        {SYSTEMS.map((s) => {
          const on = filter.systems.includes(s);
          return (
            <li key={s}>
              <button
                type="button"
                className="rail__sys"
                aria-pressed={on}
                onClick={() => setFilter({ systems: on ? filter.systems.filter((x) => x !== s) : [...filter.systems, s] })}
              >
                <SystemIcon system={s} />
                <span>{t.systems[s]}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <button ref={button} type="button" className="rail__parts" onClick={() => setOpen(true)} aria-expanded={false}>
        <PartsIcon />
        <span>{t.filters.open}</span>
      </button>
    </nav>
  );
}
