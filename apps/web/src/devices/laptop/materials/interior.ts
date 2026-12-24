import { CanvasTexture, Color, MeshPhysicalMaterial, MeshStandardMaterial, NoColorSpace, SRGBColorSpace, Vector2, type Texture } from "three";
import { grainMaps } from "../../../engine/textures/grain";

/** Materiales del interior (sección 4.5). Únicos tonos cálidos: cobre y dorado de contactos. */
let lib: ReturnType<typeof create> | null = null;

function create() {
  const cuGrain = grainMaps({ seed: 31, size: 256, strength: 0.8, roughness: 0.28, roughnessJitter: 0.05, brushed: 0.6 });
  for (const t of [cuGrain.normal, cuGrain.roughness]) t.repeat.set(1 / 0.12, 1 / 0.12);
  const finGrain = grainMaps({ seed: 5, size: 256, strength: 0.6, roughness: 0.32, roughnessJitter: 0.04, brushed: 0.9 });
  for (const t of [finGrain.normal, finGrain.roughness]) t.repeat.set(1 / 0.1, 1 / 0.1);

  return {
    copper: new MeshPhysicalMaterial({ name: "cobre", color: new Color("#B87B5A"), metalness: 1, roughness: 1, roughnessMap: cuGrain.roughness, normalMap: cuGrain.normal, normalScale: new Vector2(0.15, 0.15) }),
    finAluminium: new MeshPhysicalMaterial({ name: "aletas", color: new Color("#A7AAAD"), metalness: 1, roughness: 1, roughnessMap: finGrain.roughness }),
    substrate: new MeshPhysicalMaterial({ name: "sustrato", color: new Color("#323944"), metalness: 0, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
    pcb: new MeshPhysicalMaterial({ name: "pcb", color: new Color("#26292B"), metalness: 0, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.35 }),
    package: new MeshPhysicalMaterial({ name: "encapsulado", color: new Color("#1B1C1E"), metalness: 0, roughness: 0.62 }),
    paste: new MeshPhysicalMaterial({ name: "pasta-termica", color: new Color("#8C8F92"), metalness: 0.35, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1 }),
    plasticBlack: new MeshPhysicalMaterial({ name: "grafito", color: new Color("#3A3C3F"), metalness: 0.1, roughness: 0.6 }),
    bladePlastic: new MeshPhysicalMaterial({ name: "aspas", color: new Color("#2A2C2E"), metalness: 0, roughness: 0.48, clearcoat: 0.2 }),
    steelSheet: new MeshPhysicalMaterial({ name: "chapa", color: new Color("#9EA1A4"), metalness: 1, roughness: 0.36 }),
    shield: new MeshPhysicalMaterial({ name: "blindaje", color: new Color("#B4B7BA"), metalness: 1, roughness: 0.3 }),
    cellWrap: new MeshPhysicalMaterial({ name: "envoltura-celda", color: new Color("#2E3033"), metalness: 0, roughness: 0.82 }),
    mylar: new MeshPhysicalMaterial({ name: "mylar", color: new Color("#1E1F21"), metalness: 0.2, roughness: 0.4, clearcoat: 0.6 }),
    wire: new MeshStandardMaterial({ name: "cable", color: new Color("#202123"), metalness: 0, roughness: 0.5 }),
    fpc: new MeshPhysicalMaterial({ name: "fpc", color: new Color("#3A3B3C"), metalness: 0.1, roughness: 0.35, clearcoat: 0.5 }),
    smd: new MeshStandardMaterial({ name: "smd", vertexColors: true, metalness: 0.2, roughness: 0.5 }),
    mesh: new MeshPhysicalMaterial({ name: "malla-acustica", color: new Color("#26282A"), metalness: 0.5, roughness: 0.6 }),
    rubberDome: new MeshPhysicalMaterial({ name: "cupula", color: new Color("#4A4C4F"), metalness: 0, roughness: 0.7, sheen: 0.4, sheenRoughness: 0.6 }),
    membrane: new MeshPhysicalMaterial({ name: "membrana", color: new Color("#6C7074"), metalness: 0, roughness: 0.3, transparent: true, opacity: 0.55, depthWrite: false }),
    scissor: new MeshStandardMaterial({ name: "tijera", color: new Color("#9A9DA0"), metalness: 0, roughness: 0.4 }),
    // Capas de la pantalla
    lcd: new MeshPhysicalMaterial({ name: "panel-lcd", color: new Color("#141517"), metalness: 0.3, roughness: 0.25, iridescence: 0.25, iridescenceIOR: 1.4 }),
    diffuser: new MeshPhysicalMaterial({ name: "difusor", color: new Color("#D6D8D9"), metalness: 0, roughness: 0.9, transparent: true, opacity: 0.75 }),
    lightGuide: new MeshPhysicalMaterial({ name: "guia-de-luz", color: new Color("#BFC6C9"), metalness: 0, roughness: 0.08, transparent: true, opacity: 0.45, clearcoat: 1 }),
    reflector: new MeshPhysicalMaterial({ name: "reflector", color: new Color("#EEEFEF"), metalness: 0, roughness: 0.5 }),
    led: new MeshStandardMaterial({ name: "led", color: new Color("#F4F4F3"), emissive: new Color("#F4F4F3"), emissiveIntensity: 1.6 }),
  };
}

export function interiorMaterials() {
  return (lib ??= create());
}

/** Material con textura propia (PCB, etiqueta, die): crea su instancia a partir de un lienzo. */
export function texturedMaterial(
  name: string,
  map: Texture,
  opts: { metalness?: number; roughness?: number; roughnessMap?: Texture; clearcoat?: number; iridescence?: number; emissiveMap?: Texture } = {},
) {
  const m = new MeshPhysicalMaterial({
    name,
    map,
    metalness: opts.metalness ?? 0,
    roughness: opts.roughness ?? 0.55,
    clearcoat: opts.clearcoat ?? 0,
    clearcoatRoughness: 0.35,
    iridescence: opts.iridescence ?? 0,
    iridescenceIOR: 1.35,
  });
  if (opts.roughnessMap) m.roughnessMap = opts.roughnessMap;
  return m;
}

/** Lienzo → textura de color (sRGB) o de datos (lineal). */
export function canvasTexture(c: HTMLCanvasElement, color = true) {
  const t = new CanvasTexture(c);
  t.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  t.anisotropy = 8;
  return t;
}
