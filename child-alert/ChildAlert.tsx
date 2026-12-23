// OWNER: Marcel — Feature 2: Child alert tab for the Airport link console.
// Built so a stranger (the jury) can try it in 10 seconds: one status, four numbered steps,
// a reset that always works, and "Play automatically" that runs the whole story by itself with voices.
import { useEffect, useRef, useState } from 'react';
import { stopSpeaking } from '../lib/voice';
import { PLACES, RANGE, childAlertNo, initialWorld, nearestPlace, type CPax, type World } from './world';
import { CHILD, LANGS, bcpOf, getLang, setLang, useLang, voiceFor, type CaLang } from './ca-i18n';
import './childalert.css';

const M_PER_UNIT = 1.3; // same scale as world.ts
// The 4-step "Try it" panel (auto demo, steps, Start again) is kept here but hidden, as asked. Set true to bring it back.
const SHOW_TRY_IT = false;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const round = (n: number) => Math.round(n * 10) / 10;
const hypot = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

// THE rule. The tab shows RULE_SOURCE, which is this exact code, so what you read is what runs.
const ALERT_M = 80;
const metresApart = (child: { x: number; y: number }, guardian: { x: number; y: number }) => Math.hypot(child.x - guardian.x, child.y - guardian.y) * 1.3;
const tooFar = (child: { x: number; y: number }, guardian: { x: number; y: number }) => metresApart(child, guardian) > ALERT_M;
const RULE_SOURCE = `const metres = Math.hypot(child.x - guardian.x, child.y - guardian.y) * 1.3;
if (metres > ${ALERT_M}) {
  alert(child);     // personal message in the child's ear
  alert(guardian);  // and one to the parent
}`;

const PLACE_NAME: Record<CaLang, Record<string, string>> = {
  en: {},
  de: { 'coffee bar': 'die Kaffeebar', lounge: 'die Lounge', bookshop: 'die Buchhandlung', 'duty free shop': 'den Duty-Free-Shop', 'play area': 'den Spielbereich' },
  pt: { 'coffee bar': 'o café', lounge: 'o lounge', bookshop: 'a livraria', 'duty free shop': 'o duty free', 'play area': 'a zona de brincar' },
  es: { 'coffee bar': 'la cafetería', lounge: 'la sala VIP', bookshop: 'la librería', 'duty free shop': 'el duty free', 'play area': 'la zona infantil' },
  fr: { 'coffee bar': 'le café', lounge: 'le salon', bookshop: 'la librairie', 'duty free shop': 'le duty free', 'play area': "l'aire de jeux" },
  it: { 'coffee bar': 'il bar', lounge: 'la lounge', bookshop: 'la libreria', 'duty free shop': 'il duty free', 'play area': "l'area giochi" },
  ja: { 'coffee bar': 'コーヒーバー', lounge: 'ラウンジ', bookshop: '書店', 'duty free shop': '免税店', 'play area': 'キッズエリア' },
};
// labels for the alert list and the map button
// the rule, written like maths: no names, only Y (child) and X (parent)
const RULE: Record<CaLang, string> = {
  en: 'one rule, the same for every family',
  de: 'eine Regel, gleich für jede Familie',
  pt: 'uma regra, igual para todas as famílias',
  es: 'una regla, igual para todas las familias',
  fr: 'une règle, la même pour chaque famille',
  it: 'una regola, uguale per ogni famiglia',
  ja: 'すべての家族に同じルール',
};
const SENT: Record<CaLang, string> = { en: 'alert sent', de: 'Alarm gesendet', pt: 'alerta enviado', es: 'alerta enviada', fr: 'alerte envoyée', it: 'avviso inviato', ja: '警告送信済み' };
const yId = (childId: string) => `child_${childAlertNo(childId)}`;
const xId = (childId: string) => `guardian_${childAlertNo(childId)}`;

const LIST: Record<CaLang, { title: string; none: string; map: string; more: string; from: (g: string) => string; near: (p: string) => string; sorted: string }> = {
  en: { title: 'Active child alerts', none: 'No active alerts. Every child is with their family.', map: 'View on map', more: 'More children wander off', from: (g) => `from ${g}`, near: (p) => `near the ${p}`, sorted: 'furthest from the parent first' },
  de: { title: 'Aktive Kinder-Alarme', none: 'Keine aktiven Alarme. Alle Kinder sind bei ihrer Familie.', map: 'Auf der Karte zeigen', more: 'Weitere Kinder laufen weg', from: (g) => `von ${g}`, near: (p) => `bei ${PLACE_NAME.de[p] ?? p}`, sorted: 'am weitesten entfernt zuerst' },
  pt: { title: 'Alertas de criança ativos', none: 'Sem alertas ativos. Todas as crianças estão com a família.', map: 'Ver no mapa', more: 'Mais crianças afastam-se', from: (g) => `de ${g}`, near: (p) => `perto de ${PLACE_NAME.pt[p] ?? p}`, sorted: 'mais longe do pai ou mãe primeiro' },
  es: { title: 'Alertas de niños activas', none: 'No hay alertas activas. Todos los niños están con su familia.', map: 'Ver en el mapa', more: 'Más niños se alejan', from: (g) => `de ${g}`, near: (p) => `cerca de ${PLACE_NAME.es[p] ?? p}`, sorted: 'el más lejano primero' },
  fr: { title: 'Alertes enfants actives', none: 'Aucune alerte. Tous les enfants sont avec leur famille.', map: 'Voir sur la carte', more: "D'autres enfants s'éloignent", from: (g) => `de ${g}`, near: (p) => `près de ${PLACE_NAME.fr[p] ?? p}`, sorted: 'le plus éloigné en premier' },
  it: { title: 'Allarmi bambini attivi', none: 'Nessun allarme attivo. Tutti i bambini sono con la famiglia.', map: 'Vedi sulla mappa', more: 'Altri bambini si allontanano', from: (g) => `da ${g}`, near: (p) => `vicino a ${PLACE_NAME.it[p] ?? p}`, sorted: 'il più lontano per primo' },
  ja: { title: '有効な子ども警告', none: '警告はありません。全員が家族と一緒です。', map: '地図で見る', more: 'ほかの子どもも離れる', from: (g) => `${g}から`, near: (p) => `${PLACE_NAME.ja[p] ?? p}の近く`, sorted: '保護者から遠い順' },
};

type Row = { id: string; child: string; age: number; parent: string; near: string; lang: string; clip: boolean; m: number; live?: boolean };

const placeIn = (l: CaLang, say: string) => (l === 'en' ? `the ${say}` : PLACE_NAME[l][say] ?? say);

// where the child runs off to: a real place, clearly beyond the family range
function wanderSpot(guardian: { x: number; y: number }) {
  const spots = PLACES.map((p) => ({ say: p.say, point: { x: p.x + p.w / 2, y: p.y + p.h / 2 } }))
    .map((s) => ({ ...s, d: hypot(s.point, guardian) }))
    .sort((a, b) => a.d - b.d);
  const near = spots.find((s) => s.d > RANGE * 1.3 && s.d < RANGE * 3);
  if (near) return near;
  // no place at a believable distance: run towards the nearest one and stop a little past the range
  const t = spots[0];
  if (!t) return { say: 'play area', point: { x: guardian.x - RANGE * 1.6, y: guardian.y } };
  const k = (RANGE * 1.6) / (t.d || 1);
  return { say: t.say, point: { x: guardian.x + (t.point.x - guardian.x) * k, y: guardian.y + (t.point.y - guardian.y) * k } };
}

const dirOf = (from: { x: number; y: number }, to: { x: number; y: number }) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return {
    horiz: Math.abs(dx) < 30 ? undefined : dx > 0 ? ('right' as const) : ('left' as const),
    vert: dy < -30 ? ('ahead' as const) : dy > 30 ? ('back' as const) : undefined,
  };
};

function say(text: string, lang: CaLang, keep: () => boolean = () => true, rate = 1.25) {
  return new Promise<void>((resolve) => {
    const fallback = 800 + text.length * 50;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setTimeout(resolve, fallback);
      return;
    }
    stopSpeaking();
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = bcpOf(lang);
    u.rate = rate;
    u.voice = voiceFor(lang);
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearInterval(watch);
      clearTimeout(t);
      resolve();
    };
    const t = setTimeout(finish, fallback + 4000);
    const watch = setInterval(() => {
      if (!keep()) {
        window.speechSynthesis.cancel();
        finish();
      }
    }, 200);
    u.onend = finish;
    u.onerror = finish;
    window.speechSynthesis.speak(u);
  });
}

function Step({ n, title, hint, active, done, children }: { n: number; title: string; hint: string; active: boolean; done: boolean; children?: React.ReactNode }) {
  return (
    <li className={`ca-step ${active ? 'is-on' : ''} ${done ? 'is-done' : ''}`}>
      <span className="ca-n">{done ? '✓' : n}</span>
      <div>
        <b>{title}</b>
        <span>{hint}</span>
        {children && <div className="ca-act">{children}</div>}
      </div>
    </li>
  );
}

function Heard({ who, text, lang, time, label }: { who: string; text: string; lang: CaLang; time: string; label: string }) {
  return (
    <div className="ca-heard">
      <div>
        <span>
          {label} · {time}
        </span>
        <button className="pl" onClick={() => void say(text, lang)} title="Listen">
          ▶
        </button>
      </div>
      <p lang={lang}>“{text}”</p>
    </div>
  );
}

const HOME = (() => {
  const w = initialWorld();
  return Object.fromEntries(w.pax.filter((p) => !p.crowd).map((p) => [p.id, { x: p.x, y: p.y }])) as Record<string, { x: number; y: number }>;
})();

/** which alert the operator asked to see on the console's one map */
export type CaFocus = { id: string; live: boolean; child: string; parent: string; m: number; near: string; seed: number };

/** drawn inside the console map: the child in red, the parent, the link between them and the distance */
export function ChildFocus({ focus, world, onClear }: { focus: CaFocus; world: World; onClear: () => void }) {
  const c = world.pax.find((p) => p.id === focus.id);
  const g = c && world.pax.find((p) => p.id === c.guardian);
  if (!c || !g) return null;
  const m = Math.round((hypot(c, g) * M_PER_UNIT) / 5) * 5;
  const mid = { x: (c.x + g.x) / 2, y: (c.y + g.y) / 2 };
  const label = `distance(${focus.child}, ${focus.parent}) = ${m} m > ${Math.round(RANGE * M_PER_UNIT)} m`;
  return (
    <g className="ca-focus" onClick={onClear} style={{ cursor: 'pointer' }}>
      <line x1={g.x} y1={g.y} x2={c.x} y2={c.y} stroke="var(--red)" strokeWidth="2" strokeDasharray="6 5" />
      <g transform={`translate(${g.x} ${g.y})`}>
        <circle r="7" fill="var(--wht)" stroke="var(--bg)" strokeWidth="2" />
        <rect x="10" y="-8" width={focus.parent.length * 6.2 + 10} height="14" fill="var(--hd)" />
        <text x="15" y="2.5" fill="var(--wht)" fontSize="10" fontFamily="var(--mono)">
          {focus.parent.toUpperCase()}
        </text>
      </g>
      <g transform={`translate(${c.x} ${c.y})`}>
        <circle className="ca-ring" r="16" fill="none" stroke="var(--red)" strokeWidth="2" />
        <rect x="-6" y="-6" width="12" height="12" transform="rotate(45)" fill="var(--red)" />
      </g>
      <g transform={`translate(${mid.x} ${mid.y - 14})`}>
        <rect x={-(label.length * 3.3) - 6} y="-10" width={label.length * 6.6 + 12} height="16" fill="var(--red)" />
        <text x="0" y="2" textAnchor="middle" fill="var(--bg)" fontSize="10" fontWeight="600" fontFamily="var(--mono)">
          {label}
        </text>
      </g>
    </g>
  );
}

/**
 * Runs the rule for the children on the map, whichever tab is open (Max is already watched by the
 * console's own Family mode). Called once from the console.
 */
export function useChildAlertWatcher(world: World, alertFamily: (childId: string, away: boolean) => void) {
  // on (re)opening the tab, children already away count as alerted, so nothing is sent twice
  const [alerted] = useState(
    () =>
      ({
        current: new Set(
          world.pax
            .filter((c) => c.role === 'child' && c.guardian && !c.crowd && !c.offMap && c.id !== 'max')
            .filter((c) => {
              const g = world.pax.find((p) => p.id === c.guardian);
              return g && tooFar(c, g);
            })
            .map((c) => c.id),
        ),
      }) as { current: Set<string> },
  );
  useEffect(() => {
    for (const c of world.pax) {
      if (c.role !== 'child' || !c.guardian || c.crowd || c.offMap || c.id === 'max') continue;
      const g = world.pax.find((p) => p.id === c.guardian);
      if (!g) continue;
      if (tooFar(c, g) && !alerted.current.has(c.id)) {
        alerted.current.add(c.id);
        alertFamily(c.id, true);
      } else if (alerted.current.has(c.id) && metresApart(c, g) < ALERT_M * 0.88) {
        alerted.current.delete(c.id);
        alertFamily(c.id, false);
      }
    }
  }, [world, alertFamily, alerted]);
}

export function ChildAlert({
  world,
  openMap,
  place,
}: {
  world: World;
  /** switches the console to its one big map */
  openMap: (focus?: CaFocus) => void;
  /** moves a person on the plan; the console runs its own family check on every move */
  place: (id: string, x: number, y: number) => void;
}) {
  const lang = useLang();
  const T = CHILD[lang];
  const [busy, setBusy] = useState<string | null>(null);
  const [guided, setGuided] = useState(false);
  const [auto, setAuto] = useState<string | null>(null);
  const [loop, setLoop] = useState(true);
  const [heardAt, setHeardAt] = useState('');
  const loopRef = useRef(true);
  const alive = useRef(true);
  const autoGen = useRef(0);
  const worldRef = useRef(world);
  useEffect(() => {
    worldRef.current = world;
  }, [world]);
  useEffect(() => {
    alive.current = true;
    const gen = autoGen;
    return () => {
      alive.current = false;
      gen.current++;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const allKids = world.pax.filter((p) => p.role === 'child' && p.guardian && !p.crowd);
  const kids = allKids.filter((p) => !p.offMap); // the ones on the map that the story moves
  const parentOf = (c: CPax) => world.pax.find((p) => p.id === c.guardian);
  // every active alert, furthest from the parent first, live with every move
  const alerts = allKids
    .map((c) => ({ c, g: parentOf(c)!, d: parentOf(c) ? hypot(c, parentOf(c)!) : 0 }))
    .filter((a) => a.g && tooFar(a.c, a.g))
    .sort((a, b) => b.d - a.d);
  const rows: Row[] = [
    ...alerts.map(({ c, g, d: dd }) => ({
      id: c.id, child: yId(c.id), age: c.age, parent: xId(c.id), near: nearestPlace(c),
      lang: c.lang, clip: c.device === 'clip', m: Math.round(metresApart(c, g)), live: !c.offMap,
    })),
  ].sort((a, b) => b.m - a.m);
  const L = LIST[lang];
  const child = kids.find((p) => p.id === 'max') ?? kids[0];
  const guardian = child && world.pax.find((p) => p.id === child.guardian);
  if (!child || !guardian) return <p className="empty">No family is connected right now. Press Reset.</p>;

  const cName = yId(child.id);
  const gName = xId(child.id);
  const d = hypot(child, guardian);
  const far = d > RANGE;
  const metres = Math.round((d * M_PER_UNIT) / 5) * 5;
  const spot = wanderSpot(guardian);
  const stepNow = far ? (guided ? 4 : 2) : 1;
  const finished = !far && guided;
  const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // ---- the story steps (shared by the buttons and the auto demo) ----
  const pos = (id: string) => worldRef.current.pax.find((p) => p.id === id)!;
  const walk = async (id: string, to: { x: number; y: number }, steps: number, ms: number, keep: () => boolean) => {
    const from = { ...pos(id) };
    for (let i = 1; i <= steps; i++) {
      if (!keep()) return;
      const k = i / steps;
      place(id, round(from.x + (to.x - from.x) * k), round(from.y + (to.y - from.y) * k));
      await sleep(ms);
    }
  };
  const wanderOff = async (keep: () => boolean) => {
    setGuided(false);
    await walk(child.id, wanderSpot(pos(guardian.id)).point, 8, 110, keep);
    setHeardAt(now());
  };
  // the other children drift off too, less far than Max, so the list has something to sort
  const othersWander = async (keep: () => boolean) => {
    const others = kids.filter((k) => k.id !== child.id);
    await Promise.all(
      others.map((k, i) => {
        const g = pos(k.guardian!);
        const dir = g.x > 600 ? -1 : 1;
        return walk(k.id, { x: g.x + dir * RANGE * (1.45 - i * 0.2), y: g.y + 8 }, 8, 110, keep);
      }),
    );
  };
  const guideParent = async (keep: () => boolean, voice?: (text: string) => Promise<void>) => {
    const P = CHILD[getLang()];
    const c = pos(child.id);
    const g = pos(guardian.id);
    const m = Math.round((hypot(c, g) * M_PER_UNIT) / 5) * 5;
    setGuided(true);
    if (voice) await voice(P.guide(gName, cName, m, P.dir(dirOf(g, c))));
    await walk(guardian.id, { x: c.x + (g.x > c.x ? 18 : -18), y: c.y - 6 }, 10, 150, keep);
    if (voice && keep()) await voice(P.together(cName, gName));
  };
  const backHome = () => {
    for (const id of worldRef.current.pax.filter((p) => p.family && !p.crowd).map((p) => p.id)) {
      const h = HOME[id];
      if (h) place(id, h.x, h.y);
    }
    setGuided(false);
  };

  const run = async (key: string, fn: () => Promise<void> | void) => {
    if (busy) return;
    setBusy(key);
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  };
  const keepManual = () => alive.current;

  // ---- automatic demo ----
  const stopAuto = () => {
    autoGen.current++;
    setAuto(null);
    setBusy(null);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  };
  const restart = async () => {
    if (auto) {
      stopAuto();
      await sleep(300);
    }
    backHome();
  };
  const playAuto = async () => {
    if (busy) return;
    const gen = ++autoGen.current;
    const keep = () => autoGen.current === gen && alive.current;
    const voice = (text: string) => (keep() ? say(text, getLang(), keep, 1.3) : Promise.resolve());
    setBusy('auto');
    try {
      do {
        const P = () => CHILD[getLang()];
        setAuto(P().isWith(cName, gName));
        backHome();
        await sleep(600);
        if (!keep()) break;
        setAuto(P().a1(cName, placeIn(getLang(), wanderSpot(pos(guardian.id)).say)));
        await Promise.all([wanderOff(keep), othersWander(keep)]);
        await sleep(300);
        if (!keep()) break;
        setAuto(P().a2(cName, gName));
        await voice(P().childFar(cName));
        await sleep(150);
        await voice(P().parentAlert(gName, cName));
        await sleep(200);
        if (!keep()) break;
        setAuto(P().a3(gName, cName));
        await guideParent(keep, voice);
        if (!keep()) break;
        setAuto(`4 · ${P().togetherAgain}`);
        await sleep(1500);
      } while (loopRef.current && keep());
    } finally {
      if (autoGen.current === gen) {
        setAuto(null);
        setBusy(null);
      }
    }
  };

  return (
    <div className={`ws ${SHOW_TRY_IT ? 'ws-2' : ''}`}>
      <div className="col ca">
        <section className="pn">
          <header className="pn-h">
            <span className={`pn-t ${far ? 'c-red' : ''}`}>Child alert</span>
            <button
              className="bt"
              onClick={() => openMap({ id: child.id, live: true, child: cName, parent: gName, m: metres, near: nearestPlace(child), seed: 0 })}
            >
              {L.map} →
            </button>
          </header>
          <div className="pn-b">
            <div className="ca-lang">
              <span>Language</span>
              {LANGS.map((l) => (
                <button key={l.id} className={`bt ${l.id === lang ? 'bt-on' : ''}`} onClick={() => setLang(l.id)}>
                  {l.label}
                </button>
              ))}
            </div>
            <pre className="ca-rule">
              <span className="c-dim">{`// ${RULE[lang]}\n`}</span>
              {RULE_SOURCE}
            </pre>
            <div className={`ca-status ${far ? 'is-far' : ''}`}>
              <em>{far ? T.alert : finished ? T.togetherAgain : T.allGood}</em>
              <b>{far ? T.isFrom(cName, metres, gName) : T.isWith(cName, gName)}</b>
              <span>
                {cName}, {child.age} · {child.device === 'clip' ? 'Aside clip' : 'own earbuds'} — {gName} · alert above{' '}
                {Math.round(RANGE * M_PER_UNIT)} m
              </span>
            </div>
          </div>
        </section>

        <section className="pn grow">
          <header className="pn-h">
            <span className={`pn-t ${rows.length ? 'c-red' : ''}`}>
              {L.title} · {rows.length}
            </span>
            <span className="pn-m">{L.sorted}</span>
          </header>
          <div className="pn-b">
            {rows.length ? (
              <ol className="ca-list">
                {rows.map((x, i) => (
                  <li key={x.id} className={x.live ? 'is-live' : ''}>
                    <span className="ca-rank">{i + 1}</span>
                    <div>
                      <code className="ca-log">
                        metres({x.child}, {x.parent}) = <em>{x.m}</em> &gt; {ALERT_M} → alert({x.child}); alert({x.parent});
                      </code>
                      <span>
                        {x.live ? `${SENT[lang]} ✓✓` : 'simulated'} · {L.near(x.near)} · {x.lang.toUpperCase()}
                      </span>
                    </div>
                    <button className="bt" onClick={() => openMap({ id: x.id, live: !!x.live, child: x.child, parent: x.parent, m: x.m, near: x.near, seed: i + 1 })}>
                      {L.map}
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="empty">{L.none}</p>
            )}
            <div>
              <button className="bt" onClick={() => run('more', () => othersWander(keepManual))} disabled={!!busy || kids.length < 2}>
                {L.more}
              </button>
            </div>
          </div>
        </section>
      </div>

      {SHOW_TRY_IT && (
      <div className="col ca">
        <section className="pn grow">
          <header className="pn-h">
            <span className="pn-t">Try it</span>
            <span className="pn-m">4 steps · about 20 seconds</span>
          </header>
          <div className="pn-b">
            <div className={`ca-auto ${auto ? 'is-on' : ''}`}>
              {auto ? (
                <>
                  <i className="led led-grn" />
                  <span>
                    {T.auto} · {auto}
                  </span>
                  <button className="bt" onClick={stopAuto}>
                    {T.stop}
                  </button>
                </>
              ) : (
                <>
                  <button className="bt bt-on" onClick={playAuto} disabled={!!busy}>
                    ▶ {T.play}
                  </button>
                  <span>{T.playHint}</span>
                  <label>
                    <input
                      type="checkbox"
                      checked={loop}
                      onChange={(e) => {
                        setLoop(e.target.checked);
                        loopRef.current = e.target.checked;
                      }}
                    />{' '}
                    {T.loop}
                  </label>
                </>
              )}
            </div>

            <ol className="ca-steps">
              <Step n={1} title={T.wanders(cName)} hint={T.runsTo(cName, placeIn(lang, spot.say))} active={stepNow === 1} done={far || finished}>
                <button className="bt" onClick={() => run('wander', () => wanderOff(keepManual))} disabled={!!busy || far}>
                  {busy === 'wander' ? T.walking : T.wanders(cName)}
                </button>
              </Step>
              <Step n={2} title={T.see} hint={T.seeHint} active={stepNow === 2} done={(far && guided) || finished}>
                {far ? (
                  <>
                    <Heard who={cName} label={T.heard(cName)} text={T.childFar(cName)} lang={lang} time={heardAt || now()} />
                    <Heard who={gName} label={T.heard(gName)} text={T.parentAlert(gName, cName)} lang={lang} time={heardAt || now()} />
                  </>
                ) : (
                  <span className="c-dim">{T.appears}</span>
                )}
              </Step>
              <Step n={3} title={T.guideTo(gName, cName)} hint={T.guideHint(gName)} active={stepNow === 2} done={finished}>
                <button className="bt" onClick={() => run('guide', () => guideParent(keepManual))} disabled={!!busy || !far}>
                  {busy === 'guide' ? T.onWay(gName) : T.guideTo(gName, cName)}
                </button>
              </Step>
              <Step n={4} title={T.back} hint={T.backHint(cName)} active={stepNow === 4} done={finished}>
                <button
                  className="bt"
                  onClick={() => run('back', () => place(child.id, pos(guardian.id).x + 14, pos(guardian.id).y + 10))}
                  disabled={!!busy || !far}
                >
                  {T.back}
                </button>
              </Step>
            </ol>

            <div className="ca-foot">
              <span>{finished ? T.done(cName, gName) : T.stuck}</span>
              <button className="bt" onClick={() => void restart()}>
                {T.startAgain}
              </button>
            </div>
          </div>
        </section>
      </div>
      )}
    </div>
  );
}
