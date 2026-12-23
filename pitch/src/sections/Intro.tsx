import { useEffect, useRef, useState } from 'react';
import { easeOut, onTick, range, sections, window4 } from '../lib/engine';
import { intro } from '../lib/fx';
import { terminal } from '../lib/terminal';
import { CrowdScene } from '../three/CrowdScene';

/**
 * The pitch opens without a word on screen that the presenter isn't saying:
 *   1  the terminal from above, one person in red
 *   2  the camera goes to that person
 *   3  "Close your eyes." – two loud announcements over terminal noise
 *   4  "Open your eyes." – neither of them was for you
 */
export function Intro() {
  const root = useRef<HTMLElement>(null);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const q = (s: string) => el.querySelector<HTMLElement>(s)!;
    const start = q('.intro-start');
    const you = q('.intro-you');
    const dark = q('.intro-dark');
    const close = q('.intro-close');
    const open = q('.intro-open');
    let playing = false;

    return onTick(() => {
      const s = sections.intro;
      if (!s) return;
      if (!s.inView) {
        if (playing) {
          playing = false;
          terminal.hush(0.3);
        }
        intro.dark = false;
        terminal.crowd(0);
        return;
      }
      const p = s.p;
      intro.zoom = range(p, 0.03, 0.3);

      start.style.opacity = String(1 - range(p, 0, 0.08));
      you.style.opacity = String(window4(p, 0.24, 0.31, 0.37, 0.43));

      const d = window4(p, 0.38, 0.5, 0.7, 0.84);
      dark.style.opacity = String(d);
      intro.dark = d > 0.5;
      const c = window4(p, 0.44, 0.52, 0.66, 0.72);
      close.style.opacity = String(c);
      close.style.transform = `translate3d(0, ${(1 - easeOut(range(p, 0.44, 0.52))) * 24}px, 0)`;

      const o = easeOut(range(p, 0.86, 0.97));
      open.style.opacity = String(o);
      open.style.transform = `translate3d(0, ${(1 - o) * 26}px, 0)`;

      // the terminal is never silent: a murmur from the start, loud in the dark, soft afterwards
      terminal.crowd(p > 0.8 ? 0.14 : p > 0.42 ? 0.95 : 0.3);

      // the announcements start by themselves once the room is dark
      const inDark = p > 0.5 && p < 0.72;
      if (inDark && !playing) {
        playing = true;
        terminal.announceTwo().then((ok) => setBlocked(!ok));
      } else if (!inDark && playing) {
        playing = false;
        terminal.hush(0.8);
        setBlocked(false);
      }
    });
  }, []);

  // browsers only allow sound after a key press or click: take the next one
  useEffect(() => {
    if (!blocked) return;
    const retry = () => terminal.announceTwo().then((ok) => setBlocked(!ok));
    window.addEventListener('keydown', retry, { once: true });
    window.addEventListener('pointerdown', retry, { once: true });
    return () => {
      window.removeEventListener('keydown', retry);
      window.removeEventListener('pointerdown', retry);
    };
  }, [blocked]);

  return (
    <section className="intro" data-section="intro" ref={root}>
      <div className="pin">
        <CrowdScene />

        <p className="intro-start mono">Terminal 1 · this afternoon</p>
        <p className="intro-you">You.</p>

        <div className="intro-dark" />
        <div className="intro-close">
          <h2 className="display">Close your eyes.</h2>
          <div className="intro-bars" aria-hidden>
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          {blocked && (
            <button
              className="intro-sound"
              onClick={() => terminal.announceTwo().then((ok) => setBlocked(!ok))}
            >
              Press any key or click here for sound
            </button>
          )}
        </div>

        <div className="intro-open">
          <h2 className="display">
            Two announcements.
            <br />
            Neither was for you.
          </h2>
        </div>
      </div>
    </section>
  );
}
