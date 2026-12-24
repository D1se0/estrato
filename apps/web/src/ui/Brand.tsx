import { useUI } from "../i18n/ui";

export function Brand() {
  const t = useUI();
  return (
    <div className="pointer-events-auto select-none">
      <p className="text-[22px] font-[640] leading-none tracking-[0.18em] uppercase">Estrato</p>
      <p className="mono mt-2 hidden whitespace-nowrap min-[480px]:block text-[12px] leading-tight text-[color:var(--ink-soft)]">{t.app.subtitle}</p>
    </div>
  );
}
