import { useEffect, useRef } from 'react';
import { easeOut, onTick, range, sections } from '../lib/engine';
import { OutcomeScene, outcome } from '../three/OutcomeScenes';

/**
 * The conclusion. One room, two moments: the queue at the information desk,
 * and then nobody at it.
 */
const STEPS = [
  {
    n: '01',
    title: 'Today.',
    body: 'Everyone queues to ask the same question. Staff answer it all day long.',
  },
  {
    n: '02',
    title: 'With Aside.',
    body: 'The answer is already in your ear. No queue for passengers, lower staffing costs for the airport.',
  },
];

export function Outcome() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const head = el.querySelector<HTMLElement>('.how-text')!;
    const stage = el.querySelector<HTMLElement>('.oc-stage')!;
    const steps = Array.from(el.querySelectorAll<HTMLElement>('.how-step'));
    const bar = el.querySelector<HTMLElement>('.how-bar i')!;
    let step = -1;
    return onTick(() => {
      const s = sections.outcome;
      if (!s) return;
      if (!s.inView) {
        outcome.flow = false;
        return;
      }
      const hIn = easeOut(range(s.enter, 0.4, 1));
      head.style.opacity = String(hIn);
      head.style.transform = `translate3d(0, ${(1 - hIn) * 40}px, 0)`;
      stage.style.opacity = String(hIn);
      const now = s.p < 0.5 ? 0 : 1;
      outcome.flow = now === 1;
      if (now !== step) {
        step = now;
        steps.forEach((st, i) => st.classList.toggle('is-active', i === now));
        el.dataset.step = String(now);
      }
      bar.style.transform = `scaleY(${0.5 + range(s.p, 0.35, 0.65) * 0.5})`;
    });
  }, []);

  return (
    <section className="outcome" data-section="outcome" ref={root}>
      <div className="pin">
        <div className="how-text">
          <p className="mono">The result</p>
          <h2 className="display">
            Less asking.
            <br />
            Less waiting.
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
        <div className="oc-stage" aria-hidden>
          <OutcomeScene />
        </div>
      </div>
    </section>
  );
}
