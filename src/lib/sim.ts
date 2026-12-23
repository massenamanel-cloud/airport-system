// Live simulation: the background crowd walks around the terminal, clips slowly drain.
// Named demo characters (demo: true) never move on their own, so the stage demo stays predictable.
import type { AirportState, Passenger, Point } from "./types";

const targets = new Map<string, Point>();

// walkable areas (inside the building outline in AirportMap.tsx)
const AREAS = [
  { x: [6, 94], y: [54, 74] },   // airside hall
  { x: [14, 19], y: [8, 48] },   // pier A corridor
  { x: [49, 56], y: [6, 48] },   // pier B corridor
  { x: [83, 88], y: [8, 48] },   // pier C corridor
];

function randomTarget(state: AirportState, p: Passenger): Point {
  // 50%: wander to the own gate's seating, otherwise somewhere walkable
  if (Math.random() < 0.5) {
    const f = state.flights.find((x) => x.id === p.flightId);
    const g = f && state.gates.find((x) => x.id === f.gate);
    if (g) return { x: g.x + (g.x > 70 ? -4.5 : 4.5) + (Math.random() - 0.5) * 2, y: g.y + (Math.random() - 0.5) * 5 };
  }
  const a = AREAS[Math.floor(Math.random() * AREAS.length)];
  return { x: a.x[0] + Math.random() * (a.x[1] - a.x[0]), y: a.y[0] + Math.random() * (a.y[1] - a.y[0]) };
}

let lastTick = 0;

export function tick(state: AirportState, now = Date.now()) {
  if (now - lastTick < 900) return;
  const steps = Math.min(5, Math.floor((now - lastTick) / 1000) || 1);
  lastTick = now;
  for (let s = 0; s < steps; s++) {
    for (const p of state.passengers) {
      if (p.demo) continue;
      if (Math.random() < 0.35) continue; // some people just stand
      let t = targets.get(p.id);
      if (!t) { t = randomTarget(state, p); targets.set(p.id, t); }
      const dx = t.x - p.x, dy = t.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.8) { targets.set(p.id, randomTarget(state, p)); continue; }
      const step = 0.5 + Math.random() * 0.4;
      p.x = Math.round((p.x + (dx / d) * step) * 10) / 10;
      p.y = Math.round((p.y + (dy / d) * step) * 10) / 10;
    }
    for (const d of state.devices) if (d.state === "in_use" && Math.random() < 0.02 && d.battery > 5) d.battery -= 1;
  }
}

export function resetSim() {
  targets.clear();
}
