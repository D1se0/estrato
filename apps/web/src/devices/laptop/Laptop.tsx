import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useRef } from "react";
import type { Group } from "three";
import { useStudio } from "../../store/studio";
import { LAPTOP } from "./dimensions";
import { BottomCover } from "./parts/BottomCover";
import { Keyboard } from "./parts/keyboard/Keyboard";
import { Lid } from "./parts/Lid";
import { Interior } from "./parts/interior/Interior";
import { Ports } from "./parts/Ports";
import { TopCase } from "./parts/TopCase";
import { Trackpad } from "./parts/Trackpad";

const DEG = Math.PI / 180;

/** Gira la tapa hacia el ángulo objetivo: arranque lento y parada precisa, interrumpible. */
function useLidMotion(lid: React.RefObject<Group | null>) {
  const invalidate = useThree((s) => s.invalidate);
  const angle = useStudio((s) => s.lidAngle);
  const animate = useStudio((s) => s.lidAnimate);
  const reduced = useStudio((s) => s.reducedMotion);
  useEffect(() => {
    const g = lid.current;
    if (!g) return;
    const { openMin, openMax } = LAPTOP.hinge;
    const target = -Math.min(openMax, Math.max(openMin, angle)) * DEG;
    gsap.killTweensOf(g.rotation);
    if (!animate || reduced) {
      g.rotation.x = target;
      invalidate();
      return;
    }
    // Duración proporcional al recorrido (0,6–1,2 s), desde el punto actual: se puede revertir a mitad.
    const span = Math.abs(target - g.rotation.x) / (LAPTOP.hinge.rest * DEG);
    gsap.to(g.rotation, {
      x: target,
      duration: 0.6 + 0.6 * Math.min(1, span),
      ease: "power3.inOut",
      onUpdate: invalidate,
    });
  }, [angle, animate, reduced, lid, invalidate]);
}

export function Laptop() {
  const lid = useRef<Group>(null);
  useLidMotion(lid);
  return (
    <group name="device.laptop">
      <group name="laptop.base">
        <TopCase />
        <BottomCover />
        <Keyboard />
        <Trackpad />
        <Ports />
        <Interior />
      </group>
      <Lid ref={lid} />
    </group>
  );
}
