import { useStudio } from "../store/studio";

/** Conmutador de ambiente. Cambia la interfaz y la luz 3D a la vez. */
export function AmbientToggle() {
  const ambient = useStudio((s) => s.ambient);
  const toggle = useStudio((s) => s.toggleAmbient);
  const next = ambient === "clara" ? "Ceniza profunda" : "Ceniza clara";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Cambiar a ambiente ${next}`}
      aria-pressed={ambient === "profunda"}
      className="seg seg--plain pointer-events-auto shrink-0"
    >
      <span aria-hidden="true" className="relative block h-4 w-4 overflow-hidden rounded-full border border-[color:var(--ink-soft)]">
        <span
          className="absolute inset-y-0 left-1/2 right-0 bg-[color:var(--ink)] transition-transform duration-[var(--dur-ui-slow)]"
          style={{ transform: ambient === "profunda" ? "translateX(-100%)" : "translateX(0)" }}
        />
      </span>
      <span className="hidden whitespace-nowrap sm:inline">{ambient === "clara" ? "Ceniza clara" : "Ceniza profunda"}</span>
    </button>
  );
}
