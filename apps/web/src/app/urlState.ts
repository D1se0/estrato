import { PART_BY_ID } from "../devices/laptop/catalog";
import { cameraHandle, type SharedPose } from "../engine/runtime";
import { useLocale } from "../i18n/locale";
import { useExplore, VIEW_MODES, type ViewMode } from "../store/explore";

/**
 * Enlace compartible (sección 7.8): la URL guarda pieza, modo, despiece, cámara, idioma y nivel.
 *   ?pieza=ram&modo=rayosx&despiece=40&camara=-30,68,11.2,0,0.78,-0.3&lang=en&nivel=tecnico
 * Se reescribe con replaceState (sin llenar el historial) y conserva los parámetros que no son suyos.
 */
export type Shared = { part: string | null; mode: ViewMode | null; explode: number | null; camera: SharedPose | null };

export function parseShared(search: string): Shared {
  const q = new URLSearchParams(search);
  const part = q.get("pieza");
  const mode = q.get("modo");
  const e = Number(q.get("despiece"));
  const cam = (q.get("camara") ?? "").split(",").map(Number);
  return {
    part: part && PART_BY_ID.has(part) && part !== "laptop" ? part : null,
    mode: mode && (VIEW_MODES as string[]).includes(mode) ? (mode as ViewMode) : null,
    explode: q.has("despiece") && Number.isFinite(e) ? Math.min(100, Math.max(0, e)) / 100 : null,
    camera:
      cam.length === 6 && cam.every(Number.isFinite)
        ? { azimuth: cam[0]!, polar: cam[1]!, distance: Math.min(30, Math.max(2.2, cam[2]!)), target: [cam[3]!, cam[4]!, cam[5]!] }
        : null,
  };
}

const OWN = ["pieza", "modo", "despiece", "camara", "lang", "nivel"];

/** URL del estado actual. */
export function sharedSearch(base = location.search): string {
  const q = new URLSearchParams(base);
  for (const k of OWN) q.delete(k);
  const s = useExplore.getState();
  const l = useLocale.getState();
  if (s.selected) q.set("pieza", s.selected);
  if (s.mode !== "solido") q.set("modo", s.mode);
  if (s.explode > 0) q.set("despiece", String(Math.round(s.explode * 100)));
  const cam = cameraHandle.read();
  if (cam) q.set("camara", [cam.azimuth, cam.polar, cam.distance, ...cam.target].join(","));
  q.set("lang", l.locale);
  if (l.level !== "basico") q.set("nivel", l.level);
  const out = q.toString().replace(/%2C/g, ",");
  return out ? `?${out}` : "";
}

export function shareUrl() {
  return `${location.origin}${location.pathname}${sharedSearch()}`;
}

/** Aplica el estado de la URL una vez la escena está lista. */
export function applyShared(s: Shared) {
  const ex = useExplore.getState();
  if (s.mode) ex.setMode(s.mode);
  if (s.part) ex.select(s.part);
  // Tras un fotograma: la selección de una pieza interior abre el equipo, y aquí manda la URL.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (s.explode !== null) useExplore.getState().setExplode(s.explode, true);
      if (s.camera) cameraHandle.write(s.camera);
    }),
  );
}

/** Mantiene la URL al día: al cambiar el estado y cuando la cámara se detiene. */
export function startUrlSync(): () => void {
  let timer = 0;
  const write = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      const next = sharedSearch();
      if (next !== location.search) history.replaceState(history.state, "", `${location.pathname}${next}${location.hash}`);
    }, 400);
  };
  const a = useExplore.subscribe((s, p) => {
    if (s.selected !== p.selected || s.mode !== p.mode || s.explode !== p.explode) write();
  });
  const b = useLocale.subscribe((s, p) => {
    if (s.locale !== p.locale || s.level !== p.level) write();
  });
  const c = cameraHandle.onRest(write);
  write();
  return () => {
    a();
    b();
    c();
    clearTimeout(timer);
  };
}
