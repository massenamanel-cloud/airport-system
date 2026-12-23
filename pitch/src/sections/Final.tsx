import { useEffect, useRef } from 'react';
import { easeOut, onTick, range, sections } from '../lib/engine';
import { Wordmark } from '../components/Wordmark';

export function Final() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const copy = el.querySelector<HTMLElement>('.final-copy')!;
    const foot = el.querySelector<HTMLElement>('.final-foot')!;
    return onTick(() => {
      const s = sections.final;
      if (!s || !s.inView) return;
      const a = easeOut(range(s.enter, 0.72, 1));
      copy.style.opacity = String(a);
      copy.style.transform = `translate3d(0, ${(1 - a) * 36}px, 0)`;
      foot.style.opacity = String(range(s.enter, 0.9, 1));
    });
  }, []);

  return (
    <section className="final" data-section="final" ref={root}>
      <div className="final-copy">
        <Wordmark />
        <h2 className="display">Imagine a quieter world.</h2>
        <a className="btn btn-dark final-btn" href="/terminal.html">
          Open the airport software <span className="arrow">→</span>
        </a>
      </div>
      <footer className="final-foot">
        <span className="mono">Aside · a concept for 2036</span>
        <span className="mono">Prototype: routing, voice and proximity are simulated in software. The device is a hardware design study.</span>
      </footer>
    </section>
  );
}
