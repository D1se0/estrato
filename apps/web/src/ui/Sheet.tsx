import { useRef, useState } from "react";
import { useUI } from "../i18n/ui";

type Snap = "peek" | "half" | "full";
const ORDER: Snap[] = ["peek", "half", "full"];

/**
 * Hoja inferior para pantallas estrechas, con tres alturas. A media altura el modelo queda en el
 * 58 % superior. El asa se arrastra (ajusta a la altura más cercana al soltar), se pulsa para pasar a
 * la siguiente o se maneja con las flechas.
 */
export function Sheet({ children }: { children: React.ReactNode }) {
  const t = useUI();
  const [snap, setSnap] = useState<Snap>("half");
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef<{ y: number; h: number; moved: boolean } | null>(null);
  const el = useRef<HTMLDivElement>(null);

  const heights = () => {
    const vh = window.innerHeight;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    return { peek: 7.25 * rem, half: Math.max(14 * rem, 0.42 * vh - 5 * rem), full: vh - 11 * rem };
  };
  const nearest = (hgt: number) => {
    const hs = heights();
    return ORDER.reduce((a, b) => (Math.abs(hs[b] - hgt) < Math.abs(hs[a] - hgt) ? b : a));
  };

  return (
    <div ref={el} className="sheet" data-snap={snap} style={drag !== null ? { height: drag, transition: "none" } : undefined}>
      <button
        type="button"
        className="sheet__handle pointer-events-auto"
        aria-label={`${t.sheet.handle}: ${t.sheet.states[snap]}`}
        title={t.sheet.hint}
        onPointerDown={(e) => {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          start.current = { y: e.clientY, h: el.current?.getBoundingClientRect().height ?? 0, moved: false };
        }}
        onPointerMove={(e) => {
          const s = start.current;
          if (!s) return;
          const dy = s.y - e.clientY;
          if (Math.abs(dy) > 6) s.moved = true;
          if (s.moved) setDrag(Math.max(heights().peek * 0.8, Math.min(heights().full, s.h + dy)));
        }}
        onPointerUp={() => {
          const s = start.current;
          start.current = null;
          if (s?.moved && drag !== null) setSnap(nearest(drag));
          else setSnap(ORDER[(ORDER.indexOf(snap) + 1) % ORDER.length]!);
          setDrag(null);
        }}
        onClick={(e) => {
          // Intro o espacio (sin puntero): pasa a la siguiente altura.
          if (e.detail === 0) setSnap(ORDER[(ORDER.indexOf(snap) + 1) % ORDER.length]!);
        }}
        onPointerCancel={() => {
          start.current = null;
          setDrag(null);
        }}
        onKeyDown={(e) => {
          const d = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
          if (!d) return;
          e.preventDefault();
          e.stopPropagation();
          setSnap(ORDER[Math.max(0, Math.min(2, ORDER.indexOf(snap) + d))]!);
        }}
      >
        <span aria-hidden="true" />
      </button>
      {children}
    </div>
  );
}
