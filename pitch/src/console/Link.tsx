import { useEffect, useMemo, useRef, useState } from 'react';
import { LANGS, type Lang } from '../lib/speech';
import { hasVoice, preloadVoice, speak, stopSpeaking } from '../lib/voice';
import { Map3D, type MapLive } from './LinkMap';
import { Crowd } from './sim';
import {
  atGate, fromFlightSystem, fromMicrophone, fromProximity, initialWorld, leaveNow,
  type CFlight, type CPax, type Delivery, type FlightEvent, type Item, type World,
} from './world';
import {
  CLOCK, GATE_OPEN, IN_TERMINAL, QUESTIONS, SCALE, START, VOICED, assistFor, crowdAt, head, hhmm, lateFor, lowBattery, num,
  type Suggestion,
} from './live';

/**
 * Aside Airport Link — what the airport's staff work with.
 *
 * The software is connected to the flight database and knows where every
 * connected passenger is. Routine announcements go out by themselves.
 * When it sees a problem coming it proposes a finished, personal
 * announcement, and staff only confirm it.
 */

type Entry = {
  id: number;
  time: number;
  title: string;
  source: string;
  mode: 'auto' | 'approved' | 'manual' | 'ask';
  instead: string;
  deliveries: Delivery[];
  everyone: boolean;
  flight?: string;
  note?: string;
  /** people who were told to go to a gate: the software keeps counting who has arrived */
  watch?: { ids: string[]; gate: string };
};

const EVENTS: [FlightEvent, string][] = [
  ['gate_change', 'Gate'],
  ['delay', 'Delay'],
  ['boarding', 'Board'],
  ['final_call', 'Final'],
];
const SRC: Record<Item['source'], string> = {
  aodb: 'Flight database',
  mic: 'Staff announcement',
  proximity: 'Family mode',
  wayfinding: 'Wayfinding',
  device: 'Passenger setting',
};
const LEVEL = { urgent: 'Urgent', action: 'Needs you', info: 'Suggestion' };
/** share of the connected passengers that is normally at security */
const NORMAL_SECURITY = 0.1;
/** the routing rule, in words instead of code */
const plain = (rule: string) =>
  rule
    .replace(/^journey\.flight = (.+)$/, 'everyone on flight $1')
    .replace(/^journey\.gate = (.+)$/, 'everyone waiting for gate $1')
    .replace(/^emergency → everyone$/, 'an emergency, so everyone')
    .replace(/^no flight or gate named → everyone$/, 'no flight or gate named, so everyone')
    .replace(/^audience = (.+) \(set by operator\)$/, '$1');
const people = (n: number) => `${num(n)} passenger${n === 1 ? '' : 's'}`;

function Wordmark() {
  return (
    <span className="lk-brand">
      As<i>ı</i>de <b>Airport Link</b>
    </span>
  );
}

/** three different people from the recipients, so the differences show: an adult, a child, another language */
function samples(list: Delivery[], world: World) {
  const pax = (d: Delivery) => world.pax.find((p) => p.id === d.to);
  const rank = (d: Delivery) => (VOICED.includes(d.to) ? 0 : hasVoice(d.text) ? 1 : 2);
  const sorted = [...list].sort((a, b) => rank(a) - rank(b));
  const picks: Delivery[] = [];
  const take = (test: (d: Delivery, p?: CPax) => boolean) => {
    const d = sorted.find((x) => !picks.includes(x) && test(x, pax(x)));
    if (d) picks.push(d);
  };
  take((d, p) => p?.role === 'adult' && d.lang === 'en');
  take((_, p) => p?.role === 'child');
  take((d) => d.lang !== 'en');
  for (const d of sorted) {
    if (picks.length >= 3) break;
    if (!picks.includes(d) && !picks.some((x) => x.lang === d.lang && pax(x)?.role === pax(d)?.role)) picks.push(d);
  }
  return picks.slice(0, 3).map((d) => ({ d, p: pax(d) }));
}

export function Link() {
  const [world, setWorld] = useState<World>(initialWorld);
  const [now, setNow] = useState(START);
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState<Suggestion[]>([]);
  const [log, setLog] = useState<Entry[]>([]);
  const [focus, setFocus] = useState<{ kind: 's' | 'e'; id: number } | null>(null);
  const [text, setText] = useState('');
  const [alarm, setAlarm] = useState(false);
  const [arming, setArming] = useState(false);
  const [asked, setAsked] = useState(0);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [hearing, setHearing] = useState(false);

  const worldRef = useRef(world);
  worldRef.current = world;
  const nowRef = useRef(START);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const openRef = useRef(open);
  openRef.current = open;
  const crowd = useRef<Crowd | null>(null);
  if (!crowd.current) crowd.current = new Crowd(world);
  const told = useRef<Record<string, Set<string>>>({});
  const opened = useRef<Record<string, number>>({}); // flight → minute its gate opened
  const done = useRef(new Set<string>());
  const seq = useRef(0);
  const flash = useRef<{ ids: Set<string>; until: number }>({ ids: new Set(), until: 0 });
  const live = useRef<MapLive>({ people: () => [], hit: new Set(), warn: new Set(), alarm: false });
  const detail = useRef<HTMLElement>(null);
  useEffect(() => {
    detail.current?.scrollTo({ top: 0 });
  }, [focus]);

  useEffect(() => {
    preloadVoice();
    return () => stopSpeaking();
  }, []);

  // ── what the software does ───────────────────────────────────────
  const add = (e: Omit<Entry, 'id' | 'time'>) => {
    const entry: Entry = { ...e, id: ++seq.current, time: nowRef.current };
    setLog((l) => [entry, ...l].slice(0, 60));
    if (entry.mode !== 'ask') flash.current = { ids: new Set(entry.deliveries.map((d) => d.to)), until: performance.now() + 9000 };
    return entry;
  };
  const fromItem = (item: Item, mode: Entry['mode'], extra: Partial<Entry> = {}) =>
    add({
      title: item.title,
      source: SRC[item.source],
      mode,
      instead: item.original,
      deliveries: item.deliveries,
      everyone: item.audience === 'all',
      flight: item.flight,
      ...extra,
    });
  const suggest = (s: Suggestion | null) => {
    if (!s) return;
    setOpen((o) => [...o, s].sort((a, b) => ['urgent', 'action', 'info'].indexOf(a.level) - ['urgent', 'action', 'info'].indexOf(b.level)));
  };

  /** an event arrives from the flight database: routine, so it goes out by itself */
  const flightEvent = (flightId: string, event: FlightEvent, toGate?: string) => {
    const r = fromFlightSystem(worldRef.current, flightId, event, toGate);
    worldRef.current = r.world;
    setWorld(r.world);
    const f = r.world.flights.find((x) => x.id === flightId)!;
    const entry = fromItem(r.item, 'auto', { flight: flightId });
    if (event !== 'delay') crowd.current!.sendFlight(flightId, f.gate);
    if (event === 'boarding' || event === 'final_call') opened.current[flightId] ??= nowRef.current;
    if (event === 'gate_change') {
      told.current[flightId] = new Set();
      setOpen((o) => o.filter((s) => s.flight !== flightId));
      suggest(assistFor(r.world, flightId, nowRef.current));
    }
    if (event === 'final_call') setOpen((o) => o.filter((s) => !(s.flight === flightId && s.kind === 'late')));
    return entry;
  };

  const approve = (s: Suggestion) => {
    const w = worldRef.current;
    const f = s.flight ? w.flights.find((x) => x.id === s.flight) : undefined;
    let deliveries = s.deliveries;
    let watch: Entry['watch'];
    let note: string | undefined;
    if ((s.kind === 'late' || s.kind === 'missing') && f) {
      deliveries = leaveNow(w, s.to).deliveries; // with everyone's walking time as it is right now
      s.to.forEach((id) => crowd.current!.adopt(w.pax.find((p) => p.id === id)!));
      crowd.current!.send(new Set(s.to), f.gate);
      const set = (told.current[f.id] ??= new Set());
      s.to.forEach((id) => set.add(id));
      watch = { ids: s.to, gate: f.gate };
    }
    if (s.kind === 'assist') note = 'Assistance team sent to their position.';
    if (s.kind === 'crowd') note = 'Queue eased without an announcement in the hall.';
    const entry = add({ title: s.title, source: 'Suggested by Aside', mode: 'approved', instead: s.instead, deliveries, everyone: false, flight: s.flight, watch, note });
    setOpen((o) => o.filter((x) => x.id !== s.id));
    setFocus({ kind: 'e', id: entry.id });
  };
  const dismiss = (s: Suggestion) => {
    if (s.flight && (s.kind === 'late' || s.kind === 'missing')) s.to.forEach((id) => (told.current[s.flight!] ??= new Set()).add(id));
    setOpen((o) => o.filter((x) => x.id !== s.id));
    setFocus(null);
  };

  const sendText = () => {
    if (!text.trim()) return;
    const r = fromMicrophone(worldRef.current, text);
    worldRef.current = r.world;
    setWorld(r.world);
    const entry = fromItem(r.item, 'manual');
    if (r.item.flight) crowd.current!.sendFlight(r.item.flight, r.world.flights.find((f) => f.id === r.item.flight)!.gate);
    setText('');
    setFocus({ kind: 'e', id: entry.id });
  };

  const emergency = () => {
    const r = fromMicrophone(worldRef.current, 'Emergency. Please leave the terminal calmly through the nearest exit.');
    const entry = fromItem(r.item, 'manual', { note: 'Loudspeakers switched on as well.' });
    setAlarm(true);
    setArming(false);
    setFocus({ kind: 'e', id: entry.id });
  };

  // ── the terminal keeps running on its own ────────────────────────
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let since = 0;
    let nextAsk = START + 0.6;

    const tick = () => {
      const t = nowRef.current;
      const w = worldRef.current;
      const once = (key: string, at: number, run: () => void) => {
        if (t >= at && !done.current.has(key)) {
          done.current.add(key);
          run();
        }
      };
      // what the flight database and the sensors report over the next minutes
      once('gate', START + 0.8, () => w.flights.find((f) => f.id === 'AZ133')!.gate === 'C04' && flightEvent('AZ133', 'gate_change', 'C11'));
      once('battery', START + 1.8, () => suggest(lowBattery(worldRef.current, t)));
      once('child', START + 3.2, () => {
        const item = fromProximity(worldRef.current, 'max', false);
        if (item) fromItem(item, 'auto', { note: 'Child alert handled by itself. No staff, no loudspeaker.' });
      });
      once('reunited', START + 4.6, () => {
        const item = fromProximity(worldRef.current, 'max', true);
        if (item) fromItem(item, 'auto');
      });
      once('delay', START + 5.6, () => flightEvent('LH908', 'delay'));
      if (t > START + 2.6 && !done.current.has('crowd')) {
        const s = crowdAt(w, 'Security', Math.round(w.pax.length * NORMAL_SECURITY), t);
        if (s) {
          done.current.add('crowd');
          suggest(s);
        }
      }
      // boarding and final call follow the schedule
      for (const f of worldRef.current.flights) {
        const start = f.boarding + f.delay;
        if ((f.status === 'On time' || f.status === 'Delayed') && t >= start) flightEvent(f.id, 'boarding');
        else if (f.status === 'Boarding' && t >= (opened.current[f.id] ?? start) + 7) flightEvent(f.id, 'final_call');
      }
      // … and the software looks ahead: who is not going to make it?
      for (const f of worldRef.current.flights) {
        if (f.status !== 'Boarding' && f.status !== 'Final call') continue;
        const final = f.status === 'Final call';
        if (openRef.current.some((s) => s.flight === f.id && (s.kind === 'missing' || (!final && s.kind === 'late')))) continue;
        const closes = (opened.current[f.id] ?? f.boarding + f.delay) + GATE_OPEN;
        const s = lateFor(worldRef.current, { ...f, boarding: closes - GATE_OPEN, delay: 0 }, t, (told.current[f.id] ??= new Set()));
        if (s) {
          setOpen((o) => o.filter((x) => !(x.flight === f.id && x.kind === 'late')));
          suggest(s);
        }
      }
      // passengers keep asking their Aside instead of the information desk
      if (t >= nextAsk) {
        nextAsk = t + 0.5 + Math.random() * 0.9;
        const crowdPax = worldRef.current.pax.filter((p) => p.crowd);
        const p = crowdPax[Math.floor(Math.random() * crowdPax.length)];
        setAsked((n) => n + 1 + Math.floor(Math.random() * 3));
        add({ title: `“${QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)]}”`, source: `Asked by ${p.name} ${p.surname.charAt(0)}.`, mode: 'ask', instead: '', deliveries: [], everyone: false });
      }
    };

    const loop = (time: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (time - last) / 1000);
      last = time;
      if (pausedRef.current) return;
      const c = crowd.current!;
      c.step(dt * 1.5, worldRef.current);
      nowRef.current += (dt * CLOCK) / 60;
      since += dt;
      if (since < 0.5) return;
      since = 0;
      const pos = new Map(c.walkers.map((k) => [k.id, k]));
      const next: World = {
        ...worldRef.current,
        pax: worldRef.current.pax.map((p) => {
          const k = pos.get(p.id);
          return k ? { ...p, x: Math.round(k.x), y: Math.round(k.y) } : p;
        }),
      };
      worldRef.current = next;
      setWorld(next);
      setNow(nowRef.current);
      try {
        tick();
      } catch (err) {
        console.error(err);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── what is shown ────────────────────────────────────────────────
  const suggestion = focus?.kind === 's' ? open.find((s) => s.id === focus.id) : undefined;
  const entry = focus?.kind === 'e' ? log.find((e) => e.id === focus.id) : undefined;
  const shown: { deliveries: Delivery[]; flight?: string } | undefined = suggestion ?? entry;

  // the map reads these every frame
  live.current.people = () => {
    const walking = new Set(crowd.current!.walkers.map((k) => k.id));
    const standing = worldRef.current.pax.filter((p) => !walking.has(p.id));
    return [...crowd.current!.walkers, ...standing];
  };
  live.current.alarm = alarm;
  live.current.warn = useMemo(() => new Set(suggestion ? suggestion.to : []), [suggestion]);
  const entryIds = useMemo(() => new Set(entry ? entry.deliveries.map((d) => d.to) : []), [entry]);
  live.current.hit = performance.now() < flash.current.until && !entry && !suggestion ? flash.current.ids : entryIds;

  const inUse = useMemo(() => world.flights.map((f) => f.gate), [world.flights]);
  const focusGates = useMemo(() => {
    const f = shown?.flight ? world.flights.find((x) => x.id === shown.flight) : undefined;
    return f ? [f.gate] : [];
  }, [shown, world.flights]);

  const connected = head(world.pax);
  const sent = log.filter((e) => e.mode !== 'ask');
  const autoShare = Math.round(((301 + sent.filter((e) => e.mode === 'auto').length) / (318 + sent.length)) * 100);
  const preview = shown ? samples(shown.deliveries, world) : [];
  const dry = useMemo(() => (text.trim().length > 3 ? fromMicrophone(world, text).item : null), [text, world]);

  const play = (d: Delivery) => {
    if (speaking === d.to + d.text) {
      stopSpeaking();
      setSpeaking(null);
      return;
    }
    setSpeaking(d.to + d.text);
    speak(d.text, d.lang as Lang).then(() => setSpeaking((s) => (s === d.to + d.text ? null : s)));
  };

  const dictate = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = 'en-GB';
    rec.interimResults = false;
    rec.onresult = (e: any) => setText(e.results[0][0].transcript);
    rec.onend = () => setHearing(false);
    rec.onerror = () => setHearing(false);
    setHearing(true);
    rec.start();
  };

  const paxOf = (ids: string[]) => ids.map((id) => world.pax.find((p) => p.id === id)!);
  /** of the people sent to a gate: how many are there by now, and how many were sent */
  const arrived = (e: Entry) => (e.watch ? head(paxOf(e.watch.ids).filter((p) => atGate(world, p))) : 0);
  const tracked = (e: Entry) => (e.watch ? head(paxOf(e.watch.ids)) : 0);
  const statusOf = (f: CFlight) => (f.status === 'On time' ? 'ok' : f.status === 'Delayed' ? 'late' : f.status === 'Boarding' ? 'board' : 'final');

  return (
    <div className={`lk ${alarm ? 'is-alarm' : ''}`}>
      <header className="lk-top">
        <Wordmark />
        <div className="lk-live">
          <span className="lk-dot" /> Flight database connected · Terminal 1
        </div>
        <div className="lk-clock">
          <b>{hhmm(now)}</b>
          <button onClick={() => setPaused((p) => !p)} title="Pause or resume the live terminal">
            {paused ? '▶ Resume' : '❚❚ Pause'}
          </button>
        </div>
        <dl className="lk-kpis">
          <div>
            <dt>Connected</dt>
            <dd>
              {num(connected)} <small>of {num(IN_TERMINAL)}</small>
            </dd>
          </div>
          <div>
            <dt>Sent today</dt>
            <dd>{num(318 + sent.length)}</dd>
          </div>
          <div>
            <dt>Without staff</dt>
            <dd>{autoShare} %</dd>
          </div>
          <div>
            <dt>Questions answered</dt>
            <dd>{num(1236 + asked)}</dd>
          </div>
        </dl>
        {alarm ? (
          <button className="lk-emergency is-on" onClick={() => setAlarm(false)}>
            Emergency active · End
          </button>
        ) : arming ? (
          <span className="lk-arm">
            <button className="lk-emergency is-on" onClick={emergency}>
              Confirm: reach everyone
            </button>
            <button className="lk-ghost" onClick={() => setArming(false)}>
              Cancel
            </button>
          </span>
        ) : (
          <button className="lk-emergency" onClick={() => setArming(true)}>
            Emergency
          </button>
        )}
      </header>

      <main className="lk-main">
        {/* ── left: what needs a person, and what did not ── */}
        <aside className="lk-col">
          <section className="lk-panel lk-needs">
            <h2>
              Needs you <b>{open.length}</b>
            </h2>
            {open.length === 0 && <p className="lk-empty">Nothing right now. Aside is handling the routine.</p>}
            {open.map((s) => (
              <button key={s.id} className={`lk-sug is-${s.level} ${focus?.kind === 's' && focus.id === s.id ? 'is-open' : ''}`} onClick={() => setFocus({ kind: 's', id: s.id })}>
                <span className="lk-tag">{LEVEL[s.level]}</span>
                <b>{s.title}</b>
                <span className="lk-why">{s.why}</span>
                <span className="lk-go">Review suggestion →</span>
              </button>
            ))}
          </section>
          <section className="lk-panel lk-feed">
            <h2>
              Handled by Aside <b>{log.length}</b>
            </h2>
            <div className="lk-scroll">
              {log.length === 0 && <p className="lk-empty">Waiting for the first event from the flight database …</p>}
              {log.map((e) =>
                e.mode === 'ask' ? (
                  <div key={e.id} className="lk-row is-ask">
                    <time>{hhmm(e.time)}</time>
                    <div>
                      <b>{e.title}</b>
                      <span>{e.source} · answered in the ear</span>
                    </div>
                  </div>
                ) : (
                  <button key={e.id} className={`lk-row is-${e.mode} ${focus?.kind === 'e' && focus.id === e.id ? 'is-open' : ''}`} onClick={() => setFocus({ kind: 'e', id: e.id })}>
                    <time>{hhmm(e.time)}</time>
                    <div>
                      <b>{e.title}</b>
                      <span>
                        {e.mode === 'auto' ? 'Sent automatically' : e.mode === 'approved' ? 'Approved by staff' : 'Staff announcement'} · {people(head(e.deliveries.map((d) => world.pax.find((p) => p.id === d.to))))}
                        {e.watch ? ` · ${num(arrived(e))} of ${num(tracked(e))} at the gate` : ''}
                      </span>
                    </div>
                  </button>
                ),
              )}
            </div>
          </section>
        </aside>

        {/* ── centre: the terminal, live ── */}
        <section className="lk-centre">
          <div className="lk-map">
            <Map3D live={live} count={world.pax.length} inUse={inUse} focus={focusGates} zone={suggestion?.zone ?? null} />
            <p className="lk-legend">
              <span>
                <i className="is-idle" /> Connected passenger
              </span>
              <span>
                <i className="is-hit" /> Hears this announcement
              </span>
              <span>
                <i className="is-warn" /> Affected by a problem
              </span>
            </p>
            <p className="lk-hint">Drag to turn · scroll to zoom</p>
          </div>
          <div className="lk-panel lk-flights">
            <table>
              <thead>
                <tr>
                  <th>Flight</th>
                  <th>To</th>
                  <th>Gate</th>
                  <th>Boarding</th>
                  <th>Status</th>
                  <th>Passengers</th>
                  <th>At the gate</th>
                  <th className="lk-sim">Simulate a flight-database event</th>
                </tr>
              </thead>
              <tbody>
                {world.flights.map((f) => {
                  const pax = world.pax.filter((p) => p.flight === f.id);
                  const there = pax.filter((p) => atGate(world, p)).length / pax.length;
                  return (
                    <tr key={f.id} className={shown?.flight === f.id ? 'is-open' : ''}>
                      <td>
                        <b>{f.code}</b>
                      </td>
                      <td>{f.city}</td>
                      <td>
                        <b>{f.gate}</b>
                      </td>
                      <td>
                        {hhmm(f.boarding + f.delay)}
                        {f.delay > 0 && <small> +{f.delay}</small>}
                      </td>
                      <td>
                        <span className={`lk-status is-${statusOf(f)}`}>{f.status}</span>
                      </td>
                      <td>{num(head(pax))}</td>
                      <td>
                        <span className="lk-bar">
                          <i style={{ width: `${Math.round(there * 100)}%` }} />
                        </span>
                        {Math.round(there * 100)} %
                      </td>
                      <td className="lk-sim">
                        {EVENTS.map(([ev, label]) => (
                          <button key={ev} onClick={() => setFocus({ kind: 'e', id: flightEvent(f.id, ev).id })}>
                            {label}
                          </button>
                        ))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── right: the announcement itself ── */}
        <aside className="lk-col">
          <section className="lk-panel lk-detail" ref={detail}>
            {suggestion ? (
              <>
                <span className={`lk-tag is-${suggestion.level}`}>{LEVEL[suggestion.level]}</span>
                <h3>{suggestion.title}</h3>
                <p className="lk-why">{suggestion.why}</p>
                <p className="lk-plan">
                  <b>Aside suggests</b>
                  {suggestion.plan}
                </p>
              </>
            ) : entry ? (
              <>
                <span className={`lk-tag is-${entry.mode}`}>{entry.mode === 'auto' ? 'Sent automatically' : entry.mode === 'approved' ? 'Approved by staff' : 'Staff announcement'}</span>
                <h3>{entry.title}</h3>
                <p className="lk-why">
                  {entry.source} · {hhmm(entry.time)}
                  {entry.note ? ` · ${entry.note}` : ''}
                </p>
                {entry.watch && (
                  <p className="lk-plan">
                    <b>Result</b>
                    {num(arrived(entry))} of {num(tracked(entry))} have reached gate {entry.watch.gate}.{arrived(entry) === tracked(entry) ? ' All in time.' : ' The rest are on their way.'}
                  </p>
                )}
              </>
            ) : (
              <>
                <h3>All quiet.</h3>
                <p className="lk-why">Routine announcements go out by themselves. When Aside sees a problem coming, it appears on the left with a finished announcement. Pick one to see who it reaches and what they hear.</p>
              </>
            )}

            {shown && (
              <>
                <p className="lk-reach">
                  <b>{num(head(shown.deliveries.map((d) => world.pax.find((p) => p.id === d.to))))}</b>
                  <span>
                    of {num(connected)} connected passengers
                    <br />
                    {suggestion ? 'would hear this' : 'heard this'}. Everyone else: nothing.
                  </span>
                </p>
                <div className="lk-hear">
                  {preview.map(({ d, p }) => (
                    <button key={d.to} className={speaking === d.to + d.text ? 'is-on' : ''} onClick={() => play(d)}>
                      <span className="lk-who">
                        {p?.name} {p?.surname.charAt(0)}. · {LANGS[d.lang].label}
                        {p?.role === 'child' ? ' · child' : ''}
                        <em>{hasVoice(d.text) ? (speaking === d.to + d.text ? '❚❚ Playing' : '▶ Listen') : 'Text preview'}</em>
                      </span>
                      <span className="lk-say">“{d.text}”</span>
                    </button>
                  ))}
                </div>
                {(suggestion?.instead || (entry?.instead && !entry.instead.startsWith('—'))) && (
                  <p className="lk-instead">
                    <b>Without Aside</b>
                    {suggestion ? suggestion.instead : entry!.instead}
                  </p>
                )}
              </>
            )}

            {suggestion && (
              <div className="lk-actions">
                <button className="lk-primary" onClick={() => approve(suggestion)}>
                  Send to {people(head(suggestion.to.map((id) => world.pax.find((p) => p.id === id))))}
                </button>
                <button className="lk-ghost" onClick={() => dismiss(suggestion)}>
                  Dismiss
                </button>
              </div>
            )}
          </section>

          <section className="lk-panel lk-compose">
            <h2>Your own announcement</h2>
            <div className="lk-input">
              <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Type it the way you would say it, e.g. “OS455 final call, please go to gate B12”" rows={2} />
              <button className={`lk-mic ${hearing ? 'is-on' : ''}`} onClick={dictate} title="Speak instead of typing">
                {hearing ? 'Listening …' : 'Speak'}
              </button>
            </div>
            <p className="lk-dry">
              {dry ? (
                <>
                  Goes to <b>{num(head(dry.deliveries.map((d) => world.pax.find((p) => p.id === d.to))))}</b> of {num(connected)} · {plain(dry.rule)}
                </>
              ) : (
                'Aside works out who it concerns before anything is sent.'
              )}
            </p>
            <button className="lk-primary" disabled={!dry} onClick={sendText}>
              Send
            </button>
          </section>
        </aside>
      </main>
    </div>
  );
}
