import { useThree } from "@react-three/fiber";
import { EffectComposer, N8AO, Outline, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import { useCallback, useMemo } from "react";
import type { OutlineEffect } from "postprocessing";
import type { Mesh } from "three";
import { filterActive, useExplore } from "../store/explore";
import { useStudio } from "../store/studio";
import { filterMeshes, meshesOf } from "./parts";

const NONE: string[] = [];

export type ToneMap = "agx" | "aces";

// ?outline=0 desactiva los contornos (diagnóstico de rendimiento).
const noOutline = typeof location !== "undefined" && new URLSearchParams(location.search).get("outline") === "0";

/** Mallas bajo los objetos de escena con esos nombres (resaltado de los pasos del taller). */
function useObjectMeshes(names: string[]): Mesh[] {
  const scene = useThree((s) => s.scene);
  const interior = useStudio((s) => s.interior);
  return useMemo(() => {
    const root = scene.getObjectByName("explore.root");
    if (!root || !names.length) return [];
    const out: Mesh[] = [];
    for (const n of names)
      root.getObjectByName(n)?.traverse((o) => {
        if ((o as Mesh).isMesh) out.push(o as Mesh);
      });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [names, scene, interior]);
}

function usePartMeshes(id: string | null): Mesh[] {
  const scene = useThree((s) => s.scene);
  const interior = useStudio((s) => s.interior);
  return useMemo(() => {
    if (!id) return [];
    const root = scene.getObjectByName("explore.root");
    return root ? meshesOf(root, id) : [];
    // El interior monta sus mallas visibles al activarse: se vuelve a resolver.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, scene, interior]);
}

/**
 * El contorno de postprocessing dibuja la escena entera en una pasada de profundidad solo para
 * distinguir bordes ocultos. Aquí ocultos y visibles llevan el mismo color, así que esa pasada sobra:
 * se anula y el contorno cuesta solo las mallas seleccionadas (no duplica las llamadas de dibujo).
 */
function useCheapOutline() {
  return useCallback((e: OutlineEffect | null) => {
    if (e) (e as unknown as { depthPass: { render: () => void } }).depthPass.render = () => {};
  }, []);
}

/**
 * N8AO detecta materiales transparentes y, si los hay, vuelve a dibujar cada uno en una pasada propia.
 * Con el vidrio esmerilado o los rayos X casi toda la escena es transparente y las llamadas de dibujo
 * se duplicarían. La oclusión sobre superficies translúcidas no aporta: se calcula solo con lo opaco.
 */
function opaqueOnlyAO(e: unknown) {
  const pass = e as { configuration?: { transparencyAware: boolean } } | null;
  if (pass?.configuration) pass.configuration.transparencyAware = false;
}

/**
 * Posprocesado sutil: oclusión ambiental, antialiasing, viñeta mínima y mapeo tonal. Contorno fino
 * claro para la pieza bajo el puntero; brasa, más fino aún, para la seleccionada.
 */
export function Effects({ toneMap = "aces", ao = true }: { toneMap?: ToneMap; ao?: boolean }) {
  const hovered = useExplore((s) => s.hovered);
  const selected = useExplore((s) => s.selected);
  const mode = useExplore((s) => s.mode);
  const ambient = useStudio((s) => s.ambient);
  const hoverMeshes = usePartMeshes(hovered && hovered !== selected ? hovered : null);
  const partMeshes = usePartMeshes(selected && selected !== "laptop" ? selected : null);
  const focus = useExplore((s) => (s.workshop ? s.focus : NONE));
  const focusMeshes = useObjectMeshes(focus);
  // Filtro activo y nada seleccionado: las piezas que lo cumplen llevan el contorno de selección.
  const filter = useExplore((s) => s.filter);
  const filtering = useExplore((s) => filterActive(s.filter) && !s.selected && !s.workshop && s.keyStage === null && s.flows.length === 0);
  const scene = useThree((s) => s.scene);
  const interior = useStudio((s) => s.interior);
  const filterHits = useMemo(() => {
    const root = scene.getObjectByName("explore.root");
    return filtering && root ? [...filterMeshes(root, filter)] : [];
    // El interior monta sus mallas al activarse: se vuelve a resolver.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtering, filter, scene, interior]);
  const hoverOutline = useMemo(() => hoverMeshes.filter((m) => !m.userData.microMesh), [hoverMeshes]);
  // El microdetalle no lleva contorno: a su escala sería ruido, y de lejos ni se dibuja.
  const selectedMeshes = useMemo(
    () => (focusMeshes.length ? focusMeshes : filterHits.length ? filterHits : partMeshes).filter((m) => !m.userData.microMesh),
    [focusMeshes, filterHits, partMeshes],
  );
  const outlines = mode !== "constelacion" && !noOutline;
  const cheap = useCheapOutline();
  const hoverColor = ambient === "clara" ? 0xffffff : 0xe7e8e8;
  return (
    <EffectComposer multisampling={0} enableNormalPass={false} autoClear={false}>
      <>{ao ? <N8AO ref={opaqueOnlyAO} aoRadius={0.06} distanceFalloff={0.6} intensity={1.6} quality="medium" halfRes={false} /> : null}</>
      <>
        {outlines && hoverMeshes.length ? (
          <Outline
            ref={cheap}
            selection={hoverOutline}
            visibleEdgeColor={hoverColor}
            hiddenEdgeColor={hoverColor}
            edgeStrength={2.2}
            blendFunction={BlendFunction.SCREEN}
            width={1400}
          />
        ) : null}
      </>
      <>
        {outlines && selectedMeshes.length ? (
          <Outline ref={cheap} selection={selectedMeshes} visibleEdgeColor={0xd9825b} hiddenEdgeColor={0xd9825b} edgeStrength={2.6} blendFunction={BlendFunction.ALPHA} width={1400} />
        ) : null}
      </>
      <SMAA />
      <ToneMapping mode={toneMap === "agx" ? ToneMappingMode.AGX : ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.32} darkness={0.28} eskil={false} />
    </EffectComposer>
  );
}
