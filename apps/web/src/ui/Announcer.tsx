import { useEffect, useRef, useState } from "react";
import { PART_BY_ID } from "../devices/laptop/catalog";
import { useExplore } from "../store/explore";
import { MODE_LABEL } from "./ModeBar";

/** Región viva: anuncia selección, modo y despiece (este último al soltar, no en cada paso). */
export function Announcer() {
  const [text, setText] = useState("");
  const selected = useExplore((s) => s.selected);
  const isolated = useExplore((s) => s.isolated);
  const mode = useExplore((s) => s.mode);
  const explode = useExplore((s) => s.explode);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) return;
    const p = selected ? PART_BY_ID.get(selected) : undefined;
    setText(p ? `${p.name} seleccionado${isolated ? ", aislado" : ""}` : "Sin selección");
  }, [selected, isolated]);
  useEffect(() => {
    if (first.current) return;
    setText(`Modo ${MODE_LABEL[mode].toLowerCase()}`);
  }, [mode]);
  useEffect(() => {
    if (first.current) return;
    const id = setTimeout(() => setText(explode === 0 ? "Equipo montado" : `Despiece al ${Math.round(explode * 100)} %`), 450);
    return () => clearTimeout(id);
  }, [explode]);
  useEffect(() => {
    first.current = false;
  }, []);
  return (
    <p className="sr-only" aria-live="polite" role="status">
      {text}
    </p>
  );
}
