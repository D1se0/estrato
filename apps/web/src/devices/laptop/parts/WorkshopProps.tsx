import { Html } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BoxGeometry, CatmullRomCurve3, Color, MeshStandardMaterial, TubeGeometry, Vector3, type Group } from "three";
import { motionProgress } from "../../../engine/motion";
import { stepRuntime } from "../../../engine/runtime";
import { MM } from "../../../engine/units";
import { LAPTOP } from "../dimensions";
import { MARKERS, TRAY } from "../disassembly";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * Utillaje del taller. El cargador va dentro de la base (se mueve con el equipo hasta que se retira);
 * la bandeja está en la mesa, fuera del equipo, y no gira con él.
 */

const plugMat = () => new MeshStandardMaterial({ name: "cargador", color: new Color("#2A2C2F"), roughness: 0.55, metalness: 0 });

/** Clavija USB-C y cable del cargador, en mm del sistema de la base. Va enchufada al primer USB-C izquierdo. */
export function Charger({ active }: { active: boolean }) {
  const port = LAPTOP.ports.items.find((p) => p.id === "io.usbc.left.1")!;
  const x0 = -LAPTOP.base.width / 2;
  const y = LAPTOP.ports.centerY;
  const parts = useMemo(() => {
    const body = new RoundedBoxGeometry(16, 5.6, 9, 3, 2.4);
    body.translate(x0 - 8 - 0.4, y, port.z);
    const boot = new RoundedBoxGeometry(8, 3.4, 4.6, 3, 1.5);
    boot.translate(x0 - 16 - 3.6, y, port.z);
    const curve = new CatmullRomCurve3([
      new Vector3(x0 - 22, y, port.z),
      new Vector3(x0 - 40, y - 1, port.z + 4),
      new Vector3(x0 - 56, 2.2, port.z + 26),
      new Vector3(x0 - 64, 1.8, port.z + 70),
      new Vector3(x0 - 70, 1.8, port.z + 140),
    ]);
    const cable = new TubeGeometry(curve, 64, 1.8, 10, false);
    return { body, boot, cable, mat: plugMat() };
  }, [x0, y, port.z]);
  useEffect(() => () => {
    for (const g of [parts.body, parts.boot, parts.cable]) g.dispose();
    parts.mat.dispose();
  }, [parts]);
  return (
    <group name="workshop" scale={MM} visible={active} userData={{ noCloud: true }}>
      <group name="workshop.charger">
        <mesh name="workshop.charger.plug" geometry={parts.body} material={parts.mat} castShadow />
        <mesh name="workshop.charger.boot" geometry={parts.boot} material={parts.mat} castShadow />
        <mesh name="workshop.charger.cable" geometry={parts.cable} material={parts.mat} castShadow />
      </group>
    </group>
  );
}

/** Bandeja de tornillos en la mesa (mundo). Se ve desde que empieza a sacar tornillos hasta que se recogen. */
export function ScrewTray({ active }: { active: boolean }) {
  const ref = useRef<Group>(null);
  const [cx, , cz] = TRAY.center;
  const [w, d] = TRAY.size;
  const parts = useMemo(() => {
    const floor = new BoxGeometry(w, 1, d);
    floor.translate(0, 0.5, 0);
    const t = 1.6;
    const h = TRAY.wall;
    const wallX = new BoxGeometry(w, h, t);
    const wallZ = new BoxGeometry(t, h, d);
    const mat = new MeshStandardMaterial({ name: "bandeja", color: new Color("#3B3E42"), roughness: 0.7 });
    return { floor, wallX, wallZ, mat, t, h };
  }, [w, d]);
  useEffect(() => () => {
    for (const g of [parts.floor, parts.wallX, parts.wallZ]) g.dispose();
    parts.mat.dispose();
  }, [parts]);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    // Aparece al empezar el paso 2 y se recoge al empezar el 13 (los tornillos se guardan con ella).
    const show = active && stepRuntime.s > 1.2 && stepRuntime.s < 12.04;
    if (g.visible !== show) g.visible = show;
  });
  const { t, h } = parts;
  return (
    <group ref={ref} name="workshop.tray" position={[cx * MM, 0, cz * MM]} scale={MM} visible={false} userData={{ noCloud: true }}>
      <mesh geometry={parts.floor} material={parts.mat} receiveShadow />
      <mesh geometry={parts.wallX} material={parts.mat} position={[0, h / 2, -d / 2 + t / 2]} castShadow />
      <mesh geometry={parts.wallX} material={parts.mat} position={[0, h / 2, d / 2 - t / 2]} castShadow />
      <mesh geometry={parts.wallZ} material={parts.mat} position={[-w / 2 + t / 2, h / 2, 0]} castShadow />
      <mesh geometry={parts.wallZ} material={parts.mat} position={[w / 2 - t / 2, h / 2, 0]} castShadow />
    </group>
  );
}

/** Marcadores numerados (orden de apriete en cruz), en mm de la base; aparecen en su subventana. */
export function StepMarkers({ active }: { active: boolean }) {
  const refs = useRef<(HTMLDivElement | null)[][]>([]);
  // Al montarse los marcadores hace falta un fotograma para darles su opacidad.
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [active, invalidate]);
  useFrame(() => {
    MARKERS.forEach((m, i) => {
      const k = motionProgress({ step: m.step, at: [m.at[0], m.at[0] + 0.05], targets: [] }, stepRuntime.s);
      const out = motionProgress({ step: m.step, at: [m.at[1], m.at[1] + 0.05], targets: [] }, stepRuntime.s);
      const show = active && k > 0 && out < 1;
      m.points.forEach((_, j) => {
        const el = refs.current[i]?.[j];
        if (!el) return;
        // Uno a uno, en su orden.
        const lit = show && k * m.points.length > j * 0.6;
        const want = lit ? "1" : "0";
        if (el.style.opacity !== want) el.style.opacity = want;
      });
    });
  });
  if (!active) return null;
  return (
    <group name="engine.markers" scale={MM} userData={{ noCloud: true }}>
      {MARKERS.map((m, i) =>
        m.points.map((p, j) => (
          <Html key={`${i}.${j}`} position={[p.pos[0], p.pos[1] - 1.4, p.pos[2]]} center zIndexRange={[20, 0]} pointerEvents="none">
            <div
              ref={(el) => {
                (refs.current[i] ??= [])[j] = el;
              }}
              className="step-marker"
              style={{ opacity: 0 }}
            >
              {p.label}
            </div>
          </Html>
        )),
      )}
    </group>
  );
}
