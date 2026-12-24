import { ContactShadows } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect } from "react";
import { ACESFilmicToneMapping, PCFShadowMap, SRGBColorSpace } from "three";
import { useStudio } from "../store/studio";
import { AMBIENTS } from "./ambient";
import { CameraRig } from "./CameraRig";
import { Cyclorama } from "./Cyclorama";
import { Dust } from "./Dust";
import { backgroundClick, Explorer } from "./Explorer";
import { useExplore } from "../store/explore";
import { Effects, type ToneMap } from "./Effects";
import { markLabReady, registerRenderer } from "./lab";
import { Lighting } from "./Lighting";

const params = typeof location !== "undefined" ? new URLSearchParams(location.search) : new URLSearchParams();
// ACES elegido tras comparar capturas (ver DECISIONS.md); ?tm=agx para comparar.
const toneMap: ToneMap = params.get("tm") === "agx" ? "agx" : "aces";

/** Mantiene el contador de draw calls por fotograma completo (el compositor hace varias pasadas). */
function FrameBookkeeping() {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const scene = useThree((s) => s.scene);
  const ambient = useStudio((s) => s.ambient);
  useEffect(() => {
    gl.info.autoReset = false;
    registerRenderer(gl, invalidate, scene);
  }, [gl, invalidate, scene]);
  // Con frameloop "demand", un cambio de ambiente pide fotogramas durante la transición.
  useEffect(() => {
    let raf = 0;
    const until = performance.now() + 1200;
    const tick = () => {
      invalidate();
      if (performance.now() < until) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [ambient, invalidate]);
  useFrame(() => gl.info.reset(), -1000);
  return null;
}

function ReadySignal() {
  const setSceneReady = useStudio((s) => s.setSceneReady);
  useEffect(() => {
    // Dos fotogramas tras montar: el entorno ya está horneado y el compositor listo.
    let a = 0;
    let b = 0;
    a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => {
        setSceneReady(true);
        markLabReady();
      });
    });
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
  }, [setSceneReady]);
  return null;
}

/**
 * Sombra de contacto. Con el equipo quieto se hornea una vez; mientras el despiece se mueve se
 * recalcula cada fotograma, y al abrirse se fragmenta sola: cada capa proyecta la suya y las altas
 * se desvanecen con la distancia al suelo.
 */
function Shadows() {
  const ambient = useStudio((s) => s.ambient);
  const moving = useExplore((s) => s.moving);
  const explode = useExplore((s) => s.explode);
  // En constelación la sombra del sólido sería mentira: queda un rastro tenue.
  const faint = useExplore((s) => s.mode === "constelacion");
  return (
    <ContactShadows
      key={moving ? "moving" : `still-${explode}`}
      position={[0, -0.28, 0]}
      opacity={AMBIENTS[ambient].shadowOpacity * (faint ? 0.3 : 1)}
      scale={6}
      blur={2.6}
      far={1.2}
      resolution={512}
      color="#17181A"
      frames={moving ? Infinity : 1}
    />
  );
}

export function Stage() {
  const reduced = useStudio((s) => s.reducedMotion);
  return (
    <Canvas
      frameloop="demand"
      shadows={{ type: PCFShadowMap }}
      dpr={[1, 2]}
      camera={{ fov: 24, near: 0.1, far: 200, position: [-4, 3.6, 6] }}
      gl={{
        antialias: false,
        powerPreference: "high-performance",
        alpha: false,
        stencil: false,
        outputColorSpace: SRGBColorSpace,
        toneMapping: ACESFilmicToneMapping,
      }}
      aria-hidden="true"
      onPointerMissed={backgroundClick}
    >
      <FrameBookkeeping />
      <Cyclorama />
      <Lighting />
      <Suspense fallback={null}>
        <Explorer />
        <Shadows />
        <ReadySignal />
      </Suspense>
      {reduced ? null : <Dust />}
      <CameraRig />
      <Effects toneMap={toneMap} ao={params.get("ao") !== "0"} />
    </Canvas>
  );
}
