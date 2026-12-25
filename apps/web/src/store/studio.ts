import { create } from "zustand";

export type Ambient = "clara" | "profunda";

type StudioState = {
  ambient: Ambient;
  reducedMotion: boolean;
  sceneReady: boolean;
  /** Apertura objetivo de la tapa, en grados (0 cerrada). La escena la anima. */
  lidAngle: number;
  /** Si es false, el cambio de tapa es inmediato (pruebas y movimiento reducido). */
  lidAnimate: boolean;
  /** Sube cada vez que la tapa termina de moverse: la sombra de contacto se vuelve a hornear. */
  lidRest: number;
  lidSettled: () => void;
  setLid: (deg: number, animate?: boolean) => void;
  /**
   * El interior solo se dibuja cuando algo lo deja a la vista (despiece, rayos X, carcasa retirada).
   * Con el equipo montado está oculto por completo y dibujarlo sería trabajo perdido.
   */
  interior: boolean;
  setInterior: (v: boolean) => void;
  setAmbient: (a: Ambient) => void;
  toggleAmbient: () => void;
  setSceneReady: (v: boolean) => void;
  /** Contexto WebGL perdido: la escena se está recuperando. */
  glLost: boolean;
  setGlLost: (v: boolean) => void;
  /** Sonido del taller (apagado por defecto; la preferencia se guarda en este navegador). */
  sound: boolean;
  setSound: (v: boolean) => void;
};

const SOUND_KEY = "estrato.sonido";
const storedSound = (() => {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(SOUND_KEY) === "1";
  } catch {
    return false;
  }
})();

const prefersReduced =
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

export const useStudio = create<StudioState>((set) => ({
  ambient: "clara",
  reducedMotion: prefersReduced,
  sceneReady: false,
  lidAngle: 110,
  lidAnimate: true,
  lidRest: 0,
  lidSettled: () => set((s) => ({ lidRest: s.lidRest + 1 })),
  setLid: (lidAngle, animate = true) => set({ lidAngle, lidAnimate: animate }),
  interior: false,
  setInterior: (interior) => set({ interior }),
  setAmbient: (ambient) => set({ ambient }),
  toggleAmbient: () => set((s) => ({ ambient: s.ambient === "clara" ? "profunda" : "clara" })),
  setSceneReady: (sceneReady) => set({ sceneReady }),
  glLost: false,
  setGlLost: (glLost) => set({ glLost }),
  sound: storedSound,
  setSound: (sound) => {
    try {
      localStorage.setItem(SOUND_KEY, sound ? "1" : "0");
    } catch {
      // Sin almacenamiento: vale para esta visita.
    }
    set({ sound });
  },
}));
