import { Color, MeshPhysicalMaterial, Vector2 } from "three";
import { grainMaps } from "../../../engine/textures/grain";

/** Biblioteca de materiales del portátil (sección 4.5). Se crean una vez y se comparten. */
let lib: ReturnType<typeof create> | null = null;

function create() {
  const alGrain = grainMaps({ seed: 11, size: 512, strength: 1.2, roughness: 0.38, roughnessJitter: 0.03 });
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
  // Grano fino: 40 mm por tesela de 512 px (≈0,08 mm por píxel, por debajo de lo que se distingue a distancia).
  for (const t of [alGrain.normal, alGrain.roughness]) t.repeat.set(1 / 0.4, 1 / 0.4);

  const rubber = new MeshPhysicalMaterial({ name: "goma", color: new Color("#1F2021"), metalness: 0, roughness: 0.9 });
  const graphite = new MeshPhysicalMaterial({ name: "grafito", color: new Color("#3A3C3F"), metalness: 0.1, roughness: 0.6 });
  return { aluminium, rubber, graphite };
}

export function laptopMaterials() {
  return (lib ??= create());
}
