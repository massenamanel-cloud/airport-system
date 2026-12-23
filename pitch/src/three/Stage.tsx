import { Suspense, createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { Canvas, useFrame, type RootState } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { sections, view } from '../lib/engine';
import { CROWD, PARTS, type Actor, type Pose, crowdUrl, rigOf, stride, writeFigure } from './people';

/**
 * A small 3D stage inside a card: its own canvas, drawn only while its
 * slide is on screen, with a camera that frames a given width of floor
 * whatever shape the card has.
 */
export type Fit = { width: number; target: [number, number, number]; pitch: number; yaw?: number; fov?: number };

/**
 * A stage draws its first frames straight after loading, off screen, so the
 * shaders are compiled long before the slide arrives (no stutter on arrival).
 */
const WARM = 4;
const StageCtx = createContext<{ frames: number; when?: () => boolean }>({ frames: WARM });

/** runs every frame, but only while the slide is visible */
export function useLive(section: string, fn: (state: RootState) => void) {
  const ctx = useContext(StageCtx);
  useFrame((state) => {
    if ((sections[section]?.inView && (!ctx.when || ctx.when())) || ctx.frames < WARM) fn(state);
  });
}

function Warm() {
  const ctx = useContext(StageCtx);
  useFrame(() => {
    if (ctx.frames < WARM) ctx.frames++;
  }, 2);
  return null;
}

function Render({ section, fit }: { section: string; fit: Fit }) {
  const target = useMemo(() => new THREE.Vector3(...fit.target), [fit]);
  const ctx = useContext(StageCtx);
  useFrame((state) => {
    const on = sections[section]?.inView && (!ctx.when || ctx.when());
    if (!(on || ctx.frames < WARM) || state.size.width < 2 || state.size.height < 2) return;
    const cam = state.camera as THREE.PerspectiveCamera;
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const d = fit.width / (2 * half * (state.size.width / state.size.height));
    const yaw = fit.yaw ?? 0;
    cam.quaternion.identity();
    cam.position.set(target.x + Math.sin(yaw) * Math.cos(fit.pitch) * d, target.y + Math.sin(fit.pitch) * d, target.z + Math.cos(yaw) * Math.cos(fit.pitch) * d);
    cam.lookAt(target);
    state.gl.render(state.scene, cam);
  }, 1);
  return null;
}

/** the same soft studio the device is photographed in */
export function Studio({ shadow = 0.2, reach = 8 }: { shadow?: number; reach?: number }) {
  return (
    <>
      <Environment resolution={256} frames={1}>
        <mesh scale={50}>
          <sphereGeometry args={[1, 24, 24]} />
          <meshBasicMaterial color="#b4b2ac" side={THREE.BackSide} />
        </mesh>
        <Lightformer form="rect" intensity={4.2} color="#ffffff" position={[0, 9, 2]} rotation-x={Math.PI / 2} scale={[14, 10, 1]} />
        <Lightformer form="rect" intensity={2.4} color="#ffffff" position={[-9, 2, 4]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={2.0} color="#eef3ff" position={[9, 1, -2]} rotation-y={-Math.PI / 2} scale={[12, 2.2, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#fff4e6" position={[0, -8, 0]} rotation-x={-Math.PI / 2} scale={[16, 16, 1]} />
      </Environment>
      <directionalLight position={[-5, 11, 6]} intensity={1.25} color="#fff6ea" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}>
        <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 1, 40]} />
      </directionalLight>
      {/* the floor only shows the shadows that fall on it */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.003} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <shadowMaterial transparent opacity={shadow} />
      </mesh>
    </>
  );
}

export function Stage({ section, fit, when, children }: { section: string; fit: Fit; when?: () => boolean; children: ReactNode }) {
  const ctx = useMemo(() => ({ frames: 0, when }), [when]);
  return (
    <Canvas
      shadows="percentage"
      frameloop="never"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: fit.fov ?? 28, near: 0.2, far: 120 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.setClearColor(0x000000, 0);
      }}
    >
      <StageCtx.Provider value={ctx}>
        <Studio />
        <Suspense fallback={null}>
          {children}
          <Warm />
        </Suspense>
        <Render section={section} fit={fit} />
      </StageCtx.Provider>
    </Canvas>
  );
}

/** a looping story clock: seconds into the loop, and whether it just started over */
export function useLoop(length: number) {
  const last = useRef(0);
  return () => {
    const t = view.t % length;
    const again = t < last.current;
    last.current = t;
    return { t, again };
  };
}

/* ── labels that live in the scene ─────────────────────────────────── */
function pillTexture(text: string, bg: string, fg: string) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  const font = "600 46px 'Geist Variable', 'Helvetica Neue', Arial, sans-serif";
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 68;
  c.width = w;
  c.height = 92;
  g.font = font;
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(0, 0, w, 92, 46);
  g.fill();
  g.fillStyle = fg;
  g.textBaseline = 'middle';
  g.fillText(text, 34, 49);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, aspect: w / 92 };
}

/** a rounded label that always faces the camera; `height` in metres */
export function Pill({ text, bg = '#0b0b0c', fg = '#ffffff', height = 0.34, ref, position }: { text: string; bg?: string; fg?: string; height?: number; ref?: Ref<THREE.Sprite>; position?: [number, number, number] }) {
  const [pill, setPill] = useState<ReturnType<typeof pillTexture> | null>(null);
  useEffect(() => {
    let live = true;
    document.fonts.ready.then(() => live && setPill(pillTexture(text, bg, fg)));
    return () => {
      live = false;
    };
  }, [text, bg, fg]);
  // drawn only once its text exists (a material that gains a texture later would stay blank)
  if (!pill) return null;
  return (
    <sprite ref={ref} position={position} scale={[height * pill.aspect, height, 1]} renderOrder={10}>
      <spriteMaterial map={pill.tex} transparent depthTest={false} toneMapped={false} />
    </sprite>
  );
}

/** the device speaking: a ring that pulses out of an actor's ear */
export function EarPulse({ section, actor, level, color = '#1f4fff', size = 0.22 }: { section: string; actor: Actor; level: () => number; color?: string; size?: number }) {
  const ring = useRef<THREE.Mesh>(null!);
  const ear = useMemo(() => new THREE.Vector3(), []);
  useLive(section, (state) => {
    if (!actor.device) return;
    const k = level();
    actor.device.getWorldPosition(ear);
    ring.current.position.copy(ear);
    ring.current.quaternion.copy(state.camera.quaternion);
    const beat = (view.t * 0.95) % 1;
    ring.current.scale.setScalar(0.05 + beat * size);
    (ring.current.material as THREE.MeshBasicMaterial).opacity = k * (1 - beat) * 0.9;
  });
  return (
    <mesh ref={ring} renderOrder={6}>
      <ringGeometry args={[0.84, 1, 40]} />
      <meshBasicMaterial color={color} transparent opacity={0} depthTest={false} />
    </mesh>
  );
}

/* ── a handful of crowd figures, placed every frame ────────────────── */
export type Emit = (type: number, x: number, z: number, heading: number, phi: number, amount: number, tone: string, tweak?: (pose: Pose) => void) => void;

export function Figures({ section, max, frame }: { section: string; max: number; frame: (emit: Emit) => void }) {
  const models = useGLTF(CROWD.map(crowdUrl), false, false);
  const rigs = useMemo(() => models.map((g) => rigOf(g.scene, true)), [models]);
  const meshes = useRef<THREE.InstancedMesh[][]>(CROWD.map(() => []));
  const material = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.72 }), []);
  const tools = useMemo(
    () => ({
      base: new THREE.Matrix4(),
      out: new THREE.Matrix4(),
      q: new THREE.Quaternion(),
      up: new THREE.Vector3(0, 1, 0),
      flat: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
      v: new THREE.Vector3(),
      s: new THREE.Vector3(1, 1, 1),
      c: new THREE.Color(),
      pose: { armL: 0, elbowL: 0, armR: 0, elbowR: 0, legL: 0, kneeL: 0, legR: 0, kneeR: 0 } as Pose,
      counts: CROWD.map(() => 0),
    }),
    [],
  );

  useLayoutEffect(() => {
    const white = new THREE.Color('#ffffff');
    meshes.current.flat().forEach((mesh) => {
      for (let i = 0; i < max; i++) mesh.setColorAt(i, white);
      mesh.count = 0;
    });
  }, [max]);

  useLive(section, () => {
    const { base, q, up, v, s, c, pose, counts } = tools;
    counts.fill(0);
    const emit: Emit = (type, x, z, heading, phi, amount, tone, tweak) => {
      const slot = counts[type]++;
      stride(phi, amount, pose);
      tweak?.(pose);
      q.setFromAxisAngle(up, heading);
      base.compose(v.set(x, Math.abs(Math.cos(phi)) * 0.03 * amount, z), q, s.setScalar(1));
      writeFigure(meshes.current[type], rigs[type], slot, base, pose);
      c.set(tone);
      for (const mesh of meshes.current[type]) mesh.setColorAt(slot, c);
    };
    frame(emit);
    meshes.current.forEach((list, t) =>
      list.forEach((mesh) => {
        mesh.count = counts[t];
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
      }),
    );
  });

  return (
    <>
      {CROWD.map((name, t) =>
        PARTS.map((part, p) => (
          <instancedMesh
            key={name + part}
            ref={(mesh) => {
              if (mesh) meshes.current[t][p] = mesh;
            }}
            args={[rigs[t].geo[p], material, max]}
            frustumCulled={false}
            castShadow
          />
        )),
      )}
    </>
  );
}
