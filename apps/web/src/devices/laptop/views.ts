import type { System } from "./registry";

/**
 * Cáscara que se vuelve translúcida en rayos X. Incluye las láminas de la pantalla (ocultan todo lo
 * que hay en la tapa) y las capas del teclado que tapan la placa vista desde arriba.
 */
export const XRAY_SHELL = [
  "chassis.topcase",
  "chassis.bottomcover",
  "display.cover",
  "display.glass",
  "input.keyboard.caps",
  "input.trackpad",
  "power.battery.cells",
];

/**
 * En rayos X estas capas no se dibujan: son láminas paralelas a la cáscara que, translúcidas una
 * sobre otra, solo añadirían velo (y llamadas de dibujo). El contorno de la cáscara ya las sugiere.
 */
export const XRAY_HIDDEN = [
  "chassis.ribs",
  "display.lcd",
  "display.diffuser",
  "display.prism",
  "display.lightguide",
  "display.reflector",
  "display.frame",
  "input.keyboard.plate",
  "input.keyboard.membrane",
  "input.keyboard.rim",
  "input.keyboard.mechanism",
];

/** Orden fijo de sistemas: índice que usa la constelación para iluminar uno. */
export const SYSTEMS: System[] = ["chasis", "pantalla", "entrada", "placa", "memoria", "almacenamiento", "refrigeracion", "energia", "conectividad", "audio"];

/** Rango del plano de corte (mm, X) y su recuadro en YZ con el equipo montado. */
export const SECTION = { x: [-160, 160] as [number, number] };
