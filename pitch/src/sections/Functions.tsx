import { useEffect, useRef, useState } from 'react';
import { easeOut, onTick, range, sections, window4 } from '../lib/engine';
import { speak, stopSpeaking } from '../lib/voice';
import { FnScene, fnShow } from '../three/FnScenes';
import { stepEls } from '../three/steps';

/**
 * What else the same connection makes possible. Built like "How it works":
 * the slide stays put, three steps change in place, and on the stage the
 * people act each function out.
 */
const ITEMS = [
  {
    id: 'child',
    n: '01',
    title: 'Child alert.',
    body: 'A child wanders off. The child is told to wait, the parent is told where they are. Automatically.',
    text: 'Hey Max, you’re getting a little far away. Please stay where you are. Mum is coming.',
    caps: ['Max is by your side', 'Max left your side', 'Both are told', 'Together again'],
  },
  {
    id: 'way',
    n: '02',
    title: 'Wayfinding.',
    body: 'Aside knows where your gate is. It tells you when to leave and where to turn.',
    text: 'Your gate is eight minutes away. Turn left after the coffee bar.',
    caps: ['8 minutes to gate B12', 'Turn left after the coffee bar', 'Straight ahead', 'You are at gate B12'],
  },
  {
    id: 'ask',
    n: '03',
    title: 'Ask Aside.',
    body: 'An assistant that knows this airport. No searching, no queue at the information desk.',
    text: 'The nearest coffee bar is two minutes ahead on your left, right next to gate B12.',
    caps: ['Just ask', '“Where can I get a coffee?”', 'Aside is answering', 'Answered in your ear'],
  },
];

export function Functions() {
  const root = useRef<HTMLElement>(null);
  const [playing, setPlaying] = useState(-1);
  useEffect(() => () => stopSpeaking(), []);

  const play = async (i: number) => {
    if (playing === i) {
      stopSpeaking();
      setPlaying(-1);
      return;
    }
    setPlaying(i);
    await speak(ITEMS[i].text, 'en');
    setPlaying((p) => (p === i ? -1 : p));
  };

  useEffect(() => {
    const el = root.current!;
    const head = el.querySelector<HTMLElement>('.how-text')!;
    const steps = Array.from(el.querySelectorAll<HTMLElement>('.how-step'));
    const scenes = Array.from(el.querySelectorAll<HTMLElement>('.fn-scene'));
    const says = Array.from(el.querySelectorAll<HTMLElement>('.fn-say'));
    const bar = el.querySelector<HTMLElement>('.how-bar i')!;
    let step = -1;
    return onTick(() => {
      const s = sections.functions;
      if (!s || !s.inView) return;
      const p = s.p;
      const hIn = easeOut(range(s.enter, 0.4, 1));
      head.style.opacity = String(hIn);
      head.style.transform = `translate3d(0, ${(1 - hIn) * 40}px, 0)`;

      const now = p < 0.33 ? 0 : p < 0.67 ? 1 : 2;
      if (now !== step) {
        step = now;
        steps.forEach((st, i) => st.classList.toggle('is-active', i === now));
        stopSpeaking();
        setPlaying(-1);
      }
      bar.style.transform = `scaleY(${0.34 + p * 0.66})`;

      // the three scenes change in place
      fnShow[0] = 1 - range(p, 0.27, 0.34);
      fnShow[1] = window4(p, 0.32, 0.39, 0.61, 0.68);
      fnShow[2] = range(p, 0.66, 0.73);
      scenes.forEach((sc, i) => {
        const o = fnShow[i];
        sc.style.opacity = String(o);
        sc.style.visibility = o > 0.01 ? 'visible' : 'hidden';
        sc.style.transform = `scale(${0.965 + 0.035 * easeOut(o)})`;
        says[i].style.opacity = String(o);
        says[i].style.visibility = o > 0.01 ? 'visible' : 'hidden';
        says[i].style.transform = `translate3d(0, ${(1 - o) * 18}px, 0)`;
      });
    });
  }, []);

  return (
    <section className="functions" data-section="functions" ref={root}>
      <div className="pin">
        <div className="how-text">
          <p className="mono">Functions</p>
          <h2 className="display">
            And while
            <br />
            it is in
            <br />
            your ear.
          </h2>
          <div className="how-steps">
            <span className="how-bar">
              <i />
            </span>
            {ITEMS.map((f) => (
              <div className="how-step" key={f.id}>
                <span className="mono">{f.n}</span>
                <div>
                  <h3>{f.title}</h3>
                  <p>{f.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="fn-stage">
          {ITEMS.map((f, i) => {
            const Scene = FnScene[i];
            return (
              <div className="fn-scene" key={f.id}>
                <Scene />
              </div>
            );
          })}
          {ITEMS.map((f, i) => (
            <button key={f.id} className={`fn-say ${playing === i ? 'is-on' : ''}`} ref={(el) => void (stepEls[f.id] = el)} onClick={() => play(i)}>
              <span className="fn-cap mono">
                <i />
                {f.caps.map((c, k) => (
                  <b key={c} className={`fn-cap-${k}`}>
                    {c}
                  </b>
                ))}
              </span>
              <span className="listen-msg">“{f.text}”</span>
              <span className="fn-play mono">{playing === i ? '❚❚ Playing' : '▶ Hear it'}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
