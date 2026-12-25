import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import type CameraControlsImpl from "camera-controls";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Box3, Sphere, Vector3, type Group, type Material, type Mesh, type Object3D } from "three";
import { chainOf, PART_BY_ID } from "../devices/laptop/catalog";
import { DURATIONS, LID_CLOSE_IN_STEP, MOTIONS, SCREEN_OFF_IN_STEP, START_CAMERA, STEPS } from "../devices/laptop/disassembly";
import { LAYERS, LID_CLOSE } from "../devices/laptop/explode";
import { applyLid, Laptop, lidState } from "../devices/laptop/Laptop";
import { occludedInWorkshop } from "../devices/laptop/occlusion";
import { ScrewTray } from "../devices/laptop/parts/WorkshopProps";
import { FLOWS, KEYSTROKE } from "../devices/laptop/flows";
import { Flows, type FlowLayer } from "../engine/Flows";
import { SECTION, SYSTEMS, XRAY_HIDDEN, XRAY_SHELL } from "../devices/laptop/views";
import { Constellation } from "../engine/Constellation";
import { MicroDetail } from "../engine/MicroDetail";
import { StaticMerge } from "../engine/StaticMerge";
import { ScreenCull } from "../engine/ScreenCull";
import { useBoot } from "../app/intro";
import { coarsePointer } from "../store/quality";
import gsap from "gsap";
import { playCue } from "../engine/sound";
import { windowProgress } from "../engine/explode";
import { PoseSystem } from "../engine/PoseSystem";
import { explodeRuntime, followControl } from "../engine/runtime";
import { applyLooks, ghostMaterial, HIDDEN, ON_TOP_ORDER, onTopMaterial, originalMaterial, sectionLook, setGhost, type GhostOptions } from "../engine/looks";
import { sectionPlane, SectionHandle } from "../engine/Section";
import { MM } from "../engine/units";
import { filterActive, useExplore } from "../store/explore";
import { useLearn } from "../store/learn";
import { useStudio } from "../store/studio";
import { Annotations } from "./Annotations";
import { applyPose, MAX_DISTANCE } from "./pose";
import { labProbe } from "./lab";
import { boxOf, deepestPartOf, filterMeshes, isDrawn, meshesOf, nextInChain, objectsOf } from "./parts";

const DEG = Math.PI / 180;

const LOOK = {
  clara: {
    frost: { fill: "#E7E8E8", edge: "#FFFFFF", fillAlpha: 0.1, edgeAlpha: 0.34 },
    xray: { fill: "#B7BABC", edge: "#2C2E31", fillAlpha: 0.06, edgeAlpha: 0.7, power: 2.2 },
    points: "#2C2E31",
  },
  profunda: {
    frost: { fill: "#3D4043", edge: "#B7BABC", fillAlpha: 0.1, edgeAlpha: 0.3 },
    xray: { fill: "#565A5E", edge: "#E7E8E8", fillAlpha: 0.05, edgeAlpha: 0.6, power: 2.2 },
    points: "#B7BABC",
  },
} satisfies Record<string, { frost: GhostOptions; xray: GhostOptions; points: string }>;

const FLOW_CAMERA = { azimuth: -18, polar: 34, distance: 10.5, target: [0, 0.4, -0.2] as [number, number, number] };
const FLOW_FRAMES = { base: "laptop.interior", tapa: "display.interior" } as const;
const FLOW_INK = { clara: { strong: "#1E2023" }, profunda: { strong: "#F1F2F2" } };

function underAny(o: Object3D, names: Set<string>) {
  for (let a: Object3D | null = o; a; a = a.parent) if (a.name && names.has(a.name)) return true;
  return false;
}

let pointerDown: { x: number; y: number } | null = null;
function wasDrag(e: { clientX: number; clientY: number }) {
  const d = pointerDown;
  return d ? Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5 : false;
}

/** Clic en el fondo (sin pieza debajo): deselecciona. Lo llama el lienzo con onPointerMissed. */
export function backgroundClick(e: MouseEvent) {
  if (e.type !== "click" || wasDrag(e)) return;
  const s = useExplore.getState();
  if (s.selected) s.select(null);
}

/** `?optim=0` desactiva la fusión estática y el recorte por tamaño (para comparar llamadas y descartar efectos). */
const noOptim = typeof location !== "undefined" && new URLSearchParams(location.search).get("optim") === "0";

/** Móvil: ≤120 llamadas por fotograma (brief §12). */
const MOBILE_CALL_BUDGET = 120;
/**
 * Llamadas del posprocesado en el peor caso (oclusión ambiental 8, SMAA 3, efectos y contorno del
 * taller): medidas como total del fotograma menos mallas y sombras en la matriz de capturas.
 */
const POST_PASS_CALLS = 26;
const hiddenNow = (m: Mesh, camera: import("three").Camera) => useExplore.getState().workshop && occludedInWorkshop(m, camera);
/** Nunca se retira la pieza elegida ni lo que el taller enseña en el paso. */
const keepDrawn = (m: Mesh) => {
  if (m.userData.onTop) return true;
  const s = useExplore.getState();
  if (!s.workshop || s.focus.length === 0) return false;
  for (let a: Object3D | null = m; a; a = a.parent) if (a.name && s.focus.includes(a.name)) return true;
  return false;
};
const carriersOf = () => explodeRuntime.carriers;
const partIdentity = (m: Mesh) => deepestPartOf(m)?.id ?? "";

/** Piezas que proyectan sombra en móvil (la carcasa y la tapa envuelven todo lo demás). */
const SHADOW_SHELL = ["chassis.bottomcover", "chassis.topcase", "display.cover"];

/**
 * Distancia a la que la caja cabe en pantalla vista con ese azimut y polar (radianes): cada esquina,
 * proyectada sobre los ejes de la cámara, debe quedar dentro de los semiángulos dados (sus tangentes).
 */
function boxFit(b: Box3, c: Vector3, az: number, polar: number, tanH: number, tanV: number) {
  const back = new Vector3(Math.sin(polar) * Math.sin(az), Math.cos(polar), Math.sin(polar) * Math.cos(az));
  const right = new Vector3(0, 1, 0).cross(back).normalize();
  const up = back.clone().cross(right);
  const p = new Vector3();
  let need = 0;
  for (let i = 0; i < 8; i++) {
    p.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).sub(c);
    // Una esquina más cerca de la cámara (dot > 0) necesita alejarla esa profundidad de más.
    need = Math.max(need, Math.max(Math.abs(p.dot(right)) / tanH, Math.abs(p.dot(up)) / tanV) + p.dot(back));
  }
  return need;
}

type Follow = { kind: "part" | "overview" | "section"; azimuth: number; polar: number; settled: number; tight: number };

/**
 * Exploración: une los datos del portátil con el motor (despiece, apariencias, constelación, corte),
 * la selección por puntero y los vuelos de cámara.
 */
export function Explorer() {
  const root = useRef<Group>(null);
  const lid = useRef<Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  const controls = useThree((s) => s.controls) as unknown as CameraControlsImpl | null;
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  const explode = useExplore((s) => s.explode);
  const instant = useExplore((s) => s.explodeInstant);
  const exploded = useExplore((s) => s.exploded);
  const mode = useExplore((s) => s.mode);
  const sound = useStudio((s) => s.sound);
  const selected = useExplore((s) => s.selected);
  const isolated = useExplore((s) => s.isolated);
  const cut = useExplore((s) => s.cut);
  const workshop = useExplore((s) => s.workshop);
  const step = useExplore((s) => s.step);
  const stepInstant = useExplore((s) => s.stepInstant);
  const flows = useExplore((s) => s.flows);
  const keyStage = useExplore((s) => s.keyStage);
  const filter = useExplore((s) => s.filter);
  const filtered = filterActive(filter) && !workshop && keyStage === null && flows.length === 0;
  const ambient = useStudio((s) => s.ambient);
  const reduced = useStudio((s) => s.reducedMotion);
  const setInterior = useStudio((s) => s.setInterior);
  const [covered, setCovered] = useState(false);

  const selectedPart = selected ? PART_BY_ID.get(selected) : undefined;
  const partView = useExplore((s) => s.partView);

  // El interior se dibuja solo cuando algo lo deja a la vista.
  // En el taller, desde que se levanta la tapa inferior (paso 4); al deshacerlo, hasta que termina de bajar.
  const moving = useExplore((s) => s.moving);
  const workshopOpen = workshop && (step > 3 || (moving && step >= 3));
  const needInterior = exploded || workshopOpen || mode !== "solido" || Boolean(selectedPart?.interior) || filtered;
  useEffect(() => setInterior(needInterior), [needInterior, setInterior]);
  // Móvil (brief §12: ≤120 llamadas, ≤350k triángulos): solo la carcasa proyecta sombra. La sombra
  // del interior cae dentro de la suya, y cada pieza que proyecta es una llamada más en el mapa.
  useEffect(() => {
    if (!coarsePointer || !root.current) return;
    root.current.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh || !m.castShadow) return;
      let shell = false;
      for (let a: Object3D | null = m; a && !shell; a = a.parent) shell = SHADOW_SHELL.some((p) => a!.name.startsWith(p));
      if (!shell) m.castShadow = false;
    });
    invalidate();
  }, [needInterior, invalidate]);

  // Seleccionar una pieza interior con el equipo montado lo abre para poder verla.
  useEffect(() => {
    const s = useExplore.getState();
    if (selectedPart?.interior && s.mode === "solido" && s.explode < 0.5) s.setExplode(1, reduced);
  }, [selectedPart, reduced]);

  // Articulaciones del equipo: la tapa se cierra con el despiece o en el paso 1 del taller, y la
  // pantalla se apaga al principio de ese paso.
  const screen = useRef<{ mat: { emissiveIntensity: number } | null; base: number }>({ mat: null, base: 1 });
  const onFrame = useCallback((t: number, s: number) => {
    const stepClose = windowProgress(s, LID_CLOSE_IN_STEP[0], LID_CLOSE_IN_STEP[1]);
    applyLid(lid.current, Math.max(windowProgress(t, LID_CLOSE[0], LID_CLOSE[1]), stepClose));
    const sc = screen.current;
    if (!sc.mat) {
      const glass = lid.current?.getObjectByName("display.glass") as Mesh | undefined;
      const m = glass ? (originalMaterial(glass) as unknown as { emissiveIntensity?: number }) : null;
      if (m && typeof m.emissiveIntensity === "number") {
        sc.mat = m as { emissiveIntensity: number };
        sc.base = m.emissiveIntensity;
      }
    }
    if (sc.mat) sc.mat.emissiveIntensity = sc.base * (1 - windowProgress(s, SCREEN_OFF_IN_STEP[0], SCREEN_OFF_IN_STEP[1]));
  }, []);
  const onState = useCallback((s: { exploded: boolean; moving: boolean }) => {
    useExplore.setState({ exploded: s.exploded, moving: s.moving });
  }, []);

  // ——— Apariencias por modo y selección ———
  const mats = useMemo(() => ({ frost: ghostMaterial(LOOK.clara.frost), xray: ghostMaterial(LOOK.clara.xray) }), []);
  useEffect(() => {
    setGhost(mats.frost, LOOK[ambient].frost);
    setGhost(mats.xray, LOOK[ambient].xray);
    invalidate();
  }, [ambient, mats, invalidate]);
  useEffect(() => () => {
    mats.frost.dispose();
    mats.xray.dispose();
  }, [mats]);

  const shell = useMemo(() => new Set(XRAY_SHELL), []);
  const veil = useMemo(() => new Set(XRAY_HIDDEN), []);
  useEffect(() => {
    const r = root.current;
    if (!r) return;
    const sel = selected ? new Set<Mesh>(meshesOf(r, selected)) : null;
    // Filtro: quedan nítidas las piezas que lo cumplen; el resto, en rayos X.
    const hit = filtered && !sel ? filterMeshes(r, filter) : null;
    applyLooks(r, (mesh, original) => {
      const look = lookFor(mesh, original);
      // La pieza elegida, con su material propio, se dibuja tras las cáscaras para que no la velen.
      const front = sel !== null && look === null && sel.has(mesh);
      // Solo se toca el orden de las mallas que lo recibieron aquí (otras tienen el suyo).
      if (front) {
        mesh.renderOrder = ON_TOP_ORDER;
        mesh.userData.onTop = true;
      } else if (mesh.userData.onTop) {
        mesh.renderOrder = 0;
        delete mesh.userData.onTop;
      }
      return front ? onTopMaterial(original) : look;
    });
    function lookFor(mesh: Mesh, original: Material | Material[]) {
      if (covered) return HIDDEN;
      if (hit) {
        if (mode === "rayosx" && underAny(mesh, veil)) return HIDDEN;
        return hit.has(mesh) ? (mode === "corte" ? sectionLook(original, [sectionPlane]) : null) : mats.xray;
      }
      const mine = !sel || sel.has(mesh);
      if (!mine && isolated) return HIDDEN;
      if (mode === "rayosx" && underAny(mesh, veil)) return HIDDEN;
      if (!mine) return mode === "rayosx" && underAny(mesh, shell) ? mats.xray : mats.frost;
      if (mode === "rayosx" && !sel && underAny(mesh, shell)) return mats.xray;
      if (mode === "corte") return sectionLook(original, [sectionPlane]);
      return null;
    }
    invalidate();
  }, [mode, selected, isolated, covered, mats, shell, veil, invalidate, needInterior, filtered, filter]);

  // ——— Selección con el puntero ———
  const lastClick = useRef<{ prev: string | null; time: number }>({ prev: null, time: 0 });
  const gl = useThree((s) => s.gl);
  // Laboratorio: punto de pantalla de una pieza (las pruebas pulsan ahí, sea cual sea el encuadre).
  useEffect(() => {
    labProbe.screenOf = (id) => {
      const r = root.current;
      if (!r) return null;
      const b = boxOf(objectsOf(r, id), new Box3());
      if (b.isEmpty()) return null;
      const c = b.getCenter(new Vector3()).project(camera);
      const rect = gl.domElement.getBoundingClientRect();
      return { x: rect.left + ((c.x + 1) / 2) * rect.width, y: rect.top + ((1 - c.y) / 2) * rect.height };
    };
    return () => void (labProbe.screenOf = undefined);
  }, [camera, gl]);

  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => (pointerDown = { x: e.clientX, y: e.clientY });
    el.addEventListener("pointerdown", down);
    return () => el.removeEventListener("pointerdown", down);
  }, [gl]);

  /** Primera pieza a la vista bajo el puntero (las ocultas por aislamiento no cuentan). */
  const pick = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    const covering = useExplore.getState().mode === "constelacion";
    for (const hit of e.intersections) {
      const o = hit.object;
      if (o.name.startsWith("engine.")) continue;
      // En rayos X la cáscara translúcida no tapa: se elige lo que hay dentro.
      if ((o as Mesh).material === mats.xray) continue;
      if (!isDrawn(o) && !(covering && (o as Mesh).material === HIDDEN && !useExplore.getState().isolated)) continue;
      const part = deepestPartOf(o);
      if (part) return part;
    }
    return null;
  };

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    // En el taller las piezas no se eligen: la tarjeta guía el recorrido.
    if (useExplore.getState().workshop || useExplore.getState().keyStage !== null) return;
    const part = pick(e);
    const s = useExplore.getState();
    const id = part ? nextInChain(part, s.selected) : null;
    if (id !== s.hovered) s.hover(id);
    gl.domElement.style.cursor = id ? "pointer" : "";
  };
  const onOut = () => {
    if (useExplore.getState().hovered) useExplore.getState().hover(null);
    gl.domElement.style.cursor = "";
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (wasDrag(e.nativeEvent) || useExplore.getState().workshop || useExplore.getState().keyStage !== null) return;
    const part = pick(e);
    if (!part) return;
    const s = useExplore.getState();
    lastClick.current = { prev: s.selected, time: performance.now() };
    s.select(nextInChain(part, s.selected));
  };
  const onDouble = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (wasDrag(e.nativeEvent) || useExplore.getState().workshop) return;
    const s = useExplore.getState();
    // El doble clic ya ha bajado un nivel con su segundo clic: se aísla la pieza del primero.
    const recent = performance.now() - lastClick.current.time < 500;
    const id = recent && lastClick.current.prev && s.selected !== lastClick.current.prev && chainOf(s.selected ?? "").some((p) => p.id === lastClick.current.prev) ? lastClick.current.prev : s.selected;
    if (!id) return;
    s.select(id);
    s.setIsolated(true);
  };
  // ——— Vuelos de cámara ———
  const follow = useRef<Follow | null>(null);
  const startFollow = useCallback(
    (kind: Follow["kind"], angles?: { azimuth: number; polar: number }, tight = 1) => {
      const c = controls;
      if (!c) return;
      follow.current = {
        kind,
        azimuth: angles?.azimuth ?? c.azimuthAngle / DEG,
        polar: angles?.polar ?? c.polarAngle / DEG,
        settled: 0,
        tight,
      };
      invalidate();
    },
    [controls, invalidate],
  );
  useEffect(() => {
    followControl.cancel = () => (follow.current = null);
    const c = controls;
    if (!c) return;
    const stop = () => (follow.current = null);
    c.addEventListener("controlstart", stop);
    return () => c.removeEventListener("controlstart", stop);
  }, [controls]);

  const firstSelect = useRef(true);
  useEffect(() => {
    if (firstSelect.current) {
      firstSelect.current = false;
      return;
    }
    const view = selectedPart?.views?.find((v) => v.id === partView);
    if (selectedPart) startFollow("part", (view ?? selectedPart).camera, isolated ? 0.85 : 1);
    else startFollow("overview");
  }, [selectedPart, partView, isolated, startFollow]);
  // Al abrir o cerrar un reto aparece o se va su panel: se reencuadra el equipo en el hueco libre.
  const challengeOn = useLearn((s) => s.challenge !== null);
  const firstChallenge = useRef(true);
  useEffect(() => {
    if (firstChallenge.current) {
      firstChallenge.current = false;
      return;
    }
    if (!useExplore.getState().selected) startFollow("overview");
  }, [challengeOn, startFollow]);
  // Tapa cerrada o abierta: el volumen cambia mucho (de 15 a 230 mm de alto) y se reencuadra.
  // No durante la entrada, que tiene su propio plano fijo.
  const lidAngle = useStudio((s) => s.lidAngle);
  const firstLid = useRef(true);
  useEffect(() => {
    if (firstLid.current) {
      firstLid.current = false;
      return;
    }
    const s = useExplore.getState();
    if (useBoot.getState().phase !== "done" || s.selected || s.workshop) return;
    startFollow("overview");
  }, [lidAngle, startFollow]);
  const firstExplode = useRef(true);
  useEffect(() => {
    if (firstExplode.current) {
      firstExplode.current = false;
      return;
    }
    const s = useExplore.getState();
    const part = s.selected ? PART_BY_ID.get(s.selected) : undefined;
    if (part) startFollow("part", part.camera);
    else startFollow("overview");
  }, [explode, startFollow]);
  // Taller: cada paso tiene su vista. Al deshacer un paso se mira el paso que se deshace.
  const prevStep = useRef(step);
  useEffect(() => {
    const from = prevStep.current;
    prevStep.current = step;
    const c = controls;
    if (!c || !workshop) return;
    follow.current = null;
    const n = step > from ? Math.ceil(step) : Math.floor(step) + (from > step ? 1 : 0);
    const active = n >= 1 && n <= STEPS.length ? STEPS[n - 1]! : null;
    useExplore.getState().setFocus(active?.highlight ?? []);
    const base = active?.camera ?? START_CAMERA;
    // Pantallas estrechas o verticales: más distancia para que quepa a lo ancho.
    const aspect = size.width / Math.max(1, size.height);
    const pose = { ...base, distance: base.distance * Math.max(1, 1.5 / aspect) };
    applyPose(c, pose, !reduced && !stepInstant);
    const fov = ("fov" in camera ? (camera as { fov: number }).fov : 24) * DEG;
    const upp = (2 * pose.distance * Math.tan(fov / 2)) / Math.max(1, size.height);
    const wide = size.width >= 900;
    void c.setFocalOffset(wide ? 210 * upp : 0, wide ? 0 : 0.22 * size.height * upp, 0, !reduced && !stepInstant);
    invalidate();
  }, [step, workshop, controls, reduced, stepInstant, camera, size, invalidate]);

  // Flujos: vista desde arriba con el equipo montado; la tecla narrada tiene una vista por etapa.
  const flowsOn = flows.length > 0;
  useEffect(() => {
    const c = controls;
    if (!c || (!flowsOn && keyStage === null)) return;
    follow.current = null;
    const pose = keyStage !== null ? KEYSTROKE.stages[keyStage]!.camera : FLOW_CAMERA;
    const aspect = size.width / Math.max(1, size.height);
    applyPose(c, { ...pose, distance: pose.distance * Math.max(1, 1.5 / aspect) }, !reduced);
    const fov = ("fov" in camera ? (camera as { fov: number }).fov : 24) * DEG;
    const upp = (2 * pose.distance * Math.tan(fov / 2)) / Math.max(1, size.height);
    const side = keyStage !== null && size.width >= 900;
    void c.setFocalOffset(side ? 210 * upp : 0, keyStage !== null && size.width < 900 ? 0.22 * size.height * upp : 0, 0, !reduced);
    invalidate();
    // Solo al encender o cambiar de etapa; quitar un flujo no mueve la cámara.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flowsOn, keyStage, controls]);

  const flowLayers = useMemo<FlowLayer[]>(() => {
    const ink = FLOW_INK[ambient];
    const out: FlowLayer[] = FLOWS.filter((f) => flows.includes(f.id as never)).map((f) => ({
      key: f.id,
      color: f.tone === "ember" ? "#D9825B" : ink.strong,
      speed: f.speed,
      spacing: f.spacing,
      size: f.size,
      paths: f.paths,
    }));
    if (keyStage !== null)
      KEYSTROKE.stages.slice(0, keyStage + 1).forEach((st, i) =>
        out.push({ key: `tecla.${i}`, color: i === keyStage ? "#D9825B" : ink.strong, speed: KEYSTROKE.speed, spacing: KEYSTROKE.spacing, size: KEYSTROKE.size, paths: st.paths, intensity: i === keyStage ? 1 : 0.4 }),
      );
    return out;
  }, [flows, keyStage, ambient]);

  const prevMode = useRef(mode);
  useEffect(() => {
    if (prevMode.current === mode) return;
    prevMode.current = mode;
    if (mode === "corte" && !useExplore.getState().selected) startFollow("section", { azimuth: 82, polar: 76 });
  }, [mode, startFollow]);

  // El panel lateral ocupa la derecha y la columna de sistemas la izquierda: el sujeto se centra en
  // el hueco entre ambos. En pantallas estrechas el panel es una hoja inferior: el sujeto se
  // encuadra en la mitad alta.
  const challenge = useLearn((s) => s.challenge !== null);
  const docked = Boolean(selected) || challenge;
  const panelOpen = docked && size.width >= 900;
  const sheetOpen = docked && size.width < 900;
  const railOn = size.width >= 900 && !workshop && keyStage === null && !(docked && size.width < 1280);
  // Panel (400 px + margen) y, a su izquierda, la regla de estratos (84 px): la pieza no debe caer debajo.
  // En móvil la regla (84 px) queda abajo a la derecha, sobre la escena, salvo con hoja o taller.
  const mobileRuler = size.width < 900 && !docked && !workshop && keyStage === null;
  const insetRight = panelOpen ? 540 : mobileRuler ? 96 : 0;
  const insetLeft = railOn ? 220 : 0;
  const box = useMemo(() => new Box3(), []);
  const sphere = useMemo(() => new Sphere(), []);
  const center = useMemo(() => new Vector3(), []);
  useFrame(() => {
    const f = follow.current;
    const c = controls;
    const r = root.current;
    if (!f || !c || !r) return;
    const s = useExplore.getState();
    const objects = f.kind === "part" && s.selected ? objectsOf(r, s.selected, s.partView) : [r];
    if (f.kind === "section" && s.selected) follow.current = { ...f, kind: "part" };
    boxOf(objects, box);
    if (box.isEmpty()) return;
    box.getBoundingSphere(sphere);
    box.getCenter(center);
    if (f.kind === "section") {
      // De frente a la cara cortada: con el equipo montado basta la base, que es lo que se lee.
      const st = useExplore.getState();
      center.x = SECTION.x[0] * MM + (SECTION.x[1] - SECTION.x[0]) * MM * st.cut;
      if (!st.exploded) {
        center.y = box.min.y + 0.12;
        sphere.radius = 1.15;
      }
    }
    const fov = ("fov" in camera ? (camera as { fov: number }).fov : 24) * DEG;
    const aspect = size.width / Math.max(1, size.height);
    const usable = Math.max(0.4, (size.width - insetRight - insetLeft) / size.width);
    const hHalf = Math.atan(Math.tan(fov / 2) * aspect * usable);
    const radius = Math.max(sphere.radius, 0.12);
    const vHalf = Math.atan(Math.tan(fov / 2) * (sheetOpen ? 0.5 : 1));
    let fit = (radius / Math.sin(Math.min(vHalf, hHalf))) * (f.kind === "part" ? (aspect < 0.8 ? 1.45 : 1.25) : aspect < 0.8 ? 1.16 : 1.06);
    // Equipo cerrado y montado: la esfera sobra mucho con un objeto tan plano (quedaba diminuto).
    // Se ajusta a las esquinas de la caja vistas desde este ángulo, dejando libres cabecera y barra.
    // Los demás planos generales siguen con la esfera, que coincide con la vista de inicio.
    if (f.kind === "overview" && lidState.open < 10 * DEG && explodeRuntime.target === 0) {
      const vFree = Math.atan(Math.tan(fov / 2) * Math.max(0.5, (size.height - 190) / size.height));
      fit = Math.min(fit, boxFit(box, center, f.azimuth * DEG, f.polar * DEG, Math.tan(hHalf), Math.tan(vFree)) * 1.08);
    }
    const distance = Math.min(MAX_DISTANCE, fit * f.tight);
    c.minDistance = Math.min(2.2, distance * 0.6);
    applyPose(c, { azimuth: f.azimuth, polar: f.polar, distance, target: [center.x, center.y, center.z] }, !reduced);
    const upp = (2 * distance * Math.tan(fov / 2)) / Math.max(1, size.height);
    void c.setFocalOffset(((insetRight - insetLeft) / 2) * upp, sheetOpen ? 0.25 * size.height * upp : 0, 0, !reduced);
    // Asentado cuando el despiece y la tapa han terminado (la caja cambia mientras giran).
    if (explodeRuntime.t === explodeRuntime.target && !gsap.isTweening(lidState)) f.settled++;
    if (f.settled > 3) follow.current = null;
    invalidate();
  });

  // ——— Corte ———
  const range: [number, number] = [SECTION.x[0] * MM, SECTION.x[1] * MM];
  const cutX = range[0] + (range[1] - range[0]) * cut;
  const [extent, setExtent] = useState<[number, number, number, number]>([0, 1, -1.2, 1.2]);
  // El marco del plano se mide con el despiece quieto (una vez por reposo, no en cada fotograma).
  const measuredAt = useRef<number | null>(null);
  useEffect(() => {
    if (mode !== "corte") measuredAt.current = null;
  }, [mode]);
  const extentBox = useMemo(() => new Box3(), []);
  useFrame(() => {
    const r = root.current;
    const rt = explodeRuntime;
    if (mode !== "corte" || !r || rt.t !== rt.target || measuredAt.current === rt.t) return;
    measuredAt.current = rt.t;
    boxOf([r], extentBox);
    const pad = 0.08;
    setExtent([extentBox.min.y - pad, extentBox.max.y + pad, extentBox.min.z - pad, extentBox.max.z + pad]);
  });

  const systemOf = useCallback((o: Object3D) => {
    const p = deepestPartOf(o);
    return p ? SYSTEMS.indexOf(p.system) : -1;
  }, []);
  const carriers = useCallback(() => explodeRuntime.carriers, []);

  return (
    <>
      <group
        ref={root}
        name="explore.root"
        onPointerMove={onMove}
        onPointerOut={onOut}
        onClick={onClick}
        onDoubleClick={onDouble}
      >
        <Laptop lid={lid} />
      </group>
      <ScrewTray active={workshop} />
      <PoseSystem
        layers={LAYERS}
        motions={MOTIONS}
        durations={DURATIONS}
        root={root}
        unit={MM}
        explodeTarget={explode}
        stepTarget={workshop ? step : 0}
        instant={instant || reduced}
        stepInstant={stepInstant || reduced}
        onFrame={onFrame}
        onState={onState}
        onCue={sound ? playCue : undefined}
      />
      <Constellation
        root={root}
        active={mode === "constelacion"}
        total={size.width < 700 ? 32000 : 60000}
        carriers={carriers}
        systemOf={systemOf}
        system={selectedPart ? SYSTEMS.indexOf(selectedPart.system) : -1}
        color={LOOK[ambient].points}
        hot="#D9825B"
        additive={ambient === "profunda"}
        reduced={reduced}
        onCover={setCovered}
      />
      <MicroDetail root={root} unit={MM} version={needInterior} />
      <StaticMerge root={root} carriers={carriersOf} identity={partIdentity} version={`${needInterior}-${workshopOpen}`} enabled={!noOptim} />
      <ScreenCull root={root} enabled={!noOptim} budget={coarsePointer ? MOBILE_CALL_BUDGET : Infinity} passes={POST_PASS_CALLS} capPx={56} keep={keepDrawn} hidden={hiddenNow} />
      <SectionHandle
        active={mode === "corte"}
        x={cutX}
        range={range}
        extent={extent}
        color={ambient === "clara" ? "#3D4043" : "#D3D5D6"}
        onDrag={(x) => useExplore.getState().setCut((x - range[0]) / (range[1] - range[0]))}
        onDragState={(d) => {
          if (controls) controls.enabled = !d;
        }}
      />
      {flowLayers.length ? <Flows root={root} layers={flowLayers} frames={FLOW_FRAMES} reduced={reduced} /> : null}
      <Annotations root={root} />
    </>
  );
}

