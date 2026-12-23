import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * The travellers and airport furniture (white, texture-free models).
 * A crowd figure is nine rigid parts: the body, and for each side an arm,
 * a forearm, a leg and a shin, each pivoting at its own joint.
 */
export const CROWD = ['Coat', 'Backpack', 'Blazer', 'Dress', 'Child'] as const;
export const PARTS = ['Body', 'LeftArm', 'LeftForearm', 'LeftLeg', 'LeftShin', 'RightArm', 'RightForearm', 'RightLeg', 'RightShin'] as const;
export const crowdUrl = (n: string) => `/models/crowd/${n}.glb`;
export const personUrl = (n: string) => `/models/people/${n}.glb`;
export const propUrl = (n: string) => `/models/airport/${n}.glb`;

export type Rig = { geo: THREE.BufferGeometry[]; at: THREE.Vector3[] };

/** rounded where the form is round, crisp at real edges: the look of a cast figurine */
const softened = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
export function soft(geo: THREE.BufferGeometry) {
  let g = softened.get(geo);
  if (!g) softened.set(geo, (g = toCreasedNormals(geo, 0.72)));
  return g;
}

/** the nine parts of a crowd figure and where each joint sits in its parent */
export function rigOf(scene: THREE.Object3D, smooth = false): Rig {
  const geo: THREE.BufferGeometry[] = [];
  const at: THREE.Vector3[] = [];
  for (const name of PARTS) {
    const node = scene.getObjectByName(name) as THREE.Mesh;
    geo.push(smooth ? soft(node.geometry) : node.geometry);
    at.push(node.position.clone());
  }
  return { geo, at };
}

/** a whole prop as one geometry, so it can be instanced */
export function mergedOf(scene: THREE.Object3D, only?: string): THREE.BufferGeometry {
  scene.updateMatrixWorld(true);
  const list: THREE.BufferGeometry[] = [];
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (only && m.name !== only)) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    g.applyMatrix4(m.matrixWorld);
    list.push(g);
  });
  return toCreasedNormals(mergeGeometries(list)!, 0.6);
}

const m = new THREE.Matrix4();
const r = new THREE.Matrix4();
const upper = new THREE.Matrix4();
const out = new THREE.Matrix4();

export type Pose = { armL: number; elbowL: number; armR: number; elbowR: number; legL: number; kneeL: number; legR: number; kneeR: number };

/** one stride: φ runs with the distance walked, `amount` is 0 standing … 1 walking */
export function stride(phi: number, amount: number, pose: Pose) {
  const s = Math.sin(phi);
  const c = Math.cos(phi);
  // a negative angle swings a limb forward
  pose.legL = -0.42 * s * amount;
  pose.legR = 0.42 * s * amount;
  pose.kneeL = (0.1 + 0.68 * Math.max(0, c)) * amount;
  pose.kneeR = (0.1 + 0.68 * Math.max(0, -c)) * amount;
  pose.armL = 0.34 * s * amount;
  pose.armR = -0.34 * s * amount;
  pose.elbowL = -(0.12 + 0.3 * Math.max(0, -s)) * amount - 0.06;
  pose.elbowR = -(0.12 + 0.3 * Math.max(0, s)) * amount - 0.06;
}

/** writes the nine matrices of one figure into its instanced meshes */
export function writeFigure(meshes: THREE.InstancedMesh[], rig: Rig, i: number, base: THREE.Matrix4, p: Pose) {
  meshes[0].setMatrixAt(i, base);
  const limb = (a: number, b: number, swing: number, bend: number) => {
    const j = rig.at[a];
    upper.multiplyMatrices(base, m.makeTranslation(j.x, j.y, j.z)).multiply(r.makeRotationX(swing));
    meshes[a].setMatrixAt(i, upper);
    const k = rig.at[b];
    out.multiplyMatrices(upper, m.makeTranslation(k.x, k.y, k.z)).multiply(r.makeRotationX(bend));
    meshes[b].setMatrixAt(i, out);
  };
  limb(1, 2, p.armL, p.elbowL);
  limb(3, 4, p.legL, p.kneeL);
  limb(5, 6, p.armR, p.elbowR);
  limb(7, 8, p.legR, p.kneeR);
}

/** a named person (Sarah, Max, Sofia): own materials, own animation mixer */
export function makePerson(scene: THREE.Object3D, clips: THREE.AnimationClip[], color: string, deviceColor: string | null) {
  const root = scene.clone(true);
  let device: THREE.Mesh | null = null;
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.geometry = soft(mesh.geometry);
    if (mesh.name === 'AsideDevice') {
      device = mesh;
      mesh.visible = deviceColor !== null;
      mesh.material = new THREE.MeshStandardMaterial({ color: deviceColor ?? '#ffffff', roughness: 0.35, emissive: new THREE.Color(deviceColor ?? '#000000'), emissiveIntensity: 0 });
    } else {
      mesh.material = new THREE.MeshStandardMaterial({ color, roughness: 0.72 });
    }
  });
  const mixer = new THREE.AnimationMixer(root);
  const actions: Record<string, THREE.AnimationAction> = {};
  for (const clip of clips) actions[clip.name] = mixer.clipAction(clip);
  return { root, mixer, actions, device: device as THREE.Mesh | null };
}

/** a named person you can direct: stand, walk, raise the hand to the ear */
export class Actor {
  root: THREE.Object3D;
  device: THREE.Mesh | null;
  private mixer: THREE.AnimationMixer;
  private a: Record<string, THREE.AnimationAction>;

  constructor(scene: THREE.Object3D, clips: THREE.AnimationClip[], color: string, deviceColor: string | null) {
    const p = makePerson(scene, clips, color, deviceColor);
    this.root = p.root;
    this.device = p.device;
    this.mixer = p.mixer;
    this.a = p.actions;
    this.a.Idle?.play();
    this.a.Walk?.play();
    this.a.Walk?.setEffectiveWeight(0);
    if (this.a.HandToEar) this.a.HandToEar.setLoop(THREE.LoopOnce, 1);
  }
  /** 0 standing … 1 walking (in place: move `root` yourself) */
  walk(amount: number) {
    this.a.Walk?.setEffectiveWeight(amount);
    this.a.Idle?.setEffectiveWeight(1 - amount);
  }
  ear() {
    this.a.HandToEar?.reset().fadeIn(0.25).play();
  }
  rest() {
    this.a.HandToEar?.stop();
  }
  glow(k: number) {
    if (this.device) (this.device.material as THREE.MeshStandardMaterial).emissiveIntensity = k;
  }
  update(dt: number) {
    this.mixer.update(dt);
  }
}

/** ear height of each crowd figure (the left ear is on +X) */
export const EAR = [
  [0.105, 1.655],
  [0.1, 1.61],
  [0.1, 1.645],
  [0.1, 1.555],
  [0.085, 1.135],
];
