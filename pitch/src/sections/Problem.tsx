import { useEffect, useRef } from 'react';
import { easeOut, onTick, range, sections } from '../lib/engine';

type Ann = { tag: string; text: string; x: number; y: number; s: number };

// x / y in % of the viewport, s = type scale
const ANNOUNCEMENTS: Ann[] = [
  { tag: 'Gate A17 · EN', text: 'Final boarding call for flight OS451.', x: 5, y: 15, s: 1.25 },
  { tag: 'Gate B04 · IT', text: 'Passeggeri in partenza per Roma…', x: 66, y: 19, s: 1.1 },
  { tag: 'Terminal 1 · EN', text: 'Gate change for flight LH123.', x: 58, y: 78, s: 1.35 },
  { tag: 'All zones · EN', text: 'Attention please…', x: 8, y: 80, s: 1.6 },
  { tag: 'Gate C09 · DE', text: 'Achtung bitte: Der Flug nach München hat einen neuen Flugsteig.', x: 30, y: 9, s: 0.95 },
  { tag: 'Gate D22 · FR', text: 'Le vol AF1238 à destination de Paris est retardé de 40 minutes.', x: 4, y: 33, s: 0.9 },
  { tag: 'Gate E02 · JA', text: '東京行きNH206便は、ただいまより搭乗を開始いたします。', x: 62, y: 36, s: 0.95 },
  { tag: 'Info desk · EN', text: 'Passenger Jonathan Miller, please contact the information desk.', x: 34, y: 88, s: 0.9 },
  { tag: 'Security · ES', text: 'No deje su equipaje desatendido en ningún momento.', x: 68, y: 60, s: 0.9 },
  { tag: 'Gate D22 · EN', text: 'This is the last call for passengers travelling to Dublin.', x: 3, y: 62, s: 1.0 },
  { tag: 'Terminal 2 · EN', text: 'Security to Terminal 2, please.', x: 40, y: 24, s: 1.15 },
  { tag: 'Gate A03 · DE', text: 'Der Zustieg für die Reihen 20 bis 34 beginnt jetzt.', x: 24, y: 71, s: 1.0 },
  { tag: 'Drop-off · EN', text: 'Would the owner of a white car in the drop-off zone…', x: 55, y: 8, s: 0.85 },
  { tag: 'Gate B07 · IT', text: 'Ultima chiamata per il volo AZ433.', x: 74, y: 47, s: 1.15 },
  { tag: 'All zones · EN', text: 'Passengers travelling to Rome…', x: 12, y: 47, s: 1.3 },
  { tag: 'Gate C14 · EN', text: 'Boarding for flight TK1886 is now closed.', x: 44, y: 66, s: 1.05 },
  { tag: 'All zones · FR', text: 'Mesdames et messieurs, votre attention s’il vous plaît.', x: 18, y: 24, s: 0.95 },
  { tag: 'All zones · EN', text: 'Smoking is not permitted anywhere in the terminal.', x: 48, y: 42, s: 0.85 },
  { tag: 'Gate E05 · JA', text: '搭乗口が変更になりました。', x: 82, y: 86, s: 1.1 },
  { tag: 'Gate B12 · EN', text: 'Flight BA703 to London: gate change.', x: 28, y: 54, s: 1.2 },
  { tag: 'Gate A09 · EN', text: 'Final call. Final call. Final call.', x: 70, y: 28, s: 1.0 },
  { tag: 'All zones · DE', text: 'Bitte lassen Sie Ihr Gepäck nicht unbeaufsichtigt.', x: 6, y: 91, s: 0.85 },
];
const N = ANNOUNCEMENTS.length;
// the order in which they fall silent again
const OUT_ORDER = ANNOUNCEMENTS.map((_, i) => (i * 7) % N);


export function Problem() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const head = el.querySelector<HTMLElement>('.problem-head')!;
    const items = Array.from(el.querySelectorAll<HTMLElement>('.ann'));
    const count = el.querySelector<HTMLElement>('.problem-count')!;
    const heard = el.querySelector<HTMLElement>('.heard')!;
    let lastHeard = -1;

    return onTick(() => {
      const s = sections.problem;
      if (!s || !s.inView) return;
      const p = s.p;

      const hIn = easeOut(range(s.enter, 0.55, 1));
      head.style.opacity = String(hIn);
      head.style.transform = `translate3d(0, ${(1 - hIn) * 40}px, 0)`;

      // the announcements pile up around the question as the slide settles
      let visible = 0;
      for (let i = 0; i < N; i++) {
        const a = -0.08 + (OUT_ORDER[i] / N) * 0.6;
        const vin = range(p, a, a + 0.06);
        if (vin > 0.4) visible++;
        const it = items[i];
        it.style.opacity = String(vin * (0.3 + 0.4 * ((i * 37) % 10) / 10));
        it.style.transform = `translate3d(0, ${(1 - easeOut(vin)) * 14}px, 0)`;
      }
      if (visible !== lastHeard) {
        lastHeard = visible;
        heard.textContent = String(visible).padStart(2, '0');
      }
      count.style.opacity = String(range(p, 0.04, 0.2));
    });
  }, []);

  return (
    <section className="problem" data-section="problem" ref={root}>
      <div className="pin">
        <div className="anns" aria-hidden>
          {ANNOUNCEMENTS.map((a, i) => (
            <div key={i} className="ann" style={{ left: `${a.x}%`, top: `${a.y}%`, fontSize: `${a.s}em` }}>
              <span className="mono">{a.tag}</span>
              {a.text}
            </div>
          ))}
        </div>

        <div className="problem-head">
          <p className="mono">The problem</p>
          <h2 className="display">
            Why should everyone
            <br />
            hear everything?
          </h2>
        </div>

        <div className="problem-count mono">
          <span>
            Announcements in the air <b className="heard">00</b>
          </span>
          <span>
            Meant for you <b>00</b>
          </span>
        </div>
      </div>
    </section>
  );
}
