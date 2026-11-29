/**
 * Audio engine (ART_AUDIO.md part 2): Web Audio playing the baked OGG files of src/assets/audio/manifest.ts.
 *   effects -> sfx --+
 *   Puff, critters -> vox -+--> master: high-pass 60 Hz -> glue compressor -> limiter -> out
 *   interface -> ui --+
 *   beds -> amb ------+
 *   stems -> music -> tension low-pass -> duck --+
 * Loudness is baked into the files: every file plays at gain 1 on its bus. Nothing plays before the first tap.
 */
import { MUSIC, SOUNDS, type MusicDef, type SoundDef } from '../assets/audio/manifest.ts';

const BYID = new Map<string, SoundDef>(SOUNDS.map((s) => [s.id, s]));
export const STEMS = ['calm', 'sparkle', 'tension', 'night'] as const;
type Stem = (typeof STEMS)[number];
type Bus = 'sfx' | 'vox' | 'ui' | 'amb' | 'music';

export interface PlayOpts { semi?: number; gain?: number; delay?: number; pan?: number }

export class AudioEngine {
  ctx: AudioContext | null = null;
  private bus = {} as Record<Bus, GainNode>;
  private duckGain!: GainNode;
  private limiter!: DynamicsCompressorNode;
  private buffers = new Map<string, AudioBuffer | null>();
  private loading = new Map<string, Promise<AudioBuffer | null>>();
  private lastStart = new Map<string, number>();
  private playing = new Map<string, number[]>();
  private loops = new Map<string, { src: AudioBufferSourceNode; g: GainNode }>();
  private music: { id: string; def: MusicDef; srcs: AudioBufferSourceNode[]; gains: Record<Stem, GainNode>; start: number } | null = null;
  private want = '';
  private stemTarget: Record<Stem, number> = { calm: 1, sparkle: 0, tension: 0, night: 0 };
  musicVol = 0.7;
  sfxVol = 0.85;
  muted = false;

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC({ latencyHint: 'interactive' });
    this.ctx = ctx;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 60;
    const glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -18; glue.ratio.value = 2; glue.knee.value = 8; glue.attack.value = 0.02; glue.release.value = 0.25;
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -3; this.limiter.ratio.value = 14; this.limiter.knee.value = 0; this.limiter.attack.value = 0.002; this.limiter.release.value = 0.12;
    const master = ctx.createGain();
    master.gain.value = 0.89;
    hp.connect(glue).connect(this.limiter).connect(master).connect(ctx.destination);
    for (const b of ['sfx', 'vox', 'ui', 'amb'] as const) {
      this.bus[b] = ctx.createGain();
      this.bus[b].connect(hp);
    }
    this.bus.music = ctx.createGain();
    this.duckGain = ctx.createGain();
    this.bus.music.connect(this.duckGain).connect(hp);
    this.applyVolumes();
    for (const s of SOUNDS) for (const f of s.files) void this.fetchBuffer(f);
    if (this.want) this.startMusic(this.want);
  }

  suspend(): void {
    if (this.ctx?.state === 'running') void this.ctx.suspend();
  }
  resume(): void {
    if (this.ctx?.state === 'suspended') void this.ctx.resume();
  }

  setVolumes(music: number, sfx: number): void {
    this.musicVol = music;
    this.sfxVol = sfx;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const m = this.muted ? 0 : this.musicVol * this.musicVol;
    const s = this.muted ? 0 : this.sfxVol * this.sfxVol;
    this.bus.music.gain.setTargetAtTime(m, t, 0.05);
    for (const b of ['sfx', 'vox', 'ui', 'amb'] as const) this.bus[b].gain.setTargetAtTime(b === 'amb' ? Math.sqrt(m * s) : s, t, 0.05);
  }

  private fetchBuffer(file: string): Promise<AudioBuffer | null> {
    const have = this.loading.get(file);
    if (have) return have;
    const p = fetch(`audio/${file}`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((d) => this.ctx!.decodeAudioData(d))
      .then((b) => { this.buffers.set(file, b); return b; })
      .catch(() => { this.buffers.set(file, null); return null; });
    this.loading.set(file, p);
    return p;
  }

  /** Play a sound id; returns false when skipped (voice limits, not loaded yet). */
  play(id: string, o: PlayOpts = {}): boolean {
    const ctx = this.ctx;
    const s = BYID.get(id);
    if (!ctx || !s || ctx.state !== 'running') return false;
    const now = ctx.currentTime + (o.delay ?? 0);
    if ((now - (this.lastStart.get(id) ?? -9)) * 1000 < s.gapMs) return false;
    const live = (this.playing.get(id) ?? []).filter((e) => e > now);
    if (live.length >= s.poly) return false;
    const file = s.files[Math.floor(Math.random() * s.files.length)];
    const buf = this.buffers.get(file);
    if (buf === undefined) { void this.fetchBuffer(file); return false; }
    if (!buf) return false;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const semi = o.semi ?? 0;
    if (semi) src.playbackRate.value = 2 ** (semi / 12);
    const g = ctx.createGain();
    g.gain.value = o.gain ?? 1;
    let node: AudioNode = src.connect(g);
    if (o.pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      node = node.connect(p);
    }
    node.connect(this.bus[s.bus]);
    src.start(now);
    live.push(now + buf.duration / 2 ** (semi / 12));
    this.playing.set(id, live);
    this.lastStart.set(id, now);
    if (s.bus === 'vox') this.duck(-3, 0.04, 0.4);
    return true;
  }

  /** Start (or keep) a looping sound at a gain; gain 0 fades it out and stops it. */
  loop(id: string, gain: number, fade = 0.3): void {
    const ctx = this.ctx;
    const s = BYID.get(id);
    if (!ctx || !s) return;
    const have = this.loops.get(id);
    if (gain <= 0.001) {
      if (have) {
        have.g.gain.setTargetAtTime(0, ctx.currentTime, fade / 3);
        have.src.stop(ctx.currentTime + fade * 2);
        this.loops.delete(id);
      }
      return;
    }
    if (have) { have.g.gain.setTargetAtTime(gain, ctx.currentTime, fade / 3); return; }
    const buf = this.buffers.get(s.files[0]);
    if (!buf) { if (buf === undefined) void this.fetchBuffer(s.files[0]); return; }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(gain, ctx.currentTime, fade / 3);
    src.connect(g).connect(this.bus[s.bus]);
    src.start();
    this.loops.set(id, { src, g });
  }

  stopLoops(): void {
    for (const id of [...this.loops.keys()]) this.loop(id, 0, 0.4);
  }

  duck(db: number, down: number, up: number, hold = 0): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.duckGain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(10 ** (db / 20), t + down);
    g.setValueAtTime(10 ** (db / 20), t + down + hold);
    g.linearRampToValueAtTime(1, t + down + hold + up);
  }

  // ---- music --------------------------------------------------------------------------------------

  startMusic(id: string): void {
    this.want = id;
    const def = MUSIC.find((m) => m.id === id);
    if (!this.ctx || !def) return;
    if (this.music?.id === id) return;
    this.stopMusic();
    const ctx = this.ctx;
    const files = STEMS.map((s) => def.stems[s]);
    void Promise.all(files.map((f) => (f ? this.fetchBuffer(f) : Promise.resolve(null)))).then((bufs) => {
      if (this.want !== id || this.music?.id === id || !bufs[0]) return;
      const start = ctx.currentTime + 0.1;
      const gains = {} as Record<Stem, GainNode>;
      const srcs: AudioBufferSourceNode[] = [];
      STEMS.forEach((stem, i) => {
        const g = ctx.createGain();
        g.gain.value = 0;
        gains[stem] = g;
        g.connect(this.bus.music);
        const b = bufs[i];
        if (!b) return;
        const src = ctx.createBufferSource();
        src.buffer = b;
        src.loop = true;
        src.loopEnd = def.seconds;
        src.connect(g);
        src.start(start);
        srcs.push(src);
      });
      this.music = { id, def, srcs, gains, start };
      for (const s of STEMS) this.fadeStem(s, this.stemTarget[s], 1.5);
    });
  }

  stopMusic(): void {
    if (!this.music || !this.ctx) return;
    const t = this.ctx.currentTime;
    for (const s of STEMS) this.music.gains[s].gain.setTargetAtTime(0, t, 0.4);
    for (const src of this.music.srcs) src.stop(t + 2);
    this.music = null;
  }

  setStems(target: Partial<Record<Stem, number>>, seconds = 2.5): void {
    for (const s of STEMS) {
      const v = target[s] ?? this.stemTarget[s];
      if (Math.abs(v - this.stemTarget[s]) < 0.02) continue;
      this.stemTarget[s] = v;
      if (this.music) this.fadeStem(s, v, seconds);
    }
  }

  private fadeStem(s: Stem, v: number, seconds: number): void {
    const m = this.music!;
    const g = m.gains[s].gain;
    const t = this.ctx!.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(v, t + seconds);
  }
}

/** Haptics: Capacitor's in the app, navigator.vibrate in a browser; never before the first touch. */
export class Haptics {
  on = true;
  armed = false;
  private last = 0;
  pulse(pattern: number | number[], minGapMs = 60): void {
    if (!this.on || !this.armed) return;
    const now = performance.now();
    if (now - this.last < minGapMs) return;
    this.last = now;
    const cap = (window as unknown as { Capacitor?: { Plugins?: { Haptics?: { vibrate(o: { duration: number }): Promise<void> } } } }).Capacitor;
    const h = cap?.Plugins?.Haptics;
    if (h && typeof pattern === 'number') {
      void h.vibrate({ duration: pattern }).catch(() => {});
      return;
    }
    try {
      navigator.vibrate?.(pattern);
    } catch {
      /* not allowed */
    }
  }
}
