/** Thin, presentation-safe wrapper around the browser's speech synthesis. */

export type Lang = 'en' | 'de' | 'it' | 'fr' | 'es' | 'ja';

export const LANGS: Record<Lang, { label: string; native: string; bcp: string; prefer: string[] }> = {
  en: { label: 'English', native: 'English', bcp: 'en-GB', prefer: ['Daniel', 'Samantha', 'Karen', 'Google UK English Male'] },
  de: { label: 'German', native: 'Deutsch', bcp: 'de-DE', prefer: ['Anna', 'Google Deutsch'] },
  it: { label: 'Italian', native: 'Italiano', bcp: 'it-IT', prefer: ['Alice', 'Google italiano'] },
  fr: { label: 'French', native: 'Français', bcp: 'fr-FR', prefer: ['Thomas', 'Amélie', 'Google français'] },
  es: { label: 'Spanish', native: 'Español', bcp: 'es-ES', prefer: ['Mónica', 'Paulina', 'Google español'] },
  ja: { label: 'Japanese', native: '日本語', bcp: 'ja-JP', prefer: ['Kyoko', 'Google 日本語'] },
};

const synth: SpeechSynthesis | null = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
let voices: SpeechSynthesisVoice[] = [];
const loadVoices = () => {
  if (synth) voices = synth.getVoices();
};
loadVoices();
synth?.addEventListener?.('voiceschanged', loadVoices);

export const speechAvailable = () => !!synth;

function pickVoice(lang: Lang): SpeechSynthesisVoice | undefined {
  if (!voices.length) loadVoices();
  const { prefer, bcp } = LANGS[lang];
  const base = bcp.slice(0, 2);
  const inLang = voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(base));
  // local voices first, so the demo keeps working without a connection
  for (const name of prefer) {
    const v = inLang.find((x) => x.name.startsWith(name) && x.localService);
    if (v) return v;
  }
  return inLang.find((v) => v.localService) ?? inLang[0];
}

let token = 0;

export function stopSpeaking() {
  token++;
  synth?.cancel();
}

type SpeakOpts = {
  rate?: number;
  pitch?: number;
  muted?: boolean;
  /** called on every spoken word – drives the waveform */
  onWord?: () => void;
};

/** Speaks `text`, resolving when finished. Never hangs: falls back to a timed read-through. */
export function speak(text: string, lang: Lang, opts: SpeakOpts = {}): Promise<void> {
  const mine = ++token;
  const words = lang === 'ja' ? text.length / 2.2 : text.split(/\s+/).length;
  const estimate = Math.max(1.6, words * 0.4 + 0.6);

  return new Promise<void>((resolve) => {
    let done = false;
    let guard: number | undefined;
    // a soft pulse in case the engine reports no word boundaries
    const pulse = window.setInterval(() => opts.onWord?.(), 300);
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(guard);
      window.clearInterval(pulse);
      resolve();
    };
    const silent = !synth || opts.muted;
    guard = window.setTimeout(finish, (silent ? estimate : estimate * 1.8 + 3) * 1000);
    if (!synth || opts.muted) return;

    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const v = pickVoice(lang);
      if (v) u.voice = v;
      u.lang = v?.lang ?? LANGS[lang].bcp;
      u.rate = opts.rate ?? 1;
      u.pitch = opts.pitch ?? 1;
      let started = false;
      u.onstart = () => (started = true);
      u.onboundary = () => {
        started = true;
        opts.onWord?.();
      };
      // no audio engine (or no voice) → behave like a muted read-through
      window.setTimeout(() => {
        if (started || done) return;
        synth.cancel();
        window.clearTimeout(guard);
        guard = window.setTimeout(finish, estimate * 1000);
      }, 1800);
      u.onend = () => mine === token && finish();
      u.onerror = () => finish();
      // Chrome needs a beat after cancel() before it accepts a new utterance
      window.setTimeout(() => {
        if (mine !== token) return finish();
        synth.speak(u);
        synth.resume();
      }, 60);
    } catch {
      finish();
    }
  });
}
