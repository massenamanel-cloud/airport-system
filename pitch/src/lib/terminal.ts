/**
 * The sound of a 2026 terminal: pre-rendered loudspeaker announcements
 * played through a "PA speaker" filter over a bed of crowd noise.
 * Starts only after a user gesture.
 */

const CLIPS = ['/audio/pa-en.m4a', '/audio/pa-de.m4a', '/audio/crowd.m4a'];

class Terminal {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private voices: GainNode[] = [];
  private bed: GainNode | null = null;
  private chimeTimer: number | undefined;
  on = false;
  private level = 0;
  private buffers: (AudioBuffer | null)[] = [];
  private noise: AudioBuffer | null = null;
  private shot: { out: GainNode; nodes: AudioScheduledSourceNode[] } | null = null;

  /**
   * The "close your eyes" moment: two loud announcements, half on top of
   * each other, over the noise of a full terminal. Resolves false when the
   * browser has not been given a key press or click yet (no audio allowed).
   */
  async announceTwo(): Promise<boolean> {
    if (!this.ctx) await this.build();
    const ctx = this.ctx!;
    try {
      await ctx.resume();
    } catch {
      /* stays suspended */
    }
    if (ctx.state !== 'running') return false;
    this.hush(0.05);

    const t = ctx.currentTime + 0.2;
    const out = ctx.createGain();
    out.gain.value = 1;
    const comp = ctx.createDynamicsCompressor();
    out.connect(comp).connect(ctx.destination);
    const echo = ctx.createDelay(1);
    echo.delayTime.value = 0.27;
    const fb = ctx.createGain();
    fb.gain.value = 0.42;
    echo.connect(fb).connect(echo);
    echo.connect(out);
    const nodes: AudioScheduledSourceNode[] = [];

    const chime = (at: number) => {
      [659.25, 523.25].forEach((hz, k) => {
        const o = ctx.createOscillator();
        o.frequency.value = hz;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, at + k * 0.42);
        g.gain.linearRampToValueAtTime(0.3, at + k * 0.42 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, at + k * 0.42 + 1.3);
        o.connect(g);
        g.connect(out);
        g.connect(echo);
        o.start(at + k * 0.42);
        o.stop(at + k * 0.42 + 1.4);
        nodes.push(o);
      });
    };
    const say = (buf: AudioBuffer | null, at: number, pan: number) => {
      if (!buf) return 0;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1500;
      bp.Q.value = 0.6;
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      const g = ctx.createGain();
      g.gain.value = 1.5;
      src.connect(bp).connect(p).connect(g);
      g.connect(out);
      g.connect(echo);
      src.start(at);
      nodes.push(src);
      return buf.duration;
    };
    chime(t + 0.6);
    const a = say(this.buffers[0], t + 1.8, -0.5); // final boarding call, English
    chime(t + 1.8 + a * 0.62);
    const b = say(this.buffers[1], t + 1.8 + a * 0.7, 0.5); // gate change, German
    const end = t + 1.8 + a * 0.7 + b + 0.6;
    out.gain.setValueAtTime(1, end);
    out.gain.linearRampToValueAtTime(0, end + 1.6);
    nodes.forEach((n) => {
      try {
        n.stop(end + 1.8);
      } catch {
        /* oscillators already have a stop time */
      }
    });
    this.shot = { out, nodes };
    return true;
  }

  private crowdGain: GainNode | null = null;
  private crowdLevel = -1;
  private waking = false;

  /** the murmur of a full terminal (a recorded loop), 0 … 1 */
  async crowd(level: number) {
    if (level === this.crowdLevel) return;
    this.crowdLevel = level;
    if (!this.ctx) {
      if (level <= 0) return;
      await this.build();
    }
    const ctx = this.ctx!;
    if (ctx.state !== 'running') {
      // browsers allow sound only after a key press or click: the next one wakes it up
      if (!this.waking) {
        this.waking = true;
        const wake = () => {
          ctx.resume().catch(() => {});
          this.crowdLevel = -1;
        };
        window.addEventListener('keydown', wake);
        window.addEventListener('pointerdown', wake);
      }
      ctx.resume().catch(() => {});
      this.crowdLevel = -1; // not heard yet: apply again on the next frame
      return;
    }
    if (!this.crowdGain) {
      const buf = this.buffers[2];
      if (!buf) {
        this.crowdLevel = -1; // still loading
        return;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = ctx.createGain();
      g.gain.value = 0;
      // a limiter keeps the loud moment in the dark from clipping
      const limit = ctx.createDynamicsCompressor();
      limit.threshold.value = -10;
      limit.ratio.value = 8;
      src.connect(g).connect(limit).connect(ctx.destination);
      src.start();
      this.crowdGain = g;
    }
    this.crowdGain.gain.setTargetAtTime(this.crowdLevel * 2, ctx.currentTime, 0.45);
  }

  /** fades the announcement scene out */
  hush(seconds = 0.6) {
    if (!this.shot || !this.ctx) return;
    const { out, nodes } = this.shot;
    this.shot = null;
    const now = this.ctx.currentTime;
    out.gain.cancelScheduledValues(now);
    out.gain.setValueAtTime(out.gain.value, now);
    out.gain.linearRampToValueAtTime(0, now + seconds);
    window.setTimeout(() => nodes.forEach((n) => {
      try {
        n.stop();
      } catch {
        /* already stopped */
      }
    }), seconds * 1000 + 80);
  }

  async start() {
    if (this.on) return;
    this.on = true;
    if (!this.ctx) await this.build();
    await this.ctx!.resume();
    this.apply();
  }

  stop() {
    this.on = false;
    this.apply();
  }

  /** 0 … 1: how crowded the air is */
  setLevel(v: number) {
    if (Math.abs(v - this.level) < 0.004) return;
    this.level = v;
    this.apply();
  }

  private apply() {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const lvl = this.on ? this.level : 0;
    this.master.gain.setTargetAtTime(lvl > 0.01 ? 0.9 : 0, now, 0.25);
    this.voices.forEach((g, i) => {
      const active = lvl > (i + 0.4) / (this.voices.length + 1.5);
      g.gain.setTargetAtTime(active ? 0.55 + 0.25 * lvl : 0, now, 0.35);
    });
    this.bed?.gain.setTargetAtTime(0.02 + 0.07 * lvl, now, 0.4);
  }

  private async build() {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx: AudioContext = new Ctx();
    this.ctx = ctx;
    const master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    this.master = master;

    // cheap hall: two feedback delays
    const hall = ctx.createGain();
    hall.gain.value = 0.34;
    [0.21, 0.37].forEach((time) => {
      const d = ctx.createDelay(1);
      d.delayTime.value = time;
      const fb = ctx.createGain();
      fb.gain.value = 0.36;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2200;
      hall.connect(d);
      d.connect(lp).connect(fb).connect(d);
      lp.connect(master);
    });

    // crowd bed: filtered brown noise
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.5;
    }
    this.noise = buf;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const nf = ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = 480;
    nf.Q.value = 0.4;
    const bed = ctx.createGain();
    bed.gain.value = 0;
    noise.connect(nf).connect(bed).connect(master);
    noise.start();
    this.bed = bed;

    // announcements
    const buffers = await Promise.all(
      CLIPS.map(async (url) => {
        try {
          const res = await fetch(url);
          return await ctx.decodeAudioData(await res.arrayBuffer());
        } catch {
          return null;
        }
      }),
    );
    this.buffers = buffers;
    buffers.forEach((b, i) => {
      if (!b || i > 1) return; // the crowd loop is not an announcement
      const src = ctx.createBufferSource();
      src.buffer = b;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1500 + (i % 3) * 250;
      bp.Q.value = 0.7;
      const pan = ctx.createStereoPanner();
      pan.pan.value = ((i / (buffers.length - 1)) * 2 - 1) * 0.85;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(bp).connect(pan).connect(g);
      g.connect(master);
      g.connect(hall);
      src.start(0, (i * 1.37) % b.duration);
      this.voices.push(g);
    });

    // the "ding-dong" that precedes everything
    const chime = () => {
      if (!this.on || this.level < 0.08) return;
      const t = ctx.currentTime;
      [659.25, 523.25].forEach((f, k) => {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t + k * 0.42);
        g.gain.linearRampToValueAtTime(0.16 * this.level, t + k * 0.42 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + k * 0.42 + 1.3);
        o.connect(g);
        g.connect(master);
        g.connect(hall);
        o.start(t + k * 0.42);
        o.stop(t + k * 0.42 + 1.4);
      });
    };
    this.chimeTimer = window.setInterval(chime, 4200);
    chime();
  }
}

export const terminal = new Terminal();
