import type { Lang } from '../lib/speech';
import { leaveNow, minutesToGate, nearestPlace, zoneOf, type CFlight, type CPax, type Delivery, type World } from './world';

/**
 * What takes work off the airport's staff: the software watches the live
 * data (flight database, where passengers are, their devices) and, when it
 * sees a problem coming, puts a finished announcement on the table.
 * Staff only confirm it.
 *
 * Passengers are simulated, one dot per traveller (SCALE = 1), on the
 * same terminal and crowd the other airport page uses.
 */
export const SCALE = 1;
export const IN_TERMINAL = 1180;
/** the airport clock starts here and runs CLOCK times faster than real time */
export const START = 14 * 60 + 27;
export const CLOCK = 12;
/** how long a gate stays open after boarding has started */
export const GATE_OPEN = 12;
/** passengers whose announcements exist as recorded Aside voice */
export const VOICED = ['matheo', 'sofia', 'max', 'sarah'];

export const hhmm = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(Math.floor(min % 60)).padStart(2, '0')}`;
export const num = (n: number) => n.toLocaleString('en-GB');
/** the head-count a list of simulated passengers stands for */
export const head = (list: (CPax | undefined)[]) => list.reduce((a, p) => a + (p ? (p.crowd ? SCALE : 1) : 0), 0);

export type Suggestion = {
  id: number;
  kind: 'late' | 'missing' | 'assist' | 'crowd' | 'battery';
  level: 'urgent' | 'action' | 'info';
  /** the problem, in one line */
  title: string;
  /** the data behind it */
  why: string;
  /** what the software proposes to do about it */
  plan: string;
  /** what a terminal would have had to do without Aside */
  instead: string;
  to: string[];
  flight?: string;
  zone?: string;
  deliveries: Delivery[];
  at: number;
};

let seq = 0;
const flightOf = (w: World, id: string) => w.flights.find((f) => f.id === id)!;
const walkOf = (w: World, p: CPax) => p.walk ?? minutesToGate(w, p);
const closesIn = (f: CFlight, now: number) => Math.round(f.boarding + f.delay + GATE_OPEN - now);

const ASSIST: Record<Lang, (name: string, gate: string) => string> = {
  en: (n, g) => `${n}, your gate has changed to ${g}. Please stay where you are. Someone from our team is on the way to take you there.`,
  de: (n, g) => `${n}, dein Gate hat sich auf ${g} geändert. Bitte bleib, wo du bist. Jemand aus unserem Team ist auf dem Weg und bringt dich hin.`,
  it: (n, g) => `${n}, il tuo gate è cambiato: ora è il ${g}. Resta dove sei. Una persona del nostro team sta arrivando per accompagnarti.`,
  fr: (n, g) => `${n}, votre porte a changé : c’est maintenant la ${g}. Restez où vous êtes. Un membre de notre équipe vient vous accompagner.`,
  es: (n, g) => `${n}, tu puerta ha cambiado a la ${g}. Quédate donde estás. Alguien de nuestro equipo va de camino para acompañarte.`,
  ja: (n, g) => `${n}さん、搭乗口が${g}番に変わりました。その場でお待ちください。係員がご案内に向かっています。`,
};
const QUEUE: Record<Lang, (name: string, time: string) => string> = {
  en: (n, t) => `${n}, security is busy right now, but you have time: your flight boards at ${t}. The lane on the far right is the shortest.`,
  de: (n, t) => `${n}, an der Sicherheitskontrolle ist gerade viel los, aber du hast Zeit: Dein Flug boardet um ${t}. Die Spur ganz rechts ist die kürzeste.`,
  it: (n, t) => `${n}, ai controlli c’è molta gente, ma hai tempo: l’imbarco è alle ${t}. La corsia più a destra è la più corta.`,
  fr: (n, t) => `${n}, il y a du monde au contrôle, mais vous avez le temps : embarquement à ${t}. La file tout à droite est la plus courte.`,
  es: (n, t) => `${n}, el control está lleno ahora, pero tienes tiempo: tu vuelo embarca a las ${t}. La fila de la derecha es la más corta.`,
  ja: (n, t) => `${n}さん、保安検査場が混雑していますが、時間は十分あります。搭乗開始は${t}です。右端のレーンが最も空いています。`,
};
const BATTERY: Record<Lang, (name: string, place: string) => string> = {
  en: (n, p) => `${n}, your Aside is running low. You can swap it for a full one at the station by the ${p}.`,
  de: (n, p) => `${n}, dein Aside ist fast leer. An der Station beim ${p} kannst du es gegen ein volles tauschen.`,
  it: (n, p) => `${n}, il tuo Aside è quasi scarico. Puoi cambiarlo con uno carico alla stazione vicino a ${p}.`,
  fr: (n, p) => `${n}, votre Aside est presque vide. Vous pouvez l’échanger à la station près de ${p}.`,
  es: (n, p) => `${n}, tu Aside tiene poca batería. Puedes cambiarlo por uno cargado en la estación junto a ${p}.`,
  ja: (n, p) => `${n}さん、Asideの電池が少なくなっています。${p}横のステーションで交換できます。`,
};

/** passengers who will not reach the gate in time unless someone tells them now */
export function lateFor(world: World, f: CFlight, now: number, told: Set<string>): Suggestion | null {
  const left = closesIn(f, now);
  if (left < 0) return null;
  const final = f.status === 'Final call';
  const list = world.pax
    .filter((p) => p.flight === f.id && !told.has(p.id))
    .map((p) => ({ p, walk: walkOf(world, p) }))
    .filter((x) => x.walk >= 3 && (final || x.walk >= left - 5));
  if (!list.length) return null;
  const pax = list.map((x) => x.p);
  const walks = list.map((x) => x.walk);
  const where = [...new Set(pax.map((p) => zoneOf(p)))].slice(0, 3).join(', ');
  const call = leaveNow(world, pax.map((p) => p.id));
  const n = head(pax);
  return {
    id: ++seq,
    kind: final ? 'missing' : 'late',
    level: final || left <= 6 ? 'urgent' : 'action',
    title: final ? `${num(n)} passengers missing at gate ${f.gate}` : `${num(n)} passengers of ${f.code} will be late`,
    why: `Gate ${f.gate} closes in ${Math.max(0, left)} min. They are still ${Math.min(...walks)} to ${Math.max(...walks)} min away (${where}).`,
    plan: 'Tell each of them personally to leave now, with their own walking time and route.',
    instead: call.original.startsWith('—') ? 'Calling names over the loudspeaker, for the whole terminal to hear.' : call.original,
    to: pax.map((p) => p.id),
    flight: f.id,
    deliveries: call.deliveries,
    at: now,
  };
}

/** somebody who needs help and now has to get to a different gate */
export function assistFor(world: World, flightId: string, now: number): Suggestion | null {
  const f = flightOf(world, flightId);
  const pax = world.pax.filter((p) => p.flight === flightId && p.needs && walkOf(world, p) >= 3);
  if (!pax.length) return null;
  const first = pax[0];
  return {
    id: ++seq,
    kind: 'assist',
    level: 'action',
    title: pax.length === 1 ? `${first.name} ${first.surname} needs help to the new gate` : `${pax.length} passengers need help to the new gate`,
    why: pax.map((p) => `${p.name} ${p.surname}: ${p.needs!.toLowerCase()}, ${walkOf(world, p)} min from gate ${f.gate} (${zoneOf(p)}).`).join(' '),
    plan: 'Send the assistance team to where they are, and tell them personally that help is coming.',
    instead: `Would passenger ${first.name} ${first.surname} please contact a member of staff.`,
    to: pax.map((p) => p.id),
    flight: flightId,
    deliveries: pax.map((p) => ({ to: p.id, lang: p.lang, text: ASSIST[p.lang](p.name, f.gate) })),
    at: now,
  };
}

/** a zone that is filling up */
export function crowdAt(world: World, zone: string, normal: number, now: number): Suggestion | null {
  const here = world.pax.filter((p) => zoneOf(p) === zone);
  if (here.length < normal * 1.25) return null;
  const relaxed = here.filter((p) => {
    const f = flightOf(world, p.flight);
    return f.boarding + f.delay - now > 25;
  });
  if (relaxed.length < 3) return null;
  return {
    id: ++seq,
    kind: 'crowd',
    level: 'action',
    title: `${zone} is getting crowded`,
    why: `${num(head(here))} people in the area, ${Math.round((here.length / normal - 1) * 100)} % above normal. ${num(head(relaxed))} of them have more than 25 minutes until boarding.`,
    plan: 'Take the pressure off: tell those with time that they have time, and which lane is shortest.',
    instead: 'A loudspeaker announcement to the whole hall, or staff walking down the queue.',
    to: relaxed.map((p) => p.id),
    zone,
    deliveries: relaxed.map((p) => {
      const f = flightOf(world, p.flight);
      return { to: p.id, lang: p.lang, text: QUEUE[p.lang](p.name, hhmm(f.boarding + f.delay)) };
    }),
    at: now,
  };
}

/** devices that are about to go silent */
export function lowBattery(world: World, now: number): Suggestion | null {
  const pax = world.pax.filter((p) => p.device === 'clip' && (p.battery ?? 100) <= 15);
  if (!pax.length) return null;
  return {
    id: ++seq,
    kind: 'battery',
    level: 'info',
    title: `${num(head(pax))} Aside devices are almost empty`,
    why: 'Below 15 % battery. Once empty, these passengers would stop receiving their announcements.',
    plan: 'Tell each of them where the nearest Aside station is, so they can swap the device.',
    instead: 'Nobody would notice until the passenger misses an announcement.',
    to: pax.map((p) => p.id),
    deliveries: pax.map((p) => ({ to: p.id, lang: p.lang, text: BATTERY[p.lang](p.name, nearestPlace(p)) })),
    at: now,
  };
}

/** questions passengers put to their Aside, answered without the information desk */
export const QUESTIONS = [
  'Where can I get a coffee?',
  'How long to my gate?',
  'Is my flight on time?',
  'Where is the nearest toilet?',
  'Can I still go to duty free?',
  'Which gate is my flight?',
  'Where can I charge my phone?',
  'Is there a play area?',
  'When does boarding start?',
  'Where is the lounge?',
];
