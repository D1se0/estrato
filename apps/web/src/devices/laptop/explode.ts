import type { ExplodeLayer } from "../../engine/explode";

/**
 * Capas del despiece (sección 7.3). Desplazamientos en mm, mundo. La tapa se cierra entre 0 y 0,12.
 *
 * Regla de orden: si una pieza A está encima de otra B y se solapan en planta, A se desplaza al menos
 * lo mismo que B y empieza antes (o a la vez) con la misma duración; así la distancia entre ambas
 * nunca disminuye y nada se atraviesa. La prueba `explode.test.ts` lo comprueba con el registro.
 *
 * Los puertos salen primero hacia fuera por sus propias aberturas (tienen su mismo contorno) y
 * después sube la carcasa: verticalmente no podrían salir sin cruzar la pared.
 *
 * Las capas de la pantalla subdividen el «panel» del brief (+235) para que se lean por separado.
 */
export const LID_CLOSE: [number, number] = [0, 0.12];
const D = 0.45;
const up = (id: string, label: string, y: number, start: number, members: string[]): ExplodeLayer => ({ id, label, offset: [0, y, 0], start, end: start + D, members });

export const LAYERS: ExplodeLayer[] = [
  up("lid.cover", "Tapa exterior", 280, 0.12, ["display.cover", "display.hinges", "io.antennas", "cable.antenna.main.lid", "cable.antenna.aux.lid"]),
  // Electrónica plegada detrás del bastidor: placa fuente, COF, cámara y sus cables.
  up("display.electronics", "Placa fuente y cámara", 272, 0.13, ["display.cof", "display.sourcepcb", "display.cameramodule", "cable.display.lid", "cable.camera"]),
  up("display.frame", "Bastidor", 264, 0.135, ["display.frame"]),
  up("display.reflector", "Reflector", 257, 0.15, ["display.reflector"]),
  up("display.lightguide", "Guía de luz y LED", 248, 0.165, ["display.lightguide", "display.ledstrip"]),
  up("display.prism", "Lámina prismática", 240, 0.18, ["display.prism"]),
  up("display.diffuser", "Difusor", 232, 0.195, ["display.diffuser"]),
  up("display.panel", "Panel LCD", 220, 0.21, ["display.lcd"]),
  up("display.glass", "Marco y cristal", 195, 0.225, ["display.glass", "display.camera"]),
  up("chassis.topcase", "Carcasa superior", 135, 0.3, ["chassis.topcase", "chassis.ribs", "chassis.hinges"]),
  up("input.keycaps", "Capuchones", 110, 0.32, ["input.keyboard.caps"]),
  up("input.mechanism", "Tijeras y cúpulas", 100, 0.335, ["input.keyboard.mechanism"]),
  up("input", "Teclado y panel táctil", 90, 0.35, ["input.keyboard.plate", "input.keyboard.membrane", "input.keyboard.rim", "input.trackpad", "cable.keyboard", "cable.trackpad"]),
  { id: "io.ports.left", label: "Puertos", offset: [-16, 0, 0], start: 0.12, end: 0.3, members: ["io.hdmi", "io.usbc.left.1", "io.usbc.left.2"] },
  { id: "io.ports.right", label: "Puertos", offset: [16, 0, 0], start: 0.12, end: 0.3, members: ["io.usba", "io.usbc.right", "io.audio"] },
  up("board", "Placa base", 0, 0.3, ["cable.fan.left", "cable.fan.right"]),
  up("modules", "RAM, SSD y Wi-Fi", -30, 0.24, ["memory.ram.1", "memory.ram.2", "storage.ssd", "io.wifi", "cable.antenna.main", "cable.antenna.aux"]),
  up("power", "Batería y altavoces", -45, 0.21, ["power.battery", "audio.speaker.left", "audio.speaker.right", "cable.battery", "cable.speaker.left", "cable.speaker.right"]),
  up("cooling", "Refrigeración", -80, 0.18, ["cooling"]),
  up("chassis.bottomcover", "Tapa inferior", -145, 0.15, ["chassis.bottomcover"]),
  // Los tornillos son hijos de la tapa inferior en la escena: el motor resta el desplazamiento del padre.
  up("chassis.screws", "Tornillos", -180, 0.12, ["chassis.screws"]),
];

/** Capa de cada pieza del registro (para la prueba de no interpenetración). */
export function layerOfRegistryPart(id: string): string {
  const rules: [RegExp, string][] = [
    [/^chassis\.bottomcover$/, "chassis.bottomcover"],
    [/^chassis\.(boss|boardboss|post|ribs|hinge|topcase)/, "chassis.topcase"],
    [/^input\.keyboard$|^input\.trackpad$|^cable\.(keyboard|trackpad)$/, "input"],
    [/^(memory\.|storage\.|io\.wifi|cable\.antenna\.(main|aux)$)/, "modules"],
    [/^(power\.battery|audio\.|cable\.(battery|speaker))/, "power"],
    // Los cables de ventilador pasan por encima de las antenas: se quedan enchufados en la placa.
    [/^cooling\.(fan|fins|coldplate|heatpipe|bracket)/, "cooling"],
    [/^io\.(hdmi|usbc\.left)/, "io.ports.left"],
    [/^io\.(usba|usbc\.right|audio)/, "io.ports.right"],
    [/^(board\.|power\.vrm|cable\.display\.base|cable\.fan)/, "board"],
    [/^display\.(cof|sourcepcb|edp|camera)|^cable\.(display\.lid|camera)/, "display.electronics"],
    [/^display\.lcd/, "display.panel"],
    [/^display\.diffuser/, "display.diffuser"],
    [/^display\.prism/, "display.prism"],
    [/^display\.(lightguide|ledstrip)/, "display.lightguide"],
    [/^display\.reflector/, "display.reflector"],
    [/^display\.frame/, "display.frame"],
    [/^(display\.hinge|io\.antenna|cable\.antenna\..*\.lid)/, "lid.cover"],
  ];
  for (const [re, layer] of rules) if (re.test(id)) return layer;
  throw new Error(`Pieza sin capa de despiece: ${id}`);
}
