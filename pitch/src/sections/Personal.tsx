import { useEffect, useRef, useState } from 'react';
import { onTick, sections, view } from '../lib/engine';
import { speak, stopSpeaking } from '../lib/voice';
import type { Lang } from '../lib/speech';
import { TrioScene, trio } from '../three/TrioScene';
import { useReveal } from '../lib/useReveal';

/**
 * The use case: one gate change, said three different ways.
 * The pieces that are personal are marked, so the point lands without a word.
 */
/** this slide has its own takes of the three lines */
const VOICES: { id: string; who: string; how: string; lang: Lang; clip: string; text: string; parts: [string, boolean][] }[] = [
  {
    id: 'sarah',
    clip: '/audio/voice/say-00.m4a',
    who: 'Sarah',
    how: 'By name',
    lang: 'en',
    text: 'Hey Sarah, your flight to Rome has moved to gate C11. I’ll guide you there when it’s time.',
    parts: [['Hey ', false], ['Sarah', true], [', your flight to ', false], ['Rome', true], [' has moved to gate ', false], ['C11', true], ['. I’ll guide you there when it’s time.', false]],
  },
  {
    id: 'max',
    clip: '/audio/voice/say-01.m4a',
    who: 'Max, 7',
    how: 'In words a child understands',
    lang: 'en',
    text: 'Hey Max, your gate has changed to C11. Stay close to Mum, she knows the way.',
    parts: [['Hey ', false], ['Max', true], [', your gate has changed to C11. ', false], ['Stay close to Mum', true], [', she knows the way.', false]],
  },
  {
    id: 'sofia',
    clip: '/audio/voice/say-02.m4a',
    who: 'Sofia',
    how: 'In her language',
    lang: 'it',
    text: 'Ciao Sofia, il tuo volo per Roma è stato spostato al gate C11. Ti guiderò io quando sarà il momento.',
    parts: [['Ciao Sofia, il tuo volo per Roma è stato spostato al gate C11.', true], [' Ti guiderò io quando sarà il momento.', false]],
  },
];

export function Personal() {
  const root = useReveal<HTMLElement>();
  const [playing, setPlaying] = useState(-1);
  const run = useRef(0);
  trio.active = playing;

  const playAll = async (from = 0) => {
    const mine = ++run.current;
    stopSpeaking();
    for (let i = from; i < VOICES.length; i++) {
      if (mine !== run.current) return;
      setPlaying(i);
      await speak(VOICES[i].text, VOICES[i].lang, { clip: VOICES[i].clip });
      if (mine !== run.current) return;
      await new Promise((r) => setTimeout(r, 220));
    }
    if (mine === run.current) setPlaying(-1);
  };
  const stop = () => {
    run.current++;
    stopSpeaking();
    setPlaying(-1);
  };

  // the three speak by themselves when the slide arrives, and fall silent when it leaves
  useEffect(() => {
    let done = false;
    const off = onTick(() => {
      const s = sections.personal;
      if (!s) return;
      const here = Math.abs(view.y - s.top) < 40;
      if (here && !done) {
        done = true;
        window.setTimeout(() => Math.abs(view.y - s.top) < 40 && playAll(), 450);
      } else if (!here && done && Math.abs(view.y - s.top) > view.vh * 0.5) {
        done = false;
        stop();
      }
    });
    return () => {
      off();
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="personal" data-section="personal" ref={root}>
      <div className="personal-inner">
        <header className="personal-head reveal">
          <div>
            <p className="mono">The use case</p>
            <h2 className="display">It speaks to you. By name.</h2>
          </div>
          <p className="personal-lede">
            One gate change.
            <br />
            Three people. Three announcements.
          </p>
        </header>

        <div className="trio reveal">
          <div className="trio-bubbles">
            {VOICES.map((v, i) => (
              <button key={v.id} className={`bubble ${playing === i ? 'is-on' : ''} ${playing >= 0 && playing !== i ? 'is-dim' : ''}`} onClick={() => (playing === i ? stop() : playAll(i))}>
                <span className="mono">
                  {v.who} · <b>{v.how}</b>
                </span>
                <span className="bubble-msg" lang={v.lang}>
                  “
                  {v.parts.map(([t, hot], k) => (
                    <span key={k} className={hot ? 'hot' : ''}>
                      {t}
                    </span>
                  ))}
                  ”
                </span>
                <span className="bubble-wave" aria-hidden>
                  {Array.from({ length: 14 }, (_, k) => (
                    <i key={k} style={{ animationDelay: `${-(k * 0.13) % 0.9}s` }} />
                  ))}
                </span>
              </button>
            ))}
          </div>
          <div className="trio-stage">
            <TrioScene section="personal" />
          </div>
        </div>
      </div>
    </section>
  );
}
