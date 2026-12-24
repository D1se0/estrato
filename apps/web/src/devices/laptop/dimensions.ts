/**
 * Única fuente de medidas del portátil, en milímetros.
 * Origen: centro de la planta de la base. X a la derecha, Y arriba (Y=0 cara inferior), Z hacia el usuario.
 */
const BASE_H = 11.5;
const LID_T = 5;
const CLOSED_GAP = 0.3;

export const LAPTOP = {
  base: {
    width: 312,
    depth: 221,
    height: BASE_H,
    cornerRadius: 9,
    /** Chaflán inferior que afina la silueta: retranqueo en Y=0 y altura a la que termina. */
    underCut: { inset: 4.2, height: 4.5 },
    topEdgeRadius: 0.8,
    /** Grosor de las paredes de la carcasa superior. */
    wall: 1.2,
    /** Cubierta (reposamanos): de Y=10 a Y=11,5. */
    deck: { bottom: 10, thickness: 1.5 },
  },

  bottomCover: {
    thickness: 1,
    /** Holgura entre la tapa inferior y la pared (junta visible). */
    gap: 0.25,
    edgeRadius: 0.3,
    /** Rejillas de admisión bajo los ventiladores: ranuras en círculo. */
    intake: { centers: [[-108, -62], [108, -62]] as [number, number][], radius: 29, slot: { w: 1.5, l: 11, pitchX: 3.4, pitchZ: 13.6 } },
    /** Rejillas de altavoz: taladros Ø1 en retícula. */
    speakerGrille: { centers: [[-139, 58], [139, 58]] as [number, number][], size: [12, 64] as [number, number], hole: 1.1, pitch: 2.1 },
    /**
     * Tornillos Torx T5 de la tapa inferior (X, Z). Cada uno rosca en una torreta de la carcasa
     * superior, así que solo pueden ir donde una columna de Y=1 a Y=10 no toca nada: esquinas,
     * hueco central trasero entre los tubos de calor y franja delantera a los lados del panel táctil.
     */
    screws: [
      [-143, -100], [143, -100], [-143, 100.5], [143, 100.5],
      [-12, -101.5], [12, -101.5],
      [-75, 101.5], [75, 101.5],
    ] as [number, number][],
    /** Torretas de la carcasa superior que reciben esos tornillos. */
    boss: { outer: 3.6, inner: 1.6 },
    screwHead: { diameter: 4.6, height: 0.55 },
    /** Patas de goma: dos barras longitudinales. */
    feet: [
      { x: 0, z: -92, length: 140, width: 6.5, height: 1.6 },
      { x: 0, z: 95, length: 132, width: 6.5, height: 1.6 },
    ],
  },

  keyboard: {
    size: [275, 98] as [number, number],
    center: [0, -31] as [number, number],
    /** Paso entre teclas (unidad «u») y separación. */
    unit: 275 / 15,
    rowPitch: 17.6,
    fnRowHeight: 7.6,
    gap: 2.4,
    capThickness: 1.2,
    capTop: 11.3,
    dish: 0.18,
    capRadius: 1.1,
    /** Fondo retroiluminado visible entre teclas. */
    floorY: 9.0,
    plateBottom: 7.2,
    /** Hueco de la cubierta alrededor del teclado. */
    wellMargin: 1.6,
    wellRadius: 3,
  },

  trackpad: {
    size: [130, 78] as [number, number],
    center: [0, 64] as [number, number],
    top: 11.3,
    glassThickness: 0.9,
    bottom: 7.6,
    radius: 3.6,
    clearance: 0.35,
  },

  lid: {
    width: 312,
    depth: 221,
    thickness: LID_T,
    cornerRadius: 9,
    /** Canto totalmente redondeado: semicírculo de radio grosor/2 (gira sobre su propio eje). */
    edgeRadius: LID_T / 2,
    /** Cristal frontal: retranqueo desde el canto y hundimiento respecto a la cara. */
    glass: { inset: 3.0, recess: 0.12, thickness: 0.55, radius: 6.4 },
    /** Área activa 14" 16:10. Distancias medidas en el sistema local de la tapa. */
    active: { width: 301.6, height: 188.5, topBezel: 6.5 },
    camera: { lens: 2.6, ring: 4.2, ledOffset: 6 },
  },

  closedGap: CLOSED_GAP,

  /**
   * Eje de la bisagra. El brief lo sitúa en Z=−104, Y=11,5; se desplaza al centro del canto
   * redondeado de la tapa (Z=−108, Y=14,3) para que la tapa gire sobre sí misma sin invadir la base.
   * Ver DECISIONS.md.
   */
  hinge: {
    z: -221 / 2 + LID_T / 2,
    y: BASE_H + CLOSED_GAP + LID_T / 2,
    openMin: 0,
    openMax: 135,
    rest: 110,
    /** Bisagras internas (fase 3): ±62 en X, 28 × 9 mm. */
    x: 62,
    size: [28, 9] as [number, number],
  },

  /** Puertos: 10 mm de profundidad, centro vertical común en el tramo recto de la pared. */
  ports: {
    centerY: 7.15,
    depth: 10,
    items: [
      { id: "io.hdmi", side: -1, z: -15.5, kind: "hdmi" },
      { id: "io.usbc.left.1", side: -1, z: -1, kind: "usbc" },
      { id: "io.usbc.left.2", side: -1, z: 11, kind: "usbc" },
      { id: "io.usba", side: 1, z: -15, kind: "usba" },
      { id: "io.usbc.right", side: 1, z: 0, kind: "usbc" },
      { id: "io.audio", side: 1, z: 11, kind: "audio" },
    ] as const,
    /** Abertura (ancho en Z × alto en Y) y radio de cada tipo. */
    openings: {
      usbc: { w: 8.9, h: 3.2, r: 1.6 },
      usba: { w: 12.6, h: 4.9, r: 0.5 },
      hdmi: { w: 14.4, h: 4.6, r: 0.4 },
      audio: { w: 4.6, h: 4.6, r: 2.3 },
    },
    chamfer: 0.35,
  },

  /**
   * Interior (sección 4.3 del brief, ajustada; ver DECISIONS.md). Centros (X, Z) y rangos Y en mm.
   * Los componentes de la placa miran hacia abajo: quedan por debajo de Y=5,8.
   */
  board: {
    /** Placa: zona central y brazos laterales, una sola pieza en T invertida. */
    central: { x: 0, z: -40, w: 148, d: 116 },
    arms: { x: 109.7, z: -5, w: 71.4, d: 46 },
    y: [5.8, 6.8] as [number, number],
    radius: 2,
    /** Tornillos de la placa a la carcasa superior (X, Z): torretas por encima de la placa. */
    screws: [[-60, -92], [60, -92], [-142, 14], [142, 14]] as [number, number][],
  },
  cpu: { x: -34, z: -58, w: 50, d: 25, y: [4.4, 5.8] as [number, number], die: [24, 11] as [number, number], dieT: 0.5 },
  gpu: { x: 38, z: -58, w: 37, d: 37, y: [4.4, 5.8] as [number, number], die: [16, 13] as [number, number], dieT: 0.5 },
  vram: { size: [14, 12] as [number, number], y: [4.6, 5.8] as [number, number], at: [[66, -68], [66, -48], [28, -86], [48, -86]] as [number, number][] },
  vrm: { x: -34, z: -32, w: 50, d: 8, y: [3.8, 5.8] as [number, number], phases: 5 },
  ram: {
    module: [69.6, 30] as [number, number],
    at: [[-37, -8], [-110, -8]] as [number, number][],
    /** Módulo tumbado bajo la placa; el zócalo va en su canto trasero (Z menor). */
    y: [1.6, 5.8] as [number, number],
    pcbY: 2.6,
    pcbT: 1.2,
    socket: { w: 70, d: 4.2 },
  },
  ssd: { x: 45, z: -8, w: 80, d: 22, y: [3, 5.8] as [number, number], pcbY: 4.2, pcbT: 0.8 },
  wifi: { x: 108, z: -8, w: 30, d: 22, y: [3, 5.8] as [number, number], pcbY: 4.2, pcbT: 0.8 },
  rtc: { x: 133, z: -14, d: 12, y: [3.8, 5.8] as [number, number] },
  fans: { at: [[-108, -62], [108, -62]] as [number, number][], size: 62, y: [1.3, 6.3] as [number, number], blades: 47 },
  fins: { at: [[-104.25, -100], [104.25, -100]] as [number, number][], size: [52, 8] as [number, number], y: [3.2, 6.5] as [number, number], pitch: 1.1, t: 0.15 },
  coldPlate: { y: [3.2, 4.4] as [number, number], margin: 1.5 },
  /**
   * Tubos de calor aplanados (6 mm de ancho, Y 1,7–3,2). Recorridos en (X, Z): bajan desde la placa
   * fría hacia la trasera y giran bajo las aletas. Dos salen de la CPU hacia la izquierda; uno de la GPU,
   * hacia la derecha.
   */
  heatpipes: {
    width: 6,
    y: [1.7, 3.2] as [number, number],
    bend: 7,
    paths: [
      { id: "cooling.heatpipe.1", from: "cpu", pts: [[-44, -52], [-44, -96.5], [-129, -96.5]] },
      { id: "cooling.heatpipe.2", from: "cpu", pts: [[-28, -52], [-28, -103], [-129, -103]] },
      { id: "cooling.heatpipe.3", from: "gpu", pts: [[38, -50], [38, -99.5], [129, -99.5]] },
    ] as { id: string; from: "cpu" | "gpu"; pts: [number, number][] }[],
  },
  battery: { x: 0, z: 60, w: 250, d: 78, y: [1.3, 6.8] as [number, number], cells: 4 },
  speakers: { at: [[-139, 58], [139, 58]] as [number, number][], size: [16, 72] as [number, number], y: [1.5, 6.5] as [number, number] },
  /** Nervios bajo el reposamanos (cuelgan de la cubierta) y torretas: ver TopCaseInterior. */
  ribs: { y: [7.0, 10] as [number, number], t: 0.8, alongX: [40, 60, 80], alongZ: [92, 114], x: [68, 150] as [number, number], z: [22, 100] as [number, number] },
  /**
   * Anclajes de piezas que no van en la placa: columnas que bajan de la cubierta hasta una orejeta
   * atornillada (ventiladores, batería) o hasta un pasador con arandela de goma (altavoces).
   */
  anchors: {
    fanEar: [27.5, -26] as [number, number],
    battery: [[-128, 30], [128, 30], [-128, 88], [128, 88]] as [number, number][],
    speaker: [[-139, 26], [139, 26], [-139, 90], [139, 90]] as [number, number][],
    post: 3.6,
  },
  hinges: { at: [[-62, -105], [62, -105]] as [number, number][], leaf: [28, 8] as [number, number], y: [7, 9.9] as [number, number] },

  /** Salida de aire trasera, frente a las aletas (Z≈−100). */
  exhaust: { xRanges: [[-136, -80], [80, 136]] as [number, number][], slot: { w: 1.6, h: 4.2, pitch: 3.2 }, centerY: 7.4 },
} as const;

export type PortKind = keyof typeof LAPTOP.ports.openings;
