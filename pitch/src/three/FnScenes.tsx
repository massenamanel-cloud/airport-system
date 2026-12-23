import { useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clamp01, view } from '../lib/engine';
import { Actor, mergedOf, personUrl, propUrl } from './people';
import { EarPulse, type Fit, Pill, Stage, useLive, useLoop } from './Stage';
import { setStep } from './steps';

/** The three functions, each played out by the people themselves. */
const S = 'functions';
const BLUE = '#1f4fff';
const SKY = '#1f4fff';
const BODY = '#ebe5d8';
const PROP = '#e4dfd4';
const ease = (x: number) => x * x * (3 - 2 * x);
const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));

function useActor(name: string, color = BODY) {
  const gltf = useGLTF(personUrl(name), false, false);
  return useMemo(() => new Actor(gltf.scene, gltf.animations, color, BLUE), [gltf, color]);
}

function Floor({ r = 3.4, x = 0, z = 0 }: { r?: number; x?: number; z?: number }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[x, -0.012, z]}>
      <circleGeometry args={[r, 64]} />
      <meshBasicMaterial color="#f6f4ef" toneMapped={false} />
    </mesh>
  );
}

/* ── 01 · a child leaves the parent's side ─────────────────────────── */
const R = 1.35;
function Child() {
  const mum = useActor('Sarah');
  const max = useActor('Max', '#f6f2ea');
  const ring = useRef<THREE.Mesh>(null!);
  const fill = useRef<THREE.Mesh>(null!);
  const wave = useRef<THREE.Mesh>(null!);
  const link = useRef<THREE.Mesh>(null!);
  const told = useRef({ max: false, mum: false, k: 0 });
  const loop = useLoop(10.4);
  const white = useMemo(() => new THREE.Color('#0b0b0c'), []);
  const blue = useMemo(() => new THREE.Color(SKY), []);

  useLive(S, () => {
    const { t, again } = loop();
    if (again) {
      told.current.max = told.current.mum = false;
      mum.rest();
      max.rest();
    }
    // Max wanders off, is told to stay, and turns round …
    const go = span(t, 1, 3.1);
    // … Mum is told where he is and walks over, and then they walk back together
    const come = ease(span(t, 4.3, 6.1));
    const back = ease(span(t, 7.5, 9.3));
    const home = ease(span(t, 9.3, 10));
    const mx = -0.45 + 1.4 * go - 1.4 * back;
    const ux = -1.2 + 1.55 * come - 1.55 * back;
    const returning = back > 0 && back < 1;
    max.root.position.set(mx, 0, 0.3);
    max.walk((go > 0 && go < 1) || returning ? 1 : 0);
    max.root.rotation.y = Math.PI / 2 - Math.PI * ease(span(t, 3.1, 3.7)) + Math.PI * home;
    mum.root.position.set(ux, 0, 0);
    mum.walk((come > 0 && come < 1) || returning ? 1 : 0);
    mum.root.rotation.y = 0.3 + (Math.PI / 2 - 0.3) * ease(span(t, 2.4, 3.2)) - Math.PI * ease(span(t, 7, 7.5)) + (Math.PI / 2 + 0.3) * home;

    const out = mx - ux > R;
    if (out && t > 2.5 && !told.current.max) {
      told.current.max = true;
      max.ear();
    }
    if (out && t > 2.3 && !told.current.mum) {
      told.current.mum = true;
      mum.ear();
    }
    const k = (told.current.k += ((out ? 1 : 0) - told.current.k) * (1 - Math.exp(-view.dt * 8)));
    max.glow(0.3 + k * 1.6);
    mum.glow(0.3 + k * 1.6);
    mum.update(view.dt);
    max.update(view.dt);

    ring.current.position.x = fill.current.position.x = wave.current.position.x = ux;
    (ring.current.material as THREE.MeshBasicMaterial).color.copy(white).lerp(blue, k);
    (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.22 + k * 0.78;
    (fill.current.material as THREE.MeshBasicMaterial).opacity = k * 0.08;
    const beat = (t * 0.9) % 1;
    wave.current.scale.setScalar(1 + beat * 0.55);
    (wave.current.material as THREE.MeshBasicMaterial).opacity = k * (1 - beat) * 0.8;
    link.current.position.set((mx + ux) / 2, 0.012, 0.15);
    link.current.scale.x = Math.max(0.01, Math.hypot(mx - ux, 0.3) - 0.5);
    link.current.rotation.z = -Math.atan2(0.3, mx - ux);
    (link.current.material as THREE.MeshBasicMaterial).opacity = k * 0.85;

    setStep('child', !out ? (t < 3 || t > 9.3 ? 0 : 3) : t < 4.3 ? 1 : 2);
  });

  return (
    <>
      <Floor r={3.2} />
      <mesh ref={fill} rotation-x={-Math.PI / 2} position-y={0.004}>
        <circleGeometry args={[R, 64]} />
        <meshBasicMaterial color={SKY} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.008}>
        <ringGeometry args={[R - 0.022, R + 0.022, 96]} />
        <meshBasicMaterial transparent opacity={0.22} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={wave} rotation-x={-Math.PI / 2} position-y={0.006}>
        <ringGeometry args={[R - 0.03, R + 0.03, 96]} />
        <meshBasicMaterial color={SKY} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={link} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1, 0.04]} />
        <meshBasicMaterial color={SKY} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <primitive object={mum.root} />
      <primitive object={max.root} />
      <EarPulse section={S} actor={mum} level={() => told.current.k} />
      <EarPulse section={S} actor={max} level={() => told.current.k} />
    </>
  );
}

/* ── 02 · the way to the gate ──────────────────────────────────────── */
function ribbon(points: THREE.Vector3[], width: number) {
  const pos: number[] = [];
  const idx: number[] = [];
  points.forEach((p, i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    const tx = b.x - a.x;
    const tz = b.z - a.z;
    const l = Math.hypot(tx, tz) || 1;
    const nx = (-tz / l) * width * 0.5;
    const nz = (tx / l) * width * 0.5;
    pos.push(p.x + nx, 0, p.z + nz, p.x - nx, 0, p.z - nz);
    if (i < points.length - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

const SEG = 140;
function Way() {
  const you = useActor('Sofia');
  const [bar, gate, bench] = useGLTF(['InfoDesk', 'GateDesk', 'Bench'].map(propUrl), false, false);
  const barGeo = useMemo(() => mergedOf(bar.scene), [bar]);
  const gateGeo = useMemo(() => mergedOf(gate.scene), [gate]);
  const benchGeo = useMemo(() => mergedOf(bench.scene), [bench]);
  const prop = useMemo(() => new THREE.MeshStandardMaterial({ color: PROP, roughness: 0.85 }), []);
  const { path, dim, lit } = useMemo(() => {
    const path = new THREE.CurvePath<THREE.Vector3>();
    const V = (x: number, z: number) => new THREE.Vector3(x, 0, z);
    path.add(new THREE.LineCurve3(V(-2.7, 1.6), V(0.25, 1.6)));
    path.add(new THREE.QuadraticBezierCurve3(V(0.25, 1.6), V(0.85, 1.6), V(0.85, 1.0)));
    path.add(new THREE.LineCurve3(V(0.85, 1.0), V(0.85, -1.9)));
    const pts = path.getSpacedPoints(SEG);
    return { path, dim: ribbon(pts, 0.13), lit: ribbon(pts, 0.13) };
  }, []);
  const goal = useRef<THREE.Mesh>(null!);
  const at = useMemo(() => new THREE.Vector3(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const loop = useLoop(9.5);

  useLive(S, () => {
    const { t } = loop();
    const u = span(t, 1, 7.1);
    you.root.scale.setScalar(Math.max(0.0001, Math.min(ease(span(t, 0, 0.4)), 1 - ease(span(t, 8.7, 9.1)))));
    path.getPointAt(u, at);
    path.getTangentAt(Math.min(0.999, u), dir);
    you.root.position.copy(at);
    you.root.rotation.y = Math.atan2(dir.x, dir.z);
    you.walk(u > 0 && u < 1 ? 1 : 0);
    you.glow(1.2);
    you.update(view.dt);
    // the route appears, then shortens as it is walked
    const from = Math.floor(u * SEG);
    const to = Math.floor(ease(span(t, 0.15, 0.9)) * SEG);
    lit.setDrawRange(from * 6, Math.max(0, to - from) * 6);
    const beat = (t * 0.8) % 1;
    goal.current.scale.setScalar(0.35 + beat * 0.9);
    (goal.current.material as THREE.MeshBasicMaterial).opacity = (1 - beat) * 0.9;
    setStep('way', u >= 1 ? 3 : u > 0.6 ? 2 : u > 0.24 ? 1 : 0);
  });

  return (
    <>
      <Floor r={4.2} x={-0.3} z={-0.2} />
      <mesh geometry={dim} position-y={0.006}>
        <meshBasicMaterial color={SKY} transparent opacity={0.16} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh geometry={lit} position-y={0.01}>
        <meshBasicMaterial color={BLUE} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh ref={goal} rotation-x={-Math.PI / 2} position={[0.85, 0.012, -1.9]}>
        <ringGeometry args={[0.42, 0.5, 48]} />
        <meshBasicMaterial color={SKY} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh castShadow geometry={barGeo} material={prop} position={[-0.85, 0, 0.25]} />
      <mesh castShadow geometry={gateGeo} material={prop} position={[2.15, 0, -2.5]} />
      <mesh castShadow geometry={benchGeo} material={prop} position={[-1.7, 0, -2.3]} />
      <mesh castShadow geometry={benchGeo} material={prop} position={[2.7, 0, 0.9]} rotation-y={-Math.PI / 2} />
      <Pill text="Coffee bar" bg="#0b0b0c" height={0.3} position={[-0.85, 1.85, 0.25]} />
      <Pill text="Gate B12" bg={BLUE} height={0.36} position={[2.15, 2.75, -2.5]} />
      <primitive object={you.root} />
      <EarPulse section={S} actor={you} level={() => 0.8} />
    </>
  );
}

/* ── 03 · a question, and its answer ───────────────────────────────── */
function Ask() {
  const you = useActor('Sarah');
  const state0 = useRef({ asked: false, k: 0 });
  const loop = useLoop(8.4);
  useLive(S, () => {
    const { t, again } = loop();
    if (again) {
      state0.current.asked = false;
      you.rest();
    }
    if (t > 0.5 && !state0.current.asked) {
      state0.current.asked = true;
      you.ear();
    }
    const speaking = t > 3.1 ? 1 : 0;
    const k = (state0.current.k += (speaking - state0.current.k) * (1 - Math.exp(-view.dt * 8)));
    you.glow(0.4 + k * 1.8);
    you.root.rotation.y = Math.sin(view.t * 0.5) * 0.06;
    you.update(view.dt);
    setStep('ask', t < 0.7 ? 0 : t < 2.3 ? 1 : t < 3.1 ? 2 : 3);
  });
  return (
    <>
      <primitive object={you.root} />
      <EarPulse section={S} actor={you} level={() => 0.25 + state0.current.k * 0.75} size={0.17} />
    </>
  );
}

const CHILD_FIT: Fit = { width: 4.6, target: [-0.25, 0.86, 0], pitch: 0.33, yaw: 0.2 };
const WAY_FIT: Fit = { width: 6.9, target: [-0.05, 0.95, -0.3], pitch: 0.6, yaw: 0.3 };
const ASK_FIT: Fit = { width: 2.15, target: [0.06, 1.3, 0.05], pitch: 0.05, yaw: 0.72 };

/** how visible each of the three scenes is right now (set by the slide); hidden ones are not drawn */
export const fnShow = [1, 0, 0];

export const FnScene = [
  () => (
    <Stage section={S} fit={CHILD_FIT} when={() => fnShow[0] > 0.01}>
      <Child />
    </Stage>
  ),
  () => (
    <Stage section={S} fit={WAY_FIT} when={() => fnShow[1] > 0.01}>
      <Way />
    </Stage>
  ),
  () => (
    <Stage section={S} fit={ASK_FIT} when={() => fnShow[2] > 0.01}>
      <Ask />
    </Stage>
  ),
];
