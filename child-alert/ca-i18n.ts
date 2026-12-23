// OWNER: Marcel — languages for the Child alert tab. Hand-written phrase tables, no live translation.
// Own Lang type on purpose: it adds Portuguese, which ../lib/speech does not have.
import { useSyncExternalStore } from "react";

export type CaLang = "en" | "de" | "pt" | "es" | "fr" | "it" | "ja";
export const LANGS: { id: CaLang; label: string; bcp: string }[] = [
  { id: "en", label: "EN", bcp: "en-GB" },
  { id: "de", label: "DE", bcp: "de-DE" },
  { id: "pt", label: "PT", bcp: "pt-PT" },
  { id: "es", label: "ES", bcp: "es-ES" },
  { id: "fr", label: "FR", bcp: "fr-FR" },
  { id: "it", label: "IT", bcp: "it-IT" },
  { id: "ja", label: "JA", bcp: "ja-JP" },
];
export const bcpOf = (l: CaLang) => LANGS.find((x) => x.id === l)!.bcp;

// ---- one shared language for the whole demo, remembered in the browser ----
const KEY = "aside.childalert.lang";
let current: CaLang = "en";
const subs = new Set<() => void>();
if (typeof window !== "undefined") {
  const saved = window.localStorage.getItem(KEY) as CaLang | null;
  if (saved && LANGS.some((l) => l.id === saved)) current = saved;
}
export const getLang = () => current;
export function setLang(l: CaLang) {
  current = l;
  try { window.localStorage.setItem(KEY, l); } catch { /* private mode */ }
  subs.forEach((f) => f());
}
export function useLang() {
  return useSyncExternalStore(
    (f) => { subs.add(f); return () => { subs.delete(f); }; },
    () => current,
    () => "en" as CaLang,
  );
}

// ---- best browser voice for a language ----
export function voiceFor(l: CaLang) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const bcp = bcpOf(l);
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang === bcp && /premium|enhanced|natural|google/i.test(v.name))
    ?? voices.find((v) => v.lang === bcp)
    ?? voices.find((v) => v.lang.replace("_", "-").startsWith(l))
    ?? null;
}

// ---- child alert phrases ----
type Dir = { vert?: "ahead" | "back"; horiz?: "left" | "right" };
export type ChildPhrases = {
  dir: (d: Dir) => string;
  childFar: (c: string) => string;
  parentAlert: (g: string, c: string) => string;
  guide: (g: string, c: string, m: number, dir: string) => string;
  together: (c: string, g: string) => string;
  place: (name: string) => string;
  // labels
  intro: string;
  alert: string; togetherAgain: string; allGood: string;
  isFrom: (c: string, m: number, g: string) => string;
  isWith: (c: string, g: string) => string;
  play: string; playHint: string; loop: string; stop: string; auto: string;
  wanders: (c: string) => string; walking: string; runsTo: (c: string, place: string) => string;
  see: string; seeHint: string; waitAlert: string; appears: string;
  guideTo: (g: string, c: string) => string; guideHint: (g: string) => string; onWay: (g: string) => string;
  back: string; backHint: (c: string) => string;
  heard: (who: string) => string; listen: string;
  done: (c: string, g: string) => string; stuck: string; startAgain: string;
  a1: (c: string, place: string) => string; a2: (c: string, g: string) => string; a3: (g: string, c: string) => string;
};

const en: ChildPhrases = {
  dir: ({ vert, horiz }) => [vert === "ahead" ? "straight ahead" : vert === "back" ? "back" : "", horiz && `then ${horiz}`].filter(Boolean).join(", ") || "right here",
  childFar: (c) => `Hey ${c}, you're a bit far from your family. Please stay where you are, someone is coming to get you.`,
  parentAlert: (g, c) => `${g}, ${c} has wandered off a little. I can guide you to them if you like.`,
  guide: (g, c, m, d) => `${g}, ${c} is about ${m} metres away: ${d}. I'll guide you there.`,
  together: (c, g) => `${c}, ${g} is right here with you now.`,
  place: (n) => n,
  intro: "When a child drifts too far from their family, Aside quietly tells the child to stay put and tells the parent where they are.",
  alert: "Alert · too far", togetherAgain: "Together again", allGood: "All good",
  isFrom: (c, m, g) => `${c} is ${m} m from ${g}`, isWith: (c, g) => `${c} is with ${g}`,
  play: "Play automatically", playHint: "The whole story plays by itself, with voices. Or do it by hand below.", loop: "loop", stop: "Stop", auto: "Auto demo",
  wanders: (c) => `${c} wanders off`, walking: "Walking away…", runsTo: (c, p) => `${c} runs to ${p}. You can also drag ${c} on the map.`,
  see: "See what they hear", seeHint: "Only these two ears. Press play to listen.", waitAlert: "Waiting for the alert…", appears: "Appears here after step 1.",
  guideTo: (g, c) => `Guide ${g} to ${c}`, guideHint: (g) => `Aside tells ${g} the way and ${g} walks over.`, onWay: (g) => `${g} is on the way…`,
  back: "Back to family", backHint: (c) => `Or bring ${c} straight back. The alert clears by itself.`,
  heard: (w) => `${w} heard`, listen: "play",
  done: (c, g) => `Done. ${c} and ${g} are together. Press Start again to repeat.`, stuck: "Stuck? Start again resets this family.", startAgain: "Start again",
  a1: (c, p) => `1 · ${c} wanders off to ${p}`, a2: (c, g) => `2 · Only ${c} and ${g} hear it`, a3: (g, c) => `3 · Aside guides ${g} to ${c}`,
};

const de: ChildPhrases = {
  dir: ({ vert, horiz }) => [vert === "ahead" ? "geradeaus" : vert === "back" ? "zurück" : "", horiz && `dann ${horiz === "left" ? "links" : "rechts"}`].filter(Boolean).join(", ") || "direkt hier",
  childFar: (c) => `Hey ${c}, du bist ein bisschen weit weg von deiner Familie. Bleib bitte, wo du bist, gleich holt dich jemand ab.`,
  parentAlert: (g, c) => `${g}, ${c} hat sich etwas entfernt. Ich zeige dir den Weg, wenn du willst.`,
  guide: (g, c, m, d) => `${g}, ${c} ist etwa ${m} Meter entfernt: ${d}. Ich führe dich hin.`,
  together: (c, g) => `${c}, ${g} ist jetzt bei dir.`,
  place: (n) => (n === "Kids play area" ? "den Kinderspielplatz" : n),
  intro: "Wenn sich ein Kind zu weit von der Familie entfernt, sagt Aside dem Kind leise, dass es stehen bleiben soll, und zeigt den Eltern, wo es ist.",
  alert: "Alarm · zu weit", togetherAgain: "Wieder zusammen", allGood: "Alles gut",
  isFrom: (c, m, g) => `${c} ist ${m} m von ${g} entfernt`, isWith: (c, g) => `${c} ist bei ${g}`,
  play: "Automatisch abspielen", playHint: "Die ganze Geschichte läuft von selbst, mit Stimme. Oder unten von Hand.", loop: "Schleife", stop: "Stopp", auto: "Auto-Demo",
  wanders: (c) => `${c} läuft weg`, walking: "Läuft weg…", runsTo: (c, p) => `${c} läuft zu ${p}. Du kannst ${c} auch auf der Karte ziehen.`,
  see: "Was sie hören", seeHint: "Nur diese zwei Ohren. Drück auf Play zum Anhören.", waitAlert: "Warte auf den Alarm…", appears: "Erscheint nach Schritt 1.",
  guideTo: (g, c) => `${g} zu ${c} führen`, guideHint: (g) => `Aside zeigt ${g} den Weg und ${g} geht hin.`, onWay: (g) => `${g} ist unterwegs…`,
  back: "Zurück zur Familie", backHint: (c) => `Oder ${c} direkt zurückbringen. Der Alarm verschwindet von selbst.`,
  heard: (w) => `${w} hörte`, listen: "play",
  done: (c, g) => `Fertig. ${c} und ${g} sind zusammen. Neu starten zum Wiederholen.`, stuck: "Hängt es? Neu starten setzt die Familie zurück.", startAgain: "Neu starten",
  a1: (c, p) => `1 · ${c} läuft zu ${p}`, a2: (c, g) => `2 · Nur ${c} und ${g} hören es`, a3: (g, c) => `3 · Aside führt ${g} zu ${c}`,
};

const pt: ChildPhrases = {
  dir: ({ vert, horiz }) => [vert === "ahead" ? "em frente" : vert === "back" ? "para trás" : "", horiz && `depois à ${horiz === "left" ? "esquerda" : "direita"}`].filter(Boolean).join(", ") || "mesmo aqui",
  childFar: (c) => `Olá ${c}, estás um bocadinho longe da tua família. Fica onde estás, alguém já te vem buscar.`,
  parentAlert: (g, c) => `${g}, ${c} afastou-se um pouco. Se quiseres, levo-te até lá.`,
  guide: (g, c, m, d) => `${g}, ${c} está a cerca de ${m} metros: ${d}. Eu levo-te até lá.`,
  together: (c, g) => `${c}, ${g} já está aqui contigo.`,
  place: (n) => (n === "Kids play area" ? "a zona de brincar" : n),
  intro: "Quando uma criança se afasta demasiado da família, o Aside diz-lhe baixinho para ficar onde está e diz aos pais onde ela está.",
  alert: "Alerta · demasiado longe", togetherAgain: "Juntos outra vez", allGood: "Tudo bem",
  isFrom: (c, m, g) => `${c} está a ${m} m de ${g}`, isWith: (c, g) => `${c} está com ${g}`,
  play: "Reproduzir automaticamente", playHint: "A história corre sozinha, com voz. Ou faz à mão em baixo.", loop: "repetir", stop: "Parar", auto: "Demo automática",
  wanders: (c) => `${c} afasta-se`, walking: "A afastar-se…", runsTo: (c, p) => `${c} corre para ${p}. Também podes arrastar ${c} no mapa.`,
  see: "O que eles ouvem", seeHint: "Só estes dois ouvidos. Carrega em play para ouvir.", waitAlert: "À espera do alerta…", appears: "Aparece aqui depois do passo 1.",
  guideTo: (g, c) => `Guiar ${g} até ${c}`, guideHint: (g) => `O Aside indica o caminho a ${g} e ${g} vai lá.`, onWay: (g) => `${g} vai a caminho…`,
  back: "Voltar à família", backHint: (c) => `Ou traz ${c} logo de volta. O alerta desaparece sozinho.`,
  heard: (w) => `${w} ouviu`, listen: "play",
  done: (c, g) => `Feito. ${c} e ${g} estão juntos. Carrega em Recomeçar para repetir.`, stuck: "Encravou? Recomeçar repõe esta família.", startAgain: "Recomeçar",
  a1: (c, p) => `1 · ${c} vai para ${p}`, a2: (c, g) => `2 · Só ${c} e ${g} ouvem`, a3: (g, c) => `3 · O Aside guia ${g} até ${c}`,
};

const es: ChildPhrases = {
  dir: ({ vert, horiz }) => [vert === "ahead" ? "todo recto" : vert === "back" ? "hacia atrás" : "", horiz && `luego a la ${horiz === "left" ? "izquierda" : "derecha"}`].filter(Boolean).join(", ") || "justo aquí",
  childFar: (c) => `Hola ${c}, estás un poco lejos de tu familia. Quédate donde estás, alguien viene a buscarte.`,
  parentAlert: (g, c) => `${g}, ${c} se ha alejado un poco. Si quieres, te llevo hasta allí.`,
  guide: (g, c, m, d) => `${g}, ${c} está a unos ${m} metros: ${d}. Te llevo hasta allí.`,
  together: (c, g) => `${c}, ${g} ya está aquí contigo.`,
  place: (n) => (n === "Kids play area" ? "la zona infantil" : n),
  intro: "Cuando un niño se aleja demasiado de su familia, Aside le dice en voz baja que se quede quieto y avisa a los padres de dónde está.",
  alert: "Alerta · demasiado lejos", togetherAgain: "Juntos otra vez", allGood: "Todo bien",
  isFrom: (c, m, g) => `${c} está a ${m} m de ${g}`, isWith: (c, g) => `${c} está con ${g}`,
  play: "Reproducir automáticamente", playHint: "Toda la historia se reproduce sola, con voz. O hazlo a mano abajo.", loop: "repetir", stop: "Parar", auto: "Demo automática",
  wanders: (c) => `${c} se aleja`, walking: "Alejándose…", runsTo: (c, p) => `${c} corre hacia ${p}. También puedes arrastrar a ${c} en el mapa.`,
  see: "Lo que oyen", seeHint: "Solo estos dos oídos. Pulsa play para escuchar.", waitAlert: "Esperando la alerta…", appears: "Aparece aquí tras el paso 1.",
  guideTo: (g, c) => `Guiar a ${g} hasta ${c}`, guideHint: (g) => `Aside le indica el camino a ${g} y ${g} va.`, onWay: (g) => `${g} va de camino…`,
  back: "Volver con la familia", backHint: (c) => `O trae a ${c} de vuelta. La alerta desaparece sola.`,
  heard: (w) => `${w} oyó`, listen: "play",
  done: (c, g) => `Listo. ${c} y ${g} están juntos. Pulsa Reiniciar para repetir.`, stuck: "¿Atascado? Reiniciar restablece esta familia.", startAgain: "Reiniciar",
  a1: (c, p) => `1 · ${c} se va a ${p}`, a2: (c, g) => `2 · Solo ${c} y ${g} lo oyen`, a3: (g, c) => `3 · Aside guía a ${g} hasta ${c}`,
};

const fr: ChildPhrases = {
  dir: ({ vert, horiz }) => [vert === "ahead" ? "tout droit" : vert === "back" ? "en arrière" : "", horiz && `puis à ${horiz === "left" ? "gauche" : "droite"}`].filter(Boolean).join(", ") || "juste ici",
  childFar: (c) => `Coucou ${c}, tu es un peu loin de ta famille. Reste où tu es, quelqu'un arrive.`,
  parentAlert: (g, c) => `${g}, ${c} est un peu loin. Je peux vous guider jusque-là.`,
  guide: (g, c, m, d) => `${g}, ${c} est à environ ${m} mètres : ${d}. Je vous y emmène.`,
  together: (c, g) => `${c}, ${g} est là avec toi maintenant.`,
  place: (n) => (n === "Kids play area" ? "l'aire de jeux" : n),
  intro: "Quand un enfant s'éloigne trop de sa famille, Aside lui dit doucement de rester où il est et indique aux parents où il se trouve.",
  alert: "Alerte · trop loin", togetherAgain: "De nouveau ensemble", allGood: "Tout va bien",
  isFrom: (c, m, g) => `${c} est à ${m} m de ${g}`, isWith: (c, g) => `${c} est avec ${g}`,
  play: "Lecture automatique", playHint: "Toute l'histoire se joue seule, avec la voix. Ou à la main ci-dessous.", loop: "boucle", stop: "Arrêter", auto: "Démo auto",
  wanders: (c) => `${c} s'éloigne`, walking: "Il s'éloigne…", runsTo: (c, p) => `${c} court vers ${p}. Vous pouvez aussi déplacer ${c} sur la carte.`,
  see: "Ce qu'ils entendent", seeHint: "Seulement ces deux oreilles. Appuyez sur play pour écouter.", waitAlert: "En attente de l'alerte…", appears: "Apparaît ici après l'étape 1.",
  guideTo: (g, c) => `Guider ${g} vers ${c}`, guideHint: (g) => `Aside indique le chemin à ${g}, qui y va.`, onWay: (g) => `${g} est en route…`,
  back: "Retour à la famille", backHint: (c) => `Ou ramenez ${c} directement. L'alerte disparaît seule.`,
  heard: (w) => `${w} a entendu`, listen: "play",
  done: (c, g) => `Terminé. ${c} et ${g} sont ensemble. Recommencer pour rejouer.`, stuck: "Bloqué ? Recommencer réinitialise la famille.", startAgain: "Recommencer",
  a1: (c, p) => `1 · ${c} part vers ${p}`, a2: (c, g) => `2 · Seuls ${c} et ${g} l'entendent`, a3: (g, c) => `3 · Aside guide ${g} vers ${c}`,
};

const it: ChildPhrases = {
  dir: ({ vert, horiz }) => [vert === "ahead" ? "sempre dritto" : vert === "back" ? "indietro" : "", horiz && `poi a ${horiz === "left" ? "sinistra" : "destra"}`].filter(Boolean).join(", ") || "proprio qui",
  childFar: (c) => `Ciao ${c}, sei un po' lontano dalla tua famiglia. Resta dove sei, qualcuno sta arrivando.`,
  parentAlert: (g, c) => `${g}, ${c} è un po' lontano. Se vuoi ti accompagno fin lì.`,
  guide: (g, c, m, d) => `${g}, ${c} è a circa ${m} metri: ${d}. Ti ci porto io.`,
  together: (c, g) => `${c}, ${g} è qui con te adesso.`,
  place: (n) => (n === "Kids play area" ? "l'area giochi" : n),
  intro: "Quando un bambino si allontana troppo dalla famiglia, Aside gli dice piano di restare fermo e dice ai genitori dove si trova.",
  alert: "Allarme · troppo lontano", togetherAgain: "Di nuovo insieme", allGood: "Tutto bene",
  isFrom: (c, m, g) => `${c} è a ${m} m da ${g}`, isWith: (c, g) => `${c} è con ${g}`,
  play: "Riproduci automaticamente", playHint: "Tutta la storia va da sola, con la voce. Oppure a mano qui sotto.", loop: "ripeti", stop: "Ferma", auto: "Demo automatica",
  wanders: (c) => `${c} si allontana`, walking: "Si allontana…", runsTo: (c, p) => `${c} corre verso ${p}. Puoi anche trascinare ${c} sulla mappa.`,
  see: "Cosa sentono", seeHint: "Solo queste due orecchie. Premi play per ascoltare.", waitAlert: "In attesa dell'allarme…", appears: "Compare qui dopo il passo 1.",
  guideTo: (g, c) => `Guida ${g} da ${c}`, guideHint: (g) => `Aside indica la strada a ${g}, che lo raggiunge.`, onWay: (g) => `${g} sta arrivando…`,
  back: "Torna in famiglia", backHint: (c) => `Oppure riporta subito ${c}. L'allarme sparisce da solo.`,
  heard: (w) => `${w} ha sentito`, listen: "play",
  done: (c, g) => `Fatto. ${c} e ${g} sono insieme. Premi Ricomincia per ripetere.`, stuck: "Bloccato? Ricomincia ripristina la famiglia.", startAgain: "Ricomincia",
  a1: (c, p) => `1 · ${c} va verso ${p}`, a2: (c, g) => `2 · Lo sentono solo ${c} e ${g}`, a3: (g, c) => `3 · Aside guida ${g} da ${c}`,
};

const ja: ChildPhrases = {
  dir: ({ vert, horiz }) => [vert === "ahead" ? "まっすぐ進んで" : vert === "back" ? "後ろに戻って" : "", horiz && `${horiz === "left" ? "左" : "右"}へ`].filter(Boolean).join("、") || "すぐそこ",
  childFar: (c) => `${c}、家族から少し離れすぎているよ。そこで待っていてね、すぐに迎えが来るよ。`,
  parentAlert: (g, c) => `${g}さん、${c}ちゃんが少し離れました。よろしければ、そこまでご案内します。`,
  guide: (g, c, m, d) => `${g}さん、${c}ちゃんは約${m}メートル先です。${d}。ご案内します。`,
  together: (c, g) => `${c}、${g}さんがもうそばにいるよ。`,
  place: (n) => (n === "Kids play area" ? "キッズエリア" : n),
  intro: "子どもが家族から離れすぎると、Aside は子どもにその場で待つよう静かに伝え、保護者に居場所を知らせます。",
  alert: "警告 · 離れすぎ", togetherAgain: "再会しました", allGood: "問題なし",
  isFrom: (c, m, g) => `${c}は${g}から${m} m`, isWith: (c, g) => `${c}は${g}と一緒`,
  play: "自動再生", playHint: "音声付きでストーリー全体が自動で進みます。下で手動でも操作できます。", loop: "ループ", stop: "停止", auto: "自動デモ",
  wanders: (c) => `${c}が離れる`, walking: "離れています…", runsTo: (c, p) => `${c}が${p}へ走っていきます。地図上で${c}をドラッグすることもできます。`,
  see: "聞こえる内容", seeHint: "この二人だけに聞こえます。play で再生。", waitAlert: "警告を待っています…", appears: "ステップ1の後に表示されます。",
  guideTo: (g, c) => `${g}を${c}のもとへ案内`, guideHint: (g) => `Aside が${g}に道を伝え、${g}が向かいます。`, onWay: (g) => `${g}が向かっています…`,
  back: "家族のもとへ戻る", backHint: (c) => `または${c}をすぐに戻します。警告は自動で消えます。`,
  heard: (w) => `${w}に聞こえた内容`, listen: "play",
  done: (c, g) => `完了。${c}と${g}は一緒です。やり直すにはリスタート。`, stuck: "動かない？リスタートでこの家族をリセットします。", startAgain: "リスタート",
  a1: (c, p) => `1 · ${c}が${p}へ`, a2: (c, g) => `2 · ${c}と${g}だけに聞こえる`, a3: (g, c) => `3 · Aside が${g}を${c}へ案内`,
};

export const CHILD: Record<CaLang, ChildPhrases> = { en, de, pt, es, fr, it, ja };

