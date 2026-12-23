import { useEffect, useRef } from 'react';
import { easeOut, onTick, range, sections, smooth } from '../lib/engine';
import { goTo } from '../components/Nav';

export function Hero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!;
    const l1 = q('.hero-l1');
    const l2 = q('.hero-l2');
    const l3 = q('.hero-l3');
    const word2 = q('.hero-l2 .w');
    const tile = q('.hero-tile');
    const below = q('.hero-below');
    const foot = q('.hero-foot');
    const closing = q('.hero-closing');

    return onTick(() => {
      const s = sections.hero;
      if (!s || !s.inView) return;
      const p = s.p;
      const a = smooth(range(p, 0, 0.5));
      const fade = 1 - range(p, 0.05, 0.36);
      l1.style.transform = `translate3d(0, ${-a * 34}vh, 0) scale(${1 + a * 0.08})`;
      l3.style.transform = `translate3d(0, ${a * 34}vh, 0) scale(${1 + a * 0.08})`;
      word2.style.transform = `translate3d(${-a * 22}vw, 0, 0)`;
      l1.style.opacity = l3.style.opacity = word2.style.opacity = String(fade);
      l2.style.transform = `translate3d(0, ${-a * 1.5}vh, 0)`;
      tile.style.opacity = String(1 - range(p, 0, 0.14));
      tile.style.transform = `scale(${1 + range(p, 0, 0.2) * 0.5})`;
      const b = 1 - range(p, 0, 0.12);
      below.style.opacity = foot.style.opacity = String(b);
      below.style.transform = `translate3d(0, ${(1 - b) * 24}px, 0)`;
      below.style.pointerEvents = b < 0.5 ? 'none' : '';
      const c = easeOut(range(p, 0.62, 0.86));
      closing.style.opacity = String(c);
      closing.style.transform = `translate3d(0, ${(1 - c) * 28}px, 0)`;
    });
  }, []);

  return (
    <section className="hero" data-section="hero" ref={root}>
      <div className="pin">
        <h1 className="hero-title" aria-label="Public spaces. Personal communication.">
          <span className="hero-line hero-l1" aria-hidden>
            Public
            <span className="tile tile-board">
              <span className="board">
                <b>B12</b>
                <i />
                <i />
              </span>
            </span>
            spaces.
          </span>
          <span className="hero-line hero-l2" aria-hidden>
            <span className="w">Personal</span>
            <span className="hero-slot" id="hero-slot">
              <span className="hero-tile" />
            </span>
          </span>
          <span className="hero-line hero-l3" aria-hidden>
            <span className="tile tile-wave">
              <span className="bars">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
            </span>
            communication.
          </span>
        </h1>

        <div className="hero-below">
          <p className="hero-sub">
            A personal audio experience
            <br />
            for the world’s busiest places.
          </p>
          <div className="hero-cta">
            <button className="btn btn-dark" onClick={() => goTo('demo')}>
              Experience Aside
            </button>
            <button className="btn btn-soft" onClick={() => goTo('how', 0.12)}>
              See how it works <span className="arrow">→</span>
            </button>
          </div>
        </div>

        <p className="hero-closing">Hear what matters.</p>

        <div className="hero-foot">
          <span className="mono">A concept for 2036</span>
          <span className="mono">Scroll</span>
        </div>
      </div>
    </section>
  );
}
