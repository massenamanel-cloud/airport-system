import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { sections, view } from '../lib/engine';
import { makePerson, personUrl } from './people';
import { Studio } from './Stage';

/**
 * Sarah, Max and Sofia up close, each with Aside in the left ear.
 * Whoever is being spoken to steps forward, the device lights up
 * and the hand goes to the ear.
 */
export const trio = { active: -1 };
const DIST = 5;
const STEP = 0.36;
const BLUE = '#1f4fff';
const PEOPLE = [
  { name: 'Sarah', color: '#ebe3d4' },
  { name: 'Max', color: '#f5f1e9' },
  { name: 'Sofia', color: '#decfb8' },
];
const forward = [0, 0, 0];
// the first frames are drawn straight after loading, so nothing stutters when the slide arrives
const warm = { frames: 0 };
const live = () => sections.personal?.inView || warm.frames < 12;

function Person({ i }: { i: number }) {
  const gltf = useGLTF(personUrl(PEOPLE[i].name), false, false);
  const person = useMemo(() => makePerson(gltf.scene, gltf.animations, PEOPLE[i].color, BLUE), [gltf, i]);
  const ring = useRef<THREE.Mesh>(null!);
  const pulse = useRef<THREE.Mesh>(null!);
  const level = useRef(0);
  const was = useRef(false);
  const ear = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    person.actions.Idle?.play();
    const hand = person.actions.HandToEar;
    if (hand) {
      hand.setLoop(THREE.LoopOnce, 1);
      hand.clampWhenFinished = false;
    }
  }, [person]);

  useFrame((state) => {
    if (!live()) return;
    const t = view.t;
    const on = trio.active === i;
    if (on !== was.current) {
      was.current = on;
      const hand = person.actions.HandToEar;
      if (hand) on ? hand.reset().fadeIn(0.25).play() : hand.fadeOut(0.35);
    }
    level.current += ((on ? 1 : 0) - level.current) * (1 - Math.exp(-view.dt * 7));
    const k = level.current;
    forward[i] = k * STEP;
    person.mixer.update(view.dt);
    // half turned, so the ear with the device faces the audience
    person.root.position.z = k * STEP;
    person.root.rotation.y = -0.5 + Math.sin(t * 0.6 + i * 2) * 0.08;

    const device = person.device;
    if (device) {
      (device.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.25 + k * 1.6;
      device.getWorldPosition(ear);
      pulse.current.position.copy(pulse.current.parent!.worldToLocal(ear));
      pulse.current.quaternion.copy(state.camera.quaternion);
      const beat = (t * 0.9 + i * 0.3) % 1;
      pulse.current.scale.setScalar(0.06 + beat * 0.2);
      (pulse.current.material as THREE.MeshBasicMaterial).opacity = k * (1 - beat) * 0.85;
    }
    (ring.current.material as THREE.MeshBasicMaterial).opacity = k * 0.9;
  });

  const small = PEOPLE[i].name === 'Max' ? 0.72 : 1;
  return (
    <>
      <primitive object={person.root} />
      <mesh ref={ring} rotation-x={-Math.PI / 2} position={[0, 0.012, STEP]} scale={small}>
        <ringGeometry args={[0.56, 0.6, 48]} />
        <meshBasicMaterial color={BLUE} transparent opacity={0} />
      </mesh>
      <mesh ref={pulse} renderOrder={5}>
        <ringGeometry args={[0.86, 1, 40]} />
        <meshBasicMaterial color={BLUE} transparent opacity={0} depthTest={false} />
      </mesh>
    </>
  );
}

function Rig({ section }: { section: string }) {
  const group = useRef<THREE.Group>(null!);
  useFrame((state) => {
    const s = sections[section];
    if (!s || !live() || state.size.width < 2) return;
    warm.frames++;
    const cam = state.camera as THREE.PerspectiveCamera;
    const width = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * (state.size.width / state.size.height);
    const dx = width * 0.293; // under the three speech bubbles
    // whoever steps forward stays under their own bubble
    group.current.children.forEach((c, i) => (c.position.x = ((i - 1) * dx * (DIST - forward[i])) / DIST));
    state.gl.render(state.scene, cam);
  }, 1);
  return (
    <group ref={group}>
      {PEOPLE.map((p, i) => (
        <group key={p.name}>
          <Person i={i} />
        </group>
      ))}
    </group>
  );
}

export function TrioScene({ section }: { section: string }) {
  return (
    <Canvas
      shadows="percentage"
      frameloop="never"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: 26, near: 0.5, far: 60, position: [0, 1.25, DIST] }}
      onCreated={({ gl, camera }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.setClearColor(0x000000, 0);
        camera.lookAt(0, 0.74, 0);
      }}
    >
      <Studio shadow={0.2} reach={6} />
      <Suspense fallback={null}>
        <Rig section={section} />
      </Suspense>
    </Canvas>
  );
}

PEOPLE.forEach((p) => useGLTF.preload(personUrl(p.name), false, false));
