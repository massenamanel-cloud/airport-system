import { absOf, lerp, sections, smoother, view } from '../lib/engine';

/**
 * The persistent device is choreographed with scroll "stops".
 * Each stop is a pose at a point inside a section; the device
 * interpolates between neighbouring stops as the page scrolls.
 *
 * x / y   : offset from the viewport centre, in fractions of width / height (y down)
 * size    : apparent height of the device, in fractions of the smaller viewport side
 * rot     : euler rotation (radians)
 * focus   : point of the model (metres, model space) that sits on x / y
 * led     : 0 … 1
 */
export type Pose = {
  x: number;
  y: number;
  size: number;
  rot: [number, number, number];
  focus: [number, number, number];
  led: number;
  hidden?: boolean;
};

// focus points exported with the model
export const FOCUS = {
  center: [0, 0, 0] as [number, number, number],
  speaker: [-0.01798, -0.0076, 0.00785] as [number, number, number],
  led: [0.017507, -0.015294, -0.0009] as [number, number, number],
  band: [0.00136, 0.02188, -0.00008] as [number, number, number],
  cushion: [0.012, -0.014, -0.006] as [number, number, number],
  logo: [0.01784, -0.01102, -0.00101] as [number, number, number],
  body: [0.0176, -0.0105, -0.001] as [number, number, number],
};

type Stop = { s: string; at: number; pose: Pose | (() => Pose); linear?: boolean };

const P = (
  x: number,
  y: number,
  size: number,
  rot: [number, number, number],
  focus: [number, number, number] = FOCUS.center,
  led = 1,
  hidden = false,
): Pose => ({ x, y, size, rot, focus, led, hidden });

const HERO_ROT: [number, number, number] = [0.12, -0.42, 0.02];

let slotEl: HTMLElement | null = null;
function heroSlot(): Pose {
  if (!slotEl || !slotEl.isConnected) slotEl = document.getElementById('hero-slot');
  if (!slotEl) return P(0, 0, 0.2, HERO_ROT);
  // measured against the stage's own rectangle, so the device lands on the
  // slot no matter how the browser reports its viewport
  const r = slotEl.getBoundingClientRect();
  return P(
    (r.left + r.width / 2 - view.cl - view.cw / 2) / view.cw,
    (r.top + r.height / 2 - view.ct - view.ch / 2) / view.ch,
    (r.height * 0.98) / Math.min(view.cw, view.ch),
    HERO_ROT,
  );
}

const narrow = () => view.vw < 860;

/** all stops, in scroll order */
function stops(): Stop[] {
  const n = narrow();
  return [
    // the opening and the problem slide belong to the crowd: no device yet
    { s: 'intro', at: 0, pose: P(0, 1.2, 0.2, HERO_ROT, FOCUS.center, 1, true) },
    { s: 'problem', at: 1, pose: P(0, 1.2, 0.2, HERO_ROT, FOCUS.center, 1, true) },

    // Aside: the device arrives inside the headline, then grows into the product
    { s: 'hero', at: -1, pose: heroSlot, linear: true },
    { s: 'hero', at: 0, pose: heroSlot, linear: true },
    { s: 'hero', at: 0.72, pose: P(0, -0.03, 0.62, [0.1, 0.38, 0]) },
    { s: 'hero', at: 1, pose: P(0, -0.03, 0.64, [0.1, 0.62, 0]) },

    // 03 — meet Aside: one slow turn in front of the camera
    { s: 'product', at: 0, pose: P(0, 0.1, 0.47, [0.1, -0.75, 0]) },
    { s: 'product', at: 1, pose: P(0, 0.1, 0.51, [0.1, 0.45, 0]), linear: true },

    // 04 — how it works: the device travels through the three steps
    { s: 'how', at: 0, pose: P(n ? 0 : 0.23, n ? 0.2 : -0.07, n ? 0.3 : 0.4, [0.12, -0.42, 0.02], FOCUS.center, 0.12) },
    { s: 'how', at: 0.2, pose: P(n ? 0 : 0.23, n ? 0.17 : -0.11, n ? 0.3 : 0.4, [0.12, -0.35, 0.02], FOCUS.center, 0.12) },
    { s: 'how', at: 0.38, pose: P(n ? -0.24 : 0.09, n ? 0.3 : 0.14, n ? 0.2 : 0.25, [0.3, 0.22, -0.2]) },
    { s: 'how', at: 0.62, pose: P(n ? -0.24 : 0.09, n ? 0.3 : 0.14, n ? 0.2 : 0.25, [0.3, 0.32, -0.2]) },
    { s: 'how', at: 0.8, pose: P(n ? 0 : 0.23, n ? 0.16 : -0.06, n ? 0.32 : 0.44, [0.08, -0.5, 0]) },
    { s: 'how', at: 1, pose: P(n ? 0 : 0.23, n ? 0.16 : -0.06, n ? 0.32 : 0.44, [0.08, -0.36, 0]) },

    // 05 – 06 — the device hands over to the software prototype
    { s: 'personal', at: 0, pose: P(n ? 0 : 0.23, -1.06, 0.44, [0.08, -0.1, 0], FOCUS.center, 1, true), linear: true },
    { s: 'final', at: -1, pose: P(0, 1.0, 0.44, [0.3, -1.1, 0], FOCUS.center, 1, true) },

    // 07 — final statement
    { s: 'final', at: 0, pose: P(0, -0.15, 0.44, [0.1, -0.42, 0.02]) },
  ];
}

const out: Pose = P(0, 0, 0.5, [0, 0, 0]);

export function currentPose(): Pose {
  const dbg = (window as any).__pose as Pose | undefined;
  if (dbg) return dbg;
  const list = stops().filter((k) => sections[k.s]);
  if (!list.length) {
    out.hidden = true;
    return out;
  }
  const y = view.y;
  const abs = list.map((k) => absOf(k.s, k.at));
  let i = 0;
  while (i < list.length - 1 && y >= abs[i + 1]) i++;
  const a = list[i];
  const b = list[Math.min(i + 1, list.length - 1)];
  const pa = typeof a.pose === 'function' ? a.pose() : a.pose;
  const pb = typeof b.pose === 'function' ? b.pose() : b.pose;
  const span = abs[Math.min(i + 1, list.length - 1)] - abs[i];
  let t = span > 0.5 ? Math.min(1, Math.max(0, (y - abs[i]) / span)) : 0;
  if (!b.linear) t = smoother(t);

  out.x = lerp(pa.x, pb.x, t);
  out.y = lerp(pa.y, pb.y, t);
  // scale feels linear when interpolated logarithmically
  out.size = Math.exp(lerp(Math.log(pa.size), Math.log(pb.size), t));
  for (let j = 0; j < 3; j++) {
    out.rot[j] = lerp(pa.rot[j], pb.rot[j], t);
    out.focus[j] = lerp(pa.focus[j], pb.focus[j], t);
  }
  out.led = lerp(pa.led, pb.led, t);
  out.hidden = (pa.hidden && pb.hidden) || (pa.hidden && t === 0) || (b === a && pa.hidden);
  return out;
}
