import { useEffect, useRef, useState } from 'react';
import { onTick, smooth } from '../lib/engine';
import { DeviceSlot } from '../components/DeviceSlot';
import { speak, stopSpeaking } from '../lib/voice';
import { REUNITED, WANDER_CHILD, wanderParent } from '../lib/routing';
import { useReveal } from '../lib/useReveal';

/** Top-down terminal, 1000 × 620 units. 1 m = 8 units (mock scale). */
const U = 8;
const W = 1000;
const H = 620;
const BOUNDS = { x0: 46, y0: 96, x1: 954, y1: 574 };

type Pt = { x: number; y: number };
const PLACES: { name: string; say: string; x: number; y: number; w: number; h: number }[] = [
  { name: 'Coffee', say: 'coffee bar', x: 96, y: 130, w: 150, h: 84 },
  { name: 'Bookshop', say: 'bookshop', x: 96, y: 444, w: 170, h: 96 },
  { name: 'Duty free', say: 'duty free shop', x: 418, y: 444, w: 210, h: 96 },
  { name: 'Play area', say: 'play area', x: 742, y: 420, w: 170, h: 120 },
  { name: 'Lounge', say: 'lounge', x: 760, y: 130, w: 152, h: 84 },
];
const GATES = [
  { name: 'C02', x: 330 },
  { name: 'C04', x: 470 },
  { name: 'C06', x: 610 },
];

const START = { parent: { x: 470, y: 262 }, child: { x: 512, y: 292 } };
const WANDER: Pt = { x: 800, y: 468 };

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const clampPt = (p: Pt): Pt => ({
  x: Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, p.x)),
  y: Math.max(BOUNDS.y0, Math.min(BOUNDS.y1, p.y)),
});
function nearestPlace(p: Pt) {
  let best = PLACES[0];
  let bd = Infinity;
  for (const pl of PLACES) {
    const d = dist(p, { x: pl.x + pl.w / 2, y: pl.y + pl.h / 2 });
    if (d < bd) {
      bd = d;
      best = pl;
    }
  }
  return best.say;
}

type Status = 'calm' | 'alert' | 'reunited';

export function Family() {
  const root = useReveal<HTMLElement>();
  const svg = useRef<SVGSVGElement>(null);
  const [range, setRange] = useState(15);
  const [status, setStatus] = useState<Status>('calm');
  const [voice, setVoice] = useState(true);
  const [msg, setMsg] = useState<{ child: string; parent: string }>({ child: '', parent: '' });

  // positions live outside React: they change every frame while dragging
  const S = useRef({
    parent: { ...START.parent },
    child: { ...START.child },
    range: 15,
    status: 'calm' as Status,
    drag: null as null | 'parent' | 'child',
    anim: null as null | { who: 'parent' | 'child'; from: Pt; to: Pt; t: number; dur: number },
    voice: true,
    level: 0,
    token: 0,
  });
  S.current.range = range;
  S.current.voice = voice;

  const led = useRef({ parent: 0.2, child: 0.2 });

  useEffect(() => {
    const el = svg.current!;
    const q = <T extends SVGElement>(s: string) => el.querySelector<T>(s)!;
    const gParent = q<SVGGElement>('.m-parent');
    const gChild = q<SVGGElement>('.m-child');
    const ring = q<SVGCircleElement>('.ring');
    const link = q<SVGLineElement>('.link');
    const label = q<SVGGElement>('.dist');
    const labelText = q<SVGTextElement>('.dist text');
    const ripple = q<SVGGElement>('.ripple');
    let lastD = -1;

    const toSvg = (e: PointerEvent): Pt => {
      const m = el.getScreenCTM()!.inverse();
      return { x: e.clientX * m.a + e.clientY * m.c + m.e, y: e.clientX * m.b + e.clientY * m.d + m.f };
    };
    const grab = (who: 'parent' | 'child') => (e: PointerEvent) => {
      e.preventDefault();
      S.current.drag = who;
      S.current.anim = null;
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      el.classList.add('is-dragging');
    };
    const move = (e: PointerEvent) => {
      const who = S.current.drag;
      if (!who) return;
      S.current[who] = clampPt(toSvg(e));
    };
    const drop = () => {
      S.current.drag = null;
      el.classList.remove('is-dragging');
    };
    const gp = grab('parent');
    const gc = grab('child');
    gParent.addEventListener('pointerdown', gp);
    gChild.addEventListener('pointerdown', gc);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);

    const enter = async (next: Status) => {
      const st = S.current;
      st.status = next;
      setStatus(next);
      const mine = ++st.token;
      stopSpeaking();
      if (next === 'alert') {
        const child = WANDER_CHILD.en({ name: 'Max' } as never);
        const parent = wanderParent('Max', nearestPlace(st.child));
        setMsg({ child, parent });
        await speak(child, 'en', { muted: !st.voice });
        if (mine !== st.token) return;
        await speak(parent, 'en', { muted: !st.voice });
      } else if (next === 'reunited') {
        setMsg({ child: 'There you are. Mum is right next to you.', parent: REUNITED });
        await speak(REUNITED, 'en', { muted: !st.voice });
        if (mine !== st.token) return;
        await new Promise((r) => setTimeout(r, 2600));
        if (mine !== st.token || st.status !== 'reunited') return;
        st.status = 'calm';
        setStatus('calm');
      }
    };

    const off = onTick((t, dt) => {
      const st = S.current;
      if (st.anim) {
        const a = st.anim;
        a.t = Math.min(1, a.t + dt / a.dur);
        const k = smooth(a.t);
        st[a.who] = { x: a.from.x + (a.to.x - a.from.x) * k, y: a.from.y + (a.to.y - a.from.y) * k };
        if (a.t >= 1) st.anim = null;
      }
      const d = dist(st.parent, st.child);
      const R = st.range * U;
      // a little hysteresis so the edge of the range does not flicker
      if (st.status !== 'alert' && d > R) enter('alert');
      else if (st.status === 'alert' && d < R * 0.9) enter('reunited');

      const alert = st.status === 'alert';
      st.level += ((alert ? 1 : 0) - st.level) * (1 - Math.exp(-dt * 6));
      const pulse = 0.72 + 0.28 * Math.sin(t * 8);
      led.current.child += ((alert ? pulse : st.status === 'reunited' ? 0.7 : 0.18) - led.current.child) * (1 - Math.exp(-dt * 8));
      led.current.parent += ((alert ? pulse : st.status === 'reunited' ? 0.7 : 0.18) - led.current.parent) * (1 - Math.exp(-dt * 8));

      gParent.setAttribute('transform', `translate(${st.parent.x} ${st.parent.y})`);
      gChild.setAttribute('transform', `translate(${st.child.x} ${st.child.y})`);
      ring.setAttribute('cx', String(st.parent.x));
      ring.setAttribute('cy', String(st.parent.y));
      ring.setAttribute('r', String(R));
      ripple.setAttribute('transform', `translate(${st.child.x} ${st.child.y})`);
      link.setAttribute('x1', String(st.parent.x));
      link.setAttribute('y1', String(st.parent.y));
      link.setAttribute('x2', String(st.child.x));
      link.setAttribute('y2', String(st.child.y));
      label.setAttribute('transform', `translate(${(st.parent.x + st.child.x) / 2} ${(st.parent.y + st.child.y) / 2 - 14})`);
      label.style.opacity = d > 70 ? '1' : '0';
      const m = Math.round(d / U);
      if (m !== lastD) {
        lastD = m;
        labelText.textContent = `${m} m`;
      }
    });

    return () => {
      off();
      stopSpeaking();
      gParent.removeEventListener('pointerdown', gp);
      gChild.removeEventListener('pointerdown', gc);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', drop);
      el.removeEventListener('pointercancel', drop);
    };
  }, []);

  const wander = () => {
    const st = S.current;
    st.anim = { who: 'child', from: { ...st.child }, to: WANDER, t: 0, dur: 3.2 };
  };
  const reunite = () => {
    const st = S.current;
    const d = dist(st.parent, st.child) || 1;
    const stop = 44 / d; // stop right next to the child
    st.anim = {
      who: 'parent',
      from: { ...st.parent },
      to: { x: st.child.x + (st.parent.x - st.child.x) * stop, y: st.child.y + (st.parent.y - st.child.y) * stop },
      t: 0,
      dur: 2.8,
    };
  };
  const reset = () => {
    const st = S.current;
    st.token++;
    stopSpeaking();
    st.anim = null;
    st.parent = { ...START.parent };
    st.child = { ...START.child };
    st.status = 'calm';
    setStatus('calm');
    setMsg({ child: '', parent: '' });
  };

  const alert = status === 'alert';

  return (
    <section className={`family is-${status}`} data-section="family" ref={root}>
      <div className="family-inner">
        <div className="family-text reveal">
          <p className="mono">Family mode</p>
          <h2 className="display">
            Stay connected.
            <br />
            Even when they wander.
          </h2>
          <p className="family-lede">
            One family profile, one Aside each. Drag Max away from his mum and see what both of them hear.
          </p>

          <div className="fam-cards">
            <article className="fam-card" data-live={alert || status === 'reunited'}>
              <DeviceSlot className="fam-device" fit={0.84} rot={[0.1, -0.5, 0.02]} led={() => led.current.child} active={() => S.current.level} />
              <div>
                <p className="mono">Max’s Aside · child</p>
                <p className="fam-msg">{msg.child ? `“${msg.child}”` : 'Quiet. Max is close to his mum.'}</p>
              </div>
            </article>
            <article className="fam-card" data-live={alert || status === 'reunited'}>
              <DeviceSlot className="fam-device" fit={0.84} rot={[0.1, -0.5, 0.02]} led={() => led.current.parent} active={() => S.current.level} />
              <div>
                <p className="mono">Sarah’s Aside · parent</p>
                <p className="fam-msg">{msg.parent ? `“${msg.parent}”` : 'Quiet. Nothing to worry about.'}</p>
              </div>
            </article>
          </div>

          <div className="fam-controls">
            <label className="fam-range">
              <span className="mono">
                Proximity range <b>{range} m</b>
              </span>
              <input type="range" min={8} max={30} step={1} value={range} onChange={(e) => setRange(Number(e.target.value))} />
            </label>
            <div className="fam-btns">
              {alert ? (
                <button className="chip is-on" onClick={reunite}>
                  Mum walks to Max
                </button>
              ) : (
                <button className="chip chip-dark" onClick={wander}>
                  Let Max wander
                </button>
              )}
              <button className="chip" onClick={reset}>
                Reset
              </button>
              <button className={`chip ${voice ? 'is-on' : ''}`} onClick={() => setVoice((v) => !v)} aria-pressed={voice}>
                Voice {voice ? 'on' : 'off'}
              </button>
            </div>
          </div>
        </div>

        <div className="family-map reveal">
          <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Top-down map of a terminal with a parent and a child marker">
            <defs>
              <pattern id="floor" width="28" height="28" patternUnits="userSpaceOnUse">
                <circle cx="1.2" cy="1.2" r="1.2" className="floor-dot" />
              </pattern>
            </defs>

            {/* terminal shell */}
            <path className="shell" d={`M70 ${BOUNDS.y0 - 20} H930 a36 36 0 0 1 36 36 V562 a36 36 0 0 1 -36 36 H70 a36 36 0 0 1 -36 -36 V${BOUNDS.y0 + 16} a36 36 0 0 1 36 -36 Z`} />
            <rect x="34" y={BOUNDS.y0 - 20} width="932" height="522" rx="36" fill="url(#floor)" />

            {/* gates along the top */}
            {GATES.map((g) => (
              <g key={g.name} className="gate">
                <path d={`M${g.x - 34} ${BOUNDS.y0 - 20} V26 H${g.x + 34} V${BOUNDS.y0 - 20}`} />
                <text x={g.x} y="58" textAnchor="middle">
                  {g.name}
                </text>
              </g>
            ))}

            {/* rows of seats */}
            {[300, 440, 580].map((x) => (
              <g key={x} className="seats">
                {[0, 1, 2, 3, 4].map((i) => (
                  <rect key={i} x={x + i * 17} y="128" width="11" height="11" rx="3" />
                ))}
                {[0, 1, 2, 3, 4].map((i) => (
                  <rect key={i} x={x + i * 17} y="146" width="11" height="11" rx="3" />
                ))}
              </g>
            ))}

            {PLACES.map((p) => (
              <g key={p.name} className="place">
                <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="16" />
                <text x={p.x + 16} y={p.y + 28}>
                  {p.name}
                </text>
              </g>
            ))}

            {/* walkway */}
            <path className="walk" d="M70 330 H930" />

            {/* proximity */}
            <circle className="ring" r="120" />
            <line className="link" />
            <g className="ripple">
              <circle r="16" />
              <circle r="16" />
            </g>
            <g className="dist">
              <rect x="-26" y="-13" width="52" height="24" rx="12" />
              <text y="4" textAnchor="middle">
                0 m
              </text>
            </g>

            <g className="marker m-parent">
              <circle className="hit" r="40" />
              <circle className="halo" r="19" />
              <circle className="core" r="12" />
              <g className="tag">
                <rect x="-27" y="-49" width="54" height="24" rx="12" />
                <text y="-33" textAnchor="middle">
                  Mum
                </text>
              </g>
            </g>
            <g className="marker m-child">
              <circle className="hit" r="40" />
              <circle className="halo" r="16" />
              <circle className="core" r="9" />
              <g className="tag">
                <rect x="-24" y="-45" width="48" height="24" rx="12" />
                <text y="-29" textAnchor="middle">
                  Max
                </text>
              </g>
            </g>
          </svg>
          <div className="map-foot">
            <span className="mono">
              <span className="dot" /> {alert ? 'Outside selected range' : status === 'reunited' ? 'Reunited' : 'Within range'}
            </span>
            <span className="mono">Simulated proximity event · mock positions, no real tracking</span>
          </div>
        </div>
      </div>
    </section>
  );
}
