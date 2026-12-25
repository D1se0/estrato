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

/**
 * Acceso a la cámara desde la interfaz (enlace compartible), sin importar el bloque 3D: la escena
 * registra aquí sus funciones al montar.
 */
export type SharedPose = { azimuth: number; polar: number; distance: number; target: [number, number, number] };
export const cameraHandle = {
  ready: false,
  read: (): SharedPose | null => null,
  write: (_pose: SharedPose) => {},
  /** Avisa cuando la cámara se detiene tras moverse; devuelve la función para dejar de escuchar. */
  onRest: (_cb: () => void): (() => void) => () => {},
};

/** Brillo de la pantalla (0 apagada, 1 encendida): la entrada la enciende tras abrir la tapa. */
export const screenGlow = { value: 1 };

/** Pide un fotograma desde la interfaz (frameloop "demand"); la escena lo registra al montar. */
export const renderHandle = { invalidate: () => {} };
