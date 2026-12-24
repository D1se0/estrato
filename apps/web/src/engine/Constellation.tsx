import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { AdditiveBlending, Color, Matrix4, NormalBlending, ShaderMaterial, type Object3D } from "three";
import { buildCloud, updateCarrierMatrices, type CloudBuild } from "./constellation";

const common = /* glsl */ `
  uniform sampler2D uMatrices;
  uniform float uReveal;
  uniform float uSystem;
  uniform float uPixel;
  attribute float aCarrier;
  attribute float aSystem;
  attribute float aSeed;
  attribute vec3 aWorld;
  varying float vAlpha;
  varying float vHot;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  vec4 placed() {
    int row = int(aCarrier + 0.5);
    mat4 m = mat4(texelFetch(uMatrices, ivec2(0, row), 0), texelFetch(uMatrices, ivec2(1, row), 0),
                  texelFetch(uMatrices, ivec2(2, row), 0), texelFetch(uMatrices, ivec2(3, row), 0));
    vec4 w = modelMatrix * m * vec4(position, 1.0);
    // Transición: un campo de ruido decide cuándo aparece cada punto; llega desde un poco más lejos.
    float h = 0.15 + 0.7 * noise(aWorld * 2.6) + 0.15 * aSeed;
    float a = smoothstep(h - 0.18, h, uReveal * 1.2);
    vec3 drift = normalize(vec3(hash(aWorld) - 0.5, hash(aWorld + 3.1) - 0.2, hash(aWorld + 7.7) - 0.5));
    w.xyz += drift * (1.0 - a) * 0.35;
    vAlpha = a;
    vHot = uSystem >= 0.0 && abs(aSystem - uSystem) < 0.5 ? 1.0 : 0.0;
    return w;
  }
`;

const pointsVertex = /* glsl */ `
  ${common}
  void main() {
    vec4 mv = viewMatrix * placed();
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(uPixel * (vHot > 0.5 ? 2.2 : 1.7) * (2.4 / -mv.z), 1.0, 6.0);
  }
`;
const pointsFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uHot;
  uniform float uDim;
  varying float vAlpha;
  varying float vHot;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.2, r);
    float base = vHot > 0.5 ? 1.0 : uDim;
    gl_FragColor = vec4(mix(uColor, uHot, vHot), vAlpha * soft * base);
  }
`;
const linesVertex = /* glsl */ `
  ${common}
  void main() { gl_Position = projectionMatrix * viewMatrix * placed(); }
`;
const linesFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uHot;
  uniform float uLineAlpha;
  uniform float uDim;
  varying float vAlpha;
  varying float vHot;
  void main() {
    float a = vAlpha * vAlpha * uLineAlpha * (vHot > 0.5 ? 2.2 : uDim);
    gl_FragColor = vec4(mix(uColor, uHot, vHot), a);
  }
`;

type Props = {
  root: React.RefObject<Object3D | null>;
  active: boolean;
  total: number;
  carriers: () => Set<Object3D>;
  systemOf: (o: Object3D) => number;
  /** Índice del sistema iluminado (−1 ninguno). */
  system: number;
  color: string;
  hot: string;
  additive: boolean;
  reduced: boolean;
  /** Se llama cuando la nube cubre (o deja de cubrir) el modelo: el modelo sólido se oculta entonces. */
  onCover: (covered: boolean) => void;
};

/** Modo constelación: se construye la primera vez que se activa y se conserva para las siguientes. */
export function Constellation({ root, active, total, carriers, systemOf, system, color, hot, additive, reduced, onCover }: Props) {
  const invalidate = useThree((s) => s.invalidate);
  const dpr = useThree((s) => s.viewport.dpr);
  const [build, setBuild] = useState<CloudBuild | null>(null);
  const reveal = useRef(0);
  const covered = useRef(false);
  const inv = useMemo(() => new Matrix4(), []);

  useEffect(() => {
    if (!active || build || !root.current) return;
    setBuild(buildCloud(root.current, { total, carriers: carriers(), systemOf }));
  }, [active, build, root, total, carriers, systemOf]);

  useEffect(() => () => {
    build?.geometry.dispose();
    build?.lines.dispose();
    build?.matrices.dispose();
  }, [build]);

  const mats = useMemo(() => {
    if (!build) return null;
    const uniforms = {
      uMatrices: { value: build.matrices },
      uReveal: { value: 0 },
      uSystem: { value: -1 },
      uPixel: { value: 2 },
      uColor: { value: new Color() },
      uHot: { value: new Color() },
      uDim: { value: 1 },
      uLineAlpha: { value: 0.1 },
    };
    const points = new ShaderMaterial({ vertexShader: pointsVertex, fragmentShader: pointsFragment, uniforms, transparent: true, depthWrite: false });
    const lines = new ShaderMaterial({ vertexShader: linesVertex, fragmentShader: linesFragment, uniforms, transparent: true, depthWrite: false });
    return { points, lines, uniforms };
  }, [build]);

  useEffect(() => () => {
    mats?.points.dispose();
    mats?.lines.dispose();
  }, [mats]);

  useEffect(() => {
    if (!mats) return;
    const u = mats.uniforms;
    u.uColor.value.set(color);
    u.uHot.value.set(hot);
    u.uSystem.value = system;
    u.uDim.value = system >= 0 ? 0.45 : 1;
    u.uPixel.value = 2 * dpr;
    for (const m of [mats.points, mats.lines]) {
      m.blending = additive ? AdditiveBlending : NormalBlending;
      m.needsUpdate = true;
    }
    invalidate();
  }, [mats, color, hot, system, dpr, additive, invalidate]);

  useEffect(() => invalidate(), [active, invalidate]);

  const pointsRef = useRef<import("three").Points>(null);
  useFrame((_, dt) => {
    if (!build || !mats) return;
    const target = active ? 1 : 0;
    if (reveal.current !== target) {
      const speed = reduced ? 8 : 1.15;
      reveal.current = target > reveal.current ? Math.min(1, reveal.current + dt * speed) : Math.max(0, reveal.current - dt * speed * 1.4);
      invalidate();
    }
    mats.uniforms.uReveal.value = reveal.current;
    const visible = reveal.current > 0;
    if (pointsRef.current) {
      pointsRef.current.visible = visible;
      const parent = pointsRef.current.parent;
      if (visible) {
        // El despiece acaba de mover piezas en este fotograma: matrices al día antes de copiarlas.
        root.current?.updateWorldMatrix(true, true);
        inv.copy(parent ? parent.matrixWorld : new Matrix4()).invert();
        updateCarrierMatrices(build, inv);
      }
    }
    const cover = reveal.current > 0.45;
    if (cover !== covered.current) {
      covered.current = cover;
      onCover(cover);
    }
  }, -5);

  if (!build || !mats) return null;
  return (
    <group ref={pointsRef as never} name="engine.constellation">
      <points geometry={build.geometry} material={mats.points} frustumCulled={false} renderOrder={2} />
      <lineSegments geometry={build.lines} material={mats.lines} frustumCulled={false} renderOrder={1} />
    </group>
  );
}
