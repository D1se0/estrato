import type { DeviceKind, DeviceSummary } from "./schema.js";

type L = { es: string; en: string };
const soon = (kind: DeviceKind, name: L, tagline: L, highlights: L[]): DeviceSummary => ({
  slug: kind,
  kind,
  status: "en-preparacion",
  name,
  tagline,
  highlights,
  partCount: 0,
});

/**
 * Catálogo de dispositivos. Solo el portátil está construido; el resto se anuncia como
 * «próximamente», sin aparentar que funciona. Cada uno se construirá como el portátil: modelo
 * propio, piezas, despiece, taller y contenido en dos idiomas (ver README, «Añadir un dispositivo»).
 */
export const catalog: DeviceSummary[] = [
  {
    slug: "portatil-14",
    kind: "portatil",
    status: "disponible",
    name: { es: "Portátil de 14 pulgadas", en: "14-inch laptop" },
    tagline: {
      es: "Un portátil genérico de gama media-alta, de la carcasa al último tornillo.",
      en: "A generic upper-midrange laptop, from the case to the last screw.",
    },
    highlights: [
      { es: "Placa base", en: "Motherboard" },
      { es: "Refrigeración", en: "Cooling" },
      { es: "Taller en 13 pasos", en: "13-step workshop" },
    ],
    // Piezas explorables, sin contar el equipo entero (lo comprueba tests/unit/content.test.ts).
    partCount: 33,
  },
  soon(
    "movil",
    { es: "Teléfono móvil", en: "Smartphone" },
    { es: "Todo cabe en 8 mm: placa en sándwich, batería de bolsa y cámaras apiladas.", en: "Everything fits in 8 mm: sandwich board, pouch battery and stacked cameras." },
    [
      { es: "Placa en sándwich", en: "Sandwich board" },
      { es: "Batería de bolsa", en: "Pouch battery" },
      { es: "Módulo de cámaras", en: "Camera module" },
    ],
  ),
  soon(
    "sobremesa",
    { es: "Torre de sobremesa", en: "Desktop tower" },
    { es: "Espacio de sobra y piezas estándar: el ordenador que se monta a mano.", en: "Room to spare and standard parts: the computer you build by hand." },
    [
      { es: "Fuente de alimentación", en: "Power supply" },
      { es: "Flujo de aire", en: "Airflow" },
      { es: "Cableado", en: "Cable routing" },
    ],
  ),
  soon(
    "grafica",
    { es: "Tarjeta gráfica", en: "Graphics card" },
    { es: "Un ordenador dentro del ordenador, con su propia memoria y su propia refrigeración.", en: "A computer inside the computer, with its own memory and its own cooling." },
    [
      { es: "Chip gráfico y memoria", en: "GPU and memory" },
      { es: "Fases de alimentación", en: "Power stages" },
      { es: "Disipador y ventiladores", en: "Heatsink and fans" },
    ],
  ),
  soon(
    "placa-base",
    { es: "Placa base", en: "Motherboard" },
    { es: "El mapa de carreteras del equipo: zócalo, ranuras y las pistas que lo unen todo.", en: "The device's road map: socket, slots and the traces that join it all." },
    [
      { es: "Zócalo del procesador", en: "CPU socket" },
      { es: "Ranuras de memoria y PCIe", en: "Memory and PCIe slots" },
      { es: "Capas de la placa", en: "Board layers" },
    ],
  ),
  soon(
    "tableta",
    { es: "Tableta", en: "Tablet" },
    { es: "Casi toda pantalla y batería, sin ventilador y con el cristal pegado.", en: "Almost all screen and battery, fanless, with the glass glued on." },
    [
      { es: "Pantalla laminada", en: "Laminated display" },
      { es: "Celdas en paralelo", en: "Parallel cells" },
      { es: "Disipación pasiva", en: "Passive cooling" },
    ],
  ),
  soon(
    "consola",
    { es: "Consola portátil", en: "Handheld console" },
    { es: "Un ordenador entero entre dos mandos, que respira por arriba.", en: "A whole computer between two controllers, breathing through the top." },
    [
      { es: "Joysticks magnéticos", en: "Magnetic sticks" },
      { es: "Ventilador centrífugo", en: "Blower fan" },
      { es: "Gatillos con muelle", en: "Spring triggers" },
    ],
  ),
  soon(
    "consola-sobremesa",
    { es: "Consola de sobremesa", en: "Home console" },
    { es: "Un chip que une procesador y gráfica, un SSD que carga en segundos y un gran ventilador.", en: "One chip for CPU and graphics, an SSD that loads in seconds and one big fan." },
    [
      { es: "Procesador y gráfica en un chip", en: "CPU and GPU on one chip" },
      { es: "Metal líquido", en: "Liquid metal" },
      { es: "Ventilador de gran diámetro", en: "Large-diameter fan" },
    ],
  ),
  soon(
    "monitor",
    { es: "Monitor", en: "Monitor" },
    { es: "Capas de luz y cristal líquido, y una placa que traduce la señal en píxeles.", en: "Layers of light and liquid crystal, and a board that turns the signal into pixels." },
    [
      { es: "Retroiluminación", en: "Backlight" },
      { es: "Panel de cristal líquido", en: "Liquid-crystal panel" },
      { es: "Placa controladora", en: "Controller board" },
    ],
  ),
  soon(
    "reloj",
    { es: "Reloj inteligente", en: "Smartwatch" },
    { es: "Sensores contra la piel, carga sin contactos y estanco al agua.", en: "Sensors against the skin, contactless charging and water sealing." },
    [
      { es: "Sensor de pulso óptico", en: "Optical heart sensor" },
      { es: "Carga inductiva", en: "Inductive charging" },
      { es: "Juntas estancas", en: "Water seals" },
    ],
  ),
  soon(
    "auriculares",
    { es: "Auriculares inalámbricos", en: "Wireless earbuds" },
    { es: "Una batería del tamaño de una lenteja y un estuche que es cargador.", en: "A battery the size of a lentil and a case that is a charger." },
    [
      { es: "Microbatería", en: "Micro battery" },
      { es: "Antena y radio", en: "Antenna and radio" },
      { es: "Estuche cargador", en: "Charging case" },
    ],
  ),
  soon(
    "router",
    { es: "Router Wi‑Fi", en: "Wi‑Fi router" },
    { es: "Radios, antenas y un conmutador: el camino de cada paquete en casa.", en: "Radios, antennas and a switch: the path of every packet at home." },
    [
      { es: "Antenas", en: "Antennas" },
      { es: "Radios de 2,4 y 5 GHz", en: "2.4 and 5 GHz radios" },
      { es: "Conmutador de red", en: "Network switch" },
    ],
  ),
];
