import { create } from "zustand";
import type { DeviceContent, Locale, ReadingLevel } from "@estrato/content";

/**
 * Idioma y nivel de lectura. El idioma se elige por la URL (?lang=) o por la última elección guardada
 * en este navegador. El español es el idioma principal (brief, sección 8): sin elección, español.
 */
const KEY = "estrato.prefs";

function initial(): { locale: Locale; level: ReadingLevel } {
  if (typeof window === "undefined") return { locale: "es", level: "basico" };
  const url = new URLSearchParams(location.search);
  let saved: { locale?: string; level?: string } = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as typeof saved;
  } catch {
    saved = {};
  }
  const pick = url.get("lang") ?? saved.locale ?? "es";
  const lvl = url.get("nivel") ?? saved.level;
  return {
    locale: pick === "en" ? "en" : "es",
    level: lvl === "intermedio" || lvl === "tecnico" ? lvl : "basico",
  };
}

type LocaleState = {
  locale: Locale;
  level: ReadingLevel;
  /** Contenido cargado por idioma; se pide al cambiar de idioma. */
  content: Partial<Record<Locale, DeviceContent>>;
  failed: boolean;
  setLocale: (l: Locale) => void;
  setLevel: (l: ReadingLevel) => void;
};

function save(s: { locale: Locale; level: ReadingLevel }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ locale: s.locale, level: s.level }));
  } catch {
    /* Almacenamiento no disponible (modo privado estricto): la preferencia dura la sesión. */
  }
}

export const useLocale = create<LocaleState>((set, get) => ({
  ...initial(),
  content: {},
  failed: false,
  setLocale: (locale) => {
    set({ locale });
    save(get());
    void loadContent(locale);
  },
  setLevel: (level) => {
    set({ level });
    save(get());
  },
}));

const loaders: Record<Locale, () => Promise<{ default: unknown }>> = {
  es: () => import("@estrato/content/data/laptop/es.json"),
  en: () => import("@estrato/content/data/laptop/en.json"),
};

const pending = new Map<Locale, Promise<void>>();
export function loadContent(locale: Locale): Promise<void> {
  if (useLocale.getState().content[locale]) return Promise.resolve();
  let p = pending.get(locale);
  if (!p) {
    p = loaders[locale]()
      .then((m) => {
        useLocale.setState((s) => ({ content: { ...s.content, [locale]: m.default as DeviceContent }, failed: false }));
      })
      .catch(() => {
        pending.delete(locale);
        useLocale.setState({ failed: true });
      });
    pending.set(locale, p);
  }
  return p;
}

/**
 * Contenido del idioma activo. Mientras llega el nuevo, se sigue mostrando el anterior para no dejar
 * la interfaz en blanco al cambiar de idioma.
 */
export function useContent(): DeviceContent | null {
  return useLocale((s) => s.content[s.locale] ?? s.content.es ?? s.content.en ?? null);
}

/** Lectura fuera de React (anunciador, buscador). */
export function contentNow(): DeviceContent | null {
  const s = useLocale.getState();
  return s.content[s.locale] ?? s.content.es ?? s.content.en ?? null;
}

useLocale.subscribe((s, prev) => {
  if (s.locale !== prev.locale && typeof document !== "undefined") document.documentElement.lang = s.locale;
});
if (typeof document !== "undefined") document.documentElement.lang = useLocale.getState().locale;
