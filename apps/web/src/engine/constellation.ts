import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  FloatType,
  InstancedMesh,
  Matrix4,
  Mesh,
  RGBAFormat,
  Vector3,
  type Object3D,
} from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";

/**
 * Nube de puntos muestreada de la superficie de todas las mallas de un objeto. Cada punto se guarda
 * en el espacio local de su «portador» (el objeto animado más cercano) para que siga al despiece:
 * el sombreador lee la matriz del portador de una textura que se actualiza cada fotograma.
 */
export type CloudBuild = {
  geometry: BufferGeometry;
  lines: BufferGeometry;
  carriers: Object3D[];
  matrices: DataTexture;
  count: number;
};

/** Generador pseudoaleatorio determinista (mismas capturas en cada carga). */
function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Source = { mesh: Mesh; instance: number; world: Matrix4; area: number; carrier: number; system: number };

function triangleArea(g: BufferGeometry, m: Matrix4) {
  const pos = g.getAttribute("position");
  const idx = g.getIndex();
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  const n = idx ? idx.count : pos.count;
  let s = 0;
  // Un triángulo de cada pocos basta para repartir los puntos entre mallas.
  const step = Math.max(1, Math.floor(n / 3 / 4000)) * 3;
  for (let i = 0; i + 2 < n; i += step) {
    const i0 = idx ? idx.getX(i) : i, i1 = idx ? idx.getX(i + 1) : i + 1, i2 = idx ? idx.getX(i + 2) : i + 2;
    a.fromBufferAttribute(pos, i0).applyMatrix4(m);
    b.fromBufferAttribute(pos, i1).applyMatrix4(m);
    c.fromBufferAttribute(pos, i2).applyMatrix4(m);
    s += b.sub(a).cross(c.sub(a)).length() / 2;
  }
  return (s * step) / 3;
}

export function buildCloud(
  root: Object3D,
  opts: { total: number; carriers: Set<Object3D>; systemOf: (o: Object3D) => number; neighbours?: number },
): CloudBuild {
  root.updateWorldMatrix(true, true);
  const carrierList: Object3D[] = [];
  const carrierIndex = new Map<Object3D, number>();
  const carrierOf = (o: Object3D) => {
    let a: Object3D | null = o;
    while (a && a !== root && !opts.carriers.has(a)) a = a.parent;
    const c = a ?? root;
    if (!carrierIndex.has(c)) {
      carrierIndex.set(c, carrierList.length);
      carrierList.push(c);
    }
    return carrierIndex.get(c)!;
  };

  const sources: Source[] = [];
  const tmp = new Matrix4();
  // Lo que no es el dispositivo (atrezo del taller, bandeja) se marca con userData.noCloud y no entra.
  const excluded = (o: Object3D) => {
    for (let a: Object3D | null = o; a && a !== root; a = a.parent) if (a.userData.noCloud) return true;
    return false;
  };
  root.traverse((o) => {
    const mesh = o as Mesh;
    if (excluded(mesh)) return;
    if (!mesh.isMesh || !mesh.geometry?.getAttribute("position") || mesh.geometry.getAttribute("position").count < 3) return;
    const carrier = carrierOf(mesh);
    const system = opts.systemOf(mesh);
    const inst = (mesh as InstancedMesh).isInstancedMesh ? (mesh as InstancedMesh).count : 1;
    for (let i = 0; i < inst; i++) {
      const world = new Matrix4().copy(mesh.matrixWorld);
      if (inst > 1 || (mesh as InstancedMesh).isInstancedMesh) {
        (mesh as InstancedMesh).getMatrixAt(i, tmp);
        world.multiply(tmp);
      }
      // El área de la primera instancia vale para todas (misma geometría y escala muy parecida).
      const area = i === 0 ? triangleArea(mesh.geometry, world) : sources[sources.length - 1]!.area;
      sources.push({ mesh, instance: i, world, area, carrier, system });
    }
  });

  // Reparto: la raíz cuadrada del área da más puntos a las piezas pequeñas de lo que les tocaría.
  const weights = sources.map((s) => Math.sqrt(Math.max(s.area, 1e-8)));
  const wsum = weights.reduce((a, b) => a + b, 0);
  const counts = weights.map((w) => Math.max(4, Math.round((w / wsum) * opts.total)));
  const count = counts.reduce((a, b) => a + b, 0);

  const local = new Float32Array(count * 3);
  const world = new Float32Array(count * 3);
  const carrierAttr = new Float32Array(count);
  const systemAttr = new Float32Array(count);
  const seed = new Float32Array(count);
  const rand = mulberry(7);
  const p = new Vector3();
  const inv = new Matrix4();
  const samplers = new Map<BufferGeometry, MeshSurfaceSampler>();
  const segs: number[] = [];
  let k = 0;
  sources.forEach((s, si) => {
    let sampler = samplers.get(s.mesh.geometry);
    if (!sampler) {
      const fresh = new MeshSurfaceSampler(new Mesh(s.mesh.geometry));
      (fresh as unknown as { setRandomGenerator: (f: () => number) => void }).setRandomGenerator(rand);
      sampler = fresh.build();
      samplers.set(s.mesh.geometry, sampler);
    }
    inv.copy(carrierList[s.carrier]!.matrixWorld).invert().multiply(s.world);
    const start = k;
    for (let j = 0; j < counts[si]!; j++) {
      sampler.sample(p);
      const w = p.clone().applyMatrix4(s.world);
      p.applyMatrix4(inv);
      local.set([p.x, p.y, p.z], k * 3);
      world.set([w.x, w.y, w.z], k * 3);
      carrierAttr[k] = s.carrier;
      systemAttr[k] = s.system;
      seed[k] = rand();
      k++;
    }
    linkNearest(world, start, k, opts.neighbours ?? 2, segs);
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(local, 3));
  geometry.setAttribute("aCarrier", new BufferAttribute(carrierAttr, 1));
  geometry.setAttribute("aSystem", new BufferAttribute(systemAttr, 1));
  geometry.setAttribute("aSeed", new BufferAttribute(seed, 1));
  geometry.setAttribute("aWorld", new BufferAttribute(world, 3));
  const lines = new BufferGeometry();
  for (const name of ["position", "aCarrier", "aSystem", "aSeed", "aWorld"]) lines.setAttribute(name, geometry.getAttribute(name));
  lines.setIndex(segs);
  // Los límites reales cambian con el despiece: sin recorte por frustum.
  const matrices = new DataTexture(new Float32Array(4 * 4 * carrierList.length), 4, carrierList.length, RGBAFormat, FloatType);
  matrices.needsUpdate = true;
  return { geometry, lines, carriers: carrierList, matrices, count };
}

/** Une cada punto con sus vecinos más próximos dentro de la misma pieza (rejilla espacial). */
function linkNearest(world: Float32Array, a: number, b: number, kNear: number, out: number[]) {
  const n = b - a;
  if (n < 2) return;
  let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = a; i < b; i++) {
    const x = world[i * 3]!, y = world[i * 3 + 1]!, z = world[i * 3 + 2]!;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
  }
  const ext = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 1e-6);
  const cell = Math.max(ext / Math.cbrt(n) / 1.2, 1e-5);
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  const grid = new Map<string, number[]>();
  const ci = (i: number): [number, number, number] => [
    Math.floor((world[i * 3]! - minX) / cell),
    Math.floor((world[i * 3 + 1]! - minY) / cell),
    Math.floor((world[i * 3 + 2]! - minZ) / cell),
  ];
  for (let i = a; i < b; i++) {
    const c = ci(i);
    const kk = key(...c);
    const list = grid.get(kk);
    if (list) list.push(i);
    else grid.set(kk, [i]);
  }
  const maxD2 = (cell * 1.15) ** 2;
  for (let i = a; i < b; i++) {
    const [cx, cy, cz] = ci(i);
    const best: [number, number][] = [];
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (let dz = -1; dz <= 1; dz++) {
          const list = grid.get(key(cx + dx, cy + dy, cz + dz));
          if (!list) continue;
          for (const j of list) {
            if (j <= i) continue;
            const ddx = world[j * 3]! - world[i * 3]!, ddy = world[j * 3 + 1]! - world[i * 3 + 1]!, ddz = world[j * 3 + 2]! - world[i * 3 + 2]!;
            const d2 = ddx * ddx + ddy * ddy + ddz * ddz;
            if (d2 > maxD2) continue;
            best.push([d2, j]);
          }
        }
    best.sort((x, y) => x[0] - y[0]);
    for (let q = 0; q < Math.min(kNear, best.length); q++) out.push(i, best[q]![1]);
  }
}

/** Copia las matrices de los portadores (relativas al padre de la nube) a la textura. */
export function updateCarrierMatrices(build: CloudBuild, parentInverse: Matrix4) {
  const data = build.matrices.image.data as Float32Array;
  const m = new Matrix4();
  build.carriers.forEach((c, i) => {
    m.multiplyMatrices(parentInverse, c.matrixWorld);
    data.set(m.elements, i * 16);
  });
  build.matrices.needsUpdate = true;
}
