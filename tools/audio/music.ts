/**
 * The music (ART_AUDIO.md 2.3): each piece is 16 bars in its own key, tempo and instruments, rendered as four looping
 * stereo stems the game fades in and out: calm (pad, bass, ostinato, melody), sparkle (music box countermelody),
 * tension (pizzicato, drone, a soft pulse) and night (a lullaby layer). Composed by a seeded generator: chord
 * progressions per piece, motifs that repeat (A A' B A), strong beats on chord tones.
 */
import { type Buf, SR, biquad, buf, hall, loopWrap, mixPan, modal, noise, osc, pluck, rng, stereo, type Stereo } from './synth.ts';

export interface Piece {
  id: string;
  /** MIDI note of the tonic */
  root: number;
  mode: 'major' | 'dorian' | 'mixolydian' | 'minor';
  bpm: number;
  beats: 3 | 4;
  /** 4-bar progressions as scale degrees (0 = I), played A A B A */
  progA: number[];
  progB: number[];
  lead: 'flute' | 'celesta' | 'kalimba' | 'harp' | 'glock' | 'musicbox';
  ost: 'harp' | 'kalimba' | 'pizz';
  choir?: boolean;
  seed: number;
}

export const PIECES: Piece[] = [
  { id: 'music.title', root: 65, mode: 'major', bpm: 76, beats: 3, progA: [0, 5, 3, 4], progB: [3, 4, 2, 5], lead: 'musicbox', ost: 'harp', seed: 1 },
  { id: 'music.w1', root: 67, mode: 'major', bpm: 88, beats: 4, progA: [0, 5, 3, 4], progB: [3, 0, 1, 4], lead: 'celesta', ost: 'harp', seed: 2 },
  { id: 'music.w2', root: 62, mode: 'major', bpm: 96, beats: 4, progA: [0, 3, 0, 4], progB: [5, 3, 1, 4], lead: 'kalimba', ost: 'kalimba', seed: 3 },
  { id: 'music.w3', root: 69, mode: 'mixolydian', bpm: 104, beats: 4, progA: [0, 6, 3, 0], progB: [3, 6, 0, 4], lead: 'flute', ost: 'harp', choir: true, seed: 4 },
  { id: 'music.w4', root: 64, mode: 'dorian', bpm: 80, beats: 4, progA: [0, 3, 0, 6], progB: [2, 3, 6, 4], lead: 'harp', ost: 'pizz', seed: 5 },
  { id: 'music.w5', root: 70, mode: 'major', bpm: 72, beats: 3, progA: [0, 2, 3, 4], progB: [5, 3, 1, 4], lead: 'glock', ost: 'harp', choir: true, seed: 6 },
  // the Meadow: a swaying waltz with the Dandelings' choir; the Wish: slow and starry; the flight: up and away
  { id: 'music.meadow', root: 60, mode: 'major', bpm: 80, beats: 3, progA: [0, 3, 4, 0], progB: [5, 3, 1, 4], lead: 'kalimba', ost: 'harp', choir: true, seed: 7 },
  { id: 'music.wish', root: 63, mode: 'major', bpm: 66, beats: 4, progA: [0, 2, 5, 4], progB: [3, 0, 3, 4], lead: 'celesta', ost: 'harp', choir: true, seed: 8 },
  { id: 'music.flight', root: 68, mode: 'major', bpm: 116, beats: 4, progA: [0, 4, 5, 3], progB: [1, 4, 0, 5], lead: 'flute', ost: 'kalimba', seed: 9 },
];
export const STEMS = ['calm', 'sparkle', 'tension', 'night'] as const;

const MODES: Record<Piece['mode'], number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10], minor: [0, 2, 3, 5, 7, 8, 10],
};
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

// ---- instruments: each adds a note into a mono buffer ---------------------------------------------

function flute(out: Buf, f: number, at: number, dur: number, amp: number, seed = 1): void {
  const env = (t: number) => Math.min(1, t / 0.07) * (t > dur - 0.12 ? Math.max(0, (dur - t) / 0.12) : 1);
  const vib = (t: number) => f * (1 + 0.006 * Math.min(1, Math.max(0, t - 0.15) * 4) * Math.sin(t * 2 * Math.PI * 5.2));
  osc(out, { freq: vib, start: at, dur, amp: (t) => env(t) * amp });
  osc(out, { freq: (t) => vib(t) * 2, start: at, dur, amp: (t) => env(t) * amp * 0.16 });
  osc(out, { freq: (t) => vib(t) * 3, start: at, dur, amp: (t) => env(t) * amp * 0.05 });
  const b = buf(dur);
  noise(b, { dur, amp: (t) => env(t) * amp * 0.08, seed });
  biquad(b, 'bp', f * 2, 2);
  for (let i = 0; i < b.length; i++) { const j = Math.round(at * SR) + i; if (j < out.length) out[j] += b[i]; }
}
const celesta = (out: Buf, f: number, at: number, amp: number) => modal(out, f, [[1, 1, 0.7], [2, 0.22, 0.35], [4.0, 0.08, 0.18], [6.9, 0.03, 0.08]], at, amp, 0.002);
const musicbox = (out: Buf, f: number, at: number, amp: number) => { modal(out, f, [[1, 1, 0.9], [2.0, 0.3, 0.45], [3.0, 0.12, 0.25], [5.4, 0.08, 0.12]], at, amp, 0.001); modal(out, f * 9.1, [[1, 0.15, 0.01]], at, amp); };
const glock = (out: Buf, f: number, at: number, amp: number) => modal(out, f, [[1, 1, 1.1], [2.76, 0.32, 0.4], [5.4, 0.14, 0.2]], at, amp, 0.001);
const kalimba = (out: Buf, f: number, at: number, amp: number, seed = 1) => { modal(out, f, [[1, 1, 0.55], [5.9, 0.12, 0.05], [2.0, 0.08, 0.2]], at, amp * 0.8, 0.002); pluck(out, f, at, 0.25, amp * 0.25, 0.2, seed); };
const harp = (out: Buf, f: number, at: number, amp: number, seed = 1) => pluck(out, f, at, 1.1, amp, 0.55, seed);
const pizz = (out: Buf, f: number, at: number, amp: number, seed = 1) => pluck(out, f, at, 0.22, amp, 0.3, seed);
function pad(out: Buf, f: number, at: number, dur: number, amp: number): void {
  const env = (t: number) => Math.min(1, t / 0.35) * (t > dur - 0.5 ? Math.max(0, (dur - t) / 0.5) : 1);
  const b = buf(dur);
  osc(b, { type: 'saw', freq: f * 1.003, dur, amp: (t) => env(t) * amp * 0.5 });
  osc(b, { type: 'saw', freq: f * 0.997, dur, amp: (t) => env(t) * amp * 0.5 });
  osc(b, { type: 'tri', freq: f * 0.5, dur, amp: (t) => env(t) * amp * 0.4 });
  biquad(b, 'lp', 1100, 0.6);
  biquad(b, 'lp', 1600, 0.5);
  for (let i = 0; i < b.length; i++) { const j = Math.round(at * SR) + i; if (j < out.length) out[j] += b[i]; }
}
function choir(out: Buf, f: number, at: number, dur: number, amp: number): void {
  const env = (t: number) => Math.min(1, t / 0.5) * (t > dur - 0.6 ? Math.max(0, (dur - t) / 0.6) : 1);
  const b = buf(dur);
  for (const d of [0.996, 1, 1.004]) osc(b, { type: 'saw', freq: (t) => f * d * (1 + 0.004 * Math.sin(t * 31 * d)), dur, amp: (t) => env(t) * amp * 0.33 });
  const a = b.slice();
  biquad(a, 'bp', 450, 3);
  biquad(b, 'bp', 1050, 4);
  for (let i = 0; i < b.length; i++) { const j = Math.round(at * SR) + i; if (j < out.length) out[j] += a[i] * 1.2 + b[i] * 0.5; }
}
function bass(out: Buf, f: number, at: number, dur: number, amp: number): void {
  osc(out, { type: 'tri', freq: f, start: at, dur, amp: (t) => Math.min(1, t / 0.01) * Math.exp(-t * 1.6) * amp });
  osc(out, { freq: f * 2, start: at, dur, amp: (t) => Math.min(1, t / 0.01) * Math.exp(-t * 3) * amp * 0.2 });
}
function thump(out: Buf, at: number, amp: number): void {
  osc(out, { freq: (t) => 95 * (1 - Math.min(0.4, t * 2)), start: at, dur: 0.4, amp: (t) => Math.min(1, t / 0.005) * Math.exp(-t * 9) * amp });
}

const LEADS: Record<Piece['lead'], (out: Buf, f: number, at: number, dur: number, amp: number, seed: number) => void> = {
  flute: (o, f, a, d, m, s) => flute(o, f, a, d, m * 0.8, s),
  celesta: (o, f, a, _d, m) => celesta(o, f, a, m),
  kalimba: (o, f, a, _d, m, s) => kalimba(o, f, a, m, s),
  harp: (o, f, a, _d, m, s) => harp(o, f, a, m, s),
  glock: (o, f, a, _d, m) => glock(o, f, a, m * 0.8),
  musicbox: (o, f, a, _d, m) => musicbox(o, f, a, m),
};

/** Render one piece's four stems (stereo, looping). */
export function renderPiece(p: Piece): Record<(typeof STEMS)[number], Stereo> {
  const r = rng(p.seed * 977);
  const scale = MODES[p.mode];
  const beat = 60 / p.bpm;
  const bar = beat * p.beats;
  const bars = 16;
  const L = bars * bar;
  const prog = [...p.progA, ...p.progA, ...p.progB, ...p.progA];
  // a note of the scale: degree d (any integer), octave o
  const note = (d: number, o: number) => p.root + (o - 4) * 12 + scale[((d % 7) + 7) % 7] + Math.floor(d / 7) * 12;
  const chord = (deg: number) => [deg, deg + 2, deg + 4];
  // ---- the melody: motif A (bars 1-2), varied, then B, then A ----
  const RHYTHMS4 = [[1, 1, 2], [0.5, 0.5, 1, 2], [1.5, 0.5, 1, 1], [2, 1, 1], [1, 1, 1, 1], [0.5, 0.5, 0.5, 0.5, 2], [1, 0.5, 0.5, 2]];
  const RHYTHMS3 = [[1, 1, 1], [2, 1], [1, 0.5, 0.5, 1], [1.5, 0.5, 1], [3]];
  const RH = p.beats === 4 ? RHYTHMS4 : RHYTHMS3;
  type N = { t: number; d: number; deg: number };
  const phrase = (b0: number, motif?: N[], vary = 0): N[] => {
    if (motif) return motif.map((n, k) => ({ t: n.t + (b0 - Math.floor(motif[0].t / bar)) * bar, d: n.d, deg: n.deg + (k === motif.length - 1 ? 0 : vary && k % 3 === 2 ? (r() < 0.5 ? 1 : -1) : 0) }));
    const out: N[] = [];
    let deg = chord(prog[b0])[Math.floor(r() * 3)] + 7;
    for (let b = b0; b < b0 + 2; b++) {
      const rh = RH[Math.floor(r() * RH.length)];
      let t = b * bar;
      rh.forEach((d, k) => {
        const strong = Math.abs((t - b * bar) % (beat * 2)) < 1e-6;
        if (k > 0) {
          const step = [-2, -1, -1, 1, 1, 2, 0][Math.floor(r() * 7)];
          deg += step;
          if (strong) {
            // pull to the nearest chord tone
            const tones = chord(prog[b]).flatMap((x) => [x + 7, x + 14]);
            deg = tones.reduce((a, c) => (Math.abs(c - deg) < Math.abs(a - deg) ? c : a), tones[0]);
          }
        }
        deg = Math.max(5, Math.min(15, deg));
        out.push({ t, d: d * beat, deg });
        t += d * beat;
      });
    }
    return out;
  };
  const A = phrase(0);
  const melody: N[] = [...A, ...phrase(2), ...phrase(4, A, 1), ...phrase(6)];
  const B = phrase(8);
  melody.push(...B, ...phrase(10), ...phrase(12, A, 0), ...phrase(14));
  // end the loop on the tonic
  const last = melody[melody.length - 1];
  last.deg = 7;
  // ---- render ----
  const calm = stereo(L + 3), sparkle = stereo(L + 3), tension = stereo(L + 3), night = stereo(L + 3);
  const tmp = () => buf(L + 3);
  // pad and bass (calm)
  const padB = tmp(), bassB = tmp(), ostB = tmp(), leadB = tmp(), choirB = tmp();
  prog.forEach((deg, b) => {
    const t = b * bar;
    for (const x of chord(deg)) pad(padB, hz(note(x, 3)), t, bar + 0.4, 0.09);
    bass(bassB, hz(note(deg, 2)), t, bar, 0.42);
    if (p.beats === 4) bass(bassB, hz(note(deg + (b % 2 ? 4 : 0), 2)), t + beat * 2, bar / 2, 0.28);
    if (p.choir && b % 2 === 0) for (const x of chord(deg)) choir(choirB, hz(note(x, 3)), t, bar * 2 + 0.3, 0.05);
    // the ostinato: arpeggios of the chord
    const pat = p.beats === 4 ? [0, 1, 2, 1, 0, 2, 1, 2] : [0, 1, 2, 1, 2, 1];
    pat.forEach((k, i) => {
      const f = hz(note(chord(deg)[k] + (i >= pat.length / 2 ? 7 : 0), 4));
      const at = t + i * (bar / pat.length);
      if (p.ost === 'harp') harp(ostB, f, at, 0.16, b * 17 + i);
      else if (p.ost === 'kalimba') kalimba(ostB, f, at, 0.2, b * 17 + i);
      else pizz(ostB, f, at, 0.2, b * 17 + i);
    });
  });
  const lead = LEADS[p.lead];
  melody.forEach((n, k) => lead(leadB, hz(note(n.deg, 3)), n.t, n.d, 0.34, k + 1));
  mixPan(calm, padB, -0.25, 1); mixPan(calm, padB, 0.25, 1);
  mixPan(calm, bassB, 0, 1);
  mixPan(calm, ostB, -0.35, 1);
  mixPan(calm, leadB, 0.15, 1);
  if (p.choir) { mixPan(calm, choirB, -0.4, 1); mixPan(calm, choirB, 0.4, 1); }
  // sparkle: a music box answering the melody, two octaves up, on the off-beats
  const spB = tmp();
  prog.forEach((deg, b) => {
    const t = b * bar;
    const steps = p.beats === 4 ? [0.5, 1.5, 2.5, 3.5] : [0.5, 1.5, 2.5];
    steps.forEach((s, i) => { if (r() < 0.7) musicbox(spB, hz(note(chord(deg)[(i + b) % 3] + 7, 5)), t + s * beat, 0.16); });
  });
  mixPan(sparkle, spB, 0.45, 1);
  // tension: pizzicato in eighths, a low drone, a soft pulse
  const tzB = tmp(), drB = tmp(), puB = tmp();
  prog.forEach((deg, b) => {
    const t = b * bar;
    for (let i = 0; i < p.beats * 2; i++) pizz(tzB, hz(note(chord(deg)[i % 3] + (i % 4 === 3 ? 7 : 0), 3)), t + i * beat / 2, 0.26, b * 31 + i);
    for (let i = 0; i < p.beats; i += 2) thump(puB, t + i * beat, 0.5);
  });
  osc(drB, { freq: hz(note(0, 2)), dur: L, amp: (t) => 0.1 * (0.8 + 0.2 * Math.sin(t * 0.7)) });
  osc(drB, { freq: hz(note(4, 2)), dur: L, amp: (t) => 0.05 * (0.8 + 0.2 * Math.sin(t * 0.5 + 1)) });
  biquad(drB, 'lp', 300, 0.7);
  mixPan(tension, tzB, -0.3, 1); mixPan(tension, drB, 0, 1); mixPan(tension, puB, 0, 1);
  // night: a slow celesta lullaby (every other melody note, longer), a soft high pad
  const ngB = tmp(), npB = tmp();
  melody.forEach((n, k) => { if (k % 2 === 0) celesta(ngB, hz(note(n.deg, 4)), n.t, 0.22); });
  prog.forEach((deg, b) => { for (const x of chord(deg)) pad(npB, hz(note(x, 4)), b * bar, bar + 0.4, 0.035); });
  mixPan(night, ngB, -0.2, 1); mixPan(night, npB, 0.3, 1);
  // rooms, then fold the tails onto the start so every stem loops seamlessly
  const done = (s: Stereo, wet: number): Stereo => {
    const h = hall(s, wet, 1.5, 0.4);
    return { l: loopWrap(h.l, L), r: loopWrap(h.r, L) };
  };
  return { calm: done(calm, 0.22), sparkle: done(sparkle, 0.35), tension: done(tension, 0.18), night: done(night, 0.4) };
}

export function pieceSeconds(p: Piece): number {
  return (16 * p.beats * 60) / p.bpm;
}
void buf;
