import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Announcer } from "../ui/Announcer";
import { ChallengePanel } from "../ui/ChallengePanel";
import { Header } from "../ui/Header";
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

const Stage = lazy(() => import("../scene/Stage").then((m) => ({ default: m.Stage })));

function Loading() {
  const t = useUI();
  return (
    <div role="status" className="absolute inset-0 grid place-items-center">
      <p className="mono text-[12px] tracking-[0.12em] uppercase text-[color:var(--ink-soft)]">{t.app.loading}</p>
    </div>
  );
}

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
  const compact = w < 640 || h < 700;

  useEffect(() => {
    document.documentElement.dataset.ambient = ambient;
  }, [ambient]);
  useEffect(() => {
    void loadContent(useLocale.getState().locale);
  }, []);
  useEffect(() => {
    document.title = t.app.title;
  }, [t]);

  // Enlace compartido: se aplica una vez, con la escena lista; después la URL sigue al estado.
  useEffect(() => {
    if (!ready) return;
    applyShared(parseShared(location.search));
    return startUrlSync();
  }, [ready]);

  const docked = workshop ? <WorkshopPanel /> : narrating ? <KeystrokePanel /> : challenge ? <ChallengePanel /> : panel ? <PartPanel /> : null;
  const sheetKey = workshop ? "workshop" : narrating ? "keystroke" : challenge ? "challenge" : "part";

  if (!webgl) return <TextAtlas />;

  return (
    <main className="relative h-full w-full">
      <h1 className="sr-only">{t.app.title}</h1>
      <div className="absolute inset-0">
        <Suspense fallback={<Loading />}>
          <Stage />
        </Suspense>
      </div>
      <Header width={w} />
      {failed && !content ? <ContentError /> : null}
      {ready && content ? (
        <>
          {workshop || narrating || (narrow && docked) ? null : <PartsRail narrow={narrow} />}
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
        </>
      ) : null}
    </main>
  );
}
