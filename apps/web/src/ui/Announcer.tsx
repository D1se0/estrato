import { useEffect, useRef, useState } from "react";
import { matchParts, PART_BY_ID } from "../devices/laptop/catalog";
import { contentNow, useLocale } from "../i18n/locale";
import { uiNow } from "../i18n/ui";
import { filterActive, useExplore } from "../store/explore";
import { activeStep } from "./WorkshopPanel";

/**
 * Región viva: anuncia selección, modo, despiece (al soltar, no en cada paso), paso del taller,
 * filtros e idioma.
 */
export function Announcer() {
  const [text, setText] = useState("");
  const selected = useExplore((s) => s.selected);
  const isolated = useExplore((s) => s.isolated);
  const mode = useExplore((s) => s.mode);
  const explode = useExplore((s) => s.explode);
  const step = useExplore((s) => s.step);
  const workshop = useExplore((s) => s.workshop);
  const filter = useExplore((s) => s.filter);
  const locale = useLocale((s) => s.locale);
  const first = useRef(true);
  const say = (f: () => string) => {
    if (!first.current) setText(f());
  };
  useEffect(() => {
    say(() => {
      const p = selected ? PART_BY_ID.get(selected) : undefined;
      const name = p ? contentNow()?.parts[p.contentKey]?.name : undefined;
      return name ? uiNow().announce.selected(name, isolated) : uiNow().announce.none;
    });
  }, [selected, isolated]);
  useEffect(() => say(() => uiNow().announce.mode(uiNow().modes[mode])), [mode]);
  useEffect(() => {
    if (first.current) return;
    const id = setTimeout(() => setText(explode === 0 ? uiNow().announce.closed : uiNow().announce.explode(Math.round(explode * 100))), 450);
    return () => clearTimeout(id);
  }, [explode]);
  useEffect(() => {
    if (!workshop || step === 0) return;
    say(() => {
      const s = useExplore.getState();
      const cur = activeStep(step, s.direction);
      const c = contentNow()?.steps[cur.n - 1];
      return c ? uiNow().announce.step(cur.n, s.direction > 0 ? c.title : c.assemble) : "";
    });
  }, [step, workshop]);
  useEffect(() => {
    if (filterActive(filter)) say(() => uiNow().announce.filter(matchParts(filter).length));
  }, [filter]);
  useEffect(() => say(() => uiNow().announce.language), [locale]);
  useEffect(() => {
    first.current = false;
  }, []);
  return (
    <p className="sr-only" aria-live="polite" role="status">
      {text}
    </p>
  );
}
