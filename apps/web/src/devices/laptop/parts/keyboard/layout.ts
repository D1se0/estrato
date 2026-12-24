import { LAPTOP } from "../../dimensions";

/**
 * Teclado ISO español. Cada tecla: posición del centro (mm), tamaño del capuchón (mm) y leyendas.
 * El Intro ISO es en L y ocupa dos filas; se marca con `shape: "iso-enter"`.
 */
export type Legend = {
  /** Leyenda principal (centrada en letras; abajo en teclas de dos símbolos). */
  main: string;
  /** Símbolo con Mayús (arriba). */
  shift?: string;
  /** Símbolo con Alt Gr (abajo a la derecha). */
  alt?: string;
  /** Texto de función (palabras): más pequeño y alineado abajo a la izquierda. */
  word?: boolean;
  /** Icono dibujado en lugar de texto. */
  icon?: "sistema" | "encendido" | "brillo-menos" | "brillo-mas" | "silencio" | "vol-menos" | "vol-mas" | "retroiluminacion";
};

export type Key = {
  id: string;
  x: number;
  z: number;
  w: number;
  h: number;
  legend: Legend;
  shape?: "iso-enter";
};

type Def = [w: number, legend: Legend | string, id?: string];

const L = (main: string, shift?: string, alt?: string): Legend => ({ main, shift, alt });
const W = (main: string): Legend => ({ main, word: true });

const FN_ROW: Def[] = [
  [1, W("Esc"), "esc"],
  [1, { main: "F1", icon: "silencio" }, "f1"],
  [1, { main: "F2", icon: "vol-menos" }, "f2"],
  [1, { main: "F3", icon: "vol-mas" }, "f3"],
  [1, { main: "F4", icon: "brillo-menos" }, "f4"],
  [1, { main: "F5", icon: "brillo-mas" }, "f5"],
  [1, { main: "F6", icon: "retroiluminacion" }, "f6"],
  [1, W("F7"), "f7"],
  [1, W("F8"), "f8"],
  [1, W("F9"), "f9"],
  [1, W("F10"), "f10"],
  [1, W("F11"), "f11"],
  [1, W("F12"), "f12"],
  [1, W("Supr"), "supr"],
  [1, { main: "", icon: "encendido" }, "encendido"],
];

const ROWS: Def[][] = [
  [
    [1, L("º", "ª", "\\"), "grado"],
    [1, L("1", "!", "|"), "1"],
    [1, L("2", '"', "@"), "2"],
    [1, L("3", "·", "#"), "3"],
    [1, L("4", "$", "~"), "4"],
    [1, L("5", "%", "€"), "5"],
    [1, L("6", "&", "¬"), "6"],
    [1, L("7", "/"), "7"],
    [1, L("8", "("), "8"],
    [1, L("9", ")"), "9"],
    [1, L("0", "="), "0"],
    [1, L("'", "?"), "apostrofo"],
    [1, L("¡", "¿"), "exclamacion"],
    [2, W("⌫"), "retroceso"],
  ],
  [
    [1.5, W("Tab ⇥"), "tab"],
    ..."QWERTYUIOP".split("").map((c): Def => [1, c === "E" ? L("E", undefined, "€") : c, c.toLowerCase()]),
    [1, L("`", "^", "["), "grave"],
    [1, L("+", "*", "]"), "mas"],
  ],
  [
    [1.75, W("Bloq Mayús"), "bloqmayus"],
    ..."ASDFGHJKLÑ".split("").map((c): Def => [1, c, c.toLowerCase()]),
    [1, L("´", "¨", "{"), "agudo"],
    [1, L("ç", "Ç", "}"), "cedilla"],
  ],
  [
    [1.25, W("⇧"), "mayus.izq"],
    [1, L("<", ">"), "menor"],
    ..."ZXCVBNM".split("").map((c): Def => [1, c, c.toLowerCase()]),
    [1, L(",", ";"), "coma"],
    [1, L(".", ":"), "punto"],
    [1, L("-", "_"), "guion"],
    [2.75, W("⇧"), "mayus.der"],
  ],
  [
    [1.25, W("Ctrl"), "ctrl.izq"],
    [1, W("Fn"), "fn"],
    [1, { main: "", icon: "sistema" }, "sistema"],
    [1.25, W("Alt"), "alt"],
    [5.5, W(""), "espacio"],
    [1, W("Alt Gr"), "altgr"],
    [1, W("Ctrl"), "ctrl.der"],
  ],
];

export function buildLayout(): Key[] {
  const k = LAPTOP.keyboard;
  const U = k.unit;
  const left = k.center[0] - k.size[0] / 2;
  const top = k.center[1] - k.size[1] / 2;
  const keys: Key[] = [];
  const legendOf = (l: Legend | string): Legend => (typeof l === "string" ? { main: l } : l);

  // Fila de funciones: 15 teclas que llenan el ancho, a media altura.
  const fnW = (k.size[0] / FN_ROW.length);
  FN_ROW.forEach(([, legend, id], i) => {
    keys.push({
      id: `key.${id}`,
      x: left + fnW * (i + 0.5),
      z: top + (k.fnRowHeight + k.gap) / 2,
      w: fnW - k.gap,
      h: k.fnRowHeight,
      legend: legendOf(legend),
    });
  });

  const rowTop = (r: number) => top + k.fnRowHeight + k.gap + k.rowPitch * r;
  const capH = k.rowPitch - k.gap;

  ROWS.forEach((row, r) => {
    let acc = 0;
    for (const [w, legend, id] of row) {
      keys.push({
        id: `key.${id}`,
        x: left + (acc + w / 2) * U,
        z: rowTop(r) + k.rowPitch / 2,
        w: w * U - k.gap,
        h: capH,
        legend: legendOf(legend),
      });
      acc += w;
    }
  });

  // Intro ISO: 1,5 u arriba (fila 2) y 1,25 u abajo (fila 3), alineado a la derecha.
  const right = left + 15 * U;
  keys.push({
    id: "key.intro",
    x: right - (1.5 * U) / 2,
    z: rowTop(1) + k.rowPitch,
    w: 1.5 * U - k.gap,
    h: k.rowPitch * 2 - k.gap,
    legend: { main: "↵", word: true },
    shape: "iso-enter",
  });

  // Flechas en T invertida: ↑ y ↓ a media altura.
  const arrowsLeft = left + 12 * U;
  const r5 = rowTop(4);
  // El área de un capuchón normal se parte en dos mitades separadas por medio hueco.
  const capTop = r5 + k.gap / 2;
  const half = (capH - k.gap / 2) / 2;
  const upZ = capTop + half / 2;
  const downZ = capTop + capH - half / 2;
  const arrow = (id: string, col: number, z: number, main: string): Key => ({
    id: `key.${id}`, x: arrowsLeft + U * (col + 0.5), z, w: U - k.gap, h: half, legend: { main, word: true },
  });
  keys.push(arrow("izquierda", 0, downZ, "◀"), arrow("arriba", 1, upZ, "▲"), arrow("abajo", 1, downZ, "▼"), arrow("derecha", 2, downZ, "▶"));
  return keys;
}

/** Esquinas del capuchón en L del Intro ISO, en coordenadas locales (centro de la caja envolvente). */
export function isoEnterCorners(key: Key, r: number) {
  const U = LAPTOP.keyboard.unit;
  const g = LAPTOP.keyboard.gap;
  const hw = key.w / 2; // 1,5 u arriba
  const lowerW = 1.25 * U - g;
  const hh = key.h / 2;
  const step = -hh + (LAPTOP.keyboard.rowPitch - g); // borde inferior de la parte ancha
  return [
    { x: hw, z: -hh, r },
    { x: hw, z: hh, r },
    { x: hw - lowerW, z: hh, r },
    { x: hw - lowerW, z: step, r },
    { x: -hw, z: step, r },
    { x: -hw, z: -hh, r },
  ];
}
