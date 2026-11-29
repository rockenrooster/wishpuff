/**
 * The finishing set of sounds (PLAN.md section 19 asks for 120+): the new critters (Wiggles, Bristle, the grasshopper,
 * goldfinches), the Meadow's visitors, blowing a puff, its ambience day and night, the toys, more of her voice and the
 * little Dandelings' voices, and the interface (tabs, toggles, buying, wearing, goals, stickers, the camera).
 * Same rules as sfx.ts and voices.ts: each recipe renders variant v as a mono buffer; bake.ts levels and encodes it.
 */
import { type Buf, SR, biquad, buf, curve, fm, mix, modal, noise, osc, pluck, reverb, rng } from './synth.ts';
import { bell, hiss, whoosh } from './sfx.ts';
import { P, aspirate, syl, type Recipe } from './voices.ts';

const TAU = Math.PI * 2;
const semis = (f: number, s: number) => f * 2 ** (s / 12);
/** a quick chirp: a sine sliding f0 -> f1 with a little FM sparkle */
function chirp(out: Buf, at: number, d: number, f0: number, f1: number, amp: number): void {
  fm(out, (t) => f0 + (f1 - f0) * Math.sin((Math.PI / 2) * Math.min(1, t / d)), 2, (t) => 1.1 * Math.exp(-t * 18), at, d, (t) => Math.sin(Math.PI * Math.min(1, t / d)) * amp);
}
/** a short low plop (a bubble, a pop of soil, a soft landing) */
function plop(out: Buf, at: number, f0: number, f1: number, d: number, amp: number): void {
  osc(out, { freq: (t) => f0 + (f1 - f0) * Math.min(1, t / d), start: at, dur: d * 1.6, amp: (t) => Math.min(1, t / 0.004) * Math.min(1, (d * 1.6 - t) / 0.012) * Math.exp(-t / (d * 0.45)) * amp });
}

export const EXTRA: Recipe[] = [
  // ---- the new critters ----
  {
    id: 'sfx.worm.pop', bus: 'sfx', count: 2, db: -24, poly: 2,
    render(v) {
      const out = buf(0.7);
      plop(out, 0, 320 + v * 40, 120, 0.12, 0.8);
      hiss(out, 0.01, 0.18, (t) => Math.exp(-t * 18) * 0.35, 'lp', 900, 0.8, 41 + v, true);
      bell(out, semis(2093, v * 3), 0.1, 0.15, 0.4);
      return reverb(out, 0.15, 0.5, 0.5);
    },
  },
  {
    id: 'sfx.worm.wiggle', bus: 'sfx', count: 2, db: -27, poly: 1,
    render(v) {
      const out = buf(0.7);
      for (let k = 0; k < 3; k++) {
        const f = 620 + k * 90 + v * 60;
        fm(out, (t) => f * (1 + 0.12 * Math.sin(t * TAU * 18)), 1.5, 0.8, k * 0.17, 0.12, (t) => Math.sin(Math.PI * Math.min(1, t / 0.12)) * 0.45);
      }
      return out;
    },
  },
  {
    id: 'sfx.hedgehog.snuffle', bus: 'sfx', count: 2, db: -25, poly: 1,
    render(v) {
      const out = buf(0.9);
      const r = rng(70 + v);
      let t = 0;
      for (let k = 0; k < 5 + v; k++) {
        const d = 0.04 + r() * 0.04;
        hiss(out, t, d, (u) => Math.sin(Math.PI * Math.min(1, u / d)) * 0.6, 'bp', 1500 + r() * 900, 2.2, 90 + k + v * 10);
        t += d + 0.03 + r() * 0.06;
      }
      return out;
    },
  },
  {
    id: 'sfx.hedgehog.curl', bus: 'sfx', count: 1, db: -24,
    render() {
      const out = buf(0.8);
      hiss(out, 0, 0.3, (t) => Math.sin(Math.PI * Math.min(1, t / 0.3)) * 0.5, 'hp', 2200, 0.7, 77);
      osc(out, { freq: (t) => 220 + 140 * Math.min(1, t / 0.12) + 20 * Math.sin(t * TAU * 9) * Math.exp(-t * 6), start: 0.25, dur: 0.45, amp: (t) => Math.min(1, t / 0.01) * Math.min(1, (0.45 - t) / 0.05) * Math.exp(-t * 7) * 0.6 });
      return reverb(out, 0.12, 0.5, 0.5);
    },
  },
  {
    id: 'sfx.grasshopper.chirp', bus: 'sfx', count: 2, db: -25, poly: 1,
    render(v) {
      const out = buf(1.1);
      for (let b = 0; b < 3; b++) {
        const at = b * 0.3, d = 0.2;
        const tmp = buf(d);
        noise(tmp, { dur: d, amp: (t) => (0.5 + 0.5 * Math.sign(Math.sin(t * TAU * (38 + v * 6)))) * Math.sin(Math.PI * t / d) * 0.6, seed: 120 + b + v });
        biquad(tmp, 'bp', 4800 + v * 400, 6);
        mix(out, tmp, 1, at);
        osc(out, { freq: 4500 + v * 300, start: at, dur: d, amp: (t) => (0.5 + 0.5 * Math.sign(Math.sin(t * TAU * (38 + v * 6)))) * Math.sin(Math.PI * t / d) * 0.12 });
      }
      return out;
    },
  },
  {
    id: 'sfx.grasshopper.boing', bus: 'sfx', count: 3, db: -24, poly: 2, gapMs: 100,
    render(v) {
      const out = buf(0.5);
      const f0 = 170 + v * 25;
      osc(out, { type: 'tri', freq: (t) => f0 * (1 + 1.9 * (1 - Math.exp(-t * 14))) * (1 + 0.06 * Math.sin(t * TAU * 16) * Math.exp(-t * 5)), dur: 0.42, amp: (t) => Math.min(1, t / 0.006) * Math.min(1, (0.42 - t) / 0.06) * Math.exp(-t * 6) * 0.7 });
      plop(out, 0, 260, 140, 0.05, 0.3);
      return out;
    },
  },
  {
    id: 'sfx.goldfinch', bus: 'sfx', count: 3, db: -23, poly: 2, gapMs: 200,
    render(v) {
      const out = buf(1.1);
      const r = rng(300 + v);
      let t = 0.01;
      for (let k = 0; k < 7; k++) {
        const f0 = 3200 + r() * 1800, f1 = f0 * (r() < 0.5 ? 1.35 : 0.75);
        chirp(out, t, 0.05 + r() * 0.04, f0, f1, 0.45);
        t += 0.07 + r() * 0.05;
      }
      // a little trill to end
      for (let k = 0; k < 5; k++) chirp(out, t + k * 0.035, 0.03, 4200, 4600, 0.3);
      return reverb(out, 0.2, 0.6, 0.5);
    },
  },
  {
    id: 'sfx.snail.slide', bus: 'sfx', count: 2, db: -29, poly: 1,
    render(v) {
      const out = buf(1.0);
      hiss(out, 0, 0.9, (t) => Math.sin(Math.PI * t / 0.9) * (0.5 + 0.5 * Math.sin(t * TAU * (5 + v))) * 0.5, 'lp', (t) => 700 - t * 300, 1.6, 140 + v, true);
      plop(out, 0.3, 500, 300, 0.05, 0.15);
      plop(out, 0.62, 460, 280, 0.05, 0.12);
      return out;
    },
  },
  {
    id: 'sfx.pip.tweet', bus: 'sfx', count: 3, db: -23, poly: 2, gapMs: 200,
    render(v) {
      const out = buf(0.7);
      const f = 2600 + v * 250;
      chirp(out, 0.01, 0.09, f, f * 1.45, 0.55);
      chirp(out, 0.17, 0.11, f * 1.1, f * 1.6, 0.55);
      if (v === 2) chirp(out, 0.34, 0.08, f * 1.5, f * 1.2, 0.4);
      return reverb(out, 0.18, 0.5, 0.5);
    },
  },
  {
    id: 'sfx.bee.happy', bus: 'sfx', count: 2, db: -26, poly: 1,
    render(v) {
      const out = buf(1.1);
      const tmp = buf(1.0);
      const fq = curve([[0, 190 + v * 10], [0.35, 250 + v * 10], [0.7, 235], [1.0, 215]]);
      osc(tmp, { type: 'saw', freq: (t) => fq(t) * (1 + 0.01 * Math.sin(t * TAU * 30)), dur: 1.0, amp: (t) => Math.min(1, t / 0.08) * Math.min(1, (1 - t) / 0.2) * (0.75 + 0.25 * Math.sin(t * TAU * 11)) * 0.5 });
      biquad(tmp, 'bp', 900, 1.4);
      biquad(tmp, 'lp', 2400, 0.7);
      mix(out, tmp, 1, 0);
      return out;
    },
  },
  // ---- the Meadow ----
  {
    id: 'sfx.puff.blow', bus: 'sfx', count: 2, db: -21, poly: 1,
    render(v) {
      const out = buf(1.6);
      whoosh(out, 0, 0.9, 500, 1700, 0.6, 0.8, 150 + v);
      hiss(out, 0, 0.5, (t) => Math.sin(Math.PI * Math.min(1, t / 0.5)) * 0.25, 'bp', 2600, 1, 160 + v);
      const r = rng(170 + v);
      for (let k = 0; k < 9; k++) bell(out, semis(2637, [0, 2, 4, 7, 9, 12, 14, 16, 19][k] + v), 0.25 + k * 0.07 + r() * 0.03, 0.12, 0.5);
      return reverb(out, 0.3, 0.8, 0.4);
    },
  },
  {
    id: 'sfx.seeds.plant', bus: 'sfx', count: 2, db: -24, poly: 1,
    render(v) {
      const out = buf(1.3);
      for (let k = 0; k < 3; k++) plop(out, k * 0.11, 260 + k * 30, 130, 0.07, 0.4);
      [0, 4, 7, 12].forEach((s, k) => bell(out, semis(1568 + v * 90, s), 0.36 + k * 0.09, 0.3, 0.7));
      return reverb(out, 0.3, 0.8, 0.4);
    },
  },
  {
    id: 'sfx.meadow.day', bus: 'amb', count: 1, db: -32, loop: true,
    render() {
      const L = 8;
      const out = buf(L);
      noise(out, { dur: L, amp: (t) => 0.18 * (0.8 + 0.2 * Math.sin(t * TAU / L * 2)), seed: 181, pink: true });
      biquad(out, 'lp', 520, 0.6);
      const r = rng(182);
      for (let k = 0; k < 9; k++) {
        const at = 0.3 + r() * (L - 1);
        const f = 2400 + r() * 2200;
        for (let j = 0; j < 2 + Math.floor(r() * 3); j++) chirp(out, at + j * 0.09, 0.06, f, f * (1.2 + r() * 0.3), 0.1 + r() * 0.06);
      }
      return out;
    },
  },
  {
    id: 'sfx.meadow.night', bus: 'amb', count: 1, db: -32, loop: true,
    render() {
      const L = 8;
      const out = buf(L);
      noise(out, { dur: L, amp: 0.12, seed: 191, pink: true });
      biquad(out, 'lp', 380, 0.6);
      // crickets: pulsed high tones in little groups, two of them, out of step (whole cycles in the loop: no click)
      for (const [f, rate, off] of [[4300, 0.875, 0], [4700, 1.125, 0.4]] as [number, number, number][]) {
        osc(out, { freq: f, dur: L, amp: (t) => { const ph = ((t + off) * rate) % 1; return ph < 0.3 ? (0.5 + 0.5 * Math.sign(Math.sin(t * TAU * 30))) * Math.sin(Math.PI * ph / 0.3) * 0.05 : 0; } });
      }
      return out;
    },
  },
  {
    id: 'sfx.rainbow', bus: 'sfx', count: 1, db: -22,
    render() {
      const out = buf(2.6);
      [0, 2, 4, 7, 9, 12, 14, 16, 19, 21].forEach((s, k) => bell(out, semis(784, s), k * 0.085, 0.3 - k * 0.012, 1.1));
      const pad = buf(2.2);
      for (const s of [0, 4, 7, 12]) osc(pad, { type: 'saw', freq: semis(392, s) * 1.002, dur: 2.2, amp: (t) => Math.sin(Math.PI * Math.min(1, t / 2.2)) * 0.06 });
      biquad(pad, 'lp', 1500, 0.6);
      mix(out, pad, 1, 0.2);
      return reverb(out, 0.4, 1.2, 0.35);
    },
  },
  {
    id: 'sfx.kite', bus: 'sfx', count: 1, db: -25,
    render() {
      const out = buf(1.6);
      hiss(out, 0, 1.3, (t) => Math.sin(Math.PI * t / 1.3) * (0.45 + 0.55 * Math.max(0, Math.sin(t * TAU * 13))) * 0.6, 'bp', 420, 1.2, 201);
      whoosh(out, 0.2, 1.1, 300, 900, 0.5, 0.4, 202);
      return out;
    },
  },
  {
    id: 'sfx.pinwheel', bus: 'sfx', count: 1, db: -26,
    render() {
      const out = buf(2.0);
      const rate = (t: number) => 4 + 26 * Math.min(1, t / 0.6) * Math.min(1, (1.9 - t) / 1.2);
      let ph = 0;
      const env: number[] = [];
      for (let i = 0; i < 1.9 * SR; i++) { ph += rate(i / SR) / SR; env.push(0.35 + 0.65 * Math.max(0, Math.sin(ph * TAU))); }
      hiss(out, 0, 1.9, (t) => env[Math.min(env.length - 1, Math.floor(t * SR))] * Math.min(1, t / 0.2) * Math.min(1, (1.9 - t) / 0.6) * 0.5, 'bp', 1300, 1.5, 211);
      return out;
    },
  },
  {
    id: 'sfx.sunlamp', bus: 'sfx', count: 1, db: -26,
    render() {
      const out = buf(1.8);
      for (const [f, a] of [[110, 0.3], [220, 0.2], [330, 0.08]] as [number, number][]) osc(out, { freq: f, dur: 1.6, amp: (t) => Math.min(1, t / 0.4) * Math.min(1, (1.6 - t) / 0.6) * a });
      bell(out, 1047, 0.05, 0.3, 0.9);
      bell(out, 1568, 0.12, 0.15, 0.7);
      return reverb(out, 0.25, 0.8, 0.4);
    },
  },
  {
    id: 'sfx.fireflies', bus: 'sfx', count: 2, db: -26, poly: 1,
    render(v) {
      const out = buf(2.0);
      const r = rng(220 + v);
      for (let k = 0; k < 12; k++) bell(out, 2600 + r() * 3400, r() * 1.5, 0.08 + r() * 0.08, 0.35);
      return reverb(out, 0.4, 1, 0.3);
    },
  },
  {
    id: 'sfx.dress', bus: 'sfx', count: 3, db: -25, poly: 2, gapMs: 80,
    render(v) {
      const out = buf(0.8);
      hiss(out, 0, 0.18, (t) => Math.sin(Math.PI * t / 0.18) * 0.5, 'hp', 2600 + v * 300, 0.7, 230 + v);
      bell(out, semis(2093, [0, 4, 7][v]), 0.1, 0.25, 0.5);
      return reverb(out, 0.2, 0.6, 0.4);
    },
  },
  // ---- her voice, and the Dandelings' tiny ones ----
  {
    id: 'vox.dandeling', bus: 'vox', count: 6, db: -24, poly: 2, gapMs: 120,
    render(v) {
      const r = rng(240 + v);
      const out = buf(0.5);
      const base = P(1080, v);
      let t = 0.01;
      for (let k = 0; k < 2 + (v % 3); k++) {
        const d = 0.045 + r() * 0.02;
        syl(out, t, d, 'ee', 'ih', (tt) => base * (1 + k * 0.05) * (1 + 0.05 * Math.sin(tt * 70)), 1, 0.08, v * 13 + k);
        t += d + 0.03;
      }
      return out;
    },
  },
  {
    id: 'vox.dandeling.ooh', bus: 'vox', count: 3, db: -24, poly: 2, gapMs: 150,
    render(v) {
      const out = buf(0.4);
      const b = P(930, v);
      syl(out, 0.01, 0.26, 'oo', 'oh', curve([[0, b], [0.1, b * 1.3], [0.26, b * 1.1]]), 1, 0.1, v + 50);
      return out;
    },
  },
  {
    id: 'vox.snore', bus: 'vox', count: 2, db: -25,
    render(v) {
      const out = buf(2.2);
      aspirate(out, 0.05, 0.7, 0.35, 260 + v, 700);
      syl(out, 0.75, 0.5, 'mm', 'mm', curve([[0, P(420, v)], [0.5, P(380, v)]]), 0.5, 0.25, v + 60, true);
      // a tiny whistle on the way out
      osc(out, { freq: (t) => 1900 - t * 500, start: 1.3, dur: 0.5, amp: (t) => Math.sin(Math.PI * t / 0.5) * 0.05 });
      return out;
    },
  },
  {
    id: 'vox.wow', bus: 'vox', count: 2, db: -20,
    render(v) {
      const out = buf(0.8);
      const b = P(560, v);
      syl(out, 0.01, 0.55, 'oo', 'ah', curve([[0, b], [0.25, b * 1.45], [0.55, b * 1.1]]), 1, 0.12, v + 70);
      syl(out, 0.5, 0.18, 'ah', 'oo', () => b * 1.05, 0.7, 0.12, v + 71);
      return out;
    },
  },
  {
    id: 'vox.hehe', bus: 'vox', count: 3, db: -21, gapMs: 300,
    render(v) {
      const out = buf(0.5);
      const b = P(720, v);
      for (let k = 0; k < 2; k++) {
        aspirate(out, 0.01 + k * 0.15, 0.04, 0.3, 280 + v * 3 + k);
        syl(out, 0.035 + k * 0.15, 0.08, 'eh', 'ih', () => b * (1 - k * 0.06), 1, 0.15, v * 5 + k + 80);
      }
      return out;
    },
  },
  {
    id: 'vox.mwah', bus: 'vox', count: 2, db: -21,
    render(v) {
      const out = buf(0.6);
      const b = P(620, v);
      syl(out, 0.01, 0.12, 'mm', 'mm', () => b, 0.6, 0.05, v + 90, true);
      hiss(out, 0.13, 0.025, (t) => Math.sin(Math.PI * t / 0.025), 'bp', 2500, 1.5, 290 + v);
      syl(out, 0.15, 0.22, 'oo', 'ah', curve([[0, b * 1.15], [0.22, b * 0.95]]), 0.9, 0.2, v + 91);
      return out;
    },
  },
  {
    id: 'vox.brr', bus: 'vox', count: 2, db: -21,
    render(v) {
      const out = buf(0.8);
      const tmp = buf(0.7);
      const b = P(520, v);
      syl(tmp, 0, 0.6, 'uh', 'oo', curve([[0, b * 1.2], [0.6, b * 0.9]]), 1, 0.2, v + 100);
      for (let i = 0; i < tmp.length; i++) tmp[i] *= 0.45 + 0.55 * Math.max(0, Math.sin((i / SR) * TAU * 27));
      mix(out, tmp, 1, 0.01);
      return out;
    },
  },
  {
    id: 'vox.whee', bus: 'vox', count: 3, db: -20,
    render(v) {
      const out = buf(0.8);
      const b = P(560, v);
      aspirate(out, 0, 0.05, 0.25, 300 + v);
      syl(out, 0.03, 0.6, 'ee', 'ee', curve([[0, b], [0.45, b * 1.7], [0.6, b * 1.6]], 1.4), 1, 0.12, v + 110);
      return out;
    },
  },
  {
    id: 'vox.nom', bus: 'vox', count: 2, db: -21,
    render(v) {
      const out = buf(0.6);
      const b = P(600, v);
      for (let k = 0; k < 2; k++) syl(out, 0.01 + k * 0.2, 0.15, 'mm', 'oh', () => b * (1 + k * 0.08), 1, 0.08, v * 3 + k + 120, k === 1);
      return out;
    },
  },
  {
    id: 'vox.aww', bus: 'vox', count: 2, db: -21,
    render(v) {
      const out = buf(0.8);
      const b = P(640, v);
      syl(out, 0.01, 0.6, 'ah', 'oh', curve([[0, b * 1.25], [0.6, b * 0.85]]), 1, 0.2, v + 130);
      return out;
    },
  },
  {
    id: 'vox.hmm', bus: 'vox', count: 2, db: -22,
    render(v) {
      const out = buf(0.6);
      const b = P(500, v);
      syl(out, 0.01, 0.42, 'mm', 'mm', curve([[0, b], [0.3, b * 1.05], [0.42, b * 1.35]], 2), 1, 0.06, v + 140, true);
      return out;
    },
  },
  {
    id: 'vox.ouch', bus: 'vox', count: 3, db: -20, gapMs: 250,
    render(v) {
      const out = buf(0.4);
      const b = P(680, v);
      aspirate(out, 0, 0.03, 0.3, 310 + v);
      syl(out, 0.02, 0.17, 'oo', 'uh', curve([[0, b * 1.3], [0.17, b * 0.9]]), 1, 0.2, v + 150);
      return out;
    },
  },
  // ---- the interface ----
  {
    id: 'ui.open', bus: 'ui', count: 1, db: -27,
    render() {
      const out = buf(0.5);
      osc(out, { freq: (t) => 500 + 450 * Math.min(1, t / 0.08), dur: 0.12, amp: (t) => Math.sin(Math.PI * t / 0.12) * 0.5 });
      bell(out, 1319, 0.06, 0.2, 0.4);
      return out;
    },
  },
  {
    id: 'ui.close', bus: 'ui', count: 1, db: -28,
    render() {
      const out = buf(0.4);
      osc(out, { freq: (t) => 820 - 380 * Math.min(1, t / 0.09), dur: 0.12, amp: (t) => Math.sin(Math.PI * t / 0.12) * 0.5 });
      return out;
    },
  },
  {
    id: 'ui.tab', bus: 'ui', count: 2, db: -28, poly: 2,
    render(v) {
      const out = buf(0.25);
      hiss(out, 0, 0.07, (t) => Math.sin(Math.PI * t / 0.07) * 0.6, 'hp', 3200 + v * 500, 0.8, 330 + v);
      modal(out, 1175 + v * 100, [[1, 1, 0.04], [3.1, 0.2, 0.02]], 0.03, 0.5);
      return out;
    },
  },
  {
    id: 'ui.toggle.on', bus: 'ui', count: 1, db: -27,
    render() {
      const out = buf(0.35);
      modal(out, 660, [[1, 1, 0.06], [3, 0.2, 0.03]], 0, 0.7);
      modal(out, 990, [[1, 1, 0.08], [3, 0.2, 0.03]], 0.07, 0.7);
      return out;
    },
  },
  {
    id: 'ui.toggle.off', bus: 'ui', count: 1, db: -28,
    render() {
      const out = buf(0.35);
      modal(out, 880, [[1, 1, 0.06], [3, 0.2, 0.03]], 0, 0.7);
      modal(out, 587, [[1, 1, 0.08], [3, 0.2, 0.03]], 0.07, 0.7);
      return out;
    },
  },
  {
    id: 'ui.buy', bus: 'ui', count: 1, db: -21,
    render() {
      const out = buf(1.2);
      [1568, 2093, 2637, 3136].forEach((f, k) => bell(out, f, k * 0.06, 0.35, 0.7));
      hiss(out, 0.18, 0.4, (t) => Math.exp(-t * 8) * 0.12, 'hp', 6000, 0.7, 340);
      return reverb(out, 0.3, 0.8, 0.4);
    },
  },
  {
    id: 'ui.wear', bus: 'ui', count: 2, db: -24, poly: 1,
    render(v) {
      const out = buf(0.9);
      [0, 4, 7, 12].forEach((s, k) => pluck(out, semis(523 + v * 60, s), k * 0.06, 0.35, 0.5, 0.7, 350 + k + v * 7));
      return reverb(out, 0.2, 0.6, 0.4);
    },
  },
  {
    id: 'ui.goal', bus: 'ui', count: 1, db: -20,
    render() {
      const out = buf(1.8);
      [0, 4, 7, 12].forEach((s, k) => bell(out, semis(1047, s), k * 0.1, 0.4, 1.0));
      bell(out, semis(1047, 16), 0.42, 0.25, 1.2);
      for (let k = 0; k < 8; k++) bell(out, 3000 + k * 400, 0.45 + k * 0.05, 0.05, 0.4);
      return reverb(out, 0.35, 1, 0.35);
    },
  },
  {
    id: 'ui.sticker', bus: 'ui', count: 2, db: -25, poly: 2,
    render(v) {
      const out = buf(0.35);
      hiss(out, 0, 0.09, (t) => Math.sin(Math.PI * t / 0.09) * 0.6, 'bp', (t) => 2000 + t * 50000, 1.4, 360 + v);
      plop(out, 0.1, 200 + v * 30, 150, 0.04, 0.6);
      return out;
    },
  },
  {
    id: 'ui.shutter', bus: 'ui', count: 1, db: -24,
    render() {
      const out = buf(0.4);
      for (const at of [0, 0.075]) hiss(out, at, 0.018, (t) => Math.exp(-t * 200), 'hp', 2500, 0.7, 370 + at * 100);
      osc(out, { freq: 2300, start: 0.005, dur: 0.06, amp: (t) => Math.exp(-t * 60) * 0.15 });
      bell(out, 2637, 0.12, 0.1, 0.4);
      return out;
    },
  },
  {
    id: 'ui.nope', bus: 'ui', count: 1, db: -26,
    render() {
      const out = buf(0.5);
      modal(out, 392, [[1, 1, 0.1], [2, 0.3, 0.05]], 0, 0.7);
      modal(out, 330, [[1, 1, 0.14], [2, 0.3, 0.06]], 0.12, 0.7);
      return out;
    },
  },
  {
    id: 'ui.reset', bus: 'ui', count: 1, db: -23,
    render() {
      const out = buf(1.4);
      whoosh(out, 0, 0.8, 1600, 300, 0.5, 0.7, 380);
      bell(out, 784, 0.6, 0.3, 1.0);
      return reverb(out, 0.3, 1, 0.4);
    },
  },
  // ---- moments ----
  {
    id: 'sfx.rare', bus: 'sfx', count: 1, db: -19,
    render() {
      const out = buf(2.8);
      [0, 2, 4, 7, 9, 12].forEach((s, k) => bell(out, semis(1047, s), k * 0.09, 0.4, 1.2));
      const pad = buf(2.4);
      for (const s of [0, 4, 7, 11]) for (const d of [0.997, 1.003]) osc(pad, { type: 'saw', freq: semis(262, s) * d, dur: 2.4, amp: (t) => Math.min(1, t / 0.5) * Math.min(1, (2.4 - t) / 1.2) * 0.05 });
      biquad(pad, 'lp', 1300, 0.6);
      mix(out, pad, 1, 0.3);
      return reverb(out, 0.45, 1.3, 0.35);
    },
  },
  {
    id: 'sfx.twist', bus: 'sfx', count: 1, db: -23,
    render() {
      const out = buf(1.2);
      [[0, 0], [7, 0.12], [4, 0.24], [12, 0.42]].forEach(([s, at], k) => pluck(out, semis(587, s), at, 0.5, 0.6, 0.65, 390 + k));
      whoosh(out, 0.3, 0.5, 600, 1500, 0.5, 0.3, 395);
      return biquad(reverb(out, 0.25, 0.8, 0.4), 'hp', 30, 0.707);
    },
  },
  {
    id: 'sfx.pot', bus: 'sfx', count: 2, db: -23, poly: 1,
    render(v) {
      const out = buf(0.8);
      modal(out, 210 + v * 40, [[1, 1, 0.18], [2.35, 0.5, 0.1], [4.1, 0.25, 0.06], [6.7, 0.1, 0.04]], 0, 0.8);
      plop(out, 0, 140, 90, 0.06, 0.4);
      return reverb(out, 0.15, 0.5, 0.5);
    },
  },
  {
    id: 'sfx.glasses', bus: 'sfx', count: 1, db: -26,
    render() {
      const out = buf(0.5);
      modal(out, 3520, [[1, 1, 0.12], [2.7, 0.4, 0.06]], 0, 0.6);
      modal(out, 4186, [[1, 1, 0.1], [2.7, 0.4, 0.05]], 0.07, 0.5);
      return out;
    },
  },
  {
    id: 'sfx.wings', bus: 'sfx', count: 1, db: -27,
    render() {
      const out = buf(0.7);
      hiss(out, 0, 0.55, (t) => Math.sin(Math.PI * t / 0.55) * (0.4 + 0.6 * Math.max(0, Math.sin(t * TAU * 22))) * 0.6, 'bp', 900, 1.2, 410);
      return out;
    },
  },
  {
    id: 'sfx.pearls', bus: 'sfx', count: 1, db: -26,
    render() {
      const out = buf(0.8);
      const r = rng(420);
      for (let k = 0; k < 7; k++) modal(out, 2200 + r() * 2000, [[1, 1, 0.08], [2.4, 0.3, 0.04]], k * 0.05 + r() * 0.02, 0.4);
      return reverb(out, 0.2, 0.5, 0.4);
    },
  },
];
