import { Color, MeshPhysicalMaterial, Vector2, type Texture } from "three";
import { grainMaps } from "../../../engine/textures/grain";

/** Biblioteca de materiales del portátil (sección 4.5). Se crean una vez y se comparten. */
let lib: ReturnType<typeof create> | null = null;

function create() {
  const alGrain = grainMaps({ seed: 11, size: 512, strength: 1.2, roughness: 0.38, roughnessJitter: 0.03 });
  // Grano fino: 40 mm por tesela de 512 px.
  for (const t of [alGrain.normal, alGrain.roughness]) t.repeat.set(1 / 0.4, 1 / 0.4);

  const aluminium = new MeshPhysicalMaterial({
    name: "aluminio-ceniza",
    color: new Color("#8E9092"),
    metalness: 1,
    roughness: 1, // el valor real lo da el mapa (0,38 ± variación)
    roughnessMap: alGrain.roughness,
    normalMap: alGrain.normal,
    normalScale: new Vector2(0.12, 0.12),
    // Capa de óxido del anodizado: segundo lóbulo especular muy leve.
    clearcoat: 0.12,
    clearcoatRoughness: 0.3,
  });

  const rubber = new MeshPhysicalMaterial({ name: "goma", color: new Color("#1F2021"), metalness: 0, roughness: 0.9 });
  const graphite = new MeshPhysicalMaterial({ name: "grafito", color: new Color("#3A3C3F"), metalness: 0.1, roughness: 0.6 });
  const darkPlastic = new MeshPhysicalMaterial({ name: "plastico-oscuro", color: new Color("#161718"), metalness: 0, roughness: 0.62 });
  const steel = new MeshPhysicalMaterial({ name: "acero", color: new Color("#A9ACAF"), metalness: 1, roughness: 0.3 });
  const screwSteel = new MeshPhysicalMaterial({ name: "acero-pavonado", color: new Color("#45484C"), metalness: 0.9, roughness: 0.42 });
  const gold = new MeshPhysicalMaterial({ name: "dorado-contactos", color: new Color("#C9A86A"), metalness: 1, roughness: 0.25 });

  const keyboardFloor = new MeshPhysicalMaterial({
    name: "fondo-teclado",
    color: new Color("#141516"),
    metalness: 0,
    roughness: 0.75,
    // Retroiluminación: un velo de luz neutra que se escapa entre teclas.
    emissive: new Color("#E7E8E8"),
    emissiveIntensity: 0.035,
  });

  const trackpadGlass = new MeshPhysicalMaterial({
    name: "cristal-panel-tactil",
    color: new Color("#5E6164"),
    metalness: 0,
    roughness: 0.3,
    clearcoat: 0.6,
    clearcoatRoughness: 0.22,
  });

  const lens = new MeshPhysicalMaterial({ name: "lente", color: new Color("#050607"), metalness: 0, roughness: 0.02, clearcoat: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const lensRing = new MeshPhysicalMaterial({ name: "aro-lente", color: new Color("#1d1f21"), metalness: 0.6, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });

  return { aluminium, rubber, graphite, darkPlastic, steel, screwSteel, gold, keyboardFloor, trackpadGlass, lens, lensRing };
}

export function laptopMaterials() {
  return (lib ??= create());
}

/** Cristal de la pantalla: negro brillante con la imagen emisiva del panel. */
export function displayGlassMaterial(screen: Texture) {
  return new MeshPhysicalMaterial({
    name: "cristal-pantalla",
    color: new Color("#020203"),
    metalness: 0,
    roughness: 0.035,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    emissive: new Color("#FFFFFF"),
    emissiveMap: screen,
    emissiveIntensity: 1.05,
  });
}
