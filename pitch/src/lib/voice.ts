/**
 * The Aside voice.
 * Every spoken line is a pre-rendered ElevenLabs clip played from a local
 * file, so the demo works offline and always sounds the same. There is no
 * synthetic fallback: a line without a clip is shown as text and simply
 * stays silent for as long as it would take to say.
 */
import manifest from './clips.json';
import { speak as synthSpeak, stopSpeaking as synthStop, type Lang } from './speech';

const clips = manifest as Record<string, string>;

let ctx: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let current: AudioBufferSourceNode | null = null;
let token = 0;
const cache = new Map<string, Promise<AudioBuffer | null>>();
const scratch = new Uint8Array(512);

function audio() {
  if (!ctx) {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    ctx = new Ctx();
    analyser = ctx!.createAnalyser();
    analyser.fftSize = 512;
    analyser.connect(ctx!.destination);
  }
  return ctx!;
}

function load(url: string) {
  let p = cache.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => audio().decodeAudioData(b))
      .catch(() => null);
    cache.set(url, p);
  }
  return p;
}

/** does this exact line exist as a clip? */
export const hasVoice = (text: string) => text in clips;

/** warm the cache so the first event answers instantly */
export function preloadVoice() {
  Object.values(clips).forEach(load);
}

// browsers only start audio after a gesture: resume on the first one
if (typeof window !== 'undefined') {
  const unlock = () => {
    if (ctx && ctx.state === 'suspended') ctx.resume();
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

/** 0 … 1 loudness of the clip that is playing right now, −1 when none is */
export function voiceLevel() {
  if (!current || !analyser) return -1;
  analyser.getByteTimeDomainData(scratch);
  let s = 0;
  for (let i = 0; i < scratch.length; i++) {
    const v = (scratch[i] - 128) / 128;
    s += v * v;
  }
  return Math.min(1, Math.sqrt(s / scratch.length) * 4.5);
}

export function stopSpeaking() {
  token++;
  try {
    current?.stop();
  } catch {
    /* already stopped */
  }
  current = null;
  synthStop();
}

type Opts = { muted?: boolean; pitch?: number; rate?: number; onWord?: () => void; /** play this file instead of the clip filed under the text */ clip?: string };

export async function speak(text: string, lang: Lang, opts: Opts = {}): Promise<void> {
  const url = opts.clip ?? clips[text];
  if (!url || opts.muted) return synthSpeak(text, lang, { ...opts, muted: true });

  const mine = ++token;
  synthStop();
  try {
    current?.stop();
  } catch {
    /* noop */
  }
  current = null;

  const buffer = await load(url);
  if (mine !== token) return;
  if (!buffer) return synthSpeak(text, lang, { ...opts, muted: true });

  const c = audio();
  if (c.state === 'suspended') {
    try {
      await c.resume();
    } catch {
      /* stays suspended without a gesture */
    }
  }
  if (mine !== token) return;

  return new Promise<void>((resolve) => {
    const src = c.createBufferSource();
    src.buffer = buffer;
    src.connect(analyser!);
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(guard);
      if (current === src) current = null;
      resolve();
    };
    // never hang the demo, even if the context refuses to run
    const guard = window.setTimeout(finish, buffer.duration * 1000 + 1500);
    src.onended = finish;
    current = src;
    src.start();
  });
}
