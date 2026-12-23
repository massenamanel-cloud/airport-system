import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { LANGS, type Lang } from '../lib/speech';
import { preloadVoice, speak, stopSpeaking } from '../lib/voice';
import {
  CY, GATES, HALL, PIERS, PLACES, RANGE, SECURITY, atGate, boardingTime, clampWalk, fromFlightSystem, fromMicrophone, fromProximity,
  initialWorld, leaveNow, minutesToGate, nearestPlace, routeTo, setLanguage, zoneOf,
  type Audience, type CFlight, type CPax, type FlightEvent, type Item, type World,
} from './world';
import { Crowd, HEAT, VIEW, draw, type Dot } from './sim';
import type { Flight } from '../lib/routing';

/**
 * Aside AOC — the airport operations suite.
 * A dense, operator-facing workspace: flight data, the live terminal plan,
 * alarms, the announcement router, gate allocation and the event log.
 * The routing engine underneath is real; flights, people and positions
 * are simulated for a fictional terminal.
 */

type Module = 'ops' | 'flights' | 'terminal' | 'pax' | 'comm' | 'devices' | 'reports';
const MODULES: [Module, string, string][] = [
  ['ops', 'Operations', 'F1'],
  ['flights', 'Flights · AODB', 'F2'],
  ['terminal', 'Terminal plan', 'F3'],
  ['pax', 'Passengers', 'F4'],
  ['comm', 'Communication', 'F5'],
  ['devices', 'Devices', 'F6'],
  ['reports', 'Reports', 'F7'],
];

const SRC: Record<Item['source'], string> = { aodb: 'AODB', mic: 'MIC', proximity: 'LOC', wayfinding: 'WAY', device: 'DEV' };
const SRC_LONG: Record<Item['source'], string> = {
  aodb: 'Flight system (AODB)',
  mic: 'Gate microphone',
  proximity: 'Locator · family',
  wayfinding: 'Wayfinding',
  device: 'Device setting',
};

const META: Record<string, { airline: string; ac: string; reg: string }> = {
  OS455: { airline: 'Austrian', ac: 'A320', reg: 'OE-LBX' },
  AZ133: { airline: 'ITA Airways', ac: 'A319', reg: 'EI-IMX' },
  LH908: { airline: 'Lufthansa', ac: 'A321', reg: 'D-AIDK' },
  AF1238: { airline: 'Air France', ac: 'A220', reg: 'F-HZUA' },
  NH206: { airline: 'ANA', ac: 'B789', reg: 'JA873A' },
  IB3121: { airline: 'Iberia', ac: 'A320', reg: 'EC-MXY' },
};
// the rest of the day's schedule: shown for context, not part of the live demo
const SCHEDULE: { code: string; airline: string; city: string; ac: string; reg: string; gate: string; std: number; state: 'Departed' | 'Scheduled' }[] = [
  { code: 'OS 044', airline: 'Austrian', city: 'Innsbruck', ac: 'E195', reg: 'OE-LWD', gate: 'C04', std: 13 * 60 + 5, state: 'Departed' },
  { code: 'LH 2153', airline: 'Lufthansa', city: 'Frankfurt', ac: 'A320', reg: 'D-AIZC', gate: 'B12', std: 13 * 60 + 25, state: 'Departed' },
  { code: 'EK 128', airline: 'Emirates', city: 'Dubai', ac: 'B77W', reg: 'A6-EGO', gate: 'E06', std: 13 * 60 + 50, state: 'Departed' },
  { code: 'KL 1846', airline: 'KLM', city: 'Amsterdam', ac: 'B738', reg: 'PH-BXK', gate: 'C11', std: 16 * 60 + 30, state: 'Scheduled' },
  { code: 'FR 812', airline: 'Ryanair', city: 'Barcelona', ac: 'B738', reg: 'EI-DWL', gate: 'A21', std: 16 * 60 + 40, state: 'Scheduled' },
  { code: 'EW 7731', airline: 'Eurowings', city: 'Palma', ac: 'A320', reg: 'D-AEWM', gate: 'B18', std: 16 * 60 + 45, state: 'Scheduled' },
  { code: 'TK 1888', airline: 'Turkish', city: 'Istanbul', ac: 'A321', reg: 'TC-JSU', gate: 'D02', std: 17 * 60, state: 'Scheduled' },
  { code: 'BA 703', airline: 'British Airways', city: 'London', ac: 'A320', reg: 'G-EUYM', gate: 'A07', std: 17 * 60 + 10, state: 'Scheduled' },
  { code: 'LX 1583', airline: 'Swiss', city: 'Zurich', ac: 'A220', reg: 'HB-JCA', gate: 'B03', std: 17 * 60 + 20, state: 'Scheduled' },
];

const EXAMPLES = [
  'Flight OS 455 to London, gate change to gate B18.',
  'Passengers at gate A07: your crew is on its way, thank you for your patience.',
  'This is the final call for flight AZ 133 to Rome.',
  'Emergency: please evacuate the terminal.',
];
const EVENTS: [FlightEvent, string][] = [
  ['gate_change', 'Gate change'],
  ['delay', 'Delay'],
  ['boarding', 'Open boarding'],
  ['final_call', 'Final call'],
];
type Filter = 'all' | 'away' | 'assist' | 'children' | 'battery' | 'named';
const FILTERS: [Filter, string][] = [
  ['all', 'All'],
  ['named', 'Watchlist'],
  ['away', 'Not at gate'],
  ['assist', 'Assistance'],
  ['children', 'Minors'],
  ['battery', 'Low battery'],
];
const RULES: [string, string, string, (i: Item) => boolean][] = [
  ['R-01', 'journey.flight = <flight>', 'Flight events and announcements naming a flight', (i) => i.rule.startsWith('journey.flight')],
  ['R-02', 'journey.gate = <gate>', 'Announcements naming only a gate', (i) => i.rule.startsWith('journey.gate')],
  ['R-03', 'emergency → all + PA', 'Evacuation and security alerts, loudspeakers enabled', (i) => i.kind === 'emergency'],
  ['R-04', 'family = <profile>', 'Child leaves the configured range', (i) => i.source === 'proximity'],
  ['R-05', 'device = <passenger>', 'Wayfinding, personal calls, settings', (i) => i.rule.startsWith('device') || i.rule.startsWith('on ')],
  ['R-06', 'audience set by operator', 'Manual targeting: area, assistance group, everyone', (i) => i.rule.includes('operator') || i.rule.startsWith('no flight')],
];
const TEMPLATES = ['Gate change', 'Boarding open', 'Delay', 'Back on time', 'Final call', 'Evacuation', 'Leave now', 'Child out of range', 'Guardian alert'];
const STATIONS = [
  ['ST-01', 'Departures north', 48, 31, 12, 5],
  ['ST-02', 'Departures south', 48, 36, 9, 3],
  ['ST-03', 'Security exit', 64, 22, 30, 12],
  ['ST-04', 'Pier A head', 32, 20, 8, 4],
  ['ST-05', 'Pier B head', 32, 14, 11, 7],
  ['ST-06', 'Pier C head', 32, 25, 5, 2],
] as const;

type Alert = { id: string; level: 0 | 1 | 2; code: string; title: string; detail: string; pax?: string; all?: string[]; action?: string; run?: () => void };

const OPS_START = 14 * 60 + 20;
const hhmm = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(Math.floor(min % 60)).padStart(2, '0')}`;
const hhmmss = (min: number) => `${hhmm(min)}:${String(Math.floor((min * 60) % 60)).padStart(2, '0')}`;
const brief = (parts: string[], max = 3) => (parts.length > max ? `${parts.slice(0, max).join(', ')} +${parts.length - max}` : parts.join(', '));
const clipId = (p: CPax) => {
  const n = parseInt(p.id.replace(/\D/g, ''), 10);
  // named demo passengers have no number in their id: derive a stable one from the letters
  const k = Number.isNaN(n) ? 300 + ([...p.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 600) : n;
  return `ASD-${String(4100 + k).padStart(4, '0')}`;
};
const rssi = (p: CPax) => -42 - ((p.x * 7 + p.y * 3) % 31);

/** docked panel with a title strip, like every operations tool has */
function Panel({ title, meta, children, className = '', tools }: { title: string; meta?: ReactNode; children: ReactNode; className?: string; tools?: ReactNode }) {
  return (
    <section className={`pn ${className}`}>
      <header className="pn-h">
        <span className="pn-t">{title}</span>
        {meta !== undefined && <span className="pn-m">{meta}</span>}
        <span className="pn-x">{tools}</span>
      </header>
      <div className="pn-b">{children}</div>
    </section>
  );
}

function Plane({ x, y, rot, s = 1, label }: { x: number; y: number; rot: number; s?: number; label?: string }) {
  return (
    <g className="ac" transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M4-6 L-14-40 L-23-40 L-9-6 Z M4 6 L-14 40 L-23 40 L-9 6 Z M-34-5 L-44-18 L-49-18 L-41-5 Z M-34 5 L-44 18 L-49 18 L-41 5 Z" />
      <path d="M-42 0 C-42-5 -30-6 20-6 C34-6 42-2 42 0 C42 2 34 6 20 6 C-30 6 -42 5 -42 0 Z" />
      {label && (
        <text transform={`rotate(${-rot}) translate(0 ${rot === -90 ? 62 : -46})`} textAnchor="middle">
          {label}
        </text>
      )}
    </g>
  );
}

export function Console() {
  const [world, setWorld] = useState<World>(initialWorld);
  const [feed, setFeed] = useState<Item[]>([]);
  const [module, setModule] = useState<Module>('ops');
  const [dock, setDock] = useState<'gantt' | 'log'>('gantt');
  const [flightId, setFlightId] = useState('OS455');
  const [gateTo, setGateTo] = useState('auto');
  const [mic, setMic] = useState('');
  const [audience, setAudience] = useState('auto');
  const [selected, setSelected] = useState<string>('matheo');
  const [listen, setListen] = useState<string>('matheo');
  const [voice, setVoice] = useState(true);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [ping, setPing] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [outside, setOutside] = useState<Record<string, boolean>>({});
  const [assist, setAssist] = useState<Record<string, 'open' | 'done'>>({});
  const [handled, setHandled] = useState<Record<string, true>>({});
  const [acked, setAcked] = useState<Record<string, true>>({});
  const [pa, setPa] = useState(false);
  const [ops, setOps] = useState(OPS_START);
  const [speed, setSpeed] = useState(1);
  const [layers, setLayers] = useState({ people: true, density: true, zones: true, aircraft: true, grid: true });
  const [openItem, setOpenItem] = useState<number | null>(null);

  const worldRef = useRef(world);
  worldRef.current = world;
  const listenRef = useRef(listen);
  listenRef.current = listen;
  const voiceRef = useRef(voice);
  voiceRef.current = voice;
  const outsideRef = useRef(outside);
  outsideRef.current = outside;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const opsRef = useRef(OPS_START);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; moved: number; x: number; y: number } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const crowd = useRef<Crowd | null>(null);
  if (!crowd.current) crowd.current = new Crowd(world);
  const live = useRef({ hit: new Set<string>(), alert: new Set<string>(), selected: '', layers });

  useEffect(() => {
    preloadVoice();
    return () => stopSpeaking();
  }, []);

  // ── simulation loop: crowd + clock + canvas ──────────────────────
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let since = 0;
    const loop = (now: number) => {
      const real = Math.min(0.1, (now - last) / 1000);
      last = now;
      const dt = real * speedRef.current;
      const c = crowd.current!;
      const w = worldRef.current;
      c.step(dt, w);
      opsRef.current += dt / 60;
      since += real;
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
      const L = live.current;
      if (canvas.current) {
        const dots: Dot[] = c.walkers.map((k) => ({ x: k.x, y: k.y, state: k.id === L.selected ? 3 : L.alert.has(k.id) ? 2 : L.hit.has(k.id) ? 1 : 0 }));
        draw(canvas.current, dots, [...c.walkers, ...w.pax.filter((p) => !p.crowd)], L.layers, now / 1000);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // function keys switch modules, like in any control-room tool
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const i = ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7'].indexOf(e.key);
      if (i >= 0) {
        e.preventDefault();
        setModule(MODULES[i][0]);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const latest = feed[0];
  const shown = (openItem !== null && feed.find((i) => i.id === openItem)) || latest;
  const hit = useMemo(() => new Set(latest?.deliveries.map((d) => d.to) ?? []), [latest]);
  const paxById = useMemo(() => Object.fromEntries(world.pax.map((p) => [p.id, p])) as Record<string, CPax>, [world]);
  const flightById = useMemo(() => Object.fromEntries(world.flights.map((f) => [f.id, f])) as Record<string, CFlight>, [world]);
  const lastHeard = useMemo(() => {
    const m: Record<string, { text: string; time: string }> = {};
    for (const i of feed) for (const d of i.deliveries) if (!m[d.to]) m[d.to] = { text: d.text, time: i.time };
    return m;
  }, [feed]);

  function publish(item: Item | null, next?: World) {
    if (!item) return;
    const w = next ?? worldRef.current;
    if (next) {
      worldRef.current = next;
      setWorld(next);
    }
    item.time = hhmmss(opsRef.current);
    setFeed((f) => [item, ...f].slice(0, 60));
    setOpenItem(null);
    if (item.kind === 'gate_change' && item.flight) {
      const need = w.pax.filter((p) => p.flight === item.flight && p.needs);
      if (need.length) setAssist((a) => ({ ...a, ...Object.fromEntries(need.map((p) => [p.id, 'open' as const])) }));
    }
    if (item.flight && (item.kind === 'gate_change' || item.kind === 'boarding' || item.kind === 'final_call')) {
      crowd.current!.sendFlight(item.flight, w.flights.find((f) => f.id === item.flight)!.gate);
    }
    if (item.kind === 'emergency') setPa(true);
    const mine = item.deliveries.find((d) => d.to === listenRef.current);
    stopSpeaking();
    setSpeaking(null);
    if (mine && voiceRef.current) {
      setSpeaking(mine.to);
      speak(mine.text, mine.lang).then(() => setSpeaking((s) => (s === mine.to ? null : s)));
    }
  }

  const flightEvent = (event: FlightEvent, id = flightId) => {
    const r = fromFlightSystem(worldRef.current, id, event, event === 'gate_change' && gateTo !== 'auto' ? gateTo : undefined);
    publish(r.item, r.world);
    setGateTo('auto');
  };
  const parseAudience = (v: string): Audience =>
    v === 'auto' || v === 'all' || v === 'assist' ? { kind: v } : v.startsWith('flight:') ? { kind: 'flight', id: v.slice(7) } : { kind: 'zone', place: v.slice(5) };
  const preview = useMemo(() => {
    if (!mic.trim()) return null;
    const r = fromMicrophone(world, mic, parseAudience(audience));
    return { n: r.item.deliveries.length, rule: r.item.rule, all: r.item.audience === 'all' };
  }, [mic, audience, world]);
  const announce = (text = mic, aud = audience) => {
    if (!text.trim()) return;
    const r = fromMicrophone(worldRef.current, text, parseAudience(aud));
    publish(r.item, r.world);
    setMic('');
  };
  const play = (to: string, text: string, lang: Lang) => {
    stopSpeaking();
    setSpeaking(to);
    speak(text, lang).then(() => setSpeaking((s) => (s === to ? null : s)));
  };
  const nudge = (ids: string[], key: string) => {
    publish(leaveNow(worldRef.current, ids));
    setHandled((h) => ({ ...h, ...Object.fromEntries(ids.map((id) => [`${key}:${id}`, true as const])) }));
  };
  const reset = () => {
    stopSpeaking();
    opsRef.current = OPS_START;
    setOps(OPS_START);
    setOutside({});
    setAssist({});
    setHandled({});
    setAcked({});
    setPa(false);
    const fresh = initialWorld();
    worldRef.current = fresh;
    crowd.current!.reset(fresh);
    setWorld(fresh);
    setFeed([]);
    setSpeaking(null);
    setPing(false);
    setSelected('matheo');
    setListen('matheo');
    setFilter('all');
    setQuery('');
  };

  // ── map interaction ──────────────────────────────────────────────
  const toSvg = (e: React.PointerEvent) => {
    const m = svg.current!.getScreenCTM()!.inverse();
    return { x: e.clientX * m.a + e.clientY * m.c + m.e, y: e.clientX * m.b + e.clientY * m.d + m.f };
  };
  const down = (id: string) => (e: React.PointerEvent) => {
    e.preventDefault();
    svg.current!.setPointerCapture(e.pointerId);
    drag.current = { id, moved: 0, x: e.clientX, y: e.clientY };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    d.moved += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y);
    d.x = e.clientX;
    d.y = e.clientY;
    if (d.moved < 4) return;
    const p = toSvg(e);
    const { x, y } = clampWalk(p.x, p.y);
    const next: World = { ...worldRef.current, pax: worldRef.current.pax.map((q) => (q.id === d.id ? { ...q, x, y } : q)) };
    worldRef.current = next;
    setWorld(next);
    for (const child of next.pax) {
      if (!child.guardian) continue;
      const g = next.pax.find((q) => q.id === child.guardian)!;
      const dist = Math.hypot(child.x - g.x, child.y - g.y);
      const was = !!outsideRef.current[child.id];
      if (!was && dist > RANGE) {
        outsideRef.current = { ...outsideRef.current, [child.id]: true };
        setOutside(outsideRef.current);
        publish(fromProximity(next, child.id, false));
      } else if (was && dist < RANGE * 0.88) {
        outsideRef.current = { ...outsideRef.current, [child.id]: false };
        setOutside(outsideRef.current);
        publish(fromProximity(next, child.id, true));
      }
    }
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (d && d.moved < 4) setSelected(d.id);
  };

  // ── derived operations data ──────────────────────────────────────
  const named = useMemo(() => world.pax.filter((p) => !p.crowd), [world]);
  const clips = useMemo(() => world.pax.filter((p) => p.device === 'clip'), [world]);
  const low = clips.filter((p) => (p.battery ?? 100) < 25);
  const sent = feed.reduce((a, i) => a + i.deliveries.length, 0);
  const blanket = feed.length * world.pax.length;
  const share = blanket ? Math.round((sent / blanket) * 100) : 0;
  const langs = useMemo(() => {
    const m: Record<string, number> = {};
    world.pax.forEach((p) => (m[p.lang] = (m[p.lang] ?? 0) + 1));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [world]);
  const zones = useMemo(() => {
    const m: Record<string, number> = { 'Pier A': 0, 'Pier B': 0, 'Pier C': 0, 'Concourse W': 0, 'Concourse C': 0, 'Concourse E': 0, Security: 0 };
    world.pax.forEach((p) => {
      const k = p.y < HALL.y0 ? `Pier ${PIERS.reduce((a, b) => (Math.abs(b.cx - p.x) < Math.abs(a.cx - p.x) ? b : a)).id}` : p.y > HALL.y1 ? 'Security' : p.x < 350 ? 'Concourse W' : p.x < 650 ? 'Concourse C' : 'Concourse E';
      m[k]++;
    });
    return m;
  }, [world]);

  const alerts = useMemo(() => {
    const list: Alert[] = [];
    for (const c of world.pax) {
      if (!c.guardian || !outside[c.id]) continue;
      const g = paxById[c.guardian];
      list.push({
        id: `child:${c.id}`,
        level: 0,
        code: 'LOC-CHILD',
        pax: c.id,
        title: `Minor ${c.name} ${c.surname} (${c.age}) outside family range`,
        detail: `Guardian ${g.name} ${g.surname} · near ${nearestPlace(c)} · both devices notified`,
        action: 'Locate',
        run: () => {
          setModule('ops');
          setSelected(c.id);
        },
      });
    }
    for (const f of world.flights) {
      if (f.status !== 'Final call' && f.status !== 'Boarding') continue;
      const key = f.status === 'Final call' ? 'final' : 'board';
      const late = world.pax.filter((p) => p.flight === f.id && !atGate(world, p) && !handled[`${key}:${p.id}`] && (f.status === 'Final call' || minutesToGate(world, p) >= 6));
      if (!late.length) continue;
      list.push({
        id: `${key}:${f.id}`,
        level: f.status === 'Final call' ? 0 : 1,
        code: f.status === 'Final call' ? 'GATE-NOSHOW' : 'GATE-LATE',
        pax: late[0].id,
        all: late.map((p) => p.id),
        title: `${late.length} pax not at gate ${f.gate} · ${f.code} ${f.status.toLowerCase()}`,
        detail: brief(late.sort((a, b) => minutesToGate(world, b) - minutesToGate(world, a)).map((p) => `${p.name} ${p.surname[0]}. ${minutesToGate(world, p)}′`)),
        action: `Call ${late.length} personally`,
        run: () => nudge(late.map((p) => p.id), key),
      });
    }
    for (const p of world.pax) {
      if (assist[p.id] !== 'open') continue;
      const f = flightById[p.flight];
      list.push({
        id: `assist:${p.id}`,
        level: 1,
        code: 'PRM-REROUTE',
        pax: p.id,
        title: `${p.name} ${p.surname} · ${p.needs}`,
        detail: `${f.code} moved to gate ${f.gate} · ${minutesToGate(world, p)}′ from ${zoneOf(p)}`,
        action: 'Dispatch',
        run: () => setAssist((a) => ({ ...a, [p.id]: 'done' })),
      });
    }
    if (low.length) {
      list.push({
        id: 'battery',
        level: 2,
        code: 'DEV-BATT',
        title: `${low.length} clips below 25 % battery`,
        detail: brief(low.map((p) => `${clipId(p)} ${p.battery}%`), 3),
        action: ping ? 'Stop ping' : 'Ping',
        run: () => setPing((x) => !x),
      });
    }
    return list.sort((a, b) => a.level - b.level);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, outside, assist, handled, ping]);
  const urgent = alerts.filter((a) => a.level < 2 && !acked[a.id]).length;
  const alertPax = useMemo(() => {
    const set = new Set<string>();
    alerts.forEach((a) => a.level < 2 && (a.all ?? (a.pax ? [a.pax] : [])).forEach((id) => set.add(id)));
    return set;
  }, [alerts]);
  live.current = { hit, alert: alertPax, selected, layers };

  const people = useMemo(() => {
    const q = query.trim().toLowerCase();
    return world.pax.filter((p) => {
      if (filter === 'named' && p.crowd) return false;
      if (filter === 'away' && atGate(world, p)) return false;
      if (filter === 'assist' && !p.needs) return false;
      if (filter === 'children' && p.role !== 'child') return false;
      if (filter === 'battery' && !(p.device === 'clip' && (p.battery ?? 100) < 25)) return false;
      if (!q) return true;
      const f = flightById[p.flight];
      return `${p.name} ${p.surname} ${f.code} ${f.city} ${f.gate} ${p.lang} ${p.needs ?? ''} ${zoneOf(p)} ${clipId(p)}`.toLowerCase().includes(q);
    });
  }, [world, filter, query, flightById]);

  const sel = paxById[selected];
  const selFlight = sel ? flightById[sel.flight] : undefined;
  const selRoute = sel && selFlight ? routeTo(sel, selFlight.gate) : undefined;
  const selLast = sel ? lastHeard[sel.id] : undefined;
  const flight = flightById[flightId];
  const until = (f: CFlight) => Math.round(f.boarding + f.delay - ops);
  const onFlight = (id: string) => world.pax.filter((p) => p.flight === id);
  const statusCls = (s: string) => `st st-${s.replace(/\s/g, '').toLowerCase()}`;

  const logLines = useMemo(() => {
    const lines: [string, string, string, string?][] = [];
    for (const i of feed) {
      const ls = [...new Set(i.deliveries.map((d) => d.lang))];
      lines.push([i.time, 'DLV', `${i.deliveries.length} delivered · 0 failed · PA ${i.kind === 'emergency' ? 'ENABLED (all zones)' : 'suppressed'}`, i.kind === 'emergency' ? 'red' : 'grn']);
      lines.push([i.time, 'TTS', `rendered ${ls.length} language${ls.length === 1 ? '' : 's'} (${ls.join(', ')})`]);
      lines.push([i.time, 'RTR', `rule ${i.rule} → ${i.deliveries.length}/${i.total} devices`, 'cyn']);
      lines.push([i.time, SRC[i.source], i.title, 'wht']);
    }
    lines.push(['14:19:56', 'TTS', 'voice engine ready · 6 languages · 56 cached renders']);
    lines.push(['14:19:55', 'PA', 'zone amplifiers Z1–Z7 set to STANDBY (emergency only)']);
    lines.push(['14:19:54', 'LOC', 'locator mesh online · 42 anchors · accuracy ±1.5 m']);
    lines.push(['14:19:53', 'DCS', `passenger manifest sync · ${world.pax.length} journeys linked`]);
    lines.push(['14:19:53', 'AODB', `link up · ${world.flights.length + SCHEDULE.length} flight legs synchronised`]);
    lines.push(['14:19:52', 'SYS', 'Aside AOC 4.2.1 started · profile OPS-SUPERVISOR', 'wht']);
    return lines;
  }, [feed, world.pax.length, world.flights.length]);

  // ══ panels ═══════════════════════════════════════════════════════

  const flightTable = (wide: boolean) => (
    <div className={`tb ${wide ? 'tb-fw' : 'tb-fc'}`}>
      <div className="tr th">
        <span>STD</span>
        <span>ETD</span>
        <span>Flight</span>
        {wide && <span>Airline</span>}
        <span>Dest</span>
        {wide && <span>A/C</span>}
        {wide && <span>Reg</span>}
        <span>Gate</span>
        <span>Status</span>
        <span>Brd in</span>
        <span title="connected passengers at gate / on flight">At gate</span>
        {wide && <span>Coverage</span>}
      </div>
      {SCHEDULE.filter((x) => x.state === 'Departed').map((x) => (
        <div key={x.code} className="tr is-past">
          <span>{hhmm(x.std)}</span>
          <span>{hhmm(x.std + 3)}</span>
          <b>{x.code}</b>
          {wide && <span>{x.airline}</span>}
          <span>{x.city}</span>
          {wide && <span>{x.ac}</span>}
          {wide && <span>{x.reg}</span>}
          <span>{x.gate}</span>
          <i className="st st-departed">Departed</i>
          <span>–</span>
          <span>–</span>
          {wide && <span>–</span>}
        </div>
      ))}
      {world.flights.map((f) => {
        const on = onFlight(f.id);
        const there = on.filter((p) => atGate(world, p)).length;
        const m = until(f);
        const meta = META[f.id];
        return (
          <button key={f.id} className={`tr ${f.id === flightId ? 'is-sel' : ''}`} onClick={() => setFlightId(f.id)}>
            <span>{hhmm(f.boarding + 25)}</span>
            <span className={f.delay ? 'c-amb' : ''}>{hhmm(f.boarding + 25 + f.delay)}</span>
            <b>{f.code}</b>
            {wide && <span>{meta.airline}</span>}
            <span>{f.city}</span>
            {wide && <span>{meta.ac}</span>}
            {wide && <span>{meta.reg}</span>}
            <span className="c-wht">{f.gate}</span>
            <i className={statusCls(f.status)}>{f.status}</i>
            <span>{m > 0 ? `${m}′` : 'now'}</span>
            <span>
              {there}/{on.length}
            </span>
            {wide && (
              <span className="bar">
                <i style={{ width: `${(there / Math.max(1, on.length)) * 100}%` }} />
              </span>
            )}
          </button>
        );
      })}
      {SCHEDULE.filter((x) => x.state === 'Scheduled').map((x) => (
        <div key={x.code} className="tr is-future">
          <span>{hhmm(x.std)}</span>
          <span>{hhmm(x.std)}</span>
          <b>{x.code}</b>
          {wide && <span>{x.airline}</span>}
          <span>{x.city}</span>
          {wide && <span>{x.ac}</span>}
          {wide && <span>{x.reg}</span>}
          <span>{x.gate}</span>
          <i className="st st-scheduled">Scheduled</i>
          <span>{Math.round(x.std - 25 - ops)}′</span>
          <span>–</span>
          {wide && <span>–</span>}
        </div>
      ))}
    </div>
  );

  const flightControl = () => (
    <div className="fc">
      <div className="kv">
        <span>Flight</span>
        <b>
          {flight.code} · {META[flight.id].airline}
        </b>
        <span>Route</span>
        <b>NVA → {flight.city}</b>
        <span>Aircraft</span>
        <b>
          {META[flight.id].ac} · {META[flight.id].reg}
        </b>
        <span>Gate / stand</span>
        <b>
          {flight.gate} · boarding {boardingTime(flight as unknown as Flight)}
        </b>
        <span>Connected pax</span>
        <b>
          {onFlight(flight.id).length} · {onFlight(flight.id).filter((p) => atGate(world, p)).length} at gate · {onFlight(flight.id).filter((p) => p.needs).length} PRM
        </b>
      </div>
      <div className="fc-row">
        <label>New gate</label>
        <select value={gateTo} onChange={(e) => setGateTo(e.target.value)}>
          <option value="auto">next free</option>
          {GATES.filter((g) => g.id !== flight.gate && !world.flights.some((f) => f.gate === g.id)).map((g) => (
            <option key={g.id}>{g.id}</option>
          ))}
        </select>
      </div>
      <div className="fc-btns">
        {EVENTS.map(([ev, label]) => (
          <button key={ev} className="bt" onClick={() => flightEvent(ev)}>
            {label}
          </button>
        ))}
      </div>
      <p className="hint">Sends the event exactly as the AODB would. Aside routes it to the passengers on this flight only.</p>
    </div>
  );

  const mapPanel = () => (
    <div className="stage">
      <canvas ref={canvas} />
      <svg
        ref={svg}
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerDown={(e) => {
          if (drag.current) return;
          const p = toSvg(e);
          let best: { id: string; d: number } | null = null;
          for (const k of crowd.current!.walkers) {
            const d = Math.hypot(k.x - p.x, k.y - p.y);
            if (d < 16 && (!best || d < best.d)) best = { id: k.id, d };
          }
          if (best) setSelected(best.id);
        }}
      >
        {layers.grid && (
          <g className="grid">
            {Array.from({ length: 12 }, (_, i) => (
              <g key={i}>
                <line x1={i * 100} y1="18" x2={i * 100} y2="650" />
                <text x={i * 100 + 50} y="14" textAnchor="middle">
                  {String.fromCharCode(65 + i)}
                </text>
              </g>
            ))}
            {Array.from({ length: 7 }, (_, i) => (
              <g key={i}>
                <line x1="-22" y1={i * 100 + 50} x2="1075" y2={i * 100 + 50} />
                <text x="-24" y={i * 100 + 104} textAnchor="middle">
                  {i + 1}
                </text>
              </g>
            ))}
          </g>
        )}

        {/* landside: check-in hall (shown for orientation) */}
        <g className="land">
          <rect x="300" y={SECURITY.y1} width="400" height="78" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <rect x={322 + i * 62} y={SECURITY.y1 + 22} width="44" height="9" />
              <rect x={322 + i * 62} y={SECURITY.y1 + 40} width="44" height="9" />
            </g>
          ))}
          <text x="500" y={SECURITY.y1 + 70} textAnchor="middle">
            CHECK-IN HALL · LANDSIDE · ENTRANCES E1–E4
          </text>
        </g>

        {/* aircraft on stand */}
        {layers.aircraft &&
          GATES.map((g) => {
            const f = world.flights.find((x) => x.gate === g.id);
            const sch = f ? undefined : SCHEDULE.find((x) => x.gate === g.id && x.state === 'Scheduled' && x.std - ops < 150);
            if (!f && !sch) return null;
            const label = f ? `${META[f.id].reg} ${META[f.id].ac}` : sch!.reg;
            if (g.side === 'left') return <Plane key={g.id} x={g.x - 78} y={g.y} rot={0} label={label} />;
            if (g.side === 'right') return <Plane key={g.id} x={g.x + (g.pier ? 78 : 66)} y={g.y} rot={180} s={g.pier ? 1 : 0.78} label={label} />;
            return <Plane key={g.id} x={g.x} y={g.y + 74} rot={-90} s={0.9} label={label} />;
          })}

        {/* airside building */}
        <path
          className="wall"
          d={`M${HALL.x0} ${HALL.y0} ${PIERS.map((q) => `H${q.x0} V${q.y0 + 26} a40 40 0 0 1 80 0 V${HALL.y0}`).join(' ')} H${HALL.x1} V${HALL.y1} H${SECURITY.x1} V${SECURITY.y1} H${SECURITY.x0} V${HALL.y1} H${HALL.x0} Z`}
        />
        <path className="lane" d={`M${HALL.x0 + 20} ${CY} H${HALL.x1 - 20} ${PIERS.map((q) => `M${q.cx} ${CY} V${q.y0 + 30}`).join(' ')}`} />

        {/* gate rooms: seating blocks */}
        <g className="seats">
          {GATES.filter((g) => g.pier).map((g) => {
            const pier = PIERS.find((q) => q.id === g.pier)!;
            const x0 = g.side === 'left' ? pier.x0 + 5 : pier.x1 - 29;
            return Array.from({ length: 12 }, (_, i) => <rect key={`${g.id}${i}`} x={x0 + (i % 3) * 8} y={g.y - 22 + Math.floor(i / 3) * 11} width="5.5" height="7" />);
          })}
        </g>

        {/* security lanes */}
        <g className="sec">
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <rect x={SECURITY.x0 + 12 + i * 29} y={SECURITY.y0 + 30} width="15" height="44" />
              <text x={SECURITY.x0 + 19.5 + i * 29} y={SECURITY.y0 + 86} textAnchor="middle">
                L{i + 1}
              </text>
            </g>
          ))}
          <text x={(SECURITY.x0 + SECURITY.x1) / 2} y={SECURITY.y0 + 20} textAnchor="middle" className="lbl">
            SECURITY · {zones.Security} in zone · wait ≈ {Math.max(2, Math.round(zones.Security / 4))}′
          </text>
        </g>

        {PLACES.map((p) => (
          <g key={p.name} className="poi">
            <rect x={p.x} y={p.y} width={p.w} height={p.h} />
            <text x={p.x + p.w / 2} y={p.y + p.h / 2 + 3.5} textAnchor="middle">
              {p.name.toUpperCase()}
            </text>
          </g>
        ))}
        <g className="ico">
          {(
            [
              [408, 446, 'WC'],
              [930, 344, 'WC'],
              [52, 344, 'WC'],
              [596, 446, 'i'],
              [190, 344, 'LIFT'],
              [810, 344, 'LIFT'],
              [500, 344, 'FIDS'],
              [790, 446, 'RX'],
            ] as [number, number, string][]
          ).map(([x, y, t]) => (
            <g key={`${x}${t}`}>
              <rect x={x - 12} y={y - 8} width="24" height="13" />
              <text x={x} y={y + 2} textAnchor="middle">
                {t}
              </text>
            </g>
          ))}
        </g>

        {/* zones with live occupancy */}
        {layers.zones && (
          <g className="zone">
            {PIERS.map((q) => (
              <text key={q.id} x={q.cx} y={q.y0 + 10} textAnchor="middle">
                PIER {q.id} · {zones[`Pier ${q.id}`]}
              </text>
            ))}
            <line x1="350" y1={HALL.y0} x2="350" y2={HALL.y1} />
            <line x1="650" y1={HALL.y0} x2="650" y2={HALL.y1} />
            <text x="46" y={HALL.y1 - 5}>
              Z4 CONCOURSE W · {zones['Concourse W']}
            </text>
            <text x="356" y={HALL.y1 - 5}>
              Z5 CONCOURSE C · {zones['Concourse C']}
            </text>
            <text x="770" y={HALL.y1 - 5}>
              Z6 CONCOURSE E · {zones['Concourse E']}
            </text>
          </g>
        )}

        {GATES.map((g) => {
          const f = world.flights.find((x) => x.gate === g.id);
          const active = f && f.id === (selFlight?.id ?? flightId);
          const box = g.side === 'left' ? { x: g.x - 30, y: g.y - 9 } : g.side === 'right' ? { x: g.x, y: g.y - 9 } : { x: g.x - 9, y: g.y };
          const tx = g.side === 'left' ? g.x + 34 : g.side === 'right' ? g.x - (g.pier ? 34 : 8) : g.x + 16;
          const anchor = g.side === 'left' ? 'start' : g.side === 'right' ? 'end' : 'start';
          const ty = g.side === 'bottom' ? g.y - 6 : g.y - 26;
          return (
            <g key={g.id} className={`gate ${f ? 'has-flight' : ''} ${active ? 'is-active' : ''} ${f ? statusCls(f.status) : ''}`}>
              <rect x={box.x} y={box.y} width={g.side === 'bottom' ? 18 : 30} height={g.side === 'bottom' ? 30 : 18} />
              <text x={tx} y={ty} textAnchor={anchor} className="gid">
                {g.id}
              </text>
              {f && (
                <text x={tx} y={ty + 10} textAnchor={anchor} className="gfl">
                  {f.code} {hhmm(f.boarding + f.delay)}
                </text>
              )}
            </g>
          );
        })}

        {named
          .filter((p) => p.guardian)
          .map((c) => {
            const g = paxById[c.guardian!];
            return (
              <g key={c.id} className={`fam ${outside[c.id] ? 'is-out' : ''}`}>
                <circle cx={g.x} cy={g.y} r={RANGE} />
                <line x1={g.x} y1={g.y} x2={c.x} y2={c.y} />
              </g>
            );
          })}

        {selRoute && <polyline className="route" points={selRoute.pts.map((p) => p.join(',')).join(' ')} />}

        {layers.people &&
          named.map((p) => {
            const isHit = hit.has(p.id);
            const isLow = ping && p.device === 'clip' && (p.battery ?? 100) < 25;
            const isAlert = alertPax.has(p.id) || !!outside[p.id];
            return (
              <g key={p.id} className={`px ${isHit ? 'is-hit' : ''} ${p.id === selected ? 'is-selected' : ''} ${isAlert ? 'is-alert' : ''}`} transform={`translate(${p.x} ${p.y})`} onPointerDown={down(p.id)}>
                <circle className="hit" r="16" />
                {isHit && <circle key={latest!.id} className="pulse" r="8" />}
                {isLow && <circle className="beep" r="8" />}
                <rect className="dot" x="-4.5" y="-4.5" width="9" height="9" transform="rotate(45)" />
                {p.needs && <circle className="need" r="9.5" />}
                {p.id === listen && <circle className="ear" r="12.5" />}
                {(isHit || p.id === selected || p.family || p.id === listen || isAlert) && (
                  <g className="tag">
                    <rect x="9" y="-17" width={p.name.length * 6.4 + 10} height="13" />
                    <text x="14" y="-7.5">
                      {p.name.toUpperCase()}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

        {/* drawing furniture */}
        <g className="scale">
          <path d="M40 628 H117 M40 624 V632 M117 624 V632 M78.5 626 V630" />
          <text x="40" y="644">
            0
          </text>
          <text x="117" y="644" textAnchor="middle">
            100 m
          </text>
          <path d="M1040 610 l7 22 l-7 -6 l-7 6 Z" />
          <text x="1040" y="604" textAnchor="middle">
            N
          </text>
          <text x="1010" y="650" textAnchor="end">
            NVA-T1 · LEVEL 1 DEPARTURES · REV 14
          </text>
        </g>
      </svg>
      <div className="stage-tl">
        {(
          [
            ['people', 'Passengers'],
            ['density', 'Density'],
            ['zones', 'Zones'],
            ['aircraft', 'Aircraft'],
            ['grid', 'Grid'],
          ] as [keyof typeof layers, string][]
        ).map(([k, l]) => (
          <label key={k}>
            <input type="checkbox" checked={layers[k]} onChange={() => setLayers((x) => ({ ...x, [k]: !x[k] }))} /> {l}
          </label>
        ))}
      </div>
      {layers.density && (
        <div className="stage-lg">
          <span>pax / cell</span>
          {HEAT.map(([, c], i) => (
            <i key={c} style={{ background: c }}>
              {['1', '2', '4', '6', '8+'][i]}
            </i>
          ))}
        </div>
      )}
    </div>
  );

  const alarmPanel = () => (
    <Panel title="Alarms" meta={alerts.length ? `${urgent} unacknowledged · ${alerts.length} open` : 'none'} className={urgent ? 'is-alarm' : ''}>
      {alerts.length ? (
        <div className="al">
          {alerts.map((a) => (
            <div key={a.id} className={`al-r lv${a.level} ${acked[a.id] ? 'is-ack' : ''}`} onClick={() => a.pax && setSelected(a.pax)}>
              <span className="al-p">P{a.level + 1}</span>
              <div>
                <b>
                  <em>{a.code}</em> {a.title}
                </b>
                <span>{a.detail}</span>
              </div>
              <div className="al-b">
                {a.action && (
                  <button
                    className="bt bt-go"
                    onClick={(e) => {
                      e.stopPropagation();
                      a.run?.();
                    }}
                  >
                    {a.action}
                  </button>
                )}
                {!acked[a.id] && (
                  <button
                    className="bt"
                    onClick={(e) => {
                      e.stopPropagation();
                      setAcked((x) => ({ ...x, [a.id]: true }));
                    }}
                  >
                    ACK
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="empty">No open alarms. All monitored conditions nominal.</p>
      )}
    </Panel>
  );

  const routerPanel = (tall = false) => (
    <Panel
      title="Aside router · announcement"
      meta={shown ? `#${String(shown.id).padStart(4, '0')}` : 'idle'}
      className={`rt ${tall ? 'rt-tall' : ''}`}
      tools={
        <label className="mini">
          listen
          <select value={listen} onChange={(e) => setListen(e.target.value)}>
            {(named.some((p) => p.id === listen) ? named : [...named, paxById[listen]]).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      }
    >
      {shown ? (
        <>
          <div className="kv kv-rt">
            <span>Time / source</span>
            <b>
              {shown.time} · {SRC_LONG[shown.source]}
            </b>
            <span>Event</span>
            <b>{shown.title}</b>
            <span>PA text</span>
            <b className={shown.kind === 'emergency' ? 'c-red' : 'struck'}>{shown.original}</b>
            <span>Rule</span>
            <b className="c-cyn">{shown.rule}</b>
            <span>Audience</span>
            <b>
              <big>{shown.deliveries.length}</big> / {shown.total} devices · {[...new Set(shown.deliveries.map((d) => d.lang))].map((l) => l.toUpperCase()).join(' ')} ·{' '}
              {shown.kind === 'emergency' ? <span className="c-red">PA ENABLED</span> : <span className="c-grn">PA suppressed</span>}
            </b>
          </div>
          <div className="dl">
            {shown.deliveries.map((d) => {
              const p = paxById[d.to];
              return (
                <div key={d.to} className={`dl-r ${speaking === d.to ? 'is-live' : ''} ${d.to === listen ? 'is-mine' : ''}`} onClick={() => setSelected(d.to)}>
                  <button
                    className="pl"
                    onClick={(e) => {
                      e.stopPropagation();
                      play(d.to, d.text, d.lang);
                    }}
                    title="Listen to this device"
                  >
                    ▶
                  </button>
                  <span className="dl-h">
                    {p?.name} {p?.surname} · {d.lang.toUpperCase()} · {p?.device === 'clip' ? clipId(p) : 'BYOD'} · <i className="c-grn">OK</i>
                  </span>
                  <span className="dl-t" lang={d.lang}>
                    {d.text}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <p className="empty">Waiting for input from AODB or gate microphone. Nothing is played in the terminal.</p>
      )}
    </Panel>
  );

  const inspector = () => (
    <Panel
      title="Passenger inspector"
      meta={sel ? sel.id.toUpperCase() : '–'}
      className="insp"
      tools={
        sel && (
          <button className={`bt ${listen === sel.id ? 'bt-on' : ''}`} onClick={() => setListen(sel.id)}>
            {listen === sel.id ? 'listening' : 'listen in'}
          </button>
        )
      }
    >
      {sel && selFlight ? (
        <>
          <div className="kv">
            <span>Name</span>
            <b>
              {sel.name} {sel.surname} · {sel.age} y{sel.role === 'child' ? ' · MINOR' : ''}
            </b>
            <span>Journey</span>
            <b>
              {selFlight.code} {selFlight.city} · gate {selFlight.gate} · <i className={statusCls(selFlight.status)}>{selFlight.status}</i>
            </b>
            <span>Position</span>
            <b>
              {zoneOf(sel)} · x{Math.round(sel.x)} y{Math.round(sel.y)} · {selRoute?.minutes}′ to gate
            </b>
            <span>Device</span>
            <b>
              {sel.device === 'clip' ? `${clipId(sel)} · ${sel.battery}% · fw 2.3.1` : 'own earbuds (BYOD)'} · {rssi(sel)} dBm
            </b>
            <span>Profile</span>
            <b>
              {LANGS[sel.lang].label}
              {sel.family ? ` · ${sel.family}` : ''}
              {sel.needs ? ` · ${sel.needs}` : ''}
            </b>
            <span>Last heard</span>
            <b className="last">{selLast ? `${selLast.time} “${selLast.text}”` : '—'}</b>
          </div>
          <div className="fc-btns">
            <select
              value={sel.lang}
              onChange={(e) => {
                const r = setLanguage(worldRef.current, sel.id, e.target.value as Lang);
                publish(r.item, r.world);
              }}
            >
              {(Object.keys(LANGS) as Lang[]).map((l) => (
                <option key={l} value={l}>
                  {LANGS[l].native}
                </option>
              ))}
            </select>
            <button className="bt" onClick={() => publish(leaveNow(worldRef.current, sel.id))}>
              Send “leave now”
            </button>
          </div>
        </>
      ) : (
        <p className="empty">Select a passenger on the plan or in a table.</p>
      )}
    </Panel>
  );

  const gantt = () => {
    const T0 = 13 * 60;
    const T1 = 17 * 60 + 30;
    const X = (m: number) => `${((m - T0) / (T1 - T0)) * 100}%`;
    const Wd = (a: number, b: number) => `${((b - a) / (T1 - T0)) * 100}%`;
    return (
      <div className="gn">
        <div className="gn-h">
          <span />
          <div>
            {Array.from({ length: 10 }, (_, i) => (
              <i key={i} style={{ left: X(T0 + i * 30) }}>
                {hhmm(T0 + i * 30)}
              </i>
            ))}
          </div>
        </div>
        {GATES.map((g) => (
          <div className="gn-r" key={g.id}>
            <span>{g.id}</span>
            <div>
              {SCHEDULE.filter((x) => x.gate === g.id).map((x) => (
                <i key={x.code} className={`gb ${x.state === 'Departed' ? 'gb-past' : 'gb-fut'}`} style={{ left: X(x.std - 50), width: Wd(x.std - 50, x.std) }}>
                  {x.code}
                </i>
              ))}
              {world.flights
                .filter((f) => f.gate === g.id)
                .map((f) => (
                  <i
                    key={f.id}
                    className={`gb gb-live ${statusCls(f.status)} ${f.id === flightId ? 'is-sel' : ''}`}
                    style={{ left: X(f.boarding - 25 + f.delay), width: Wd(f.boarding - 25, f.boarding + 25) }}
                    onClick={() => setFlightId(f.id)}
                  >
                    {f.code} {f.city}
                  </i>
                ))}
              <em style={{ left: X(ops) }} />
            </div>
          </div>
        ))}
      </div>
    );
  };

  const eventLog = () => (
    <div className="lg">
      {logLines.map((l, i) => (
        <div key={i} className={l[3] ? `lg-${l[3]}` : ''}>
          <span>{l[0]}</span>
          <b>{l[1]}</b>
          <span>{l[2]}</span>
        </div>
      ))}
    </div>
  );

  const paxTable = () => (
    <>
      <div className="tools">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter: name, flight, gate, zone, device id…" />
        {FILTERS.map(([id, label]) => (
          <button key={id} className={`bt ${filter === id ? 'bt-on' : ''}`} onClick={() => setFilter(id)}>
            {label}
          </button>
        ))}
        <span className="count">{people.length} rows</span>
      </div>
      <div className="tb tb-px">
        <div className="tr th">
          <span>Passenger</span>
          <span>Age</span>
          <span>Flight</span>
          <span>Dest</span>
          <span>Gate</span>
          <span>Zone</span>
          <span>To gate</span>
          <span>Lang</span>
          <span>Device</span>
          <span>Batt</span>
          <span>RSSI</span>
          <span>Notes</span>
          <span>Last msg</span>
        </div>
        {people.map((p) => {
          const f = flightById[p.flight];
          const min = minutesToGate(world, p);
          const lowB = p.device === 'clip' && (p.battery ?? 100) < 25;
          return (
            <button key={p.id} className={`tr ${p.id === selected ? 'is-sel' : ''}`} onClick={() => setSelected(p.id)}>
              <b>
                {p.surname}, {p.name}
              </b>
              <span>{p.age}</span>
              <span>{f.code}</span>
              <span>{f.city}</span>
              <span className="c-wht">{f.gate}</span>
              <span>{zoneOf(p)}</span>
              <span className={min <= 1 ? 'c-grn' : ''}>{min <= 1 ? 'at gate' : `${min}′`}</span>
              <span>{p.lang.toUpperCase()}</span>
              <span>{p.device === 'clip' ? clipId(p) : 'BYOD'}</span>
              <span className={lowB ? 'c-red' : ''}>{p.device === 'clip' ? `${p.battery}%` : '–'}</span>
              <span>{rssi(p)}</span>
              <span className={outside[p.id] ? 'c-red' : p.needs ? 'c-amb' : ''}>
                {outside[p.id] ? 'OUT OF FAMILY RANGE' : [p.needs, p.family, p.role === 'child' ? 'minor' : ''].filter(Boolean).join(' · ') || '–'}
              </span>
              <span>{lastHeard[p.id]?.time ?? '–'}</span>
            </button>
          );
        })}
      </div>
    </>
  );

  const composer = () => (
    <div className="cp">
      <div className="fc-row">
        <label>Source</label>
        <select defaultValue="mic">
          <option value="mic">Gate microphone (speech-to-text)</option>
          <option>Operator console</option>
        </select>
      </div>
      <div className="fc-row">
        <label>Audience</label>
        <select value={audience} onChange={(e) => setAudience(e.target.value)}>
          <option value="auto">Auto-detect from text</option>
          <option value="all">All devices</option>
          <optgroup label="Flight">
            {world.flights.map((f) => (
              <option key={f.id} value={`flight:${f.id}`}>
                {f.code} · {f.city}
              </option>
            ))}
          </optgroup>
          <optgroup label="Area">
            {PLACES.map((p) => (
              <option key={p.name} value={`zone:${p.name}`}>
                Near {p.name}
              </option>
            ))}
          </optgroup>
          <option value="assist">PRM / assistance passengers</option>
        </select>
      </div>
      <textarea
        value={mic}
        onChange={(e) => setMic(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            announce();
          }
        }}
        placeholder="Announcement text, as it would be spoken over the PA…"
        rows={3}
      />
      <div className={`pv ${preview ? 'is-on' : ''} ${preview?.all ? 'is-all' : ''}`}>
        {preview ? (
          <>
            DRY RUN → <b>{preview.n}</b> of {world.pax.length} devices · {preview.rule}
          </>
        ) : (
          'DRY RUN → type to see the audience before sending'
        )}
      </div>
      <button className="bt bt-go bt-big" onClick={() => announce()} disabled={!mic.trim()}>
        {preview ? `Route to ${preview.n} device${preview.n === 1 ? '' : 's'}` : 'Route announcement'}
      </button>
      <div className="ex">
        {EXAMPLES.map((x) => (
          <button key={x} onClick={() => announce(x, 'auto')}>
            {x}
          </button>
        ))}
      </div>
    </div>
  );

  const history = () => (
    <div className="tb tb-hi">
      <div className="tr th">
        <span>#</span>
        <span>Time</span>
        <span>Src</span>
        <span>Event</span>
        <span>Rule</span>
        <span>Reach</span>
      </div>
      {feed.map((i) => (
        <button key={i.id} className={`tr ${shown?.id === i.id ? 'is-sel' : ''}`} onClick={() => setOpenItem(i.id)}>
          <span>{String(i.id).padStart(4, '0')}</span>
          <span>{i.time}</span>
          <span>{SRC[i.source]}</span>
          <b>{i.title}</b>
          <span>{i.rule}</span>
          <span className={i.audience === 'all' ? 'c-red' : 'c-grn'}>
            {i.deliveries.length}/{i.total}
          </span>
        </button>
      ))}
      {!feed.length && <p className="empty">No announcements routed in this session.</p>}
    </div>
  );

  const bars = (rows: [string, number][], unit = '') => {
    const max = Math.max(1, ...rows.map((r) => r[1]));
    return (
      <div className="bars">
        {rows.map(([k, v]) => (
          <div key={k}>
            <span>{k}</span>
            <i>
              <b style={{ width: `${(v / max) * 100}%` }} />
            </i>
            <em>
              {v}
              {unit}
            </em>
          </div>
        ))}
      </div>
    );
  };

  // ══ workspaces ═══════════════════════════════════════════════════
  const body = () => {
    switch (module) {
      case 'ops':
        return (
          <div className="ws ws-ops">
            <div className="col">
              <Panel title="Departures · live" meta={`${world.flights.length} active · ${SCHEDULE.length} other`} className="grow">
                {flightTable(false)}
              </Panel>
              <Panel title={`Flight control · ${flight.code}`} meta="AODB event simulator">
                {flightControl()}
              </Panel>
            </div>
            <div className="col">
              <Panel title="Terminal 1 · level 1 departures" meta={`${world.pax.length} devices · sim ×${speed}`} className="grow pn-map">
                {mapPanel()}
              </Panel>
              <Panel
                title={dock === 'gantt' ? 'Gate allocation' : 'Event log'}
                meta={dock === 'gantt' ? '13:00 – 17:30' : `${logLines.length} entries`}
                className="dock"
                tools={
                  <>
                    <button className={`bt ${dock === 'gantt' ? 'bt-on' : ''}`} onClick={() => setDock('gantt')}>
                      Gantt
                    </button>
                    <button className={`bt ${dock === 'log' ? 'bt-on' : ''}`} onClick={() => setDock('log')}>
                      Log
                    </button>
                  </>
                }
              >
                {dock === 'gantt' ? gantt() : eventLog()}
              </Panel>
            </div>
            <div className="col">
              {alarmPanel()}
              {routerPanel()}
              {inspector()}
            </div>
          </div>
        );
      case 'flights':
        return (
          <div className="ws ws-2">
            <div className="col">
              <Panel title="Flight schedule · departures" meta="source: AODB · auto-sync 5 s" className="grow">
                {flightTable(true)}
              </Panel>
              <Panel title="Gate allocation" meta="13:00 – 17:30" className="dock dock-tall">
                {gantt()}
              </Panel>
            </div>
            <div className="col">
              <Panel title={`Flight control · ${flight.code}`} meta="AODB event simulator">
                {flightControl()}
              </Panel>
              {routerPanel(true)}
            </div>
          </div>
        );
      case 'terminal':
        return (
          <div className="ws ws-2">
            <div className="col">
              <Panel title="Terminal 1 · level 1 departures" meta={`${world.pax.length} devices · locator ±1.5 m`} className="grow pn-map">
                {mapPanel()}
              </Panel>
            </div>
            <div className="col">
              <Panel title="Zone occupancy" meta="connected devices">
                {bars(Object.entries(zones))}
              </Panel>
              <Panel title="Gate rooms" meta="pax at gate">
                {bars(world.flights.map((f) => [`${f.gate} ${f.code}`, onFlight(f.id).filter((p) => atGate(world, p)).length] as [string, number]))}
              </Panel>
              {inspector()}
              {alarmPanel()}
            </div>
          </div>
        );
      case 'pax':
        return (
          <div className="ws ws-2">
            <div className="col">
              <Panel title="Connected passengers" meta={`${world.pax.length} journeys · source: DCS + Aside pairing`} className="grow">
                {paxTable()}
              </Panel>
            </div>
            <div className="col">
              {inspector()}
              <Panel title="Language mix" meta="for the voice engine">
                {bars(langs.map(([l, n]) => [LANGS[l as Lang].label, n] as [string, number]))}
              </Panel>
              {alarmPanel()}
            </div>
          </div>
        );
      case 'comm':
        return (
          <div className="ws ws-3">
            <div className="col">
              <Panel title="Announce" meta="gate microphone / console">
                {composer()}
              </Panel>
              <Panel title="Routing rules" meta={`${RULES.length} active`} className="grow">
                <div className="tb tb-ru">
                  <div className="tr th">
                    <span>ID</span>
                    <span>Match</span>
                    <span>Used for</span>
                    <span>Hits</span>
                  </div>
                  {RULES.map(([id, match, use, test]) => (
                    <div key={id} className="tr">
                      <b>{id}</b>
                      <span className="c-cyn">{match}</span>
                      <span>{use}</span>
                      <span>{feed.filter(test).length}</span>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
            <div className="col">
              <Panel title="Announcement history" meta={`${feed.length} routed · ${sent} messages`} className="grow">
                {history()}
              </Panel>
              <Panel title="Message templates" meta="per language" className="dock">
                <div className="tb tb-tp">
                  <div className="tr th">
                    <span>Template</span>
                    {(Object.keys(LANGS) as Lang[]).map((l) => (
                      <span key={l}>{l.toUpperCase()}</span>
                    ))}
                    <span>Child tone</span>
                  </div>
                  {TEMPLATES.map((t, i) => (
                    <div key={t} className="tr">
                      <b>{t}</b>
                      {(Object.keys(LANGS) as Lang[]).map((l) => (
                        <span key={l} className="c-grn">
                          ●
                        </span>
                      ))}
                      <span className={i < 5 || i === 7 ? 'c-grn' : ''}>{i < 5 || i === 7 ? '●' : '–'}</span>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
            <div className="col">{routerPanel(true)}</div>
          </div>
        );
      case 'devices':
        return (
          <div className="ws ws-2">
            <div className="col">
              <Panel
                title="Device fleet · in use"
                meta={`${clips.length} Aside clips · ${world.pax.length - clips.length} BYOD`}
                className="grow"
                tools={
                  <button className={`bt ${ping ? 'bt-on' : ''}`} onClick={() => setPing((x) => !x)}>
                    {ping ? 'stop ping' : `ping ${low.length} low battery`}
                  </button>
                }
              >
                <div className="tb tb-dv">
                  <div className="tr th">
                    <span>Device</span>
                    <span>Assigned to</span>
                    <span>Flight</span>
                    <span>Zone</span>
                    <span>Battery</span>
                    <span />
                    <span>RSSI</span>
                    <span>FW</span>
                    <span>State</span>
                  </div>
                  {[...clips]
                    .sort((a, b) => (a.battery ?? 0) - (b.battery ?? 0))
                    .map((p) => {
                      const lowB = (p.battery ?? 100) < 25;
                      return (
                        <button key={p.id} className={`tr ${p.id === selected ? 'is-sel' : ''}`} onClick={() => setSelected(p.id)}>
                          <b>{clipId(p)}</b>
                          <span>
                            {p.surname}, {p.name}
                          </span>
                          <span>{flightById[p.flight].code}</span>
                          <span>{zoneOf(p)}</span>
                          <span className={lowB ? 'c-red' : ''}>{p.battery}%</span>
                          <span className={`bar ${lowB ? 'bar-red' : ''}`}>
                            <i style={{ width: `${p.battery}%` }} />
                          </span>
                          <span>{rssi(p)} dBm</span>
                          <span>2.3.1</span>
                          <span className={lowB && ping ? 'c-red' : 'c-grn'}>{lowB && ping ? 'PINGING' : 'in use'}</span>
                        </button>
                      );
                    })}
                </div>
              </Panel>
            </div>
            <div className="col">
              <Panel title="Docking stations" meta="charge + UV sanitise">
                <div className="tb tb-st">
                  <div className="tr th">
                    <span>ID</span>
                    <span>Location</span>
                    <span>Ready</span>
                    <span>Chg</span>
                    <span>UV</span>
                    <span>Slots</span>
                  </div>
                  {STATIONS.map(([id, loc, slots, ready, chg, uv]) => (
                    <div key={id} className="tr">
                      <b>{id}</b>
                      <span>{loc}</span>
                      <span className="c-grn">{ready}</span>
                      <span className="c-amb">{chg}</span>
                      <span className="c-cyn">{uv}</span>
                      <span>{slots}</span>
                    </div>
                  ))}
                </div>
              </Panel>
              <Panel title="Fleet summary" meta="today">
                {bars([
                  ['In use', clips.length],
                  ['Ready in docks', STATIONS.reduce((a, s) => a + s[3], 0)],
                  ['Charging', STATIONS.reduce((a, s) => a + s[4], 0)],
                  ['Sanitising', STATIONS.reduce((a, s) => a + s[5], 0)],
                  ['Low battery', low.length],
                ])}
              </Panel>
              {inspector()}
            </div>
          </div>
        );
      case 'reports':
        return (
          <div className="ws ws-rp">
            <Panel title="Loudspeaker vs Aside · this session" meta="live">
              <div className="kpis">
                <div>
                  <b>{feed.length}</b>
                  <span>announcements routed</span>
                </div>
                <div>
                  <b className="c-red">{blanket}</b>
                  <span>ears a loudspeaker would have reached</span>
                </div>
                <div>
                  <b className="c-grn">{sent}</b>
                  <span>personal messages delivered</span>
                </div>
                <div>
                  <b className="c-cyn">{blanket - sent}</b>
                  <span>interruptions avoided</span>
                </div>
                <div>
                  <b>{share}%</b>
                  <span>of terminal reached on average</span>
                </div>
              </div>
            </Panel>
            <Panel title="Recipients per announcement" meta="newest first">
              {feed.length ? bars(feed.slice(0, 9).map((i) => [`${i.time} ${SRC[i.source]}`, i.deliveries.length] as [string, number])) : <p className="empty">No data yet.</p>}
            </Panel>
            <Panel title="Announcements by source" meta="session">
              {bars((Object.keys(SRC) as Item['source'][]).map((s) => [SRC_LONG[s], feed.filter((i) => i.source === s).length] as [string, number]))}
            </Panel>
            <Panel title="Zone occupancy" meta="now">
              {bars(Object.entries(zones))}
            </Panel>
            <Panel title="Languages served" meta="connected devices">
              {bars(langs.map(([l, n]) => [LANGS[l as Lang].label, n] as [string, number]))}
            </Panel>
            <Panel title="Gate rooms" meta="pax at gate">
              {bars(world.flights.map((f) => [`${f.gate} ${f.code}`, onFlight(f.id).filter((p) => atGate(world, p)).length] as [string, number]))}
            </Panel>
            <Panel title="Rule usage" meta="session">
              {bars(RULES.map(([id, match, , test]) => [`${id} ${match}`, feed.filter(test).length] as [string, number]))}
            </Panel>
          </div>
        );
    }
  };

  return (
    <div className="aoc">
      <header className="mb">
        <span className="logo">
          <i /> ASIDE AOC <em>4.2.1</em>
        </span>
        {['File', 'View', 'Operations', 'Communication', 'Devices', 'Reports', 'Window', 'Help'].map((m) => (
          <span key={m} className="mi">
            {m}
          </span>
        ))}
        <span className="mb-r">
          NVA · Nova Intl · Terminal 1 &nbsp;|&nbsp; Profile OPS-SUPERVISOR &nbsp;|&nbsp; M. Pontoni &nbsp;|&nbsp; Shift B
        </span>
      </header>

      <nav className="tabs">
        {MODULES.map(([id, label, key]) => (
          <button key={id} className={module === id ? 'is-on' : ''} onClick={() => setModule(id)}>
            <em>{key}</em> {label}
            {id === 'ops' && urgent > 0 && <i>{urgent}</i>}
          </button>
        ))}
        <span className="tabs-r">
          <span className="sim">
            SIM
            {[0, 1, 2, 5].map((s) => (
              <button key={s} className={speed === s ? 'is-on' : ''} onClick={() => setSpeed(s)}>
                {s === 0 ? '❚❚' : `×${s}`}
              </button>
            ))}
          </span>
          <button className={`bt ${voice ? 'bt-on' : ''}`} onClick={() => setVoice((x) => !x)}>
            Monitor audio {voice ? 'ON' : 'OFF'}
          </button>
          <button className={`bt ${pa ? 'bt-red' : ''}`} onClick={() => setPa((x) => !x)}>
            PA {pa ? 'ENABLED · stand down' : 'standby'}
          </button>
          <button className="bt" onClick={reset}>
            Reset demo
          </button>
        </span>
      </nav>

      <main className="body">{body()}</main>

      <footer className="sb">
        <span>
          <i className="led" /> AODB
        </span>
        <span>
          <i className="led" /> DCS
        </span>
        <span>
          <i className="led" /> FIDS
        </span>
        <span>
          <i className="led" /> BHS
        </span>
        <span>
          <i className="led" /> LOCATOR 42/42
        </span>
        <span>
          <i className="led" /> TTS 6 lang
        </span>
        <span>
          <i className={`led ${pa ? 'led-red' : 'led-amb'}`} /> PA {pa ? 'ENABLED' : 'STANDBY'}
        </span>
        <span>
          <i className="led" /> ROUTER {world.pax.length} dev
        </span>
        <span className={urgent ? 'c-red' : ''}>
          ALARMS {urgent}/{alerts.length}
        </span>
        <span className="sb-r">
          SIMULATED DATA &nbsp;|&nbsp; LT {hhmmss(ops)} &nbsp;|&nbsp; UTC {hhmmss(ops - 60)} &nbsp;|&nbsp; 12 DEC 2026
        </span>
      </footer>
    </div>
  );
}
