import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { view } from '../lib/engine';
import { fx, slots } from '../lib/fx';
import { currentPose, FOCUS, type Pose } from './poses';

const FOV = 17;
const CAM_Z = 10;
const MODEL_H = 0.049; // metres
const WORLD_H = 2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const LED_BLUE = new THREE.Color('#1c50ff');
const slotHome = new WeakMap<HTMLElement, HTMLElement | null>();

function haloTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(150,185,255,.95)');
  grad.addColorStop(0.16, 'rgba(40,95,255,.6)');
  grad.addColorStop(0.45, 'rgba(28,80,255,.16)');
  grad.addColorStop(1, 'rgba(28,80,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Soft studio: one large overhead softbox, two strips, a warm bounce. All local, no HDR download. */
function Studio() {
  return (
    <>
      <Environment resolution={512} frames={1}>
        <mesh scale={50}>
          <sphereGeometry args={[1, 32, 32]} />
          <meshBasicMaterial color="#a3a29e" side={THREE.BackSide} />
        </mesh>
        <Lightformer form="rect" intensity={5.5} color="#ffffff" position={[0, 9, 2]} rotation-x={Math.PI / 2} scale={[14, 10, 1]} />
        <Lightformer form="rect" intensity={3.2} color="#ffffff" position={[-9, 2, 4]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={2.4} color="#f3f6ff" position={[9, 1, -2]} rotation-y={-Math.PI / 2} scale={[12, 2.2, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#ffffff" position={[0, 0, 12]} scale={[16, 8, 1]} rotation-y={Math.PI} />
        <Lightformer form="rect" intensity={0.9} color="#fff4e6" position={[0, -8, 0]} rotation-x={-Math.PI / 2} scale={[16, 16, 1]} />
        <Lightformer form="ring" intensity={2.2} color="#ffffff" position={[5, 5, 8]} scale={3} target={[0, 0, 0]} />
      </Environment>
      <directionalLight color="#fff6ea" intensity={1.7} position={[-3, 5, 4]} />
      <directionalLight color="#eef4ff" intensity={0.8} position={[5, 2, -3]} />
      <directionalLight color="#ffffff" intensity={0.25} position={[1, -3, 3]} />
    </>
  );
}

function Device() {
  const { scene: gltfScene } = useGLTF('/models/aside.glb', false, false);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  const group = useRef<THREE.Group>(null!);
  const rotGroup = useRef<THREE.Group>(null!);
  const offGroup = useRef<THREE.Group>(null!);
  const halo = useRef<THREE.Sprite>(null!);

  const { model, led } = useMemo(() => {
    const model = gltfScene;
    let led: THREE.MeshPhysicalMaterial | null = null;
    model.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const m = (mesh.material as THREE.MeshPhysicalMaterial).clone();
      mesh.material = m;
      switch (mesh.name) {
        case 'Shell':
          // satin ceramic: bright, soft clearcoat, never mirror-like
          m.color.set('#e3d9c9');
          m.roughness = 0.4;
          m.metalness = 0.02;
          m.clearcoat = 0.38;
          m.clearcoatRoughness = 0.3;
          m.envMapIntensity = 1.05;
          break;
        case 'Cushion':
          // soft-touch silicone with a faint velvet sheen
          m.color.set('#77746f');
          m.roughness = 0.82;
          m.metalness = 0;
          m.sheen = 0.6;
          m.sheenRoughness = 0.55;
          m.sheenColor = new THREE.Color('#c8c6c1');
          m.envMapIntensity = 0.7;
          break;
        case 'SpeakerGrille':
          m.color.set('#bdb6ab');
          m.metalness = 0.82;
          m.roughness = 0.34;
          m.envMapIntensity = 1.25;
          break;
        case 'SpeakerRim':
        case 'LEDRing':
          m.color.set('#d6cfc3');
          m.metalness = 0.9;
          m.roughness = 0.24;
          break;
        case 'Wordmark':
          m.color.set('#8d877f');
          m.metalness = 0.5;
          m.roughness = 0.4;
          break;
        case 'LED':
          m.color.set('#05070d');
          m.emissive.copy(LED_BLUE);
          m.emissiveIntensity = 0;
          m.roughness = 0.12;
          m.clearcoat = 1;
          m.clearcoatRoughness = 0.05;
          led = m;
          break;
      }
    });
    return { model, led: led as unknown as THREE.MeshPhysicalMaterial };
  }, [gltfScene]);

  const haloMap = useMemo(haloTexture, []);
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);

  useEffect(() => {
    gl.autoClear = false;
    if (import.meta.env.DEV) Object.assign(window as any, { __gl: gl, __scene: scene, __model: model, THREE });
  }, [gl, scene, model]);

  const tmp = useMemo(() => new THREE.Vector3(), []);
  const ledLevel = useRef(0);

  function place(pose: Pose, w: number, h: number, bobPhase: number, life: number) {
    const pxToWorld = WORLD_H / h;
    const vmin = Math.min(w, h);
    const s = (pose.size * vmin * pxToWorld) / MODEL_H;
    const t = view.t;
    const bob = Math.sin(t * 0.9 + bobPhase) * 0.012 * pose.size * vmin * pxToWorld * life;
    group.current.position.set(pose.x * w * pxToWorld, -pose.y * h * pxToWorld + bob, 0);
    group.current.scale.setScalar(s);
    rotGroup.current.rotation.set(
      pose.rot[0] + Math.sin(t * 0.7 + bobPhase) * 0.025 * life,
      pose.rot[1] + Math.sin(t * 0.5 + bobPhase * 1.7) * 0.04 * life,
      pose.rot[2],
    );
    offGroup.current.position.set(-pose.focus[0], -pose.focus[1], -pose.focus[2]);
  }

  function light(level: number) {
    led.emissiveIntensity = level * 3.2;
    // halo only when the LED actually faces the camera
    tmp.set(0, 0, 1).applyQuaternion(rotGroup.current.quaternion);
    const facing = THREE.MathUtils.smoothstep(tmp.z, 0.4, 0.82);
    const mat = halo.current.material as THREE.SpriteMaterial;
    mat.opacity = level * 0.85 * facing;
    halo.current.visible = mat.opacity > 0.01;
  }

  function project(local: [number, number, number], target: { x: number; y: number }, w: number, h: number) {
    tmp.set(local[0], local[1], local[2]);
    offGroup.current.localToWorld(tmp);
    tmp.project(cam);
    target.x = (tmp.x * 0.5 + 0.5) * w;
    target.y = (-tmp.y * 0.5 + 0.5) * h;
  }

  const slotPose = useMemo<Pose>(() => ({ x: 0, y: 0, size: 1, rot: [0, 0, 0], focus: [0, 0, 0], led: 0 }), []);

  useFrame(() => {
    const w = size.width;
    const h = size.height;
    const t = view.t;
    const cr = gl.domElement.getBoundingClientRect();
    view.cl = cr.left;
    view.ct = cr.top;
    view.cw = cr.width || 1;
    view.ch = cr.height || 1;
    // DOM px → renderer px (identical unless the browser is mid-resize)
    const kx = w / view.cw;
    const ky = h / view.ch;

    gl.setScissorTest(false);
    gl.setViewport(0, 0, w, h);
    gl.clear();

    // ── the persistent hero device ────────────────────────────────
    const pose = currentPose();
    fx.mainVisible = !pose.hidden;
    if (!pose.hidden) {
      // ease the drag rotation back to rest when the product is not being handled
      if (!fx.dragging) {
        const k = 1 - Math.exp(-view.dt * 1.6);
        fx.userYaw += (0 - fx.userYaw) * k;
        fx.userPitch += (0 - fx.userPitch) * k;
      }
      const close = Math.min(1, 0.7 / pose.size); // calmer when zoomed in
      place(pose, w, h, 0, close);
      rotGroup.current.rotation.x += view.my * 0.1 * close + fx.userPitch;
      rotGroup.current.rotation.y += view.mx * 0.2 * close + fx.userYaw;

      let target = pose.led;
      if (fx.ledMode === 'off') target = 0.04;
      else if (fx.ledMode === 'on') target = 1;
      else if (fx.ledMode === 'pulse') target = 0.1 + 0.9 * Math.pow(0.5 + 0.5 * Math.sin(t * 5.2), 2);
      else target = pose.led * (0.82 + 0.18 * Math.sin(t * 1.6));
      ledLevel.current += (target - ledLevel.current) * (1 - Math.exp(-view.dt * 9));
      light(ledLevel.current);

      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      group.current.updateMatrixWorld(true);
      gl.render(scene, cam);

      project(FOCUS.speaker, fx.anchors.speaker, w, h);
      project(FOCUS.led, fx.anchors.led, w, h);
      project(FOCUS.band, fx.anchors.band, w, h);
      project(FOCUS.cushion, fx.anchors.cushion, w, h);
      project(FOCUS.logo, fx.anchors.logo, w, h);
    }

    // ── small devices tracked to DOM rectangles ───────────────────
    if (slots.size) {
      gl.setScissorTest(true);
      slots.forEach((slot) => {
        const b = slot.el.getBoundingClientRect();
        const r = { left: (b.left - cr.left) * kx, top: (b.top - cr.top) * ky, width: b.width * kx, height: b.height * ky };
        if (r.top + r.height < 0 || r.top > h || r.left + r.width < 0 || r.left > w || r.width < 2) return;
        // while its slide dissolves, the little device shrinks away with it
        let home = slotHome.get(slot.el);
        if (home === undefined) slotHome.set(slot.el, (home = slot.el.closest<HTMLElement>('[data-section]')));
        const shown = home && home.style.opacity !== '' ? parseFloat(home.style.opacity) : 1;
        if (shown < 0.03) return;
        const life = slot.active ? slot.active() : 0;
        slotPose.size = slot.fit * (0.55 + 0.45 * shown) * (shown < 0.5 ? shown * 2 : 1);
        slotPose.rot[0] = slot.rot[0];
        slotPose.rot[1] = slot.rot[1] + life * 0.25;
        slotPose.rot[2] = slot.rot[2];
        place(slotPose, r.width, r.height, slot.phase, 0.6 + life);
        light(slot.led());
        const y = h - (r.top + r.height);
        gl.setViewport(r.left, y, r.width, r.height);
        gl.setScissor(r.left, y, r.width, r.height);
        cam.aspect = r.width / r.height;
        cam.updateProjectionMatrix();
        group.current.updateMatrixWorld(true);
        gl.render(scene, cam);
      });
      gl.setScissorTest(false);
    }
  }, 1);

  return (
    <group ref={group}>
      <group ref={rotGroup}>
        <group ref={offGroup}>
          <primitive object={model} />
          <sprite ref={halo} position={[FOCUS.led[0], FOCUS.led[1], FOCUS.led[2] + 0.0004]} scale={0.0054} renderOrder={10}>
            <spriteMaterial map={haloMap} transparent depthTest={false} depthWrite={false} toneMapped={false} />
          </sprite>
        </group>
      </group>
    </group>
  );
}

export function Scene() {
  return (
    <Canvas
      className="stage"
      frameloop="never"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: FOV, position: [0, 0, CAM_Z], near: 1, far: 40 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
        gl.setClearColor(0x000000, 0);
      }}
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 3 }}
    >
      <Studio />
      <Suspense fallback={null}>
        <Device />
      </Suspense>
    </Canvas>
  );
}

useGLTF.preload('/models/aside.glb', false, false);
