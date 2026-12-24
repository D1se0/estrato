import { LAPTOP } from "../devices/laptop/dimensions";
import { useStudio } from "../store/studio";

/** Abre o cierra la tapa. Se puede pulsar a mitad de movimiento: invierte desde el punto actual. */
export function LidToggle() {
  const angle = useStudio((s) => s.lidAngle);
  const setLid = useStudio((s) => s.setLid);
  const open = angle > 0;
  return (
    <button
      type="button"
      onClick={() => setLid(open ? 0 : LAPTOP.hinge.rest)}
      aria-pressed={open}
      className="glass pointer-events-auto flex h-11 min-w-11 shrink-0 items-center justify-center gap-3 px-3.5 text-[14px] font-[520] active:scale-[0.98] sm:px-4"
    >
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <path d="M2.5 14.5h13" />
        <path
          d={open ? "M4 14.5 6 4.5h8.5" : "M4 13h10.5"}
          style={{ transition: "d var(--dur-ui-slow) var(--ease-metal)" }}
        />
      </svg>
      <span className="hidden whitespace-nowrap sm:inline">{open ? "Cerrar tapa" : "Abrir tapa"}</span>
      <span className="sr-only sm:hidden">{open ? "Cerrar tapa" : "Abrir tapa"}</span>
    </button>
  );
}
