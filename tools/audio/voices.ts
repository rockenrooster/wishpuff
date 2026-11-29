/**
 * Puff's voice and the critters' (ART_AUDIO.md 2.4): a tiny, breathy formant voice. Every recipe renders one variant
 * `v` (0..count-1) of a sound as a mono buffer; bake.ts levels and encodes them.
 */
import { type Buf, type Fn, SR, biquad, buf, curve, gain, noise, rng, voice } from './synth.ts';

export interface Recipe { id: string; bus: 'sfx' | 'vox' | 'ui' | 'amb'; count: number; db: number; render(v: number): Buf; loop?: boolean; poly?: number; gapMs?: number; ceiling?: number }

// formants of a small voice (a child's, scaled up a little): F1, F2, F3
const V = {
  ee: [420, 3150, 3950], ih: [540, 2650, 3700], eh: [720, 2450, 3600], ah: [1000, 1650, 3350],
  oh: [660, 1150, 3200], oo: [430, 1050, 3100], uh: [760, 1400, 3300], mm: [320, 1250, 3000],
} as const;
export type Vowel = keyof typeof V;
const glide = (a: Vowel, b: Vowel, k: 0 | 1 | 2, dur: number, at = 0.5): Fn => (t) => {
  const u = Math.min(1, Math.max(0, (t / dur - (1 - at) * 0.5) / Math.max(0.05, at)));
  const s = u * u * (3 - 2 * u);
  return V[a][k] * (1 - s) + V[b][k] * s;
};
const env = (dur: number, attack = 0.012, release = 0.05): Fn => (t) => (t < attack ? t / attack : t > dur - release ? Math.max(0, (dur - t) / release) : 1);

/** one syllable into `out` */
export function syl(out: Buf, start: number, dur: number, a: Vowel, b: Vowel, f0: Fn, amp = 1, breath = 0.14, seed = 1, nasal = false): void {
  const tmp = buf(dur + 0.05);
  voice(tmp, { start: 0, dur, f0, f1: glide(a, b, 0, dur), f2: glide(a, b, 1, dur), f3: glide(a, b, 2, dur), amp: (t) => env(dur)(t) * amp, breath, seed });
  if (nasal) biquad(tmp, 'lp', 1100, 0.7);
  const i0 = Math.round(start * SR);
  for (let i = 0; i < tmp.length && i0 + i < out.length; i++) out[i0 + i] += tmp[i];
}
/** an "h": a breath of noise */
export function aspirate(out: Buf, start: number, dur: number, amp: number, seed: number, hz = 2400): void {
  const tmp = buf(dur);
  noise(tmp, { dur, amp: (t) => Math.sin(Math.PI * Math.min(1, t / dur)) * amp, seed });
  biquad(tmp, 'bp', hz, 1.2);
  const i0 = Math.round(start * SR);
  for (let i = 0; i < tmp.length && i0 + i < out.length; i++) out[i0 + i] += tmp[i];
}

export const P = (base: number, v: number) => base * 2 ** (((v * 5) % 7 - 3) / 24); // each variant a little higher or lower

export const VOICES: Recipe[] = [
  {
    id: 'vox.giggle', bus: 'vox', count: 6, db: -20, poly: 1, gapMs: 300,
    render(v) {
      const r = rng(10 + v);
      const n = 3 + (v % 3);
      const out = buf(0.75);
      let t = 0.01;
      const base = P(700, v);
      for (let k = 0; k < n; k++) {
        const d = 0.065 + r() * 0.025;
        const f = base * (1 + (k < n / 2 ? k * 0.06 : (n - k) * 0.05)) * (0.97 + r() * 0.06);
        aspirate(out, t, 0.025, 0.2, v * 7 + k);
        syl(out, t + 0.015, d, k % 2 ? 'ih' : 'ee', 'ih', (tt) => f * (1 + 0.04 * Math.sin(tt * 60)), 1, 0.1, v * 11 + k);
        t += d + 0.035 + r() * 0.02;
      }
      return out;
    },
  },
  {
    id: 'vox.eep', bus: 'vox', count: 4, db: -19, poly: 1, gapMs: 250,
    render(v) {
      const out = buf(0.3);
      const b = P(640, v);
      syl(out, 0.01, 0.17, 'ih', 'ee', curve([[0, b], [0.12, b * 1.55], [0.17, b * 1.5]], 1.5), 1, 0.12, v);
      return out;
    },
  },
  {
    id: 'vox.ooh', bus: 'vox', count: 4, db: -20, poly: 1, gapMs: 400,
    render(v) {
      const out = buf(0.5);
      const b = P(560, v);
      syl(out, 0.01, 0.38, 'oo', 'oh', curve([[0, b], [0.15, b * 1.3], [0.38, b * 1.08]]), 1, 0.12, v);
      return out;
    },
  },
  {
    id: 'vox.mmm', bus: 'vox', count: 3, db: -21, poly: 1, gapMs: 600,
    render(v) {
      const out = buf(0.6);
      const b = P(520, v);
      syl(out, 0.01, 0.48, 'mm', 'mm', curve([[0, b], [0.2, b * 1.14], [0.48, b * 1.06]]), 1, 0.06, v, true);
      return out;
    },
  },
  {
    id: 'vox.hum', bus: 'vox', count: 4, db: -22, poly: 1, gapMs: 900,
    render(v) {
      const out = buf(0.85);
      const notes = [[523, 587, 659], [659, 587, 523], [587, 659, 784], [523, 659, 587]][v];
      notes.forEach((f, k) => syl(out, 0.01 + k * 0.24, 0.23, 'mm', 'mm', (t) => f * (1 + 0.012 * Math.sin(t * 34)), 1, 0.05, v * 3 + k, true));
      return out;
    },
  },
  {
    id: 'vox.ahh', bus: 'vox', count: 3, db: -21, poly: 1, gapMs: 600,
    render(v) {
      const out = buf(0.65);
      const b = P(690, v);
      aspirate(out, 0, 0.06, 0.25, v);
      syl(out, 0.04, 0.5, 'ah', 'ah', curve([[0, b], [0.5, b * 0.8]]), 1, 0.3, v);
      return out;
    },
  },
  {
    id: 'vox.yawn', bus: 'vox', count: 2, db: -22, poly: 1,
    render(v) {
      const out = buf(1.5);
      const b = P(760, v);
      syl(out, 0.02, 1.25, 'ah', 'oh', curve([[0, b * 0.9], [0.3, b], [1.25, b * 0.55]]), 1, 0.4, v);
      syl(out, 1.18, 0.25, 'mm', 'mm', () => b * 0.55, 0.6, 0.1, v + 4, true);
      return out;
    },
  },
  {
    id: 'vox.ah', bus: 'vox', count: 3, db: -21, poly: 2, gapMs: 200,
    render(v) {
      const out = buf(0.4);
      const b = P(600, v);
      aspirate(out, 0, 0.08, 0.35, v + 20);
      syl(out, 0.05, 0.28, 'ah', 'ah', curve([[0, b], [0.28, b * 1.35]], 1.2), 0.9, 0.38, v);
      return out;
    },
  },
  {
    id: 'vox.achoo', bus: 'vox', count: 3, db: -17, poly: 1,
    render(v) {
      const out = buf(0.55);
      const b = P(700, v);
      syl(out, 0.0, 0.07, 'ah', 'ah', () => b, 0.8, 0.3, v);
      aspirate(out, 0.07, 0.11, 1.4, v + 31, 4200);
      syl(out, 0.15, 0.2, 'oo', 'oo', curve([[0, b * 1.3], [0.2, b * 0.85]]), 1, 0.25, v + 5);
      return out;
    },
  },
  {
    id: 'vox.sniffle', bus: 'vox', count: 3, db: -23, poly: 1,
    render(v) {
      const out = buf(0.4);
      aspirate(out, 0.0, 0.08, 0.7, v + 40, 3200);
      aspirate(out, 0.13, 0.11, 0.9, v + 41, 3600);
      return out;
    },
  },
  {
    id: 'vox.hic', bus: 'vox', count: 4, db: -20, poly: 1, gapMs: 200,
    render(v) {
      const out = buf(0.15);
      aspirate(out, 0, 0.018, 0.5, v + 50);
      syl(out, 0.012, 0.06, 'ih', 'ih', () => P(900, v), 1, 0.1, v);
      return out;
    },
  },
  {
    id: 'vox.sigh', bus: 'vox', count: 3, db: -23, poly: 1, gapMs: 500,
    render(v) {
      const out = buf(0.7);
      const b = P(620, v);
      aspirate(out, 0, 0.12, 0.35, v + 60, 1800);
      syl(out, 0.08, 0.5, 'ah', 'uh', curve([[0, b], [0.5, b * 0.72]]), 0.7, 0.55, v);
      return out;
    },
  },
  {
    id: 'vox.yay', bus: 'vox', count: 3, db: -19, poly: 1, gapMs: 400,
    render(v) {
      const out = buf(0.45);
      const b = P(640, v);
      syl(out, 0.01, 0.36, 'eh', 'ee', curve([[0, b], [0.3, b * 1.45], [0.36, b * 1.4]], 1.4), 1, 0.12, v);
      return out;
    },
  },
  {
    id: 'vox.uhoh', bus: 'vox', count: 3, db: -21, poly: 1, gapMs: 1200,
    render(v) {
      const out = buf(0.6);
      const b = P(660, v);
      syl(out, 0.01, 0.17, 'uh', 'uh', () => b, 1, 0.15, v);
      syl(out, 0.24, 0.26, 'oh', 'oh', curve([[0, b * 0.84], [0.26, b * 0.76]]), 1, 0.15, v + 1);
      return out;
    },
  },
  {
    id: 'vox.sputter', bus: 'vox', count: 2, db: -22, poly: 1,
    render(v) {
      const out = buf(0.4);
      const tmp = buf(0.32);
      noise(tmp, { dur: 0.32, amp: (t) => (0.5 + 0.5 * Math.sin(t * Math.PI * 2 * (40 + v * 6))) * Math.sin(Math.PI * t / 0.32), seed: v + 70 });
      biquad(tmp, 'bp', 900, 1.5);
      for (let i = 0; i < tmp.length; i++) out[i] += tmp[i];
      return out;
    },
  },
  {
    id: 'vox.sing', bus: 'vox', count: 4, db: -20, poly: 1, gapMs: 2000,
    render(v) {
      const out = buf(1.4);
      const scales = [[523, 587, 659, 784, 880], [659, 784, 880, 784, 659], [587, 659, 784, 880, 1047], [523, 659, 784, 659, 523]];
      scales[v].forEach((f, k) => {
        syl(out, 0.01 + k * 0.24, 0.22, 'ee', 'ah', (t) => f * (1 + 0.015 * Math.sin(t * 36)), 1, 0.08, v * 5 + k);
      });
      return out;
    },
  },
  {
    id: 'vox.kitten.mew', bus: 'vox', count: 3, db: -20, poly: 1, gapMs: 600,
    render(v) {
      const out = buf(0.5);
      const b = P(620, v);
      syl(out, 0.01, 0.36, 'ee', 'oo', curve([[0, b], [0.12, b * 1.45], [0.36, b * 1.05]]), 1, 0.2, v + 90);
      return out;
    },
  },
  {
    id: 'vox.child', bus: 'vox', count: 2, db: -20, poly: 1,
    render(v) {
      const out = buf(0.6);
      const b = P(360, v);
      syl(out, 0.01, 0.45, 'oo', 'oh', curve([[0, b], [0.2, b * 1.35], [0.45, b * 1.15]]), 1, 0.15, v + 95);
      return out;
    },
  },
];
void gain;
