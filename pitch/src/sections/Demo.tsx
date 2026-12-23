import { useEffect, useRef, useState } from 'react';
import { onTick } from '../lib/engine';
import { DeviceSlot } from '../components/DeviceSlot';
import { LANGS, type Lang } from '../lib/speech';
import { preloadVoice, speak, stopSpeaking, voiceLevel } from '../lib/voice';
import {
  boardingTime,
  initialWorld,
  PASSENGER_ORDER,
  route,
  type AirportEvent,
  type Delivery,
  type FlightId,
  type PassengerId,
  type World,
} from '../lib/routing';
import { useReveal } from '../lib/useReveal';

type LogEntry = { id: number; time: string; label: string; rule: string; deliveries: Delivery[]; total: number };

const BARS = 26;
const now = () => new Date().toLocaleTimeString('en-GB', { hour12: false });

export function Demo() {
  const root = useReveal<HTMLElement>();
  const [world, setWorld] = useState<World>(initialWorld);
  const [received, setReceived] = useState<Partial<Record<PassengerId, Delivery>>>({});
  const [speaking, setSpeaking] = useState<PassengerId | null>(null);
  const [busy, setBusy] = useState(false);
  const [hasEvent, setHasEvent] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [voice, setVoice] = useState(true);
  const [changed, setChanged] = useState<FlightId | null>(null);

  const run = useRef(0);
  const live = useRef({ speaking: null as PassengerId | null, received: {} as Partial<Record<PassengerId, Delivery>>, energy: 0 });
  live.current.speaking = speaking;
  live.current.received = received;
  const led = useRef<Record<PassengerId, number>>({ matheo: 0.2, sofia: 0.2, max: 0.2, sarah: 0.2 });
  const act = useRef<Record<PassengerId, number>>({ matheo: 0, sofia: 0, max: 0, sarah: 0 });
  const waves = useRef<Partial<Record<PassengerId, HTMLDivElement | null>>>({});
  const voiceRef = useRef(voice);
  voiceRef.current = voice;

  // LED + waveform animation
  useEffect(
    () =>
      onTick((t, dt) => {
        const L = live.current;
        L.energy *= Math.exp(-dt * 5.5);
        const lv = voiceLevel();
        if (lv >= 0) L.energy = Math.max(L.energy, lv);
        for (const id of PASSENGER_ORDER) {
          const isSpeaking = L.speaking === id;
          const target = isSpeaking ? 0.75 + 0.25 * Math.sin(t * 9) : L.received[id] ? 0.8 : 0.16;
          led.current[id] += (target - led.current[id]) * (1 - Math.exp(-dt * 8));
          act.current[id] += ((isSpeaking ? 1 : 0) - act.current[id]) * (1 - Math.exp(-dt * 4));
          const el = waves.current[id];
          if (!el) continue;
          const bars = el.children;
          for (let i = 0; i < bars.length; i++) {
            const env = Math.sin((i / (bars.length - 1)) * Math.PI);
            const n = 0.5 + 0.5 * Math.sin(t * (7 + (i % 5) * 2.3) + i * 1.7);
            const v = isSpeaking ? 0.12 + (0.25 + L.energy * 0.75) * env * n : 0.08;
            (bars[i] as HTMLElement).style.transform = `scaleY(${v})`;
          }
        }
      }),
    [],
  );

  useEffect(() => {
    preloadVoice();
    return () => stopSpeaking();
  }, []);

  async function trigger(event: AirportEvent) {
    const mine = ++run.current;
    stopSpeaking();
    const result = route(world, event);
    setWorld(result.world);
    setHasEvent(true);
    setBusy(true);
    setChanged(event.type === 'gate_change' || event.type === 'delay' ? event.flight : null);
    const map: Partial<Record<PassengerId, Delivery>> = {};
    result.deliveries.forEach((d) => (map[d.to] = d));
    setReceived(map);
    setLog((l) => [
      { id: mine, time: now(), label: result.label, rule: result.rule, deliveries: result.deliveries, total: PASSENGER_ORDER.length },
      ...l,
    ].slice(0, 6));

    // In the terminal these arrive at the same moment. Here they play one
    // after another so the room can hear each of them.
    for (const d of result.deliveries) {
      if (mine !== run.current) return;
      setSpeaking(d.to);
      await speak(d.text, d.lang, {
        muted: !voiceRef.current,
        onWord: () => (live.current.energy = 1),
      });
      if (mine !== run.current) return;
      await new Promise((r) => setTimeout(r, 280));
    }
    if (mine !== run.current) return;
    setSpeaking(null);
    setBusy(false);
  }

  function reset() {
    run.current++;
    stopSpeaking();
    setWorld(initialWorld());
    setReceived({});
    setSpeaking(null);
    setBusy(false);
    setHasEvent(false);
    setLog([]);
    setChanged(null);
  }

  const flights = Object.values(world.flights);
  const latest = log[0];

  return (
    <section className="demo" data-section="demo" ref={root}>
      <div className="demo-inner">
        <header className="demo-head reveal">
          <div>
            <p className="mono">
              <span className="dot" /> The solution · live prototype
            </p>
            <h2 className="display">
              Only the announcements
              <br />
              you need.
            </h2>
          </div>
          <p className="demo-lede">
            Trigger an airport event. Only the people it concerns hear it, in their language. Everyone else hears nothing.
          </p>
        </header>

        <div className="passengers reveal">
          {PASSENGER_ORDER.map((id) => {
            const p = world.passengers[id];
            const f = world.flights[p.flight];
            const d = received[id];
            const state = speaking === id ? 'speaking' : d ? 'received' : hasEvent ? 'silent' : 'idle';
            return (
              <article key={id} className="pax" data-state={state}>
                <DeviceSlot className="pax-device" fit={0.8} led={() => led.current[id]} active={() => act.current[id]} />
                <div className="pax-top">
                  <h3>
                    {p.name} <small>{p.note}</small>
                  </h3>
                  <span className="lang">{p.lang.toUpperCase()}</span>
                </div>
                <p className="pax-meta">
                  {f.code} · {f.city} · Gate <b className={changed === f.id ? 'is-changed' : ''}>{f.gate}</b> · {boardingTime(f)}
                </p>
                <div className="pax-line">
                  <div className="wave" ref={(el) => void (waves.current[id] = el)} aria-hidden>
                    {Array.from({ length: BARS }, (_, i) => (
                      <i key={i} />
                    ))}
                  </div>
                  <span className="pax-status mono">
                    {state === 'speaking' ? 'Receiving' : state === 'received' ? 'Delivered' : state === 'silent' ? 'Hears nothing' : 'Connected'}
                  </span>
                </div>
                <p className="pax-msg" lang={d?.lang}>
                  {d ? `“${d.text}”` : state === 'silent' ? 'Not relevant to this journey. Nothing is played.' : 'Waiting for something that matters.'}
                </p>
              </article>
            );
          })}
        </div>

        <div className="console reveal">
          <div className="console-events">
            <div className="console-bar">
              <span className="mono">Airport control · trigger an event</span>
              <span className="console-tools">
                <button className={`chip ${voice ? 'is-on' : ''}`} onClick={() => setVoice((v) => !v)} aria-pressed={voice}>
                  Voice {voice ? 'on' : 'off'}
                </button>
                <button className="chip" onClick={reset}>
                  Reset
                </button>
              </span>
            </div>

            {flights.map((f) => (
              <div className="console-row" key={f.id}>
                <span className="console-label">
                  <b>{f.code}</b> {f.city}
                  <i className={`status status-${f.status.replace(' ', '').toLowerCase()}`}>{f.status}</i>
                </span>
                <div className="console-btns">
                  <button className="ev" onClick={() => trigger({ type: 'gate_change', flight: f.id })}>
                    Gate change
                  </button>
                  <button className="ev" onClick={() => trigger({ type: 'boarding', flight: f.id })}>
                    Boarding
                  </button>
                  <button className="ev" onClick={() => trigger({ type: 'delay', flight: f.id })}>
                    Flight delay
                  </button>
                </div>
              </div>
            ))}

            <div className="console-row">
              <span className="console-label">
                <b>Family</b> Max &amp; Sarah
              </span>
              <div className="console-btns">
                <button className="ev" onClick={() => trigger({ type: 'proximity', child: 'max' })}>
                  Proximity alert
                </button>
              </div>
            </div>

            <div className="console-row">
              <span className="console-label">
                <b>Language</b> Matheo
              </span>
              <div className="console-btns">
                {(['en', 'de'] as Lang[]).map((l) => (
                  <button
                    key={l}
                    className={`ev ev-lang ${world.passengers.matheo.lang === l ? 'is-current' : ''}`}
                    onClick={() => trigger({ type: 'language', passenger: 'matheo', lang: l })}
                  >
                    {LANGS[l].native}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="console-log" aria-live="polite">
            <div className="console-bar">
              <span className="mono">Routing log</span>
              <span className="mono pa">
                <i /> Public loudspeakers · silent
              </span>
            </div>
            {latest ? (
              <div className="log" key={latest.id}>
                <p className="log-event mono">
                  <span>{latest.time}</span> {latest.label}
                </p>
                <p className="log-match">
                  Matched <b>{latest.deliveries.length}</b> of {latest.total} devices
                  <span className="mono">where {latest.rule}</span>
                </p>
                <ul>
                  {latest.deliveries.map((d) => (
                    <li key={d.to} className={speaking === d.to ? 'is-live' : ''}>
                      <span className="mono">
                        → {world.passengers[d.to].name} · {d.lang.toUpperCase()}
                      </span>
                      <span lang={d.lang}>{d.text}</span>
                    </li>
                  ))}
                </ul>
                {busy && latest.deliveries.length > 1 && (
                  <p className="log-foot mono">Delivered simultaneously · played one after another for this room</p>
                )}
              </div>
            ) : (
              <p className="log-empty">
                No event yet. Try a gate change for <b>AZ 133</b> and watch three devices answer in two languages, while Matheo hears nothing.
              </p>
            )}
          </div>
        </div>

        <p className="demo-foot mono reveal">
          Prototype: real routing logic on mock passenger data, spoken with the Aside voice. Individual, in-ear delivery is the hardware concept.
        </p>
      </div>
    </section>
  );
}
