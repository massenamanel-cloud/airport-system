import { useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clamp01, view } from '../lib/engine';
import { departures } from './CrowdScene';
import { EAR, mergedOf, propUrl } from './people';
import { type Emit, Figures, type Fit, Pill, Stage } from './Stage';

/**
 * The result, as one room that changes: first the queue at the information
 * desk, asking the same questions; then Aside answers in everyone's ear, the
 * queue walks off, and the hall simply flows.
 */
const S = 'outcome';
export const outcome = { flow: false };

const TONES = ['#f1ece2', '#e6dece', '#f6f2ea', '#dcd2bf', '#e9e2d3', '#f3efe6', '#e1d8c7'];
const STAFF = '#34353a';
const WARM = '#e4dfd4';
const BLUE = '#1f4fff';
const EAST = Math.PI / 2;
const ease = (x: number) => x * x * (3 - 2 * x);
const mod = (n: number, m: number) => ((n % m) + m) % m;

const SP = 0.82;
const CYCLE = 3.2;
const FRONT = -1.62;
const QUEUE = 9;
const SPEED = 1.25;
const ASKS = ['Which gate?', 'Is it delayed?', 'Where is B12?'];
const typeOf = (id: number) => (mod(id, 9) === 4 ? 4 : mod(id, 4));

const LANES: { z: number; dir: 1 | -1; speed: number; type: number; tag?: string }[] = [
  { z: 1.5, dir: 1, speed: 1.12, type: 0, tag: 'B12 · 8 min' },
  { z: 2.6, dir: -1, speed: 1.2, type: 1 },
  { z: -1.9, dir: 1, speed: 1.05, type: 3, tag: 'C11 · on time' },
  { z: 3.5, dir: 1, speed: 1.25, type: 2 },
  { z: -2.8, dir: -1, speed: 1.1, type: 2, tag: 'A04 · boarding' },
  { z: 0.4, dir: 1, speed: 1.08, type: 3 },
  { z: -0.6, dir: -1, speed: 1.16, type: 1 },
  { z: 2.1, dir: 1, speed: 0.82, type: 4 },
  { z: -3.6, dir: 1, speed: 1.18, type: 0 },
  { z: 4.4, dir: -1, speed: 1.06, type: 3 },
];
const EDGE = 7.5;
const DOTS = QUEUE + LANES.length;

function Room() {
  const [info, board] = useGLTF(['InfoDesk', 'DeparturesBoard'].map(propUrl), false, false);
  const deskGeo = useMemo(() => mergedOf(info.scene), [info]);
  const standGeo = useMemo(() => mergedOf(board.scene, 'Stand'), [board]);
  const panelGeo = useMemo(() => mergedOf(board.scene, 'Panel'), [board]);
  const screen = useMemo(departures, []);
  return (
    <>
      <mesh castShadow geometry={deskGeo} position={[-2.9, 0, 0]} rotation-y={EAST}>
        <meshStandardMaterial color={WARM} roughness={0.85} />
      </mesh>
      <group position={[1.6, 0, -5.2]} rotation-y={-0.16}>
        <mesh castShadow geometry={standGeo}>
          <meshStandardMaterial color={WARM} roughness={0.85} />
        </mesh>
        <mesh castShadow geometry={panelGeo}>
          <meshStandardMaterial color="#1a1c21" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.74, 0.079]}>
          <planeGeometry args={[2.52, 1.26]} />
          <meshBasicMaterial map={screen} toneMapped={false} />
        </mesh>
      </group>
    </>
  );
}

function Hall() {
  const dots = useRef<THREE.InstancedMesh>(null!);
  const halos = useRef<THREE.InstancedMesh>(null!);
  const asks = useRef<(THREE.Sprite | null)[]>([]);
  const tags = useRef<(THREE.Sprite | null)[]>([]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const sc = useMemo(() => new THREE.Vector3(), []);
  const st = useRef({ w: 0, qt: 0, extra: 0, tau: new Float32Array(QUEUE), staff: 0, born: LANES.map(() => -1) });

  const frame = (emit: Emit) => {
    const s = st.current;
    const dt = view.dt;
    s.w = clamp01(s.w + (outcome.flow ? dt / 3 : -dt / 1.1));
    const w = s.w;
    const intact = w < 0.01;
    if (intact) {
      s.qt += dt; // the queue only shuffles forward while it still is a queue
      s.extra = 0;
    } else s.extra += dt;

    let dot = 0;
    const ear = (type: number, x: number, z: number, i: number) => {
      const [ex, ey] = EAR[type];
      v.set(x, ey, z + ex); // drawn on the ear that faces the audience
      const beat = (view.t * 0.8 + i * 0.37) % 1;
      dots.current.setMatrixAt(dot, m.compose(v, q, sc.setScalar(1)));
      halos.current.setMatrixAt(dot, m.compose(v, q, sc.setScalar(1 + beat * 1.7)));
      dot++;
    };

    // behind the desk: two today, one is enough afterwards
    emit(2, -3.55, -0.48, EAST, 0, 0, STAFF, (p) => {
      if (intact) (p.armR = -0.5 + Math.sin(view.t * 2.2) * 0.12), (p.elbowR = -1.2);
    });
    s.staff = Math.min(8, Math.max(0, s.staff + (w > 0.45 ? dt : -dt * 3)));
    const sx = -3.55 - s.staff * 1.1;
    if (sx > -EDGE) emit(0, sx, 0.52 + Math.min(1.2, s.staff * 0.9), s.staff > 0 ? -EAST : EAST, s.staff * 1.1 * 4.3, s.staff > 0 ? 1 : 0, STAFF);

    // the queue
    const cycle = Math.floor(s.qt / CYCLE);
    const tc = s.qt / CYCLE - cycle;
    const step = ease(clamp01((tc - 0.55) / 0.45));
    const stepping = Math.sin(Math.PI * step);
    // whoever was served walks off past the queue …
    for (const [id, u0] of [[cycle - 1, (tc + 0.45) / 1.45], [cycle, (tc - 0.55) / 1.45]] as const) {
      const u = u0 + (u0 > 0 ? s.extra / (CYCLE * 1.45) : 0);
      if (u <= 0 || u > 1.6) continue;
      emit(typeOf(id), FRONT + 5.7 * u, 1.7 * Math.min(1, u * 4), Math.atan2(5.7, u < 0.25 ? 6.8 : 0), u * 5.9 * 4.3, 1, TONES[mod(id, 7)]);
    }
    for (let k = 0; k < QUEUE; k++) {
      const id = cycle + k;
      if (k === 0 && tc > 0.55) continue; // already leaving
      const type = typeOf(id);
      const qx = FRONT + (k - (k === 0 ? 0 : step)) * SP;
      const qz = Math.sin(id * 2.3) * 0.07;
      // … and once Aside answers, everyone else simply leaves the line
      const tau = (s.tau[k] = Math.min(14, Math.max(0, s.tau[k] + (w > 0.03 + k * 0.045 ? dt : -dt * 3))));
      if (tau <= 0) {
        emit(type, qx, qz, -EAST + Math.sin(view.t * 0.6 + id * 1.9) * 0.05, step * SP * 4.3 + id, k === 0 ? 0 : stepping, TONES[mod(id, 7)]);
        continue;
      }
      const side = k % 2 ? 1 : -1;
      const along = k % 3 === 0 ? -1 : 1;
      const lane = side * (1.5 + (k % 3) * 0.6);
      const tA = Math.abs(lane - qz) / (SPEED * 0.82);
      const a = Math.min(tau, tA);
      const x = qx + along * SPEED * (0.57 * a + Math.max(0, tau - tA));
      const z = qz + side * SPEED * 0.82 * a;
      if (Math.abs(x) > EDGE) continue;
      emit(type, x, z, tau < tA ? Math.atan2(along * 0.57, side * 0.82) : along * EAST, tau * SPEED * 4.3, 1, TONES[mod(id, 7)]);
      ear(type, x, z, k);
    }

    // the hall, flowing
    LANES.forEach((lane, i) => {
      if (w > 0.28 + i * 0.05) {
        if (s.born[i] < 0) s.born[i] = view.t;
      } else if (intact) s.born[i] = -1;
      const tag = tags.current[i];
      if (s.born[i] < 0) {
        if (tag) tag.material.opacity = 0;
        return;
      }
      const walked = lane.speed * (view.t - s.born[i]);
      const x = mod(-lane.dir * EDGE + lane.dir * walked + EDGE, EDGE * 2) - EDGE;
      // the lane in front of the desk bends round it
      const z = lane.z + (Math.abs(lane.z) < 1.2 ? 1.6 * clamp01(1 - Math.abs(x + 2.9) / 2.4) * Math.sign(lane.z || 1) : 0);
      emit(lane.type, x, z, lane.dir > 0 ? EAST : -EAST, walked * 4.3 * (lane.type === 4 ? 1.45 : 1), 1, TONES[i % TONES.length]);
      ear(lane.type, x, z, i + QUEUE);
      if (tag) {
        tag.position.set(x, EAR[lane.type][1] + 0.62, z);
        tag.material.opacity = clamp01((EDGE - 0.6 - Math.abs(x)) * 2);
      }
    });

    for (let i = dot; i < DOTS; i++) {
      dots.current.setMatrixAt(i, m.makeScale(0, 0, 0));
      halos.current.setMatrixAt(i, m.makeScale(0, 0, 0));
    }
    dots.current.instanceMatrix.needsUpdate = true;
    halos.current.instanceMatrix.needsUpdate = true;

    // the same questions, again and again, until nobody has to ask
    asks.current.forEach((pill, j) => {
      if (!pill) return;
      const k = 1 + j * 2;
      const show = clamp01((tc - 0.04 - j * 0.09) / 0.07) * (1 - clamp01((tc - 0.48) / 0.07)) * (1 - clamp01(w * 12));
      pill.position.set(FRONT + k * SP, 2.12 - (1 - show) * 0.12, Math.sin((cycle + k) * 2.3) * 0.07);
      pill.material.opacity = show;
    });
  };

  return (
    <>
      <Room />
      <Figures section={S} max={24} frame={frame} />
      <instancedMesh ref={dots} args={[undefined, undefined, DOTS]} frustumCulled={false}>
        <sphereGeometry args={[0.052, 14, 10]} />
        <meshBasicMaterial color={BLUE} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={halos} args={[undefined, undefined, DOTS]} frustumCulled={false}>
        <sphereGeometry args={[0.06, 14, 10]} />
        <meshBasicMaterial color={BLUE} transparent opacity={0.16} depthWrite={false} toneMapped={false} />
      </instancedMesh>
      {ASKS.map((text, j) => (
        <Pill key={text} text={text} height={0.34} ref={(el) => void (asks.current[j] = el)} />
      ))}
      {LANES.map((lane, i) => (lane.tag ? <Pill key={i} text={lane.tag} bg={BLUE} height={0.34} ref={(el) => void (tags.current[i] = el)} /> : null))}
    </>
  );
}

const FIT: Fit = { width: 8.2, target: [-0.1, 1.0, 0.1], pitch: 0.4, yaw: 0.3 };

export function OutcomeScene() {
  return (
    <Stage section={S} fit={FIT}>
      <Hall />
    </Stage>
  );
}
