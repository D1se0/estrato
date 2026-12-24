import type { DeviceContent } from "@estrato/content";
import { PARTS, type Part } from "./catalog";

/** Minúsculas, sin tildes ni signos: «Térmica» y «termica» son lo mismo. */
export function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9ñ.\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type Entry = { part: Part; name: string; terms: string[] };

/** Índice de búsqueda: nombre, número de pieza y sinónimos del idioma activo, más los del otro idioma. */
export function buildIndex(primary: DeviceContent, secondary?: DeviceContent | null): Entry[] {
  return PARTS.map((part) => {
    const a = primary.parts[part.contentKey]!;
    const b = secondary?.parts[part.contentKey];
    const terms = [a.name, part.partNo, ...a.synonyms, ...(b ? [b.name, ...b.synonyms] : [])].map(normalize);
    return { part, name: a.name, terms };
  });
}

/**
 * Puntuación: coincidencia exacta con un término > el término empieza por la consulta > alguna palabra
 * del término empieza por ella > la contiene. Una consulta de varias palabras debe casar entera con
 * un término. A igualdad, gana la pieza menos profunda y después el nombre más corto.
 */
export function search(index: Entry[], query: string, limit = 6): Part[] {
  const q = normalize(query);
  if (!q) return [];
  const scored: { part: Part; score: number; len: number }[] = [];
  for (const e of index) {
    let best = 0;
    for (const t of e.terms) {
      let s = 0;
      if (t === q) s = 100;
      else if (t.startsWith(q)) s = 80 - Math.min(20, t.length - q.length);
      else if (t.split(" ").some((w) => w.startsWith(q))) s = 55;
      else if (q.length >= 3 && t.includes(q)) s = 30;
      if (s > best) best = s;
    }
    if (best > 0) scored.push({ part: e.part, score: best, len: e.name.length });
  }
  const depth = (p: Part) => {
    let d = 0;
    for (let c: Part | undefined = p; c?.parentId; c = PARTS.find((x) => x.id === c!.parentId)) d++;
    return d;
  };
  scored.sort((a, b) => b.score - a.score || depth(a.part) - depth(b.part) || a.len - b.len);
  return scored.slice(0, limit).map((s) => s.part);
}
