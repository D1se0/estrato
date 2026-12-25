import { ContactShadows } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef } from "react";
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
import { renderHandle } from "../engine/runtime";
import { MAX_DPR, TARGET_FPS, useQuality } from "../store/quality";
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
    renderHandle.invalidate = invalidate;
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

/**
 * Mide los fotogramas seguidos (con frameloop "demand" el reposo no cuenta: un hueco de más de
 * 250 ms corta la medida) y, si la media de 40 queda por debajo del 75 % del objetivo, baja un
 * escalón. Tres segundos de espera entre escalones para que el anterior surta efecto.
 */
function AdaptiveQuality() {
  const setDpr = useThree((s) => s.setDpr);
  const level = useQuality((s) => s.level);
  const acc = useRef({ frames: 0, time: 0, cooldownUntil: 0 });
  useEffect(() => {
    setDpr(level >= 1 ? 1 : Math.min(window.devicePixelRatio || 1, MAX_DPR));
  }, [level, setDpr]);
  useFrame((_, dt) => {
    const q = useQuality.getState();
    if (q.fixed || q.level >= 4) return;
    const a = acc.current;
    if (dt > 0.25) {
      a.frames = 0;
      a.time = 0;
      return;
    }
    a.frames++;
    a.time += dt;
    if (a.frames < 40) return;
    const fps = a.frames / a.time;
    a.frames = 0;
    a.time = 0;
    const now = performance.now();
    if (fps < TARGET_FPS * 0.75 && now > a.cooldownUntil) {
      a.cooldownUntil = now + 3000;
      q.lower(Math.round(fps));
    }
  });
  return null;
}

/** Con la pestaña oculta no se dibuja nada; al volver se pide un fotograma. */
function PauseWhenHidden() {
  const setFrameloop = useThree((s) => s.setFrameloop);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const on = () => {
      setFrameloop(document.hidden ? "never" : "demand");
      if (!document.hidden) invalidate();
    };
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, [setFrameloop, invalidate]);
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
  // La tapa cambia la silueta: al terminar de moverse se vuelve a hornear (si no, quedaba la sombra
  // de la tapa abierta bajo el equipo cerrado; ronda 3).
  const lidRest = useStudio((s) => s.lidRest);
  // En constelación la sombra del sólido sería mentira: queda un rastro tenue.
  const faint = useExplore((s) => s.mode === "constelacion");
  const off = useQuality((s) => s.level >= 4);
  if (off) return null;
  return (
    <ContactShadows
      key={moving ? "moving" : `still-${explode}-${lidRest}`}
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

type StageProps = {
  /** Número de este lienzo: sus avisos dicen de cuál vienen. */
  generation?: number;
  /** El navegador ha retirado el contexto WebGL (GPU reiniciada, demasiadas pestañas…). */
  onContextLost?: (generation: number) => void;
  onContextRestored?: (generation: number) => void;
};

export function Stage({ generation = 0, onContextLost, onContextRestored }: StageProps) {
  const reduced = useStudio((s) => s.reducedMotion);
  const level = useQuality((s) => s.level);
  const lost = useStudio((s) => s.glLost);
  return (
    <Canvas
      frameloop="demand"
      shadows={{ type: PCFShadowMap }}
      dpr={[1, MAX_DPR]}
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
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        canvas.addEventListener("webglcontextlost", (e) => {
          // Sin preventDefault el navegador no intentaría devolverlo.
          e.preventDefault();
          onContextLost?.(generation);
        });
        canvas.addEventListener("webglcontextrestored", () => onContextRestored?.(generation));
      }}
    >
      {/*
        Contexto perdido: la escena se vacía aquí, dentro del reconciliador de R3F. Así, cuando App
        desmonta este lienzo para montar uno nuevo, no quedan raíces de <Html> (anotaciones,
        marcadores) que React DOM tendría que desmontar a mitad de su propio render.
      */}
      {lost ? null : (
        <>
          <AdaptiveQuality />
          <PauseWhenHidden />
          <FrameBookkeeping />
          <Cyclorama />
          <Lighting />
          <Suspense fallback={null}>
            <Explorer />
            <Shadows />
            <ReadySignal />
          </Suspense>
          {reduced || level >= 3 ? null : <Dust />}
          <CameraRig />
          <Effects toneMap={toneMap} ao={params.get("ao") !== "0" && level < 2} />
        </>
      )}
    </Canvas>
  );
}
