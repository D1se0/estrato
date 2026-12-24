import { EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";

export type ToneMap = "agx" | "aces";

/** Posprocesado sutil: oclusión ambiental, antialiasing, viñeta mínima y mapeo tonal. */
export function Effects({ toneMap = "aces", ao = true }: { toneMap?: ToneMap; ao?: boolean }) {
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <>{ao ? <N8AO aoRadius={0.06} distanceFalloff={0.6} intensity={1.6} quality="medium" halfRes={false} /> : null}</>
      <SMAA />
      <ToneMapping mode={toneMap === "agx" ? ToneMappingMode.AGX : ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.32} darkness={0.28} eskil={false} />
    </EffectComposer>
  );
}
