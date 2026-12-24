/**
 * Despiece continuo, independiente del dispositivo. Un valor t ∈ [0,1] gobierna todas las capas;
 * cada capa tiene un desplazamiento final (mm, mundo) y una ventana [start, end] con suavizado sin
 * rebote. t = 0 devuelve exactamente la posición de montaje.
 */
export type Vec3 = [number, number, number];
export type ExplodeLayer = {
  id: string;
  label: string;
  offset: Vec3;
  start: number;
  end: number;
  /** Nombres de objeto de la escena que se mueven con la capa. */
  members: string[];
};

/** Arranque lento y parada precisa (cúbica de entrada y salida), sin rebote. */
export function ease(x: number) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function windowProgress(t: number, start: number, end: number) {
  return ease((t - start) / (end - start));
}

export function layerOffset(layer: ExplodeLayer, t: number): Vec3 {
  const k = windowProgress(t, layer.start, layer.end);
  if (k === 0) return [0, 0, 0];
  return [layer.offset[0] * k, layer.offset[1] * k, layer.offset[2] * k];
}

/** Elevación del conjunto para que la capa más baja no baje del suelo de partida (mm). */
export function liftAt(layers: ExplodeLayer[], t: number) {
  let min = 0;
  for (const l of layers) min = Math.min(min, layerOffset(l, t)[1]);
  return min === 0 ? 0 : -min;
}

/** Extensión vertical añadida por el despiece a t (mm): cuánto sube la capa más alta y baja la más baja. */
export function verticalSpread(layers: ExplodeLayer[], t: number) {
  let lo = 0, hi = 0;
  for (const l of layers) {
    const y = layerOffset(l, t)[1];
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  return { lo, hi };
}

/** Amortiguación exponencial hacia el objetivo con velocidad máxima (interrumpible desde el punto actual). */
export function dampToward(value: number, target: number, dt: number, rate = 3.2, maxSpeed = 1.2) {
  const d = target - value;
  if (Math.abs(d) < 1e-4) return target;
  const step = d * (1 - Math.exp(-rate * dt));
  const cap = maxSpeed * dt;
  return value + Math.max(-cap, Math.min(cap, step));
}
