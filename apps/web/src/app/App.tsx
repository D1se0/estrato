import { lazy, Suspense, useEffect, useMemo } from "react";
import { AmbientToggle } from "../ui/AmbientToggle";
import { Brand } from "../ui/Brand";
import { LidToggle } from "../ui/LidToggle";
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

export function App() {
  const ambient = useStudio((s) => s.ambient);
  const webgl = useMemo(hasWebGL2, []);
  usePointerSheen();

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
      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-5 sm:p-6 md:p-8">
        <Brand />
        <div className="flex flex-col items-end gap-2 sm:flex-row">
          <LidToggle />
          <AmbientToggle />
        </div>
      </header>
    </main>
  );
}
