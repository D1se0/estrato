import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, ShaderMaterial } from "three";
import { rng } from "../engine/random";
import { AMBIENTS } from "./ambient";
import { useStudio } from "../store/studio";

/** Polvo en suspensión, muy fino y casi imperceptible. Quieto con movimiento reducido. */
export function Dust({ count = 420 }: { count?: number }) {
  const mat = useRef<ShaderMaterial>(null);
  const geo = useMemo(() => {
    const r = rng(42);
    const p = new Float32Array(count * 3);
    const s = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      p[i * 3] = (r() - 0.5) * 12;
      p[i * 3 + 1] = (r() - 0.3) * 6;
      p[i * 3 + 2] = (r() - 0.5) * 10;
      s[i] = 0.4 + r() * 0.9;
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(p, 3));
    g.setAttribute("aSeed", new BufferAttribute(s, 1));
    return g;
  }, [count]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uOpacity: { value: AMBIENTS.clara.dustOpacity }, uPx: { value: 1 } },
        vertexShader: /* glsl */ `
          attribute float aSeed; uniform float uTime; uniform float uPx; varying float vA;
          void main() {
            vec3 p = position;
            p.x += sin(uTime * 0.05 * aSeed + aSeed * 31.0) * 0.25;
            p.y += mod(uTime * 0.012 * aSeed + aSeed * 7.0, 6.0) - 3.0;
            p.z += cos(uTime * 0.04 * aSeed + aSeed * 13.0) * 0.25;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = uPx * aSeed * 2.2;
            vA = smoothstep(14.0, 4.0, -mv.z);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uOpacity; varying float vA;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.0, d) * uOpacity * vA;
            gl_FragColor = vec4(vec3(1.0), a);
          }`,
      }),
    [],
  );

  useFrame((state, dt) => {
    const m = mat.current;
    if (!m) return;
    const st = useStudio.getState();
    if (!st.reducedMotion) m.uniforms.uTime!.value += dt;
    m.uniforms.uPx!.value = state.gl.getPixelRatio();
    const target = AMBIENTS[st.ambient].dustOpacity;
    m.uniforms.uOpacity!.value += (target - m.uniforms.uOpacity!.value) * (1 - Math.exp(-dt * 6));
  });

  return (
    <points geometry={geo} frustumCulled={false}>
      <primitive object={material} ref={mat} attach="material" />
    </points>
  );
}
