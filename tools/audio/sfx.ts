/**
 * Effects (ART_AUDIO.md 2.5): airy, glassy and soft. Each recipe renders variant v as a mono buffer.
 */
import { type Buf, SR, biquad, buf, curve, fade, fm, gain, loopWrap, mix, modal, noise, osc, pluck, reverb, rng } from './synth.ts';
import type { Recipe } from './voices.ts';

const TAU = Math.PI * 2;
const semis = (f: number, s: number) => f * 2 ** (s / 12);
const dec = (len: number, shape = 6) => (t: number) => (t < 0.004 ? t / 0.004 : Math.exp(-((t - 0.004) / len) * shape));

/** a little glass/bell tone */
export function bell(out: Buf, f: number, at: number, amp: number, len = 0.8): void {
  modal(out, f, [[1, 1, len * 0.5], [2.01, 0.35, len * 0.25], [3.02, 0.12, len * 0.15], [4.17, 0.06, len * 0.1]], at, amp);
}
/** filtered noise with an envelope */
export function hiss(out: Buf, at: number, dur: number, amp: (t: number) => number, type: 'lp' | 'hp' | 'bp', hz: number | ((t: number) => number), q = 0.8, seed = 1, pink = false): void {
  const tmp = buf(dur);
  noise(tmp, { dur, amp, seed, pink });
  biquad(tmp, type, hz, q);
  mix(out, tmp, 1, at);
}
/** a wind whoosh: noise through a moving band, swelling */
export function whoosh(out: Buf, at: number, dur: number, f0: number, f1: number, peak: number, amp: number, seed: number): void {
  const tmp = buf(dur);
  noise(tmp, { dur, amp: (t) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(t / dur, peak))), 1.6) * amp, seed, pink: true });
  biquad(tmp, 'bp', (t) => f0 + (f1 - f0) * Math.sin(Math.PI * Math.min(1, t / dur)), 0.9);
  // a gentle whistle riding on it
  const wh = buf(dur);
  osc(wh, { freq: (t) => (f0 + (f1 - f0) * Math.sin(Math.PI * Math.min(1, t / dur))) * 1.6, dur, amp: (t) => Math.pow(Math.sin(Math.PI * t / dur), 3) * amp * 0.035 });
  mix(out, tmp, 1, at);
  mix(out, wh, 1, at);
}

export const SFX: Recipe[] = [
  // ---- seeds ----
  {
    id: 'sfx.seed.pip', bus: 'sfx', count: 6, db: -25, poly: 4, gapMs: 30,
    render(v) {
      const out = buf(0.5);
      const f = semis(1568, [0, 2, 4, 7, 9, 12][v]);
      osc(out, { freq: (t) => f * (1 + 0.15 * Math.exp(-t * 40)), dur: 0.25, amp: dec(0.08, 5) });
      osc(out, { freq: f * 2.01, dur: 0.15, amp: (t) => dec(0.04, 5)(t) * 0.25 });
      hiss(out, 0.01, 0.35, (t) => Math.exp(-t * 9) * 0.25, 'hp', 5000, 0.7, v + 1);
      return reverb(out, 0.3, 0.8, 0.5);
    },
  },
  {
    id: 'sfx.catch', bus: 'sfx', count: 3, db: -21, poly: 3, gapMs: 60,
    render(v) {
      const out = buf(1.0);
      const base = [1047, 1175, 1319][v];
      [0, 4, 7, 12].forEach((s, k) => bell(out, semis(base, s), k * 0.055, 0.5 - k * 0.07, 0.9));
      hiss(out, 0, 0.6, (t) => Math.exp(-t * 6) * 0.15, 'hp', 7000, 0.7, v + 3);
      return reverb(out, 0.35, 1.0, 0.4);
    },
  },
  {
    id: 'sfx.pet', bus: 'sfx', count: 5, db: -27, poly: 2, gapMs: 120,
    render(v) {
      const out = buf(0.8);
      bell(out, semis(1319, [0, 2, 4, 7, 9][v]), 0, 0.6, 0.7);
      return reverb(out, 0.35, 1, 0.5);
    },
  },
  {
    id: 'sfx.whoosh.small', bus: 'sfx', count: 3, db: -26, poly: 2, gapMs: 100,
    render(v) {
      const out = buf(0.4);
      whoosh(out, 0, 0.3, 800, 2600, 0.7, 0.8, v + 5);
      return out;
    },
  },
  // ---- wind ----
  {
    id: 'sfx.wind.rise', bus: 'sfx', count: 3, db: -24, poly: 2,
    render(v) {
      const out = buf(1.8);
      const tmp = buf(1.6);
      noise(tmp, { dur: 1.6, amp: (t) => Math.pow(t / 1.6, 2.2), seed: v + 7, pink: true });
      biquad(tmp, 'bp', (t) => 300 + 1300 * Math.pow(t / 1.6, 1.5), 1.2);
      osc(tmp, { freq: (t) => 500 + 600 * (t / 1.6), dur: 1.6, amp: (t) => Math.pow(t / 1.6, 3) * 0.03 });
      // it rises into the gust: a 40 ms fade at the top, so it never stops with a click
      mix(out, fade(tmp, 0, 0.04));
      return out;
    },
  },
  {
    id: 'sfx.gust', bus: 'sfx', count: 4, db: -20, poly: 2, gapMs: 300,
    render(v) {
      const out = buf(2.2);
      whoosh(out, 0, 1.9, 350 + v * 60, 1500 + v * 150, 0.6, 1, v + 9);
      whoosh(out, 0.15, 1.5, 900, 3000, 0.5, 0.35, v + 19);
      return out;
    },
  },
  {
    id: 'sfx.rain.bed', bus: 'amb', count: 1, db: -30, loop: true,
    render() {
      const L = 4;
      const out = buf(L + 1);
      hiss(out, 0, L + 1, () => 0.4, 'hp', 1800, 0.6, 77, true);
      hiss(out, 0, L + 1, () => 0.25, 'lp', 900, 0.6, 78, true);
      const r = rng(5);
      for (let i = 0; i < 260; i++) {
        const at = r() * L;
        const f = 2000 + r() * 4000;
        osc(out, { freq: (t) => f * (1 - t * 3), start: at, dur: 0.03, amp: (t) => Math.exp(-t * 160) * (0.2 + r() * 0.3) });
      }
      return loopWrap(out, L);
    },
  },
  {
    id: 'sfx.rain.start', bus: 'sfx', count: 2, db: -26, poly: 1,
    render(v) {
      const out = buf(1.6);
      const r = rng(v + 30);
      for (let i = 0; i < 40; i++) {
        const at = Math.pow(r(), 0.6) * 1.4;
        const f = 1800 + r() * 3000;
        osc(out, { freq: (t) => f * (1 - t * 4), start: at, dur: 0.04, amp: (t) => Math.exp(-t * 120) * 0.5 });
      }
      return reverb(out, 0.25, 0.8, 0.4);
    },
  },
  {
    id: 'sfx.hail.start', bus: 'sfx', count: 2, db: -24, poly: 1,
    render(v) {
      const out = buf(1.4);
      const r = rng(v + 40);
      for (let i = 0; i < 50; i++) modal(out, 2200 + r() * 2500, [[1, 1, 0.02], [2.7, 0.4, 0.012]], r() * 1.3, 0.4 + r() * 0.4);
      return reverb(out, 0.2, 0.8, 0.4);
    },
  },
  {
    id: 'sfx.thunder', bus: 'sfx', count: 3, db: -18, poly: 1,
    render(v) {
      const out = buf(4);
      hiss(out, 0, 0.25, (t) => Math.exp(-t * 18), 'hp', 1500, 0.7, v + 50);
      const tmp = buf(3.8);
      noise(tmp, { dur: 3.8, amp: (t) => (t < 0.15 ? t / 0.15 : Math.exp(-(t - 0.15) * 1.1)) * (0.8 + 0.2 * Math.sin(t * 9 + v)), seed: v + 51, pink: true });
      biquad(tmp, 'lp', (t) => 500 * Math.exp(-t * 0.6) + 80, 0.8);
      biquad(tmp, 'lp', 400, 0.7);
      mix(out, tmp, 2.5);
      return out;
    },
  },
  {
    id: 'sfx.lightning', bus: 'sfx', count: 2, db: -27, poly: 1,
    render(v) {
      const out = buf(0.5);
      const r = rng(v + 55);
      for (let i = 0; i < 12; i++) hiss(out, r() * 0.25, 0.03, (t) => Math.exp(-t * 80), 'hp', 3000, 0.7, i + v * 20);
      return out;
    },
  },
  // ---- water ----
  {
    id: 'sfx.pour', bus: 'sfx', count: 2, db: -25, poly: 1, gapMs: 400,
    render(v) {
      const out = buf(1.4);
      hiss(out, 0, 1.3, (t) => Math.min(1, t * 10) * (1 - t / 1.3) * 0.5, 'bp', 1200, 1, v + 60);
      const r = rng(v + 61);
      for (let i = 0; i < 26; i++) {
        const at = r() * 1.2;
        const f = 500 + r() * 900;
        osc(out, { freq: (t) => f * (1 + t * 12), start: at, dur: 0.05, amp: (t) => Math.sin(Math.PI * t / 0.05) * 0.35 });
      }
      return out;
    },
  },
  {
    id: 'sfx.drip', bus: 'sfx', count: 3, db: -24, poly: 2,
    render(v) {
      const out = buf(0.5);
      const f = [1400, 1250, 1600][v];
      osc(out, { freq: (t) => f * (1 - Math.min(0.45, t * 6)), dur: 0.12, amp: dec(0.05, 4) });
      return reverb(out, 0.3, 0.7, 0.5);
    },
  },
  {
    id: 'sfx.squelch', bus: 'sfx', count: 1, db: -24,
    render() {
      const out = buf(0.5);
      hiss(out, 0, 0.35, (t) => Math.sin(Math.PI * t / 0.35) * (0.6 + 0.4 * Math.sin(t * 90)), 'bp', (t) => 400 + t * 800, 3, 70);
      return out;
    },
  },
  // ---- tools ----
  {
    id: 'sfx.compost', bus: 'sfx', count: 2, db: -24, poly: 1,
    render(v) {
      const out = buf(0.9);
      const r = rng(v + 80);
      for (let i = 0; i < 40; i++) hiss(out, r() * 0.6, 0.02, (t) => Math.exp(-t * 200) * (0.3 + r() * 0.5), 'bp', 2500 + r() * 2000, 2, i + v * 50);
      [0, 4, 7].forEach((s, k) => bell(out, semis(784, s), 0.35 + k * 0.08, 0.25, 0.5));
      return reverb(out, 0.25, 0.8, 0.5);
    },
  },
  {
    id: 'sfx.jar.down', bus: 'sfx', count: 1, db: -21,
    render() {
      const out = buf(1.6);
      modal(out, 1180, [[1, 1, 0.5], [2.32, 0.6, 0.3], [3.9, 0.35, 0.2], [5.6, 0.2, 0.12]], 0.02, 0.6);
      osc(out, { freq: (t) => 140 * (1 - t), dur: 0.12, amp: dec(0.05, 5) });
      return reverb(out, 0.3, 0.9, 0.4);
    },
  },
  {
    id: 'sfx.jar.up', bus: 'sfx', count: 1, db: -24,
    render() {
      const out = buf(1.2);
      modal(out, 1320, [[1, 1, 0.4], [2.32, 0.5, 0.25], [3.9, 0.3, 0.15]], 0, 0.4);
      whoosh(out, 0, 0.5, 500, 1800, 0.5, 0.5, 91);
      return reverb(out, 0.3, 0.9, 0.4);
    },
  },
  {
    id: 'sfx.jar.knock', bus: 'sfx', count: 1, db: -23,
    render() {
      const out = buf(0.8);
      for (let k = 0; k < 3; k++) modal(out, 1900, [[1, 1, 0.06], [2.3, 0.5, 0.04]], k * 0.16, 0.6);
      return reverb(out, 0.2, 0.6, 0.5);
    },
  },
  {
    id: 'sfx.leaf', bus: 'sfx', count: 2, db: -25, poly: 1,
    render(v) {
      const out = buf(0.6);
      const r = rng(v + 100);
      for (let i = 0; i < 22; i++) hiss(out, r() * 0.35, 0.03, (t) => Math.exp(-t * 90) * 0.5, 'bp', 3000 + r() * 2500, 2, i + v * 33);
      whoosh(out, 0, 0.4, 600, 1800, 0.5, 0.4, v + 101);
      return out;
    },
  },
  {
    id: 'sfx.umbrella.open', bus: 'sfx', count: 1, db: -22,
    render() {
      const out = buf(0.7);
      hiss(out, 0, 0.25, (t) => Math.exp(-t * 14), 'lp', 900, 0.7, 110, true);
      osc(out, { freq: (t) => 220 * (1 + t * 2), dur: 0.15, amp: dec(0.06, 4) });
      bell(out, 1568, 0.12, 0.2, 0.5);
      return reverb(out, 0.2, 0.7, 0.5);
    },
  },
  {
    id: 'sfx.umbrella.flip', bus: 'sfx', count: 1, db: -21,
    render() {
      const out = buf(0.9);
      hiss(out, 0, 0.2, (t) => Math.exp(-t * 18), 'bp', 1400, 1, 120);
      osc(out, { freq: (t) => 300 + 200 * Math.sin(t * 60) * Math.exp(-t * 6), start: 0.08, dur: 0.6, amp: dec(0.25, 3) });
      return out;
    },
  },
  {
    id: 'sfx.tissue', bus: 'sfx', count: 2, db: -26, poly: 1,
    render(v) {
      const out = buf(0.5);
      const r = rng(v + 130);
      for (let i = 0; i < 14; i++) hiss(out, r() * 0.3, 0.04, (t) => Math.exp(-t * 60) * 0.5, 'hp', 3500, 0.7, i + v * 21);
      return out;
    },
  },
  {
    id: 'sfx.hands', bus: 'sfx', count: 2, db: -26, poly: 1, gapMs: 200,
    render(v) {
      const out = buf(0.4);
      hiss(out, 0, 0.25, (t) => Math.sin(Math.PI * t / 0.25), 'lp', 700, 0.8, v + 140, true);
      return out;
    },
  },
  {
    id: 'sfx.hands.tired', bus: 'sfx', count: 1, db: -27,
    render() {
      const out = buf(0.6);
      hiss(out, 0, 0.5, (t) => (0.5 + 0.5 * Math.sin(t * 60)) * Math.sin(Math.PI * t / 0.5), 'lp', 600, 0.8, 150, true);
      return out;
    },
  },
  {
    id: 'sfx.flick', bus: 'sfx', count: 3, db: -23, poly: 2, gapMs: 60,
    render(v) {
      const out = buf(0.4);
      modal(out, [1800, 2100, 1600][v], [[1, 1, 0.03], [2.5, 0.4, 0.02]], 0, 0.7);
      whoosh(out, 0.01, 0.22, 900, 3000, 0.4, 0.5, v + 160);
      return out;
    },
  },
  {
    id: 'sfx.munch', bus: 'sfx', count: 2, db: -24, poly: 1,
    render(v) {
      const out = buf(0.6);
      for (let k = 0; k < 4; k++) hiss(out, k * 0.11, 0.05, (t) => Math.exp(-t * 70), 'bp', 2200 + k * 200, 2, k + v * 9);
      return out;
    },
  },
  {
    id: 'sfx.ladybug', bus: 'sfx', count: 1, db: -26,
    render() {
      const out = buf(0.7);
      hiss(out, 0, 0.6, (t) => (0.6 + 0.4 * Math.sin(t * TAU * 110)) * Math.sin(Math.PI * t / 0.6), 'bp', 1500, 1.5, 170);
      return out;
    },
  },
  {
    id: 'sfx.bubbles', bus: 'sfx', count: 2, db: -24, poly: 1,
    render(v) {
      const out = buf(1.4);
      hiss(out, 0, 0.5, (t) => Math.sin(Math.PI * t / 0.5) * 0.4, 'bp', 1200, 1, v + 180);
      const r = rng(v + 181);
      for (let i = 0; i < 9; i++) {
        const at = 0.3 + r() * 1;
        const f = 900 + r() * 1400;
        osc(out, { freq: (t) => f * (1 + t * 20), start: at, dur: 0.04, amp: (t) => Math.sin(Math.PI * t / 0.04) * 0.4 });
      }
      return reverb(out, 0.3, 0.7, 0.5);
    },
  },
  {
    id: 'sfx.lantern.on', bus: 'sfx', count: 1, db: -24,
    render() {
      const out = buf(1.2);
      modal(out, 2400, [[1, 1, 0.02]], 0, 0.6);
      osc(out, { freq: 220, start: 0.02, dur: 1.1, amp: (t) => Math.min(1, t * 3) * Math.exp(-t * 2) * 0.25 });
      osc(out, { freq: 330, start: 0.02, dur: 1.1, amp: (t) => Math.min(1, t * 3) * Math.exp(-t * 2) * 0.12 });
      return reverb(out, 0.3, 0.8, 0.5);
    },
  },
  {
    id: 'sfx.lantern.off', bus: 'sfx', count: 1, db: -26,
    render() {
      const out = buf(0.3);
      modal(out, 2200, [[1, 1, 0.02]], 0, 0.6);
      return out;
    },
  },
  {
    id: 'sfx.blanket', bus: 'sfx', count: 2, db: -26, poly: 1,
    render(v) {
      const out = buf(0.6);
      hiss(out, 0, 0.45, (t) => Math.sin(Math.PI * t / 0.45) * (0.7 + 0.3 * Math.sin(t * 40)), 'lp', 1400, 0.7, v + 190, true);
      return out;
    },
  },
  // ---- the house and the garden ----
  {
    id: 'sfx.window.open', bus: 'sfx', count: 2, db: -22, poly: 1,
    render(v) {
      const out = buf(1.2);
      // a wooden creak: a buzzy resonance sliding down
      const tmp = buf(0.8);
      osc(tmp, { type: 'saw', freq: (t) => 160 + 60 * Math.sin(t * 7 + v) - t * 40, dur: 0.8, amp: (t) => Math.sin(Math.PI * t / 0.8) * (0.5 + 0.5 * Math.sin(t * 180)) * 0.5 });
      biquad(tmp, 'bp', 900, 4);
      mix(out, tmp);
      modal(out, 1300, [[1, 1, 0.05], [2.4, 0.4, 0.03]], 0.0, 0.4);
      whoosh(out, 0.4, 0.7, 400, 1500, 0.4, 0.6, v + 200);
      return out;
    },
  },
  {
    id: 'sfx.window.close', bus: 'sfx', count: 2, db: -21, poly: 1,
    render(v) {
      const out = buf(0.7);
      osc(out, { freq: (t) => 120 * (1 - t), dur: 0.15, amp: dec(0.06, 5) });
      hiss(out, 0, 0.08, (t) => Math.exp(-t * 50), 'bp', 900, 1, v + 210);
      modal(out, 2300, [[1, 1, 0.04], [2.5, 0.4, 0.03]], 0.12, 0.5);
      return reverb(out, 0.2, 0.7, 0.5);
    },
  },
  {
    id: 'sfx.tap', bus: 'sfx', count: 1, db: -24,
    render() {
      const out = buf(0.5);
      osc(out, { freq: (t) => 1800 + 900 * Math.sin(t * 40), dur: 0.25, amp: (t) => Math.sin(Math.PI * t / 0.25) * 0.2 });
      return out;
    },
  },
  {
    id: 'sfx.bump', bus: 'sfx', count: 2, db: -24, poly: 2, gapMs: 200,
    render(v) {
      const out = buf(0.4);
      osc(out, { freq: (t) => (180 + v * 30) * (1 - t * 2), dur: 0.12, amp: dec(0.05, 5) });
      hiss(out, 0, 0.1, (t) => Math.exp(-t * 40) * 0.5, 'lp', 1200, 0.7, v + 220);
      return out;
    },
  },
  {
    id: 'sfx.bird.chirp', bus: 'sfx', count: 4, db: -22, poly: 2, gapMs: 150,
    render(v) {
      const out = buf(0.6);
      const r = rng(v + 230);
      const n = 2 + (v % 2);
      for (let k = 0; k < n; k++) {
        const f0 = 3000 + r() * 1500, f1 = f0 * (1.3 + r() * 0.4);
        fm(out, (t) => f0 + (f1 - f0) * Math.sin(Math.PI * Math.min(1, t / 0.07)), 2, (t) => 1.2 * Math.exp(-t * 20), k * 0.12, 0.08, (t) => Math.sin(Math.PI * Math.min(1, t / 0.08)) * 0.5);
      }
      return reverb(out, 0.2, 0.6, 0.5);
    },
  },
  {
    id: 'sfx.bird.hop', bus: 'sfx', count: 2, db: -28, poly: 2,
    render(v) {
      const out = buf(0.2);
      hiss(out, 0, 0.05, (t) => Math.exp(-t * 80), 'bp', 2000 + v * 300, 2, v + 240);
      return out;
    },
  },
  {
    id: 'sfx.bird.peck', bus: 'sfx', count: 2, db: -23, poly: 2,
    render(v) {
      const out = buf(0.2);
      modal(out, 2600 + v * 300, [[1, 1, 0.015], [2.2, 0.5, 0.01]], 0, 0.8);
      return out;
    },
  },
  {
    id: 'sfx.swat', bus: 'sfx', count: 2, db: -20, poly: 1,
    render(v) {
      const out = buf(0.5);
      whoosh(out, 0, 0.18, 700, 2400, 0.5, 0.8, v + 250);
      osc(out, { freq: (t) => 200 * (1 - t * 2), start: 0.15, dur: 0.12, amp: dec(0.05, 5) });
      return out;
    },
  },
  {
    id: 'sfx.bonk', bus: 'sfx', count: 2, db: -21, poly: 1,
    render(v) {
      const out = buf(0.6);
      modal(out, [520, 600][v], [[1, 1, 0.12], [1.5, 0.5, 0.08], [2.8, 0.2, 0.05]], 0, 0.8);
      osc(out, { freq: (t) => 300 * Math.exp(-t * 5), dur: 0.2, amp: dec(0.08, 4) });
      return out;
    },
  },
  {
    id: 'sfx.blocked', bus: 'sfx', count: 2, db: -22, poly: 1,
    render(v) {
      const out = buf(0.8);
      // a soft spring "boing": the hands (or the leaf) took it
      osc(out, { freq: (t) => 330 * (1 + 0.25 * Math.sin(t * 55) * Math.exp(-t * 5)) * (v ? 1.12 : 1), dur: 0.6, amp: dec(0.3, 3) });
      bell(out, v ? 1760 : 1568, 0.03, 0.2, 0.4);
      return out;
    },
  },
  {
    id: 'sfx.thump', bus: 'sfx', count: 2, db: -19, poly: 1,
    render(v) {
      const out = buf(0.8);
      osc(out, { freq: (t) => 90 * (1 - t), dur: 0.35, amp: dec(0.14, 4) });
      hiss(out, 0, 0.3, (t) => Math.exp(-t * 15), 'lp', 600, 0.7, v + 260, true);
      return out;
    },
  },
  {
    id: 'sfx.creak', bus: 'sfx', count: 2, db: -24, poly: 1,
    render(v) {
      const out = buf(1.2);
      const tmp = buf(1);
      osc(tmp, { type: 'saw', freq: (t) => 120 + 30 * Math.sin(t * 5 + v), dur: 1, amp: (t) => Math.sin(Math.PI * t) * (0.5 + 0.5 * Math.sin(t * 120)) * 0.5 });
      biquad(tmp, 'bp', 700, 5);
      mix(out, tmp);
      return out;
    },
  },
  {
    id: 'sfx.owl', bus: 'sfx', count: 2, db: -23, poly: 1,
    render(v) {
      const out = buf(1.4);
      for (let k = 0; k < 2; k++) {
        const tmp = buf(0.5);
        osc(tmp, { freq: (t) => (380 + v * 25) * (1 - t * 0.15), dur: 0.45, amp: (t) => Math.sin(Math.PI * t / 0.45) * 0.6 });
        noise(tmp, { dur: 0.45, amp: (t) => Math.sin(Math.PI * t / 0.45) * 0.05, seed: k + v });
        biquad(tmp, 'lp', 900, 0.7);
        mix(out, tmp, 1, k * 0.55);
      }
      return reverb(out, 0.4, 1.3, 0.5);
    },
  },
  {
    id: 'sfx.firework.whistle', bus: 'sfx', count: 2, db: -26, poly: 2,
    render(v) {
      const out = buf(1.4);
      osc(out, { freq: (t) => 900 + 1600 * t, dur: 1.2, amp: (t) => Math.min(1, t * 4) * (1 - t / 1.2) * 0.3 });
      hiss(out, 0, 1.2, (t) => Math.min(1, t * 4) * (1 - t / 1.2) * 0.2, 'hp', 3000, 0.7, v + 270);
      return out;
    },
  },
  {
    id: 'sfx.firework.bang', bus: 'sfx', count: 3, db: -18, poly: 2,
    render(v) {
      const out = buf(2.2);
      hiss(out, 0, 0.6, (t) => Math.exp(-t * 8), 'lp', 1500, 0.7, v + 280, true);
      osc(out, { freq: (t) => 70 * (1 - t * 0.5), dur: 0.5, amp: dec(0.18, 3) });
      const r = rng(v + 281);
      for (let i = 0; i < 40; i++) hiss(out, 0.3 + r() * 1.5, 0.02, (t) => Math.exp(-t * 150) * (0.2 + r() * 0.3), 'hp', 3000, 0.7, i + v * 41);
      return reverb(out, 0.35, 1.4, 0.4);
    },
  },
  {
    id: 'sfx.vacuum.rise', bus: 'sfx', count: 1, db: -21,
    render() {
      const out = buf(3.2);
      const tmp = buf(3);
      osc(tmp, { type: 'saw', freq: (t) => 95 + t * 10, dur: 3, amp: (t) => Math.pow(t / 3, 1.5) * 0.5 });
      noise(tmp, { dur: 3, amp: (t) => Math.pow(t / 3, 1.5) * 0.4, seed: 290 });
      biquad(tmp, 'lp', (t) => 400 + 1400 * (t / 3), 0.9);
      mix(out, fade(tmp, 0, 0.04));
      return out;
    },
  },
  {
    id: 'sfx.mower.rise', bus: 'sfx', count: 1, db: -21,
    render() {
      const out = buf(3.2);
      const tmp = buf(3);
      osc(tmp, { type: 'pulse', duty: 0.3, freq: (t) => 48 + t * 4, dur: 3, amp: (t) => Math.pow(t / 3, 1.4) * 0.5 });
      noise(tmp, { dur: 3, amp: (t) => Math.pow(t / 3, 1.4) * 0.3, seed: 295 });
      biquad(tmp, 'lp', (t) => 300 + 1000 * (t / 3), 0.9);
      // the pulse wave leans to one side: take the offset out (a thump), and fade the top (a click)
      biquad(tmp, 'hp', 30, 0.707);
      mix(out, fade(tmp, 0, 0.04));
      return out;
    },
  },
  {
    id: 'sfx.bee', bus: 'sfx', count: 1, db: -27, loop: true,
    render() {
      const L = 2;
      const out = buf(L + 0.5);
      const tmp = buf(L + 0.5);
      osc(tmp, { type: 'saw', freq: (t) => 205 + 8 * Math.sin(t * TAU * 3) + 4 * Math.sin(t * TAU * 7.3), dur: L + 0.5, amp: () => 0.5 });
      biquad(tmp, 'bp', 700, 1.3);
      biquad(tmp, 'lp', 1600, 0.7);
      mix(out, tmp);
      return loopWrap(out, L);
    },
  },
  {
    id: 'sfx.fly', bus: 'sfx', count: 1, db: -29, loop: true,
    render() {
      const L = 2;
      const out = buf(L + 0.5);
      const tmp = buf(L + 0.5);
      osc(tmp, { type: 'saw', freq: (t) => 290 + 25 * Math.sin(t * TAU * 5) + 12 * Math.sin(t * TAU * 11), dur: L + 0.5, amp: () => 0.5 });
      biquad(tmp, 'bp', 1100, 1.6);
      mix(out, tmp);
      return loopWrap(out, L);
    },
  },
  {
    id: 'sfx.flutter', bus: 'sfx', count: 2, db: -27, poly: 1,
    render(v) {
      const out = buf(0.8);
      hiss(out, 0, 0.7, (t) => Math.max(0, Math.sin(t * TAU * (11 + v))) * Math.sin(Math.PI * t / 0.7), 'lp', 900, 0.7, v + 300, true);
      return out;
    },
  },
  // ---- the Day ----
  {
    id: 'sfx.dusk', bus: 'sfx', count: 1, db: -22,
    render() {
      const out = buf(2.6);
      [0, 4, 7, 11, 14].forEach((s, k) => bell(out, semis(523, s), k * 0.16, 0.4, 1.4));
      return reverb(out, 0.4, 1.3, 0.4);
    },
  },
  ...[0, 1, 2, 3].map((stars): Recipe => ({
    id: `sfx.end.${stars}`, bus: 'sfx', count: 1, db: -20,
    render() {
      const out = buf(3.2);
      const phrases = [[0, -1, -3, -5], [0, 4, 7, 4], [0, 4, 7, 12], [0, 4, 7, 12, 16, 19]][stars];
      phrases.forEach((s, k) => { bell(out, semis(659, s), k * 0.13, 0.42, 1.5); pluck(out, semis(330, s), k * 0.13, 0.6, 0.25, 0.4, k + 1); });
      if (stars === 3) for (let k = 0; k < 8; k++) bell(out, semis(1568, [0, 4, 7, 12][k % 4]), 0.8 + k * 0.07, 0.12, 0.6);
      return reverb(out, 0.4, 1.3, 0.4);
    },
  })),
  // ---- the Meadow's music box: a little waltz on a steel comb that winds down at the end ----
  {
    id: 'sfx.musicbox', bus: 'sfx', count: 1, db: -21,
    render() {
      const out = buf(10.5);
      // a tine rings with the beam's partials (1, 6.27, 17.5) and the box's octave
      const tine = (f: number, at: number, amp: number) => {
        modal(out, f, [[1, 1, 1.3], [2.0, 0.07, 0.5], [6.27, 0.11, 0.1], [17.5, 0.025, 0.035]], at, amp, 0.001);
        hiss(out, at, 0.012, (t) => (1 - t / 0.012) * amp * 0.05, 'hp', 5000, 0.7, Math.round(f));
      };
      const tune = [[7, 4, 0], [2, 4, 7], [9, 7, 4], [5, 4, 2], [0, 4, 7], [12, 11, 9], [7, 5, 2], [0]];
      const bass = [0, -5, -3, -7, 0, -3, -5, 0];
      let t = 0.05;
      tune.forEach((bar, k) => {
        const beat = 0.34 + Math.max(0, k - 4) * 0.055;
        tine(semis(523, bass[k]), t, 0.3);
        bar.forEach((s, j) => tine(semis(1047, s), t + j * beat, 0.42));
        if (k === tune.length - 1) { tine(semis(1047, 12), t + 0.02, 0.22); tine(semis(1047, 4), t + 0.04, 0.18); }
        t += beat * 3;
      });
      return reverb(out, 0.32, 1.1, 0.4);
    },
  },
  // ---- the Meadow's wind chime: struck tubes (free-free bar modes) on a pentatonic scale ----
  {
    id: 'sfx.chime', bus: 'sfx', count: 2, db: -22,
    render(v) {
      const out = buf(5);
      const r = rng(41 + v * 7);
      const notes = [0, 2, 4, 7, 9, 12, 14, 16];
      for (let k = 0; k < 10; k++) {
        const at = k * 0.24 + r() * 0.2;
        const f = semis(880, notes[Math.floor(r() * notes.length)]);
        modal(out, f, [[1, 1, 1.6], [2.76, 0.38, 0.8], [5.4, 0.14, 0.35], [8.93, 0.05, 0.18]], at, (0.26 + r() * 0.2) * (1 - k * 0.05), 0.001);
      }
      return reverb(out, 0.38, 1.3, 0.35);
    },
  },
  // ---- interface ----
  {
    id: 'ui.tap', bus: 'ui', count: 3, db: -27, poly: 3, gapMs: 30,
    render(v) {
      const out = buf(0.3);
      modal(out, [880, 988, 784][v], [[1, 1, 0.05], [3.9, 0.3, 0.02], [9.2, 0.1, 0.01]], 0, 0.8);
      return out;
    },
  },
  {
    id: 'ui.star', bus: 'ui', count: 1, db: -21,
    render() {
      const out = buf(1.2);
      bell(out, 1319, 0, 0.6, 1.0);
      bell(out, 1976, 0.02, 0.25, 0.8);
      return reverb(out, 0.35, 1, 0.4);
    },
  },
];
void SR; void gain; void curve;
