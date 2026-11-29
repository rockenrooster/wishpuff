/**
 * The dandelion field (ART_AUDIO.md 1.4-1.5): draws any number of dandelions with faces. Puff alone in a Day is one
 * field of capacity 1 at hero detail; the Meadow's Dandelings are a second field at crowd detail.
 *
 *   const field = createDandelions(look, { capacity: 1, seeds: 150, bristles: 20, hero: true });
 *   const d = field.dandy(0);  d.x = 0; d.stage = STAGE.puff; ...      each frame: field.update(time);
 *   field.setAttached(0, seedIndex, false);                            a seed let go (the sim decides)
 *   field.seedTip(0, seedIndex, out)                                   where that seed's parachute is (for a flying copy)
 *
 * Per-dandelion state lives in a float texture (12 texels a row) that every instanced mesh reads in its vertex
 * shader: heads with faces, stems, leaves (rosette and two arm leaves), petals, bracts and seeds.
 */
import * as THREE from 'three';
import { GLSL_DEPTH_FS, GLSL_HEAD_FS, GLSL_HEAD_VS, GLSL_LIGHT } from './lighting.ts';
import type { Look } from './look.ts';

export const STAGE = { sprout: 0, bud: 1, bloom: 2, puff: 3 } as const;
export const EYES = { open: 0, happy: 1, sleepy: 2, sad: 3, wide: 4, shut: 5 } as const;
export const MOUTH = { smile: 0, oh: 1, grin: 2, flat: 3, yawn: 4, pout: 5, sneeze: 6 } as const;

/** Colours a dandelion can have: petals, fluff tint (most white), receptacle. Index 0 is the classic. */
export const DANDY_COLOURS = [
  { name: 'Classic gold', petal: 0xffd23a, base: 0xf09a12, fluff: 0xfffaf0 },
  { name: 'Cream', petal: 0xfff0b8, base: 0xf0c878, fluff: 0xfffdf6 },
  { name: 'Strawberry', petal: 0xff8fb8, base: 0xe85c8c, fluff: 0xffeef4 },
  { name: 'Lavender', petal: 0xc4a8ff, base: 0x9070e0, fluff: 0xf6f0ff },
  { name: 'Sky blue', petal: 0x8cc8ff, base: 0x4c90e8, fluff: 0xf0f8ff },
  { name: 'Mint', petal: 0x9ef0c4, base: 0x40c088, fluff: 0xf0fff6 },
  { name: 'Peach', petal: 0xffc49a, base: 0xf08a50, fluff: 0xfff6ee },
  { name: 'Coral', petal: 0xff8a7a, base: 0xe0504a, fluff: 0xfff0ee },
  { name: 'Silver', petal: 0xe4e8f0, base: 0xa8b0c4, fluff: 0xf8faff },
  { name: 'Moonglow', petal: 0xd8f4ff, base: 0x90c8ff, fluff: 0xe8fbff },
  { name: 'Rainbow', petal: 0xffd23a, base: 0xff70a0, fluff: 0xfffaf0 },
  { name: 'Golden', petal: 0xffc820, base: 0xe08a00, fluff: 0xfff4c8 },
];

export interface Dandy {
  /** where the stem leaves the soil */
  x: number; y: number; z: number;
  scale: number;
  /** heading, 0 faces +z (the camera) */
  yaw: number;
  stage: number;
  /** bud: tuft showing; bloom: petals open (0 = closed for the night) */
  open: number;
  /** puff: fluff spread 1, tucked in (huddle) 0.3 */
  spread: number;
  /** stem height before scale */
  stemH: number;
  /** stem tip offset (bend) in x and z, before scale */
  bendX: number; bendZ: number;
  /** head turn: tilt (x, negative = chin up), turn (y), roll (z) and a squash (1 = none, > 1 tall) */
  rx: number; ry: number; rz: number; squash: number;
  /** arm leaves (screen-left A, screen-right B): lift (rad), swing forward (rad), curl (rad over its length) */
  aLift: number; aSwing: number; aCurl: number;
  bLift: number; bSwing: number; bCurl: number;
  eyes: number; mouth: number; mouthOpen: number; blush: number;
  /** brows: -1 worried .. 0 .. 1 surprised */
  brow: number;
  /** where the eyes look, -1..1 */
  lookX: number; lookY: number;
  /** 0..1: thirsty droop, pale (no sun), shiver of the seeds */
  wilt: number; pale: number; shiver: number;
  colour: number;
  /** a squint of happiness on the cheeks, 0..1 */
  cheeks: number;
  /** hidden (not drawn) */
  hidden: boolean;
}

export interface FieldOptions {
  capacity: number;
  /** seeds on a full head */
  seeds: number;
  /** bristles on each seed's parachute */
  bristles: number;
  /** hero detail: more segments, real leaf teeth, more petals */
  hero: boolean;
}

export interface DandelionField {
  readonly object3d: THREE.Group;
  readonly capacity: number;
  readonly seedsPer: number;
  /** count of dandelions drawn (0 .. capacity) */
  count: number;
  dandy(i: number): Dandy;
  /** seed directions on the head (head space, unit) and their beak length factor */
  readonly seedDir: Float32Array;
  readonly seedLen: Float32Array;
  setAttached(i: number, seed: number, on: boolean): void;
  /** Lay out n seeds (at most seedsPer) evenly on dandelion i's head, all attached; the rest hidden. Returns the directions. */
  setLayout(i: number, n: number): Float32Array;
  attached(i: number, seed: number): boolean;
  /** Set a seed's hold look: 0 = firm, 1 = weak (droops and trembles). */
  setWeak(i: number, seed: number, weak: number): void;
  /** world position of a seed's parachute (the beak tip) and its direction, as drawn this frame */
  seedTip(i: number, seed: number, outPos: THREE.Vector3, outDir?: THREE.Vector3): THREE.Vector3;
  /** head centre and radius (world), as drawn this frame */
  head(i: number, out: THREE.Vector3): number;
  /** the head's orientation as drawn this frame */
  headQuat(i: number, out: THREE.Quaternion): THREE.Quaternion;
  update(time: number): void;
  dispose(): void;
}

const W = 12; // texels per dandelion row

export function newDandy(): Dandy {
  return {
    x: 0, y: 0, z: 0, scale: 1, yaw: 0, stage: STAGE.puff, open: 1, spread: 1, stemH: 0.85, bendX: 0, bendZ: 0,
    rx: -0.22, ry: 0, rz: 0, squash: 1, aLift: 0.2, aSwing: 0.2, aCurl: 0.8, bLift: 0.2, bSwing: 0.2, bCurl: 0.8,
    eyes: 0, mouth: 0, mouthOpen: 0, blush: 0.45, brow: 0, lookX: 0, lookY: 0, wilt: 0, pale: 0, shiver: 0, colour: 0,
    cheeks: 0, hidden: false,
  };
}

export { seedLayout } from '../../sim/layout.ts';
import { seedLayout } from '../../sim/layout.ts';

// ---- shared GLSL -------------------------------------------------------------------------------

/** Reads a dandelion's row from the state texture. */
const GLSL_DANDY = /* glsl */ `
uniform highp sampler2D uDandy;
uniform float uScale;
struct DandyData { vec3 base; float scale; vec3 head; float headR; vec3 ax; float squash; vec3 ay; float spread; vec3 az; float open;
  vec2 bend; float stemH; float wilt; vec4 armA; vec4 armB; vec4 face; vec4 face2; vec4 misc; vec4 misc2; };
DandyData dandyAt(int i){
  DandyData d;
  vec4 t0 = texelFetch(uDandy, ivec2(0, i), 0), t1 = texelFetch(uDandy, ivec2(1, i), 0), t2 = texelFetch(uDandy, ivec2(2, i), 0);
  vec4 t3 = texelFetch(uDandy, ivec2(3, i), 0), t4 = texelFetch(uDandy, ivec2(4, i), 0), t5 = texelFetch(uDandy, ivec2(5, i), 0);
  d.base = t0.xyz; d.scale = t0.w; d.head = t1.xyz; d.headR = t1.w; d.ax = t2.xyz; d.squash = t2.w; d.ay = t3.xyz; d.spread = t3.w;
  d.az = t4.xyz; d.open = t4.w; d.bend = t5.xy; d.stemH = t5.z; d.wilt = t5.w;
  d.armA = texelFetch(uDandy, ivec2(6, i), 0); d.armB = texelFetch(uDandy, ivec2(7, i), 0);
  d.face = texelFetch(uDandy, ivec2(8, i), 0); d.face2 = texelFetch(uDandy, ivec2(9, i), 0);
  d.misc = texelFetch(uDandy, ivec2(10, i), 0); d.misc2 = texelFetch(uDandy, ivec2(11, i), 0);
  return d;
}
// the stem's centre line: a quadratic from the base, bent at the tip
vec3 stemAt(DandyData d, float t){
  float h = d.stemH * (1.0 - 0.25 * dot(d.bend, d.bend) / max(d.stemH * d.stemH, 0.01));
  return d.base + vec3(d.bend.x * t * t, h * t, d.bend.y * t * t);
}
vec3 stemTan(DandyData d, float t){
  float h = d.stemH * (1.0 - 0.25 * dot(d.bend, d.bend) / max(d.stemH * d.stemH, 0.01));
  return nrmz(vec3(2.0 * d.bend.x * t, h, 2.0 * d.bend.y * t));
}
`;

const PALETTE_UNIFORMS = /* glsl */ `uniform vec3 uPetal[12]; uniform vec3 uPetalBase[12]; uniform vec3 uFluff[12];`;

// ---- heads (the face) --------------------------------------------------------------------------

const HEAD_VS = /* glsl */ `${GLSL_HEAD_VS}
${GLSL_DANDY}
in vec3 position; in vec3 normal; in float aIndex;
out vec3 vWorld; out vec3 vNormal; out vec3 vFace; out float vI;
flat out vec4 vF; flat out vec4 vF2; flat out vec4 vM; flat out float vStage; flat out float vOpen;
void main(){
  int i = int(aIndex + 0.5);
  DandyData d = dandyAt(i);
  vI = aIndex;
  if (d.misc.w > 0.5 || d.scale < 0.001) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec3 p = position * vec3(1.08, 0.97 * d.squash, 0.93);
  // the bud is a little egg: taller, narrower
  float stage = d.misc.x;
  if (stage < 1.5 && stage > 0.5) p *= vec3(0.92, 1.14, 0.9);
  vec3 wp = d.head + (d.ax * p.x + d.ay * p.y + d.az * p.z) * d.headR;
  vec3 n = nrmz(d.ax * normal.x / 1.08 + d.ay * normal.y / (0.97 * max(d.squash, 0.05)) + d.az * normal.z / 0.93);
  vWorld = wp; vNormal = n; vFace = position;
  vF = d.face; vF2 = d.face2; vM = d.misc; vStage = stage; vOpen = d.open;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;

const HEAD_FS = /* glsl */ `${GLSL_HEAD_FS}
${GLSL_LIGHT}
${PALETTE_UNIFORMS}
in vec3 vWorld; in vec3 vNormal; in vec3 vFace; in float vI;
flat in vec4 vF; flat in vec4 vF2; flat in vec4 vM; flat in float vStage; flat in float vOpen;
uniform vec3 uSkin, uBlush, uEye, uMouth, uBud, uFreckle;
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
void main(){
  vec3 n = normalize(vNormal);
  vec2 q = vFace.xy;
  float front = vFace.z;
  int colour = int(vM.y + 0.5);
  float pale = vF2.w;
  vec3 skin = uSkin;
  // the bud: wrapped in green sepals with pointed tips, a gold tuft peeking out of the top, her face in front
  if (vStage < 1.5 && vStage > 0.5) {
    float lon = atan2z(vFace.x, -vFace.z) / 6.2832 * 9.0;
    float tri = abs(fract(lon) - 0.5) * 2.0;
    float tipY = 0.5 + 0.32 * (1.0 - tri);
    vec3 sep = uBud * (0.82 + 0.18 * tri) * (0.9 + 0.1 * vFace.y);
    vec3 tuft = mix(vec3(1.0, 0.82, 0.2), vec3(1.0, 0.9, 0.35), fract(lon * 2.7));
    vec3 top = mix(sep * 1.1, tuft, step(0.2, vOpen));
    sep = mix(sep, top, smoothstep(tipY - 0.02, tipY + 0.02, vFace.y));
    float faceK = smoothstep(0.35, 0.62, front) * (1.0 - smoothstep(0.55, 0.75, vFace.y));
    skin = mix(sep, uSkin, faceK);
  }
  // receptacle dimples on the back and sides: where the seeds sit
  float pit = 0.0;
  if (front < 0.4) {
    vec3 c = vFace * 11.0;
    vec3 f = fract(c) - 0.5;
    pit = smoothstep(0.32, 0.12, length(f)) * smoothstep(0.4, 0.1, front) * 0.35;
  }
  vec3 alb = skin * (1.0 - pit * 0.25);
  alb = mix(alb, alb * vec3(0.92, 0.95, 0.8), pale * 0.5);
  vec3 glow = vec3(0.0);
  float gloss = 0.0;
  float eyes = vF.x, mouth = vF.y, mopen = vF.z, blush = vF.w;
  float brow = vF2.x; vec2 look = vF2.yz * 0.06;
  if (front > 0.05) {
    float sx = q.x < 0.0 ? -1.0 : 1.0;
    // cheeks
    vec2 cq = (q - vec2(sx * 0.5, -0.3)) / vec2(0.22, 0.15);
    alb = mix(alb, uBlush, smoothstep(1.0, 0.2, length(cq)) * (0.25 + 0.6 * blush));
    // freckles: seed dots on the cheeks
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      vec2 fp = vec2(sx * (0.44 + fk * 0.07), -0.2 - mod(fk, 2.0) * 0.06);
      alb = mix(alb, uFreckle, smoothstep(0.03, 0.018, length(q - fp)) * 0.6);
    }
    // eyes
    vec2 e = (q - vec2(sx * 0.3, 0.0)) / vec2(0.15, 0.2);
    float d = length(e);
    float aa = clamp(fwidth(d) * 1.2, 0.01, 0.4);
    if (eyes < 0.5 || (eyes > 3.5 && eyes < 4.5)) {
      float wide = eyes > 3.5 ? 1.12 : 1.0;
      d /= wide;
      float m = smoothstep(1.0 + aa, 1.0 - aa, d);
      vec2 el = e - look * 6.0;
      vec3 ecol = mix(uEye, vec3(0.32, 0.2, 0.14), smoothstep(-0.2, 0.95, -el.y) * 0.55);
      ecol += vec3(0.26, 0.2, 0.12) * smoothstep(0.55, 0.95, d) * smoothstep(0.2, -0.8, e.y);
      float c1 = smoothstep(0.34 + aa, 0.34 - aa, length(e - vec2(-0.3, 0.32) - look * 3.0));
      float c2 = smoothstep(0.16 + aa, 0.16 - aa, length(e - vec2(0.28, -0.32) - look * 3.0));
      alb = mix(alb, ecol, m); glow = vec3(1.0) * max(c1, c2 * 0.85) * m; gloss = m;
    } else if (eyes < 1.5) {
      float y = e.y + 0.25 - 0.55 * (1.0 - e.x * e.x);
      alb = mix(alb, uEye, smoothstep(0.26 + aa, 0.12, abs(y)) * smoothstep(1.08, 0.88, abs(e.x)));
    } else if (eyes < 2.5) {
      float m = smoothstep(1.0 + aa, 1.0 - aa, d) * smoothstep(0.05 + aa, 0.05 - aa, e.y);
      alb = mix(alb, uEye, m);
      alb = mix(alb, uEye, smoothstep(0.12 + aa, 0.04, abs(e.y - 0.06)) * smoothstep(1.05, 0.9, abs(e.x)));
      glow = vec3(1.0) * smoothstep(0.16 + aa, 0.16 - aa, length(e - vec2(0.3, -0.42))) * m * 0.8; gloss = m;
    } else if (eyes < 3.5) {
      float lid = e.y - (0.32 - 0.5 * e.x * sx);
      float m = smoothstep(1.0 + aa, 1.0 - aa, d) * smoothstep(aa, -aa, lid);
      vec3 ecol = mix(uEye, vec3(0.32, 0.2, 0.14), smoothstep(-0.2, 0.95, -e.y) * 0.55);
      alb = mix(alb, ecol, m);
      glow = vec3(1.0) * (smoothstep(0.3 + aa, 0.3 - aa, length(e - vec2(-0.22, -0.05))) + smoothstep(0.16 + aa, 0.16 - aa, length(e - vec2(0.3, -0.42)))) * m; gloss = m;
    } else {
      // shut tight: little arcs the other way (squeezed)
      float y = e.y - 0.1 + 0.4 * (1.0 - e.x * e.x);
      alb = mix(alb, uEye, smoothstep(0.24 + aa, 0.1, abs(y)) * smoothstep(1.0, 0.82, abs(e.x)));
    }
    // brows: short soft strokes, tilted by worry (-) or lifted by surprise (+)
    {
      vec2 bc = vec2(sx * 0.3, 0.32 + max(brow, 0.0) * 0.08);
      vec2 dir = vec2(sx * 0.09, -brow * 0.05 * (brow < 0.0 ? -1.0 : 0.3));
      float bd = sdSeg(q, bc - dir, bc + dir);
      alb = mix(alb, uMouth * 0.9, smoothstep(0.03, 0.016, bd) * 0.7 * smoothstep(0.1, 0.4, abs(brow) + 0.25));
    }
    // mouth
    vec2 mq = q - vec2(0.0, -0.36);
    float mw = 0.0;
    if (mouth < 0.5) {
      // a small "w"-ish smile: two little arcs
      float w1 = abs(length(mq - vec2(0.055, 0.04)) - 0.055) + step(0.04, mq.y) * 1.0;
      float w2 = abs(length(mq - vec2(-0.055, 0.04)) - 0.055) + step(0.04, mq.y) * 1.0;
      mw = smoothstep(0.022, 0.01, min(w1, w2));
      if (mopen > 0.05) mw = max(mw, smoothstep(1.0, 0.85, length(mq / vec2(0.06, 0.02 + 0.06 * mopen) + vec2(0.0, 0.4))));
    } else if (mouth < 1.5) {
      mw = smoothstep(1.0, 0.86, length(mq / vec2(0.045 + 0.02 * mopen, 0.04 + 0.05 * mopen)));
    } else if (mouth < 2.5) {
      // a grin: a D shape
      vec2 g = mq / vec2(0.1, 0.07 + 0.04 * mopen);
      mw = smoothstep(1.0, 0.85, length(g)) * step(g.y, 0.05);
    } else if (mouth < 3.5) {
      mw = smoothstep(0.02, 0.01, sdSeg(mq, vec2(-0.05, 0.0), vec2(0.05, 0.0)));
    } else if (mouth < 4.5) {
      mw = smoothstep(1.0, 0.86, length(mq / vec2(0.07, 0.1 * max(mopen, 0.3))));
    } else if (mouth < 5.5) {
      // pout: a small wobbly line, lower corners
      float yy = mq.y + 0.02 - 0.6 * mq.x * mq.x / 0.01 * 0.01;
      mw = smoothstep(0.02, 0.01, abs(yy)) * step(abs(mq.x), 0.045);
    } else {
      // sneeze scrunch: a tiny tight o
      mw = smoothstep(0.035, 0.02, abs(length(mq) - 0.03));
    }
    vec3 mcol = mix(uMouth, vec3(0.95, 0.45, 0.5), step(0.5, mouth) * (1.0 - step(2.5, mouth)) * 0.5 + step(3.5, mouth) * (1.0 - step(4.5, mouth)) * 0.4);
    alb = mix(alb, mcol, mw);
  }
  Surf s; s.albedo = alb; s.n = n; s.wrap = 0.7; s.shin = mix(24.0, 160.0, gloss); s.spec = mix(0.08, 0.9, gloss); s.refl = 0.08 + 0.22 * gloss;
  s.trans = 0.4; s.rim = 0.45; s.ao = 1.0 - pit * 0.6; s.transCol = vec3(1.0, 0.9, 0.7);
  vec3 col = shade(s, vWorld);
  // her face always catches a soft light from the room (the camera side): she reads even against the window
  col += alb * (uSky * 0.35 + uFillCol * 0.5) * smoothstep(-0.2, 0.8, front);
  col += glow * (0.5 + 0.5 * dot(uKeyCol + uSky, vec3(0.33)));
  fragColor = finish(col, vWorld);
}`;

// ---- stems -------------------------------------------------------------------------------------

const STEM_VS = /* glsl */ `${GLSL_HEAD_VS}
${GLSL_DANDY}
in vec3 position; in float aIndex;
out vec3 vWorld; out vec3 vNormal; out float vT; flat out float vPale;
void main(){
  int i = int(aIndex + 0.5);
  DandyData d = dandyAt(i);
  if (d.misc.w > 0.5 || d.scale < 0.001) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float t = position.y, a = position.x;
  // a sprout's stem is short and thin
  float sproutK = d.misc.x < 0.5 ? 0.55 : 1.0;
  vec3 c = stemAt(d, t * 0.98);
  vec3 tg = stemTan(d, t);
  vec3 n1 = nrmz(cross(tg, vec3(0.0, 0.0, 1.0)));
  vec3 n2 = cross(n1, tg);
  float r = 0.055 * d.scale * sproutK * (1.0 - 0.22 * t) * (1.0 + 0.6 * smoothstep(0.15, 0.0, t));
  vec3 rn = n1 * cos(a) + n2 * sin(a);
  vec3 wp = c + rn * r;
  vWorld = wp; vNormal = rn; vT = t; vPale = d.face2.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;

const STEM_FS = /* glsl */ `${GLSL_HEAD_FS}
${GLSL_LIGHT}
in vec3 vWorld; in vec3 vNormal; in float vT; flat in float vPale;
uniform vec3 uStem, uStemBase;
void main(){
  vec3 n = normalize(vNormal);
  vec3 alb = mix(uStemBase, uStem, smoothstep(0.0, 0.35, vT));
  alb *= 0.92 + 0.08 * sin(vT * 90.0 + vWorld.x * 30.0);   // fine ribs
  alb = mix(alb, alb * vec3(1.0, 0.95, 0.75), vPale * 0.5);
  Surf s; s.albedo = alb; s.n = n; s.wrap = 0.6; s.shin = 40.0; s.spec = 0.12; s.refl = 0.1;
  s.trans = 0.45; s.rim = 0.55; s.ao = 0.75 + 0.25 * smoothstep(0.0, 0.3, vT); s.transCol = vec3(0.6, 1.0, 0.4);
  fragColor = finish(shade(s, vWorld), vWorld);
}`;

// ---- leaves (rosette and arms) -----------------------------------------------------------------

/**
 * A leaf lies along +u from its root, bent as a circular arc in the plane of its direction: angle(u) = lift + curl*u.
 * Instance aLeaf: dandy index, kind (0 rosette, 1 arm A, 2 arm B, 3 cotyledon), azimuth, length. aLeaf2: lift, curl,
 * width, phase.
 */
const LEAF_VS = /* glsl */ `${GLSL_HEAD_VS}
${GLSL_DANDY}
uniform vec3 uWind;
uniform float uTime;
in vec3 position; in vec4 aLeaf; in vec4 aLeaf2;
out vec3 vWorld; out vec3 vNormal; out vec2 vUv; flat out float vKind; flat out float vPale; flat out float vWilt;
vec3 arcPoint(float u, float lift, float curl, float L){
  float th0 = lift, th = lift + curl * u;
  if (abs(curl) < 0.001) return vec3(cos(th0), sin(th0), 0.0) * u * L;
  float r = L / curl;
  return vec3(r * (sin(th) - sin(th0)), r * (cos(th0) - cos(th)), 0.0);
}
void main(){
  int i = int(aLeaf.x + 0.5);
  DandyData d = dandyAt(i);
  float kind = aLeaf.y;
  vKind = kind; vPale = d.face2.w; vWilt = d.wilt;
  if (d.misc.w > 0.5 || d.scale < 0.001) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float stage = d.misc.x;
  // sprouts show only the two cotyledons; others hide them
  if ((stage < 0.5) != (kind > 2.5)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float u = position.x, v = position.z;
  float L = aLeaf.w * d.scale, Wd = aLeaf2.z * d.scale;
  float lift = aLeaf2.x, curl = aLeaf2.y;
  float az = aLeaf.z;
  vec3 root;
  vec3 fwd, side;
  float yaw = d.misc2.x;
  float sway = sin(uTime * 1.3 + aLeaf2.w * 6.28) * 0.05 + uWind.x * 0.05 * (0.5 + u);
  if (kind > 2.5) {
    // a sprout's two round seed leaves, out to the sides at the top of its little stem
    root = stemAt(d, 0.86);
    float a = az + yaw;
    fwd = vec3(sin(a), 0.0, cos(a));
    side = vec3(cos(a), 0.0, -sin(a));
    curl += sway;
  } else if (kind > 0.5) {
    // an arm: from the stem at 78%, its pose from the dandy row
    vec4 arm = kind < 1.5 ? d.armA : d.armB;
    float sgn = kind < 1.5 ? -1.0 : 1.0;
    // little leaf hands under her chin, in front of the fluff
    root = d.head - d.ay * d.headR * 0.74 + d.az * d.headR * 0.55 + d.ax * sgn * d.headR * 0.36;
    lift = arm.x - d.wilt * 0.5; curl = arm.z;
    float sw = arm.y;
    vec3 sx = nrmz(vec3(d.ax.x, 0.0, d.ax.z)), sz = nrmz(vec3(d.az.x, 0.0, d.az.z));
    fwd = nrmz(sx * sgn * cos(sw) + sz * sin(sw));
    side = vec3(-fwd.z, 0.0, fwd.x) * sgn;
    curl += sway * 0.5;
  } else {
    root = d.base + vec3(0.0, 0.01, 0.0);
    float a = az + yaw;
    fwd = vec3(sin(a), 0.0, cos(a));
    side = vec3(cos(a), 0.0, -sin(a));
    lift -= d.wilt * 0.3;
    curl += sway - d.wilt * 0.4;
  }
  // leaf frame: fwd along, up; the arc lives in the (fwd, up) plane
  vec3 ap = arcPoint(u, lift, curl, L);
  float th = lift + curl * u;
  vec3 tang = fwd * cos(th) + vec3(0.0, 1.0, 0.0) * sin(th);
  // her hands turn their palms to the camera, whatever the pose (a raised leaf would otherwise be seen edge-on)
  if (kind > 0.5 && kind < 2.5) {
    vec3 sd = cross(tang, d.az);
    if (dot(sd, sd) > 0.04) side = normalize(sd) * sign(dot(normalize(sd), side) + 0.001);
  }
  vec3 nrm = nrmz(cross(side, tang));
  if (nrm.y < -0.2 && kind < 0.5) nrm = -nrm;
  // cup across the leaf
  float cup = v * v * 0.18 * Wd;
  vec3 wp = root + fwd * ap.x + vec3(0.0, ap.y, 0.0) + side * v * Wd + nrm * cup;
  vWorld = wp; vNormal = nrmz(nrm - side * v * 0.4); vUv = vec2(u, v);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;

const LEAF_FS = /* glsl */ `${GLSL_HEAD_FS}
${GLSL_LIGHT}
in vec3 vWorld; in vec3 vNormal; in vec2 vUv; flat in float vKind; flat in float vPale; flat in float vWilt;
uniform vec3 uLeaf, uLeafDeep, uMidrib;
uniform float uTeeth;
void main(){
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  float u = vUv.x, v = vUv.y;
  // fine teeth along the edge when the geometry has none (crowd detail): cut by discard
  if (uTeeth < 0.5 && vKind < 2.5) {
    float tooth = 1.0 - fract(u * 5.0 + 0.15);
    float w = mix(0.55, 1.0, tooth) * smoothstep(1.0, 0.82, u);
    if (abs(v) > w) discard;
  }
  float mid = smoothstep(0.09, 0.0, abs(v)) * smoothstep(0.98, 0.6, u);
  float veins = smoothstep(0.06, 0.0, abs(fract((u - abs(v) * 0.5) * 7.0) - 0.5) - 0.44) * (1.0 - mid) * 0.5;
  vec3 alb = mix(uLeafDeep, uLeaf, 0.35 + 0.65 * smoothstep(0.0, 0.9, u) * (1.0 - abs(v) * 0.3));
  if (vKind > 2.5) alb = mix(uLeaf, vec3(0.75, 0.9, 0.45), 0.35);   // cotyledons: rounder, paler
  alb = mix(alb, uMidrib, mid * 0.8 + veins * 0.25);
  alb = mix(alb, alb * vec3(1.05, 0.92, 0.55), vPale * 0.45 + vWilt * 0.3);
  Surf s; s.albedo = alb; s.n = n; s.wrap = 0.55; s.shin = 60.0; s.spec = 0.22; s.refl = 0.12;
  s.trans = 0.5; s.rim = 0.35; s.ao = 0.6 + 0.4 * smoothstep(0.0, 0.4, u); s.transCol = vec3(0.55, 1.0, 0.35);
  fragColor = finish(shade(s, vWorld), vWorld);
}`;

// ---- petals and bracts -------------------------------------------------------------------------

/**
 * Petals (bloom) and bracts (the green leaves round a bud, bent down under a puff). Instance aP: dandy, azimuth
 * round the face, ring (0 = outer), kind (0 petal, 1 bract). aP2: length, width, phase, tilt jitter.
 */
const PETAL_VS = /* glsl */ `${GLSL_HEAD_VS}
${GLSL_DANDY}
uniform float uTime;
uniform vec3 uWind;
in vec3 position; in vec4 aP; in vec4 aP2;
out vec3 vWorld; out vec3 vNormal; out vec2 vUv; flat out float vKind; flat out float vColour; flat out float vRing; flat out vec3 vTip; flat out vec3 vBase; flat out float vRand;
${PALETTE_UNIFORMS}
void main(){
  int i = int(aP.x + 0.5);
  DandyData d = dandyAt(i);
  float kind = aP.w;
  float stage = d.misc.x;
  vKind = kind; vColour = d.misc.y; vRing = aP.z;
  int ci = int(d.misc.y + 0.5);
  vTip = uPetal[ci]; vBase = uPetalBase[ci]; vRand = aP2.z;
  bool show = kind < 0.5 ? (stage > 1.5 && stage < 2.5) : (stage > 0.5);
  if (d.misc.w > 0.5 || d.scale < 0.001 || !show) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float u = position.x, v = position.z;
  float psi = aP.y;
  float ring = aP.z;
  vec3 radial = d.ax * cos(psi) + d.ay * sin(psi);
  float L = aP2.x * d.headR / 0.33, Wd = aP2.y * d.headR / 0.33;
  vec3 root, dir;
  float bendK;
  if (kind < 0.5) {
    // petals: outer rings lie out and back, inner rings stand up round the face; closing folds them forward over it
    float open = d.open;
    float back = mix(0.55, -0.25, ring / 4.0) + aP2.w * 0.15;          // angle behind the face plane
    float closed = 1.15;                                              // folded forward over the face
    float a = mix(-closed, back, open);
    root = d.head + radial * d.headR * mix(0.55, 0.9, open) - d.az * d.headR * (0.18 + ring * 0.05);
    dir = nrmz(radial * cos(a) - d.az * sin(a));
    bendK = mix(0.5, -0.2, open);
    // a little flutter in the wind
    dir += (vec3(uWind.x, 0.0, uWind.y) * 0.03 + d.az * sin(uTime * 3.0 + aP2.z * 6.28) * 0.02) * u;
  } else {
    // the bracts under the head: out and down round a bud, further down under a bloom, hanging under a puff
    float down = (stage < 1.5 ? 1.45 : stage < 2.5 ? 2.15 : 2.6) + aP2.w * 0.2;
    L *= stage < 1.5 ? 0.6 : 1.0;
    root = d.head - d.ay * d.headR * 0.62 + radial * d.headR * 0.3;
    dir = nrmz(d.ay * cos(down) + radial * sin(down));
    bendK = 0.35;
  }
  vec3 sideV = nrmz(cross(dir, d.az + radial * 0.001));
  vec3 nrm = nrmz(cross(sideV, dir));
  vec3 wp = root + dir * u * L + nrm * (u * u * bendK * L * 0.3 + v * v * Wd * 0.4) + sideV * v * Wd * (kind < 0.5 ? 1.0 : (1.0 - u * 0.85));
  vWorld = wp; vNormal = nrm; vUv = vec2(u, v);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;

const PETAL_FS = /* glsl */ `${GLSL_HEAD_FS}
${GLSL_LIGHT}
in vec3 vWorld; in vec3 vNormal; in vec2 vUv; flat in float vKind; flat in float vColour; flat in float vRing; flat in vec3 vTip; flat in vec3 vBase; flat in float vRand;
uniform vec3 uBract, uLeafDeep;
void main(){
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  float u = vUv.x, v = vUv.y;
  vec3 alb;
  float trans;
  if (vKind < 0.5) {
    // a strap with five little teeth at its tip
    float tooth = abs(fract(v * 2.5 + 0.5) - 0.5) * 2.0;
    if (u > 0.9 + 0.08 * (1.0 - tooth)) discard;
    if (abs(v) > 1.0 - smoothstep(0.0, 0.2, u) * 0.0 - smoothstep(0.75, 1.0, u) * 0.05) discard;
    vec3 tip = vTip, base = vBase;
    if (abs(vColour - 10.0) < 0.5) tip = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + u * 0.6 + vRing * 0.15));  // rainbow
    alb = mix(base, tip, smoothstep(0.0, 0.55, u));
    alb *= 0.86 + 0.2 * vRand;                                     // every petal its own shade
    alb *= 1.0 - 0.22 * smoothstep(0.55, 1.0, abs(v));             // darker edges: petals read one by one
    alb *= 1.0 - smoothstep(0.1, 0.0, abs(v)) * 0.14;              // the centre crease
    trans = 0.7;
  } else {
    if (abs(v) > 1.0 - u * 0.95) discard;
    alb = mix(uLeafDeep, uBract, smoothstep(0.0, 0.8, u));
    trans = 0.45;
  }
  Surf s; s.albedo = alb; s.n = n; s.wrap = 0.6; s.shin = 30.0; s.spec = 0.12; s.refl = 0.05;
  s.trans = trans; s.rim = 0.4; s.ao = 0.7 + 0.3 * u; s.transCol = vKind < 0.5 ? vec3(1.0, 0.8, 0.3) : vec3(0.6, 1.0, 0.4);
  fragColor = finish(shade(s, vWorld), vWorld);
}`;

// ---- seeds (attached and flying) ---------------------------------------------------------------

/**
 * One seed mesh: the achene (kind 2), the beak (kind 0) and B bristles (kind 1), each a camera-facing ribbon.
 * Attached seeds: aSeed = dandy, dir xyz (head space); aSeed2 = beak length, weak 0..1, phase, attached.
 * Flying seeds (FLYING): aFly = tip xyz, alpha; aFly2 = axis xyz (achene to tip), scale.
 */
const SEED_VS = /* glsl */ `${GLSL_HEAD_VS}
${GLSL_DANDY}
uniform float uTime;
uniform vec3 uWind;
uniform float uBristles;
in vec3 position;  // x: t along, y: side -1/1, z: bristle index (or -1 beak, -2 achene)
#ifdef FLYING
in vec4 aFly; in vec4 aFly2;
#else
in vec4 aSeed; in vec4 aSeed2;
#endif
out float vT; out float vSide; flat out float vKind; out float vAlpha; out vec3 vWorld; out vec3 vTan; flat out vec3 vFluffCol;
${PALETTE_UNIFORMS}
void main(){
  float t = position.x, sideS = position.y, b = position.z;
  float kind = b < -1.5 ? 2.0 : b < -0.5 ? 0.0 : 1.0;
  vKind = kind; vT = t; vSide = sideS;
  vec3 S, D; float beak, scale, spread, alpha, phase, colour;
#ifdef FLYING
  if (aFly.w <= 0.001) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  D = nrmz(aFly2.xyz);
  scale = aFly2.w;
  beak = 0.3 * scale;
  S = aFly.xyz - D * beak;
  spread = 1.0; alpha = aFly.w; phase = fract(aFly.x * 3.7 + aFly.z * 1.3); colour = 0.0;
  float weak = 0.0;
#else
  int i = int(aSeed.x + 0.5);
  DandyData d = dandyAt(i);
  if (aSeed2.w < 0.5 || d.misc.x < 2.5 || d.misc.w > 0.5 || d.scale < 0.001) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec3 dl = aSeed.yzw;
  D = nrmz(d.ax * dl.x + d.ay * dl.y + d.az * dl.z);
  S = d.head + (d.ax * dl.x * 1.06 + d.ay * dl.y * 0.95 * d.squash + d.az * dl.z * 0.92) * d.headR * 0.96;
  scale = d.scale; spread = d.spread; alpha = 1.0; phase = aSeed2.z; colour = d.misc.y;
  float weak = aSeed2.y;
  float shiver = d.misc.z;
  // the wind leans them, weak ones droop and tremble, a shiver shakes them all
  vec3 wv = vec3(uWind.x, 0.0, uWind.y);
  float tr = sin(uTime * (31.0 + phase * 17.0) + phase * 40.0);
  D = nrmz(D + wv * (0.05 + weak * 0.08) + vec3(0.0, -1.0, 0.0) * weak * 0.35 + (d.ax * tr + d.ay * cos(uTime * 27.0 + phase * 31.0)) * (shiver * 0.07 + weak * 0.04));
  // tucked in (huddle): the beaks fold back against the head
  beak = d.headR * aSeed2.x * mix(0.35, 1.0, spread);
#endif
  vFluffCol = uFluff[int(colour + 0.5)];
  vec3 T = S + D * beak;
  vec3 P, tg;
  float width;
  if (kind > 1.5) {
    P = S + D * beak * t * 0.13; tg = D; width = 0.007 * scale;
  } else if (kind < 0.5) {
    P = S + D * beak * (0.16 + 0.84 * t); tg = D; width = 0.0045 * scale;
  } else {
    // bristle b of the parachute: round the beak's axis, tilted out into a shallow cup
    vec3 e1 = nrmz(cross(D, abs(D.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
    vec3 e2 = cross(D, e1);
    float a = b / uBristles * 6.2832 + phase * 6.2832;
    float jit = fract(sin((b + phase * 97.0) * 12.9898) * 43758.5453);
    float tilt = mix(0.22, 1.32 - jit * 0.12, spread);
#ifdef FLYING
    tilt = 1.2 - jit * 0.12 + sin(uTime * 4.0 + phase * 20.0 + b) * 0.04;
#endif
    vec3 bd = nrmz(D * cos(tilt) + (e1 * cos(a) + e2 * sin(a)) * sin(tilt));
    float L = 0.17 * scale * (0.85 + jit * 0.3);
    P = T + bd * L * t - D * L * t * t * 0.18;
    tg = nrmz(bd - D * t * 0.36);
    width = 0.0042 * scale * (1.0 - 0.55 * t);
  }
  vec3 view = nrmz(cameraPosition - P);
  // a bristle pointing straight at the camera has no side: zero width for that frame, never NaN
  vec3 sideV = nrmz(cross(tg, view));
  // keep at least about one pixel wide at the screen's distance (thin lines shimmer)
  float dist = length(cameraPosition - P);
  width = max(width, dist * 0.00028);
  P += sideV * sideS * width;
  vWorld = P; vTan = tg; vAlpha = alpha;
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}`;

const SEED_FS = /* glsl */ `precision highp float;
uniform vec3 cameraPosition;
uniform vec3 uKeyDir, uKeyCol, uSky, uRimCol, uFogCol;
uniform float uFogDensity;
uniform vec3 uAchene;
in float vT; in float vSide; flat in float vKind; in float vAlpha; in vec3 vWorld; in vec3 vTan; flat in vec3 vFluffCol;
out vec4 fragColor;
void main(){
  float edge = 1.0 - vSide * vSide;
  vec3 v = normalize(cameraPosition - vWorld);
  vec3 base = vFluffCol;
  float a;
  vec3 col;
  // light through the fluff: strong when the sun is behind it, a rim along the bristles
  float back = pow(clamp(dot(-v, uKeyDir) * 0.5 + 0.5, 0.0, 1.0), 3.0);
  float tl = length(cross(vTan * inversesqrt(max(dot(vTan, vTan), 1e-12)), uKeyDir));
  vec3 lit = uSky * 1.25 + uKeyCol * (0.55 + 0.35 * tl) + uKeyCol * vec3(1.0, 0.92, 0.75) * back * 1.6;
  if (vKind > 1.5) {
    col = uAchene * (uSky + uKeyCol * 0.6); a = 0.95 * edge;
  } else if (vKind < 0.5) {
    col = base * lit * 0.9; a = 0.75 * edge;
  } else {
    float barbs = 0.7 + 0.3 * step(0.5, fract(vT * 9.0 + vSide * 0.3));
    col = base * lit * (1.0 + vT * 0.25) + uRimCol * back * vT * 0.5;
    a = 0.6 * (1.0 - vT * vT * 0.7) * edge * barbs;
  }
  a *= vAlpha;
  if (a < 0.01) discard;
  float haze = 1.0 - exp(-max(0.0, -vWorld.z - 3.0) * uFogDensity);
  col = mix(col, uFogCol, haze);
#ifdef DIRECT_OUT
  col = col * 1.2 / (1.0 + col * 0.35);
  col = pow(clamp(col, 0.0, 1.0), vec3(0.4545));
#endif
  fragColor = vec4(col, a);
}`;

// ---- geometry builders -------------------------------------------------------------------------

function headGeometry(segU: number, segV: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, segU, segV);
  // three's sphere has its poles on y: keep that (the face is on +z)
  return g;
}

/** A stem tube: x = angle round, y = t along (0 base .. 1 head). */
function stemGeometry(rings: number, sides: number): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  for (let r = 0; r <= rings; r++) for (let s = 0; s <= sides; s++) pos.push((s / sides) * Math.PI * 2, r / rings, 0);
  for (let r = 0; r < rings; r++)
    for (let s = 0; s < sides; s++) {
      const a = r * (sides + 1) + s, b = a + sides + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/**
 * A leaf strip: x = u along (0 root .. 1 tip), z = v across (-w..w). With `teeth`, the outline itself has the
 * dandelion's backward lobes (hero detail); else the fragment shader cuts them.
 */
function leafGeometry(segs: number, teeth: boolean, round = false): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  const across = [-1, -0.5, 0, 0.5, 1];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    let w: number;
    if (round) w = Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 0.7;
    else {
      // envelope: narrow stalk, widening, a triangular terminal lobe
      const env = Math.min(1, u / 0.35) ** 0.8 * (u > 0.72 ? 1 - ((u - 0.72) / 0.28) ** 1.4 : 1);
      if (teeth && u > 0.12 && u < 0.78) {
        const k = 1 - (((u - 0.12) * 6.5) % 1);
        w = env * (0.42 + 0.58 * k ** 0.6);
      } else w = env;
    }
    for (const a of across) pos.push(u, 0, a * Math.max(0.02, w));
  }
  const n = across.length;
  for (let i = 0; i < segs; i++)
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j, b = a + n;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

function stripGeometry(segU: number, segV: number): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= segU; i++) for (let j = 0; j <= segV; j++) pos.push(i / segU, 0, (j / segV) * 2 - 1);
  for (let i = 0; i < segU; i++)
    for (let j = 0; j < segV; j++) {
      const a = i * (segV + 1) + j, b = a + segV + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/** One seed: the achene, the beak, then each bristle; every part a ribbon of (t, side, part). */
export function seedGeometry(bristles: number, beakSegs = 4, bristleSegs = 3): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  const ribbon = (segs: number, part: number) => {
    const base = pos.length / 3;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      pos.push(t, -1, part, t, 1, part);
    }
    for (let i = 0; i < segs; i++) {
      const a = base + i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  };
  ribbon(1, -2);
  ribbon(beakSegs, -1);
  for (let b = 0; b < bristles; b++) ribbon(bristleSegs, b);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

// ---- the field ---------------------------------------------------------------------------------

const LEAF_PRESET: { az: number; len: number; lift: number; curl: number; w: number }[] = [
  { az: -2.2, len: 0.95, lift: 0.55, curl: -0.95, w: 0.16 },
  { az: -1.35, len: 1.05, lift: 0.5, curl: -0.85, w: 0.17 },
  { az: -0.55, len: 0.9, lift: 0.6, curl: -1.05, w: 0.15 },
  { az: 0.45, len: 0.92, lift: 0.58, curl: -1.0, w: 0.15 },
  { az: 1.3, len: 1.08, lift: 0.5, curl: -0.85, w: 0.17 },
  { az: 2.15, len: 0.98, lift: 0.52, curl: -0.9, w: 0.16 },
  { az: 3.1, len: 0.85, lift: 0.62, curl: -0.95, w: 0.15 },
];

export function createDandelions(look: Look, o: FieldOptions): DandelionField {
  const cap = o.capacity;
  const group = new THREE.Group();
  const dandies: Dandy[] = Array.from({ length: cap }, newDandy);
  // the state texture
  const data = new Float32Array(W * cap * 4);
  const tex = new THREE.DataTexture(data, W, cap, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  const col = (h: number) => new THREE.Color(h);
  const uniforms = {
    ...look.uniforms,
    uDandy: { value: tex },
    uScale: { value: 1 },
    uPetal: { value: DANDY_COLOURS.map((c) => col(c.petal)) },
    uPetalBase: { value: DANDY_COLOURS.map((c) => col(c.base)) },
    uFluff: { value: DANDY_COLOURS.map((c) => col(c.fluff)) },
    uSkin: { value: col(0xffeccc) }, uBlush: { value: col(0xff9aa8) }, uEye: { value: col(0x2a1a14) },
    uMouth: { value: col(0x5a2a24) }, uBud: { value: col(0x7cbf4a) }, uFreckle: { value: col(0xe8b450) },
    uStem: { value: col(0x6cbf45) }, uStemBase: { value: col(0xa8566b) },
    uLeaf: { value: col(0x63b440) }, uLeafDeep: { value: col(0x2f6e24) }, uMidrib: { value: col(0xc8eca0) },
    uBract: { value: col(0x7ac04c) }, uAchene: { value: col(0xc8aa78) },
    uTeeth: { value: o.hero ? 1 : 0 },
    uBristles: { value: o.bristles },
  };
  const defs = { ...look.defines };
  const mat = (vs: string, fs: string, extra: Partial<THREE.ShaderMaterialParameters> = {}, defines: Record<string, string | number> = {}) =>
    new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms, defines: { ...defs, ...defines }, ...extra });
  const meshes: THREE.Mesh[] = [];
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, caster = true, order = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    group.add(mesh);
    meshes.push(mesh);
    if (caster && look.fx.shadows) {
      const dm = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3, vertexShader: (m as THREE.RawShaderMaterial).vertexShader, fragmentShader: GLSL_DEPTH_FS, uniforms, defines: { ...defs },
        colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3, side: (m as THREE.RawShaderMaterial).side,
      });
      look.addCaster(mesh, dm);
      depthMats.push(dm);
    }
    return mesh;
  };
  const depthMats: THREE.Material[] = [];
  const inst = (base: THREE.BufferGeometry, count: number, attrs: Record<string, Float32Array>) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute('position', base.getAttribute('position'));
    if (base.getAttribute('normal')) g.setAttribute('normal', base.getAttribute('normal'));
    for (const [k, v] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(v, v.length / count));
    g.instanceCount = count;
    return g;
  };

  // heads
  const headBase = o.hero ? headGeometry(48, 36) : headGeometry(20, 14);
  const idxA = new Float32Array(cap).map((_, i) => i);
  const headGeo = inst(headBase, cap, { aIndex: idxA });
  add(headGeo, mat(HEAD_VS, HEAD_FS));
  // stems
  const stemBase = o.hero ? stemGeometry(20, 12) : stemGeometry(8, 6);
  const stemGeo = inst(stemBase, cap, { aIndex: idxA.slice() });
  add(stemGeo, mat(STEM_VS, STEM_FS));
  // leaves: 7 rosette + 2 arms each (toothed), and 2 round cotyledons each (the sprout)
  const leavesPer = 9;
  const leafA = new Float32Array(cap * leavesPer * 4), leafB = new Float32Array(cap * leavesPer * 4);
  const cotA = new Float32Array(cap * 2 * 4), cotB = new Float32Array(cap * 2 * 4);
  let rs = 7;
  for (let i = 0; i < cap; i++) {
    for (let k = 0; k < leavesPer; k++) {
      const o4 = (i * leavesPer + k) * 4;
      rs = (rs * 16807) % 2147483647;
      const r = rs / 2147483647;
      if (k < 7) {
        const p = LEAF_PRESET[k];
        leafA.set([i, 0, p.az + (r - 0.5) * 0.3, p.len * (0.92 + r * 0.16)], o4);
        leafB.set([p.lift, p.curl, p.w, r], o4);
      } else {
        leafA.set([i, k === 7 ? 1 : 2, 0, 0.44], o4);
        leafB.set([0, 0, 0.17, r], o4);
      }
    }
    for (let k = 0; k < 2; k++) {
      cotA.set([i, 3, k === 0 ? -1.45 : 1.45, 0.3], (i * 2 + k) * 4);
      cotB.set([0.55, -0.5, 0.36, k * 0.5], (i * 2 + k) * 4);
    }
  }
  const leafBase = leafGeometry(o.hero ? 44 : 14, o.hero);
  const leafGeo = inst(leafBase, cap * leavesPer, { aLeaf: leafA, aLeaf2: leafB });
  const leafMat = mat(LEAF_VS, LEAF_FS, { side: THREE.DoubleSide });
  add(leafGeo, leafMat);
  const cotBase = leafGeometry(o.hero ? 12 : 6, false, true);
  const cotGeo = inst(cotBase, cap * 2, { aLeaf: cotA, aLeaf2: cotB });
  add(cotGeo, leafMat);
  // petals and bracts
  const rings = o.hero ? [21, 19, 17, 14] : [14, 12, 10];
  const bracts = o.hero ? 11 : 7;
  const perDandy = rings.reduce((a, b) => a + b, 0) + bracts;
  const pA = new Float32Array(cap * perDandy * 4), pB = new Float32Array(cap * perDandy * 4);
  for (let i = 0; i < cap; i++) {
    let k = 0;
    rings.forEach((n, ring) => {
      const rr = (ring / (rings.length - 1)) * 4;
      for (let j = 0; j < n; j++, k++) {
        rs = (rs * 16807) % 2147483647;
        const r = rs / 2147483647;
        const psi = (j / n) * Math.PI * 2 + ring * 0.37 + (r - 0.5) * 0.08;
        const len = (0.46 - rr * 0.06) * (0.9 + r * 0.2);
        pA.set([i, psi, rr, 0], (i * perDandy + k) * 4);
        pB.set([len, 0.078 - rr * 0.007, r, r - 0.5], (i * perDandy + k) * 4);
      }
    });
    for (let j = 0; j < bracts; j++, k++) {
      rs = (rs * 16807) % 2147483647;
      const r = rs / 2147483647;
      const psi = (j / bracts) * Math.PI * 2 + (r - 0.5) * 0.3;
      pA.set([i, psi, 1, 1], (i * perDandy + k) * 4);
      pB.set([0.26 + r * 0.08, 0.055, r, r - 0.5], (i * perDandy + k) * 4);
    }
  }
  const petalBase = stripGeometry(o.hero ? 8 : 4, o.hero ? 4 : 2);
  const petalGeo = inst(petalBase, cap * perDandy, { aP: pA, aP2: pB });
  add(petalGeo, mat(PETAL_VS, PETAL_FS, { side: THREE.DoubleSide }));
  // seeds
  const layout = seedLayout(o.seeds);
  const sA = new Float32Array(cap * o.seeds * 4), sB = new Float32Array(cap * o.seeds * 4);
  for (let i = 0; i < cap; i++)
    for (let k = 0; k < o.seeds; k++) {
      const q = (i * o.seeds + k) * 4;
      rs = (rs * 16807) % 2147483647;
      sA.set([i, layout.dir[k * 3], layout.dir[k * 3 + 1], layout.dir[k * 3 + 2]], q);
      sB.set([layout.len[k], 0, rs / 2147483647, 1], q);
    }
  const seedBase = seedGeometry(o.bristles, o.hero ? 4 : 2, o.hero ? 3 : 2);
  const seedGeo = inst(seedBase, cap * o.seeds, { aSeed: sA, aSeed2: sB });
  const seedAttr = seedGeo.getAttribute('aSeed2') as THREE.InstancedBufferAttribute;
  seedAttr.setUsage(THREE.DynamicDrawUsage);
  add(seedGeo, mat(SEED_VS, SEED_FS, { transparent: true, depthWrite: false, side: THREE.DoubleSide }), false, 5);

  // CPU twin of the head transform (the sim and the flying seeds need where things are)
  const headC: THREE.Vector3[] = Array.from({ length: cap }, () => new THREE.Vector3());
  const headR = new Float32Array(cap);
  const axX: THREE.Vector3[] = Array.from({ length: cap }, () => new THREE.Vector3(1, 0, 0));
  const axY: THREE.Vector3[] = Array.from({ length: cap }, () => new THREE.Vector3(0, 1, 0));
  const axZ: THREE.Vector3[] = Array.from({ length: cap }, () => new THREE.Vector3(0, 0, 1));
  const m4 = new THREE.Matrix4(), e = new THREE.Euler(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), tg = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  let dirty = true;
  let drawn = -1;
  const put = (q: number, a: number, b: number, c: number, w: number) => {
    data[q] = a; data[q + 1] = b; data[q + 2] = c; data[q + 3] = w;
  };

  const field: DandelionField = {
    object3d: group,
    capacity: cap,
    seedsPer: o.seeds,
    count: cap,
    seedDir: layout.dir,
    seedLen: layout.len,
    dandy: (i) => dandies[i],
    setAttached(i, s, on) {
      seedAttr.setW(i * o.seeds + s, on ? 1 : 0);
      seedAttr.needsUpdate = true;
    },
    setLayout(i, n) {
      const m = Math.min(n, o.seeds);
      const lay = seedLayout(m, i + 1);
      const dirAttr = seedGeo.getAttribute('aSeed') as THREE.InstancedBufferAttribute;
      for (let k = 0; k < o.seeds; k++) {
        const q = i * o.seeds + k;
        if (k < m) {
          dirAttr.setXYZW(q, i, lay.dir[k * 3], lay.dir[k * 3 + 1], lay.dir[k * 3 + 2]);
          seedAttr.setXYZW(q, lay.len[k], 0, ((k * 0.618034) % 1), 1);
          if (i === 0) { layout.dir[k * 3] = lay.dir[k * 3]; layout.dir[k * 3 + 1] = lay.dir[k * 3 + 1]; layout.dir[k * 3 + 2] = lay.dir[k * 3 + 2]; layout.len[k] = lay.len[k]; }
        } else seedAttr.setW(q, 0);
      }
      dirAttr.needsUpdate = true;
      seedAttr.needsUpdate = true;
      return lay.dir;
    },
    attached: (i, s) => seedAttr.getW(i * o.seeds + s) > 0.5,
    setWeak(i, s, w) {
      seedAttr.setY(i * o.seeds + s, w);
      seedAttr.needsUpdate = true;
    },
    seedTip(i, s, out, outDir) {
      const d = dandies[i];
      const x = layout.dir[s * 3], y = layout.dir[s * 3 + 1], z = layout.dir[s * 3 + 2];
      const r = headR[i];
      out.copy(headC[i]).addScaledVector(axX[i], x * 1.06 * r * 0.96).addScaledVector(axY[i], y * 0.95 * d.squash * r * 0.96).addScaledVector(axZ[i], z * 0.92 * r * 0.96);
      tg.set(0, 0, 0).addScaledVector(axX[i], x).addScaledVector(axY[i], y).addScaledVector(axZ[i], z).normalize();
      out.addScaledVector(tg, r * layout.len[s] * (0.35 + 0.65 * d.spread));
      if (outDir) outDir.copy(tg);
      return out;
    },
    head(i, out) {
      out.copy(headC[i]);
      return headR[i];
    },
    headQuat(i, out) {
      m4.makeBasis(axX[i], axY[i], axZ[i]);
      return out.setFromRotationMatrix(m4);
    },
    update(time) {
      void time;
      const n = Math.min(field.count, cap);
      if (n !== drawn) {
        drawn = n;
        headGeo.instanceCount = n; stemGeo.instanceCount = n; leafGeo.instanceCount = n * leavesPer;
        cotGeo.instanceCount = n * 2; petalGeo.instanceCount = n * perDandy; seedGeo.instanceCount = n * o.seeds;
      }
      for (let i = 0; i < cap; i++) {
        const d = dandies[i];
        const o4 = i * W * 4;
        const hidden = i >= n || d.hidden;
        const s = d.scale;
        // the stem's tip and its direction (stemAt in the shader)
        const h = d.stemH * s * (d.stage === STAGE.sprout ? 0.45 : 1);
        const bx = d.bendX * s, bz = d.bendZ * s;
        const hh = h * (1 - (0.25 * (bx * bx + bz * bz)) / Math.max(h * h, 0.01));
        tg.set(2 * bx, hh, 2 * bz).normalize();
        // head basis: yaw, then the stem's lean, then the head's own tilt/turn/roll
        qa.setFromUnitVectors(up, tg);
        e.set(d.rx, d.ry + d.yaw, d.rz, 'YXZ');
        qb.setFromEuler(e);
        qa.multiply(qb);
        m4.makeRotationFromQuaternion(qa);
        axX[i].setFromMatrixColumn(m4, 0);
        axY[i].setFromMatrixColumn(m4, 1);
        axZ[i].setFromMatrixColumn(m4, 2);
        const r = (d.stage === STAGE.sprout ? 0.21 : d.stage === STAGE.bud ? 0.3 : 0.33) * s;
        headR[i] = r;
        headC[i].set(d.x + bx, d.y + hh, d.z + bz).addScaledVector(axY[i], r * 0.82);
        put(o4 + 0, d.x, d.y, d.z, hidden ? 0 : s);
        put(o4 + 4, headC[i].x, headC[i].y, headC[i].z, r);
        put(o4 + 8, axX[i].x, axX[i].y, axX[i].z, d.squash);
        put(o4 + 12, axY[i].x, axY[i].y, axY[i].z, d.spread);
        put(o4 + 16, axZ[i].x, axZ[i].y, axZ[i].z, d.open);
        put(o4 + 20, bx, bz, h, d.wilt);
        put(o4 + 24, d.aLift, d.aSwing, d.aCurl, 0);
        put(o4 + 28, d.bLift, d.bSwing, d.bCurl, 0);
        put(o4 + 32, d.eyes, d.mouth, d.mouthOpen, d.blush);
        put(o4 + 36, d.brow, d.lookX, d.lookY, d.pale);
        put(o4 + 40, d.stage, d.colour, d.shiver, hidden ? 1 : 0);
        put(o4 + 44, d.yaw, d.cheeks, 0, 0);
      }
      tex.needsUpdate = true;
      dirty = false;
    },
    dispose() {
      for (const m of meshes) {
        look.removeCaster(m);
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
      for (const dm of depthMats) dm.dispose();
      tex.dispose();
      headBase.dispose(); stemBase.dispose(); leafBase.dispose(); cotBase.dispose(); petalBase.dispose(); seedBase.dispose();
    },
  };
  void dirty;
  return field;
}

// ---- flying seeds ------------------------------------------------------------------------------

export interface FlyingSeeds {
  readonly object3d: THREE.Mesh;
  readonly capacity: number;
  /** write seed k: its parachute's tip, the axis (achene to tip), size, alpha (0 = hidden) */
  set(k: number, x: number, y: number, z: number, ax: number, ay: number, az: number, scale: number, alpha: number): void;
  commit(): void;
  dispose(): void;
}

export function createFlyingSeeds(look: Look, capacity: number, bristles: number): FlyingSeeds {
  const base = seedGeometry(bristles, 3, 3);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  g.setAttribute('position', base.getAttribute('position'));
  const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  const b = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  a.setUsage(THREE.DynamicDrawUsage);
  b.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aFly', a);
  g.setAttribute('aFly2', b);
  g.instanceCount = capacity;
  const col = (h: number) => new THREE.Color(h);
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: SEED_VS, fragmentShader: SEED_FS,
    uniforms: {
      ...look.uniforms,
      uDandy: { value: null }, uScale: { value: 1 }, uBristles: { value: bristles },
      uPetal: { value: DANDY_COLOURS.map((c) => col(c.petal)) }, uPetalBase: { value: DANDY_COLOURS.map((c) => col(c.base)) },
      uFluff: { value: DANDY_COLOURS.map((c) => col(c.fluff)) }, uAchene: { value: col(0x8a6a3a) },
    },
    defines: { ...look.defines, FLYING: 1 },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return {
    object3d: mesh,
    capacity,
    set(k, x, y, z, ax, ay, az, scale, alpha) {
      a.setXYZW(k, x, y, z, alpha);
      b.setXYZW(k, ax, ay, az, scale);
    },
    commit() {
      a.needsUpdate = b.needsUpdate = true;
    },
    dispose() {
      g.dispose();
      base.dispose();
      material.dispose();
    },
  };
}
