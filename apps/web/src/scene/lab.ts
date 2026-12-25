import type CameraControlsImpl from "camera-controls";
import type { WebGLRenderer } from "three";
import { applyPose, type CameraPose } from "./pose";
import { useStudio, type Ambient } from "../store/studio";
import { useExplore, VIEW_MODES, type ViewMode } from "../store/explore";
import { explodeRuntime, followControl, stepRuntime } from "../engine/runtime";
import { PART_BY_ID } from "../devices/laptop/catalog";
import { loadContent, useLocale } from "../i18n/locale";
import { introStage, useBoot } from "../app/intro";
import { useQuality } from "../store/quality";
import { useLearn } from "../store/learn";
import type { Locale, ReadingLevel } from "@estrato/content";

/**
 * Puerta de pruebas `window.__lab`. Solo en desarrollo y pruebas (import.meta.env.DEV o ?lab).
 * Los pasos del taller (`setStep`) llegan en la fase 5.
 */
type Lab = {
  /** Despiece inmediato (0–1), sin animación. */
  setExplode: (n: number) => void;
  /** Taller: entra (si no está dentro) y salta al paso n (0–13), inmediato; con fracción, a mitad del paso. */
  setStep: (n: number) => void;
  /** Taller: anima hasta el paso n. */
  animateStep: (n: number) => void;
  /** Taller: dirección de la tarjeta (1 desmontaje, −1 montaje). */
  setDirection: (d: 1 | -1) => void;
  workshop: (on: boolean) => void;
  /** Flujos: enciende exactamente los indicados (datos, energia, calor). */
  setFlows: (ids: string[]) => void;
  /** Tecla narrada: etapa 0–5, o null para cerrarla. */
  setKeyStage: (n: number | null) => void;
  /** Despiece animado, como lo pide la interfaz. */
  animateExplode: (n: number) => void;
  /** Valor de despiece dibujado ahora mismo. */
  explode: () => number;
  select: (id: string | null) => boolean;
  /** Centro en pantalla (px CSS) de una pieza, para pulsarla en las pruebas sin depender del encuadre. */
  screenOf: (id: string) => { x: number; y: number } | null;
  /** Vista parcial de la pieza elegida (p. ej. "left" o "right" en los puertos). */
  partView: (id: string | null) => void;
  isolate: (on: boolean) => void;
  setMode: (m: ViewMode) => boolean;
  setCut: (v: number) => void;
  hover: (id: string | null) => void;
  ready: boolean;
  setCamera: (pose: CameraPose) => void;
  setAmbient: (a: Ambient) => void;
  setLid: (deg: number) => void;
  /** Momento de la entrada (con ?intro=pausa): 0 nube, 1 sólido, 2 tapa abierta, 3 pantalla encendida. */
  introStage: (n: 0 | 1 | 2 | 3) => void;
  /** Ángulo actual de la tapa (grados), leído de la escena. */
  lid: () => number;
  freeze: () => void;
  redraw: () => void;
  /** Programas de sombreado aún compilándose. */
  pendingPrograms: () => number;
  meshes: (all?: boolean) => { name: string; triangles: number; instances: number }[];
  /** Oculta los objetos cuyo nombre empieza por alguno de los prefijos (para inspeccionar el interior). */
  hide: (prefixes: string[]) => number;
  show: () => void;
  /** Estado de exploración (para pruebas de interacción). */
  state: () => { selected: string | null; hovered: string | null; isolated: boolean; mode: ViewMode; explode: number; drawn: number; step: number; stepDrawn: number; workshop: boolean; flows: string[]; keyStage: number | null; locale: Locale; level: ReadingLevel; filter: string; challenge: string | null };
  /** Recuento de mallas que se dibujan, por tipo (diagnóstico de llamadas de dibujo). */
  census: () => Record<string, number>;
  stats: () => { calls: number; triangles: number; geometries: number; textures: number; programs: number };
  /** Idioma; la promesa se cumple con el contenido ya cargado. */
  setLocale: (l: Locale) => Promise<void>;
  setLevel: (l: ReadingLevel) => void;
  /** Filtros: sistemas separados por «+», dificultad y solo ampliables. */
  setFilter: (f: { systems?: string[]; difficulty?: string | null; upgradeable?: boolean }) => void;
  /** Retos: «find» con el índice del reto, «order» con la ronda; null los cierra. */
  challenge: (kind: "find" | "order" | null, n?: number) => void;
};

/**
 * Lo que mide la escena la registra quien la conoce (Explorer): así este módulo, que entra en el
 * paquete inicial, no arrastra three ni el catálogo de objetos.
 */
export const labProbe: { screenOf?: (id: string) => { x: number; y: number } | null } = {};
let camera: CameraControlsImpl | null = null;
let renderer: WebGLRenderer | null = null;
let invalidate: (() => void) | null = null;
let scene: import("three").Scene | null = null;

export const labEnabled =
  import.meta.env.DEV || (typeof location !== "undefined" && new URLSearchParams(location.search).has("lab"));

export function registerCamera(c: CameraControlsImpl) {
  camera = c;
}
export function registerRenderer(gl: WebGLRenderer, inv: () => void, sc?: import("three").Scene) {
  renderer = gl;
  scene = sc ?? null;
  invalidate = inv;
}

export function installLab() {
  if (!labEnabled || typeof window === "undefined") return;
  const lab: Lab = {
    ready: false,
    setExplode(n) {
      useExplore.getState().setExplode(n, true);
      explodeRuntime.t = explodeRuntime.target = Math.min(1, Math.max(0, n));
      invalidate?.();
    },
    setStep(n) {
      const s = useExplore.getState();
      if (!s.workshop) s.enterWorkshop();
      // Admite fracción (a mitad de un paso, para capturar el movimiento): se fija sin redondear.
      const v = Math.min(13, Math.max(0, n));
      useExplore.setState({ step: v, stepInstant: true });
      stepRuntime.s = stepRuntime.target = v;
      invalidate?.();
    },
    animateStep(n) {
      const s = useExplore.getState();
      if (!s.workshop) s.enterWorkshop();
      useExplore.getState().setStep(n, false);
      invalidate?.();
    },
    setDirection(d) {
      useExplore.getState().setDirection(d);
    },
    workshop(on) {
      const s = useExplore.getState();
      if (on && !s.workshop) s.enterWorkshop();
      if (!on && s.workshop) s.exitWorkshop();
      invalidate?.();
    },
    setFlows(ids) {
      const s = useExplore.getState();
      for (const f of ["datos", "energia", "calor"] as const) if (ids.includes(f) !== s.flows.includes(f)) useExplore.getState().toggleFlow(f);
      invalidate?.();
    },
    setKeyStage(n) {
      useExplore.getState().setKeyStage(n);
      invalidate?.();
    },
    animateExplode(n) {
      useExplore.getState().setExplode(n, false);
      invalidate?.();
    },
    explode() {
      return explodeRuntime.t;
    },
    select(id) {
      if (id !== null && !PART_BY_ID.has(id)) return false;
      useExplore.getState().select(id);
      invalidate?.();
      return true;
    },
    screenOf(id) {
      return labProbe.screenOf?.(id) ?? null;
    },
    partView(id) {
      useExplore.getState().setPartView(id);
      invalidate?.();
    },
    isolate(on) {
      useExplore.getState().setIsolated(on);
      invalidate?.();
    },
    setMode(m) {
      if (!VIEW_MODES.includes(m)) return false;
      useExplore.getState().setMode(m);
      invalidate?.();
      return true;
    },
    setCut(v) {
      useExplore.getState().setCut(v);
      invalidate?.();
    },
    hover(id) {
      useExplore.getState().hover(id);
      invalidate?.();
    },
    setCamera(pose) {
      followControl.cancel();
      if (camera) applyPose(camera, pose, false);
      invalidate?.();
    },
    setAmbient(a) {
      useStudio.getState().setAmbient(a);
      invalidate?.();
    },
    setLid(deg) {
      useStudio.getState().setLid(deg, false);
      invalidate?.();
    },
    lid() {
      const g = scene?.getObjectByName("display.lid");
      return g ? Math.round((-g.rotation.x * 180) / Math.PI * 10) / 10 : NaN;
    },
    redraw() {
      invalidate?.();
    },
    pendingPrograms() {
      // three compila en paralelo (KHR_parallel_shader_compile) y no dibuja una malla hasta que su
      // programa está listo: una captura tomada antes saldría sin esas piezas.
      const programs = (renderer?.info.programs ?? []) as unknown as { isReady?: () => boolean }[];
      return programs.filter((p) => p.isReady && !p.isReady()).length;
    },
    freeze() {
      useStudio.setState({ reducedMotion: true });
      invalidate?.();
    },
    meshes(all = false) {
      const out: { name: string; triangles: number; instances: number; own?: string; parent?: string; material?: string }[] = [];
      scene?.traverse((o) => {
        const m = o as import("three").Mesh;
        if (!m.isMesh || !m.geometry) return;
        // Con `all`, solo lo que se dibuja de verdad (visible en toda la cadena y material visible).
        if (all) {
          let p: import("three").Object3D | null = m;
          while (p) {
            if (!p.visible) return;
            p = p.parent;
          }
          if (!Array.isArray(m.material) && !m.material.visible) return;
          if (camera && !m.layers.test(camera.camera.layers)) return;
        }
        const g = m.geometry;
        const tris = (g.index ? g.index.count : g.getAttribute("position").count) / 3;
        const inst = (m as unknown as import("three").InstancedMesh).isInstancedMesh ? (m as unknown as import("three").InstancedMesh).count : 1;
        const mat = Array.isArray(m.material) ? m.material.map((x) => x.name || x.uuid.slice(0, 6)).join("+") : m.material.name || m.material.uuid.slice(0, 6);
      out.push({ name: m.name || m.parent?.name || "(sin nombre)", triangles: tris * inst, instances: inst, ...(all ? { own: m.name, parent: m.parent?.name ?? "", material: mat } : {}) });
      });
      out.sort((a, b) => b.triangles - a.triangles);
      return all ? out : out.slice(0, 15);
    },
    hide(prefixes) {
      // Retirar piezas de la carcasa deja el interior a la vista: se activa su dibujo.
      useStudio.getState().setInterior(true);
      let n = 0;
      scene?.traverse((o) => {
        if (o.name && prefixes.some((p) => o.name === p || o.name.startsWith(p + "."))) {
          o.visible = false;
          n++;
        }
      });
      invalidate?.();
      return n;
    },
    show() {
      const gated = ["laptop.interior", "display.interior", "input.keyboard.mechanism"];
      const interior = useStudio.getState().interior;
      scene?.traverse((o) => {
        if (o.name) o.visible = gated.includes(o.name) ? interior : true;
      });
      invalidate?.();
    },
    introStage(n) {
      introStage(n);
    },
    state() {
      const s = useExplore.getState();
      const l = useLocale.getState();
      const c = useLearn.getState().challenge;
      const f = s.filter;
      return {
        selected: s.selected, hovered: s.hovered, isolated: s.isolated, mode: s.mode, explode: s.explode, drawn: explodeRuntime.t, step: s.step, stepDrawn: stepRuntime.s, workshop: s.workshop, flows: s.flows, keyStage: s.keyStage,
        locale: l.locale, level: l.level,
        filter: [f.systems.join("+"), f.difficulty ?? "", f.upgradeable ? "ampliable" : ""].filter(Boolean).join("|"),
        challenge: c ? (c.kind === "find" ? `find:${c.result}` : `order:${c.checked ? "checked" : "open"}`) : null,
        intro: useBoot.getState().phase,
        quality: useQuality.getState().level,
        lid: useStudio.getState().lidAngle,
      };
    },
    census() {
      const out: Record<string, number> = {};
      scene?.traverseVisible((o) => {
        const m = o as import("three").Mesh;
        if (!m.isMesh) return;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const x of mats) {
          if (!x.visible) continue;
          const k = `${x.type}${x.transparent ? "/t" : ""}${x.side === 2 ? "/2s" : ""}${m.castShadow ? "/cs" : ""}`;
          out[k] = (out[k] ?? 0) + 1;
        }
      });
      return out;
    },
    setLocale(l) {
      useLocale.getState().setLocale(l);
      return loadContent(l);
    },
    setLevel(l) {
      useLocale.getState().setLevel(l);
    },
    setFilter(f) {
      useExplore.getState().setFilter(f as Partial<import("../store/explore").PartFilter>);
      invalidate?.();
    },
    challenge(kind, n = 0) {
      const L = useLearn.getState();
      if (kind === null) return L.close();
      useExplore.getState().select(null);
      if (kind === "find") L.startFind(n);
      else {
        useLearn.setState({ round: n - 1 });
        useLearn.getState().startOrder();
      }
    },
    stats() {
      const i = renderer?.info;
      return {
        calls: i?.render.calls ?? 0,
        triangles: i?.render.triangles ?? 0,
        geometries: i?.memory.geometries ?? 0,
        textures: i?.memory.textures ?? 0,
        programs: i?.programs?.length ?? 0,
      };
    },
  };
  (window as unknown as { __lab: Lab }).__lab = lab;
}

export function markLabReady() {
  const w = window as unknown as { __lab?: Lab };
  if (w.__lab) w.__lab.ready = true;
}
