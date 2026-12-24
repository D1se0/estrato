import type { Object3D } from "three";

/**
 * Estado vivo del despiece, mutable y fuera de React: el valor dibujado `t` cambia cada fotograma
 * sin pasar por setState. Quien necesita leerlo (tapa, constelación, cámara) lo lee aquí dentro de su
 * propio useFrame. Módulo sin dependencias de ejecución para que la interfaz pueda importarlo.
 */
export const explodeRuntime = {
  t: 0,
  target: 0,
  /** Objetos que mueve el sistema (la constelación ancla sus puntos a ellos). */
  carriers: new Set<Object3D>(),
};

/** Permite cancelar un vuelo de cámara en curso (el laboratorio, al fijar la cámara). */
export const followControl = { cancel: () => {} };
