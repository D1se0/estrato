/**
 * Única fuente de medidas del portátil, en milímetros.
 * Origen: centro de la planta de la base. X a la derecha, Y arriba (Y=0 cara inferior), Z hacia el usuario.
 */
export const LAPTOP = {
  base: {
    width: 312,
    depth: 221,
    height: 11.5,
    cornerRadius: 9,
    /** Chaflán inferior que afina la silueta. */
    underCut: { inset: 4.2, height: 4.5 },
    topEdgeRadius: 0.8,
  },
  lid: {
    width: 312,
    depth: 221,
    thickness: 5,
    cornerRadius: 9,
    outerEdgeRadius: 2.2,
    innerEdgeRadius: 0.6,
  },
  /** Holgura visible entre tapa cerrada y base. */
  closedGap: 0.3,
  hinge: { z: -104, y: 11.5, openMin: 0, openMax: 135, rest: 110 },
} as const;
