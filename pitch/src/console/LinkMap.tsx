import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Pill, Studio } from '../three/Stage';
import { GATES, HALL, PIERS, PLACES, SECURITY, type Gate } from './world';

/**
 * The terminal as a live model: the building, the gates with their
 * aircraft, and every connected passenger where they are right now.
 * Whoever an announcement reaches lights up blue; whoever a problem
 * concerns lights up orange.
 */
export type MapLive = {
  people: () => { id: string; x: number; y: number }[];
  hit: Set<string>;
  warn: Set<string>;
  alarm: boolean;
};

const K = 0.022;
const X = (x: number) => (x - 500) * K;
const Z = (y: number) => (y - 320) * K;
const FLOOR = 0.1;
const BLUE = '#1f4fff';
const ORANGE = '#ff6a2b';
const IDLE = '#8d8676';

type Rect = { x0: number; x1: number; y0: number; y1: number };
export function zoneRect(zone: string): Rect | null {
  const pl = PLACES.find((p) => p.name === zone);
  if (pl) return { x0: pl.x, x1: pl.x + pl.w, y0: pl.y, y1: pl.y + pl.h };
  if (zone === 'Security') return SECURITY;
  if (zone === 'Concourse') return HALL;
  return null;
}

function Slab({ r, h = FLOOR, y = 0, color = '#ffffff', opacity = 1 }: { r: Rect; h?: number; y?: number; color?: string; opacity?: number }) {
  return (
    <mesh position={[X((r.x0 + r.x1) / 2), y + h / 2, Z((r.y0 + r.y1) / 2)]} receiveShadow castShadow={opacity === 1 && h > 0.15}>
      <boxGeometry args={[(r.x1 - r.x0) * K, h, (r.y1 - r.y0) * K]} />
      <meshStandardMaterial color={color} roughness={0.9} transparent={opacity < 1} opacity={opacity} depthWrite={opacity === 1} />
    </mesh>
  );
}

function Building() {
  const walls = useMemo(() => {
    const list: [number, number, number, number][] = [];
    let x = HALL.x0;
    for (const p of PIERS) {
      list.push([x, HALL.y0, p.x0, HALL.y0]);
      x = p.x1;
      list.push([p.x0, p.y0, p.x0, p.y1], [p.x1, p.y0, p.x1, p.y1], [p.x0, p.y0, p.x1, p.y0]);
    }
    list.push([x, HALL.y0, HALL.x1, HALL.y0]);
    list.push([HALL.x0, HALL.y1, SECURITY.x0, HALL.y1], [SECURITY.x1, HALL.y1, HALL.x1, HALL.y1]);
    list.push([HALL.x0, HALL.y0, HALL.x0, HALL.y1], [HALL.x1, HALL.y0, HALL.x1, HALL.y1]);
    list.push([SECURITY.x0, HALL.y1, SECURITY.x0, SECURITY.y1], [SECURITY.x1, HALL.y1, SECURITY.x1, SECURITY.y1], [SECURITY.x0, SECURITY.y1, SECURITY.x1, SECURITY.y1]);
    return list;
  }, []);
  return (
    <>
      <Slab r={HALL} />
      {PIERS.map((p) => (
        <Slab key={p.id} r={p} />
      ))}
      <Slab r={SECURITY} color="#f4f2ec" />
      {walls.map(([x0, y0, x1, y1], i) => {
        const len = Math.hypot(x1 - x0, y1 - y0) * K;
        return (
          <mesh key={i} position={[X((x0 + x1) / 2), FLOOR + 0.2, Z((y0 + y1) / 2)]} rotation-y={x0 === x1 ? Math.PI / 2 : 0}>
            <boxGeometry args={[len + 0.05, 0.4, 0.05]} />
            <meshStandardMaterial color="#aab6d3" roughness={0.2} transparent opacity={0.55} depthWrite={false} />
          </mesh>
        );
      })}
      {PLACES.map((pl) => (
        <group key={pl.name}>
          <Slab r={{ x0: pl.x + 6, x1: pl.x + pl.w - 6, y0: pl.y + 4, y1: pl.y + pl.h - 4 }} h={0.22} y={FLOOR} color="#e2dccd" />
          <Pill text={pl.name} bg="#ffffff" fg="#0b0b0c" height={0.3} position={[X(pl.x + pl.w / 2), 0.95, Z(pl.y + pl.h / 2)]} />
        </group>
      ))}
      <Pill text="Security" bg="#ffffff" fg="#0b0b0c" height={0.3} position={[X(500), 0.95, Z(SECURITY.y1 - 16)]} />
    </>
  );
}

/** which way is "outside" at a gate */
const out = (g: Gate): [number, number] => (g.side === 'left' ? [-1, 0] : g.side === 'right' ? [1, 0] : [0, 1]);

function Aircraft({ gate }: { gate: Gate }) {
  const [ox, oz] = out(gate);
  // built with the nose towards -X, then turned to face the building
  const turn = gate.side === 'left' ? Math.PI : gate.side === 'right' ? 0 : -Math.PI / 2;
  return (
    <group position={[X(gate.x) + ox * 1.55, 0.36, Z(gate.y) + oz * 1.55]} rotation-y={turn}>
      <mesh rotation-z={Math.PI / 2} castShadow>
        <capsuleGeometry args={[0.15, 1.35, 4, 12]} />
        <meshStandardMaterial color="#ffffff" roughness={0.45} />
      </mesh>
      <mesh position={[0.12, -0.03, 0]} castShadow>
        <boxGeometry args={[0.4, 0.035, 1.75]} />
        <meshStandardMaterial color="#f4f2ec" roughness={0.5} />
      </mesh>
      <mesh position={[0.72, 0.02, 0]} castShadow>
        <boxGeometry args={[0.2, 0.03, 0.62]} />
        <meshStandardMaterial color="#f4f2ec" roughness={0.5} />
      </mesh>
      <mesh position={[0.72, 0.2, 0]} castShadow>
        <boxGeometry args={[0.26, 0.34, 0.03]} />
        <meshStandardMaterial color={BLUE} roughness={0.5} />
      </mesh>
    </group>
  );
}

function Gates({ inUse, focus }: { inUse: string[]; focus: string[] }) {
  return (
    <>
      {GATES.map((g) => {
        const [ox, oz] = out(g);
        const used = inUse.includes(g.id);
        const hot = focus.includes(g.id);
        return (
          <group key={g.id}>
            <mesh position={[X(g.x) + ox * 0.22, FLOOR + 0.2, Z(g.y) + oz * 0.22]} castShadow>
              <boxGeometry args={[0.36, 0.4, 0.36]} />
              <meshStandardMaterial color={hot ? BLUE : used ? '#0b0b0c' : '#d6d0c2'} roughness={0.6} />
            </mesh>
            <Pill key={`${hot}${used}`} text={g.id} bg={hot ? BLUE : used ? '#0b0b0c' : '#bdb8ac'} height={hot ? 0.44 : 0.32} position={[X(g.x) + ox * 0.22, hot ? 1.25 : 1.05, Z(g.y) + oz * 0.22]} />
            {used && <Aircraft gate={g} />}
          </group>
        );
      })}
    </>
  );
}

function People({ live, count }: { live: RefObject<MapLive>; count: number }) {
  const body = useRef<THREE.InstancedMesh>(null!);
  const rings = useRef<THREE.InstancedMesh>(null!);
  const states = useMemo(() => new Int8Array(count).fill(-1), [count]);
  const geo = useMemo(() => {
    const g = new THREE.CapsuleGeometry(0.085, 0.24, 4, 10);
    g.translate(0, 0.205, 0);
    return g;
  }, []);
  const tools = useMemo(
    () => ({
      m: new THREE.Matrix4(),
      v: new THREE.Vector3(),
      s: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      flat: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
      colors: [new THREE.Color(IDLE), new THREE.Color(BLUE), new THREE.Color(ORANGE)],
    }),
    [],
  );
  useLayoutEffect(() => {
    for (let i = 0; i < count; i++) {
      body.current.setColorAt(i, tools.colors[0]);
      rings.current.setColorAt(i, tools.colors[1]);
    }
  }, [count, tools]);

  useFrame((state) => {
    const L = live.current;
    if (!L) return;
    const { m, v, s, q, flat, colors } = tools;
    const list = L.people();
    const t = state.clock.elapsedTime;
    let r = 0;
    let recolour = false;
    for (let i = 0; i < Math.min(count, list.length); i++) {
      const p = list[i];
      const st = L.alarm ? 2 : L.hit.has(p.id) ? 1 : L.warn.has(p.id) ? 2 : 0;
      const x = X(p.x);
      const z = Z(p.y);
      body.current.setMatrixAt(i, m.compose(v.set(x, FLOOR, z), q, s.setScalar(st ? 1.5 : 1)));
      if (states[i] !== st) {
        states[i] = st;
        body.current.setColorAt(i, colors[st]);
        recolour = true;
      }
      if (st) {
        rings.current.setMatrixAt(r, m.compose(v.set(x, FLOOR + 0.012, z), flat, s.setScalar(1 + Math.sin(t * 4 + i) * 0.22)));
        rings.current.setColorAt(r, colors[st]);
        r++;
      }
    }
    body.current.instanceMatrix.needsUpdate = true;
    if (recolour) body.current.instanceColor!.needsUpdate = true;
    rings.current.count = r;
    rings.current.instanceMatrix.needsUpdate = true;
    rings.current.instanceColor!.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={body} args={[geo, undefined, count]} frustumCulled={false} castShadow>
        <meshStandardMaterial roughness={0.6} />
      </instancedMesh>
      <instancedMesh ref={rings} args={[undefined, undefined, count]} frustumCulled={false}>
        <ringGeometry args={[0.19, 0.26, 28]} />
        <meshBasicMaterial transparent opacity={0.85} depthWrite={false} toneMapped={false} />
      </instancedMesh>
    </>
  );
}

function Zone({ zone }: { zone: string | null }) {
  const mesh = useRef<THREE.Mesh>(null!);
  const r = zone ? zoneRect(zone) : null;
  useFrame((state) => {
    if (mesh.current) (mesh.current.material as THREE.MeshBasicMaterial).opacity = 0.2 + Math.sin(state.clock.elapsedTime * 3) * 0.08;
  });
  if (!r) return null;
  return (
    <mesh ref={mesh} position={[X((r.x0 + r.x1) / 2), FLOOR + 0.3, Z((r.y0 + r.y1) / 2)]}>
      <boxGeometry args={[(r.x1 - r.x0) * K, 0.6, (r.y1 - r.y0) * K]} />
      <meshBasicMaterial color={ORANGE} transparent opacity={0.2} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

export function Map3D({ live, count, inUse, focus, zone }: { live: RefObject<MapLive>; count: number; inUse: string[]; focus: string[]; zone: string | null }) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: 30, near: 0.5, far: 120, position: [0, 15.2, 13.6] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.setClearColor(0x000000, 0);
      }}
    >
      <Studio shadow={0.16} reach={15} />
      {/* the apron the building stands on */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, -0.3]} receiveShadow>
        <planeGeometry args={[60, 40]} />
        <meshStandardMaterial color="#e3e1da" roughness={1} />
      </mesh>
      <Building />
      <Gates inUse={inUse} focus={focus} />
      <Zone zone={zone} />
      <People live={live} count={count} />
      <OrbitControls makeDefault enablePan={false} enableDamping minDistance={8} maxDistance={32} minPolarAngle={0.3} maxPolarAngle={1.22} target={[0, 0, -0.5]} />
    </Canvas>
  );
}
