import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { AmbientToggle } from "../ui/AmbientToggle";
import { Brand } from "../ui/Brand";
import { Announcer } from "../ui/Announcer";
import { LidToggle } from "../ui/LidToggle";
import { ModeBar } from "../ui/ModeBar";
import { PartPanel } from "../ui/PartPanel";
import { WorkshopPanel } from "../ui/WorkshopPanel";
import { KeystrokePanel } from "../ui/KeystrokePanel";
import { StrataRuler } from "../ui/StrataRuler";
import { useShortcuts } from "../ui/useShortcuts";
import { useExplore } from "../store/explore";
import { usePointerSheen } from "../ui/usePointerSheen";
import { useStudio } from "../store/studio";
import { hasWebGL2 } from "./webgl";

const Stage = lazy(() => import("../scene/Stage").then((m) => ({ default: m.Stage })));

function NoWebGL() {
  return (
    <div className="glass mx-auto mt-[30vh] max-w-[520px] p-6">
      <h1 className="text-[22px] font-[620]">Este navegador no puede mostrar el modelo 3D</h1>
      <p className="mt-2 text-[16px] text-[color:var(--ink-soft)]">
        Estrato necesita WebGL 2. Prueba con una versión reciente de Chrome, Firefox, Safari o Edge, o activa la
        aceleración por hardware.
      </p>
    </div>
  );
}

function Loading() {
  return (
    <div role="status" className="absolute inset-0 grid place-items-center">
      <p className="mono text-[12px] tracking-[0.12em] uppercase text-[color:var(--ink-soft)]">Preparando el estudio</p>
    </div>
  );
}

/** Pantallas bajas o estrechas: regla más corta. */
function useCompact() {
  const query = "(max-width: 639px), (max-height: 700px)";
  const [compact, setCompact] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setCompact(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return compact;
}

export function App() {
  const ambient = useStudio((s) => s.ambient);
  const webgl = useMemo(hasWebGL2, []);
  usePointerSheen();
  useShortcuts();
  const ready = useStudio((s) => s.sceneReady);
  const panel = useExplore((s) => s.selected !== null);
  const workshop = useExplore((s) => s.workshop);
  const narrating = useExplore((s) => s.keyStage !== null);
  const compact = useCompact();

  useEffect(() => {
    document.documentElement.dataset.ambient = ambient;
  }, [ambient]);

  return (
    <main className="relative h-full w-full">
      <h1 className="sr-only">Estrato, atlas 3D de hardware: un portátil por dentro</h1>
      <div className="absolute inset-0">
        {webgl ? (
          <Suspense fallback={<Loading />}>
            <Stage />
          </Suspense>
        ) : (
          <NoWebGL />
        )}
      </div>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-4 p-5 sm:p-6 md:p-8">
        <Brand />
        <div className="glass pointer-events-auto flex items-center gap-1 p-1.5">
          <LidToggle />
          <AmbientToggle />
        </div>
      </header>
      {webgl && ready ? (
        <>
          {workshop || narrating ? null : (
            <div className={`ruler-dock ${panel ? "ruler-dock--panel" : ""}`}>
              <StrataRuler compact={compact} />
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center p-4 sm:p-6">
            <ModeBar />
          </div>
          <div className="panel-dock">
            {workshop ? <WorkshopPanel /> : narrating ? <KeystrokePanel /> : <PartPanel />}
          </div>
          <Announcer />
        </>
      ) : null}
    </main>
  );
}
