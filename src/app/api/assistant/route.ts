import { getState, addAnnouncement } from "@/lib/store";
import { distance, direction, walkMinutes, gateOf, firstName } from "@/lib/geo";
import type { Poi } from "@/lib/types";

const KIND_WORDS: [Poi["kind"], RegExp][] = [
  ["coffee", /(coffee|kaffee|café|cafe)/i],
  ["food", /(food|essen|eat|hunger|restaurant|schnitzel)/i],
  ["toilet", /(toilet|wc|klo|toilette|restroom|bathroom)/i],
  ["luggage", /(luggage|gepäck|koffer|locker|abstellen)/i],
  ["pharmacy", /(pharmacy|apotheke|medicine)/i],
  ["kids", /(play|spiel|kinder|kids)/i],
  ["info", /(info|help|hilfe)/i],
  ["lounge", /(lounge)/i],
  ["shop", /(duty|shop|einkauf)/i],
  ["prayer", /(pray|gebet)/i],
];

// POST /api/assistant { passengerId, question } — voice assistant answer based on the airport map (POIs + gates).
export async function POST(req: Request) {
  const { passengerId, question } = (await req.json()) as { passengerId: string; question: string };
  const state = getState();
  const p = state.passengers.find((q) => q.id === passengerId);
  if (!p) return Response.json({ error: "unknown passenger" }, { status: 404 });
  const de = p.language === "de";
  let text: string;

  if (/(gate|flug|flight|boarding|wohin|where do i)/i.test(question)) {
    const gate = gateOf(state, p);
    text = gate
      ? de ? `${firstName(p)}, dein Gate ist ${gate.id}: ${direction(p, gate, "de")}, etwa ${walkMinutes(p, gate)} Minuten zu Fuß.`
           : `${firstName(p)}, your gate is ${gate.id}: ${direction(p, gate, "en")}, about ${walkMinutes(p, gate)} minutes on foot.`
      : de ? "Ich finde dein Gate gerade nicht." : "I can't find your gate right now.";
  } else {
    const kind = KIND_WORDS.find(([, re]) => re.test(question))?.[0];
    const options = state.pois.filter((x) => x.kind === kind).sort((a, b) => distance(p, a) - distance(p, b));
    const poi = options[0];
    text = poi
      ? de ? `Am nächsten ist ${poi.name}: ${direction(p, poi, "de")}, etwa ${walkMinutes(p, poi)} Minute${walkMinutes(p, poi) === 1 ? "" : "n"}.`
           : `The closest is ${poi.name}: ${direction(p, poi, "en")}, about ${walkMinutes(p, poi)} minute${walkMinutes(p, poi) === 1 ? "" : "s"} away.`
      : de ? "Das habe ich leider nicht auf der Flughafenkarte gefunden." : "Sorry, I couldn't find that on the airport map.";
  }
  const ann = addAnnouncement({ passengerId: p.id, kind: "assistant", text, source: question });
  return Response.json(ann);
}
