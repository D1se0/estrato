import { use, useLayoutEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  MeshPhysicalMaterial,
  Object3D,
  type BufferGeometry,
  type Texture,
} from "three";
import { profileArc, rectCorners, sweptSlab, type ProfilePoint } from "../../../../engine/geometry/sweptSlab";
import { mm } from "../../../../engine/units";
import { LAPTOP } from "../../dimensions";
import { laptopMaterials } from "../../materials";
import { buildLayout, isoEnterCorners, type Key } from "./layout";
import { Instanced } from "../../../../engine/Instanced";
import { MM } from "../../../../engine/units";
import { interiorMaterials } from "../../materials/interior";
import { useStudio } from "../../../../store/studio";
import { domeGeometry, MECH, scissorGeometry, stabilizers } from "./mechanism";
import { buildLegendAtlas, legendFontReady, type AtlasRect } from "./legends";

const fontReady = legendFontReady();

function capProfile(): ProfilePoint[] {
  const k = LAPTOP.keyboard;
  const t = mm(k.capThickness);
  const rTop = mm(0.35);
  return [
    { inset: mm(0.3), y: 0 },
    { inset: mm(0.12), y: mm(0.25) },
    { inset: 0, y: t - rTop },
    ...profileArc(rTop, t - rTop, rTop, 0, 90, 4),
  ];
}

function capGeometry(key: Key): BufferGeometry {
  const k = LAPTOP.keyboard;
  const corners =
    key.shape === "iso-enter"
      ? isoEnterCorners(key, k.capRadius).map((c) => ({ x: mm(c.x), z: mm(c.z), r: mm(c.r) }))
      : rectCorners(mm(key.w), mm(key.h), mm(k.capRadius));
  const g = sweptSlab({
    width: 0,
    depth: 0,
    cornerRadius: 0,
    corners,
    profile: capProfile(),
    cornerSegments: 5,
    topDish: mm(k.dish),
    uvNormalized: true,
    // El abanico del Intro en L parte de un punto que ve todo el contorno.
    // Cualquier punto del rectángulo común a los dos brazos de la L ve todo el contorno.
    fanCenter:
      key.shape === "iso-enter"
        ? [mm(key.w / 2 - (1.25 * k.unit - k.gap) / 2), mm((-key.h / 2 - k.gap / 2) / 2)]
        : undefined,
  });
  // Copia de UV con nombre propio: el sombreador de leyendas no depende de que three declare `uv`.
  g.setAttribute("capUv", g.getAttribute("uv"));
  return g;
}

/** Material de capuchón con leyendas por instancia (atlas) y retroiluminación. */
function keycapMaterial(atlas: Texture) {
  const m = new MeshPhysicalMaterial({ name: "capuchon", color: new Color("#26282A"), metalness: 0, roughness: 0.5, sheen: 0.15, sheenRoughness: 0.6, sheenColor: new Color("#9a9da0") });
  const uniforms = {
    uLegends: { value: atlas },
    uLegendColor: { value: new Color("#C3C6C8") },
    uBacklight: { value: 0.18 },
  };
  m.userData.legendUniforms = uniforms;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         attribute vec4 aAtlas; attribute vec2 capUv;
         varying vec2 vLegendUv; varying float vTop;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         vLegendUv = vec2(mix(aAtlas.x, aAtlas.z, capUv.x), mix(aAtlas.w, aAtlas.y, capUv.y));
         vTop = smoothstep(0.82, 0.95, normal.y);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform sampler2D uLegends; uniform vec3 uLegendColor; uniform float uBacklight;
         varying vec2 vLegendUv; varying float vTop;
         float legendA;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         legendA = texture2D(uLegends, vLegendUv).r * vTop;
         diffuseColor.rgb = mix(diffuseColor.rgb, uLegendColor, legendA);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
         totalEmissiveRadiance += uLegendColor * legendA * uBacklight;`,
      );
  };
  m.customProgramCacheKey = () => "capuchon-leyendas";
  return m;
}

type Group = { geometry: BufferGeometry; keys: Key[] };

/** Teclado: bandeja retroiluminada, mecanismos y capuchones instanciados por tamaño. */
export function Keyboard() {
  use(fontReady);
  const k = LAPTOP.keyboard;
  const m = laptopMaterials();

  const im = interiorMaterials();
  const interior = useStudio((s) => s.interior);
  const { groups, material, mech, tray, rim } = useMemo(() => {
    const keys = buildLayout();
    const atlas = buildLegendAtlas(keys);
    const byShape = new Map<string, Group>();
    for (const key of keys) {
      const sig = key.shape ?? `${key.w.toFixed(2)}x${key.h.toFixed(2)}`;
      const g = byShape.get(sig);
      if (g) g.keys.push(key);
      else byShape.set(sig, { geometry: capGeometry(key), keys: [key] });
    }
    for (const g of byShape.values()) {
      const arr = new Float32Array(g.keys.length * 4);
      g.keys.forEach((key, i) => arr.set(atlas.rects.get(key.id) as AtlasRect, i * 4));
      g.geometry.setAttribute("aAtlas", new InstancedBufferAttribute(arr, 4));
    }

    const wellW = k.size[0] + k.wellMargin * 2 - 0.6;
    const wellD = k.size[1] + k.wellMargin * 2 - 0.6;
    // Placa base de chapa y membrana (la membrana es el «suelo» retroiluminado visible entre teclas).
    const slab = (y0: number, y1: number) =>
      sweptSlab({
        width: mm(wellW),
        depth: mm(wellD),
        cornerRadius: mm(k.wellRadius - 0.3),
        profile: [{ inset: 0, y: mm(y0) }, { inset: 0, y: mm(y1) }],
      });
    const tray = { plate: slab(MECH.plate[0], MECH.plate[1]), membrane: slab(MECH.membrane[0], MECH.membrane[1]) };
    const rim = sweptSlab({
      width: mm(wellW),
      depth: mm(wellD),
      cornerRadius: mm(k.wellRadius - 0.3),
      hollow: mm(0.8),
      profile: [{ inset: 0, y: 0 }, { inset: 0, y: mm(LAPTOP.base.deck.bottom - MECH.membrane[1]) }],
    });
    // Mecanismo por tecla (en mm; se dibuja dentro de un grupo escalado).
    const u = k.unit;
    const mech = {
      dome: domeGeometry(),
      scissor: scissorGeometry(),
      stab: stabilizers(keys),
      domes: keys.map((key) => {
        const s = Math.min(1, key.h / 7);
        return { p: [key.x, 0, key.z] as [number, number, number], s: [s, 1, s] as [number, number, number] };
      }),
      scissors: keys.map((key) => {
        const depth = key.shape ? 1 : Math.min(1, (key.h - 1.2) / MECH.scissorDepth);
        const width = Math.min(1, key.w / (u - k.gap));
        return { p: [key.x, 0, key.z] as [number, number, number], s: [width, 1, depth] as [number, number, number] };
      }),
    };
    return { groups: [...byShape.values()], material: keycapMaterial(atlas.texture), mech, tray, rim };
  }, [k]);

  return (
    <group name="input.keyboard">
      <mesh name="input.keyboard.plate" geometry={tray.plate} material={im.steelSheet} position={[mm(k.center[0]), 0, mm(k.center[1])]} receiveShadow />
      <mesh name="input.keyboard.membrane" geometry={tray.membrane} material={m.keyboardFloor} position={[mm(k.center[0]), 0, mm(k.center[1])]} receiveShadow />
      <mesh name="input.keyboard.rim" geometry={rim} material={m.darkPlastic} position={[mm(k.center[0]), mm(MECH.membrane[1]), mm(k.center[1])]} />
      <group name="input.keyboard.mechanism" scale={MM} visible={interior}>
        <Instanced name="input.keyboard.domes" geometry={mech.dome} material={im.rubberDome} items={mech.domes} />
        <Instanced name="input.keyboard.scissors" geometry={mech.scissor} material={im.scissor} items={mech.scissors} />
        {mech.stab && <mesh name="input.keyboard.stabilizers" geometry={mech.stab} material={im.steelSheet} />}
      </group>
      {groups.map((g, i) => (
        <KeyInstances key={i} geometry={g.geometry} keys={g.keys} material={material} y={mm(k.capTop - k.capThickness)} name="input.keyboard.caps" />
      ))}
    </group>
  );
}

function KeyInstances({
  geometry,
  keys,
  material,
  y,
  centerY = false,
  name,
}: {
  geometry: BufferGeometry;
  keys: Key[];
  material: MeshPhysicalMaterial;
  y: number;
  centerY?: boolean;
  name: string;
}) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    const bb = geometry.boundingBox ?? (geometry.computeBoundingBox(), geometry.boundingBox!);
    const lift = centerY ? (bb.max.y - bb.min.y) / 2 : 0;
    keys.forEach((key, i) => {
      o.position.set(mm(key.x), y + lift, mm(key.z));
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.userData.keyIds = keys.map((k) => k.id);
  }, [geometry, keys, y, centerY]);
  return <instancedMesh ref={ref} name={name} args={[geometry, material, keys.length]} castShadow receiveShadow />;
}
