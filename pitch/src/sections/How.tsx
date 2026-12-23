import { useEffect, useRef } from 'react';
import { easeOut, onTick, range, sections, smooth, window4 } from '../lib/engine';
import { fx } from '../lib/fx';

const STEPS = [
  {
    n: '01',
    title: 'Check in.',
    body: 'With your ticket you get an Aside from the station. Or you simply use your own earbuds.',
  },
  {
    n: '02',
    title: 'Connect your journey.',
    body: 'Tap it against your boarding pass. You choose what the airport may know.',
  },
  {
    n: '03',
    title: 'Hear what matters.',
    body: 'Put your phone away. The airport now speaks to you, in your language, only when it concerns you.',
  },
];

export function How() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const q = <T extends Element>(s: string) => el.querySelector<T>(s)!;
    const head = q<HTMLElement>('.how-text');
    const steps = Array.from(el.querySelectorAll<HTMLElement>('.how-step'));
    const dock = q<HTMLElement>('.dock');
    const phone = q<HTMLElement>('.phone');
    const pair = q<HTMLElement>('.pair');
    const pairLabel = q<HTMLElement>('.pair-label');
    const pairSub = q<HTMLElement>('.pair-sub');
    const listen = q<HTMLElement>('.listen');
    const ret = q<HTMLElement>('.how-return');
    const bar = q<HTMLElement>('.how-bar i');
    let state = '';
    let step = -1;

    return onTick(() => {
      const s = sections.how;
      if (!s) return;
      const live = s.inView && s.enter > 0.45 && !(sections.personal && sections.personal.enter > 0.98);
      if (!live) {
        if (fx.ledMode !== 'pose') fx.ledMode = 'pose';
        if (!s.inView) return;
      }
      const p = s.p;

      const hIn = easeOut(range(s.enter, 0.4, 1));
      head.style.opacity = String(hIn);
      head.style.transform = `translate3d(0, ${(1 - hIn) * 40}px, 0)`;

      const now = p < 0.3 ? 0 : p < 0.7 ? 1 : 2;
      if (now !== step) {
        step = now;
        steps.forEach((st, i) => st.classList.toggle('is-active', i === now));
      }
      bar.style.transform = `scaleY(${p})`;

      // 01 — station
      const d = hIn * (1 - range(p, 0.2, 0.3));
      dock.style.opacity = String(d);
      dock.style.transform = `translate3d(0, ${(1 - hIn) * 40 + range(p, 0.2, 0.3) * 30}px, 0)`;

      // 02 — boarding pass + pairing
      const ph = window4(p, 0.27, 0.37, 0.66, 0.74);
      const phIn = easeOut(range(p, 0.27, 0.37));
      const phOut = smooth(range(p, 0.66, 0.74));
      phone.style.opacity = String(ph);
      phone.style.transform = `translate3d(0, ${(1 - phIn) * 12 + phOut * 14}vh, 0) rotate(${(1 - phIn) * 3 - phOut * 2}deg)`;
      phone.style.visibility = ph > 0.001 ? 'visible' : 'hidden';

      const st = p < 0.43 ? 'idle' : p < 0.5 ? 'pairing' : 'connected';
      if (live) fx.ledMode = p < 0.43 ? 'off' : p < 0.5 ? 'pulse' : 'on';
      if (st !== state) {
        state = st;
        pair.dataset.state = st;
        pairLabel.textContent = st === 'idle' ? 'Hold Aside near your phone' : st === 'pairing' ? 'Pairing…' : 'Connected to OS 455';
        pairSub.textContent =
          st === 'idle' ? 'Tap to connect your journey' : st === 'pairing' ? 'Sharing only what you allow' : 'Aside will speak English';
      }

      // 03 — listening
      const l = easeOut(range(p, 0.76, 0.86));
      listen.style.opacity = String(l);
      listen.style.transform = `translate3d(0, ${(1 - l) * 24}px, 0)`;
      ret.style.opacity = String(range(p, 0.9, 0.97));
    });
  }, []);

  return (
    <section className="how" data-section="how" ref={root}>
      <div className="pin">
        <div className="how-text">
          <p className="mono">How it works</p>
          <h2 className="display">
            Check in.
            <br />
            Connect.
            <br />
            Go.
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

        <div className="how-stage" aria-hidden>
          {/* 01 — the station */}
          <div className="dock">
            <div className="dock-base">
              <span className="well" />
              <span className="well is-empty" />
              <span className="well" />
            </div>
            <div className="dock-meta">
              <span className="mono">Station 04 · Departures</span>
              <span className="mono dock-ok">
                <i /> Charged · Sanitised
              </span>
            </div>
          </div>

          {/* 02 — the airport app */}
          <div className="phone">
            <div className="phone-screen">
              <div className="phone-status">
                <span>9:41</span>
                <span className="phone-island" />
                <span>5G</span>
              </div>
              <p className="phone-title">Your journey</p>
              <div className="pass">
                <div className="pass-top">
                  <span className="mono">Boarding pass</span>
                  <span className="mono">OS 455</span>
                </div>
                <div className="pass-route">
                  <div>
                    <b>VIE</b>
                    <span>Vienna</span>
                  </div>
                  <span className="pass-plane">
                    <i />
                  </span>
                  <div>
                    <b>LHR</b>
                    <span>London</span>
                  </div>
                </div>
                <div className="pass-grid">
                  <div>
                    <span className="mono">Passenger</span>
                    <b>Matheo P.</b>
                  </div>
                  <div>
                    <span className="mono">Gate</span>
                    <b>B12</b>
                  </div>
                  <div>
                    <span className="mono">Boarding</span>
                    <b>14:35</b>
                  </div>
                  <div>
                    <span className="mono">Seat</span>
                    <b>14A</b>
                  </div>
                </div>
              </div>
              <div className="pair" data-state="idle">
                <span className="pair-ring">
                  <i />
                  <svg viewBox="0 0 24 24">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </span>
                <div>
                  <b className="pair-label">Hold Aside near your phone</b>
                  <span className="pair-sub">Tap to connect your journey</span>
                </div>
              </div>
              <div className="share">
                <span className="mono">Shared with the airport</span>
                <ul>
                  <li>Flight &amp; gate</li>
                  <li>Language · English</li>
                  <li>Family profile</li>
                  <li className="is-off">Location history</li>
                </ul>
              </div>
            </div>
          </div>

          {/* 03 — listening */}
          <div className="listen">
            <div className="rings">
              <i />
              <i />
              <i />
            </div>
            <p className="listen-msg">“Boarding starts in 25 minutes. Your gate is an eight-minute walk.”</p>
            <p className="mono">Phone away · Ears open</p>
          </div>
        </div>

        <p className="how-return">
          <span className="mono">Leaving?</span> Drop Aside at any station. Your session is erased and the device is sanitised for the next passenger.
        </p>
      </div>
    </section>
  );
}
