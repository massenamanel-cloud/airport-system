import { useEffect, useRef } from 'react';
import { easeOut, onTick, range, sections } from '../lib/engine';
import { OnlyScene, only } from '../three/OnlyScene';

/**
 * The most important slide: one announcement, and who has to hear it.
 * Today the loudspeaker tells everyone. With Aside it reaches the three
 * people it concerns, and the room stays quiet.
 */
const STEPS = [
  {
    n: '01',
    title: 'Today: everyone hears it.',
    body: 'One gate change for flight AZ 133. The loudspeaker tells the whole terminal, and three people needed it.',
  },
  {
    n: '02',
    title: 'With Aside: only who it concerns.',
    body: 'The same gate change reaches three people, by name, in their language. Everyone else hears nothing.',
  },
];

export function Only() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const head = el.querySelector<HTMLElement>('.how-text')!;
    const stage = el.querySelector<HTMLElement>('.only-stage')!;
    const count = el.querySelector<HTMLElement>('.only-count')!;
    const steps = Array.from(el.querySelectorAll<HTMLElement>('.how-step'));
    const bar = el.querySelector<HTMLElement>('.how-bar i')!;
    const num = el.querySelector<HTMLElement>('.only-num')!;
    let step = -1;
    let shown = 16;
    let timer = 0;
    return onTick(() => {
      const s = sections.demo;
      if (!s) return;
      if (!s.inView) {
        only.aside = false;
        return;
      }
      const hIn = easeOut(range(s.enter, 0.4, 1));
      head.style.opacity = String(hIn);
      head.style.transform = `translate3d(0, ${(1 - hIn) * 40}px, 0)`;
      stage.style.opacity = String(hIn);
      count.style.opacity = String(hIn);
      const now = s.p < 0.5 ? 0 : 1;
      only.aside = now === 1;
      if (now !== step) {
        step = now;
        steps.forEach((st, i) => st.classList.toggle('is-active', i === now));
        el.dataset.step = String(now);
        // the number counts down to the three it concerns (or back up)
        window.clearInterval(timer);
        const to = now ? 3 : 16;
        timer = window.setInterval(() => {
          shown += Math.sign(to - shown);
          num.textContent = String(shown);
          if (shown === to) window.clearInterval(timer);
        }, 45);
      }
      bar.style.transform = `scaleY(${0.5 + range(s.p, 0.35, 0.65) * 0.5})`;
    });
  }, []);

  return (
    <section className="only" data-section="demo" data-step="0" ref={root}>
      <div className="pin">
        <div className="how-text">
          <p className="mono">The idea</p>
          <h2 className="display">
            Only the
            <br />
            announcements
            <br />
            you need.
          </h2>
          <div className="how-steps">
            <span className="how-bar">
              <i />
            </span>
            {STEPS.map((s) => (
              <div className="how-step" key={s.n}>
                <span className="mono">{s.n}</span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="only-stage" aria-hidden>
          <OnlyScene />
        </div>
        <p className="only-count" aria-live="polite">
          <b className="only-num">16</b>
          <span>
            of 16 people
            <br />
            hear the announcement
          </span>
        </p>
      </div>
    </section>
  );
}
