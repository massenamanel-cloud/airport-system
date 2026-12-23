import { useEffect, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { absOf, lenis, onTick, sections, view } from '../lib/engine';

/**
 * The story moves one stop at a time: with the Next button on screen, the
 * arrow keys, Space, or the PageUp / PageDown keys a presenter clicker
 * sends. Pressing again while a change is still running simply moves on.
 */

// [section, position inside it, seconds to arrive when moving forward]
const STOPS: [string, number, number][] = [
  ['intro', 0, 1.2], // the airport from above
  ['intro', 0.33, 2.6], // … down to the one in red
  ['intro', 0.6, 1.5], // "Close your eyes."
  ['intro', 1, 1.6], // "Open your eyes."
  ['problem', 0.6, 1.5], // "Why should everyone hear everything?"
  ['hero', 0, 1.4], // Aside
  ['product', 0.5, 1.8], // the device
  ['how', 0.12, 1.4],
  ['how', 0.56, 1.6],
  ['how', 0.93, 1.4],
  ['personal', 0, 1.1], // by name
  ['demo', 0.06, 1.1], // today: the loudspeaker tells everyone
  ['demo', 0.94, 1.0], // with Aside: only the three it concerns
  ['functions', 0.12, 1.1], // child alert
  ['functions', 0.5, 1.0], // wayfinding
  ['functions', 0.88, 1.0], // ask Aside
  ['outcome', 0.06, 1.1], // today: the queue
  ['outcome', 0.94, 1.0], // with Aside: the queue dissolves
  ['final', 0, 1.3],
];

const CHAPTERS: [string, string][] = [
  ['intro', 'The airport'],
  ['problem', 'The problem'],
  ['hero', 'Aside'],
  ['product', 'The device'],
  ['how', 'How it works'],
  ['personal', 'Personal'],
  ['demo', 'Only what you need'],
  ['functions', 'Functions'],
  ['outcome', 'The result'],
  ['final', 'A quieter world'],
];

type Stop = { y: number; dur: number };

function stops(): Stop[] {
  const list: Stop[] = [];
  for (const [id, at, dur] of STOPS) {
    const s = sections[id];
    if (!s) continue;
    list.push({ y: Math.round(absOf(id, at)), dur });
    // an interactive chapter taller than the screen gets a second stop at its lower edge
    if (id === 'personal' && s.height > view.vh + 90) {
      list.push({ y: Math.round(s.top + s.height - view.vh), dur: 1.2 });
    }
  }
  return list.sort((a, b) => a.y - b.y);
}

let busy = false;
let release = 0;
let target = -1; // the stop we are at, or on the way to

/** the stop the page is standing on (or has just passed) */
function current(list: Stop[]) {
  const y = window.scrollY;
  let i = 0;
  list.forEach((s, k) => {
    if (s.y <= y + 8) i = k;
  });
  return i;
}

export function step(dir: 1 | -1) {
  if (!lenis) return;
  const list = stops();
  if (!list.length) return;
  // pressed again while still moving: go on from where we were heading, without waiting
  const from = busy && target >= 0 ? target : current(list);
  const standing = busy || Math.abs(window.scrollY - list[from].y) <= 8;
  const to = Math.max(0, Math.min(list.length - 1, dir > 0 ? from + 1 : standing ? from - 1 : from));
  if (to === from && standing) return;
  let dur = dir > 0 ? list[to].dur : Math.min(list[Math.min(list.length - 1, to + 1)].dur, 1.2);
  if (busy) dur = Math.min(dur, 0.8);
  go(list[to].y, dur, to);
}

function go(y: number, dur: number, stop = -1) {
  if (!lenis) return;
  target = stop; // a jump from the chapter rail has no stop of its own
  busy = true;
  window.clearTimeout(release);
  const done = () => {
    busy = false;
  };
  lenis.scrollTo(y, {
    duration: dur,
    easing: (t: number) => 0.5 - Math.cos(Math.PI * t) / 2,
    lock: true,
    force: true,
    onComplete: done,
  });
  release = window.setTimeout(done, dur * 1000 + 60);
}

export function Presenter() {
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState({ i: 0, n: STOPS.length });

  useEffect(() => {
    // ── wheel / trackpad: switched off on purpose ─────────────────
    // Swiping was unreliable on stage. The page moves with the Next button,
    // the arrow keys, Space or a clicker; a stray swipe does nothing.
    const wheel = (e: WheelEvent) => e.preventDefault();
    window.addEventListener('wheel', wheel, { passive: false });

    // ── keyboard / clicker ────────────────────────────────────────
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      const onButton = el?.tagName === 'BUTTON';
      if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !onButton && !e.shiftKey)) {
        e.preventDefault();
        step(1);
      } else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && !onButton && e.shiftKey)) {
        e.preventDefault();
        step(-1);
      } else if (k === 'Home') {
        e.preventDefault();
        go(0, 2);
      } else if (k === 'End') {
        e.preventDefault();
        go(absOf('final', 0), 2);
      }
    };
    window.addEventListener('keydown', key);

    let lastIdx = -1;
    let lastY = -1;
    const off = onTick(() => {
      if (view.y !== lastY) {
        lastY = view.y;
        const list = stops();
        const i = busy && target >= 0 ? target : current(list);
        setPos((p) => (p.i === i && p.n === list.length ? p : { i, n: list.length }));
      }
      let idx = 0;
      CHAPTERS.forEach(([id], i) => {
        const s = sections[id];
        if (s && view.y + view.vh * 0.5 >= s.top) idx = i;
      });
      if (idx !== lastIdx) {
        lastIdx = idx;
        setActive(idx);
      }
    });
    return () => {
      window.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', key);
      off();
    };
  }, []);

  const press = (dir: 1 | -1) => (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    step(dir);
  };

  return (
    <>
      <div className="deck" aria-label="Slides">
        <button className="deck-back" onClick={press(-1)} disabled={pos.i === 0} aria-label="Back">
          ←
        </button>
        <button className="deck-next" onClick={press(1)} disabled={pos.i >= pos.n - 1}>
          Next <span aria-hidden>→</span>
        </button>
        <span className="deck-count mono">
          {String(pos.i + 1).padStart(2, '0')} / {String(pos.n).padStart(2, '0')}
        </span>
      </div>
      <nav className="rail" aria-label="Chapters">
      {CHAPTERS.map(([id, label], i) => (
        <button
          key={id}
          className={i === active ? 'is-active' : ''}
          onClick={(e) => {
            e.currentTarget.blur();
            const first = STOPS.find(([s]) => s === id)!;
            go(absOf(id, first[1]), 2);
          }}
          aria-label={label}
        >
          <span>{label}</span>
          <i />
        </button>
      ))}
      </nav>
    </>
  );
}

/** used by the navigation links */
export const jumpTo = (id: string, at = 0) => go(absOf(id, at), 2);
