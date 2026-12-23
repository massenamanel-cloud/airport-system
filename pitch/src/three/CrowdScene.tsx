import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { sections, smoother, view } from '../lib/engine';
import { intro } from '../lib/fx';
import { CROWD, PARTS, type Pose, crowdUrl, makePerson, mergedOf, personUrl, propUrl, rigOf, stride, writeFigure } from './people';

/**
 * The opening picture: a terminal seen from above. A few hundred travellers
 * in white and beige walk through it, and one of them is red. The camera
 * starts as a bird and ends standing next to that one person.
 */

const N = 240;
const HALF_X = 38;
const HALF_Z = 23;
const TONES = ['#ffffff', '#f6f1e7', '#ece4d4', '#e2d8c5', '#d8ccb6', '#f1ece2', '#faf7f0'];
const RED = '#e5484d';
const WARM = '#e9e4da';

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

type Walker = { type: number; slot: number; x: number; z: number; dx: number; dz: number; amp: number; speed: number; phase: number; h: number; bag: boolean; phone: boolean; tone: string };

function People() {
  const models = useGLTF(CROWD.map(crowdUrl), false, false);
  const bagModel = useGLTF(propUrl('Suitcase'), false, false);
  const rigs = useMemo(() => models.map((g) => rigOf(g.scene)), [models]);
  const bagGeo = useMemo(() => mergedOf(bagModel.scene), [bagModel]);
  const meshes = useRef<THREE.InstancedMesh[][]>(CROWD.map(() => []));
  const bags = useRef<THREE.InstancedMesh>(null!);
  const shadows = useRef<THREE.InstancedMesh>(null!);

  const { walkers, counts } = useMemo(() => {
    const r = rng(42);
    const counts = CROWD.map(() => 0);
    const walkers: Walker[] = [];
    while (walkers.length < N) {
      const x = (r() * 2 - 1) * HALF_X;
      const z = (r() * 2 - 1) * HALF_Z;
      if (Math.hypot(x, z) < 3.2) continue; // a little room around the one in red
      if (x > -3.4 && x < 1.2 && z > -11 && z < 0) continue; // and a clear view behind them
      const a = r() * Math.PI * 2;
      const still = r() < 0.28;
      const pick = r();
      const type = pick < 0.09 ? 4 : Math.floor(((pick - 0.09) / 0.91) * 4);
      walkers.push({
        type,
        slot: counts[type]++,
        x,
        z,
        dx: Math.cos(a),
        dz: Math.sin(a),
        amp: still ? 0 : 2 + r() * 7,
        speed: 0.1 + r() * 0.16,
        phase: r() * 6.28,
        h: 0.94 + r() * 0.1,
        bag: !still && type !== 4 && type !== 1 && r() < 0.42,
        phone: still && r() < 0.5,
        tone: TONES[Math.floor(r() * TONES.length)],
      });
    }
    return { walkers, counts };
  }, []);

  useLayoutEffect(() => {
    const c = new THREE.Color();
    for (const w of walkers) {
      c.set(w.tone);
      for (const mesh of meshes.current[w.type]) mesh.setColorAt(w.slot, c);
    }
    meshes.current.flat().forEach((mesh) => (mesh.instanceColor!.needsUpdate = true));
  }, [walkers]);

  const material = useMemo(() => new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.86 }), []);
  const base = useMemo(() => new THREE.Matrix4(), []);
  const local = useMemo(() => new THREE.Matrix4(), []);
  const out = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const flat = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const s = useMemo(() => new THREE.Vector3(), []);
  const pose = useMemo<Pose>(() => ({ armL: 0, elbowL: 0, armR: 0, elbowR: 0, legL: 0, kneeL: 0, legR: 0, kneeR: 0 }), []);

  useFrame(() => {
    if (!sections.intro?.inView) return;
    const t = view.t;
    let b = 0;
    for (let i = 0; i < walkers.length; i++) {
      const w = walkers[i];
      const arg = t * w.speed + w.phase;
      const k = Math.sin(arg) * w.amp;
      const dir = Math.cos(arg) >= 0 ? 1 : -1; // walking there, or walking back
      const x = THREE.MathUtils.clamp(w.x + w.dx * k, -HALF_X, HALF_X);
      const z = THREE.MathUtils.clamp(w.z + w.dz * k, -HALF_Z, HALF_Z);
      const moving = w.amp > 0 ? Math.min(1, Math.abs(Math.cos(arg)) * 2.4) : 0;
      // the stride follows the distance covered, so nobody slides
      const phi = (k * dir * 4.3) / (w.h * (w.type === 4 ? 0.68 : 1));
      stride(phi, moving, pose);
      if (w.phone) {
        pose.armR = -0.28; // reading a phone
        pose.elbowR = -1.85;
      } else if (w.amp === 0) {
        pose.armL = Math.sin(t * 0.7 + w.phase) * 0.05; // standing is never quite still
        pose.armR = -pose.armL;
      }
      if (w.bag) {
        pose.armR = 0.4; // pulling a suitcase
        pose.elbowR = -0.05;
      }
      const bob = Math.abs(Math.cos(phi)) * 0.035 * moving;

      q.setFromAxisAngle(up, Math.atan2(w.dx * dir, w.dz * dir));
      base.compose(v.set(x, bob * w.h, z), q, s.setScalar(w.h));
      writeFigure(meshes.current[w.type], rigs[w.type], w.slot, base, pose);
      if (w.bag) {
        base.compose(v.set(x, 0, z), q, s.setScalar(1));
        bags.current.setMatrixAt(b++, out.multiplyMatrices(base, local.makeTranslation(-0.3, 0, -0.42)));
      }
      const size = w.type === 4 ? 0.7 : 1;
      out.compose(v.set(x + 0.14, 0.012, z + 0.1), flat, s.setScalar(size));
      shadows.current.setMatrixAt(i, out);
    }
    meshes.current.flat().forEach((mesh) => (mesh.instanceMatrix.needsUpdate = true));
    shadows.current.instanceMatrix.needsUpdate = true;
    bags.current.count = b;
    bags.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={shadows} args={[undefined, undefined, N]} frustumCulled={false}>
        <circleGeometry args={[0.44, 14]} />
        <meshBasicMaterial color="#1b1a17" transparent opacity={0.1} depthWrite={false} />
      </instancedMesh>
      {CROWD.map((name, t) =>
        PARTS.map((part, p) => (
          <instancedMesh
            key={name + part}
            ref={(mesh) => {
              if (mesh) meshes.current[t][p] = mesh;
            }}
            args={[rigs[t].geo[p], material, counts[t]]}
            frustumCulled={false}
          />
        )),
      )}
      <instancedMesh ref={bags} args={[bagGeo, undefined, N]} frustumCulled={false}>
        <meshStandardMaterial color="#d6cdbb" flatShading roughness={0.8} />
      </instancedMesh>
    </>
  );
}

/** the one in red: a real character, standing, breathing */
function Hero() {
  const gltf = useGLTF(personUrl('Sarah'), false, false);
  // the opening shows a terminal before Aside: no device in the ear yet
  const person = useMemo(() => makePerson(gltf.scene, gltf.animations, RED, null), [gltf]);
  useEffect(() => {
    person.actions.Idle?.play();
  }, [person]);
  useFrame(() => {
    if (!sections.intro?.inView) return;
    person.mixer.update(view.dt);
    person.root.rotation.y = 0.36 + Math.sin(view.t * 0.5) * 0.1;
  });
  return (
    <>
      <primitive object={person.root} />
      <mesh rotation-x={-Math.PI / 2} position={[0.14, 0.012, 0.1]}>
        <circleGeometry args={[0.46, 20]} />
        <meshBasicMaterial color="#1b1a17" transparent opacity={0.14} depthWrite={false} />
      </mesh>
    </>
  );
}

export function departures() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#101216';
  g.fillRect(0, 0, 1024, 512);
  g.font = '600 34px ui-monospace, Menlo, monospace';
  g.fillStyle = '#ffffff';
  g.fillText('DEPARTURES', 44, 66);
  g.fillStyle = '#8b8f98';
  g.textAlign = 'right';
  g.fillText('14:05', 980, 66);
  g.textAlign = 'left';
  const rows = [
    ['14:20', 'ROME', 'AZ133', 'C11', 'GATE CHANGE'],
    ['14:35', 'VIENNA', 'OS455', 'B12', 'BOARDING'],
    ['14:50', 'LONDON', 'BA701', 'A04', 'ON TIME'],
    ['15:05', 'PARIS', 'AF1139', 'B07', 'DELAYED'],
    ['15:10', 'ZURICH', 'LX1583', 'C02', 'ON TIME'],
    ['15:25', 'MADRID', 'IB3121', 'A11', 'ON TIME'],
    ['15:40', 'BERLIN', 'LH1203', 'B03', 'ON TIME'],
  ];
  g.font = '500 30px ui-monospace, Menlo, monospace';
  rows.forEach((row, i) => {
    const y = 132 + i * 54;
    g.fillStyle = i % 2 ? '#101216' : '#181b21';
    g.fillRect(28, y - 36, 968, 50);
    g.fillStyle = '#e8e9ec';
    g.fillText(row[0], 44, y);
    g.fillText(row[1], 190, y);
    g.fillStyle = '#8b8f98';
    g.fillText(row[2], 420, y);
    g.fillStyle = '#e8e9ec';
    g.fillText(row[3], 600, y);
    g.fillStyle = row[4] === 'ON TIME' ? '#8b8f98' : row[4] === 'BOARDING' ? '#7f9bff' : '#ffb454';
    g.fillText(row[4], 720, y);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** benches, desks, boards and columns: enough to read as a terminal */
function Terminal() {
  const [bench, gate, info, board] = useGLTF(['Bench', 'GateDesk', 'InfoDesk', 'DeparturesBoard'].map(propUrl), false, false);
  const benchGeo = useMemo(() => mergedOf(bench.scene), [bench]);
  const gateGeo = useMemo(() => mergedOf(gate.scene), [gate]);
  const infoGeo = useMemo(() => mergedOf(info.scene), [info]);
  const standGeo = useMemo(() => mergedOf(board.scene, 'Stand'), [board]);
  const panelGeo = useMemo(() => mergedOf(board.scene, 'Panel'), [board]);
  const screen = useMemo(departures, []);
  const benches = useRef<THREE.InstancedMesh>(null!);
  const gates = useRef<THREE.InstancedMesh>(null!);

  // rows of seats in front of each gate, back to back
  const seats = useMemo(() => {
    const list: [number, number, number][] = [];
    for (const [zRow, turn] of [[-19.4, Math.PI], [-18.2, 0], [18.2, Math.PI], [19.4, 0]] as const) {
      for (const cx of [-28, -14, 0, 14, 28]) for (let i = 0; i < 4; i++) list.push([cx - 3.15 + i * 2.1, zRow, turn]);
    }
    return list;
  }, []);
  const desks = useMemo(() => [-28, -14, 0, 14, 28].flatMap((x) => [[x + 5.6, -HALF_Z - 0.4, 0], [x + 5.6, HALF_Z + 0.4, Math.PI]] as [number, number, number][]), []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const one = new THREE.Vector3(1, 1, 1);
    seats.forEach(([x, z, turn], i) => benches.current.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, turn), one)));
    desks.forEach(([x, z, turn], i) => gates.current.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, turn), one)));
    benches.current.instanceMatrix.needsUpdate = true;
    gates.current.instanceMatrix.needsUpdate = true;
  }, [seats, desks]);

  const boards: [number, number, number][] = [
    [-6.4, -10, 0.34],
    [19, -9.5, -0.2],
    [-19, 9.5, Math.PI + 0.2],
  ];

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02}>
        <planeGeometry args={[400, 400]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[HALF_X * 2 + 4, HALF_Z * 2 + 4]} />
        <meshStandardMaterial color="#f5f3ee" roughness={1} />
      </mesh>
      {[-8, 8].map((z) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[0, 0.006, z]}>
          <planeGeometry args={[HALF_X * 2, 0.12]} />
          <meshBasicMaterial color="#e3dfd6" />
        </mesh>
      ))}
      <instancedMesh ref={benches} args={[benchGeo, undefined, seats.length]} frustumCulled={false}>
        <meshStandardMaterial color={WARM} flatShading roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={gates} args={[gateGeo, undefined, desks.length]} frustumCulled={false}>
        <meshStandardMaterial color={WARM} flatShading roughness={0.9} />
      </instancedMesh>
      {[-33.5, 33.5].flatMap((x) => [-5, 5].map((z) => [x, z])).map(([x, z]) => (
        <mesh key={`${x}${z}`} geometry={infoGeo} position={[x, 0, z]} rotation-y={x < 0 ? Math.PI / 2 : -Math.PI / 2}>
          <meshStandardMaterial color={WARM} flatShading roughness={0.9} />
        </mesh>
      ))}
      {boards.map(([x, z, turn]) => (
        <group key={`${x}${z}`} position={[x, 0, z]} rotation-y={turn}>
          <mesh geometry={standGeo}>
            <meshStandardMaterial color={WARM} flatShading roughness={0.9} />
          </mesh>
          <mesh geometry={panelGeo}>
            <meshStandardMaterial color="#1a1c21" flatShading roughness={0.6} />
          </mesh>
          <mesh position={[0, 1.74, 0.079]}>
            <planeGeometry args={[2.52, 1.26]} />
            <meshBasicMaterial map={screen} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {[-21, -7, 7, 21].flatMap((x) => [-12.5, 12.5].map((z) => [x, z])).map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 2, z]}>
          <cylinderGeometry args={[0.5, 0.5, 4, 10]} />
          <meshStandardMaterial color="#ebe7df" flatShading roughness={0.9} />
        </mesh>
      ))}
      {[-HALF_Z - 2, HALF_Z + 2].flatMap((z) => [-28, -14, 0, 14, 28].map((x) => [x, z])).map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 1.5, z]}>
          <boxGeometry args={[9, 3, 0.5]} />
          <meshStandardMaterial color="#efece5" flatShading roughness={0.9} />
        </mesh>
      ))}
      <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
        <ringGeometry args={[0.95, 1.03, 48]} />
        <meshBasicMaterial color={RED} transparent opacity={0.55} />
      </mesh>
    </>
  );
}

function Rig() {
  const look = useMemo(() => new THREE.Vector3(), []);
  useFrame((state) => {
    const s = sections.intro;
    if (!s || !s.inView) return;
    if (state.size.width < 2 || state.size.height < 2) return; // not laid out yet
    const z = smoother(intro.zoom);
    const cam = state.camera as THREE.PerspectiveCamera;
    const aspect = state.size.width / state.size.height;
    const wide = Math.max(1, 1.55 / aspect); // keep the whole hall in view on narrower screens
    cam.quaternion.identity(); // one bad frame must never stick
    cam.position.set(THREE.MathUtils.lerp(0, 2.3, z), THREE.MathUtils.lerp(92 * wide, 2.5, z), THREE.MathUtils.lerp(30 * wide, 5.6, z));
    look.set(0, THREE.MathUtils.lerp(0, 1.02, z), THREE.MathUtils.lerp(-1.5, 0, z));
    cam.lookAt(look);
    state.gl.render(state.scene, cam);
  }, 1);
  return null;
}

export function CrowdScene() {
  return (
    <Canvas frameloop="never" dpr={[1, 2]} gl={{ antialias: true, alpha: false }} camera={{ fov: 30, near: 0.5, far: 400, position: [0, 92, 30] }} onCreated={({ gl }) => gl.setClearColor('#ffffff')}>
      <hemisphereLight args={['#ffffff', '#d9d4c8', 1.15]} />
      <directionalLight position={[-18, 40, 14]} intensity={1.5} color="#fff8ee" />
      <Suspense fallback={null}>
        <Terminal />
        <People />
        <Hero />
      </Suspense>
      <Rig />
    </Canvas>
  );
}

[...CROWD.map(crowdUrl), ...['Suitcase', 'Bench', 'GateDesk', 'InfoDesk', 'DeparturesBoard'].map(propUrl), personUrl('Sarah')].forEach((u) => useGLTF.preload(u, false, false));
