import { type Camera, type Object3D, Vector3 } from "three";
import { stepRuntime } from "../../engine/runtime";

const up = new Vector3();
const toCamera = new Vector3();
const origin = new Vector3();

function ancestorNamed(o: Object3D, name: string): Object3D | null {
  for (let a: Object3D | null = o; a; a = a.parent) if (a.name === name) return a;
  return null;
}

/**
 * Lo que en el taller queda tapado por el propio equipo y no hace falta dibujar (brief §12,
 * llamadas en móvil). Solo casos geométricamente seguros:
 *
 * - Capas internas de la pantalla hasta el paso 13: la tapa sigue cerrada y entera, y quedan
 *   encerradas entre el cristal y la carcasa, se mire desde donde se mire.
 * - Pasos 2–11, equipo boca abajo: capuchones, mecanismo y membrana miran a la mesa y la chapa del
 *   teclado los tapa. Se comprueba con la cámara: si se gira por debajo, se vuelven a dibujar.
 */
export function occludedInWorkshop(o: Object3D, camera: Camera): boolean {
  const s = stepRuntime.s;
  if (s <= 12 && ancestorNamed(o, "display.interior")) return true;
  if (s >= 2 && s <= 11) {
    const kb = ancestorNamed(o, "input.keyboard");
    if (!kb || o.name === "input.keyboard.plate") return false;
    kb.getWorldPosition(origin);
    up.set(0, 1, 0).transformDirection(kb.matrixWorld);
    return up.dot(toCamera.subVectors(camera.position, origin)) < 0;
  }
  return false;
}
