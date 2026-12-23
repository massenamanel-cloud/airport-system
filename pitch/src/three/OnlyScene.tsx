import { useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clamp01, view } from '../lib/engine';
import { Actor, mergedOf, personUrl, propUrl } from './people';
import { EarPulse, type Emit, Figures, type Fit, Pill, Stage, useLive } from './Stage';

/**
 * The core of Aside in one room. A gate change is announced:
 * today the loudspeaker washes over all sixteen people; with Aside the
 * speaker stays silent and the three it concerns are told, personally.
 */
const S = 'demo';
export const only = { aside: false };

const BLUE = '#1f4fff';
const INK = '#0b0b0c';
const WARM = '#e4dfd4';
const TONES = ['#f1ece2', '#e6dece', '#f6f2ea', '#dcd2bf', '#e9e2d3', '#f3efe6', '#e1d8c7'];
const SPEAKER: [number, number, number] = [0.2, 3.25, -0.6];
const PERIOD = 2.6;
const REACH = 8.5;

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// the three who are on the flight: Sarah with her son Max, and Sofia
const THREE_OF_US: { name: string; x: number; z: number; turn: number; tag: string }[] = [
  { name: 'Sarah', x: -2.5, z: 1.0, turn: 0.5, tag: 'Sarah, gate C11' },
  { name: 'Max', x: -1.85, z: 1.35, turn: 0.35, tag: 'Max, stay with Mum' },
  { name: 'Sofia', x: 2.7, z: -0.9, turn: -0.3, tag: 'Sofia, gate C11' },
];
const NOT_MINE = ['Not my flight.', 'What did they say?', 'Not for me.'];

type Other = { type: number; tone: string; x: number; z: number; dx: number; dz: number; amp: number; speed: number; phase: number };

function useOthers() {
  return useMemo(() => {
    const r = rng(11);
    const list: Other[] = [];
    let guard = 0;
    while (list.length < 13 && guard++ < 4000) {
      const x = (r() * 2 - 1) * 4.6;
      const z = (r() * 2 - 1) * 3.3;
      if (THREE_OF_US.some((p) => Math.hypot(p.x - x, p.z - z) < 1.3)) continue;
      if (list.some((p) => Math.hypot(p.x - x, p.z - z) < 1.25)) continue;
      const a = r() * Math.PI * 2;
      const still = r() < 0.45;
      const pick = r();
      list.push({
        type: pick < 0.1 ? 4 : Math.floor(pick * 4) % 4,
        tone: TONES[Math.floor(r() * TONES.length)],
        x,
        z,
        dx: Math.cos(a),
        dz: Math.sin(a),
        amp: still ? 0 : 0.5 + r() * 0.5,
        speed: 0.5 + r() * 0.4,
        phase: r() * 6.28,
      });
    }
    return list;
  }, []);
}

function Room() {
  const gltf = useGLTF(propUrl('CeilingSpeaker'), false, false);
  const others = useOthers();
  const people = useGLTF(THREE_OF_US.map((p) => personUrl(p.name)), false, false);
  const actors = useMemo(() => people.map((g, i) => new Actor(g.scene, g.animations, TONES[i * 2], BLUE)), [people]);
  const speakerGeo = useMemo(() => mergedOf(gltf.scene), [gltf]);
  const waves = useRef<(THREE.Mesh | null)[]>([]);
  const cone = useRef<(THREE.Mesh | null)[]>([]);
  const grey = useRef<THREE.InstancedMesh>(null!);
  const blue = useRef<(THREE.Mesh | null)[]>([]);
  const said = useRef<THREE.Sprite>(null);
  const tags = useRef<(THREE.Sprite | null)[]>([]);
  const nots = useRef<(THREE.Sprite | null)[]>([]);
  const st = useRef({ w: 0, told: false, at: others.map((o) => [o.x, o.z] as [number, number]) });
  const m = useMemo(() => new THREE.Matrix4(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const q = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), []);
  const sc = useMemo(() => new THREE.Vector3(), []);
  const shade = useMemo(() => new THREE.Color(), []);
  const quiet = useMemo(() => new THREE.Color('#fbfaf7'), []);

  // how strongly the wave from the loudspeaker is passing a point on the floor right now
  const hit = (x: number, z: number) => {
    const d = Math.hypot(x - SPEAKER[0], z - SPEAKER[2]);
    let best = 0;
    for (let i = 0; i < 3; i++) {
      const r = (((view.t + (i * PERIOD) / 3) % PERIOD) / PERIOD) * REACH;
      best = Math.max(best, Math.exp(-(((r - d) / 0.55) ** 2)));
    }
    return best;
  };

  const frame = (emit: Emit) => {
    others.forEach((o, i) => {
      const arg = view.t * o.speed + o.phase;
      const k = Math.sin(arg) * o.amp;
      const dir = Math.cos(arg) >= 0 ? 1 : -1;
      const x = o.x + o.dx * k;
      const z = o.z + o.dz * k;
      st.current.at[i] = [x, z];
      const moving = o.amp > 0 ? Math.min(1, Math.abs(Math.cos(arg)) * 2.4) : 0;
      // with Aside the people it does not concern step back visually: they hear nothing
      const tone = '#' + shade.set(o.tone).lerp(quiet, st.current.w * 0.5).getHexString();
      emit(o.type, x, z, Math.atan2(o.dx * dir, o.dz * dir), k * dir * 4.3 * (o.type === 4 ? 1.45 : 1), moving, tone, (p) => {
        if (o.amp === 0 && i % 2 === 0) (p.armR = -0.28), (p.elbowR = -1.85); // on the phone
      });
    });
  };

  useLive(S, () => {
    const s = st.current;
    s.w = clamp01(s.w + (only.aside ? view.dt / 0.9 : -view.dt / 0.7));
    const w = s.w;
    const loud = 1 - w;

    // the loudspeaker: rings that roll out over the whole floor
    waves.current.forEach((ring, i) => {
      if (!ring) return;
      const k = ((view.t + (i * PERIOD) / 3) % PERIOD) / PERIOD;
      ring.scale.setScalar(0.2 + k * REACH);
      (ring.material as THREE.MeshBasicMaterial).opacity = loud * (1 - k) * 0.55;
    });
    cone.current.forEach((ring, i) => {
      if (!ring) return;
      const k = (view.t * 1.3 + i / 3) % 1;
      ring.scale.setScalar(0.5 + k * 1.3);
      ring.position.y = SPEAKER[1] - 0.12 - k * 0.7;
      (ring.material as THREE.MeshBasicMaterial).opacity = loud * (1 - k) * 0.7;
    });
    if (said.current) said.current.material.opacity = loud;

    // everyone is reached by it, whether they need it or not
    const all = [...s.at, ...THREE_OF_US.map((p) => [p.x, p.z] as [number, number])];
    all.forEach(([x, z], i) => {
      const h = hit(x, z);
      grey.current.setMatrixAt(i, m.compose(v.set(x, 0.008, z), q, sc.setScalar(loud > 0.02 ? 0.85 + h * 0.45 : 0)));
    });
    grey.current.instanceMatrix.needsUpdate = true;
    (grey.current.material as THREE.MeshBasicMaterial).opacity = loud * 0.5;
    nots.current.forEach((pill, j) => {
      if (!pill) return;
      const [x, z] = s.at[[1, 6, 10][j]];
      const show = loud * clamp01(Math.sin(view.t * 0.9 + j * 2.1) * 2);
      pill.position.set(x, 2.25 - (1 - show) * 0.1, z);
      pill.material.opacity = show;
    });

    // with Aside: only the three, and each in their own words
    if (w > 0.5 && !s.told) {
      s.told = true;
      actors.forEach((a) => a.ear());
    } else if (w < 0.05 && s.told) {
      s.told = false;
      actors.forEach((a) => a.rest());
    }
    actors.forEach((a, i) => {
      const p = THREE_OF_US[i];
      a.root.position.set(p.x, 0, p.z);
      a.root.rotation.y = p.turn + Math.sin(view.t * 0.5 + i) * 0.06;
      a.glow(0.2 + w * 1.8);
      a.update(view.dt);
      const ring = blue.current[i];
      if (ring) {
        ring.scale.setScalar((i === 1 ? 0.72 : 1) * (1 + Math.sin(view.t * 3 + i) * 0.04));
        (ring.material as THREE.MeshBasicMaterial).opacity = w;
      }
      const tag = tags.current[i];
      if (tag) {
        tag.position.set(p.x + (i === 1 ? 0.55 : 0), (i === 1 ? 1.62 : 2.2) - (1 - w) * 0.12, p.z + (i === 1 ? 0.3 : 0));
        tag.material.opacity = w;
      }
    });
  });

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.012}>
        <circleGeometry args={[6.6, 72]} />
        <meshBasicMaterial color="#f6f4ef" toneMapped={false} />
      </mesh>

      {/* the loudspeaker, hanging from the ceiling */}
      <mesh geometry={speakerGeo} position={SPEAKER} scale={3.4} castShadow>
        <meshStandardMaterial color={WARM} roughness={0.8} />
      </mesh>
      <mesh position={[SPEAKER[0], SPEAKER[1] + 2.2, SPEAKER[2]]}>
        <cylinderGeometry args={[0.018, 0.018, 4, 8]} />
        <meshStandardMaterial color="#cfc9bc" roughness={0.8} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => void (cone.current[i] = el)} rotation-x={-Math.PI / 2} position={[SPEAKER[0], SPEAKER[1], SPEAKER[2]]}>
          <ringGeometry args={[0.46, 0.5, 48]} />
          <meshBasicMaterial color={INK} transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => void (waves.current[i] = el)} rotation-x={-Math.PI / 2} position={[SPEAKER[0], 0.006, SPEAKER[2]]}>
          <ringGeometry args={[0.988, 1, 128]} />
          <meshBasicMaterial color={INK} transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      <Pill ref={said} text="Gate change · AZ 133 Rome → C11" height={0.4} position={[SPEAKER[0], SPEAKER[1] + 0.75, SPEAKER[2]]} />

      <instancedMesh ref={grey} args={[undefined, undefined, 16]} frustumCulled={false}>
        <ringGeometry args={[0.4, 0.46, 40]} />
        <meshBasicMaterial color={INK} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </instancedMesh>
      {NOT_MINE.map((text, j) => (
        <Pill key={text} text={text} height={0.32} ref={(el) => void (nots.current[j] = el)} />
      ))}

      <Figures section={S} max={14} frame={frame} />
      {actors.map((a, i) => (
        <group key={THREE_OF_US[i].name}>
          <primitive object={a.root} />
          <mesh ref={(el) => void (blue.current[i] = el)} rotation-x={-Math.PI / 2} position={[THREE_OF_US[i].x, 0.01, THREE_OF_US[i].z]}>
            <ringGeometry args={[0.52, 0.6, 56]} />
            <meshBasicMaterial color={BLUE} transparent opacity={0} depthWrite={false} toneMapped={false} />
          </mesh>
          <EarPulse section={S} actor={a} level={() => st.current.w} size={0.26} />
          <Pill text={THREE_OF_US[i].tag} bg={BLUE} height={0.36} ref={(el) => void (tags.current[i] = el)} />
        </group>
      ))}
    </>
  );
}

const FIT: Fit = { width: 10.6, target: [0.1, 1.3, 0], pitch: 0.42, yaw: 0.26 };

export function OnlyScene() {
  return (
    <Stage section={S} fit={FIT}>
      <Room />
    </Stage>
  );
}
