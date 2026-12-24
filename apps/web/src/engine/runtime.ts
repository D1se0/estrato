import type { Object3D } from "three";

/**
 * Estado vivo del despiece y del taller, mutable y fuera de React: los valores dibujados cambian
 * cada fotograma sin pasar por setState. Quien necesita leerlos (tapa, constelación, cámara) lo hace
 * dentro de su propio useFrame. Módulo sin dependencias de ejecución: la interfaz puede importarlo.
 */
export const explodeRuntime = {
  t: 0,
  target: 0,
  /** Objetos que mueve el sistema (la constelación ancla sus puntos a ellos). */
  carriers: new Set<Object3D>(),
};

/** Taller: s = 0 montado, s = n paso n terminado. */
export const stepRuntime = { s: 0, target: 0 };

/** Permite cancelar un vuelo de cámara en curso (el laboratorio, al fijar la cámara). */
export const followControl = { cancel: () => {} };
