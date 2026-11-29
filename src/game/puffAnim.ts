/**
 * Puff's animation (ART_AUDIO.md 1.6): clips are functions of time that fill a pose; the animator plays one looping
 * "base" clip and at most one one-shot "action" clip over it, cross-fading, then mood offsets (thirst, sadness, fright)
 * and the wind's bend on top. Nothing here touches three.js: the pose is copied onto a Dandy each frame.
 */
import { EYES, MOUTH, type Dandy } from '../assets/art/puff.ts';

export interface Pose {
  bendX: number; bendZ: number; rx: number; ry: number; rz: number; squash: number;
  aLift: number; aSwing: number; aCurl: number; bLift: number; bSwing: number; bCurl: number;
  eyes: number; mouth: number; mouthOpen: number; blush: number; brow: number; lookX: number; lookY: number;
  spread: number; shiver: number; cheeks: number;
}
const NUM: (keyof Pose)[] = ['bendX', 'bendZ', 'rx', 'ry', 'rz', 'squash', 'aLift', 'aSwing', 'aCurl', 'bLift', 'bSwing', 'bCurl', 'mouthOpen', 'blush', 'brow', 'lookX', 'lookY', 'spread', 'shiver', 'cheeks'];

export const newPose = (): Pose => ({
  bendX: 0, bendZ: 0, rx: -0.22, ry: 0, rz: 0, squash: 1, aLift: -0.6, aSwing: 0.3, aCurl: 0.8, bLift: -0.6, bSwing: 0.3, bCurl: 0.8,
  eyes: EYES.open, mouth: MOUTH.smile, mouthOpen: 0, blush: 0.45, brow: 0, lookX: 0, lookY: 0, spread: 1, shiver: 0, cheeks: 0,
});
function rest(p: Pose): void {
  Object.assign(p, newPose());
}

export interface Clip { id: string; dur: number; loop: boolean; pose(t: number, p: Pose): void }

const TAU = Math.PI * 2;
const { sin, cos, max, min } = Math;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => { const k = clamp01(v); return k * k * (3 - 2 * k); };
const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
/** 1 inside [a, b] with soft edges */
const win = (t: number, a: number, b: number, e = 0.08) => ramp(t, a - e, a) * (1 - ramp(t, b, b + e));
const blinkAt = (t: number, at: number) => Math.abs(t - at) < 0.07;

/** arms resting: a little sway */
function arms(p: Pose, t: number, k = 1): void {
  p.aLift = -0.6 + sin(t * TAU * 0.5) * 0.1 * k; p.bLift = -0.6 + sin(t * TAU * 0.5 + 1.3) * 0.1 * k;
  p.aCurl = 0.8 + sin(t * TAU * 0.5 + 0.4) * 0.15 * k; p.bCurl = 0.8 + sin(t * TAU * 0.5 + 1.9) * 0.15 * k;
}
function breathe(p: Pose, t: number, rate = 0.5, amt = 0.025): void {
  const b = sin(t * TAU * rate);
  p.squash *= 1 + b * amt;
  p.rx += b * amt * 0.5;
}

export const CLIPS: Clip[] = [
  { id: 'idle', dur: 4, loop: true, pose(t, p) {
    breathe(p, t);
    arms(p, t);
    p.rz = sin(t * TAU / 4) * 0.06;
    p.bendX = sin(t * TAU / 4 + 0.6) * 0.05;
    p.ry = sin(t * TAU / 8) * 0.12;
    p.lookX = sin(t * TAU / 4) * 0.4;
    if (blinkAt(t, 1.3) || blinkAt(t, 3.4)) p.eyes = EYES.happy;
  } },
  { id: 'happy', dur: 1.2, loop: true, pose(t, p) {
    const k = t / 1.2;
    p.rz = sin(k * TAU * 2) * 0.14; p.bendX = sin(k * TAU * 2) * 0.08;
    p.squash = 1 + sin(k * TAU * 2) * 0.05;
    p.aLift = 1.0 + sin(k * TAU * 2) * 0.3; p.bLift = 1.0 - sin(k * TAU * 2) * 0.3; p.aCurl = p.bCurl = 0.4;
    p.aSwing = p.bSwing = 0.3;
    p.eyes = EYES.happy; p.mouth = MOUTH.grin; p.mouthOpen = 0.6; p.blush = 0.85; p.cheeks = 1;
  } },
  { id: 'giggle', dur: 1.0, loop: false, pose(t, p) {
    const s = win(t, 0.05, 0.85) * sin(t * 44) * 0.08;
    p.rz = s; p.bendX = s * 0.6; p.squash = 1 + s * 0.5;
    p.aLift = 0.6; p.aSwing = 1.3; p.aCurl = 1.0; p.bLift = 0.6; p.bSwing = 1.3; p.bCurl = 1.0;   // leaves to her mouth
    p.eyes = EYES.happy; p.mouth = MOUTH.grin; p.mouthOpen = 0.4 + 0.3 * Math.abs(sin(t * 22)); p.blush = 1; p.cheeks = 1; p.shiver = 0.3;
  } },
  { id: 'pet', dur: 2, loop: true, pose(t, p) {
    breathe(p, t, 0.6, 0.03);
    p.rz = 0.18 + sin(t * TAU / 2) * 0.05; p.rx = -0.3;
    p.bendX = 0.06;
    p.eyes = EYES.happy; p.blush = 1; p.cheeks = 1; p.mouth = MOUTH.smile;
    p.aLift = 0.0; p.bLift = 0.0; p.aCurl = p.bCurl = 1.3; p.aSwing = p.bSwing = 1.2;
  } },
  { id: 'drink', dur: 1.6, loop: true, pose(t, p) {
    const k = t / 1.6;
    const sip = Math.max(0, sin(k * TAU * 2));
    p.rx = -0.05 + sip * 0.12; p.squash = 1 - sip * 0.04;
    p.eyes = EYES.happy; p.mouth = MOUTH.oh; p.mouthOpen = 0.3 + sip * 0.3; p.blush = 0.8;
    p.aLift = -0.2; p.bLift = -0.2;
  } },
  { id: 'sunbathe', dur: 3, loop: true, pose(t, p) {
    breathe(p, t, 0.33, 0.04);
    p.rx = -0.48; p.squash = 1.05;
    p.aLift = 1.2; p.bLift = 1.2; p.aSwing = -0.1; p.bSwing = -0.1; p.aCurl = p.bCurl = 0.2;
    p.eyes = EYES.happy; p.mouth = MOUTH.smile; p.blush = 0.7;
  } },
  { id: 'eat', dur: 0.9, loop: false, pose(t, p) {
    const h = sin(clamp01(t / 0.6) * Math.PI);
    p.squash = 1 + h * 0.1; p.rx = -0.3 - h * 0.1;
    p.aLift = 0.3 + h * 0.8; p.bLift = 0.3 + h * 0.8; p.aCurl = p.bCurl = 0.5;
    p.eyes = EYES.happy; p.mouth = MOUTH.grin; p.mouthOpen = 0.5; p.blush = 0.9;
  } },
  { id: 'scared', dur: 0.5, loop: true, pose(t, p) {
    const s = sin(t * 60) * 0.03;
    p.rz = s; p.bendX = s; p.squash = 0.95;
    p.aLift = 0.0; p.aSwing = 1.4; p.aCurl = 1.3; p.bLift = 0.0; p.bSwing = 1.4; p.bCurl = 1.3;  // hugging herself
    p.eyes = EYES.wide; p.mouth = MOUTH.oh; p.mouthOpen = 0.3; p.brow = -1; p.blush = 0.3; p.shiver = 0.8;
  } },
  { id: 'cover', dur: 1, loop: true, pose(t, p) {
    const s = sin(t * 50) * 0.02;
    p.rz = s; p.rx = 0.05; p.squash = 0.94;
    p.aLift = 0.85; p.aSwing = 1.42; p.aCurl = 1.0; p.bLift = 0.85; p.bSwing = 1.42; p.bCurl = 1.0;   // leaves over her face
    p.eyes = EYES.shut; p.mouth = MOUTH.flat; p.brow = -1; p.shiver = 0.5;
  } },
  { id: 'sneeze', dur: 2.2, loop: false, pose(t, p) {
    // ah (back) ... ah ... CHOO at 1.6 s
    const ah = ramp(t, 0.0, 0.5) * (1 - ramp(t, 0.6, 0.8)) + ramp(t, 0.85, 1.45) * (1 - ramp(t, 1.55, 1.62));
    const choo = win(t, 1.6, 1.85, 0.05);
    p.rx = -0.22 - ah * 0.35 + choo * 0.55; p.bendZ = -ah * 0.12 + choo * 0.3;
    p.squash = 1 + ah * 0.06 - choo * 0.1;
    p.eyes = choo > 0.3 ? EYES.shut : ah > 0.3 ? EYES.sleepy : EYES.open;
    p.mouth = choo > 0.3 ? MOUTH.sneeze : MOUTH.oh; p.mouthOpen = ah * 0.7;
    p.brow = ah > 0.3 ? 1 : 0; p.aLift = -0.2 + choo * 0.8; p.bLift = -0.2 + choo * 0.8;
  } },
  { id: 'sniffle', dur: 1.4, loop: false, pose(t, p) {
    // the sneeze that the tissue stopped: a sniff, then a relieved giggle
    p.rx = -0.3 + sin(t * 20) * 0.03 * (1 - ramp(t, 0.5, 0.7));
    p.eyes = t > 0.7 ? EYES.happy : EYES.sleepy; p.mouth = t > 0.7 ? MOUTH.grin : MOUTH.pout; p.mouthOpen = 0.3; p.blush = 0.9;
  } },
  { id: 'hiccup', dur: 0.6, loop: false, pose(t, p) {
    const j = win(t, 0.05, 0.18, 0.04);
    p.squash = 1 + j * 0.12; p.rx = -0.22 - j * 0.15;
    p.eyes = j > 0.3 ? EYES.wide : EYES.open; p.mouth = MOUTH.oh; p.mouthOpen = j * 0.6; p.brow = 1;
  } },
  { id: 'startle', dur: 0.9, loop: false, pose(t, p) {
    const up = win(t, 0.02, 0.25, 0.05);
    const shake = win(t, 0.25, 0.8) * sin(t * 50) * 0.05;
    p.squash = 1 + up * 0.16 - win(t, 0.25, 0.4, 0.05) * 0.1; p.rz = shake;
    p.aLift = -0.4 + up * 1.6; p.bLift = -0.4 + up * 1.6; p.aSwing = p.bSwing = 0.2; p.aCurl = p.bCurl = 0.3;
    p.eyes = EYES.wide; p.mouth = MOUTH.oh; p.mouthOpen = 0.7 * up + 0.3; p.brow = 1; p.shiver = 1;
  } },
  { id: 'byebye', dur: 2.0, loop: false, pose(t, p) {
    // looks up after a lost seed and waves one leaf
    p.rx = -0.45; p.ry = 0.3; p.rz = -0.1;
    p.bLift = 1.3 + sin(t * 9) * 0.3 * win(t, 0.3, 1.7); p.bSwing = 0.3; p.bCurl = 0.3;
    p.eyes = EYES.sad; p.mouth = MOUTH.pout; p.blush = 0.5; p.lookX = 0.6; p.lookY = 0.6;
  } },
  { id: 'bald', dur: 2, loop: true, pose(t, p) {
    breathe(p, t);
    p.aLift = 1.1; p.aSwing = 0.9; p.aCurl = 0.6; p.rz = 0.1;   // a leaf held to her cheek
    p.eyes = EYES.happy; p.mouth = MOUTH.pout; p.blush = 1; p.cheeks = 1; p.lookX = -0.3;
  } },
  { id: 'yawn', dur: 2.4, loop: false, pose(t, p) {
    const y = win(t, 0.3, 1.7, 0.3);
    p.rx = -0.22 - y * 0.25; p.squash = 1 + y * 0.06;
    p.aLift = -0.5 + y * 1.8; p.bLift = -0.5 + y * 1.8; p.aSwing = p.bSwing = -0.2 * y; p.aCurl = p.bCurl = 0.8 - y * 0.6;
    p.eyes = y > 0.3 ? EYES.shut : EYES.sleepy; p.mouth = MOUTH.yawn; p.mouthOpen = y; p.blush = 0.5;
  } },
  { id: 'sleep', dur: 4, loop: true, pose(t, p) {
    const b = sin(t * TAU / 4);
    p.rx = 0.15 + b * 0.03; p.rz = 0.2; p.squash = 1 + b * 0.03;
    p.bendX = 0.1; p.aLift = -0.8; p.bLift = -0.8; p.aCurl = p.bCurl = 1.0;
    p.eyes = EYES.happy; p.mouth = MOUTH.oh; p.mouthOpen = 0.1 + 0.1 * max(0, b); p.blush = 0.55; p.lookY = -0.5;
  } },
  { id: 'wake', dur: 1.6, loop: false, pose(t, p) {
    const s = win(t, 0.3, 1.1, 0.25);
    p.rx = -0.22 - s * 0.2; p.squash = 1 + s * 0.08;
    p.aLift = -0.5 + s * 1.8; p.bLift = -0.5 + s * 1.8; p.aCurl = p.bCurl = 0.8 - s * 0.6;
    p.eyes = t < 0.5 ? EYES.sleepy : blinkAt(t, 1.2) ? EYES.happy : EYES.open; p.mouth = MOUTH.smile; p.blush = 0.6;
  } },
  { id: 'huddle', dur: 0.6, loop: true, pose(t, p) {
    p.squash = 0.9; p.rx = 0.05; p.rz = sin(t * 30) * 0.01;
    p.aLift = 0.0; p.aSwing = 1.45; p.aCurl = 1.4; p.bLift = 0.0; p.bSwing = 1.45; p.bCurl = 1.4;
    p.eyes = EYES.shut; p.mouth = MOUTH.flat; p.brow = -0.5; p.spread = 0.3;
  } },
  { id: 'sing', dur: 1.5, loop: true, pose(t, p) {
    const k = t / 1.5;
    p.rz = sin(k * TAU) * 0.12; p.bendX = sin(k * TAU) * 0.07; p.rx = -0.32;
    p.aLift = 0.6 + sin(k * TAU) * 0.3; p.bLift = 0.6 - sin(k * TAU) * 0.3; p.aSwing = p.bSwing = 0.3; p.aCurl = p.bCurl = 0.5;
    p.eyes = EYES.happy; p.mouth = MOUTH.oh; p.mouthOpen = 0.35 + 0.35 * Math.abs(sin(k * TAU * 2)); p.blush = 0.8;
  } },
  { id: 'proud', dur: 1.6, loop: true, pose(t, p) {
    const k = t / 1.6;
    p.rx = -0.4; p.squash = 1.04 + sin(k * TAU) * 0.02;
    p.aLift = 1.35; p.bLift = 1.35; p.aSwing = p.bSwing = 0.0; p.aCurl = p.bCurl = 0.2;
    p.eyes = EYES.happy; p.mouth = MOUTH.grin; p.mouthOpen = 0.6; p.blush = 0.9; p.cheeks = 1;
  } },
  { id: 'wilt', dur: 3, loop: true, pose(t, p) {
    breathe(p, t, 0.33, 0.02);
    p.rx = 0.3; p.bendZ = 0.15; p.bendX = 0.12; p.squash = 0.96;
    p.aLift = -1.0; p.bLift = -1.0; p.aCurl = p.bCurl = 0.3;
    p.eyes = EYES.sleepy; p.mouth = MOUTH.pout; p.blush = 0.25;
  } },
  { id: 'wish', dur: 3.2, loop: false, pose(t, p) {
    // eyes shut, a deep breath in (1.5 s), the burst, a beaming wave
    const inb = ramp(t, 0.2, 1.5) * (1 - ramp(t, 1.6, 1.75));
    const after = ramp(t, 1.8, 2.2);
    p.squash = 1 + inb * 0.1; p.rx = -0.22 - inb * 0.2;
    p.eyes = t < 1.7 ? EYES.shut : EYES.happy; p.mouth = t < 1.7 ? MOUTH.flat : MOUTH.grin; p.mouthOpen = after * 0.7;
    p.aLift = -0.3 + after * 1.6 + sin(t * 9) * 0.25 * after; p.bLift = -0.3 + after * 1.3; p.aCurl = p.bCurl = 0.8 - after * 0.5; p.blush = 0.6 + after * 0.4; p.cheeks = after;
  } },
  { id: 'look', dur: 1.5, loop: true, pose(t, p) {
    breathe(p, t);
    arms(p, t, 0.5);
    p.eyes = blinkAt(t, 0.9) ? EYES.happy : EYES.open;
  } },
];
const BYID = new Map(CLIPS.map((c) => [c.id, c]));

const tmpA = newPose(), tmpB = newPose();

/** Plays Puff's clips. */
export class PuffAnimator {
  base = 'idle';
  private baseT = 0;
  private prevBase = 'idle';
  private prevBaseT = 0;
  private baseFade = 1;
  action: string | null = null;
  private actionT = 0;
  private actionW = 0;
  /** where the eyes should look (screen-ish, -1..1), or null to follow the clips */
  look: { x: number; y: number } | null = null;
  readonly pose = newPose();

  setBase(id: string): void {
    if (id === this.base) return;
    this.prevBase = this.base;
    this.prevBaseT = this.baseT;
    this.base = id;
    this.baseT = 0;
    this.baseFade = 0;
  }

  play(id: string): void {
    this.action = id;
    this.actionT = 0;
  }

  busy(): boolean {
    return this.action !== null;
  }

  update(dt: number): Pose {
    this.baseT += dt;
    this.prevBaseT += dt;
    this.baseFade = Math.min(1, this.baseFade + dt / 0.35);
    const b = BYID.get(this.base) ?? CLIPS[0];
    sample(b, this.baseT, tmpA);
    if (this.baseFade < 1) {
      sample(BYID.get(this.prevBase) ?? CLIPS[0], this.prevBaseT, tmpB);
      mixPose(tmpB, tmpA, smooth(this.baseFade), tmpA);
    }
    if (this.action) {
      const a = BYID.get(this.action);
      this.actionT += dt;
      if (!a || (!a.loop && this.actionT > a.dur)) this.action = null;
      else {
        this.actionW = Math.min(1, this.actionW + dt / 0.18);
        sample(a, this.actionT, tmpB);
        // the action fades out over its last 0.25 s
        const out = a.loop ? 1 : 1 - ramp(this.actionT, a.dur - 0.25, a.dur);
        mixPose(tmpA, tmpB, this.actionW * out, tmpA);
      }
    }
    if (!this.action) this.actionW = Math.max(0, this.actionW - dt / 0.25);
    if (this.look) {
      tmpA.lookX = tmpA.lookX * 0.3 + this.look.x * 0.7;
      tmpA.lookY = tmpA.lookY * 0.3 + this.look.y * 0.7;
    }
    Object.assign(this.pose, tmpA);
    return this.pose;
  }
}

function sample(c: Clip, t: number, out: Pose): void {
  rest(out);
  c.pose(c.loop ? t % c.dur : Math.min(t, c.dur), out);
}

function mixPose(a: Pose, b: Pose, k: number, out: Pose): void {
  for (const n of NUM) (out[n] as number) = (a[n] as number) + ((b[n] as number) - (a[n] as number)) * k;
  out.eyes = k > 0.5 ? b.eyes : a.eyes;
  out.mouth = k > 0.5 ? b.mouth : a.mouth;
}

/** Copy a pose onto a dandelion. */
export function applyPose(p: Pose, d: Dandy): void {
  d.bendX = p.bendX; d.bendZ = p.bendZ; d.rx = p.rx; d.ry = p.ry; d.rz = p.rz; d.squash = p.squash;
  d.aLift = p.aLift; d.aSwing = p.aSwing; d.aCurl = p.aCurl; d.bLift = p.bLift; d.bSwing = p.bSwing; d.bCurl = p.bCurl;
  d.eyes = p.eyes; d.mouth = p.mouth; d.mouthOpen = p.mouthOpen; d.blush = p.blush; d.brow = p.brow;
  d.lookX = p.lookX; d.lookY = p.lookY; d.spread = p.spread; d.shiver = p.shiver; d.cheeks = p.cheeks;
}
void cos; void min;
