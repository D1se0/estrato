import { useFrame, useThree } from "@react-three/fiber";
import { type Camera, type Mesh, type Object3D, Sphere } from "three";
import { SOURCE_LAYER } from "./StaticMerge";

/** Capa de las mallas que no merece la pena dibujar a este tamaño: la cámara no la dibuja. */
export const TINY_LAYER = 5;

type Props = {
  root: React.RefObject<Object3D | null>;
  /** Por debajo de este diámetro en pantalla (px CSS) una malla nunca se dibuja. */
  minPx?: number;
  /**
   * Presupuesto de llamadas por fotograma: si se supera, se retiran las mallas más pequeñas en
   * pantalla… El coste se cuenta así: mallas visibles de toda la escena, más las que proyectan
   * sombra (una llamada más cada una en el mapa), más `passes`.
   */
  budget?: number;
  /** Llamadas del posprocesado (oclusión, antialiasing, efectos, contorno), medidas aparte. */
  passes?: number;
  /** …pero nunca una que mida esto o más. */
  capPx?: number;
  /** Mallas que no se retiran nunca (la pieza elegida, lo que enseña el taller). */
  keep?: (mesh: Mesh) => boolean;
  /** Mallas tapadas que no se dibujan aunque midan mucho (las decide quien conoce el modelo). */
  hidden?: (mesh: Mesh, camera: Camera) => boolean;
  enabled?: boolean;
};

const sphere = new Sphere();
type Candidate = { mesh: Mesh; px: number };

/**
 * Nivel de detalle por tamaño en pantalla (brief §12). Cada fotograma dibujado (con
 * `frameloop="demand"`, solo cuando algo cambia) mide el diámetro proyectado de cada malla:
 *
 * 1. Lo que queda por debajo de `minPx` no aporta nada visible y cuesta una llamada: no se dibuja.
 * 2. Si aun así el fotograma pasaría de `budget` llamadas (presupuesto en móvil), se retiran las
 *    más pequeñas hasta cumplirlo, sin pasar nunca de `capPx`.
 *
 * Se retiran pasándolas a TINY_LAYER, sin tocar `visible`; en cuanto la cámara se acerca vuelven.
 * `hidden` retira además lo que el modelo sabe tapado (en cualquier tamaño, también instancias).
 * Solo actúa sobre la capa normal: el microdetalle y las originales de una fusión estática tienen
 * sus propias capas. Las instancias cuentan, pero no se retiran (su esfera es la del conjunto).
 */
export function ScreenCull({ root, minPx = 5, budget = Infinity, passes = 0, capPx = 32, keep, hidden, enabled = true }: Props) {
  const camera = useThree((s) => s.camera);
  const height = useThree((s) => s.size.height);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  useFrame(() => {
    const r = root.current;
    if (!r) return;
    const fov = "fov" in camera ? (camera as { fov: number }).fov : 24;
    const k = height / (2 * Math.tan((fov * Math.PI) / 360));
    const candidates: Candidate[] = [];
    let fixed = 0;
    r.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      const mask = m.layers.mask;
      const tiny = mask === 1 << TINY_LAYER;
      if (!tiny && !m.layers.test(camera.layers)) return;
      if (mask & (1 << SOURCE_LAYER)) return;
      if (!drawn(m)) return;
      const instanced = (m as unknown as { isInstancedMesh?: boolean }).isInstancedMesh;
      if (enabled && (mask === 1 || tiny) && hidden?.(m, camera)) {
        if (!tiny) m.layers.set(TINY_LAYER);
        return;
      }
      if (!enabled || instanced || (mask !== 1 && !tiny) || keep?.(m)) {
        if (tiny) m.layers.set(0);
        fixed++;
        return;
      }
      const g = m.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      sphere.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld);
      const d = Math.max(1e-3, camera.position.distanceTo(sphere.center) - sphere.radius);
      candidates.push({ mesh: m, px: ((2 * sphere.radius) / d) * k });
    });
    candidates.sort((a, b) => a.px - b.px);
    // Lo que se dibuja fuera de `root` (atrezo, ayudas) y las mallas que proyectan sombra.
    let outside = 0;
    let casters = 0;
    scene.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh || !m.layers.test(camera.layers) || !drawn(m)) return;
      if (m.castShadow && gl.shadowMap.enabled) casters++;
      let inRoot = false;
      for (let a: Object3D | null = m; a && !inRoot; a = a.parent) inRoot = a === r;
      if (!inRoot) outside++;
    });
    const maxMeshes = budget - passes - casters - outside;
    let shown = fixed + candidates.length;
    for (const c of candidates) {
      const hide = c.px < minPx || (shown > maxMeshes && c.px < capPx);
      if (hide) shown--;
      const mask = c.mesh.layers.mask;
      if (hide && mask === 1) c.mesh.layers.set(TINY_LAYER);
      else if (!hide && mask !== 1) c.mesh.layers.set(0);
    }
  });
  return null;
}

/** ¿Se dibujaría? (visible en toda la cadena y material visible). */
function drawn(m: Mesh) {
  for (let a: Object3D | null = m; a; a = a.parent) if (!a.visible) return false;
  const mat = m.material;
  return Array.isArray(mat) ? mat.some((x) => x.visible) : mat.visible;
}
