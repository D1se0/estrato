import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferGeometry, Float32BufferAttribute, Plane, Vector3 } from "three";

/** Plano de corte compartido: normal −X, deja a la vista lo que queda a la izquierda de `x`. */
export const sectionPlane = new Plane(new Vector3(-1, 0, 0), 0);

type Props = {
  active: boolean;
  /** Posición del corte en unidades de escena (X). */
  x: number;
  /** Rango del asa (unidades de escena). */
  range: [number, number];
  /** Rectángulo del asa en YZ (unidades de escena): [yMin, yMax, zMin, zMax]. */
  extent: [number, number, number, number];
  color: string;
  onDrag: (x: number) => void;
  onDragState?: (dragging: boolean) => void;
};

/**
 * Asa del plano de corte: un marco fino con un relleno casi invisible. Se arrastra a lo largo de X
 * proyectando el puntero sobre un plano que contiene el eje y mira lo más posible a la cámara.
 */
export function SectionHandle({ active, x, range, extent, color, onDrag, onDragState }: Props) {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const dragging = useRef<{ plane: Plane; offset: number } | null>(null);

  useEffect(() => {
    gl.localClippingEnabled = true;
    sectionPlane.constant = x;
    invalidate();
  }, [gl, x, invalidate]);

  const [y0, y1, z0, z1] = extent;
  const frame = useMemo(() => {
    const g = new BufferGeometry();
    const pts = [
      [0, y0, z0], [0, y1, z0], [0, y1, z0], [0, y1, z1], [0, y1, z1], [0, y0, z1], [0, y0, z1], [0, y0, z0],
    ].flat();
    g.setAttribute("position", new Float32BufferAttribute(pts, 3));
    return g;
  }, [y0, y1, z0, z1]);
  useEffect(() => () => frame.dispose(), [frame]);

  const hit = new Vector3();
  const down = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    (e.target as Element | null)?.setPointerCapture?.(e.pointerId);
    // Plano de arrastre: contiene la recta del eje X por el punto tocado y mira hacia la cámara.
    const view = new Vector3().subVectors(camera.position, e.point);
    view.x = 0;
    if (view.lengthSq() < 1e-6) view.set(0, 1, 0);
    const plane = new Plane().setFromNormalAndCoplanarPoint(view.normalize(), e.point);
    dragging.current = { plane, offset: x - e.point.x };
    onDragState?.(true);
  };
  const move = (e: ThreeEvent<PointerEvent>) => {
    const d = dragging.current;
    if (!d) return;
    e.stopPropagation();
    if (e.ray.intersectPlane(d.plane, hit)) onDrag(Math.min(range[1], Math.max(range[0], hit.x + d.offset)));
  };
  const up = (e: ThreeEvent<PointerEvent>) => {
    if (!dragging.current) return;
    e.stopPropagation();
    (e.target as Element | null)?.releasePointerCapture?.(e.pointerId);
    dragging.current = null;
    onDragState?.(false);
  };

  if (!active) return null;
  const tab = Math.min(0.09, Math.max(0.05, (y1 - y0) * 0.04));
  return (
    <group position-x={x} name="engine.section">
      <lineSegments geometry={frame} renderOrder={3} raycast={() => null}>
        <lineBasicMaterial color={color} transparent opacity={0.32} />
      </lineSegments>
      <mesh position={[0, (y0 + y1) / 2, (z0 + z1) / 2]} rotation-y={Math.PI / 2} raycast={() => null} renderOrder={3}>
        <planeGeometry args={[z1 - z0, y1 - y0]} />
        <meshBasicMaterial color={color} transparent opacity={0.04} depthWrite={false} side={2} />
      </mesh>
      {/* Asa: pastilla en la esquina inferior delantera del marco, junto a la base; lo único que intercepta el puntero. */}
      <mesh
        name="engine.section.handle"
        position={[0, y0, z1 + tab * 2.2]}
        rotation-x={Math.PI / 2}
        renderOrder={4}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerOver={(e) => {
          e.stopPropagation();
          gl.domElement.style.cursor = "ew-resize";
        }}
        onPointerOut={() => (gl.domElement.style.cursor = "")}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        <capsuleGeometry args={[tab * 0.22, tab * 2, 4, 12]} />
        <meshBasicMaterial color={color} depthTest={false} />
      </mesh>
    </group>
  );
}
