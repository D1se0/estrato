import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import type { DirectionalLight } from "three";
import { AMBIENTS } from "./ambient";
import { useStudio } from "../store/studio";
import { useQuality } from "../store/quality";

/**
 * Estudio propio: softbox cenital grande, dos tiras laterales y relleno frontal tenue,
 * más una luz clave con sombras suaves. Los reflejos de las tiras recorren los biseles al girar.
 */
export function Lighting() {
  const key = useRef<DirectionalLight>(null);
  const scene = useThree((s) => s.scene);
  // Último escalón de la calidad adaptativa: sin mapa de sombras.
  const shadows = useQuality((s) => s.level < 4);

  useFrame((_, dt) => {
    const target = AMBIENTS[useStudio.getState().ambient];
    const k = 1 - Math.exp(-dt * 6);
    scene.environmentIntensity += (target.envIntensity - scene.environmentIntensity) * k;
    if (key.current) key.current.intensity += (target.keyIntensity - key.current.intensity) * k;
  });

  return (
    <>
      <Environment resolution={512} frames={1} background={false}>
        {/* Fondo del estudio en gris oscuro: da contraste a los reflejos y define los cantos. */}
        <color attach="background" args={["#34373a"]} />
        {/* Softbox cenital grande */}
        <Lightformer form="rect" intensity={2.6} position={[0, 6, -0.5]} rotation-x={Math.PI / 2} scale={[9, 5, 1]} />
        {/* Panel trasero en degradado (alto brillante, bajo tenue): la tapa refleja una caída suave de luz. */}
        <Lightformer form="rect" intensity={1.6} position={[0, 4.2, -8]} scale={[16, 3, 1]} color="#f2f3f3" />
        <Lightformer form="rect" intensity={0.75} position={[0, 1.6, -8]} scale={[16, 2.2, 1]} color="#e3e5e6" />
        {/* Tiras laterales: recorren los biseles al girar. */}
        <Lightformer form="rect" intensity={5} position={[-6, 1.2, 0.5]} rotation-y={Math.PI / 2} scale={[0.45, 7, 1]} />
        <Lightformer form="rect" intensity={3.4} position={[6, 1.2, -0.5]} rotation-y={-Math.PI / 2} scale={[0.45, 7, 1]} />
        {/* Relleno frontal: panel ancho y tenue (lo que refleja la trasera de la tapa vista desde atrás). */}
        <Lightformer form="rect" intensity={0.55} position={[0, 2.2, 8]} rotation-y={Math.PI} scale={[16, 5, 1]} color="#e3e5e6" />
        <Lightformer form="rect" intensity={3} position={[0, -0.6, 6.5]} scale={[12, 0.35, 1]} />
        {/* Rebote del suelo: suficiente para que la tapa inferior se lea como metal al girarlo. */}
        <Lightformer form="rect" intensity={0.8} position={[0, -5, 0]} rotation-x={-Math.PI / 2} scale={[12, 12, 1]} color="#c9cbcc" />
      </Environment>
      <directionalLight
        ref={key}
        position={[-3.2, 6.5, 3.4]}
        intensity={1.6}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.012}
        shadow-radius={6}
        shadow-camera-left={-2.6}
        shadow-camera-right={2.6}
        shadow-camera-top={2.6}
        shadow-camera-bottom={-2.6}
        shadow-camera-near={2}
        shadow-camera-far={14}
      />
    </>
  );
}
