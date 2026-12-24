import { useExplore, VIEW_MODES, type ViewMode } from "../store/explore";
import { FlowsMenu } from "./FlowsMenu";

export const MODE_LABEL: Record<ViewMode, string> = {
  solido: "Sólido",
  rayosx: "Rayos X",
  constelacion: "Constelación",
  corte: "Corte",
};

function Icon({ mode }: { mode: ViewMode }) {
  const common = { width: 16, height: 16, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.4, "aria-hidden": true } as const;
  if (mode === "solido") return <svg {...common}><rect x="2.5" y="4" width="11" height="8" rx="1.5" fill="currentColor" fillOpacity="0.85" /></svg>;
  if (mode === "rayosx") return <svg {...common}><rect x="2.5" y="4" width="11" height="8" rx="1.5" /><rect x="5.5" y="6.5" width="5" height="3" rx="0.5" fill="currentColor" /></svg>;
  if (mode === "constelacion")
    return (
      <svg {...common} strokeWidth={1}>
        <path d="M3 11 6.5 5l3.5 4.5L13 4" />
        {[[3, 11], [6.5, 5], [10, 9.5], [13, 4]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.3" fill="currentColor" stroke="none" />)}
      </svg>
    );
  return <svg {...common}><rect x="2.5" y="4" width="11" height="8" rx="1.5" /><path d="M9 2v12" strokeDasharray="1.6 1.4" /><path d="M9 4h4.5v8H9" fill="currentColor" fillOpacity="0.85" stroke="none" /></svg>;
}

/** Barra inferior: modos de visión (1–4), despiece (E), taller (T) y, en corte, la posición del plano. */
export function ModeBar() {
  const mode = useExplore((s) => s.mode);
  const setMode = useExplore((s) => s.setMode);
  const explode = useExplore((s) => s.explode);
  const setExplode = useExplore((s) => s.setExplode);
  const cut = useExplore((s) => s.cut);
  const setCut = useExplore((s) => s.setCut);
  const open = explode > 0;
  const workshop = useExplore((s) => s.workshop);
  const enterWorkshop = useExplore((s) => s.enterWorkshop);
  const exitWorkshop = useExplore((s) => s.exitWorkshop);
  return (
    <div className="glass pointer-events-auto flex flex-wrap items-center justify-center gap-1 p-1.5" role="toolbar" aria-label="Vista">
      <div role="group" aria-label="Modo de visión" className="flex gap-1">
        {VIEW_MODES.map((m, i) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            disabled={workshop}
            className="seg"
            aria-keyshortcuts={String(i + 1)}
          >
            <Icon mode={m} />
            <span className="hidden md:inline">{MODE_LABEL[m]}</span>
            <span className="sr-only md:hidden">{MODE_LABEL[m]}</span>
            <kbd className="mono kbd hidden lg:inline">{i + 1}</kbd>
          </button>
        ))}
      </div>
      <span className="mx-1 hidden h-6 w-px bg-[color:var(--ink-faint)] opacity-40 sm:block" aria-hidden="true" />
      <button type="button" className="seg" aria-pressed={open} onClick={() => setExplode(open ? 0 : 1)} aria-keyshortcuts="E" disabled={workshop}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          {open ? <path d="M3 6.5h10M3 9.5h10" /> : <path d="M3 3.5h10M3 8h10M3 12.5h10" />}
        </svg>
        <span className="hidden md:inline">{open ? "Montar" : "Despiezar"}</span>
        <span className="sr-only md:hidden">{open ? "Montar" : "Despiezar"}</span>
        <kbd className="mono kbd hidden lg:inline">E</kbd>
      </button>
      <FlowsMenu />
      <button type="button" className="seg" aria-pressed={workshop} onClick={() => (workshop ? exitWorkshop() : enterWorkshop())} aria-keyshortcuts="T">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <path d="M9.6 2.6a3 3 0 0 0-3.7 3.9L2.6 9.8a1.3 1.3 0 0 0 1.8 1.8l3.3-3.3a3 3 0 0 0 3.9-3.7L9.8 6.4 8.4 6l-.4-1.4z" strokeLinejoin="round" />
        </svg>
        <span className="hidden md:inline">Taller</span>
        <span className="sr-only md:hidden">Taller</span>
        <kbd className="mono kbd hidden lg:inline">T</kbd>
      </button>
      {mode === "corte" ? (
        <label className="flex items-center gap-2 px-2 text-[13px]">
          <span className="mono text-[11px] uppercase tracking-[0.1em] text-[color:var(--ink-soft)]">Plano</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(cut * 100)}
            onChange={(e) => setCut(Number(e.target.value) / 100)}
            className="range w-28 sm:w-36"
            aria-label="Posición del plano de corte"
          />
        </label>
      ) : null}
    </div>
  );
}
