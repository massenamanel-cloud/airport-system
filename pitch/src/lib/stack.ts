import { clamp01, onTick, sections, smooth, view } from './engine';

/**
 * Between the later slides nothing scrolls past: the slide you leave stays
 * where it is and fades out, then the next one fades in at the same place,
 * the way the pinned slides before them change.
 */
const PAIRS: [string, string][] = [
  ['how', 'personal'],
  ['personal', 'demo'],
  ['demo', 'functions'],
  ['functions', 'outcome'],
  ['outcome', 'final'],
];
const DRIFT = 26;

export function startStack() {
  const held = new Set<string>();
  const clear = (el: HTMLElement) => {
    el.style.transform = '';
    el.style.opacity = '';
  };
  return onTick(() => {
    for (const [a, b] of PAIRS) {
      const cur = sections[a];
      const next = sections[b];
      if (!cur || !next) continue;
      const k = (view.y + view.vh - next.top) / view.vh; // 0 … 1 while changing from a to b
      if (k > 0 && k < 1) {
        held.add(a);
        const out = smooth(clamp01(k / 0.46));
        const inn = smooth(clamp01((k - 0.54) / 0.46));
        // both are held on the screen; only their opacity changes
        const hold = Math.max(0, view.y - (cur.top + cur.height - view.vh));
        cur.el.style.transform = `translate3d(0, ${hold - out * DRIFT}px, 0)`;
        cur.el.style.opacity = String(1 - out);
        next.el.style.transform = `translate3d(0, ${view.y - next.top + (1 - inn) * DRIFT}px, 0)`;
        next.el.style.opacity = String(inn);
      } else if (held.has(a)) {
        held.delete(a);
        clear(cur.el);
        clear(next.el);
      }
    }
  });
}
