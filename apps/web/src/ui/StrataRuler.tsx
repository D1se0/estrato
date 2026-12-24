import { useCallback, useMemo, useRef } from "react";
import { LAYERS } from "../devices/laptop/explode";
import { windowProgress } from "../engine/explode";
import { useExplore } from "../store/explore";
import { useContent } from "../i18n/locale";
import { useUI } from "../i18n/ui";

/** Capas en orden geológico (de arriba abajo), sin los puertos, que salen de lado. */
const STRATA = LAYERS.filter((l) => l.offset[1] !== 0 || l.id === "board").sort((a, b) => b.offset[1] - a.offset[1]);
const TOP = STRATA[0]!.offset[1];
const BOTTOM = STRATA[STRATA.length - 1]!.offset[1];

/** Tonos de ceniza por capa, en bucle: el corte geológico se lee por contraste, no por color. */
const TONES = ["var(--ash-500)", "var(--ash-300)", "var(--ash-600)", "var(--ash-400)", "var(--ash-700)", "var(--ash-200)"];

/** Capa que se está separando en el valor t (la última cuya ventana ya ha empezado). */
const LAST_END = Math.max(...LAYERS.map((l) => l.end));
export function layerAt(t: number) {
  let cur = null as (typeof LAYERS)[number] | null;
  for (const l of LAYERS) if (t >= l.start && (!cur || l.start >= cur.start) && l.offset[1] !== 0) cur = l;
  return t <= 0 ? null : cur;
}

const H = 320;
const BAND = 7;

/**
 * Regla de estratos: control del despiece con forma de corte geológico. Arrastrar hacia arriba abre
 * el equipo; las bandas se separan igual que las capas en 3D. Es un deslizador accesible.
 */
export function StrataRuler({ compact = false }: { compact?: boolean }) {
  const t = useUI();
  const content = useContent();
  const label = (id: string) => content?.layers[id] ?? "";
  const value = useExplore((s) => s.explode);
  const setExplode = useExplore((s) => s.setExplode);
  const track = useRef<HTMLDivElement>(null);
  const height = compact ? 150 : H;
  const pct = Math.round(value * 100);
  const current = layerAt(value);
  const status = value >= LAST_END ? t.ruler.full : current ? label(current.id) : t.ruler.closed;

  const bands = useMemo(
    () =>
      STRATA.map((l, i) => {
        const k = windowProgress(value, l.start, l.end);
        // En reposo los estratos descansan abajo, junto al 0; al abrir suben a su altura relativa.
        const packed = height - (STRATA.length - i) * BAND;
        const spread = ((TOP - l.offset[1]) / (TOP - BOTTOM)) * (height - BAND);
        return { l, y: packed + (spread - packed) * k, tone: TONES[i % TONES.length]! };
      }),
    [value, height],
  );

  const fromPointer = useCallback(
    (clientY: number) => {
      const r = track.current?.getBoundingClientRect();
      if (!r) return;
      setExplode(1 - (clientY - r.top) / r.height);
    },
    [setExplode],
  );

  const onKey = (e: React.KeyboardEvent) => {
    const step = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05, PageUp: 0.25, PageDown: -0.25 }[e.key];
    if (step !== undefined) setExplode(Math.round((value + step) * 100) / 100);
    else if (e.key === "Home") setExplode(0);
    else if (e.key === "End") setExplode(1);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div className="strata pointer-events-auto select-none" style={{ height: height + 72 }}>
      <p className="mono strata__title" id="strata-label">
        {t.ruler.title}
      </p>
      <div
        ref={track}
        role="slider"
        tabIndex={0}
        aria-labelledby="strata-label"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={`${pct} %, ${status.toLowerCase()}`}
        className="strata__track"
        style={{ height }}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          fromPointer(e.clientY);
        }}
        onPointerMove={(e) => {
          if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) fromPointer(e.clientY);
        }}
      >
        <div className="strata__column" aria-hidden="true">
          {bands.map((b) => (
            <span
              key={b.l.id}
              className="strata__band"
              style={{ transform: `translateY(${b.y}px)`, background: b.tone, height: BAND - 1 }}
              title={label(b.l.id)}
            />
          ))}
        </div>
        <div className="strata__scale" aria-hidden="true">
          {[100, 75, 50, 25, 0].map((t) => (
            <span key={t} className="mono strata__tick" style={{ top: ((100 - t) / 100) * height, opacity: Math.abs(t - pct) < 7 ? 0 : 1 }}>
              {t}
            </span>
          ))}
        </div>
        <div className="strata__thumb" aria-hidden="true" style={{ transform: `translateY(${(1 - value) * height}px)` }}>
          <span className="mono">{pct}</span>
        </div>
      </div>
      <p className="strata__layer" aria-hidden="true">
        {status}
      </p>
    </div>
  );
}
