import { useEffect, useMemo, useRef, useState } from 'react';
import { LANGS, type Lang } from '../lib/speech';
import { preloadVoice, speak, stopSpeaking } from '../lib/voice';
import { CITY } from '../lib/routing';
import {
  CY, GATES, HALL, PIERS, PLACES, RANGE, SECURITY, clampWalk, fromFlightSystem, fromMicrophone, fromProximity, initialWorld, routeTo,
  inZone, M_PER_UNIT, type CPax, type FlightEvent, type Item, type World,
} from './world';
import { Crowd, draw, type Dot } from './sim';
import { Map3D } from './Map3D';
import { LEG_REF, STATUS_CODE, aodbMessage, etd, nextScripted, std, type AodbMsg } from './aodb';
import './simple.css';

/**
 * Aside — the software an airport would actually run.
 *
 * Aside does not replace the airport's systems. It sits between what the
 * airport already produces (flight database events, the gate microphone,
 * name paging) and the loudspeakers, and turns every announcement into a
 * personal one. Four tabs, nothing else:
 *   1 Overview       the few numbers, the latest announcement, our functions
 *   2 Announcements  what comes in from the airport and what goes out
 *   3 Map            where the connected passengers are
 *   4 Passengers     everyone connected, in groups
 *
 * The routing is real. Passengers are simulated; each simulated background
 * passenger is one traveller (SCALE = 1).
 */

const SCALE = 1;
const IN_TERMINAL = 1400;
const DEAD_BATTERY = 10;
const OPS_START = 14 * 60 + 20;
const LOW_BATTERY = 25;
const NEED_LABEL: Record<string, string> = { assist: 'Needs assistance', family: 'Families with children', battery: 'Clip battery low' };
/** the airport's flight database produces an event about every AUTO_EVERY seconds */
const AUTO_EVERY = 15;
/** emergency presets: what the duty manager can trigger in one step */
const EM_PRESETS: { id: string; label: string; text: string }[] = [
  { id: 'evac', label: 'Evacuation', text: 'Emergency: please evacuate the terminal calmly through the nearest exit.' },
  { id: 'shelter', label: 'Shelter in place', text: 'Emergency: please stay where you are and follow the instructions of airport staff.' },
  { id: 'security', label: 'Security incident', text: 'Emergency: the security checkpoint is closed. Please move away from the checkpoint area.' },
  { id: 'custom', label: 'Custom text', text: '' },
];
type EmOut = 'both' | 'speakers' | 'devices';
const TAG_LABEL: Record<string, string> = { delay: 'DELAY', gate: 'GATE CHANGE', boarding: 'BOARDING', final: 'FINAL CALL', family: 'FAMILY', emergency: 'EMERGENCY', page: 'PAGING', manual: 'MANUAL' };
const tagOf = (i: Item) => {
  const t = i.title.toLowerCase();
  if (i.kind === 'emergency' || t.startsWith('emergency')) return 'emergency';
  if (i.source === 'proximity') return 'family';
  if (t.startsWith('name paging')) return 'page';
  if (t.startsWith('final')) return 'final';
  if (t.startsWith('gate change')) return 'gate';
  if (t.startsWith('delay') || t.startsWith('back on time')) return 'delay';
  if (t.startsWith('boarding')) return 'boarding';
  return 'manual';
};
const SRC: Record<Item['source'], string> = {
  aodb: 'Flight database',
  mic: 'Manual announcement',
  proximity: 'Family mode · automatic',
  wayfinding: 'Wayfinding',
  device: 'Passenger setting',
};
type Ws = 'ops' | 'announce' | 'pax';
const WS: [Ws, string, string][] = [
  ['ops', 'Operations', 'ops'],
  ['announce', 'Announce', 'announce'],
  ['pax', 'Passengers', 'pax'],
];
type Dock = 'flights' | 'aodb' | 'group';
const DOCK: [Dock, string][] = [
  ['flights', 'Departures'],
  ['aodb', 'Flight database'],
  ['group', 'Group'],
];

/** name paging: today the whole terminal hears "Passenger Müller…"; with Aside only Müller does */
type PV = { name: string; city: string; gate: string; walk: number };
const PAGE: Record<Lang, (v: PV) => string> = {
  en: (v) => `${v.name}, please come to gate ${v.gate} now. Your flight to ${v.city} is waiting for you. It’s about ${v.walk} minutes on foot.`,
  de: (v) => `${v.name}, bitte komm jetzt zu Gate ${v.gate}. Dein Flug nach ${v.city} wartet auf dich. Es sind etwa ${v.walk} Minuten zu Fuß.`,
  it: (v) => `${v.name}, vai subito al gate ${v.gate}. Il tuo volo per ${v.city} ti sta aspettando. Sono circa ${v.walk} minuti a piedi.`,
  fr: (v) => `${v.name}, merci de vous rendre porte ${v.gate} maintenant. Votre vol pour ${v.city} vous attend. Environ ${v.walk} minutes à pied.`,
  es: (v) => `${v.name}, ve ahora a la puerta ${v.gate}. Tu vuelo a ${v.city} te está esperando. Son unos ${v.walk} minutos a pie.`,
  ja: (v) => `${v.name}さん、今すぐ${v.gate}番ゲートへお越しください。${v.city}行きの便がお待ちしています。歩いて約${v.walk}分です。`,
};

const hhmm = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(Math.floor(min % 60)).padStart(2, '0')}`;
const hhmmss = (min: number) => `${hhmm(min)}:${String(Math.floor((min * 60) % 60)).padStart(2, '0')}`;
const num = (n: number) => n.toLocaleString('en-GB');
/** head-count a list of simulated passengers stands for */
const people = (list: (CPax | undefined)[]) => list.reduce((a, p) => a + (p ? (p.crowd ? SCALE : 1) : 0), 0);


type Group = { id: string; label: string; members: CPax[]; alert?: boolean; warn?: string };

export function Simple() {
  const [ws, setWs] = useState<Ws>('ops');
  const [dock, setDock] = useState<Dock>('flights');
  const [world, setWorld] = useState<World>(initialWorld);
  const [feed, setFeed] = useState<Item[]>([]);
  const [aodb, setAodb] = useState<AodbMsg[]>([]);
  const [aodbSel, setAodbSel] = useState<number | null>(null);
  const [aodbDone, setAodbDone] = useState(false);
  // announcement log filters (Announce workspace)
  const [annSrc, setAnnSrc] = useState<'all' | 'aodb' | 'mic' | 'family' | 'emergency'>('all');
  const [annFlight, setAnnFlight] = useState('');
  const [annQ, setAnnQ] = useState('');
  const [annSel, setAnnSel] = useState<number | null>(null);
  const [famAt, setFamAt] = useState('');
  /** when each child left their family's range (hh:mm:ss) */
  const [awayAt, setAwayAt] = useState<Record<string, string>>({});
  const awayRef = useRef(new Set<string>());
  const [mic, setMic] = useState('');
  const [target, setTarget] = useState('speaker');
  // combinable audience filters: flight AND area AND group
  const [fFlight, setFFlight] = useState('');
  const [fZone, setFZone] = useState('');
  const [fNeed, setFNeed] = useState('');
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [pa, setPa] = useState(false);
  const [emOpen, setEmOpen] = useState(false);
  const [emPreset, setEmPreset] = useState('evac');
  const [emText, setEmText] = useState(EM_PRESETS[0].text);
  const [emOut, setEmOut] = useState<EmOut>('both');
  const [emLive, setEmLive] = useState<EmOut>('both');
  const [ops, setOps] = useState(OPS_START);
  const [density, setDensity] = useState(true);
  const [mapOn, setMapOn] = useState(true);
  const [dockOn, setDockOn] = useState(true);
  const [viewKey, setViewKey] = useState(0);
  // Announce panels can each be closed and reopened
  const [annLog, setAnnLog] = useState(true);
  const [annDet, setAnnDet] = useState(true);
  const [annCmp, setAnnCmp] = useState(true);
  // Passengers page: groups in front, map only on request
  const [paxGroups, setPaxGroups] = useState(true);
  const [paxMap, setPaxMap] = useState(false);
  const [auto, setAuto] = useState(true);
  const [famOut, setFamOut] = useState(false);
  const [famHandled, setFamHandled] = useState(0);
  const [group, setGroup] = useState('flight:AZ133');
  const [open, setOpen] = useState<Record<string, boolean>>({ child: true, flights: true, families: true, care: true, devices: true, languages: false });

  const worldRef = useRef(world);
  worldRef.current = world;
  const famRef = useRef(false);
  const opsRef = useRef(OPS_START);
  const canvas = useRef<HTMLCanvasElement>(null);
  const seq = useRef(100000);
  const crowd = useRef<Crowd | null>(null);
  if (!crowd.current) crowd.current = new Crowd(world);
  const live = useRef({ hit: new Set<string>(), density });

  useEffect(() => {
    preloadVoice();
    return () => stopSpeaking();
  }, []);

  // the terminal keeps moving on its own
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let since = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const c = crowd.current!;
      c.step(dt, worldRef.current);
      opsRef.current += dt / 60;
      since += dt;
      if (since > 1) {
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
        setOps(opsRef.current);
      }
      if (canvas.current) {
        const L = live.current;
        const dots: Dot[] = c.walkers.map((k) => ({ x: k.x, y: k.y, state: L.hit.has(k.id) ? 1 : 0 }));
        draw(canvas.current, dots, [...c.walkers, ...worldRef.current.pax.filter((p) => !p.crowd)], { people: true, density: L.density }, now / 1000);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // keys 1–4 switch tabs (not while typing)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return;
      const i = ['1', '2', '3'].indexOf(e.key);
      if (i >= 0) setWs(WS[i][0]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const latest = feed[0];
  // the people an announcement reached light up blue for a moment, then go back to normal
  const [flashOn, setFlashOn] = useState(false);
  useEffect(() => {
    if (!latest) return;
    setFlashOn(true);
    const t = setTimeout(() => setFlashOn(false), 3500);
    return () => clearTimeout(t);
  }, [latest?.id]);
  const hit = useMemo(() => new Set(flashOn ? latest?.deliveries.map((d) => d.to) ?? [] : []), [latest, flashOn]);
  live.current = { hit, density };
  const paxById = useMemo(() => Object.fromEntries(world.pax.map((p) => [p.id, p])) as Record<string, CPax>, [world]);
  const named = useMemo(() => world.pax.filter((p) => !p.crowd), [world]);
  const connected = people(world.pax);
  const reach = (i: Item) => people(i.deliveries.map((d) => paxById[d.to]));

  function publish(item: Item | null, next?: World) {
    if (!item) return;
    if (next) {
      worldRef.current = next;
      setWorld(next);
    }
    item.time = hhmmss(opsRef.current);
    setFeed((f) => [item, ...f].slice(0, 40));
    if (item.flight && (item.kind === 'gate_change' || item.kind === 'boarding' || item.kind === 'final_call')) {
      crowd.current!.sendFlight(item.flight, (next ?? worldRef.current).flights.find((f) => f.id === item.flight)!.gate);
    }
    if (item.kind === 'emergency') setPa(true);
  }

  // announcements are automatic: the airport's flight database (AODB) publishes AIDX change
  // messages; each message updates the leg and is routed as a personal announcement
  const scriptRef = useRef(0);
  const aodbSeq = useRef(0);
  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => {
      const w = worldRef.current;
      const n = nextScripted(w, scriptRef.current);
      if (!n) {
        setAodbDone(true);
        return;
      }
      scriptRef.current = n.at + 1;
      const r = fromFlightSystem(w, n.flight, n.event);
      const msg = aodbMessage(++aodbSeq.current, opsRef.current, hhmmss(opsRef.current), w, r.world, n.flight, n.event);
      msg.itemId = r.item.id;
      setAodb((l) => [msg, ...l].slice(0, 60));
      publish(r.item, r.world);
    }, AUTO_EVERY * 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);
  // children in a busy terminal drift away from their parents now and then: Aside notices
  // when a child is more than RANGE (≈ 45 m) away and tells child and parent, nobody else
  useEffect(() => {
    if (!auto) return;
    const tick = () => {
      const w = worldRef.current;
      const kids = w.pax.filter((p) => p.role === 'child' && p.guardian && p.id !== 'max');
      const away = kids.filter((k) => awayRef.current.has(k.id));
      const home = kids.filter((k) => !awayRef.current.has(k.id));
      const back = away.length > 0 && (away.length >= 2 || !home.length || Math.random() < 0.35);
      const k = back ? away[0] : home[Math.floor(Math.random() * home.length)];
      if (!k) return;
      const g = w.pax.find((p) => p.id === k.guardian)!;
      let pos: { x: number; y: number };
      if (back) pos = { x: g.x + 12, y: g.y + 8 };
      else {
        const a = Math.random() * Math.PI * 2;
        const d = (55 + Math.random() * 40) / M_PER_UNIT;
        pos = clampWalk(g.x + Math.cos(a) * d, g.y + Math.sin(a) * d);
        if (Math.hypot(pos.x - g.x, pos.y - g.y) <= RANGE) pos = clampWalk(g.x - d, g.y);
      }
      const next: World = { ...w, pax: w.pax.map((q) => (q.id === k.id ? { ...q, ...pos } : q)) };
      worldRef.current = next;
      setWorld(next);
      if (back) awayRef.current.delete(k.id);
      else awayRef.current.add(k.id);
      setAwayAt((m) => ({ ...m, [k.id]: back ? '' : hhmmss(opsRef.current) }));
      publish(fromProximity(next, k.id, back));
    };
    const first = setTimeout(tick, 4000);
    const t = setInterval(tick, 22000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);

  /**
   * Manual announcement: either the classic way over the loudspeakers (everyone hears it),
   * or only to one group of Aside users. Everything else arrives automatically.
   */
  const buildManual = (w: World, raw: string, to: string): Item | null => {
    const text = raw.trim();
    if (to === 'speaker') {
      if (!text) return null;
      const r = fromMicrophone(w, text, { kind: 'all' });
      return { ...r.item, title: 'Loudspeakers · everyone', rule: 'loudspeakers + every Aside device' };
    }
    if (to.startsWith('pax:')) {
      const p = w.pax.find((x) => x.id === to.slice(4));
      const f = p && w.flights.find((x) => x.id === p.flight);
      if (!p || !f) return null;
      const v: PV = { name: p.name, city: CITY[f.city]?.[p.lang] ?? f.city, gate: f.gate, walk: routeTo(p, f.gate).minutes };
      return {
        id: ++seq.current,
        time: '',
        source: 'mic',
        title: `Name paging · ${p.name} ${p.surname}`,
        original: text || `Passenger ${p.name} ${p.surname}, travelling to ${f.city}, please come to gate ${f.gate} immediately.`,
        rule: `passenger = ${p.name} ${p.surname}`,
        audience: 'targeted',
        deliveries: [text ? { to: p.id, lang: 'en' as Lang, text: `${p.name}, ${text.charAt(0).toLowerCase()}${text.slice(1)}` } : { to: p.id, lang: p.lang, text: PAGE[p.lang](v) }],
        total: w.pax.length,
      };
    }
    if (!text) return null;
    if (to === 'group') {
      const zone = fZone ? new Set(inZone(w, fZone).map((p) => p.id)) : null;
      const fl = w.flights.find((f) => f.id === fFlight);
      const list = w.pax.filter(
        (p) =>
          (!fFlight || p.flight === fFlight) &&
          (!zone || zone.has(p.id)) &&
          (!fNeed || (fNeed === 'assist' ? !!p.needs : fNeed === 'family' ? !!p.family : p.device === 'clip' && (p.battery ?? 100) < LOW_BATTERY)),
      );
      const parts = [fl && `${fl.code} → ${fl.city}`, fZone && `near ${fZone}`, fNeed && NEED_LABEL[fNeed]].filter(Boolean) as string[];
      return {
        id: ++seq.current,
        time: '',
        source: 'mic',
        title: `Relayed · ${parts.length ? parts.join(' · ') : 'all Aside users'}`,
        original: text,
        rule: parts.length ? parts.join(' AND ') : 'every Aside user · loudspeakers stay silent',
        audience: 'targeted',
        deliveries: list.map((p) => ({ to: p.id, lang: 'en' as Lang, text: `${p.name}, ${text.charAt(0).toLowerCase()}${text.slice(1)}` })),
        total: w.pax.length,
      };
    }
    if (to.startsWith('flight:')) return fromMicrophone(w, text, { kind: 'flight', id: to.slice(7) }).item;
    if (to === 'assist') return fromMicrophone(w, text, { kind: 'assist' }).item;
    if (to.startsWith('zone:')) return fromMicrophone(w, text, { kind: 'zone', place: to.slice(5) }).item;
    return null;
  };
  const preview = useMemo(() => {
    const it = buildManual(world, mic, target);
    if (!it) return null;
    return { n: people(it.deliveries.map((d) => paxById[d.to])), rule: it.rule, all: it.audience === 'all' };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mic, target, world, paxById, fFlight, fZone, fNeed]);
  const sendManual = () => {
    const it = buildManual(worldRef.current, mic, target);
    if (!it) return;
    publish(it);
    setMic('');
  };
  /** emergency: one text, played on the loudspeakers, on every Aside device, or both */
  const emergency = () => {
    const w = worldRef.current;
    const text = emText.trim();
    if (!text) return;
    const toDevices = emOut !== 'speakers';
    const toSpeakers = emOut !== 'devices';
    // evacuation has approved translations: every device hears it in its own language
    const base = emPreset === 'evac' ? fromMicrophone(w, text).item : null;
    const it: Item = {
      id: ++seq.current,
      time: '',
      source: 'mic',
      kind: 'emergency',
      title: `Emergency · ${toSpeakers && toDevices ? 'loudspeakers + all devices' : toSpeakers ? 'loudspeakers only' : 'all devices only'}`,
      original: text,
      rule: toSpeakers && toDevices ? 'emergency → loudspeakers + every device' : toSpeakers ? 'emergency → loudspeakers' : 'emergency → every device, loudspeakers silent',
      audience: toSpeakers ? 'all' : 'targeted',
      deliveries: toDevices ? (base?.deliveries ?? w.pax.map((p) => ({ to: p.id, lang: 'en' as Lang, text }))) : [],
      total: w.pax.length,
    };
    setEmLive(emOut);
    setEmOpen(false);
    publish(it);
    // the loudspeakers carry the operator's text as spoken, in English
    stopSpeaking();
    if (toSpeakers) speak(text, 'en');
  };
  const endEmergency = () => {
    stopSpeaking();
    setPa(false);
  };
  const play = (to: string, text: string, lang: Lang) => {
    stopSpeaking();
    setSpeaking(to);
    speak(text, lang).then(() => setSpeaking((s) => (s === to ? null : s)));
  };
  /** family mode needs no operator: it fires by itself when a child leaves the range */
  const family = (out: boolean) => {
    if (famRef.current === out) return;
    famRef.current = out;
    setFamOut(out);
    if (!out) setFamHandled((n) => n + 1);
    else setFamAt(hhmmss(opsRef.current));
    setAwayAt((a) => ({ ...a, max: out ? hhmmss(opsRef.current) : '' }));
    publish(fromProximity(worldRef.current, 'max', !out));
  };
  const reset = () => {
    stopSpeaking();
    opsRef.current = OPS_START;
    setOps(OPS_START);
    const fresh = initialWorld();
    worldRef.current = fresh;
    crowd.current!.reset(fresh);
    setWorld(fresh);
    setFeed([]);
    setAodb([]);
    setAodbSel(null);
    setAodbDone(false);
    scriptRef.current = 0;
    aodbSeq.current = 0;
    setSpeaking(null);
    setPa(false);
    famRef.current = false;
    setFamOut(false);
    setFamHandled(0);
    setFamAt('');
    setAwayAt({});
    awayRef.current = new Set();
    setAnnSel(null);
    setMic('');
  };

  // people on the map can be moved by hand; the family check runs on every move
  const moveTo = (id: string, x: number, y: number) => {
    const next: World = { ...worldRef.current, pax: worldRef.current.pax.map((q) => (q.id === id ? { ...q, x, y } : q)) };
    worldRef.current = next;
    setWorld(next);
    const child = next.pax.find((q) => q.id === 'max')!;
    const mum = next.pax.find((q) => q.id === 'sarah')!;
    const dist = Math.hypot(child.x - mum.x, child.y - mum.y);
    if (!famRef.current && dist > RANGE) family(true);
    else if (famRef.current && dist < RANGE * 0.88) family(false);
  };

  // ── plain numbers ────────────────────────────────────────────────
  const delivered = feed.reduce((a, i) => a + reach(i), 0);
  const langs = useMemo(() => {
    const m: Record<string, CPax[]> = {};
    world.pax.forEach((p) => (m[p.lang] ??= []).push(p));
    return Object.entries(m)
      .map(([l, list]) => [l, people(list)] as [string, number])
      .sort((a, b) => b[1] - a[1]);
  }, [world]);
  const clips = people(world.pax.filter((p) => p.device === 'clip'));
  const lowClips = named.filter((p) => p.device === 'clip' && (p.battery ?? 100) < LOW_BATTERY);
  const clipList = world.pax.filter((p) => p.device === 'clip');
  const devDead = people(clipList.filter((p) => (p.battery ?? 100) < DEAD_BATTERY));
  const devLow = people(clipList.filter((p) => (p.battery ?? 100) >= DEAD_BATTERY && (p.battery ?? 100) < LOW_BATTERY));
  const devOk = clips - devDead - devLow;
  const nextFlight = [...world.flights].filter((f) => f.status !== 'Final call').sort((a, b) => a.boarding + a.delay - (b.boarding + b.delay))[0];
  const activeFlight = latest?.flight;
  const pages = feed.filter((i) => i.title.startsWith('Name paging')).length;

  const FUNCTIONS: [string, string, string, string][] = [
    ['Personal announcements', 'ON', 'grn', `${feed.length} routed this session · ${num(delivered)} messages delivered`],
    ['Language matching', `${langs.length} LANGUAGES`, 'grn', langs.slice(0, 4).map(([l, n]) => `${LANGS[l as Lang].label} ${num(n)}`).join(' · ')],
    ['Name paging', 'ON', 'grn', `Only the paged passenger hears it · ${pages} this session`],
    [
      'Family mode',
      famOut ? 'ACTING' : 'AUTOMATIC',
      famOut ? 'amb' : 'grn',
      famOut ? 'Max Miller left his family’s range · child and parent are being told' : `${num(Math.round(connected * 0.083))} family profiles linked · ${famHandled} handled automatically`,
    ],
    ['Own earbuds or Aside clip', lowClips.length ? `${lowClips.length} LOW` : 'ON', lowClips.length ? 'amb' : 'grn', `${num(clips)} Aside clips · ${num(connected - clips)} own earbuds`],
    ['Emergency override', pa ? 'ACTIVE' : 'STANDBY', pa ? 'red' : 'amb', pa ? (emLive === 'both' ? 'All devices and all loudspeakers' : emLive === 'speakers' ? 'Loudspeakers only' : 'All devices only') : 'Loudspeakers stay silent until an emergency'],
  ];

  // ── child alerts: children with a guardian who are outside the family range ──
  const childAlerts = useMemo(
    () =>
      world.pax
        .filter((p) => p.role === 'child' && p.guardian)
        .map((c) => {
          const g = world.pax.find((x) => x.id === c.guardian)!;
          return { child: c, guardian: g, m: Math.round(Math.hypot(c.x - g.x, c.y - g.y) * M_PER_UNIT) };
        })
        .filter((a) => a.m > RANGE * M_PER_UNIT),
    [world],
  );
  const alertM = Object.fromEntries(childAlerts.map((a) => [a.child.id, a])) as Record<string, (typeof childAlerts)[number]>;

  // ── passenger groups (the tree on the Passengers tab) ─────────────
  const tree = useMemo(() => {
    const P = world.pax;
    const families = [...new Set(P.map((p) => p.family).filter(Boolean))] as string[];
    const sections: { id: string; label: string; groups: Group[] }[] = [
      {
        id: 'child',
        label: 'Child alert',
        groups: childAlerts.map((a) => ({
          id: `child:${a.child.id}`,
          label: `${a.child.name} ${a.child.surname} (${a.child.age})`,
          warn: `too far away · ${a.m} m`,
          members: [a.child, a.guardian],
        })),
      },
      { id: 'flights', label: 'Flights', groups: world.flights.map((f) => ({ id: `flight:${f.id}`, label: `${f.code} → ${f.city} · ${f.gate}`, members: P.filter((p) => p.flight === f.id) })) },
      {
        id: 'families',
        label: 'Families',
        groups: families.map((fam) => ({ id: `family:${fam}`, label: fam, members: P.filter((p) => p.family === fam), alert: famOut && fam === 'Miller family' })),
      },
      {
        id: 'care',
        label: 'Children & assistance',
        groups: [
          { id: 'care:children', label: 'Children travelling', members: P.filter((p) => p.role === 'child') },
          { id: 'care:assist', label: 'Assistance needed', members: P.filter((p) => p.needs) },
        ],
      },
      {
        id: 'devices',
        label: 'Connected via',
        groups: [
          { id: 'dev:clip', label: 'Aside clip', members: P.filter((p) => p.device === 'clip') },
          { id: 'dev:own', label: 'Own earbuds', members: P.filter((p) => p.device === 'own') },
          { id: 'dev:low', label: `Clips under ${LOW_BATTERY} %`, members: P.filter((p) => p.device === 'clip' && !p.crowd && (p.battery ?? 100) < LOW_BATTERY), alert: lowClips.length > 0 },
        ],
      },
      { id: 'languages', label: 'Language', groups: langs.map(([l]) => ({ id: `lang:${l}`, label: LANGS[l as Lang].label, members: P.filter((p) => p.lang === l) })) },
    ];
    return sections;
  }, [world, famOut, langs, lowClips.length, childAlerts]);
  const sel = tree.flatMap((s) => s.groups).find((g) => g.id === group);
  const selNamed = sel ? sel.members.filter((p) => !p.crowd) : [];

  // ── derived views for the new shell ──────────────────────────────
  const paxOn = (fid: string) => people(world.pax.filter((p) => p.flight === fid));
  const langsOn = (fid: string) => new Set(world.pax.filter((p) => p.flight === fid).map((p) => p.lang)).size;
  const tone = (s: string) => (s === 'Delayed' ? 'warn' : s === 'Final call' ? 'crit' : s === 'Boarding' ? 'ok' : 'idle');
  const pickFlight = (fid: string) => {
    setFFlight(fid);
    setFZone('');
    setFNeed('');
    setTarget('group');
    setWs('announce');
  };

  const itemPanel = (it: Item | undefined) => {
    if (!it) return <p className="ax-empty">No announcement yet. Events from the flight database are routed the moment they arrive.</p>;
    const langs = [...new Set(it.deliveries.map((d) => d.lang))];
    // one sample per language: the version a real passenger received, named passengers first
    const samples = langs.map((l) => it.deliveries.filter((d) => d.lang === l).sort((a, b) => Number(!!paxById[a.to]?.crowd) - Number(!!paxById[b.to]?.crowd))[0]);
    return (
      <div className="ax-latest" key={it.id}>
        <div className="ax-latest-h">
          <span className={`ax-tag t-${tagOf(it)}`}>{TAG_LABEL[tagOf(it)]}</span>
          <span className="ax-dim">
            {it.time} · {SRC[it.source]}
          </span>
        </div>
        <h3>{it.title.split(' · ').slice(1).join(' · ') || it.title}</h3>
        <p className={it.kind === 'emergency' ? 'ax-crit' : 'ax-struck'}>{it.original}</p>
        <dl className="ax-kv">
          <div>
            <dt>Reached</dt>
            <dd>
              <b>{num(reach(it))}</b> passengers
            </dd>
          </div>
          <div>
            <dt>Languages</dt>
            <dd>
              <b>{langs.length}</b> {langs.map((l) => LANGS[l].native).join(' · ')}
            </dd>
          </div>
          <div>
            <dt>Loudspeakers</dt>
            <dd className={it.audience === 'all' ? 'ax-crit' : ''}>{it.audience === 'all' ? 'On' : 'Silent'}</dd>
          </div>
          <div>
            <dt>Rule</dt>
            <dd className="ax-dim">{it.rule}</dd>
          </div>
        </dl>
        {samples.length > 0 && (
          <div className="ax-samples">
            <span>Listen</span>
            {samples.map((d) => (
              <button key={d.lang} className={`ax-hearas ${speaking === d.to ? 'is-live' : ''}`} onClick={() => play(d.to, d.text, d.lang)} title={d.text}>
                <Ico n="play" /> {LANGS[d.lang].native}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };
  const latestPanel = itemPanel(latest);

  // announcement log with filters
  const srcOf = (i: Item) => (tagOf(i) === 'emergency' ? 'emergency' : i.source === 'proximity' ? 'family' : i.source === 'aodb' ? 'aodb' : i.source === 'mic' ? 'mic' : 'other');
  const q = annQ.trim().toLowerCase();
  const annList = feed.filter(
    (i) => (annSrc === 'all' || srcOf(i) === annSrc) && (!annFlight || i.flight === annFlight || i.deliveries.some((d) => paxById[d.to]?.flight === annFlight && i.source === 'mic')) && (!q || `${i.title} ${i.original}`.toLowerCase().includes(q)),
  );
  const annItem = feed.find((i) => i.id === annSel) ?? annList[0];
  const composer = (
    <div className="ax-form">
      <div className="ax-seg">
        <button className={target === 'speaker' ? 'is-on' : ''} onClick={() => setTarget('speaker')}>
          Loudspeakers
        </button>
        <button className={target !== 'speaker' ? 'is-on' : ''} onClick={() => target === 'speaker' && setTarget('group')}>
          Aside group
        </button>
      </div>
      {target === 'speaker' ? (
        <p className="ax-note">Classic PA. Every loudspeaker and every Aside device.</p>
      ) : (
        <div className="ax-fields">
          <label>
            <span>Flight</span>
            <select value={fFlight} onChange={(e) => (setFFlight(e.target.value), setTarget('group'))}>
              <option value="">Any</option>
              {world.flights.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.code} {f.city} · {f.gate}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Area</span>
            <select value={fZone} onChange={(e) => (setFZone(e.target.value), setTarget('group'))}>
              <option value="">Anywhere</option>
              {PLACES.map((pl) => (
                <option key={pl.name} value={pl.name}>
                  {pl.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Group</span>
            <select value={fNeed} onChange={(e) => (setFNeed(e.target.value), setTarget('group'))}>
              <option value="">All passengers</option>
              {Object.entries(NEED_LABEL).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Page</span>
            <select value={target.startsWith('pax:') ? target : ''} onChange={(e) => setTarget(e.target.value || 'group')}>
              <option value="">Nobody (use filters)</option>
              {named.map((p) => (
                <option key={p.id} value={`pax:${p.id}`}>
                  {p.name} {p.surname} · {p.flight}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <textarea
        value={mic}
        onChange={(e) => setMic(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendManual();
          }
        }}
        placeholder={target.startsWith('pax:') ? 'Leave empty to send the standard gate page' : 'Announcement text'}
        rows={3}
      />
      <div className="ax-send">
        <span className={preview?.all ? 'ax-crit' : ''}>
          {preview ? (
            <>
              <b>{num(preview.n)}</b> of {num(connected)} · {preview.rule}
            </>
          ) : (
            <span className="ax-dim">Recipients appear as you type</span>
          )}
        </span>
        <button className="ax-btn is-primary" onClick={sendManual} disabled={!preview}>
          Send
        </button>
      </div>
    </div>
  );

  const services = (
    <ul className="ax-svc">
      {FUNCTIONS.map(([name, state, color, detail]) => (
        <li key={name}>
          <i className={`ax-led l-${color}`} />
          <div>
            <b>{name}</b>
            <span>{detail}</span>
          </div>
          {name === 'Family mode' ? (
            <button className="ax-btn is-small" onClick={() => {
                const mum = worldRef.current.pax.find((q) => q.id === 'sarah')!;
                if (famOut) moveTo('max', mum.x + 12, mum.y + 10);
                else {
                  const c = clampWalk(mum.x - 160, mum.y + 30);
                  moveTo('max', c.x, c.y);
                }
              }} title="Simulates Max walking away from / back to his mum">
              {famOut ? 'Reset' : 'Test'}
            </button>
          ) : (
            <em className={`c-${color}`}>{state}</em>
          )}
        </li>
      ))}
    </ul>
  );

  const closeMap = () => {
    if (ws === 'pax') setPaxMap(false);
    else {
      setMapOn(false);
      setDockOn(true);
    }
  };
  const mapSection = (
        <section className="ax-map">
          {pa && (
            <div className="ax-alert is-pa">
              <Ico n="alert" />
              <span>
                <b>Emergency</b>
                {emLive === 'both' ? 'All loudspeakers and every Aside device active, in each passenger’s language.' : emLive === 'speakers' ? 'Loudspeakers active. Aside devices are not used.' : 'Every Aside device active, in each passenger’s language. Loudspeakers stay silent.'}
              </span>
              <button className="ax-alert-end" onClick={endEmergency}>
                End emergency
              </button>
            </div>
          )}
          <div className="ax-map-bar">
            <span>Terminal 1 · connected passengers</span>
            <span className="ax-dim">{hit.size && latest ? `${num(reach(latest))} just informed` : 'live'}</span>
            <span className="ax-map-tools">
              <button className={density ? 'is-on' : ''} onClick={() => setDensity((x) => !x)}>
                Density
              </button>
              <button onClick={() => setViewKey((k) => k + 1)} title="Reset zoom">
                Reset view
              </button>
              {!dockOn && (
                <button onClick={() => setDockOn(true)} title="Show departures and flight database">
                  Show tables
                </button>
              )}
              <button className="ax-map-x" onClick={closeMap} title="Hide map" aria-label="Hide map">
                ×
              </button>
            </span>
          </div>
          <div className="ax-stage" tabIndex={-1} onPointerEnter={(e) => e.currentTarget.focus({ preventScroll: true })}>
            <Map3D world={world} crowd={crowd.current!} hit={hit} density={density} listen="" alertId={childAlerts.map((a) => a.child.id)} activeFlight={activeFlight} onMove={moveTo} viewKey={viewKey} />
          </div>
          <div className="ax-legend">
            <span>
              <i className="lg-named" /> Passenger
            </span>
            <span>
              <i className="lg-hit" /> Just informed
            </span>
            <span>
              <i className="lg-alert" /> Family alert
            </span>
          </div>
        </section>
  );
  const paxSection = (
    <section className="ax-ann ax-pax">
      <div className="ax-ann-top">
        <b>Passengers</b>
        <span className="ax-dim">{num(connected)} connected</span>
        <span className="ax-ann-toggles">
          {(
            [
              ['Groups', paxGroups, setPaxGroups],
              ['Map', paxMap, setPaxMap],
              ['Tables', dockOn, setDockOn],
            ] as [string, boolean, (f: (x: boolean) => boolean) => void][]
          ).map(([l, on, set]) => (
            <button key={l} className={on ? 'is-on' : ''} onClick={() => set((x) => !x)}>
              {l}
            </button>
          ))}
        </span>
      </div>
      <div className="ax-ann-body" style={{ gridTemplateColumns: [paxGroups && 'minmax(0, 1fr)', paxMap && 'minmax(0, 1fr)'].filter(Boolean).join(' ') || '1fr' }}>
        {!paxGroups && !paxMap && <p className="ax-empty">All panels are closed. Open one above.</p>}
        {paxGroups && (
          <div className="ax-pax-cards">
            {tree.map((sec) => (
              <div key={sec.id} className="ax-pax-card">
                <div className="ax-panel-h">
                  {sec.label}
                  <em>{sec.id === 'child' ? (sec.groups.length ? `${sec.groups.length} too far away` : 'none') : `${sec.groups.length} groups`}</em>
                </div>
                {sec.id === 'child' && !sec.groups.length && <p className="ax-empty">Every child is within range of their family.</p>}
                <ul className="ax-tree">
                  {sec.groups.map((g) => (
                    <li key={g.id}>
                      <button
                        className={`${group === g.id ? 'is-sel' : ''} ${g.alert ? 'is-alert' : ''}`}
                        onClick={() => {
                          setGroup(g.id);
                          setDock('group');
                          setDockOn(true);
                        }}
                      >
                        <span>
                          {g.label}
                          {g.warn && <b className="ax-warnline"> · {g.warn}</b>}
                        </span>
                        <em>{num(people(g.members))}</em>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        {paxMap && <div className="ax-pax-map">{mapSection}</div>}
      </div>
    </section>
  );

  return (
    <div className="ax">
      {/* title bar */}
      <header className="ax-title">
        <span className="ax-brand">
          <i />
          Aside
        </span>
        <span className="ax-crumb">NVA Nova International</span>
        <span className="ax-crumb">Terminal 1</span>
        <span className="ax-crumb is-cur">Airside departures</span>
        <span className="ax-title-r">
          <span className={`ax-conn ${auto ? '' : 'is-off'}`}>
            <i /> Flight database {auto ? 'live' : 'paused'}
          </span>
          <span className="ax-clock">{hhmmss(ops)}</span>
        </span>
      </header>

      {/* tool row */}
      <nav className="ax-tools">
        {WS.map(([id, label, icon], i) => (
          <button key={id} className={`ax-tool ${ws === id ? 'is-on' : ''}`} onClick={() => setWs(id)} title={`${label} (${i + 1})`}>
            <Ico n={icon} />
            <span>{label}</span>
            {id === 'pax' && famOut && <i className="ax-badge" />}
          </button>
        ))}
        <span className="ax-sep" />
        <button className={`ax-tool ${auto ? 'is-act' : ''}`} onClick={() => setAuto((x) => !x)}>
          <Ico n={auto ? 'pause' : 'play'} />
          <span>{auto ? 'Pause feed' : 'Resume feed'}</span>
        </button>

        <div className="ax-read">
          <div>
            <span>On Aside</span>
            <b>
              {num(connected)}
              <em>/ {num(IN_TERMINAL)}</em>
            </b>
          </div>
          <div>
            <span>Next boarding</span>
            <b>{nextFlight ? `${nextFlight.code} ${hhmm(nextFlight.boarding + nextFlight.delay)}` : '—'}</b>
          </div>
          <div>
            <span>Loudspeakers</span>
            <b className={pa && emLive !== 'devices' ? 'ax-crit' : ''}>{pa && emLive !== 'devices' ? 'ON' : 'Silent'}</b>
          </div>
          <div className="ax-dev">
            <span>Clips · own earbuds</span>
            <b>
              <i className="d-ok" />
              {num(devOk)}
              <i className="d-low" />
              {num(devLow)}
              <i className="d-off" />
              {num(devDead)}
              <i className="d-own" />
              {num(connected - clips)}
            </b>
          </div>
        </div>
        <button className="ax-tool is-crit" onClick={() => setEmOpen(true)}>
          <Ico n="alert" />
          <span>Emergency</span>
        </button>
        <button className="ax-tool" onClick={reset}>
          <Ico n="reset" />
          <span>Reset</span>
        </button>
      </nav>

      {/* workspace */}
      <div className={`ax-work ${ws === 'ops' && !mapOn ? 'no-map' : ''} ${dockOn ? '' : 'no-dock'} ${ws !== 'ops' ? 'is-ann' : ''}`}>
        {ws === 'announce' ? (
          <section className="ax-ann">
            <div className="ax-ann-top">
              <b>Announcements</b>
              <span className="ax-ann-toggles">
                {(
                  [
                    ['Log', annLog, setAnnLog],
                    ['Details', annDet, setAnnDet],
                    ['Manual announcement', annCmp, setAnnCmp],
                    ['Tables', dockOn, setDockOn],
                  ] as [string, boolean, (f: (x: boolean) => boolean) => void][]
                ).map(([l, on, set]) => (
                  <button key={l} className={on ? 'is-on' : ''} onClick={() => set((x) => !x)}>
                    {l}
                  </button>
                ))}
              </span>
            </div>
            <div className="ax-ann-body" style={{ gridTemplateColumns: [annLog && 'minmax(0, 1fr)', annDet && (annLog ? '340px' : 'minmax(0, 1fr)'), annCmp && (annLog || annDet ? '380px' : 'minmax(0, 1fr)')].filter(Boolean).join(' ') || '1fr' }}>
              {!annLog && !annDet && !annCmp && <p className="ax-empty">All panels are closed. Open one above.</p>}
              {annLog && (
              <div className="ax-ann-list">
                <div className="ax-ann-bar">
              <div className="ax-seg">
                {(
                  [
                    ['all', 'All'],
                    ['aodb', 'Flight database'],
                    ['mic', 'Manual'],
                    ['family', 'Child alert'],
                    ['emergency', 'Emergency'],
                  ] as const
                ).map(([k, l]) => (
                  <button key={k} className={annSrc === k ? 'is-on' : ''} onClick={() => setAnnSrc(k)}>
                    {l}
                    <em>{feed.filter((i) => k === 'all' || srcOf(i) === k).length}</em>
                  </button>
                ))}
              </div>
              <select value={annFlight} onChange={(e) => setAnnFlight(e.target.value)}>
                <option value="">All flights</option>
                {world.flights.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.code} → {f.city}
                  </option>
                ))}
              </select>
              <input placeholder="Search announcements" value={annQ} onChange={(e) => setAnnQ(e.target.value)} />
                  <button className="ax-panel-x" onClick={() => setAnnLog(false)} title="Close log" aria-label="Close log">
                    ×
                  </button>
                </div>
                <div className="ax-ann-scroll">
                {annList.length ? (
                  <table className="ax-grid">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Type</th>
                        <th>Announcement</th>
                        <th>Source</th>
                        <th className="r">Reached</th>
                        <th>Speakers</th>
                      </tr>
                    </thead>
                    <tbody>
                      {annList.map((i) => (
                        <tr key={i.id} className={annItem?.id === i.id ? 'is-sel' : ''} onClick={() => setAnnSel(i.id)}>
                          <td className="ax-dim">{i.time}</td>
                          <td>
                            <span className={`ax-tag t-${tagOf(i)}`}>{TAG_LABEL[tagOf(i)]}</span>
                          </td>
                          <td className="ax-wide">{i.title}</td>
                          <td className="ax-dim">{SRC[i.source]}</td>
                          <td className="r">{num(reach(i))}</td>
                          <td className={i.audience === 'all' ? 'ax-crit' : 'ax-dim'}>{i.audience === 'all' ? 'On' : 'Silent'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="ax-empty">{feed.length ? 'No announcement matches these filters.' : 'Nothing announced yet.'}</p>
                )}
                </div>
              </div>
              )}
              {annDet && (
                <div className="ax-ann-detail">
                  <div className="ax-panel-h">
                    Details
                    <button className="ax-panel-x" onClick={() => setAnnDet(false)} title="Close details" aria-label="Close details">
                      ×
                    </button>
                  </div>
                  {annItem ? itemPanel(annItem) : <p className="ax-empty">Select an announcement to see who received it.</p>}
                </div>
              )}
              {annCmp && (
                <div className="ax-ann-cmp">
                  <div className="ax-panel-h">
                    Manual announcement<em>flight events are automatic</em>
                    <button className="ax-panel-x" onClick={() => setAnnCmp(false)} title="Close manual announcement" aria-label="Close manual announcement">
                      ×
                    </button>
                  </div>
                  <div className="ax-ann-cmp-b">{composer}</div>
                </div>
              )}
            </div>
          </section>
        
        ) : ws === 'pax' ? (
          paxSection
        ) : !mapOn ? null : (
          mapSection
        )}

        {/* inspector */}
        {ws === 'ops' && (
        <aside className="ax-insp">
          {ws === 'ops' && (
            <>
              <details open>
                <summary>
                  Latest announcement<em>{feed.length ? `${feed.length} this session` : ''}</em>
                </summary>
                {latestPanel}
              </details>
              <details open className="ax-grow">
                <summary>Services</summary>
                {services}
              </details>
            </>
          )}
        </aside>
        )}

        {/* bottom dock */}
        {dockOn && (
        <section className="ax-dock">
          <div className="ax-dock-tabs">
            {ws === 'ops' && !mapOn && (
              <button className="ax-showmap" onClick={() => setMapOn(true)}>
                Show map
              </button>
            )}
            {DOCK.map(([id, label]) => (
              <button key={id} className={dock === id ? 'is-on' : ''} onClick={() => setDock(id)}>
                {id === 'group' && sel ? `Group · ${sel.label}` : label}
                {id === 'aodb' && aodb.length > 0 && <em>{aodb.length}</em>}
              </button>
            ))}
            {(ws !== 'ops' || mapOn) && (
              <button className="ax-panel-x ax-dock-x" onClick={() => setDockOn(false)} title="Hide tables" aria-label="Hide tables">
                ×
              </button>
            )}
          </div>
          <div className="ax-dock-b">
            {dock === 'flights' && (
              <table className="ax-grid">
                <thead>
                  <tr>
                    <th>Flight</th>
                    <th>Destination</th>
                    <th>Gate</th>
                    <th className="r">Boarding</th>
                    <th className="r">Estimated</th>
                    <th>Status</th>
                    <th className="r">On Aside</th>
                    <th className="r">Languages</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {world.flights.map((f) => (
                    <tr key={f.id} className={f.id === activeFlight ? 'is-sel' : ''}>
                      <td>
                        <b>{f.code}</b>
                      </td>
                      <td>{f.city}</td>
                      <td>{f.gate}</td>
                      <td className="r">{hhmm(f.boarding)}</td>
                      <td className={`r ${f.delay ? 'ax-warn' : 'ax-dim'}`}>{f.delay ? `${hhmm(f.boarding + f.delay)} +${f.delay}` : hhmm(f.boarding)}</td>
                      <td>
                        <span className={`ax-st s-${tone(f.status)}`}>{f.status}</span>
                      </td>
                      <td className="r">{num(paxOn(f.id))}</td>
                      <td className="r">{langsOn(f.id)}</td>
                      <td className="r">
                        <button className="ax-link" onClick={() => pickFlight(f.id)}>
                          Announce
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {dock === 'aodb' && (
              <div className="ax-db">
                <div className="ax-db-col">
                  <div className="ax-db-h">
                    Flight legs · NVA departures 12 DEC<em>simulated AODB · AIDX-style feed</em>
                  </div>
                  <table className="ax-grid">
                    <thead>
                      <tr>
                        <th>Flight</th>
                        <th>To</th>
                        <th>A/C</th>
                        <th>Reg</th>
                        <th>Stand</th>
                        <th>Gate</th>
                        <th className="r">STD</th>
                        <th className="r">ETD</th>
                        <th>Sts</th>
                        <th className="r">Booked</th>
                      </tr>
                    </thead>
                    <tbody>
                      {world.flights.map((f) => {
                        const r = LEG_REF[f.id];
                        return (
                          <tr key={f.id} className={f.id === activeFlight ? 'is-sel' : ''}>
                            <td>
                              <b>{f.code}</b>
                            </td>
                            <td>{r?.dest}</td>
                            <td className="ax-dim">{r?.type}</td>
                            <td className="ax-dim">{r?.reg}</td>
                            <td className="ax-dim">{r?.stand}</td>
                            <td>{f.gate}</td>
                            <td className="r">{hhmm(std(f))}</td>
                            <td className={`r ${f.delay ? 'ax-warn' : 'ax-dim'}`}>{hhmm(etd(f))}</td>
                            <td>
                              <span className={`ax-st s-${tone(f.status)}`}>{STATUS_CODE[f.status]}</span>
                            </td>
                            <td className="r">
                              {r?.booked}
                              <span className="ax-dim">/{r?.seats}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="ax-db-col">
                  <div className="ax-db-h">
                    FlightLegNotifRQ stream<em>{aodbDone ? 'end of scripted day · Reset to replay' : auto ? 'subscribed' : 'paused'}</em>
                  </div>
                  {aodb.length ? (
                    <ul className="ax-db-msgs">
                      {aodb.map((m) => (
                        <li key={m.seq} className={(aodbSel ?? aodb[0].seq) === m.seq ? 'is-on' : ''} onClick={() => setAodbSel(m.seq)}>
                          <span className="ax-dim">{m.time}</span>
                          <b>{m.code}</b>
                          <span>{m.changes.map((c) => `${c.field} ${c.from}→${c.to}`).join(' · ') || m.event}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="ax-empty">Waiting for the first message from the AODB…</p>
                  )}
                </div>
                <div className="ax-db-col">
                  <div className="ax-db-h">
                    Message<em>{(aodb.find((m) => m.seq === aodbSel) ?? aodb[0])?.txn ?? ''}</em>
                  </div>
                  <pre className="ax-db-xml">{(aodb.find((m) => m.seq === aodbSel) ?? aodb[0])?.xml ?? ''}</pre>
                </div>
              </div>
            )}
            {dock === 'group' && (
              <table className="ax-grid">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th className="r">Age</th>
                    <th>Flight</th>
                    <th>Gate</th>
                    <th>Language</th>
                    <th>Device</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {selNamed.map((p) => {
                    const f = world.flights.find((x) => x.id === p.flight);
                    const low = p.device === 'clip' && (p.battery ?? 100) < LOW_BATTERY;
                    const away = alertM[p.id];
                    return (
                      <tr key={p.id} className={away ? 'is-alert' : ''}>
                        <td>
                          <b>
                            {p.name} {p.surname}
                          </b>
                        </td>
                        <td className="r">{p.age}</td>
                        <td>{f?.code}</td>
                        <td>{f?.gate}</td>
                        <td>{LANGS[p.lang].label}</td>
                        <td className={low ? 'ax-warn' : ''}>{p.device === 'clip' ? `Clip ${p.battery ?? '–'} %` : 'Own earbuds'}</td>
                        <td className={away ? 'ax-crit' : 'ax-warn'}>{away ? `Too far away · ${away.m} m from ${away.guardian.name}${awayAt[p.id] ? ` · since ${awayAt[p.id].slice(0, 5)}` : ''}` : p.needs ?? (p.role === 'child' ? 'Child' : '')}</td>
                      </tr>
                    );
                  })}
                  {sel && sel.members.length > selNamed.length && (
                    <tr className="ax-more">
                      <td colSpan={7}>+ {num(people(sel.members) - selNamed.length)} further connected travellers in this group</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </section>
        )}
      </div>

      {emOpen && (
        <div className="ax-modal" onClick={() => setEmOpen(false)}>
          <div className="ax-em" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Emergency announcement">
            <header>
              <Ico n="alert" />
              <b>Emergency announcement</b>
              <button className="ax-x" onClick={() => setEmOpen(false)} aria-label="Close">
                ×
              </button>
            </header>
            <label>Message</label>
            <div className="ax-em-presets">
              {EM_PRESETS.map((p) => (
                <button
                  key={p.id}
                  className={emPreset === p.id ? 'is-on' : ''}
                  onClick={() => {
                    setEmPreset(p.id);
                    setEmText(p.text);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <textarea value={emText} onChange={(e) => setEmText(e.target.value)} rows={3} placeholder="Type the emergency message" />
            <label>Play on</label>
            <div className="ax-em-out">
              {(
                [
                  ['both', 'Loudspeakers + all devices', `every loudspeaker and ${num(connected)} Aside devices`],
                  ['speakers', 'Loudspeakers only', 'classic PA, everyone in the terminal'],
                  ['devices', 'All devices only', `${num(connected)} Aside devices, loudspeakers stay silent`],
                ] as [EmOut, string, string][]
              ).map(([k, l, d]) => (
                <button key={k} className={emOut === k ? 'is-on' : ''} onClick={() => setEmOut(k)}>
                  <b>{l}</b>
                  <span>{d}</span>
                </button>
              ))}
            </div>
            <p className="ax-em-note">
              {emOut === 'speakers'
                ? 'Played as typed, in English.'
                : emPreset === 'evac'
                  ? 'Devices hear the approved evacuation text in each passenger’s own language.'
                  : 'Devices hear the text as typed.'}
            </p>
            <footer>
              <button className="ax-btn" onClick={() => setEmOpen(false)}>
                Cancel
              </button>
              <button className="ax-btn is-crit" disabled={!emText.trim()} onClick={emergency}>
                Play emergency announcement
              </button>
            </footer>
          </div>
        </div>
      )}

      <footer className="ax-status">
        <span>Simulated data</span>
        <span>{num(feed.length)} announcements routed · {num(delivered)} personal messages</span>
        <span className="ax-status-r">
          <span>Local {hhmmss(ops)}</span>
        </span>
      </footer>
    </div>
  );
}

const ICONS: Record<string, string> = {
  ops: 'M3 3h7v7H3zM14 3h7v4h-7zM14 11h7v10h-7zM3 14h7v7H3z',
  announce: 'M4 10v4h3l5 4V6L7 10H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  pax: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6 6 0 0 1 3.5 6',
  play: 'M7 5l12 7-12 7z',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  sound: 'M4 10v4h3l5 4V6L7 10H4zM16 9a4 4 0 0 1 0 6',
  mute: 'M4 10v4h3l5 4V6L7 10H4zM16 9l5 6M21 9l-5 6',
  alert: 'M12 3l10 18H2zM12 10v5M12 18v.5',
  reset: 'M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5',
};
function Ico({ n }: { n: string }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[n]} />
    </svg>
  );
}
