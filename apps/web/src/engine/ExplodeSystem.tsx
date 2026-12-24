import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Matrix3, Vector3, type Object3D } from "three";
import { dampToward, layerOffset, liftAt, type ExplodeLayer } from "./explode";
import { explodeRuntime } from "./runtime";

export { explodeRuntime };

type Member = { object: Object3D; layer: ExplodeLayer; base: Vector3; ancestor: ExplodeLayer | null };

type Props = {
  layers: ExplodeLayer[];
  root: React.RefObject<Object3D | null>;
  /** Unidades de escena por mm. */
  unit: number;
  target: number;
  instant: boolean;
  /** Se llama cada fotograma con el valor dibujado, antes de colocar las capas (p. ej. cerrar la tapa). */
  onFrame?: (t: number) => void;
  /** Se llama solo cuando el valor dibujado entra o sale de cero, o empieza o termina de moverse. */
  onState?: (s: { exploded: boolean; moving: boolean }) => void;
};

const m3 = new Matrix3();
const off = new Vector3();

/** Un único valor gobierna la posición de cada pieza: posición de montaje + desplazamiento de su capa. */
export function ExplodeSystem({ layers, root, unit, target, instant, onFrame, onState }: Props) {
  const invalidate = useThree((s) => s.invalidate);
  const members = useRef<Member[]>([]);
  const rootBase = useRef(new Vector3());
  const last = useRef({ exploded: false, moving: false });
  const byObject = useMemo(() => new Map<Object3D, ExplodeLayer>(), []);

  useEffect(() => {
    const r = root.current;
    if (!r) return;
    rootBase.current.copy(r.position);
    const names = new Map<string, ExplodeLayer>();
    for (const l of layers) for (const n of l.members) names.set(n, l);
    const list: Member[] = [];
    byObject.clear();
    r.traverse((o) => {
      const l = o.name ? names.get(o.name) : undefined;
      if (l) byObject.set(o, l);
    });
    for (const [object, layer] of byObject) {
      let a: Object3D | null = object.parent;
      let ancestor: ExplodeLayer | null = null;
      while (a && a !== r) {
        const al = byObject.get(a);
        if (al) {
          ancestor = al;
          break;
        }
        a = a.parent;
      }
      list.push({ object, layer, base: object.position.clone(), ancestor });
    }
    members.current = list;
    explodeRuntime.carriers = new Set(byObject.keys());
    explodeRuntime.carriers.add(r);
    return () => {
      for (const m of list) m.object.position.copy(m.base);
      r.position.copy(rootBase.current);
    };
  }, [layers, root, byObject]);

  useEffect(() => {
    explodeRuntime.target = target;
    if (instant) explodeRuntime.t = target;
    invalidate();
  }, [target, instant, invalidate]);

  useFrame((_, dt) => {
    const r = root.current;
    if (!r) return;
    const rt = explodeRuntime;
    const before = rt.t;
    if (rt.t !== rt.target) rt.t = dampToward(rt.t, rt.target, Math.min(dt, 1 / 20));
    const t = rt.t;
    onFrame?.(t);
    // Elevación del conjunto: la capa más baja nunca atraviesa el suelo.
    const lift = liftAt(layers, t) * unit;
    r.position.copy(rootBase.current);
    if (lift) {
      off.set(0, lift, 0);
      if (r.parent) off.applyMatrix3(m3.setFromMatrix4(r.parent.matrixWorld).invert());
      r.position.add(off);
    }
    r.updateWorldMatrix(false, true);
    for (const m of members.current) {
      const o = layerOffset(m.layer, t);
      if (m.ancestor) {
        const a = layerOffset(m.ancestor, t);
        o[0] -= a[0];
        o[1] -= a[1];
        o[2] -= a[2];
      }
      m.object.position.copy(m.base);
      if (o[0] || o[1] || o[2]) {
        const parent = m.object.parent;
        off.set(o[0] * unit, o[1] * unit, o[2] * unit);
        if (parent) off.applyMatrix3(m3.setFromMatrix4(parent.matrixWorld).invert());
        m.object.position.add(off);
      }
    }
    const moving = t !== rt.target;
    if (moving || before !== t) invalidate();
    const exploded = t > 0;
    if (exploded !== last.current.exploded || moving !== last.current.moving) {
      last.current = { exploded, moving };
      onState?.(last.current);
    }
  }, -10);

  return null;
}
