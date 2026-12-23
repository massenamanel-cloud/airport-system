import type { Lang } from './speech';

/**
 * The routing engine of the prototype.
 * An airport event comes in, the engine works out which connected devices
 * are subscribed to it, and renders one message per recipient — in that
 * person's language and tone. Passenger data is mock data; the logic is real.
 */

export type PassengerId = 'matheo' | 'sofia' | 'max' | 'sarah';
export type FlightId = 'OS455' | 'AZ133';

export type Passenger = {
  id: PassengerId;
  name: string;
  role: 'adult' | 'child';
  flight: FlightId;
  lang: Lang;
  /** family profile this device belongs to */
  family?: string;
  /** for children: the device that is told when they wander */
  guardian?: PassengerId;
  /** mock walking distance to the gate, minutes */
  walk: number;
  note: string;
};

export type Flight = {
  id: FlightId;
  code: string;
  city: string;
  gate: string;
  /** scheduled boarding, minutes since midnight */
  boarding: number;
  delay: number;
  status: 'On time' | 'Boarding' | 'Delayed';
};

export type World = {
  passengers: Record<PassengerId, Passenger>;
  flights: Record<FlightId, Flight>;
};

export type AirportEvent =
  | { type: 'gate_change'; flight: FlightId }
  | { type: 'boarding'; flight: FlightId }
  | { type: 'delay'; flight: FlightId }
  | { type: 'proximity'; child: PassengerId }
  | { type: 'language'; passenger: PassengerId; lang: Lang };

export type Delivery = { to: PassengerId; lang: Lang; text: string };

export type Routed = {
  world: World;
  deliveries: Delivery[];
  /** machine-style line for the log */
  label: string;
  /** why these people */
  rule: string;
};

export const PASSENGER_ORDER: PassengerId[] = ['matheo', 'sofia', 'max', 'sarah'];

export function initialWorld(): World {
  return {
    flights: {
      OS455: { id: 'OS455', code: 'OS 455', city: 'London', gate: 'B12', boarding: 14 * 60 + 35, delay: 0, status: 'On time' },
      AZ133: { id: 'AZ133', code: 'AZ 133', city: 'Rome', gate: 'C04', boarding: 15 * 60 + 10, delay: 0, status: 'On time' },
    },
    passengers: {
      matheo: { id: 'matheo', name: 'Matheo', role: 'adult', flight: 'OS455', lang: 'en', walk: 8, note: 'Travelling alone' },
      sofia: { id: 'sofia', name: 'Sofia', role: 'adult', flight: 'AZ133', lang: 'it', walk: 4, note: 'Travelling alone' },
      max: { id: 'max', name: 'Max', role: 'child', flight: 'AZ133', lang: 'en', family: 'fam-1', guardian: 'sarah', walk: 6, note: 'Child · family profile' },
      sarah: { id: 'sarah', name: 'Sarah', role: 'adult', flight: 'AZ133', lang: 'en', family: 'fam-1', walk: 6, note: 'Max’s mum · family profile' },
    },
  };
}

export const clock = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
export const boardingTime = (f: Flight) => clock(f.boarding + f.delay);

export const CITY: Record<string, Record<Lang, string>> = {
  London: { en: 'London', de: 'London', it: 'Londra', fr: 'Londres', es: 'Londres', ja: 'ロンドン' },
  Rome: { en: 'Rome', de: 'Rom', it: 'Roma', fr: 'Rome', es: 'Roma', ja: 'ローマ' },
  Munich: { en: 'Munich', de: 'München', it: 'Monaco di Baviera', fr: 'Munich', es: 'Múnich', ja: 'ミュンヘン' },
  Paris: { en: 'Paris', de: 'Paris', it: 'Parigi', fr: 'Paris', es: 'París', ja: 'パリ' },
  Tokyo: { en: 'Tokyo', de: 'Tokio', it: 'Tokyo', fr: 'Tokyo', es: 'Tokio', ja: '東京' },
  Madrid: { en: 'Madrid', de: 'Madrid', it: 'Madrid', fr: 'Madrid', es: 'Madrid', ja: 'マドリード' },
};

type Vars = { name: string; city: string; gate: string; time: string; min: number; walk: number; child: string };
type T = Record<Lang, (v: Vars) => string>;

// ── message templates ───────────────────────────────────────────────
const GATE: T = {
  en: (v) => `Hey ${v.name}, your flight to ${v.city} has moved to gate ${v.gate}. I’ll guide you there when it’s time.`,
  de: (v) => `Hallo ${v.name}, dein Flug nach ${v.city} wurde auf Gate ${v.gate} verlegt. Ich führe dich hin, wenn es so weit ist.`,
  it: (v) => `Ciao ${v.name}, il tuo volo per ${v.city} è stato spostato al gate ${v.gate}. Ti guiderò io quando sarà il momento.`,
  fr: (v) => `Bonjour ${v.name}, votre vol pour ${v.city} part désormais de la porte ${v.gate}. Je vous y guiderai le moment venu.`,
  es: (v) => `Hola ${v.name}, tu vuelo a ${v.city} ha cambiado a la puerta ${v.gate}. Te guiaré cuando llegue el momento.`,
  ja: (v) => `${v.name}さん、${v.city}行きの便の搭乗口が${v.gate}に変更されました。時間になりましたらご案内します。`,
};
const GATE_CHILD: T = {
  en: (v) => `Hey ${v.name}, your gate has changed to ${v.gate}. Stay close to Mum, she knows the way.`,
  de: (v) => `Hey ${v.name}, euer Gate ist jetzt ${v.gate}. Bleib bei Mama, sie kennt den Weg.`,
  it: (v) => `Ciao ${v.name}, il vostro gate adesso è ${v.gate}. Resta vicino alla mamma, lei conosce la strada.`,
  fr: (v) => `Coucou ${v.name}, votre porte est maintenant la ${v.gate}. Reste près de maman, elle connaît le chemin.`,
  es: (v) => `Hola ${v.name}, vuestra puerta ahora es la ${v.gate}. Quédate cerca de mamá, ella conoce el camino.`,
  ja: (v) => `${v.name}くん、搭乗口が${v.gate}に変わったよ。ママのそばにいてね。`,
};
const BOARDING: T = {
  en: (v) => `${v.name}, boarding for your flight to ${v.city} has started at gate ${v.gate}. You are about ${v.walk} minutes away on foot.`,
  de: (v) => `${v.name}, das Boarding für deinen Flug nach ${v.city} hat an Gate ${v.gate} begonnen. Du brauchst etwa ${v.walk} Minuten zu Fuß.`,
  it: (v) => `${v.name}, è iniziato l’imbarco del tuo volo per ${v.city} al gate ${v.gate}. Sono circa ${v.walk} minuti a piedi da dove ti trovi.`,
  fr: (v) => `${v.name}, l’embarquement de votre vol pour ${v.city} a commencé porte ${v.gate}. Comptez environ ${v.walk} minutes de marche.`,
  es: (v) => `${v.name}, ha comenzado el embarque de tu vuelo a ${v.city} en la puerta ${v.gate}. Estás a unos ${v.walk} minutos a pie.`,
  ja: (v) => `${v.name}さん、${v.city}行きの搭乗が${v.gate}番ゲートで始まりました。ここから歩いて約${v.walk}分です。`,
};
const BOARDING_CHILD: T = {
  en: (v) => `${v.name}, it is time to board. Hold Mum’s hand, you are going to the plane now.`,
  de: (v) => `${v.name}, es geht los. Nimm Mamas Hand, ihr geht jetzt zum Flugzeug.`,
  it: (v) => `${v.name}, si parte. Dai la mano alla mamma, state andando all’aereo.`,
  fr: (v) => `${v.name}, c’est l’heure. Donne la main à maman, vous allez à l’avion.`,
  es: (v) => `${v.name}, es la hora. Dale la mano a mamá, vais al avión.`,
  ja: (v) => `${v.name}くん、出発の時間だよ。ママと手をつないで飛行機に行こう。`,
};
const DELAY: T = {
  en: (v) => `${v.name}, your flight to ${v.city} is delayed by ${v.min} minutes. New boarding time is ${v.time}. You have time for a coffee.`,
  de: (v) => `${v.name}, dein Flug nach ${v.city} hat ${v.min} Minuten Verspätung. Das Boarding beginnt jetzt um ${v.time} Uhr. Du hast noch Zeit für einen Kaffee.`,
  it: (v) => `${v.name}, il tuo volo per ${v.city} è in ritardo di ${v.min} minuti. Il nuovo imbarco è alle ${v.time}. Hai tempo per un caffè.`,
  fr: (v) => `${v.name}, votre vol pour ${v.city} a ${v.min} minutes de retard. L’embarquement est prévu à ${v.time}. Vous avez le temps de prendre un café.`,
  es: (v) => `${v.name}, tu vuelo a ${v.city} se retrasa ${v.min} minutos. El nuevo embarque es a las ${v.time}. Tienes tiempo para un café.`,
  ja: (v) => `${v.name}さん、${v.city}行きの便は${v.min}分遅れています。新しい搭乗時刻は${v.time}です。`,
};
const DELAY_CHILD: T = {
  en: (v) => `${v.name}, your plane is running a little late. No rush, you can keep playing.`,
  de: (v) => `${v.name}, euer Flugzeug kommt etwas später. Kein Stress, du kannst weiterspielen.`,
  it: (v) => `${v.name}, il vostro aereo è un po’ in ritardo. Niente fretta, puoi continuare a giocare.`,
  fr: (v) => `${v.name}, votre avion a un peu de retard. Pas de panique, tu peux continuer à jouer.`,
  es: (v) => `${v.name}, vuestro avión llega un poco tarde. Sin prisa, puedes seguir jugando.`,
  ja: (v) => `${v.name}くん、飛行機が少し遅れているよ。まだ遊んでいて大丈夫。`,
};
const RECOVER: T = {
  en: (v) => `Good news, ${v.name}. Your flight to ${v.city} has made up time. Boarding is back at ${v.time}.`,
  de: (v) => `Gute Nachrichten, ${v.name}. Dein Flug nach ${v.city} hat die Zeit aufgeholt. Das Boarding ist wieder um ${v.time} Uhr.`,
  it: (v) => `Buone notizie, ${v.name}. Il tuo volo per ${v.city} ha recuperato il ritardo. L’imbarco torna alle ${v.time}.`,
  fr: (v) => `Bonne nouvelle, ${v.name}. Votre vol pour ${v.city} a rattrapé son retard. L’embarquement est de nouveau à ${v.time}.`,
  es: (v) => `Buenas noticias, ${v.name}. Tu vuelo a ${v.city} ha recuperado el retraso. El embarque vuelve a ser a las ${v.time}.`,
  ja: (v) => `${v.name}さん、朗報です。${v.city}行きの便は遅れを取り戻しました。搭乗は${v.time}に戻ります。`,
};
const RECOVER_CHILD: T = {
  en: (v) => `Good news, ${v.name}. Your plane is back on time.`,
  de: (v) => `Gute Nachrichten, ${v.name}. Euer Flugzeug ist wieder pünktlich.`,
  it: (v) => `Buone notizie, ${v.name}. Il vostro aereo è di nuovo in orario.`,
  fr: (v) => `Bonne nouvelle, ${v.name}. Votre avion est de nouveau à l’heure.`,
  es: (v) => `Buenas noticias, ${v.name}. Vuestro avión vuelve a estar en hora.`,
  ja: (v) => `${v.name}くん、いい知らせだよ。飛行機は時間どおりに戻ったよ。`,
};
export const WANDER_CHILD: T = {
  en: (v) => `Hey ${v.name}, you’re getting a little far away. Please stay where you are. Mum is coming.`,
  de: (v) => `Hey ${v.name}, du bist ein bisschen weit weg. Bleib bitte, wo du bist. Mama kommt zu dir.`,
  it: (v) => `Ehi ${v.name}, ti stai allontanando un po’. Resta dove sei, la mamma sta arrivando.`,
  fr: (v) => `Hé ${v.name}, tu t’éloignes un peu. Reste où tu es, maman arrive.`,
  es: (v) => `Oye ${v.name}, te estás alejando un poco. Quédate donde estás, mamá ya viene.`,
  ja: (v) => `${v.name}くん、少し離れすぎているよ。そこで待っていてね。ママがすぐ行くよ。`,
};
const WANDER_PARENT: T = {
  en: (v) => wanderParent(v.child, 'bookshop'),
  de: (v) => `${v.child} hat deinen gewählten Umkreis verlassen. Er ist in der Nähe des Buchladens.`,
  it: (v) => `${v.child} è uscito dal raggio che hai impostato. È vicino alla libreria.`,
  fr: (v) => `${v.child} est sorti de votre périmètre. Il est près de la librairie.`,
  es: (v) => `${v.child} ha salido del radio que elegiste. Está junto a la librería.`,
  ja: (v) => `${v.child}くんが設定した範囲の外に出ました。本屋の近くにいます。`,
};
/** parent notification with the landmark the child is closest to (English) */
export function wanderParent(child: string, place: string) {
  return `${child} has moved outside your selected proximity range. He is near the ${place}.`;
}
export const REUNITED = 'Max is back with you.';
export const PERSONAL_GATE = 'Hey Matheo, your flight to London has moved to Gate B12. Boarding starts in 25 minutes.';
export const LANGUAGE: Record<Lang, string> = {
  en: 'Done. From now on, I will speak English with you.',
  de: 'Alles klar. Ab jetzt spreche ich Deutsch mit dir.',
  it: 'Fatto. D’ora in poi ti parlerò in italiano.',
  fr: 'C’est noté. Désormais, je vous parlerai en français.',
  es: 'Hecho. A partir de ahora te hablaré en español.',
  ja: 'かしこまりました。これからは日本語でご案内します。',
};

// Fixed sequences keep the demo predictable on stage (and let every
// message be pre-rendered with the Aside voice).
export const GATE_CYCLE: Record<FlightId, string[]> = {
  OS455: ['B12', 'A21', 'B18'],
  AZ133: ['C04', 'C11', 'D02'],
};
export const DELAY_STEPS = [20, 30];

const vars = (p: Passenger, f: Flight, extra: Partial<Vars> = {}): Vars => ({
  name: p.name,
  city: CITY[f.city][p.lang],
  gate: f.gate,
  time: boardingTime(f),
  min: f.delay,
  walk: p.walk,
  child: '',
  ...extra,
});

/** every device whose journey includes this flight */
const onFlight = (w: World, flight: FlightId) => PASSENGER_ORDER.map((id) => w.passengers[id]).filter((p) => p.flight === flight);

export type Kind = 'gate' | 'boarding' | 'delay' | 'recover';
const TEMPLATES: Record<Kind, [T, T]> = {
  gate: [GATE, GATE_CHILD],
  boarding: [BOARDING, BOARDING_CHILD],
  delay: [DELAY, DELAY_CHILD],
  recover: [RECOVER, RECOVER_CHILD],
};
/** one message, for one person, in their language and tone */
export function render(kind: Kind, p: Passenger, f: Flight, min = f.delay) {
  return TEMPLATES[kind][p.role === 'child' ? 1 : 0][p.lang](vars(p, f, { min }));
}

export function route(world: World, event: AirportEvent): Routed {
  const w: World = structuredClone(world);

  switch (event.type) {
    case 'gate_change': {
      const f = w.flights[event.flight];
      const cycle = GATE_CYCLE[f.id];
      const from = f.gate;
      f.gate = cycle[(cycle.indexOf(f.gate) + 1) % cycle.length];
      const to = onFlight(w, f.id);
      return {
        world: w,
        label: `GATE_CHANGE  ${f.code}  ${from} → ${f.gate}`,
        rule: `journey.flight = ${f.code}`,
        deliveries: to.map((p) => ({ to: p.id, lang: p.lang, text: render('gate', p, f) })),
      };
    }
    case 'boarding': {
      const f = w.flights[event.flight];
      f.status = 'Boarding';
      const to = onFlight(w, f.id);
      return {
        world: w,
        label: `BOARDING_OPEN  ${f.code}  gate ${f.gate}`,
        rule: `journey.flight = ${f.code}`,
        deliveries: to.map((p) => ({ to: p.id, lang: p.lang, text: render('boarding', p, f) })),
      };
    }
    case 'delay': {
      const f = w.flights[event.flight];
      const step = DELAY_STEPS.findIndex((_, i) => DELAY_STEPS.slice(0, i + 1).reduce((a, b) => a + b, 0) > f.delay);
      const to = onFlight(w, f.id);
      if (step === -1) {
        // already as late as it gets: the next update is good news
        f.delay = 0;
        f.status = 'On time';
        return {
          world: w,
          label: `DELAY_RECOVERED  ${f.code}  boarding ${boardingTime(f)}`,
          rule: `journey.flight = ${f.code}`,
          deliveries: to.map((p) => ({ to: p.id, lang: p.lang, text: render('recover', p, f) })),
        };
      }
      const add = DELAY_STEPS[step];
      f.delay += add;
      f.status = 'Delayed';
      return {
        world: w,
        label: `DELAY  ${f.code}  +${add} min → boarding ${boardingTime(f)}`,
        rule: `journey.flight = ${f.code}`,
        deliveries: to.map((p) => ({ to: p.id, lang: p.lang, text: render('delay', p, f, add) })),
      };
    }
    case 'proximity': {
      const child = w.passengers[event.child];
      const deliveries: Delivery[] = [
        { to: child.id, lang: child.lang, text: WANDER_CHILD[child.lang](vars(child, w.flights[child.flight])) },
      ];
      if (child.guardian) {
        const g = w.passengers[child.guardian];
        deliveries.push({ to: g.id, lang: g.lang, text: WANDER_PARENT[g.lang](vars(g, w.flights[g.flight], { child: child.name })) });
      }
      return {
        world: w,
        label: `PROXIMITY  ${child.name}  outside range`,
        rule: `family = ${child.family}`,
        deliveries,
      };
    }
    case 'language': {
      const p = w.passengers[event.passenger];
      p.lang = event.lang;
      return {
        world: w,
        label: `LANGUAGE  ${p.name}  → ${event.lang.toUpperCase()}`,
        rule: `device = ${p.name}`,
        deliveries: [{ to: p.id, lang: p.lang, text: LANGUAGE[p.lang] }],
      };
    }
  }
}
