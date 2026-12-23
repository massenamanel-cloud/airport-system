import { HALL, PIERS, SECURITY, anySpot, gateSpot, pathBetween, type CPax, type World } from './world';

/**
 * Live terminal: the background crowd walks around on its own (to their
 * gate, to a shop, back again), and the canvas shows where it gets dense.
 * Named demo passengers never move by themselves, so the stage stays
 * predictable.
 */

type Walker = {
  id: string;
  flight: string;
  x: number;
  y: number;
  path: [number, number][];
  seg: number;
  wait: number;
  ox: number;
  oy: number;
  speed: number;
};

export class Crowd {
  walkers: Walker[] = [];
  private r = Math.random;

  constructor(world: World) {
    this.reset(world);
  }

  reset(world: World) {
    this.walkers = world.pax
      .filter((p) => p.crowd)
      .map((p) => ({
        id: p.id,
        flight: p.flight,
        x: p.x,
        y: p.y,
        path: [],
        seg: 0,
        wait: this.r() * 14,
        ox: (this.r() - 0.5) * 44,
        oy: (this.r() - 0.5) * 40,
        speed: 5 + this.r() * 4,
      }));
  }

  private go(w: Walker, to: { x: number; y: number }) {
    w.path = pathBetween(w, to, w.ox, w.oy);
    w.seg = 1;
  }

  /** everybody on this flight heads for the gate (after a gate change or a boarding call) */
  sendFlight(flight: string, gate: string) {
    for (const w of this.walkers) {
      if (w.flight !== flight) continue;
      this.go(w, gateSpot(gate, this.r));
      w.wait = this.r() * 2.5;
      w.speed = 8 + this.r() * 5;
    }
  }

  /** a named passenger starts moving too, once they are told to go */
  adopt(p: { id: string; flight: string; x: number; y: number }) {
    if (this.walkers.some((w) => w.id === p.id)) return;
    this.walkers.push({ id: p.id, flight: p.flight, x: p.x, y: p.y, path: [], seg: 0, wait: 0, ox: 0, oy: 0, speed: 11 });
  }

  /** exactly these people head for their gate (after a personal "leave now") */
  send(ids: Set<string>, gate: string) {
    for (const w of this.walkers) {
      if (!ids.has(w.id)) continue;
      this.go(w, gateSpot(gate, this.r));
      w.wait = this.r() * 1.5;
      w.speed = 11 + this.r() * 4;
    }
  }

  step(dt: number, world: World) {
    for (const w of this.walkers) {
      if (w.wait > 0) {
        w.wait -= dt;
        continue;
      }
      if (w.seg >= w.path.length) {
        // arrived (or never set out): stay a while, then pick the next place to be
        if (w.path.length) {
          w.path = [];
          w.wait = 4 + this.r() * 26;
          w.speed = 5 + this.r() * 4;
          continue;
        }
        const f = world.flights.find((x) => x.id === w.flight);
        this.go(w, f && this.r() < 0.6 ? gateSpot(f.gate, this.r) : anySpot(this.r));
        continue;
      }
      let left = w.speed * dt;
      while (left > 0 && w.seg < w.path.length) {
        const [tx, ty] = w.path[w.seg];
        const dx = tx - w.x;
        const dy = ty - w.y;
        const d = Math.hypot(dx, dy);
        if (d <= left) {
          w.x = tx;
          w.y = ty;
          w.seg++;
          left -= d;
        } else {
          w.x += (dx / d) * left;
          w.y += (dy / d) * left;
          left = 0;
        }
      }
    }
  }
}

// ── drawing ────────────────────────────────────────────────────────
/** the part of the terminal plan that is shown (shared with the SVG overlay) */
export const VIEW = { x: -30, y: 0, w: 1110, h: 660 };
const CELL = 20;
const COLS = 1000 / CELL;
const ROWS = 600 / CELL;
const grid = new Float32Array(COLS * ROWS);

const walkable = (x: number, y: number) =>
  (y >= HALL.y0 && y <= HALL.y1 && x >= HALL.x0 && x <= HALL.x1) ||
  (y < HALL.y0 && PIERS.some((p) => x >= p.x0 && x <= p.x1 && y >= p.y0)) ||
  (y > HALL.y1 && x >= SECURITY.x0 && x <= SECURITY.x1 && y <= SECURITY.y1);

/** density → colour, the scale every operator knows: blue is calm, red is crowded */
export const HEAT: [number, string][] = [
  [1.2, '#2247c4'],
  [2.4, '#1aa7c9'],
  [3.8, '#3fbf62'],
  [5.5, '#f0c22e'],
  [Infinity, '#e5484d'],
];
function heat(v: number) {
  for (const [max, c] of HEAT) if (v < max) return c;
  return HEAT[HEAT.length - 1][1];
}

export type Dot = { x: number; y: number; state: 0 | 1 | 2 | 3 }; // idle · informed · alert · selected

export function draw(
  canvas: HTMLCanvasElement,
  people: Dot[],
  everyone: { x: number; y: number }[],
  layers: { people: boolean; density: boolean },
  t: number,
) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  // same fit as the SVG overlay
  const k = Math.min(w / VIEW.w, h / VIEW.h);
  ctx.setTransform(k * dpr, 0, 0, k * dpr, ((w - VIEW.w * k) / 2 - VIEW.x * k) * dpr, ((h - VIEW.h * k) / 2 - VIEW.y * k) * dpr);

  if (layers.density) {
    grid.fill(0);
    for (const p of everyone) {
      const cx = Math.floor(p.x / CELL);
      const cy = Math.floor(p.y / CELL);
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          const x = cx + i;
          const y = cy + j;
          if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
          grid[y * COLS + x] += i === 0 && j === 0 ? 1 : i === 0 || j === 0 ? 0.45 : 0.25;
        }
      }
    }
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        // colours are tuned for ~200 people; scale so a bigger crowd doesn't turn everything red
        const v = grid[y * COLS + x] * Math.min(1, 200 / everyone.length);
        if (v < 0.4 || !walkable(x * CELL + CELL / 2, y * CELL + CELL / 2)) continue;
        ctx.globalAlpha = Math.min(0.9, 0.32 + v * 0.11);
        ctx.fillStyle = heat(v);
        ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  if (layers.people) {
    for (const p of people) {
      if (p.state === 1) {
        ctx.fillStyle = 'rgba(90,130,255,.28)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 7.5 + Math.sin(t * 5) * 1.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.state === 2) {
        ctx.fillStyle = 'rgba(229,72,77,.32)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 8 + Math.sin(t * 7) * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = p.state === 1 ? '#7d9bff' : p.state === 2 ? '#ff6a6e' : p.state === 3 ? '#ffffff' : layers.density ? 'rgba(255,255,255,.72)' : '#9aa1ad';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.state ? 3.6 : 2.6, 0, Math.PI * 2);
      ctx.fill();
      if (p.state === 3) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}

export const isCrowd = (p: CPax) => !!p.crowd;
