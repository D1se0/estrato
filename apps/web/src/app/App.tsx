import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Announcer } from "../ui/Announcer";
import { ChallengePanel } from "../ui/ChallengePanel";
import { Header } from "../ui/Header";
import { CollectionDialog } from "../ui/CollectionDialog";
import { HelpDialog } from "../ui/HelpDialog";
import { KeystrokePanel } from "../ui/KeystrokePanel";
import { ModeBar } from "../ui/ModeBar";
import { PartPanel } from "../ui/PartPanel";
import { PartsRail } from "../ui/PartsDrawer";
import { Sheet } from "../ui/Sheet";
import { StrataRuler } from "../ui/StrataRuler";
import { TextAtlas } from "../ui/TextAtlas";
import { WorkshopPanel } from "../ui/WorkshopPanel";
import { useShortcuts } from "../ui/useShortcuts";
import { usePointerSheen } from "../ui/usePointerSheen";
import { loadContent, useContent, useLocale } from "../i18n/locale";
import { useUI } from "../i18n/ui";
import { useExplore } from "../store/explore";
import { useLearn } from "../store/learn";
import { useStudio } from "../store/studio";
import { applyShared, parseShared, startUrlSync } from "./urlState";
import { hasWebGL2 } from "./webgl";
import { markModuleLoaded, playIntro, prepareIntro, useBoot } from "./intro";
import { Boot } from "../ui/Boot";

const Stage = lazy(() =>
  import("../scene/Stage").then((m) => {
    markModuleLoaded();
    return { default: m.Stage };
  }),
);

function ContentError() {
  const t = useUI();
  const locale = useLocale((s) => s.locale);
  return (
    <div role="alert" className="glass pointer-events-auto absolute left-1/2 top-1/2 z-50 w-[min(420px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 p-5">
      <p className="text-[16px] leading-[1.5]">{t.app.contentError}</p>
      <button type="button" className="seg seg--wide seg--primary mt-4" onClick={() => void loadContent(locale)}>
        {t.app.retry}
      </button>
    </div>
  );
}

function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [v, setV] = useState(read);
  useEffect(() => {
    const on = () => setV(read());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return v;
}

export function App() {
  const t = useUI();
  const ambient = useStudio((s) => s.ambient);
  const webgl = useMemo(hasWebGL2, []);
  usePointerSheen();
  useShortcuts();
  const ready = useStudio((s) => s.sceneReady);
  const content = useContent();
  const failed = useLocale((s) => s.failed);
  const panel = useExplore((s) => s.selected !== null);
  const workshop = useExplore((s) => s.workshop);
  const narrating = useExplore((s) => s.keyStage !== null);
  const challenge = useLearn((s) => s.challenge !== null);
  const { w, h } = useViewport();
  const narrow = w < 900;
  // Por debajo de 1280 px, riel + panel + regla no dejan sitio a la pieza: con el panel abierto
  // el riel se retira (las migas del panel ya dan la ruta). Explorer encuadra con la misma regla.
  const cramped = w < 1280;
  const compact = w < 640 || h < 700;

  useEffect(() => {
    document.documentElement.dataset.ambient = ambient;
  }, [ambient]);
  useEffect(() => {
    void loadContent(useLocale.getState().locale);
    prepareIntro();
  }, []);
  // Contexto WebGL perdido: se espera a que el navegador lo devuelva y se vuelve a montar la escena
  // en un lienzo nuevo (texturas, programas y pasadas se reconstruyen). Si no vuelve en 5 s, se
  // monta igualmente. El estado (pieza, modo, despiece) vive en los almacenes y se conserva.
  // Al desmontarse, R3F fuerza la pérdida del contexto del lienzo viejo: ese aviso llega de un
  // lienzo ya retirado y se ignora (si no, la escena volvería a «recuperándose» sin fin).
  const [stageKey, setStageKey] = useState(0);
  const generation = useRef(0);
  const lostTimer = useRef(0);
  const remount = useCallback((gen: number = generation.current) => {
    if (gen !== generation.current) return;
    window.clearTimeout(lostTimer.current);
    generation.current += 1;
    useStudio.getState().setGlLost(false);
    setStageKey(generation.current);
  }, []);
  const contextLost = useCallback((gen: number) => {
    if (gen !== generation.current) return;
    useStudio.getState().setGlLost(true);
    useStudio.getState().setSceneReady(false);
    window.clearTimeout(lostTimer.current);
    lostTimer.current = window.setTimeout(() => remount(gen), 5000);
  }, [remount]);
  const phase = useBoot((s) => s.phase);
  const introDone = phase === "done";
  // La entrada empieza con la escena y los textos listos.
  useEffect(() => {
    if (ready && content) playIntro();
  }, [ready, content]);
  useEffect(() => {
    document.title = t.app.title;
  }, [t]);

  // Enlace compartido: se aplica una vez, con la escena lista; después la URL sigue al estado.
  // Tras la entrada: durante ella el modo pasa por constelación y no debe quedar en la URL.
  useEffect(() => {
    if (!ready || !introDone) return;
    applyShared(parseShared(location.search));
    return startUrlSync();
  }, [ready, introDone]);

  const docked = workshop ? <WorkshopPanel /> : narrating ? <KeystrokePanel /> : challenge ? <ChallengePanel /> : panel ? <PartPanel /> : null;
  const sheetKey = workshop ? "workshop" : narrating ? "keystroke" : challenge ? "challenge" : "part";

  if (!webgl) return <TextAtlas />;

  return (
    <main className="relative h-full w-full">
      <h1 className="sr-only">{t.app.title}</h1>
      <div className="absolute inset-0">
        <Suspense fallback={null}>
          <Stage key={stageKey} generation={stageKey} onContextLost={contextLost} onContextRestored={remount} />
        </Suspense>
      </div>
      {introDone && ready ? <Header width={w} /> : null}
      {failed && !content ? <ContentError /> : <Boot />}
      {ready && content && introDone ? (
        <>
          {workshop || narrating || (docked && (narrow || cramped)) ? null : <PartsRail narrow={narrow} />}
          {workshop || narrating || (narrow && docked) ? null : (
            <div className={`ruler-dock ${docked ? "ruler-dock--panel" : ""}`}>
              <StrataRuler compact={compact} />
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center p-4 sm:p-6">
            <ModeBar />
          </div>
          {docked ? (
            narrow ? (
              <Sheet key={sheetKey}>{docked}</Sheet>
            ) : (
              <div className="panel-dock">{docked}</div>
            )
          ) : null}
          <Announcer />
          <HelpDialog />
          <CollectionDialog />
        </>
      ) : null}
    </main>
  );
}
