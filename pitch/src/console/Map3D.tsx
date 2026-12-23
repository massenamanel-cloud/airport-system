import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Edges, Html, MapControls } from '@react-three/drei';
import * as THREE from 'three';
import { GATES, HALL, PIERS, PLACES, SECURITY, clampWalk, type CPax, type World } from './world';
import { HEAT, type Crowd } from './sim';

/**
 * The terminal interior as an architectural model, seen from above.
 * Grey tones, thin edges, a dark ground with fine markings around it.
 * Plan units (x 0–1000, y 0–600) map to three.js as X = x − 500, Z = y − 300.
 */

const X = (x: number) => x - 500;
const Z = (y: number) => y - 300;
const WALL_H = 9;

// one grey scale for everything; colour only for status
const G = {
  ground: '#141518',
  groundLine: '#222428',
  floor: '#8a919c',
  floorLine: '#9aa1ab',
  wall: '#d9dde3',
  obj: '#b4bac3',
  objDark: '#6c737e',
  edge: '#eef1f5',
  landside: '#5f6672',
  roof: '#a3a9b2',
};
const STATUS = { active: '#9db7ff', delayed: '#e2c27a', final: '#e48a8a', open: '#a9d6bd', none: '#c9ced6' };

/** plan-space line segments → one LineSegments geometry */
function segs(list: [number, number, number, number][], h = 0) {
  const p: number[] = [];
  for (const [x1, y1, x2, y2] of list) p.push(X(x1), h, Z(y1), X(x2), h, Z(y2));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return g;
}

/**
 * Building outline: an angular, nested plan — chamfered hall corners, piers
 * with wider holdroom heads, the security wing. Same walkable plan as world.ts.
 */
function outline(): [number, number][] {
  const c = 14; // chamfer
  const pts: [number, number][] = [[HALL.x0, HALL.y0 + c], [HALL.x0 + c, HALL.y0]];
  for (const q of PIERS) {
    const head = { x0: q.x0 - 30, x1: q.x1 + 30, y0: q.y0 - 12, y1: q.y0 + 40 };
    pts.push([q.x0, HALL.y0], [q.x0, head.y1], [head.x0, head.y1], [head.x0, head.y0 + c], [head.x0 + c, head.y0], [head.x1 - c, head.y0], [head.x1, head.y0 + c], [head.x1, head.y1], [q.x1, head.y1], [q.x1, HALL.y0]);
  }
  pts.push(
    [HALL.x1 - c, HALL.y0], [HALL.x1, HALL.y0 + c],
    [HALL.x1, HALL.y1 - c], [HALL.x1 - c, HALL.y1],
    [SECURITY.x1, HALL.y1], [SECURITY.x1, SECURITY.y1], [SECURITY.x0, SECURITY.y1], [SECURITY.x0, HALL.y1],
    [HALL.x0 + c, HALL.y1], [HALL.x0, HALL.y1 - c],
  );
  return pts;
}

function Box({ x, y, w, d, h, color = G.obj, z0 = 0, edges = true, opacity }: { x: number; y: number; w: number; d: number; h: number; color?: string; z0?: number; edges?: boolean; opacity?: number }) {
  return (
    <mesh position={[X(x), z0 + h / 2, Z(y)]} castShadow={!opacity} receiveShadow>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={color} roughness={0.9} transparent={!!opacity} opacity={opacity ?? 1} />
      {edges && <Edges color={G.edge} threshold={20} transparent opacity={0.5} />}
    </mesh>
  );
}

/** solid wings around the public areas (not walkable, seen as roofs) */
const ANNEX = [
  { key: 'bl', x: 70, y: 472, w: 330, d: 40, h: 14 },
  { key: 'br', x: 600, y: 472, w: 250, d: 40, h: 14 },
  { key: 'ab', x: 268, y: 290, w: 156, d: 38, h: 12 },
  { key: 'bc', x: 576, y: 290, w: 156, d: 38, h: 12 },
  { key: 'r', x: 962, y: 470 - 64, w: 26, d: 58, h: 16 },
];

/** apron, stands, service roads, forecourt and car parks — fine lines on dark ground */
function Ground() {
  const apron = useMemo(() => {
    const s = new THREE.Shape();
    const pts: [number, number][] = [[-20, -10], [1020, -10], [1020, 500], [660, 500], [660, 470], [340, 470], [340, 500], [-20, 500]];
    pts.forEach(([x, y], i) => (i ? s.lineTo(X(x), -Z(y)) : s.moveTo(X(x), -Z(y))));
    s.closePath();
    const g = new THREE.ShapeGeometry(s);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const stands = useMemo(() => {
    const l: [number, number, number, number][] = [];
    for (const g of GATES) {
      if (g.side === 'bottom') {
        l.push([g.x - 24, g.y + 30, g.x - 24, g.y + 110], [g.x + 24, g.y + 30, g.x + 24, g.y + 110], [g.x - 24, g.y + 110, g.x + 24, g.y + 110]);
        continue;
      }
      const dir = g.side === 'left' ? -1 : 1;
      const a = g.x + dir * 34;
      const b = g.x + dir * 120;
      l.push([a, g.y - 28, b, g.y - 28], [a, g.y + 28, b, g.y + 28], [b, g.y - 28, b, g.y + 28]);
    }
    return segs(l, 0.25);
  }, []);
  const leadIns = useMemo(() => {
    const l: [number, number, number, number][] = [[-10, 12, 1010, 12]];
    for (const g of GATES) {
      if (g.side === 'bottom') continue;
      const dir = g.side === 'left' ? -1 : 1;
      l.push([g.x + dir * 38, g.y, g.x + dir * 116, g.y], [g.x + dir * 116, g.y, g.x + dir * 116, 12]);
    }
    return segs(l, 0.3);
  }, []);
  const roads = useMemo(() => {
    const l: [number, number, number, number][] = [];
    // forecourt: three lanes, dashed centre
    l.push([120, 628, 880, 628], [120, 676, 880, 676]);
    for (let x = 120; x < 880; x += 24) l.push([x, 652, x + 12, 652]);
    // service road around the apron
    l.push([-34, -20, 1034, -20], [-34, -20, -34, 512], [1034, -20, 1034, 512], [-34, 512, 330, 512], [670, 512, 1034, 512]);
    // car parks: rows of stalls left and right of the forecourt
    for (const [x0, x1] of [[120, 300], [700, 880]] as const) {
      for (const y of [700, 730, 760]) {
        l.push([x0, y, x1, y]);
        for (let x = x0; x <= x1; x += 9) l.push([x, y - 9, x, y + 9]);
      }
    }
    return segs(l, 0.3);
  }, []);
  return (
    <group position={[0, -3.2, 0]}>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[4000, 3000]} />
        <meshStandardMaterial color={G.ground} roughness={1} />
      </mesh>
      <mesh geometry={apron} position={[0, 0.1, 0]} receiveShadow>
        <meshStandardMaterial color="#1d1f23" roughness={1} />
      </mesh>
      <lineSegments geometry={stands}>
        <lineBasicMaterial color="#4a5363" />
      </lineSegments>
      <lineSegments geometry={leadIns}>
        <lineBasicMaterial color="#8a7a4a" transparent opacity={0.55} />
      </lineSegments>
      <lineSegments geometry={roads}>
        <lineBasicMaterial color="#3a4252" />
      </lineSegments>
    </group>
  );
}

function Building() {
  const pts = useMemo(outline, []);
  const floor = useMemo(() => {
    const s = new THREE.Shape();
    pts.forEach(([x, y], i) => (i ? s.lineTo(X(x), -Z(y)) : s.moveTo(X(x), -Z(y))));
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -3, 0);
    return g;
  }, [pts]);
  const walls = useMemo(
    () =>
      pts.map(([x1, y1], i) => {
        const [x2, y2] = pts[(i + 1) % pts.length];
        return { x: (x1 + x2) / 2, y: (y1 + y2) / 2, len: Math.hypot(x2 - x1, y2 - y1) + 1.4, rot: -Math.atan2(y2 - y1, x2 - x1) };
      }),
    [pts],
  );
  // fine floor tiling (hall, piers, heads)
  const tiles = useMemo(() => {
    const l: [number, number, number, number][] = [];
    for (let x = HALL.x0 + 16; x < HALL.x1; x += 16) l.push([x, HALL.y0 + 2, x, HALL.y1 - 2]);
    for (let y = HALL.y0 + 16; y < HALL.y1; y += 16) l.push([HALL.x0 + 2, y, HALL.x1 - 2, y]);
    for (const q of PIERS) {
      for (let y = q.y0 + 44; y < HALL.y0; y += 16) l.push([q.x0 + 2, y, q.x1 - 2, y]);
      for (let x = q.x0 + 16; x < q.x1; x += 16) l.push([x, q.y0 + 40, x, HALL.y0]);
    }
    return segs(l, 0.15);
  }, []);
  // structural columns on a grid
  const columns = useMemo(() => {
    const c: [number, number][] = [];
    for (let x = HALL.x0 + 40; x < HALL.x1 - 20; x += 40) {
      c.push([x, HALL.y0 + 46], [x, HALL.y1 - 46]);
    }
    for (const q of PIERS) for (let y = q.y0 + 70; y < HALL.y0; y += 40) c.push([q.cx - 22, y], [q.cx + 22, y]);
    return c;
  }, []);
  // shops: each place becomes a row of small units with thin partitions
  const units = useMemo(
    () =>
      PLACES.flatMap((p) => {
        const n = Math.max(3, Math.round(p.w / 26));
        const w = p.w / n;
        return Array.from({ length: n }, (_, i) => ({ key: `${p.name}${i}`, x: p.x + w * i + w / 2, y: p.y + p.h / 2, w: w - 2.5, d: p.h - 10 }));
      }),
    [],
  );
  return (
    <group>
      <mesh geometry={floor} receiveShadow>
        <meshStandardMaterial color={G.floor} roughness={0.95} />
      </mesh>
      <lineSegments geometry={tiles}>
        <lineBasicMaterial color={G.floorLine} transparent opacity={0.35} />
      </lineSegments>
      {walls.map((w, i) => (
        <mesh key={i} position={[X(w.x), WALL_H / 2, Z(w.y)]} rotation-y={w.rot} castShadow receiveShadow>
          <boxGeometry args={[w.len, WALL_H, 1.8]} />
          <meshStandardMaterial color={G.wall} roughness={0.7} />
        </mesh>
      ))}
      {columns.map(([x, y]) => (
        <Box key={`${x}-${y}`} x={x} y={y} w={3} d={3} h={WALL_H} color={G.wall} edges={false} />
      ))}
      {/* back-of-house wings with roofs: offices, baggage hall, plant rooms */}
      {ANNEX.map((b) => (
        <group key={b.key}>
          <Box x={b.x + b.w / 2} y={b.y + b.d / 2} w={b.w} d={b.d} h={b.h} color={G.roof} />
          {Array.from({ length: Math.floor(b.w / 34) }, (_, i) => (
            <Box key={i} x={b.x + 17 + i * 34} y={b.y + b.d / 2} w={12} d={Math.min(10, b.d - 10)} h={2.5} color={G.objDark} z0={b.h} edges />
          ))}
        </group>
      ))}
      {/* moving walkways along each pier */}
      {PIERS.map((q) => (
        <group key={q.id}>
          <Box x={q.cx - 6} y={(q.y0 + 90 + HALL.y0 - 20) / 2} w={6} d={HALL.y0 - 20 - (q.y0 + 90)} h={1.6} color={G.objDark} />
          <Box x={q.cx + 6} y={(q.y0 + 90 + HALL.y0 - 20) / 2} w={6} d={HALL.y0 - 20 - (q.y0 + 90)} h={1.6} color={G.objDark} />
          {/* toilet / stair core at the pier root */}
          <Box x={q.cx} y={HALL.y0 - 2} w={30} d={14} h={8} color={G.obj} />
        </group>
      ))}
      {/* shop units */}
      {units.map((u) => (
        <Box key={u.key} x={u.x} y={u.y} w={u.w} d={u.d} h={4} color={G.obj} />
      ))}
      {PLACES.map((p) => (
        <Html key={p.name} position={[X(p.x + p.w / 2), 7, Z(p.y + p.h / 2)]} center className="m3-place" zIndexRange={[10, 0]}>
          {p.name}
        </Html>
      ))}
      {/* central escalators down from security */}
      {[486, 500, 514].map((x) => (
        <Box key={x} x={x} y={HALL.y1 - 16} w={8} d={26} h={3} color={G.objDark} />
      ))}
      {/* security: queue lines, belts, scanners */}
      {[438, 466, 494, 522, 550].map((x) => (
        <group key={x}>
          <Box x={x} y={SECURITY.y0 + 44} w={5} d={34} h={3} color={G.objDark} edges={false} />
          <Box x={x} y={SECURITY.y0 + 40} w={11} d={6} h={9} color={G.obj} />
        </group>
      ))}
      {/* check-in hall: counters + bag belts */}
      <Box x={500} y={SECURITY.y1 + 27} w={400} d={54} h={2} color={G.landside} edges={false} />
      {[330, 380, 430, 570, 620, 670].map((x) => (
        <group key={x}>
          <Box x={x} y={SECURITY.y1 + 18} w={32} d={4} h={4} color={G.obj} z0={2} />
          <Box x={x} y={SECURITY.y1 + 26} w={32} d={2} h={1.5} color={G.objDark} z0={2} edges={false} />
        </group>
      ))}
    </group>
  );
}

function Gates({ world, active }: { world: World; active?: string }) {
  return (
    <group>
      {GATES.map((g) => {
        const f = world.flights.find((x) => x.gate === g.id);
        const inX = g.side === 'left' ? 1 : g.side === 'right' ? -1 : 0;
        const inY = g.side === 'bottom' ? -1 : 0;
        const col = !f ? STATUS.none : f.id === active ? STATUS.active : f.status === 'Delayed' ? STATUS.delayed : f.status === 'Final call' ? STATUS.final : STATUS.open;
        // jet bridge (part of the building, grey) reaching out to the stand
        const out = { x: g.x - inX * 18, y: g.y - inY * 18 };
        const rows = [0, 1, 2, 3, 4].map((r) => ({ x: g.x + inX * (24 + r * 5), y: g.y + inY * (24 + r * 5) }));
        return (
          <group key={g.id}>
            <Box x={out.x} y={out.y} w={inX ? 32 : 5} d={inX ? 5 : 32} h={5} color={G.obj} z0={2} />
            <Box x={g.x - inX * 34} y={g.y - inY * 34} w={7} d={7} h={6} color={G.obj} z0={2} />
            {/* status: a thin strip on the wall, nothing more */}
            <Box x={g.x + inX * 1.6} y={g.y + inY * 1.6} w={inX ? 1.2 : 16} d={inX ? 16 : 1.2} h={WALL_H + 0.6} color={col} edges={false} />
            {/* gate desk */}
            <Box x={g.x + inX * 10} y={g.y + inY * 10 + (inX ? -14 : 0)} w={inX ? 3 : 10} d={inX ? 10 : 3} h={4} color={G.objDark} edges={false} />
            {/* seat rows */}
            {rows.map((s, i) => (
              <Box key={i} x={s.x} y={s.y} w={inX ? 1.6 : 24} d={inX ? 24 : 1.6} h={2.4} color={G.obj} edges={false} />
            ))}
            {/* glass holdroom screen */}
            <Box x={g.x + inX * 50} y={g.y + inY * 50} w={inX ? 0.8 : 44} d={inX ? 44 : 0.8} h={7} color="#dfe8f5" edges={false} opacity={0.35} />
            <Html position={[X(g.x + inX * 16), WALL_H + 3, Z(g.y + inY * 16 - (inX ? 22 : 0))]} center className={`m3-gate ${f ? 'has' : ''}`} zIndexRange={[20, 10]}>
              <b>{g.id}</b>
              {f && <span>{f.code}</span>}
            </Html>
          </group>
        );
      })}
    </group>
  );
}

/** the crowd: small flat discs, one instanced mesh */
function CrowdLayer({ crowd, hit }: { crowd: Crowd; hit: Set<string> }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const n = crowd.walkers.length;
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const idle = useMemo(() => new THREE.Color('#e9ecf1'), []);
  const lit = useMemo(() => new THREE.Color(STATUS.active), []);
  useFrame(() => {
    const m = ref.current;
    if (!m) return;
    crowd.walkers.forEach((w, i) => {
      tmp.position.set(X(w.x), 1, Z(w.y));
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
      m.setColorAt(i, hit.has(w.id) ? lit : idle);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]}>
      <cylinderGeometry args={[1.8, 1.8, 1.2, 12]} />
      <meshBasicMaterial transparent opacity={0.85} />
    </instancedMesh>
  );
}

/** density, very subtle, painted onto the floor */
function Heat({ crowd, named }: { crowd: Crowd; named: CPax[] }) {
  const { canvas, tex } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 500;
    c.height = 300;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return { canvas: c, tex: t };
  }, []);
  const last = useRef(0);
  useFrame(({ clock }) => {
    if (clock.elapsedTime - last.current < 0.5) return;
    last.current = clock.elapsedTime;
    const cols = 50;
    const rows = 30;
    const grid = new Float32Array(cols * rows);
    const all = [...crowd.walkers, ...named];
    for (const p of all) {
      const cx = Math.floor(p.x / 20);
      const cy = Math.floor(p.y / 20);
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const x = cx + i;
          const y = cy + j;
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
          grid[y * cols + x] += i === 0 && j === 0 ? 1 : i === 0 || j === 0 ? 0.45 : 0.25;
        }
    }
    const k = Math.min(1, 200 / all.length);
    const g = canvas.getContext('2d')!;
    g.clearRect(0, 0, 500, 300);
    g.filter = 'blur(6px)';
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const v = grid[y * cols + x] * k;
        if (v < 1.2) continue;
        g.globalAlpha = Math.min(0.42, 0.1 + v * 0.05);
        g.fillStyle = HEAT.find(([max]) => v < max)![1];
        g.fillRect(x * 10, y * 10, 10, 10);
      }
    g.filter = 'none';
    tex.needsUpdate = true;
  });
  return (
    <mesh position={[0, 0.5, 0]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[1000, 600]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
}

function Person({ p, hit, alert, listen, show }: { p: CPax; hit: boolean; alert: boolean; listen: boolean; show: boolean }) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ring.current) ring.current.scale.setScalar(1 + 0.3 * Math.sin(clock.elapsedTime * 4));
  });
  const color = alert ? '#ef6b6b' : hit ? STATUS.active : '#ffffff';
  return (
    <group position={[X(p.x), 0, Z(p.y)]}>
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[3.4, 3.4, 1.6, 20]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.9, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[3.4, 4.4, 24]} />
        <meshBasicMaterial color="#1a202b" />
      </mesh>
      <mesh ref={ring} visible={hit || alert} position={[0, 0.8, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[8, 8.8, 40]} />
        <meshBasicMaterial color={color} transparent opacity={0.7} />
      </mesh>
      <mesh visible={listen} position={[0, 0.8, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[11, 11.6, 48]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
      </mesh>
    </group>
  );
}

/** dragging: press near a named person on the floor, move, release */
function DragFloor({ named, onMove }: { named: CPax[]; onMove: (id: string, x: number, y: number) => void }) {
  const drag = useRef<string | null>(null);
  const controls = useThree((st) => st.controls) as unknown as { enabled: boolean } | null;
  const namedRef = useRef(named);
  namedRef.current = named;
  const toPlan = (e: ThreeEvent<PointerEvent>) => ({ x: e.point.x + 500, y: e.point.z + 300 });
  return (
    <mesh
      position={[0, 1, 0]}
      rotation-x={-Math.PI / 2}
      onPointerDown={(e) => {
        const p = toPlan(e);
        let best: CPax | null = null;
        let bd = 24;
        for (const q of namedRef.current) {
          const d = Math.hypot(q.x - p.x, q.y - p.y);
          if (d < bd) {
            bd = d;
            best = q;
          }
        }
        if (!best) return;
        e.stopPropagation();
        if (controls) controls.enabled = false;
        drag.current = best.id;
        (e.target as unknown as Element).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const p = toPlan(e);
        const c = clampWalk(p.x, p.y);
        onMove(drag.current, c.x, c.y);
      }}
      onPointerUp={(e) => {
        if (!drag.current) return;
        drag.current = null;
        if (controls) controls.enabled = true;
        (e.target as unknown as Element).releasePointerCapture(e.pointerId);
      }}
    >
      <planeGeometry args={[2400, 1600]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

/** orthographic camera almost straight down, zoomed to fit the panel */
function Fit({ viewKey }: { viewKey: number }) {
  const { camera, size, controls } = useThree();
  useEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    cam.position.set(0, 1000, 260);
    cam.lookAt(0, 0, 20);
    cam.zoom = Math.min(size.width / 1120, size.height / 760);
    cam.updateProjectionMatrix();
    const c = controls as unknown as { target: THREE.Vector3; update: () => void } | null;
    if (c) {
      c.target.set(0, 0, 20);
      c.update();
    }
  }, [camera, size, controls, viewKey]);
  return null;
}

export function Map3D({
  world,
  crowd,
  hit,
  density,
  listen,
  alertId,
  activeFlight,
  onMove,
  viewKey = 0,
}: {
  world: World;
  crowd: Crowd;
  hit: Set<string>;
  density: boolean;
  listen: string;
  alertId?: string | string[];
  activeFlight?: string;
  onMove: (id: string, x: number, y: number) => void;
  viewKey?: number;
}) {
  const named = world.pax.filter((p) => !p.crowd);
  return (
    <Canvas orthographic shadows="soft" dpr={[1, 2]} camera={{ near: 1, far: 4000 }} className="m3" gl={{ antialias: true }}>
      <MapControls makeDefault enableRotate={false} enableDamping={false} zoomToCursor minZoom={0.35} maxZoom={6} target={[0, 0, 20]} />
      <Fit viewKey={viewKey} />
      <color attach="background" args={[G.ground]} />
      <ambientLight intensity={0.75} />
      <hemisphereLight args={['#ffffff', '#3a4250', 0.45]} />
      <directionalLight
        position={[-300, 600, -220]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-600}
        shadow-camera-right={600}
        shadow-camera-top={420}
        shadow-camera-bottom={-420}
        shadow-camera-near={10}
        shadow-camera-far={1800}
        shadow-bias={-0.0006}
      />
      <Ground />
      <DragFloor named={named} onMove={onMove} />
      <Building />
      <Gates world={world} active={activeFlight} />
      {density && <Heat crowd={crowd} named={named} />}
      <CrowdLayer crowd={crowd} hit={hit} />
      {named.map((p) => (
        <Person key={p.id} p={p} hit={hit.has(p.id)} alert={Array.isArray(alertId) ? alertId.includes(p.id) : p.id === alertId} listen={p.id === listen} show={hit.has(p.id) || p.id === listen || !!p.family} />
      ))}
    </Canvas>
  );
}
