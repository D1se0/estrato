import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect } from "react";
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
import { Charger, StepMarkers } from "./parts/WorkshopProps";
import { useExplore } from "../../store/explore";

const DEG = Math.PI / 180;

/**
 * Apertura de la tapa en radianes (positiva = abierta). La anima gsap; quien la aplica al objeto es
 * el sistema de despiece en cada fotograma, multiplicada por lo que falte para cerrarse (0–0,12).
 */
export const lidState = { open: LAPTOP.hinge.rest * DEG };

/** Aplica la apertura a la tapa: el despiece la cierra en su primera ventana. */
export function applyLid(lid: Group | null, closeProgress: number) {
  if (lid) lid.rotation.x = -lidState.open * (1 - closeProgress);
}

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
    const target = Math.min(openMax, Math.max(openMin, angle)) * DEG;
    gsap.killTweensOf(lidState);
    const settled = () => useStudio.getState().lidSettled();
    if (!animate || reduced) {
      lidState.open = target;
      invalidate();
      settled();
      return;
    }
    // Duración proporcional al recorrido (0,6–1,2 s), desde el punto actual: se puede revertir a mitad.
    const span = Math.abs(target - lidState.open) / (LAPTOP.hinge.rest * DEG);
    gsap.to(lidState, {
      open: target,
      duration: 0.6 + 0.6 * Math.min(1, span),
      ease: "power3.inOut",
      onUpdate: invalidate,
      onComplete: settled,
    });
  }, [angle, animate, reduced, lid, invalidate]);
}

export function Laptop({ lid }: { lid: React.RefObject<Group | null> }) {
  useLidMotion(lid);
  const workshop = useExplore((s) => s.workshop);
  return (
    <group name="device.laptop">
      <group name="laptop.base">
        <TopCase />
        <BottomCover />
        <Keyboard />
        <Trackpad />
        <Ports />
        <Interior />
        <Charger active={workshop} />
        <StepMarkers active={workshop} />
      </group>
      <Lid ref={lid} />
    </group>
  );
}
