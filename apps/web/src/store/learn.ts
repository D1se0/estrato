import { create } from "zustand";

/** Retos de la sección 7.8. «find»: encontrar una pieza por su descripción. «order»: ordenar pasos. */
export type Challenge =
  | { kind: "find"; index: number; result: "pending" | "ok" | "revealed"; wrong: string | null }
  | { kind: "order"; items: number[]; checked: boolean };

/** Pasos que se ordenan: uno de cada fase del desmontaje, para que el orden tenga una razón clara. */
export const ORDER_STEPS = [1, 3, 5, 6, 9, 11, 13];

/** Barajado determinista (semilla fija por ronda): las pruebas y las capturas son reproducibles. */
export function shuffled<T>(list: T[], seed: number): T[] {
  const out = list.slice();
  let x = (seed * 2654435761) >>> 0 || 1;
  const rand = () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  // Nunca se entrega ya ordenado.
  if (out.every((v, i) => v === list[i])) [out[0], out[1]] = [out[1]!, out[0]!];
  return out;
}

type LearnState = {
  challenge: Challenge | null;
  round: number;
  startFind: (index?: number) => void;
  answer: (partId: string, correct: string) => void;
  reveal: () => void;
  startOrder: () => void;
  move: (from: number, to: number) => void;
  check: () => void;
  close: () => void;
};

export const useLearn = create<LearnState>((set, get) => ({
  challenge: null,
  round: 0,
  startFind: (index) => {
    const cur = get().challenge;
    const next = index ?? (cur?.kind === "find" ? cur.index + 1 : 0);
    set({ challenge: { kind: "find", index: next, result: "pending", wrong: null } });
  },
  answer: (partId, correct) => {
    const c = get().challenge;
    if (c?.kind !== "find" || c.result !== "pending") return;
    set({ challenge: partId === correct ? { ...c, result: "ok", wrong: null } : { ...c, wrong: partId } });
  },
  reveal: () => {
    const c = get().challenge;
    if (c?.kind === "find") set({ challenge: { ...c, result: "revealed", wrong: null } });
  },
  startOrder: () => {
    const round = get().round + 1;
    set({ round, challenge: { kind: "order", items: shuffled(ORDER_STEPS, round), checked: false } });
  },
  move: (from, to) => {
    const c = get().challenge;
    if (c?.kind !== "order" || to < 0 || to >= c.items.length) return;
    const items = c.items.slice();
    const [it] = items.splice(from, 1);
    items.splice(to, 0, it!);
    set({ challenge: { ...c, items, checked: false } });
  },
  check: () => {
    const c = get().challenge;
    if (c?.kind === "order") set({ challenge: { ...c, checked: true } });
  },
  close: () => set({ challenge: null }),
}));
