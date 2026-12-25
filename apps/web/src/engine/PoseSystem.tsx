import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { InstancedMesh, Matrix4, type Object3D } from "three";
import { dampToward, layerOffset, liftAt, type ExplodeLayer } from "./explode";
import { advanceStep, composite, isParked, motionsByTarget, ROOT, type Motion } from "./motion";
import { explodeRuntime, stepRuntime } from "./runtime";

/**
 * Sistema único de posición. Cada pieza = posición de montaje × (desplazamiento de su capa de
 * despiece en t) × (movimientos del taller en s). Todo en mm del sistema del equipo; se convierte al
 * espacio local de cada padre, así que vale dentro de grupos escalados, de la tapa girada o de piezas
 * reflejadas. Nada de esto pasa por React: se escribe en los objetos en cada fotograma.
 */
type Member = {
  object: Object3D;
  layer: ExplodeLayer | null;
  motions: Motion[] | undefined;
  base: Matrix4;
  ancestor: Member | null;
  depth: number;
  parks: boolean;
  /** Transformación de este fotograma (mm, sistema del equipo). */
  A: Matrix4;
  identity: boolean;
};
type InstanceTarget = { mesh: InstancedMesh; index: number; base: Matrix4; motions: Motion[]; owner: Member | null };

type Props = {
  layers: ExplodeLayer[];
  motions: Motion[];
  durations: number[];
  root: React.RefObject<Object3D | null>;
  /** Unidades de escena por mm. */
  unit: number;
  explodeTarget: number;
  stepTarget: number;
  /** Saltos inmediatos (laboratorio, movimiento reducido), por separado para cada valor. */
  instant: boolean;
  stepInstant: boolean;
  /** Cada fotograma, antes de colocar las piezas (articulaciones del dispositivo: tapa, pantalla). */
  onFrame?: (t: number, s: number) => void;
  /** Solo al cambiar: despiezado o no, en movimiento o quieto. */
  onState?: (s: { exploded: boolean; moving: boolean }) => void;
  /** El taller ha cruzado el final de un movimiento con `cue`, en cualquier sentido. */
  onCue?: (cue: string) => void;
};

const m1 = new Matrix4();
const m2 = new Matrix4();
const dev = new Matrix4();
const devInv = new Matrix4();
const scaleU = new Matrix4();
const scaleInv = new Matrix4();


export function PoseSystem({ layers, motions, durations, root, unit, explodeTarget, stepTarget, instant, stepInstant, onFrame, onState, onCue }: Props) {
  // Puntos del taller (s) en los que suena algo: el final de cada movimiento con `cue`.
  const cues = useMemo(() => motions.filter((m) => m.cue).map((m) => ({ at: m.step - 1 + (m.at?.[1] ?? 1), cue: m.cue! })), [motions]);
  const invalidate = useThree((s) => s.invalidate);
  const members = useRef<Member[]>([]);
  const instances = useRef<InstanceTarget[]>([]);
  const rootMotions = useRef<Motion[] | undefined>(undefined);
  const rootBase = useRef(new Matrix4());
  const last = useRef({ exploded: false, moving: false });

  useEffect(() => {
    const r = root.current;
    if (!r) return;
    const byName = new Map<string, ExplodeLayer>();
    for (const l of layers) for (const n of l.members) byName.set(n, l);
    const byTarget = motionsByTarget(motions);
    rootMotions.current = byTarget.get(ROOT);
    const found = new Map<Object3D, Member>();
    const depthOf = (o: Object3D) => {
      let d = 0;
      for (let a = o.parent; a && a !== r; a = a.parent) d++;
      return d;
    };
    r.traverse((o) => {
      if (!o.name || o === r) return;
      const layer = byName.get(o.name) ?? null;
      const list = byTarget.get(o.name);
      if (!layer && !list) return;
      o.updateMatrix();
      found.set(o, {
        object: o, layer, motions: list, base: o.matrix.clone(), ancestor: null, depth: depthOf(o),
        parks: Boolean(list?.some((m) => m.park)), A: new Matrix4(), identity: true,
      });
    });
    const nearest = (o: Object3D): Member | null => {
      for (let a = o.parent; a && a !== r; a = a.parent) {
        const m = found.get(a);
        if (m) return m;
      }
      return null;
    };
    for (const m of found.values()) m.ancestor = nearest(m.object);
    members.current = [...found.values()].sort((a, b) => a.depth - b.depth);

    const inst: InstanceTarget[] = [];
    for (const [target, list] of byTarget) {
      const hash = target.indexOf("#");
      if (hash < 0) continue;
      const mesh = r.getObjectByName(target.slice(0, hash)) as InstancedMesh | undefined;
      if (!mesh?.isInstancedMesh) continue;
      const index = Number(target.slice(hash + 1));
      const base = new Matrix4();
      mesh.getMatrixAt(index, base);
      mesh.frustumCulled = false;
      inst.push({ mesh, index, base, motions: list, owner: found.get(mesh) ?? nearest(mesh) });
    }
    instances.current = inst;
    explodeRuntime.carriers = new Set(found.keys());
    explodeRuntime.carriers.add(r);
    r.updateMatrix();
    rootBase.current.copy(r.matrix);
    const restore = rootBase.current.clone();
    return () => {
      for (const m of found.values()) {
        m.base.decompose(m.object.position, m.object.quaternion, m.object.scale);
        m.object.visible = true;
      }
      for (const i of inst) {
        i.mesh.setMatrixAt(i.index, i.base);
        i.mesh.instanceMatrix.needsUpdate = true;
      }
      restore.decompose(r.position, r.quaternion, r.scale);
    };
  }, [layers, motions, root]);

  useEffect(() => {
    explodeRuntime.target = explodeTarget;
    if (instant) explodeRuntime.t = explodeTarget;
    invalidate();
  }, [explodeTarget, instant, invalidate]);
  useEffect(() => {
    stepRuntime.target = stepTarget;
    if (stepInstant) stepRuntime.s = stepTarget;
    invalidate();
  }, [stepTarget, stepInstant, invalidate]);

  useFrame((_, delta) => {
    const r = root.current;
    if (!r) return;
    const dt = Math.min(delta, 1 / 20);
    const before = explodeRuntime.t + stepRuntime.s * 7;
    if (explodeRuntime.t !== explodeRuntime.target) explodeRuntime.t = dampToward(explodeRuntime.t, explodeRuntime.target, dt);
    const prevS = stepRuntime.s;
    if (stepRuntime.s !== stepRuntime.target) stepRuntime.s = advanceStep(stepRuntime.s, stepRuntime.target, dt, durations);
    const t = explodeRuntime.t;
    const s = stepRuntime.s;
    // Sonidos: solo al recorrer el taller (un salto de más de un paso no suena) y tres por fotograma como mucho.
    if (onCue && s !== prevS && Math.abs(s - prevS) <= 1) {
      let n = 0;
      for (const c of cues) {
        if (n >= 3) break;
        if ((prevS < c.at && s >= c.at) || (prevS > c.at && s <= c.at)) {
          onCue(c.cue);
          n++;
        }
      }
    }
    onFrame?.(t, s);

    // Raíz: elevación del despiece (la capa más baja no atraviesa el suelo) y movimientos de mundo del taller.
    scaleU.makeScale(unit, unit, unit);
    m1.makeTranslation(0, liftAt(layers, t), 0).multiply(composite(rootMotions.current, s, m2));
    // De mm de mundo a unidades de escena, sobre la colocación propia de la raíz.
    m2.copy(rootBase.current).multiply(scaleU).multiply(m1).multiply(scaleInv.makeScale(1 / unit, 1 / unit, 1 / unit));
    m2.decompose(r.position, r.quaternion, r.scale);
    r.updateWorldMatrix(true, false);
    dev.copy(r.matrixWorld).multiply(scaleU);
    devInv.copy(dev).invert();

    for (const m of members.current) {
      composite(m.motions, s, m.A);
      if (m.layer) {
        const o = layerOffset(m.layer, t);
        if (o[0] || o[1] || o[2]) m.A.premultiply(m1.makeTranslation(o[0], o[1], o[2]));
      }
      m.identity = m.A.equals(IDENTITY);
      if (m.parks) m.object.visible = !isParked(m.motions, s);
      const anc = m.ancestor;
      if (m.identity && (!anc || anc.identity)) {
        m.base.decompose(m.object.position, m.object.quaternion, m.object.scale);
        continue;
      }
      placeRelative(m.object, m.A, anc && !anc.identity ? anc.A : null, m.base);
    }

    for (const i of instances.current) {
      const A = composite(i.motions, s, m1);
      i.mesh.updateWorldMatrix(true, false);
      // L' = Mw⁻¹ · Dev · A · A_dueño⁻¹ · Dev⁻¹ · Mw · L0
      m2.copy(devInv).multiply(i.mesh.matrixWorld).multiply(i.base);
      if (i.owner && !i.owner.identity) m2.premultiply(tmpInv.copy(i.owner.A).invert());
      m2.premultiply(A).premultiply(dev).premultiply(tmpInv.copy(i.mesh.matrixWorld).invert());
      i.mesh.setMatrixAt(i.index, m2);
      i.mesh.instanceMatrix.needsUpdate = true;
    }

    const moving = t !== explodeRuntime.target || s !== stepRuntime.target;
    if (moving || before !== t + s * 7) invalidate();
    const exploded = t > 0;
    if (exploded !== last.current.exploded || moving !== last.current.moving) {
      last.current = { exploded, moving };
      onState?.(last.current);
    }
  }, -10);

  return null;
}

const IDENTITY = new Matrix4();
const tmpInv = new Matrix4();
const pw = new Matrix4();
const pwInv = new Matrix4();

/** Coloca el objeto: mundo = Dev · A · A_ancestro⁻¹ · Dev⁻¹ · Padre · L0. */
function placeRelative(o: Object3D, A: Matrix4, ancestorA: Matrix4 | null, base: Matrix4) {
  const parent = o.parent;
  if (!parent) return;
  parent.updateWorldMatrix(true, false);
  pw.copy(parent.matrixWorld);
  pwInv.copy(pw).invert();
  const x = tmpX.copy(devInv).multiply(pw).multiply(base);
  if (ancestorA) x.premultiply(tmpInv.copy(ancestorA).invert());
  x.premultiply(A).premultiply(dev);
  x.premultiply(pwInv);
  x.decompose(o.position, o.quaternion, o.scale);

}
const tmpX = new Matrix4();
