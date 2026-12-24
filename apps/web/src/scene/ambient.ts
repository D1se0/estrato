import { Color } from "three";

/**
 * Curva ACES Filmic de three para grises (las matrices de entrada y salida suman 1 por fila,
 * así que un gris sigue siendo gris). Se invierte para que el ciclorama, que pasa por el mapeo
 * tonal del compositor, termine exactamente en los colores de la paleta.
 */
const acesGray = (x: number) => {
  const v = x / 0.6;
  return Math.min(1, Math.max(0, (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081)));
};
function inverseAces(target: number) {
  let lo = 0;
  let hi = 64;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2;
    if (acesGray(mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
/** Color de la paleta (hex sRGB) → valor lineal que, tras ACES, vuelve a ser ese color. */
export function preToneMapped(hex: string) {
  const c = new Color(hex); // ya en lineal
  return new Color(inverseAces(c.r), inverseAces(c.g), inverseAces(c.b));
}
import type { Ambient } from "../store/studio";

/** Parámetros de luz de cada ambiente. La escena interpola entre ellos. */
export type AmbientRig = {
  bgTop: Color;
  bgBottom: Color;
  envIntensity: number;
  keyIntensity: number;
  shadowOpacity: number;
  dustOpacity: number;
};

export const AMBIENTS: Record<Ambient, AmbientRig> = {
  clara: {
    bgTop: preToneMapped("#D3D5D6"),
    bgBottom: preToneMapped("#979B9E"),
    envIntensity: 1.0,
    keyIntensity: 1.6,
    shadowOpacity: 0.55,
    dustOpacity: 0.22,
  },
  profunda: {
    bgTop: preToneMapped("#2C2E31"),
    bgBottom: preToneMapped("#17181A"),
    envIntensity: 0.62,
    keyIntensity: 1.1,
    shadowOpacity: 0.8,
    dustOpacity: 0.14,
  },
};
