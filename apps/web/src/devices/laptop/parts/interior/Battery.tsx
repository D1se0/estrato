import { useMemo } from "react";
import { BoxGeometry, type BufferGeometry, CylinderGeometry, MeshPhysicalMaterial } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { fuse, tint } from "../../../../engine/geometry/merge";
import { rectCorners, sweptSlab } from "../../../../engine/geometry/sweptSlab";
import { LAPTOP } from "../../dimensions";
import { interiorMaterials } from "../../materials/interior";
import { label } from "./labels";

const B = LAPTOP.battery;
// Celdas de polímero con envoltura mate (sección 4.4).
const foil = new MeshPhysicalMaterial({ name: "envoltura-celda", color: "#55585C", metalness: 0, roughness: 0.82 });

/**
 * Batería 4S1P: bandeja de plástico, cuatro celdas de bolsa, placa de protección con pestañas de
 * níquel, lámina inferior de mylar y etiqueta genérica de advertencia.
 */
export function Battery() {
  const im = interiorMaterials();
  const g = useMemo(() => {
    const [y0, y1] = B.y;
    const frame = sweptSlab({
      width: B.w,
      depth: B.d,
      cornerRadius: 3,
      corners: rectCorners(B.w, B.d, 3, B.x, B.z),
      profile: [{ inset: 0, y: y0 }, { inset: 0, y: y1 }],
      hollow: 1.2,
    });
    const sheet = new BoxGeometry(B.w - 2.4, 0.15, B.d - 2.4);
    sheet.translate(B.x, y0 + 0.075, B.z);

    const cellW = 58.5, cellD = 66, gap = 2.5;
    const cz = B.z + B.d / 2 - 1.2 - 0.6 - cellD / 2;
    const cells: BufferGeometry[] = [];
    const flanges: BufferGeometry[] = [];
    const tabs: BufferGeometry[] = [];
    for (let i = 0; i < B.cells; i++) {
      const cx = B.x + (i - (B.cells - 1) / 2) * (cellW + gap);
      const c = new RoundedBoxGeometry(cellW, 4.9, cellD, 3, 1.4);
      c.translate(cx, y0 + 0.2 + 2.45, cz);
      cells.push(c);
      // Sello del lado de las pestañas
      const f = new BoxGeometry(cellW - 1, 0.25, 2.2);
      f.translate(cx, y0 + 2.6, cz - cellD / 2 - 1.0);
      flanges.push(f);
      for (const dx of [-14, 14]) {
        const t = new BoxGeometry(5, 0.12, 4.2);
        t.translate(cx + dx, y0 + 2.6, cz - cellD / 2 - 2.6);
        tabs.push(tint(t, "#B9BBBD"));
      }
    }
    // Placa de protección
    const pcbZ = B.z - B.d / 2 + 1.2 + 3.6;
    const pcb = new BoxGeometry(B.w - 14, 0.8, 5.6);
    pcb.translate(B.x, y0 + 2.2, pcbZ);
    const pcbParts: BufferGeometry[] = [];
    for (let i = 0; i < 18; i++) {
      const x = B.x - (B.w - 24) / 2 + i * ((B.w - 24) / 17);
      const big = i % 6 === 0;
      const p = new BoxGeometry(big ? 5 : 2.2, big ? 1.0 : 0.6, big ? 4 : 1.6);
      p.translate(x, y0 + 2.6 + (big ? 0.5 : 0.3), pcbZ);
      pcbParts.push(tint(p, big ? "#151618" : "#6E6A64"));
    }
    const warn = label(150, 46, {
      bg: "#1C1D1F",
      fg: "#D6D8DA",
      border: true,
      lines: [
        { text: "BATERÍA DE IONES DE LITIO", size: 4.2, weight: 700 },
        { text: "11,55 V ⎓ 6 060 mAh · 70 Wh · 4S1P", size: 2.8, mono: true },
        { text: "No perforar, aplastar ni exponer a más de 60 °C.", size: 2.6 },
        { text: "No desmontar. Riesgo de incendio si se daña.", size: 2.6 },
        { text: "Reciclar según la normativa local.", size: 2.6 },
      ],
      icons: ["recycle", "nofire", "warning"],
    });
    // Orejetas de chapa a los lados, atornilladas a columnas de la carcasa superior.
    const ears = fuse(
      LAPTOP.anchors.battery.flatMap(([x, z]) => {
        const e = new RoundedBoxGeometry(6, 0.5, 6, 2, 0.2);
        e.translate(x, y1 - 0.25, z);
        const h = new CylinderGeometry(1.5, 1.5, 0.45, 20);
        h.translate(x, y1 - 0.5 - 0.225, z);
        return [e, h];
      }),
    );
    return { ears, frame, sheet, cellsAll: fuse([...cells, ...flanges]), pcb, parts: fuse([...tabs, ...pcbParts]), warn };
  }, []);
  return (
    <group name="power.battery">
      <mesh geometry={g.frame} material={im.plasticBlack} receiveShadow />
      <mesh geometry={g.ears} material={im.steelSheet} />
      <mesh geometry={g.sheet} material={im.mylar} receiveShadow />
      <mesh name="power.battery.cells" geometry={g.cellsAll} material={foil} receiveShadow />
      <mesh geometry={g.pcb} material={im.pcb} />
      <mesh geometry={g.parts} material={im.smd} />
      <mesh name="power.battery.label" geometry={g.warn.geo} material={g.warn.mat} position={[B.x, B.y[0] - 0.02, B.z + 4]} />
    </group>
  );
}
