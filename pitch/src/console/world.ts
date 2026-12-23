import type { Lang } from '../lib/speech';
import {
  CITY, DELAY_STEPS, GATE_CYCLE, LANGUAGE, REUNITED, WANDER_CHILD, boardingTime, render, wanderParent,
  type Flight, type Passenger,
} from '../lib/routing';

/**
 * Aside Control — what the airport sees.
 *
 * The airport keeps producing information exactly as it does today
 * (its flight system and the gate microphone). This engine reads each
 * item, works out whom it concerns and renders one personal message per
 * person, in their language. Passenger data is mock data for a fictional
 * terminal; the routing logic is real.
 */

export type Gate = { id: string; x: number; y: number; pier?: 'A' | 'B' | 'C'; side: 'left' | 'right' | 'bottom' };
export type Pier = { id: 'A' | 'B' | 'C'; cx: number; x0: number; x1: number; y0: number; y1: number };
export type Place = { name: string; say: string; x: number; y: number; w: number; h: number };

export type CFlight = {
  id: string;
  code: string;
  city: string;
  gate: string;
  boarding: number;
  delay: number;
  status: 'On time' | 'Boarding' | 'Delayed' | 'Final call';
};

export type CPax = {
  id: string;
  name: string;
  surname: string;
  age: number;
  role: 'adult' | 'child';
  flight: string;
  lang: Lang;
  device: 'clip' | 'own';
  battery?: number;
  needs?: string;
  family?: string;
  guardian?: string;
  x: number;
  y: number;
  /** fixed minutes to the gate for the named demo passengers (their lines are pre-rendered) */
  walk?: number;
  /** anonymous background passenger: simulated, walks on their own */
  crowd?: boolean;
};

export type World = { flights: CFlight[]; pax: CPax[] };

export type Delivery = { to: string; lang: Lang; text: string };
export type Source = 'aodb' | 'mic' | 'proximity' | 'wayfinding' | 'device';
export type Item = {
  id: number;
  time: string;
  source: Source;
  title: string;
  /** what the loudspeaker would have said to everyone */
  original: string;
  rule: string;
  audience: 'targeted' | 'all';
  deliveries: Delivery[];
  total: number;
  /** machine-readable hints for the console's alert logic */
  kind?: 'gate_change' | 'boarding' | 'final_call' | 'emergency';
  flight?: string;
};

// ── the (fictional) terminal, 1000 × 600 units ─────────────────────
// A concourse with three finger piers, security at the bottom centre.
export const CY = 400; // centre line of the concourse
export const HALL = { x0: 40, x1: 960, y0: 330, y1: 470 };
export const SECURITY = { x0: 420, x1: 580, y0: 470, y1: 566 };
export const PIERS: Pier[] = [
  { id: 'A', cx: 190, x0: 150, x1: 230, y0: 60, y1: 330 },
  { id: 'B', cx: 500, x0: 460, x1: 540, y0: 60, y1: 330 },
  { id: 'C', cx: 810, x0: 770, x1: 850, y0: 60, y1: 330 },
];

export const GATES: Gate[] = [
  { id: 'A07', x: 150, y: 120, pier: 'A', side: 'left' },
  { id: 'A21', x: 230, y: 230, pier: 'A', side: 'right' },
  { id: 'B03', x: 460, y: 120, pier: 'B', side: 'left' },
  { id: 'B12', x: 540, y: 120, pier: 'B', side: 'right' },
  { id: 'B18', x: 460, y: 240, pier: 'B', side: 'left' },
  { id: 'C04', x: 770, y: 120, pier: 'C', side: 'left' },
  { id: 'C11', x: 850, y: 230, pier: 'C', side: 'right' },
  { id: 'D02', x: 960, y: 360, side: 'right' },
  { id: 'D15', x: 960, y: 440, side: 'right' },
  { id: 'E06', x: 880, y: 470, side: 'bottom' },
];

export const PLACES: Place[] = [
  { name: 'Coffee', say: 'coffee bar', x: 270, y: 338, w: 110, h: 40 },
  { name: 'Lounge', say: 'lounge', x: 600, y: 338, w: 130, h: 40 },
  { name: 'Bookshop', say: 'bookshop', x: 60, y: 426, w: 120, h: 40 },
  { name: 'Duty free', say: 'duty free shop', x: 230, y: 426, w: 160, h: 40 },
  { name: 'Play area', say: 'play area', x: 640, y: 426, w: 120, h: 40 },
];

export const RANGE = 35; // family proximity, map units (≈ 45 m)
export const M_PER_UNIT = 1.3;
const WALK_M_PER_MIN = 80;

export const pierAt = (p: { x: number; y: number }) => (p.y < HALL.y0 ? PIERS.find((q) => p.x >= q.x0 - 1 && p.x <= q.x1 + 1) : undefined);

/** keeps a point inside the building */
export function clampWalk(x: number, y: number) {
  if (y < HALL.y0) {
    const pier = PIERS.reduce((a, b) => (Math.abs(b.cx - x) < Math.abs(a.cx - x) ? b : a));
    if (Math.abs(pier.cx - x) > 70) return { x: Math.max(HALL.x0 + 8, Math.min(HALL.x1 - 8, x)), y: HALL.y0 + 6 };
    return { x: Math.max(pier.x0 + 6, Math.min(pier.x1 - 6, x)), y: Math.max(pier.y0 + 8, y) };
  }
  if (y > HALL.y1) {
    if (x < SECURITY.x0 || x > SECURITY.x1) return { x: Math.max(HALL.x0 + 8, Math.min(HALL.x1 - 8, x)), y: HALL.y1 - 6 };
    return { x: Math.max(SECURITY.x0 + 6, Math.min(SECURITY.x1 - 6, x)), y: Math.min(SECURITY.y1 - 6, y) };
  }
  return { x: Math.max(HALL.x0 + 8, Math.min(HALL.x1 - 8, x)), y };
}

/** walking path between two points: down the pier, along the concourse, up the other pier */
export function pathBetween(a: { x: number; y: number }, b: { x: number; y: number }, ox = 0, oy = 0): [number, number][] {
  const pts: [number, number][] = [[a.x, a.y]];
  const pa = pierAt(a);
  const pb = pierAt(b);
  const lane = CY + oy;
  if (pa && pb && pa.id === pb.id) {
    pts.push([pa.cx + ox, a.y], [pa.cx + ox, b.y], [b.x, b.y]);
    return pts;
  }
  if (pa) pts.push([pa.cx + ox, a.y], [pa.cx + ox, lane]);
  else pts.push([a.x, lane]);
  if (pb) pts.push([pb.cx + ox, lane], [pb.cx + ox, b.y]);
  else pts.push([b.x, lane]);
  pts.push([b.x, b.y]);
  return pts;
}

// small deterministic generator so the demo crowd is the same on every load
function prng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** somewhere to wait near a gate */
export function gateSpot(gateId: string, r: () => number) {
  const g = GATES.find((x) => x.id === gateId)!;
  if (g.pier) {
    const pier = PIERS.find((q) => q.id === g.pier)!;
    const side = g.side === 'left' ? -1 : 1;
    return { x: pier.cx + side * (10 + r() * 22), y: Math.max(pier.y0 + 10, Math.min(pier.y1 - 8, g.y + (r() - 0.5) * 70)) };
  }
  if (g.side === 'right') return { x: g.x - 14 - r() * 44, y: g.y + (r() - 0.5) * 34 };
  return { x: g.x + (r() - 0.5) * 80, y: g.y - 10 - r() * 26 };
}

/** somewhere in the building */
export function anySpot(r: () => number) {
  const k = r();
  if (k < 0.55) return { x: HALL.x0 + 20 + r() * (HALL.x1 - HALL.x0 - 40), y: HALL.y0 + 16 + r() * (HALL.y1 - HALL.y0 - 32) };
  if (k < 0.72) {
    const pier = PIERS[Math.floor(r() * PIERS.length)];
    return { x: pier.cx + (r() - 0.5) * 56, y: pier.y0 + 20 + r() * (pier.y1 - pier.y0 - 30) };
  }
  if (k < 0.9) return { x: SECURITY.x0 + 14 + r() * (SECURITY.x1 - SECURITY.x0 - 28), y: SECURITY.y0 + 6 + r() * 80 };
  const pl = PLACES[Math.floor(r() * PLACES.length)];
  return { x: pl.x + 10 + r() * (pl.w - 20), y: pl.y + 8 + r() * (pl.h - 16) };
}

const FIRST = ['Lisa', 'David', 'Hannah', 'Felix', 'Emma', 'Paul', 'Noah', 'Laura', 'Ben', 'Julia', 'Leon', 'Clara', 'Omar', 'Nina', 'Ali', 'Eva', 'Luca', 'Marie', 'Jan', 'Chiara', 'Hugo', 'Inés', 'Kenji', 'Aiko', 'Tom', 'Greta', 'Mateo', 'Zoé', 'Anton', 'Mia'];
const LAST = ['Huber', 'Bauer', 'Fischer', 'Schmid', 'Smith', 'Brown', 'Kovac', 'Moser', 'Novak', 'Ricci', 'Moreau', 'Öztürk', 'Wimmer', 'Suzuki', 'López', 'Martin', 'Conti', 'Keller', 'Jones', 'Ito'];
const NEEDS = ['Wheelchair assistance', 'Hearing support', 'Visual support'];
const CROWD = 1008;

function crowd(flights: CFlight[]): CPax[] {
  const r = prng(7);
  const langs: Lang[] = ['en', 'en', 'en', 'en', 'de', 'de', 'de', 'it', 'fr', 'es', 'ja'];
  const list: CPax[] = [];
  for (let i = 0; i < CROWD; i++) {
    const f = flights[i % flights.length];
    const spot = r() < 0.42 ? gateSpot(f.gate, r) : anySpot(r);
    const clip = r() < 0.62;
    list.push({
      id: `pax${i + 1}`,
      name: FIRST[Math.floor(r() * FIRST.length)],
      surname: LAST[Math.floor(r() * LAST.length)],
      age: Math.round(18 + r() * 60),
      role: 'adult',
      flight: f.id,
      lang: langs[Math.floor(r() * langs.length)],
      device: clip ? 'clip' : 'own',
      battery: clip ? (r() < 0.04 ? Math.round(8 + r() * 14) : Math.round(28 + r() * 70)) : undefined,
      needs: r() < 0.05 ? NEEDS[Math.floor(r() * NEEDS.length)] : undefined,
      x: Math.round(spot.x),
      y: Math.round(spot.y),
      crowd: true,
    });
  }
  return list;
}

export function initialWorld(): World {
  const t = (h: number, m: number) => h * 60 + m;
  const world: World = {
    flights: [
      { id: 'OS455', code: 'OS 455', city: 'London', gate: 'B12', boarding: t(14, 35), delay: 0, status: 'On time' },
      { id: 'AZ133', code: 'AZ 133', city: 'Rome', gate: 'C04', boarding: t(15, 10), delay: 0, status: 'On time' },
      { id: 'LH908', code: 'LH 908', city: 'Munich', gate: 'A07', boarding: t(14, 50), delay: 0, status: 'On time' },
      { id: 'AF1238', code: 'AF 1238', city: 'Paris', gate: 'D15', boarding: t(15, 25), delay: 0, status: 'On time' },
      { id: 'NH206', code: 'NH 206', city: 'Tokyo', gate: 'E06', boarding: t(15, 40), delay: 0, status: 'On time' },
      { id: 'IB3121', code: 'IB 3121', city: 'Madrid', gate: 'B03', boarding: t(16, 5), delay: 0, status: 'On time' },
    ],
    pax: [
      { id: 'matheo', walk: 8, age: 24, name: 'Matheo', surname: 'Pontoni', role: 'adult', flight: 'OS455', lang: 'en', device: 'clip', battery: 86, x: 340, y: 412 },
      { id: 'lena', age: 31, name: 'Lena', surname: 'Hofer', role: 'adult', flight: 'OS455', lang: 'de', device: 'own', x: 522, y: 140 },
      { id: 'james', age: 52, name: 'James', surname: 'Carter', role: 'adult', flight: 'OS455', lang: 'en', device: 'clip', battery: 18, x: 120, y: 446 },
      { id: 'yuki', age: 27, name: 'Yuki', surname: 'Tanaka', role: 'adult', flight: 'OS455', lang: 'ja', device: 'clip', battery: 64, x: 486, y: 300 },
      { id: 'sofia', walk: 4, age: 29, name: 'Sofia', surname: 'Romano', role: 'adult', flight: 'AZ133', lang: 'it', device: 'clip', battery: 92, x: 812, y: 322 },
      { id: 'sarah', walk: 6, age: 38, name: 'Sarah', surname: 'Miller', role: 'adult', flight: 'AZ133', lang: 'en', device: 'clip', battery: 71, family: 'Miller family', x: 770, y: 409 },
      { id: 'max', walk: 6, age: 7, name: 'Max', surname: 'Miller', role: 'child', flight: 'AZ133', lang: 'en', device: 'clip', battery: 77, family: 'Miller family', guardian: 'sarah', x: 784, y: 420 },
      { id: 'marco', age: 45, name: 'Marco', surname: 'Rossi', role: 'adult', flight: 'AZ133', lang: 'it', device: 'own', x: 792, y: 150 },
      { id: 'elena', age: 71, name: 'Elena', surname: 'Bianchi', role: 'adult', flight: 'AZ133', lang: 'it', device: 'clip', battery: 22, needs: 'Wheelchair assistance', x: 690, y: 400 },
      { id: 'jonas', age: 33, name: 'Jonas', surname: 'Weber', role: 'adult', flight: 'LH908', lang: 'de', device: 'clip', battery: 58, x: 172, y: 140 },
      { id: 'amelie', age: 26, name: 'Amélie', surname: 'Laurent', role: 'adult', flight: 'LH908', lang: 'fr', device: 'own', x: 300, y: 356 },
      { id: 'camille', age: 41, name: 'Camille', surname: 'Dubois', role: 'adult', flight: 'AF1238', lang: 'fr', device: 'clip', battery: 95, x: 920, y: 430 },
      { id: 'pedro', age: 36, name: 'Pedro', surname: 'García', role: 'adult', flight: 'AF1238', lang: 'es', device: 'clip', battery: 12, x: 560, y: 410 },
      { id: 'haruto', age: 58, name: 'Haruto', surname: 'Sato', role: 'adult', flight: 'NH206', lang: 'ja', device: 'clip', battery: 81, x: 860, y: 450 },
      { id: 'emma', age: 64, name: 'Emma', surname: 'Wilson', role: 'adult', flight: 'NH206', lang: 'en', device: 'own', needs: 'Hearing support', x: 660, y: 440 },
      { id: 'anna', age: 34, name: 'Anna', surname: 'Schmid', role: 'adult', flight: 'LH908', lang: 'de', device: 'clip', battery: 66, family: 'Schmid family', x: 300, y: 362 },
      { id: 'lea', age: 6, name: 'Lea', surname: 'Schmid', role: 'child', flight: 'LH908', lang: 'de', device: 'clip', battery: 80, family: 'Schmid family', guardian: 'anna', x: 312, y: 370 },
      { id: 'emily', age: 40, name: 'Emily', surname: 'Brown', role: 'adult', flight: 'OS455', lang: 'en', device: 'clip', battery: 54, family: 'Brown family', x: 520, y: 380 },
      { id: 'tom', age: 8, name: 'Tom', surname: 'Brown', role: 'child', flight: 'OS455', lang: 'en', device: 'clip', battery: 73, family: 'Brown family', guardian: 'emily', x: 532, y: 388 },
      { id: 'paola', age: 37, name: 'Paola', surname: 'Ricci', role: 'adult', flight: 'AZ133', lang: 'it', device: 'own', family: 'Ricci family', x: 640, y: 446 },
      { id: 'giulia', age: 5, name: 'Giulia', surname: 'Ricci', role: 'child', flight: 'AZ133', lang: 'it', device: 'clip', battery: 88, family: 'Ricci family', guardian: 'paola', x: 652, y: 452 },
      { id: 'aiko', age: 39, name: 'Aiko', surname: 'Mori', role: 'adult', flight: 'NH206', lang: 'ja', device: 'clip', battery: 61, family: 'Mori family', x: 880, y: 440 },
      { id: 'kenji', age: 9, name: 'Kenji', surname: 'Mori', role: 'child', flight: 'NH206', lang: 'ja', device: 'clip', battery: 69, family: 'Mori family', guardian: 'aiko', x: 868, y: 448 },
      { id: 'lucia', age: 22, name: 'Lucía', surname: 'Fernández', role: 'adult', flight: 'IB3121', lang: 'es', device: 'clip', battery: 47, x: 478, y: 130 },
    ],
  };
  world.pax.push(...crowd(world.flights));
  return world;
}

// ── wayfinding ─────────────────────────────────────────────────────
export const gateOf = (id: string) => GATES.find((g) => g.id === id)!;

/** route through the building; returns svg points and minutes on foot */
export function routeTo(p: { x: number; y: number }, gateId: string) {
  const g = gateOf(gateId);
  let pts: [number, number][];
  if (g.pier) {
    const pier = PIERS.find((q) => q.id === g.pier)!;
    pts = pathBetween(p, { x: pier.cx, y: g.y });
    pts.push([g.x, g.y]);
  } else if (g.side === 'right') {
    pts = pathBetween(p, { x: g.x - 20, y: CY });
    pts.push([g.x - 20, g.y], [g.x, g.y]);
  } else {
    pts = pathBetween(p, { x: g.x, y: CY });
    pts.push([g.x, g.y]);
  }
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
  return { pts, minutes: Math.max(1, Math.round((len * M_PER_UNIT) / WALK_M_PER_MIN)) };
}

/** where somebody is, in words an operator would use */
export function zoneOf(p: { x: number; y: number }) {
  for (const g of GATES) if (Math.hypot(p.x - g.x, p.y - g.y) < 52) return `Gate ${g.id}`;
  for (const pl of PLACES) {
    if (p.x > pl.x - 10 && p.x < pl.x + pl.w + 10 && p.y > pl.y - 8 && p.y < pl.y + pl.h + 8) return pl.name;
  }
  const pier = pierAt(p);
  if (pier) return `Pier ${pier.id}`;
  if (p.y > HALL.y1) return 'Security';
  return 'Concourse';
}
export const inZone = (w: World, place: string) => w.pax.filter((p) => zoneOf(p) === place);
export const minutesToGate = (w: World, p: CPax) => routeTo(p, w.flights.find((f) => f.id === p.flight)!.gate).minutes;
export const atGate = (w: World, p: CPax) => minutesToGate(w, p) <= 1;

export function nearestPlace(p: { x: number; y: number }) {
  let best = PLACES[0];
  let bd = Infinity;
  for (const pl of PLACES) {
    const d = Math.hypot(p.x - (pl.x + pl.w / 2), p.y - (pl.y + pl.h / 2));
    if (d < bd) {
      bd = d;
      best = pl;
    }
  }
  return best.say;
}

// ── extra message templates ────────────────────────────────────────
type V = { name: string; city: string; gate: string; walk: number };
const FINAL: Record<Lang, (v: V) => string> = {
  en: (v) => `${v.name}, this is the final call for your flight to ${v.city}. Please go to gate ${v.gate} now.`,
  de: (v) => `${v.name}, das ist der letzte Aufruf für deinen Flug nach ${v.city}. Bitte geh jetzt zu Gate ${v.gate}.`,
  it: (v) => `${v.name}, questa è l’ultima chiamata per il tuo volo per ${v.city}. Vai subito al gate ${v.gate}.`,
  fr: (v) => `${v.name}, dernier appel pour votre vol pour ${v.city}. Rendez-vous immédiatement porte ${v.gate}.`,
  es: (v) => `${v.name}, última llamada para tu vuelo a ${v.city}. Ve ahora a la puerta ${v.gate}.`,
  ja: (v) => `${v.name}さん、${v.city}行きの最終案内です。今すぐ${v.gate}番ゲートへお越しください。`,
};
const FINAL_CHILD: Record<Lang, (v: V) => string> = {
  en: (v) => `${v.name}, it’s time to go. Walk with Mum to the gate now.`,
  de: (v) => `${v.name}, es geht los. Geh jetzt mit Mama zum Gate.`,
  it: (v) => `${v.name}, si parte. Vai al gate con la mamma.`,
  fr: (v) => `${v.name}, on y va. Va à la porte avec maman.`,
  es: (v) => `${v.name}, nos vamos. Ve a la puerta con mamá.`,
  ja: (v) => `${v.name}くん、出発だよ。ママといっしょにゲートへ行こう。`,
};
const EVAC: Record<Lang, (v: V) => string> = {
  en: (v) => `${v.name}, this is an emergency. Please leave the terminal calmly through the nearest exit. I’ll guide you.`,
  de: (v) => `${v.name}, dies ist ein Notfall. Bitte verlasse das Terminal ruhig über den nächsten Ausgang. Ich führe dich.`,
  it: (v) => `${v.name}, questa è un’emergenza. Lascia il terminal con calma dall’uscita più vicina. Ti guido io.`,
  fr: (v) => `${v.name}, ceci est une urgence. Quittez le terminal calmement par la sortie la plus proche. Je vous guide.`,
  es: (v) => `${v.name}, esto es una emergencia. Sal de la terminal con calma por la salida más cercana. Yo te guío.`,
  ja: (v) => `${v.name}さん、緊急事態です。最寄りの出口から落ち着いて避難してください。ご案内します。`,
};
const LEAVE: Record<Lang, (v: V) => string> = {
  en: (v) => `${v.name}, time to head to gate ${v.gate}. It’s about ${v.walk} minutes on foot. I’ll guide you.`,
  de: (v) => `${v.name}, Zeit, zu Gate ${v.gate} zu gehen. Es sind etwa ${v.walk} Minuten zu Fuß. Ich führe dich.`,
  it: (v) => `${v.name}, è ora di andare al gate ${v.gate}. Sono circa ${v.walk} minuti a piedi. Ti guido io.`,
  fr: (v) => `${v.name}, il est temps d’aller porte ${v.gate}. Environ ${v.walk} minutes à pied. Je vous guide.`,
  es: (v) => `${v.name}, es hora de ir a la puerta ${v.gate}. Son unos ${v.walk} minutos a pie. Yo te guío.`,
  ja: (v) => `${v.name}さん、${v.gate}番ゲートへ向かう時間です。歩いて約${v.walk}分です。ご案内します。`,
};

// ── helpers ────────────────────────────────────────────────────────
const now = () => new Date().toLocaleTimeString('en-GB', { hour12: false });
let seq = 0;

const flightOf = (w: World, id: string) => w.flights.find((f) => f.id === id)!;
const onFlight = (w: World, id: string) => w.pax.filter((p) => p.flight === id);

/** the shared templates expect the pitch site's passenger / flight shape */
function say(kind: 'gate' | 'boarding' | 'delay' | 'recover', p: CPax, f: CFlight, min = f.delay) {
  const walk = p.walk ?? routeTo(p, f.gate).minutes;
  return render(kind, { ...p, walk } as unknown as Passenger, f as unknown as Flight, min);
}
const v = (p: CPax, f: CFlight): V => ({ name: p.name, city: CITY[f.city]?.[p.lang] ?? f.city, gate: f.gate, walk: p.walk ?? routeTo(p, f.gate).minutes });

function item(w: World, part: Omit<Item, 'id' | 'time' | 'total'>): Item {
  return { ...part, id: ++seq, time: now(), total: w.pax.length };
}

export type FlightEvent = 'gate_change' | 'delay' | 'boarding' | 'final_call';

// ── 1. the flight system (AODB) ────────────────────────────────────
export function fromFlightSystem(world: World, flightId: string, event: FlightEvent, toGate?: string): { world: World; item: Item } {
  const w: World = structuredClone(world);
  const f = flightOf(w, flightId);
  const to = onFlight(w, f.id);
  const rule = `journey.flight = ${f.code}`;

  if (event === 'gate_change') {
    const from = f.gate;
    const cycle = GATE_CYCLE[f.id as keyof typeof GATE_CYCLE];
    const taken = (g: string) => w.flights.some((o) => o.gate === g);
    if (toGate && gateOf(toGate)) f.gate = toGate;
    else if (cycle) f.gate = cycle[(cycle.indexOf(f.gate) + 1) % cycle.length];
    else f.gate = GATES.map((g) => g.id).find((g) => !taken(g) && !Object.values(GATE_CYCLE).flat().includes(g)) ?? f.gate;
    return {
      world: w,
      item: item(w, {
        source: 'aodb',
        kind: 'gate_change',
        flight: f.id,
        title: `Gate change · ${f.code} · ${from} → ${f.gate}`,
        original: `Attention please. Flight ${f.code} to ${f.city}: gate change. This flight now departs from gate ${f.gate}.`,
        rule,
        audience: 'targeted',
        deliveries: to.map((p) => ({ to: p.id, lang: p.lang, text: say('gate', p, f) })),
      }),
    };
  }
  if (event === 'delay') {
    const step = DELAY_STEPS.findIndex((_, i) => DELAY_STEPS.slice(0, i + 1).reduce((a, b) => a + b, 0) > f.delay);
    if (step === -1) {
      f.delay = 0;
      f.status = 'On time';
      return {
        world: w,
        item: item(w, {
          source: 'aodb',
          title: `Back on time · ${f.code}`,
          original: `Flight ${f.code} to ${f.city}: boarding time is back to ${boardingTime(f as unknown as Flight)}.`,
          rule,
          audience: 'targeted',
          deliveries: to.map((p) => ({ to: p.id, lang: p.lang, text: say('recover', p, f) })),
        }),
      };
    }
    const add = DELAY_STEPS[step];
    f.delay += add;
    f.status = 'Delayed';
    return {
      world: w,
      item: item(w, {
        source: 'aodb',
        title: `Delay · ${f.code} · +${add} min`,
        original: `Flight ${f.code} to ${f.city} is delayed by ${add} minutes. New boarding time ${boardingTime(f as unknown as Flight)}.`,
        rule,
        audience: 'targeted',
        deliveries: to.map((p) => ({ to: p.id, lang: p.lang, text: say('delay', p, f, add) })),
      }),
    };
  }
  if (event === 'boarding') {
    f.status = 'Boarding';
    return {
      world: w,
      item: item(w, {
        source: 'aodb',
        kind: 'boarding',
        flight: f.id,
        title: `Boarding · ${f.code} · gate ${f.gate}`,
        original: `Flight ${f.code} to ${f.city} is now boarding at gate ${f.gate}.`,
        rule,
        audience: 'targeted',
        deliveries: to.map((p) => ({ to: p.id, lang: p.lang, text: say('boarding', p, f) })),
      }),
    };
  }
  f.status = 'Final call';
  return {
    world: w,
    item: item(w, {
      source: 'aodb',
      kind: 'final_call',
      flight: f.id,
      title: `Final call · ${f.code}`,
      original: `This is the final call for flight ${f.code} to ${f.city}. Please proceed immediately to gate ${f.gate}.`,
      rule,
      audience: 'targeted',
      deliveries: to.map((p) => ({ to: p.id, lang: p.lang, text: (p.role === 'child' ? FINAL_CHILD : FINAL)[p.lang](v(p, f)) })),
    }),
  };
}

// ── 2. the gate microphone (free text) ─────────────────────────────
/** Reads an announcement the way it would be spoken into the PA and decides whom it concerns. */
export type Audience =
  | { kind: 'auto' }
  | { kind: 'all' }
  | { kind: 'flight'; id: string }
  | { kind: 'assist' }
  | { kind: 'zone'; place: string };

export function fromMicrophone(world: World, raw: string, audience: Audience = { kind: 'auto' }): { world: World; item: Item } {
  const text = raw.trim();
  const upper = text.toUpperCase();

  // the operator picked the audience by hand: relay word for word to exactly that group
  if (audience.kind !== 'auto') {
    const to =
      audience.kind === 'all'
        ? world.pax
        : audience.kind === 'flight'
          ? onFlight(world, audience.id)
          : audience.kind === 'assist'
            ? world.pax.filter((p) => p.needs)
            : inZone(world, audience.place);
    const label =
      audience.kind === 'all'
        ? 'everyone'
        : audience.kind === 'flight'
          ? flightOf(world, audience.id).code
          : audience.kind === 'assist'
            ? 'assistance passengers'
            : `near ${audience.place}`;
    return {
      world,
      item: item(world, {
        source: 'mic',
        title: `Relayed · ${label}`,
        original: text,
        rule: `audience = ${label} (set by operator)`,
        audience: audience.kind === 'all' ? 'all' : 'targeted',
        deliveries: to.map((p) => ({ to: p.id, lang: 'en' as Lang, text: audience.kind === 'all' ? text : `${p.name}, ${text.charAt(0).toLowerCase()}${text.slice(1)}` })),
      }),
    };
  }

  // emergencies concern everybody — and still arrive in everyone's own language
  if (/EMERGENCY|EVACUAT|NOTFALL|EVAKUIER/.test(upper)) {
    return {
      world,
      item: item(world, {
        source: 'mic',
        kind: 'emergency',
        title: 'Emergency · all devices',
        original: text,
        rule: 'emergency → everyone',
        audience: 'all',
        deliveries: world.pax.map((p) => ({ to: p.id, lang: p.lang, text: EVAC[p.lang](v(p, flightOf(world, p.flight))) })),
      }),
    };
  }

  const flight = world.flights.find((f) => upper.replace(/\s+/g, '').includes(f.id));
  const gateMatch = upper.match(/\b(?:GATE|FLUGSTEIG)\s+([A-E]\s?\d{2})\b/);
  const gate = gateMatch ? gateMatch[1].replace(/\s/g, '') : undefined;

  if (flight) {
    // understood events are handed to the same pipeline as the flight system
    if (gate && gate !== flight.gate && gateOf(gate) && /CHANGE|MOVED|NEW GATE|NOW DEPART|VERLEGT/.test(upper)) {
      const r = fromFlightSystem(world, flight.id, 'gate_change', gate);
      return { world: r.world, item: { ...r.item, source: 'mic', original: text } };
    }
    if (/FINAL CALL|LAST CALL|LETZTER AUFRUF/.test(upper)) {
      const r = fromFlightSystem(world, flight.id, 'final_call');
      return { world: r.world, item: { ...r.item, source: 'mic', original: text } };
    }
    if (/BOARDING/.test(upper) && !/DELAY/.test(upper)) {
      const r = fromFlightSystem(world, flight.id, 'boarding');
      return { world: r.world, item: { ...r.item, source: 'mic', original: text } };
    }
    // anything else is relayed word for word, but only to that flight
    return {
      world,
      item: item(world, {
        source: 'mic',
        title: `Relayed · ${flight.code}`,
        original: text,
        rule: `journey.flight = ${flight.code}`,
        audience: 'targeted',
        deliveries: onFlight(world, flight.id).map((p) => ({ to: p.id, lang: 'en' as Lang, text: `${p.name}, a message for your flight: ${text}` })),
      }),
    };
  }

  if (gate && gateOf(gate)) {
    const there = world.pax.filter((p) => flightOf(world, p.flight).gate === gate);
    return {
      world,
      item: item(world, {
        source: 'mic',
        title: `Relayed · gate ${gate}`,
        original: text,
        rule: `journey.gate = ${gate}`,
        audience: 'targeted',
        deliveries: there.map((p) => ({ to: p.id, lang: 'en' as Lang, text: `${p.name}, a message for gate ${gate}: ${text}` })),
      }),
    };
  }

  // no flight, no gate: a general announcement
  return {
    world,
    item: item(world, {
      source: 'mic',
      title: 'General announcement · all devices',
      original: text,
      rule: 'no flight or gate named → everyone',
      audience: 'all',
      deliveries: world.pax.map((p) => ({ to: p.id, lang: 'en' as Lang, text })),
    }),
  };
}

// ── 3. family proximity ────────────────────────────────────────────
export function fromProximity(world: World, childId: string, reunited: boolean): Item | null {
  const child = world.pax.find((p) => p.id === childId);
  const guardian = child?.guardian ? world.pax.find((p) => p.id === child.guardian) : undefined;
  if (!child || !guardian) return null;
  if (reunited) {
    return item(world, {
      source: 'proximity',
      title: `${child.name} is back in range`,
      original: '— nothing: no loudspeaker announcement needed —',
      rule: `family = ${child.family}`,
      audience: 'targeted',
      deliveries: [{ to: guardian.id, lang: 'en', text: REUNITED.replace('Max', child.name) }],
    });
  }
  return item(world, {
    source: 'proximity',
    title: `${child.name} left the family range`,
    original: `Would the parents of ${child.name} ${child.surname} please come to the information desk.`,
    rule: `family = ${child.family}`,
    audience: 'targeted',
    deliveries: [
      { to: child.id, lang: child.lang, text: WANDER_CHILD[child.lang]({ name: child.name } as never) },
      { to: guardian.id, lang: 'en', text: wanderParent(child.name, nearestPlace(child)) },
    ],
  });
}

// ── 4. wayfinding and settings ─────────────────────────────────────
export function leaveNow(world: World, ids: string | string[]): Item {
  const list = (Array.isArray(ids) ? ids : [ids]).map((id) => world.pax.find((x) => x.id === id)!);
  const first = list[0];
  const f0 = flightOf(world, first.flight);
  return item(world, {
    source: 'wayfinding',
    title: list.length === 1 ? `Leave now · ${first.name} → gate ${f0.gate}` : `Personal call · ${list.length} passengers → gate ${f0.gate}`,
    original:
      list.length === 1
        ? '— nothing: wayfinding is never announced to a whole terminal —'
        : `Would passengers ${list.slice(0, 3).map((p) => `${p.name} ${p.surname}`).join(', ')}${list.length > 3 ? ' and others' : ''} please proceed to gate ${f0.gate} immediately.`,
    rule: list.length === 1 ? `device = ${first.name}` : `on ${f0.code} and not at gate`,
    audience: 'targeted',
    deliveries: list.map((p) => ({ to: p.id, lang: p.lang, text: LEAVE[p.lang](v(p, flightOf(world, p.flight))) })),
  });
}

export function setLanguage(world: World, paxId: string, lang: Lang): { world: World; item: Item } {
  const w: World = structuredClone(world);
  const p = w.pax.find((x) => x.id === paxId)!;
  p.lang = lang;
  return {
    world: w,
    item: item(w, {
      source: 'device',
      title: `Language · ${p.name} → ${lang.toUpperCase()}`,
      original: '— nothing: a personal setting —',
      rule: `device = ${p.name}`,
      audience: 'targeted',
      deliveries: [{ to: p.id, lang, text: LANGUAGE[lang] }],
    }),
  };
}

export { boardingTime };
