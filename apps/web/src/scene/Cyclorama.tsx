import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BackSide, Color, ShaderMaterial } from "three";
import { AMBIENTS } from "./ambient";
import { useStudio } from "../store/studio";

/** Ciclorama continuo sin horizonte: degradado vertical suave con una ligera viñeta radial. */
export function Cyclorama() {
  const ref = useRef<ShaderMaterial>(null);
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          uTop: { value: new Color().copy(AMBIENTS.clara.bgTop) },
          uBottom: { value: new Color().copy(AMBIENTS.clara.bgBottom) },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop; uniform vec3 uBottom;
          varying vec3 vDir;
          void main() {
            // Mezcla suave alrededor del plano del objeto, sin línea de horizonte.
            float t = smoothstep(-0.55, 0.65, vDir.y);
            vec3 c = mix(uBottom, uTop, t);
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );

  useFrame((_, dt) => {
    const m = ref.current;
    if (!m) return;
    const target = AMBIENTS[useStudio.getState().ambient];
    const k = 1 - Math.exp(-dt * 6);
    (m.uniforms.uTop!.value as Color).lerp(target.bgTop, k);
    (m.uniforms.uBottom!.value as Color).lerp(target.bgBottom, k);
  });

  return (
    <mesh renderOrder={-1} frustumCulled={false} scale={60}>
      <sphereGeometry args={[1, 48, 32]} />
      <primitive object={mat} ref={ref} attach="material" />
    </mesh>
  );
}
