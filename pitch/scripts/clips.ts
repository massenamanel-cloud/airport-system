// Enumerates every message the prototype can say on the main presentation path.
// node scripts/clips.ts  →  scripts/clips.json  (grouped into TTS batches)
import fs from 'node:fs';
import {
  DELAY_STEPS, GATE_CYCLE, LANGUAGE, PERSONAL_GATE, REUNITED, WANDER_CHILD, initialWorld, render, wanderParent,
} from '../src/lib/routing.ts';

type Clip = { lang: string; text: string };
const clips: Clip[] = [];
const add = (lang: string, text: string) => {
  if (!clips.some((c) => c.text === text)) clips.push({ lang, text });
};

const configs: [string, string][] = [['matheo', 'en'], ['sarah', 'en'], ['max', 'en'], ['sofia', 'it'], ['matheo', 'de']];
for (const [id, lang] of configs) {
  const w = initialWorld();
  const p = { ...(w.passengers as any)[id], lang };
  const f = (w.flights as any)[p.flight];
  for (const gate of GATE_CYCLE[f.id as 'OS455']) {
    const ff = { ...f, gate };
    add(lang, render('gate', p, ff));
    add(lang, render('boarding', p, ff));
  }
  let delay = 0;
  for (const step of DELAY_STEPS) {
    delay += step;
    add(lang, render('delay', p, { ...f, delay }, step));
  }
  add(lang, render('recover', p, { ...f, delay: 0 }));
}
const w = initialWorld();
add('en', WANDER_CHILD.en({ name: 'Max' } as any));
for (const place of ['bookshop', 'coffee bar', 'duty free shop', 'play area', 'lounge']) add('en', wanderParent('Max', place));
add('en', REUNITED);
add('en', PERSONAL_GATE);
for (const [lang, text] of Object.entries(LANGUAGE)) add(lang, text);
void w;

fs.writeFileSync(new URL('./clips.json', import.meta.url), JSON.stringify(clips, null, 1));
const by: Record<string, number> = {};
clips.forEach((c) => (by[c.lang] = (by[c.lang] ?? 0) + 1));
console.log(clips.length, 'clips', by, clips.reduce((a, c) => a + c.text.length, 0), 'chars');
