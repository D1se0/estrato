import {
  Color,
  DoubleSide,
  FrontSide,
  Material,
  ShaderMaterial,
  type Mesh,
  type Object3D,
  type Plane,
} from "three";

/**
 * Sustitución de materiales por malla sin tocar los originales: el original se guarda una vez y se
 * restaura cuando la regla devuelve null. Sirve para rayos X, vidrio esmerilado, aislamiento y corte.
 */
export type Look = Material | Material[] | null;

const ORIGINAL = "__looksOriginal";

export function applyLooks(root: Object3D, rule: (mesh: Mesh, original: Material | Material[]) => Look) {
  root.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    const ud = mesh.userData as Record<string, unknown>;
    if (!(ORIGINAL in ud)) ud[ORIGINAL] = mesh.material;
    const original = ud[ORIGINAL] as Material | Material[];
    const next = rule(mesh, original) ?? original;
    if (mesh.material !== next) mesh.material = next;
  });
}

export function originalMaterial(mesh: Mesh): Material | Material[] {
  return ((mesh.userData as Record<string, unknown>)[ORIGINAL] as Material | Material[] | undefined) ?? mesh.material;
}

/**
 * Variante de un material que se dibuja en la cola de transparentes, detrás de las cáscaras
 * (con `renderOrder` alto). Las cáscaras no escriben profundidad: si la pieza elegida se dibujara
 * antes, cualquier cáscara entre ella y la cámara la velaría. Opacidad 1: el color es el mismo.
 */
const ON_TOP = new WeakMap<Material, Material>();
export const ON_TOP_ORDER = 10;
export function onTopMaterial(original: Material | Material[]): Material | Material[] {
  if (Array.isArray(original)) return original.map((m) => onTopMaterial(m) as Material);
  if (original.transparent) return original;
  let m = ON_TOP.get(original);
  if (!m) {
    m = original.clone();
    m.transparent = true;
    m.depthWrite = true;
    ON_TOP.set(original, m);
  }
  return m;
}

/** Material que no se dibuja (no genera draw call) pero deja la malla en su sitio para la selección. */
export const HIDDEN = new (class extends Material {
  constructor() {
    super();
    this.visible = false;
  }
})();

const ghostVertex = /* glsl */ `
  #include <common>
  #include <clipping_planes_pars_vertex>
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vec3 transformed = position;
    vec3 objectNormal = normal;
    #ifdef USE_INSTANCING
      transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz;
      objectNormal = mat3(instanceMatrix) * objectNormal;
    #endif
    vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
    vN = normalize(normalMatrix * objectNormal);
    vV = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }
`;
const ghostFragment = /* glsl */ `
  #include <clipping_planes_pars_fragment>
  uniform vec3 uFill;
  uniform vec3 uEdge;
  uniform float uFillAlpha;
  uniform float uEdgeAlpha;
  uniform float uPower;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    #include <clipping_planes_fragment>
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
    float f = pow(1.0 - clamp(abs(dot(n, normalize(vV))), 0.0, 1.0), uPower);
    gl_FragColor = vec4(mix(uFill, uEdge, f), uFillAlpha + f * uEdgeAlpha);
  }
`;

export type GhostOptions = { fill: string; edge: string; fillAlpha: number; edgeAlpha: number; power?: number };

/** Cáscara translúcida con bordes de Fresnel (rayos X) o vidrio esmerilado (resto de piezas al seleccionar). */
export function ghostMaterial(o: GhostOptions) {
  return new ShaderMaterial({
    vertexShader: ghostVertex,
    fragmentShader: ghostFragment,
    uniforms: {
      uFill: { value: new Color(o.fill) },
      uEdge: { value: new Color(o.edge) },
      uFillAlpha: { value: o.fillAlpha },
      uEdgeAlpha: { value: o.edgeAlpha },
      uPower: { value: o.power ?? 2.4 },
    },
    transparent: true,
    depthWrite: false,
    side: FrontSide,
  });
}

export function setGhost(m: ShaderMaterial, o: GhostOptions) {
  (m.uniforms.uFill!.value as Color).set(o.fill);
  (m.uniforms.uEdge!.value as Color).set(o.edge);
  m.uniforms.uFillAlpha!.value = o.fillAlpha;
  m.uniforms.uEdgeAlpha!.value = o.edgeAlpha;
}

/**
 * Variante de corte de un material: recortada por el plano, a dos caras, y con las caras traseras
 * pintadas como relleno rayado. Mirar dentro de un sólido cortado solo deja ver caras traseras, así
 * que el corte aparece «macizo» sin búfer de plantilla ni mallas duplicadas.
 */
const sectionCache = new WeakMap<Material, Material>();
export const sectionUniforms = { uCap: { value: new Color("#9A9EA1") }, uCapLine: { value: new Color("#5E6266") } };

export function sectionVariant(src: Material, planes: Plane[]): Material {
  let v = sectionCache.get(src);
  if (!v) {
    v = src.clone();
    v.side = DoubleSide;
    v.clippingPlanes = planes;
    v.clipShadows = true;
    v.onBeforeCompile = (shader) => {
      // Las variantes estándar exponen diffuseColor en el fragmento; las demás usan el gris de corte.
      const source = /vec4 diffuseColor/.test(shader.fragmentShader) ? "diffuseColor.rgb" : "uCap";
      shader.uniforms.uCap = sectionUniforms.uCap;
      shader.uniforms.uCapLine = sectionUniforms.uCapLine;
      shader.fragmentShader = shader.fragmentShader
        .replace("void main() {", `uniform vec3 uCap;\nuniform vec3 uCapLine;\n#define CAP_SOURCE ${source}\nvoid main() {`)
        .replace(
          /}\s*$/,
          `  if (!gl_FrontFacing) {
    // Relleno del corte: el color del propio material, aclarado hacia el gris de corte, con rayado.
    float h = step(mod(gl_FragCoord.x + gl_FragCoord.y, 9.0), 1.4);
    vec3 base = mix(uCap, CAP_SOURCE, 0.55);
    gl_FragColor = vec4(mix(base, base * 0.55 + uCapLine * 0.2, h), 1.0);
  }
}`,
        );
    };
    v.customProgramCacheKey = () => `${src.customProgramCacheKey()}|section`;
    sectionCache.set(src, v);
  }
  return v;
}

export function sectionLook(original: Material | Material[], planes: Plane[]): Material | Material[] {
  return Array.isArray(original) ? original.map((m) => sectionVariant(m, planes)) : sectionVariant(original, planes);
}
