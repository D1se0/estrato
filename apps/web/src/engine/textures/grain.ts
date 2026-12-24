import { DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, RGBAFormat, UnsignedByteType } from "three";
import { rng } from "../random";

/**
 * Mapas de grano procedurales y teselables (normal + rugosidad) para superficies metálicas
 * granalladas. Son datos, no color: espacio lineal (NoColorSpace).
 */
export type GrainOptions = {
  size?: number;
  seed?: number;
  /** Intensidad del relieve en la normal. */
  strength?: number;
  /** Rugosidad media y amplitud de su variación (canal G). */
  roughness?: number;
  roughnessJitter?: number;
  /** Direccionalidad: 0 = granallado isótropo, 1 = cepillado en X. */
  brushed?: number;
};

function tileableHeight(size: number, seed: number, brushed: number): Float32Array {
  const r = rng(seed);
  const white = new Float32Array(size * size);
  for (let i = 0; i < white.length; i++) white[i] = r();
  const h = new Float32Array(size * size);
  const at = (x: number, y: number) => white[((y + size) % size) * size + ((x + size) % size)]!;
  // Desenfoque pequeño (granallado) y, opcionalmente, estirado en X (cepillado).
  const rx = 1 + Math.round(brushed * 12);
  const ry = 1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let s = 0;
      let c = 0;
      for (let dy = -ry; dy <= ry; dy++)
        for (let dx = -rx; dx <= rx; dx++) {
          const w = 1 / (1 + dx * dx * 0.15 + dy * dy);
          s += at(x + dx, y + dy) * w;
          c += w;
        }
      h[y * size + x] = s / c;
    }
  }
  return h;
}

function toTexture(data: Uint8Array, size: number) {
  const t = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.colorSpace = NoColorSpace;
  t.needsUpdate = true;
  return t;
}

const cache = new Map<string, { normal: DataTexture; roughness: DataTexture }>();

export function grainMaps(opts: GrainOptions = {}) {
  const { size = 256, seed = 7, strength = 1.6, roughness = 0.38, roughnessJitter = 0.06, brushed = 0 } = opts;
  const key = JSON.stringify([size, seed, strength, roughness, roughnessJitter, brushed]);
  const hit = cache.get(key);
  if (hit) return hit;

  const h = tileableHeight(size, seed, brushed);
  const n = new Uint8Array(size * size * 4);
  const ro = new Uint8Array(size * size * 4);
  const H = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)]!;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
      const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      n[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      n[i + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      n[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      n[i + 3] = 255;
      const rv = roughness + (H(x, y) - 0.5) * 2 * roughnessJitter;
      const v = Math.round(Math.min(1, Math.max(0, rv)) * 255);
      ro[i] = v;
      ro[i + 1] = v; // three lee la rugosidad del canal G
      ro[i + 2] = v;
      ro[i + 3] = 255;
    }
  const maps = { normal: toTexture(n, size), roughness: toTexture(ro, size) };
  cache.set(key, maps);
  return maps;
}
