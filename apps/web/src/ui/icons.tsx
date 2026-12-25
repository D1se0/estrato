/** Iconos de trazo fino, dibujados a mano: nada de emojis ni librerías. */
const base = { fill: "none", stroke: "currentColor", "aria-hidden": true } as const;

export function CloseIcon() {
  return (
    <svg {...base} width="14" height="14" viewBox="0 0 14 14" strokeWidth="1.5">
      <path d="M3 3l8 8M11 3l-8 8" />
    </svg>
  );
}
export function SearchIcon() {
  return (
    <svg {...base} width="16" height="16" viewBox="0 0 16 16" strokeWidth="1.5">
      <circle cx="7" cy="7" r="4.5" />
      <path d="m10.4 10.4 3.6 3.6" strokeLinecap="round" />
    </svg>
  );
}
export function ChevronIcon({ dir = "right" }: { dir?: "left" | "right" | "up" | "down" }) {
  const d = { right: "m5.5 3 4 4-4 4", left: "M8.5 3 4.5 7l4 4", up: "m3 8.5 4-4 4 4", down: "m3 5.5 4 4 4-4" }[dir];
  return (
    <svg {...base} width="14" height="14" viewBox="0 0 14 14" strokeWidth="1.5">
      <path d={d} />
    </svg>
  );
}
export function HelpIcon() {
  return (
    <svg {...base} width="16" height="16" viewBox="0 0 16 16" strokeWidth="1.4">
      <circle cx="8" cy="8" r="6" />
      <path d="M6.3 6.2a1.8 1.8 0 0 1 3.5.6c0 1.2-1.8 1.4-1.8 2.6" strokeLinecap="round" />
      <circle cx="8" cy="11.6" r="0.4" fill="currentColor" />
    </svg>
  );
}
export function LinkIcon() {
  return (
    <svg {...base} width="16" height="16" viewBox="0 0 16 16" strokeWidth="1.4" strokeLinecap="round">
      <path d="M6.8 9.2a2.6 2.6 0 0 0 3.7 0l2-2a2.6 2.6 0 0 0-3.7-3.7l-.7.7" />
      <path d="M9.2 6.8a2.6 2.6 0 0 0-3.7 0l-2 2a2.6 2.6 0 0 0 3.7 3.7l.7-.7" />
    </svg>
  );
}
export function LearnIcon() {
  return (
    <svg {...base} width="16" height="16" viewBox="0 0 16 16" strokeWidth="1.4" strokeLinejoin="round">
      <path d="M2.5 4.2c2-.8 3.8-.8 5.5.4 1.7-1.2 3.5-1.2 5.5-.4v8c-2-.8-3.8-.8-5.5.4-1.7-1.2-3.5-1.2-5.5-.4z" />
      <path d="M8 4.6v8" />
    </svg>
  );
}
export function MoreIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="3.5" cy="8" r="1.3" />
      <circle cx="8" cy="8" r="1.3" />
      <circle cx="12.5" cy="8" r="1.3" />
    </svg>
  );
}
export function PartsIcon() {
  return (
    <svg {...base} width="16" height="16" viewBox="0 0 16 16" strokeWidth="1.4" strokeLinecap="round">
      <path d="M3 3.5h2M3 8h2M3 12.5h2M7.5 3.5h5.5M9.5 8h3.5M9.5 12.5h3.5M7.5 3.5v9M7.5 8h1M7.5 12.5h1" />
    </svg>
  );
}

/** Icono por sistema: siluetas sencillas que se distinguen sin color. */
export function SystemIcon({ system }: { system: string }) {
  const p = { ...base, width: 18, height: 18, viewBox: "0 0 18 18", strokeWidth: 1.3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (system) {
    case "chasis":
      return <svg {...p}><path d="M2.5 12.5h13l-1 2h-11z" /><path d="M4 12.5V5.5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v7" /></svg>;
    case "pantalla":
      return <svg {...p}><rect x="2.5" y="3.5" width="13" height="9" rx="1" /><path d="M6.5 15h5" /></svg>;
    case "entrada":
      return <svg {...p}><rect x="2" y="5" width="14" height="8" rx="1.2" /><path d="M4.5 7.5h1M7.5 7.5h1M10.5 7.5h1M13 7.5h.5M6 10.5h6" /></svg>;
    case "placa":
      return <svg {...p}><rect x="3" y="3" width="12" height="12" rx="1" /><rect x="6.5" y="6.5" width="5" height="5" /><path d="M8 3v3.5M10 3v3.5M3 8h3.5M3 10h3.5" /></svg>;
    case "memoria":
      return <svg {...p}><rect x="2" y="6" width="14" height="6" rx="0.8" /><path d="M4.5 12v1.5M7 12v1.5M9.5 12v1.5M12 12v1.5M4.5 8h2M8 8h2M11.5 8h2" /></svg>;
    case "almacenamiento":
      return <svg {...p}><rect x="2" y="6.5" width="14" height="5" rx="0.8" /><path d="M14 6.5v5M4.5 9h4.5" /><circle cx="12" cy="9" r="0.6" /></svg>;
    case "refrigeracion":
      return <svg {...p}><circle cx="9" cy="9" r="6" /><path d="M9 9c0-2.5 1-3.5 3-3.8M9 9c2.2 1.2 2.6 2.6 1.9 4.5M9 9c-2.2 1.2-3.6.8-4.8-.8" /></svg>;
    case "energia":
      return <svg {...p}><rect x="2" y="5.5" width="12.5" height="7" rx="1" /><path d="M14.5 7.8h1.5v2.4h-1.5M8.8 6.8 7 9.2h2.5l-1.8 2.3" /></svg>;
    case "conectividad":
      return <svg {...p}><path d="M3 7.5a8.5 8.5 0 0 1 12 0M5.2 9.9a5.3 5.3 0 0 1 7.6 0M7.4 12.2a2.2 2.2 0 0 1 3.2 0" /></svg>;
    default:
      return <svg {...p}><path d="M3 7h3l4-3.5v11L6 11H3z" /><path d="M12.5 6.5a3.5 3.5 0 0 1 0 5" /></svg>;
  }
}
export function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg {...base} width="16" height="16" viewBox="0 0 16 16" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
      <path d="M2.5 6.2h2.2L8 3.5v9L4.7 9.8H2.5z" />
      {on ? (
        <>
          <path d="M10.4 6a2.8 2.8 0 0 1 0 4" />
          <path d="M12.2 4.3a5.2 5.2 0 0 1 0 7.4" />
        </>
      ) : (
        <path d="M10.5 6.2l3 3.6M13.5 6.2l-3 3.6" />
      )}
    </svg>
  );
}
/** Colección: tres fichas apiladas, la primera encendida. */
export function CollectionIcon() {
  return (
    <svg {...base} width="16" height="16" viewBox="0 0 16 16" strokeWidth="1.4">
      <rect x="2" y="5" width="8" height="9" rx="1.5" />
      <path d="M5 3h7.5A1.5 1.5 0 0 1 14 4.5V12" />
    </svg>
  );
}
