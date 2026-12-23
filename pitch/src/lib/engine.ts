import Lenis from 'lenis';
import { advance } from '@react-three/fiber';

/**
 * One loop drives everything: smooth scroll → section progress → DOM
 * animation callbacks → the WebGL frame. Keeping them in a single
 * requestAnimationFrame keeps DOM-tracked 3D perfectly in sync.
 */

export type SectionInfo = {
  el: HTMLElement;
  top: number;
  height: number;
  /** 0 → 1 while the section is pinned (top at viewport top → bottom at viewport bottom) */
  p: number;
  /** 0 → 1 while the section slides in from the bottom edge */
  enter: number;
  inView: boolean;
};

export const view = {
  y: 0,
  vw: 1,
  vh: 1,
  t: 0,
  dt: 0.016,
  /** pointer, −1 … 1 from viewport centre (smoothed) */
  mx: 0,
  my: 0,
  rawMx: 0,
  rawMy: 0,
  /** the WebGL stage's own rectangle, measured every frame (same space as getBoundingClientRect) */
  cl: 0,
  ct: 0,
  cw: 1,
  ch: 1,
};

export const sections: Record<string, SectionInfo> = {};

type Tick = (t: number, dt: number) => void;
const ticks = new Set<Tick>();
export const onTick = (fn: Tick) => {
  ticks.add(fn);
  return () => {
    ticks.delete(fn);
  };
};

export let lenis: Lenis | null = null;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** progress of v between a and b, clamped */
export const range = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
/** fades in over [a,b], holds, fades out over [c,d] */
export const window4 = (v: number, a: number, b: number, c: number, d: number) =>
  Math.min(range(v, a, b), 1 - range(v, c, d));

export function measure() {
  view.vw = document.documentElement.clientWidth;
  view.vh = window.innerHeight;
  const y = window.scrollY;
  document.querySelectorAll<HTMLElement>('[data-section]').forEach((el) => {
    const id = el.dataset.section!;
    // layout position, untouched by any transform a slide is wearing mid-transition
    let top = 0;
    for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) top += n.offsetTop;
    const prev = sections[id];
    sections[id] = {
      el,
      top,
      height: el.offsetHeight,
      p: prev?.p ?? 0,
      enter: prev?.enter ?? 0,
      inView: prev?.inView ?? false,
    };
  });
}

function update() {
  const y = window.scrollY;
  view.y = y;
  for (const id in sections) {
    const s = sections[id];
    s.p = clamp01((y - s.top) / Math.max(1, s.height - view.vh));
    s.enter = clamp01((y + view.vh - s.top) / view.vh);
    s.inView = y + view.vh > s.top && y < s.top + s.height;
  }
}

/** absolute scroll position for a point inside a section.
 *  at ≥ 0: fraction of the pinned travel. at < 0: fraction of a viewport before the pin. */
export function absOf(id: string, at: number) {
  const s = sections[id];
  if (!s) return 0;
  return at >= 0 ? s.top + at * Math.max(0, s.height - view.vh) : s.top + at * view.vh;
}

export function scrollToAbs(y: number, immediate = false) {
  if (lenis) {
    const dist = Math.abs(y - window.scrollY);
    lenis.scrollTo(y, {
      immediate,
      duration: Math.min(2.4, Math.max(1.1, dist / 1400)),
      easing: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
      force: true,
    });
  } else window.scrollTo(0, y);
}

let started = false;
export function startEngine() {
  if (started) return;
  started = true;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Lenis only animates; wheel and trackpad input is handled by the stepper
  // (components/Presenter), which moves the story one stop at a time.
  lenis = new Lenis({ autoRaf: false, lerp: reduce ? 1 : 0.11, virtualScroll: () => false });

  if (import.meta.env.DEV) {
    Object.assign(window as any, { __sections: sections, __view: view });
    (window as any).__go = (id: string, at = 0) => lenis!.scrollTo(absOf(id, at), { immediate: true, force: true });
  }

  measure();
  const ro = new ResizeObserver(() => measure());
  ro.observe(document.body);
  window.addEventListener('resize', measure);
  document.fonts?.ready.then(measure);

  window.addEventListener(
    'pointermove',
    (e) => {
      view.rawMx = (e.clientX / view.vw) * 2 - 1;
      view.rawMy = (e.clientY / view.vh) * 2 - 1;
    },
    { passive: true },
  );

  let last = performance.now();
  let reported = 0;
  const report = (err: unknown) => {
    if (reported++ < 5) console.error(err);
  };
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    view.t = now / 1000;
    view.dt = dt;
    lenis!.raf(now);
    update();
    const k = 1 - Math.exp(-dt * 5);
    view.mx += (view.rawMx - view.mx) * k;
    view.my += (view.rawMy - view.my) * k;
    // one failing part must never stop the whole presentation
    ticks.forEach((fn) => {
      try {
        fn(view.t, dt);
      } catch (err) {
        report(err);
      }
    });
    try {
      advance(view.t);
    } catch (err) {
      report(err);
    }
  };
  requestAnimationFrame(loop);
}
