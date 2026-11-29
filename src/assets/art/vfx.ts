/**
 * Effects (ART_AUDIO.md 1.9): KITTEN SNACKS' particle system. One instanced mesh of quads; a particle is written once
 * when it is emitted and then moves entirely in the vertex shader (start, velocity, gravity, drag, life). Every shape
 * is drawn by the fragment shader: no textures.
 *
 *   const fx = createVfx(look);  scene.add(fx.object3d);
 *   fx.emit('fx.pet', position);       each frame: fx.update(time);
 */
import * as THREE from 'three';
import { GLSL_HEAD_VS } from './lighting.ts';
import type { Look } from './look.ts';

export const SHAPE = { puff: 0, crumb: 1, star: 2, heart: 3, ring: 4, strip: 5, note: 6, zed: 7, drop: 8, leaf: 9, streak: 10, bubble: 11, petal: 12, glow: 13, flake: 14, spark: 15 } as const;

const VS = /* glsl */ `${GLSL_HEAD_VS}
in vec3 position;
in vec4 aOrigin;  // start x, y, z; start time
in vec4 aVel;     // velocity; life in seconds
in vec4 aCol;     // colour (may exceed 1: glows); size
in vec4 aMisc;    // shape, gravity, spin, seed
uniform float uTime;
out vec2 vUv; out vec4 vCol; out vec4 vMisc; out float vAge;
void main(){
  float t = uTime - aOrigin.w, life = aVel.w;
  float k = t / max(life, 0.001);
  vUv = position.xy * 2.0; vMisc = aMisc; vAge = k;
  if (t < 0.0 || k > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vCol = vec4(0.0); return; }
  int shape = int(aMisc.x + 0.5);
  float drag = shape == ${SHAPE.streak} || shape == ${SHAPE.drop} ? 0.0 : 0.35;
  vec3 p = aOrigin.xyz + aVel.xyz * t * (1.0 - drag * k);
  p.y += -0.5 * aMisc.y * t * t;
  float size = aCol.a;
  float fade = 1.0;
  float sw = sin(t * 2.5 + aMisc.w * 30.0);
  if (shape == ${SHAPE.puff}) { size *= 0.35 + 0.9 * k; fade = (1.0 - k) * 0.55; }
  else if (shape == ${SHAPE.ring}) { size *= 0.2 + 1.0 * sqrt(k); fade = 1.0 - k; }
  else if (shape == ${SHAPE.star} || shape == ${SHAPE.spark}) { size *= sin(k * 3.1416) * (0.75 + 0.25 * sin(t * 30.0 + aMisc.w * 40.0)); }
  else if (shape == ${SHAPE.heart} || shape == ${SHAPE.note} || shape == ${SHAPE.zed}) { size *= min(1.0, k * 6.0); fade = 1.0 - smoothstep(0.65, 1.0, k); p.x += sw * 0.06 * aCol.a; }
  else if (shape == ${SHAPE.strip} || shape == ${SHAPE.leaf} || shape == ${SHAPE.petal}) { fade = 1.0 - smoothstep(0.8, 1.0, k); p.x += sin(t * 3.0 + aMisc.w * 30.0) * 0.25 * aCol.a; }
  else if (shape == ${SHAPE.streak}) { fade = sin(k * 3.1416); }
  else if (shape == ${SHAPE.bubble}) { size *= min(1.0, k * 8.0); fade = 1.0 - smoothstep(0.85, 1.0, k); p.x += sw * 0.12; p.y += sin(t * 1.7 + aMisc.w * 9.0) * 0.05; }
  else if (shape == ${SHAPE.glow}) { fade = (0.5 + 0.5 * sin(t * (3.0 + aMisc.w * 4.0) + aMisc.w * 50.0)) * sin(k * 3.1416); p.x += sin(t * 0.7 + aMisc.w * 20.0) * 0.25; p.y += sin(t * 0.9 + aMisc.w * 13.0) * 0.15; }
  else if (shape == ${SHAPE.flake}) { p.x += sin(t * 1.3 + aMisc.w * 30.0) * 0.2; fade = 1.0 - smoothstep(0.85, 1.0, k); }
  else if (shape == ${SHAPE.drop}) { fade = 1.0 - smoothstep(0.9, 1.0, k); }
  else { size *= 1.0 - 0.6 * k * k; fade = 1.0 - smoothstep(0.75, 1.0, k); }
  vCol = vec4(aCol.rgb, fade);
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec2 q = position.xy;
  if (shape == ${SHAPE.streak} || shape == ${SHAPE.drop}) {
    // stretched along the screen direction of its velocity
    vec3 v = aVel.xyz + vec3(0.0, -aMisc.y * t, 0.0);
    vec2 sv = vec2(dot(v, right), dot(v, up));
    float l = length(sv);
    vec2 dir = l > 1e-4 ? sv / l : vec2(1.0, 0.0);
    float stretch = shape == ${SHAPE.streak} ? 6.0 : 4.0;
    q = vec2(q.x * stretch, q.y);
    q = vec2(dir.x * q.x - dir.y * q.y, dir.y * q.x + dir.x * q.y);
  } else {
    float a = aMisc.z * t + aMisc.w * 6.2832 * step(0.5, abs(aMisc.z));
    q = vec2(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y);
    if (shape == ${SHAPE.strip} || shape == ${SHAPE.leaf} || shape == ${SHAPE.petal}) q.y *= 0.45 + 0.55 * abs(cos(t * 7.0 + aMisc.w * 50.0));
  }
  if (shape == ${SHAPE.ring}) { right = vec3(1.0, 0.0, 0.0); up = vec3(0.0, 0.0, -1.0); }
  gl_Position = projectionMatrix * viewMatrix * vec4(p + (right * q.x + up * q.y) * size, 1.0);
}`;

const FS = /* glsl */ `precision highp float;
in vec2 vUv; in vec4 vCol; in vec4 vMisc; in float vAge;
out vec4 fragColor;
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
void main(){
  int shape = int(vMisc.x + 0.5);
  vec2 p = vUv; float r = length(p); float a = 0.0;
  vec3 col = vCol.rgb;
  if (shape == ${SHAPE.puff} || shape == ${SHAPE.glow}) a = smoothstep(1.0, 0.1, r);
  else if (shape == ${SHAPE.crumb}) a = smoothstep(0.06, 0.0, r - 0.72 - 0.2 * sin(atan(p.y, (p.x == 0.0 && p.y == 0.0) ? 1.0 : p.x) * 5.0 + vMisc.w * 30.0));
  else if (shape == ${SHAPE.star}) a = smoothstep(0.08, 0.0, pow(abs(p.x), 0.55) + pow(abs(p.y), 0.55) - 1.0);
  else if (shape == ${SHAPE.spark}) a = smoothstep(0.1, 0.0, min(abs(p.x) * 6.0 + abs(p.y), abs(p.y) * 6.0 + abs(p.x)) - 0.9) + smoothstep(0.5, 0.0, r) * 0.6;
  else if (shape == ${SHAPE.heart}) { vec2 h = vec2(abs(p.x), p.y * 1.1 - 0.1) * 1.25; float e = h.y - sqrt(h.x) * 0.75 + 0.15; float d = h.x * h.x + e * e; a = smoothstep(1.0, 0.86, d); }
  else if (shape == ${SHAPE.ring}) a = smoothstep(0.14, 0.04, abs(r - 0.82));
  else if (shape == ${SHAPE.strip}) a = step(abs(p.x), 0.45) * step(abs(p.y), 0.95);
  else if (shape == ${SHAPE.note}) {
    float head = smoothstep(0.08, 0.0, length((p - vec2(-0.25, -0.45)) / vec2(1.0, 0.75)) - 0.32);
    float stem = smoothstep(0.06, 0.0, seg(p, vec2(0.05, -0.4), vec2(0.05, 0.75)) - 0.07);
    float flag = smoothstep(0.06, 0.0, seg(p, vec2(0.05, 0.75), vec2(0.45, 0.35)) - 0.08);
    a = max(head, max(stem, flag));
  } else if (shape == ${SHAPE.zed}) {
    float d = min(min(seg(p, vec2(-0.55, 0.6), vec2(0.55, 0.6)), seg(p, vec2(0.55, 0.6), vec2(-0.55, -0.6))), seg(p, vec2(-0.55, -0.6), vec2(0.55, -0.6)));
    a = smoothstep(0.2, 0.12, d);
  } else if (shape == ${SHAPE.drop}) {
    a = smoothstep(1.0, 0.6, length(vec2(p.x * 1.0, p.y * 1.0))) * 0.9;
  } else if (shape == ${SHAPE.leaf}) {
    vec2 q = vec2(p.x, abs(p.y));
    a = smoothstep(0.05, 0.0, q.y - 0.55 * (1.0 - p.x * p.x));
    col *= 0.85 + 0.25 * smoothstep(0.08, 0.0, abs(p.y));
  } else if (shape == ${SHAPE.petal}) {
    vec2 q = vec2(p.x, p.y);
    a = smoothstep(0.05, 0.0, abs(q.y) - 0.35 * (1.0 - q.x * q.x)) * step(-0.95, q.x);
  } else if (shape == ${SHAPE.streak}) {
    // a soft white swoosh, thin at both ends
    float w = 0.35 * (1.0 - p.x * p.x);
    a = smoothstep(w, w * 0.2, abs(p.y + 0.15 * p.x * p.x)) * smoothstep(1.0, 0.7, abs(p.x));
  } else if (shape == ${SHAPE.bubble}) {
    float rim = smoothstep(0.12, 0.0, abs(r - 0.86)) * 0.8;
    float shine = smoothstep(0.22, 0.0, length(p - vec2(-0.35, 0.35))) * 0.9;
    float film = smoothstep(0.9, 0.5, r) * 0.12;
    a = max(max(rim, shine), film);
    col = mix(col, 0.6 + 0.4 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + r * 1.5 + vMisc.w)), 0.45 * rim);
  } else if (shape == ${SHAPE.flake}) {
    float ang = atan(p.y, (p.x == 0.0 && p.y == 0.0) ? 1.0 : p.x);   // atan(0, 0) is NaN on some phones
    float arms = smoothstep(0.12, 0.0, abs(fract(ang / 1.0472 + 0.5) - 0.5) * r * 6.0) * step(r, 0.95);
    a = max(arms, smoothstep(0.3, 0.0, r));
  }
  a *= vCol.a;
  if (a < 0.004) discard;
#ifdef DIRECT_OUT
  col = pow(clamp(col, 0.0, 1.0), vec3(0.4545));
#endif
  fragColor = vec4(col, a);
}`;

export interface FxOptions { color?: number; scale?: number; vx?: number; vy?: number; vz?: number; n?: number }

export interface Vfx {
  readonly object3d: THREE.Mesh;
  /** a single particle */
  put(shape: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, color: number, glow: number, size: number, gravity?: number, spin?: number, delay?: number): void;
  emit(id: string, at: THREE.Vector3, o?: FxOptions): void;
  update(time: number): void;
  rnd(): number;
  dispose(): void;
}

const CONFETTI = [0xff8fb8, 0xffd84a, 0x7fd07a, 0x7ec4ff, 0xb79cf2, 0xff8a6b, 0xffffff];

export function createVfx(look: Look): Vfx {
  const capacity = look.tier === 'high' ? 1800 : look.tier === 'mid' ? 900 : 400;
  const amount = look.tier === 'high' ? 1 : look.tier === 'mid' ? 0.65 : 0.35;
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const make = (name: string) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const aOrigin = make('aOrigin'), aVel = make('aVel'), aCol = make('aCol'), aMisc = make('aMisc');
  for (let i = 0; i < capacity; i++) aOrigin.setW(i, -1e6);
  geo.instanceCount = capacity;
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS,
    uniforms: { uTime: look.uniforms.uTime }, defines: { ...look.defines }, transparent: true, depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  let head = 0, now = 0, dirty = false, seed = 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const c = new THREE.Color();
  const put: Vfx['put'] = (shape, x, y, z, vx, vy, vz, life, color, glow, size, gravity = 0, spin = 0, delay = 0) => {
    const i = head;
    head = (head + 1) % capacity;
    aOrigin.setXYZW(i, x, y, z, now + delay);
    aVel.setXYZW(i, vx, vy, vz, life);
    c.set(color).multiplyScalar(glow);
    aCol.setXYZW(i, c.r, c.g, c.b, size);
    aMisc.setXYZW(i, shape, gravity, spin, rnd());
    dirty = true;
  };
  const n = (count: number) => Math.max(1, Math.round(count * amount));
  const S = SHAPE;
  const fx: Vfx = {
    object3d: mesh,
    put,
    rnd,
    emit(id, at, o = {}) {
      const s = o.scale ?? 1, col = o.color ?? 0xffffff;
      const { x, y, z } = at;
      switch (id) {
        case 'pet':
          for (let i = 0; i < n(3); i++) put(S.star, x + (rnd() - 0.5) * 0.3, y + rnd() * 0.2, z + 0.3, (rnd() - 0.5) * 0.3, 0.4, 0, 0.6, 0xfff2b0, 2.2, 0.16 + rnd() * 0.1, 0, 0, rnd() * 0.15);
          if (rnd() < 0.5) put(S.heart, x, y + 0.2, z + 0.3, 0, 0.7, 0, 0.9, 0xff8fb8, 1.4, 0.22);
          break;
        case 'tooFast':
          put(S.ring, x, y, z + 0.4, 0, 0, 0, 0.3, 0xffffff, 1.4, 0.7);
          break;
        case 'heart':
          put(S.heart, x, y, z, 0, 0.9 * s, 0, 1.0, col === 0xffffff ? 0xff8fb8 : col, 1.4, 0.3 * s);
          break;
        case 'hearts':
          for (let i = 0; i < n(5); i++) put(S.heart, x + (rnd() - 0.5) * 0.8, y + rnd() * 0.3, z + 0.3, (rnd() - 0.5) * 0.4, 0.9 + rnd() * 0.5, 0, 1.2, 0xff8fb8, 1.4, 0.18 + rnd() * 0.12, 0, 0, rnd() * 0.3);
          break;
        case 'catch':
          put(S.ring, x, y, z, 0, 0, 0, 0.35, 0xffe9a0, 2.2, 0.6);
          for (let i = 0; i < n(7); i++) { const a = rnd() * 6.283; put(S.star, x, y, z, Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0, 0.5, 0xfff0b0, 2.8, 0.18 + rnd() * 0.1); }
          break;
        case 'sparkles':
          for (let i = 0; i < n(o.n ?? 6); i++) put(S.star, x + (rnd() - 0.5) * s, y + (rnd() - 0.5) * s, z + (rnd() - 0.5) * s * 0.5, 0, 0.3, 0, 0.7, col, 2.6, 0.14 + rnd() * 0.14, 0, 0, rnd() * 0.3);
          break;
        case 'water':
          // the can's stream: drops falling from the spout
          for (let i = 0; i < n(3); i++) put(S.drop, x + (rnd() - 0.5) * 0.04, y, z + (rnd() - 0.5) * 0.04, (o.vx ?? 0) + (rnd() - 0.5) * 0.2, -0.5 - rnd() * 0.3, 0, 0.5, 0x9fd8ff, 1.3, 0.05 + rnd() * 0.03, 9);
          break;
        case 'splash':
          for (let i = 0; i < n(5); i++) { const a = rnd() * 6.283; put(S.drop, x, y + 0.02, z, Math.cos(a) * 0.6, 0.9 + rnd(), Math.sin(a) * 0.6, 0.35, 0xb8e4ff, 1.3, 0.035, 9); }
          put(S.ring, x, y + 0.02, z, 0, 0, 0, 0.35, 0xd8f0ff, 1.3, 0.35 * s);
          break;
        case 'compost':
          for (let i = 0; i < n(14); i++) put(S.crumb, x + (rnd() - 0.5) * 0.5, y + 0.6 + rnd() * 0.3, z + (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.4, -0.2, (rnd() - 0.5) * 0.2, 0.7, [0x6a4630, 0x8a6a40, 0x7cbf4a][i % 3], 1, 0.07 + rnd() * 0.04, 6, 5 * (rnd() - 0.5));
          for (let i = 0; i < n(5); i++) put(S.star, x + (rnd() - 0.5) * 0.6, y + 0.2 + rnd() * 0.3, z, 0, 0.5, 0, 0.7, 0xb8f08a, 2.4, 0.15, 0, 0, 0.3 + rnd() * 0.3);
          break;
        case 'sneeze':
          put(S.puff, x, y, z + 0.4, 0, 0.1, 1.5, 0.45, 0xffffff, 1.1, 0.9);
          for (let i = 0; i < n(5); i++) put(S.puff, x + (rnd() - 0.5) * 0.4, y + (rnd() - 0.5) * 0.3, z + 0.3, (rnd() - 0.5) * 1.5, (rnd() - 0.3) * 1.2, 1.2, 0.5, 0xffffff, 1, 0.4 + rnd() * 0.3);
          break;
        case 'giggle':
          for (let i = 0; i < n(3); i++) put(S.note, x + (rnd() - 0.5) * 0.5, y + 0.3, z + 0.3, (rnd() - 0.5) * 0.6, 0.8 + rnd() * 0.3, 0, 0.9, [0xff8fb8, 0xffd84a, 0x7ec4ff][i % 3], 1.5, 0.2, 0, 0, i * 0.1);
          break;
        case 'note':
          put(S.note, x, y, z, (rnd() - 0.5) * 0.4, 0.9, 0, 1.1, col, 1.6, 0.24 * s);
          break;
        case 'zzz':
          for (let i = 0; i < 3; i++) put(S.zed, x + i * 0.12, y + i * 0.18, z + 0.2, 0.1, 0.4, 0, 1.6, 0xffffff, 1.3, 0.14 + i * 0.05, 0, 0, i * 0.35);
          break;
        case 'poof':
          for (let i = 0; i < n(10); i++) { const a = rnd() * 6.283; put(S.puff, x, y, z, Math.cos(a) * 1.0 * s, 0.3 + rnd() * 0.5, Math.sin(a) * 0.6 * s, 0.5, col, 1, (0.4 + rnd() * 0.3) * s); }
          break;
        case 'bonk':
          put(S.puff, x, y, z, 0, 0.3, 0, 0.25, 0xffffff, 1.8, 0.7 * s);
          for (let i = 0; i < 3; i++) { const a = 0.6 + i * 1.0 + rnd() * 0.3; put(S.star, x, y, z, Math.cos(a) * 1.2 * s, (0.8 + Math.sin(a)) * s, 0, 0.45, 0xffe07a, 2.8, 0.26 * s, 3 * s); }
          break;
        case 'confetti':
          for (let i = 0; i < n(90); i++) { const side = i % 2 ? -1 : 1; put(S.strip, x + side * 2.2 + (rnd() - 0.5) * 0.5, y + rnd(), z + (rnd() - 0.5) * 1.5, -side * (1.5 + rnd() * 2.5), 4 + rnd() * 3, (rnd() - 0.5) * 1.5, 2.4, CONFETTI[i % 7], 1.1, 0.12 + rnd() * 0.06, 4.5, 4 * (rnd() - 0.5), rnd() * 0.25); }
          break;
        case 'stars':
          for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; put(S.star, x, y, z, Math.cos(a) * 1.8 * s, Math.sin(a) * 1.8 * s + 0.6, 0, 0.6, col === 0xffffff ? 0xffd84a : col, 2.6, 0.3 * s); }
          break;
        case 'bubbles':
          for (let i = 0; i < n(12); i++) put(S.bubble, x + (rnd() - 0.5) * 0.4, y + (rnd() - 0.5) * 0.3, z + 0.5, (o.vx ?? 0) + (rnd() - 0.5) * 1.2, 0.4 + rnd() * 0.7, (rnd() - 0.5) * 0.4, 3 + rnd() * 2, 0xffffff, 1.2, 0.16 + rnd() * 0.2, -0.05, 0, i * 0.08);
          break;
        case 'dust':
          for (let i = 0; i < n(6); i++) put(S.puff, x + (rnd() - 0.5) * 0.5, y, z + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.8, 0.3 + rnd() * 0.3, 0, 0.6, 0xf4e8d4, 1, 0.3 + rnd() * 0.2);
          break;
        case 'flash':
          put(S.glow, x, y, z, 0, 0, 0, 0.3, 0xffffff, 3, 3 * s);
          break;
        case 'pollen':
          for (let i = 0; i < n(4); i++) put(S.glow, x + (rnd() - 0.5) * 0.8, y + (rnd() - 0.5) * 0.8, z, (o.vx ?? 0) + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.2, 0, 2.5, 0xffd84a, 1.8, 0.08 + rnd() * 0.06);
          break;
        case 'frost':
          for (let i = 0; i < n(4); i++) put(S.flake, x + (rnd() - 0.5) * 1.2, y + (rnd() - 0.5) * 1.2, z + 0.3, 0, -0.05, 0, 1.4, 0xe8f4ff, 1.6, 0.08 + rnd() * 0.06, 0, (rnd() - 0.5) * 2);
          break;
        case 'leaves':
          for (let i = 0; i < n(o.n ?? 4); i++) put(S.leaf, x + (rnd() - 0.5) * 0.4, y + (rnd() - 0.5) * 0.4, z + (rnd() - 0.5) * 0.4, (o.vx ?? 0) * (0.8 + rnd() * 0.4), (o.vy ?? 0) + (rnd() - 0.5) * 0.5, 0, 1.6 + rnd(), col === 0xffffff ? [0x8ccf5a, 0xb4d84a, 0x6fb04a][i % 3] : col, 1, 0.12 + rnd() * 0.06, 0.4, (rnd() - 0.5) * 6);
          break;
        case 'petals':
          for (let i = 0; i < n(o.n ?? 4); i++) put(S.petal, x + (rnd() - 0.5) * 0.4, y + (rnd() - 0.5) * 0.4, z + 0.2, (o.vx ?? 0) * (0.8 + rnd() * 0.4) + (rnd() - 0.5) * 0.6, 0.3 + (rnd() - 0.5) * 0.5, 0, 1.6 + rnd(), col, 1.1, 0.12 + rnd() * 0.05, 0.6, (rnd() - 0.5) * 6);
          break;
      }
    },
    update(time) {
      now = time;
      if (dirty) {
        aOrigin.needsUpdate = aVel.needsUpdate = aCol.needsUpdate = aMisc.needsUpdate = true;
        dirty = false;
      }
    },
    dispose() {
      geo.dispose();
      material.dispose();
    },
  };
  return fx;
}
