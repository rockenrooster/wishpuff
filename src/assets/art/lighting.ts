/**
 * The shared lighting model (KITTEN SNACKS' look, ported): GLSL chunks every material includes, the uniforms they
 * share, and the light rigs. New here: every world has four rigs (dawn, noon, dusk, night) and the stage blends them
 * along the Day's clock, with the key light following the sun.
 */
import * as THREE from 'three';

export type Tier = 'low' | 'mid' | 'high';

export interface Rig {
  keyCol: number; keyStrength: number;
  fillCol: number; fillStrength: number;
  sky: number; skyK: number; bounce: number; bounceK: number;
  rim: number; rimK: number; shadowTint: number; shadowDepth: number;
  fog: number; fogDensity: number;
  exposure: number; saturation: number; lift: number; gain: number; bloom: number; vignette: number;
  /** sky dome: zenith and horizon colours, cloud colour, sun/moon glow colour */
  zenith: number; horizon: number; cloud: number; glow: number;
  /** 0..1 stars and moon in the sky */
  night: number;
}

/** A world's four keys: dawn, noon, dusk, night. */
export interface WorldLight { id: number; name: string; dapple: number; keys: [Rig, Rig, Rig, Rig] }

const R = (o: Rig) => o;

export const WORLD_LIGHT: WorldLight[] = [
  {
    id: 1, name: 'Sunny Windowsill', dapple: 0,
    keys: [
      R({ keyCol: 0xffc89a, keyStrength: 2.1, fillCol: 0xc9d8ff, fillStrength: 0.45, sky: 0xd8e4ff, skyK: 0.75, bounce: 0xffd6b0, bounceK: 0.5, rim: 0xffe2c8, rimK: 0.7, shadowTint: 0x7d6fa8, shadowDepth: 0.55, fog: 0xffe6d2, fogDensity: 0.03, exposure: 1.02, saturation: 1.06, lift: 0x0c0812, gain: 0xfff4ea, bloom: 0.34, vignette: 0.24, zenith: 0x8fb4ff, horizon: 0xffd2b0, cloud: 0xffe6e0, glow: 0xffc890, night: 0 }),
      R({ keyCol: 0xfff0d6, keyStrength: 2.7, fillCol: 0xd6e6ff, fillStrength: 0.35, sky: 0xd2e6ff, skyK: 0.85, bounce: 0xffe2bc, bounceK: 0.55, rim: 0xfff6e6, rimK: 0.6, shadowTint: 0x8578b0, shadowDepth: 0.5, fog: 0xfff0dc, fogDensity: 0.025, exposure: 1.0, saturation: 1.08, lift: 0x0a0710, gain: 0xfffaf2, bloom: 0.3, vignette: 0.2, zenith: 0x6fb0ff, horizon: 0xd8ecff, cloud: 0xffffff, glow: 0xfff2c8, night: 0 }),
      R({ keyCol: 0xffa264, keyStrength: 2.2, fillCol: 0xb0a8ff, fillStrength: 0.5, sky: 0xffc8b4, skyK: 0.7, bounce: 0xffb890, bounceK: 0.55, rim: 0xffc890, rimK: 0.9, shadowTint: 0x6a4a8c, shadowDepth: 0.6, fog: 0xffc8a8, fogDensity: 0.035, exposure: 1.04, saturation: 1.12, lift: 0x120814, gain: 0xfff0e0, bloom: 0.42, vignette: 0.28, zenith: 0x7a7ad8, horizon: 0xffa878, cloud: 0xffb8a0, glow: 0xff9a50, night: 0.1 }),
      R({ keyCol: 0xa8b8ff, keyStrength: 1.0, fillCol: 0xffc890, fillStrength: 0.7, sky: 0x5a64b0, skyK: 0.8, bounce: 0x8a7ab8, bounceK: 0.35, rim: 0xc8d4ff, rimK: 0.9, shadowTint: 0x241c4c, shadowDepth: 0.62, fog: 0x2a2c5c, fogDensity: 0.05, exposure: 1.18, saturation: 1.0, lift: 0x0a0a1c, gain: 0xf0f0ff, bloom: 0.55, vignette: 0.36, zenith: 0x141a48, horizon: 0x3a3c80, cloud: 0x4a4c88, glow: 0xd8e0ff, night: 1 }),
    ],
  },
  {
    id: 2, name: 'Cottage Garden', dapple: 0.5,
    keys: [
      R({ keyCol: 0xffc08a, keyStrength: 2.2, fillCol: 0xc8dcff, fillStrength: 0.35, sky: 0xd0e0ff, skyK: 0.8, bounce: 0xc8e0a0, bounceK: 0.45, rim: 0xffe0c0, rimK: 0.7, shadowTint: 0x6f78b0, shadowDepth: 0.52, fog: 0xffe2cc, fogDensity: 0.03, exposure: 1.02, saturation: 1.08, lift: 0x080c10, gain: 0xfff6ea, bloom: 0.34, vignette: 0.22, zenith: 0x88b0ff, horizon: 0xffd0a8, cloud: 0xffe4dc, glow: 0xffc080, night: 0 }),
      R({ keyCol: 0xfff6dc, keyStrength: 3.0, fillCol: 0xe0ffd8, fillStrength: 0.25, sky: 0xbfe0ff, skyK: 0.95, bounce: 0xb8e088, bounceK: 0.5, rim: 0xffffff, rimK: 0.5, shadowTint: 0x6f8fb5, shadowDepth: 0.5, fog: 0xe8f6dc, fogDensity: 0.025, exposure: 1.04, saturation: 1.12, lift: 0x06100c, gain: 0xfffff4, bloom: 0.3, vignette: 0.2, zenith: 0x5aa8ff, horizon: 0xcfeaff, cloud: 0xffffff, glow: 0xfff6d0, night: 0 }),
      R({ keyCol: 0xff9a5a, keyStrength: 2.3, fillCol: 0xa8a0ff, fillStrength: 0.45, sky: 0xffc0a8, skyK: 0.75, bounce: 0xe0b080, bounceK: 0.5, rim: 0xffb880, rimK: 0.9, shadowTint: 0x5a4a88, shadowDepth: 0.58, fog: 0xffc0a0, fogDensity: 0.035, exposure: 1.04, saturation: 1.14, lift: 0x100810, gain: 0xfff0e0, bloom: 0.42, vignette: 0.27, zenith: 0x7070d0, horizon: 0xff9a68, cloud: 0xffb0a0, glow: 0xff9040, night: 0.1 }),
      R({ keyCol: 0xa0b4ff, keyStrength: 1.05, fillCol: 0xffd09a, fillStrength: 0.4, sky: 0x4a5aa8, skyK: 0.8, bounce: 0x3a4a6a, bounceK: 0.35, rim: 0xc8d8ff, rimK: 1.0, shadowTint: 0x1c1a44, shadowDepth: 0.62, fog: 0x1e2450, fogDensity: 0.05, exposure: 1.2, saturation: 1.0, lift: 0x080a1c, gain: 0xeef2ff, bloom: 0.55, vignette: 0.36, zenith: 0x0e1440, horizon: 0x2e3a78, cloud: 0x3a4880, glow: 0xd8e4ff, night: 1 }),
    ],
  },
  {
    id: 3, name: 'Windy Meadow', dapple: 0,
    keys: [
      R({ keyCol: 0xffc690, keyStrength: 2.3, fillCol: 0xc0d8ff, fillStrength: 0.35, sky: 0xc8e0ff, skyK: 0.85, bounce: 0xd0d890, bounceK: 0.45, rim: 0xffe4c8, rimK: 0.7, shadowTint: 0x6a78b8, shadowDepth: 0.5, fog: 0xffe4d0, fogDensity: 0.028, exposure: 1.02, saturation: 1.08, lift: 0x080a12, gain: 0xfff6ec, bloom: 0.34, vignette: 0.2, zenith: 0x80aaff, horizon: 0xffd8b4, cloud: 0xffeae4, glow: 0xffc888, night: 0 }),
      R({ keyCol: 0xfffbe8, keyStrength: 3.1, fillCol: 0xd8ecff, fillStrength: 0.3, sky: 0xb0d8ff, skyK: 1.0, bounce: 0xc8e090, bounceK: 0.5, rim: 0xffffff, rimK: 0.55, shadowTint: 0x6c8cc0, shadowDepth: 0.48, fog: 0xe0f0ff, fogDensity: 0.02, exposure: 1.04, saturation: 1.14, lift: 0x060a12, gain: 0xfffff8, bloom: 0.3, vignette: 0.18, zenith: 0x4c9cff, horizon: 0xd8eeff, cloud: 0xffffff, glow: 0xfff8e0, night: 0 }),
      R({ keyCol: 0xff9860, keyStrength: 2.4, fillCol: 0xa8a8ff, fillStrength: 0.45, sky: 0xffc4a8, skyK: 0.8, bounce: 0xe8b880, bounceK: 0.5, rim: 0xffb478, rimK: 1.0, shadowTint: 0x584a90, shadowDepth: 0.56, fog: 0xffbc9c, fogDensity: 0.03, exposure: 1.05, saturation: 1.16, lift: 0x100812, gain: 0xfff0e0, bloom: 0.45, vignette: 0.26, zenith: 0x6c6cd4, horizon: 0xff9460, cloud: 0xffa890, glow: 0xff8a3c, night: 0.12 }),
      R({ keyCol: 0xa4b8ff, keyStrength: 1.1, fillCol: 0xc8b0ff, fillStrength: 0.3, sky: 0x4656a8, skyK: 0.85, bounce: 0x34405e, bounceK: 0.35, rim: 0xd0dcff, rimK: 1.0, shadowTint: 0x181a44, shadowDepth: 0.6, fog: 0x1c2250, fogDensity: 0.045, exposure: 1.2, saturation: 1.0, lift: 0x080a1e, gain: 0xeef2ff, bloom: 0.58, vignette: 0.36, zenith: 0x0a1038, horizon: 0x283670, cloud: 0x34447c, glow: 0xdce6ff, night: 1 }),
    ],
  },
  {
    id: 4, name: 'Rainy Woods', dapple: 0.3,
    keys: [
      R({ keyCol: 0xe8c8a8, keyStrength: 1.6, fillCol: 0xb8d0e0, fillStrength: 0.55, sky: 0xb8c8d4, skyK: 0.9, bounce: 0x9ab080, bounceK: 0.5, rim: 0xe8f0ff, rimK: 0.6, shadowTint: 0x5a6a8a, shadowDepth: 0.48, fog: 0xc8d4d4, fogDensity: 0.06, exposure: 1.02, saturation: 1.04, lift: 0x0a0e10, gain: 0xfff8f0, bloom: 0.36, vignette: 0.26, zenith: 0x8898b0, horizon: 0xd0d0c8, cloud: 0xd8dcdc, glow: 0xffe0c0, night: 0 }),
      R({ keyCol: 0xeef2ea, keyStrength: 1.9, fillCol: 0xd0e4d8, fillStrength: 0.5, sky: 0xb4c8d0, skyK: 0.95, bounce: 0x98b878, bounceK: 0.5, rim: 0xf0f8ff, rimK: 0.55, shadowTint: 0x5a7088, shadowDepth: 0.45, fog: 0xc0d0cc, fogDensity: 0.055, exposure: 1.03, saturation: 1.06, lift: 0x080e0c, gain: 0xfafff6, bloom: 0.34, vignette: 0.24, zenith: 0x7890a8, horizon: 0xc8d4cc, cloud: 0xe0e4e4, glow: 0xf8f4e0, night: 0 }),
      R({ keyCol: 0xffa070, keyStrength: 1.8, fillCol: 0x9aa0d0, fillStrength: 0.5, sky: 0xd0b0a8, skyK: 0.8, bounce: 0xa09070, bounceK: 0.45, rim: 0xffc090, rimK: 0.9, shadowTint: 0x4a3c70, shadowDepth: 0.55, fog: 0xc8a8a0, fogDensity: 0.06, exposure: 1.04, saturation: 1.1, lift: 0x0e0810, gain: 0xfff0e4, bloom: 0.44, vignette: 0.3, zenith: 0x6a68b0, horizon: 0xe8a080, cloud: 0xd8a8a0, glow: 0xff9858, night: 0.15 }),
      R({ keyCol: 0x98aee0, keyStrength: 0.95, fillCol: 0xffb070, fillStrength: 0.65, sky: 0x40507c, skyK: 0.8, bounce: 0x2c3a40, bounceK: 0.35, rim: 0xc0d0f0, rimK: 0.9, shadowTint: 0x141c30, shadowDepth: 0.62, fog: 0x1c2638, fogDensity: 0.07, exposure: 1.22, saturation: 0.98, lift: 0x080c16, gain: 0xeef4ff, bloom: 0.58, vignette: 0.38, zenith: 0x0a1226, horizon: 0x223040, cloud: 0x2a3848, glow: 0xd0dcff, night: 1 }),
    ],
  },
  {
    id: 5, name: 'Frosty Greenhouse', dapple: 0,
    keys: [
      R({ keyCol: 0xffc4a0, keyStrength: 1.8, fillCol: 0xb4ccff, fillStrength: 0.6, sky: 0xd0dcf4, skyK: 0.9, bounce: 0xe8d8d0, bounceK: 0.5, rim: 0xe8f0ff, rimK: 0.8, shadowTint: 0x6070a8, shadowDepth: 0.5, fog: 0xe0e4f4, fogDensity: 0.04, exposure: 1.04, saturation: 1.04, lift: 0x0a0a14, gain: 0xfff8f4, bloom: 0.4, vignette: 0.24, zenith: 0x90a8e0, horizon: 0xf4d8d0, cloud: 0xf0f0f8, glow: 0xffd0b0, night: 0 }),
      R({ keyCol: 0xfff4ea, keyStrength: 2.2, fillCol: 0xc0d4ff, fillStrength: 0.55, sky: 0xd8e4fa, skyK: 0.95, bounce: 0xf0e8e8, bounceK: 0.55, rim: 0xf4f8ff, rimK: 0.7, shadowTint: 0x6878b0, shadowDepth: 0.46, fog: 0xe8eefa, fogDensity: 0.035, exposure: 1.02, saturation: 1.02, lift: 0x0a0a14, gain: 0xfcfcff, bloom: 0.36, vignette: 0.22, zenith: 0x8cb0f0, horizon: 0xe8f0fc, cloud: 0xffffff, glow: 0xfff6ea, night: 0 }),
      R({ keyCol: 0xffa888, keyStrength: 1.8, fillCol: 0xa0b0f0, fillStrength: 0.6, sky: 0xe0c0c8, skyK: 0.8, bounce: 0xe0c0b8, bounceK: 0.5, rim: 0xffd0c0, rimK: 0.9, shadowTint: 0x504078, shadowDepth: 0.55, fog: 0xe0c8d0, fogDensity: 0.045, exposure: 1.05, saturation: 1.08, lift: 0x100a14, gain: 0xfff2ec, bloom: 0.46, vignette: 0.28, zenith: 0x7478c8, horizon: 0xf8b4a8, cloud: 0xf0c0c0, glow: 0xffa080, night: 0.15 }),
      R({ keyCol: 0xa8c0ff, keyStrength: 1.0, fillCol: 0xffa860, fillStrength: 0.85, sky: 0x4a58a0, skyK: 0.8, bounce: 0x3a3a5a, bounceK: 0.4, rim: 0xd0e0ff, rimK: 1.0, shadowTint: 0x1a1a40, shadowDepth: 0.6, fog: 0x242a58, fogDensity: 0.05, exposure: 1.2, saturation: 1.0, lift: 0x0a0a1c, gain: 0xf2f2ff, bloom: 0.6, vignette: 0.36, zenith: 0x0c1240, horizon: 0x2c3878, cloud: 0x384680, glow: 0xdce4ff, night: 1 }),
    ],
  },
];

const U = <T>(value: T) => ({ value });

/** One set of uniform objects shared by reference by every material of the kit. */
export function createLightUniforms() {
  return {
    uKeyDir: U(new THREE.Vector3(0, 1, 0)),
    uKeyTx: U(new THREE.Vector3(1, 0, 0)),
    uKeyTy: U(new THREE.Vector3(0, 0, 1)),
    uKeyCol: U(new THREE.Color()),
    uFillDir: U(new THREE.Vector3(0, 1, 0)),
    uFillCol: U(new THREE.Color()),
    uSky: U(new THREE.Color()),
    uBounce: U(new THREE.Color()),
    uRimCol: U(new THREE.Color()),
    uShadowTint: U(new THREE.Color()),
    uShadowDepth: U(0.5),
    uFogCol: U(new THREE.Color()),
    uFogDensity: U(0.03),
    uDapple: U(0),
    uTime: U(0),
    uShadowMap: U<THREE.Texture | null>(null),
    uShadowMat: U(new THREE.Matrix4()),
    uShadowTexel: U(1 / 1024),
    uExposure: U(1),
    uSaturation: U(1),
    uLift: U(new THREE.Color()),
    uGain: U(new THREE.Color(1, 1, 1)),
    uVignette: U(0.2),
    uRes: U(new THREE.Vector2(1, 1)),
    // the wind at Puff (x, z) and its gustiness: everything that sways reads it
    uWind: U(new THREE.Vector3(0, 0, 0)),
    // sky
    uZenith: U(new THREE.Color()),
    uHorizon: U(new THREE.Color()),
    uCloudCol: U(new THREE.Color()),
    uGlowCol: U(new THREE.Color()),
    uNight: U(0),
    uSunDir: U(new THREE.Vector3(0, 1, 0)),
    /** 0..1 how overcast (rain days) */
    uOvercast: U(0),
    /** a lightning flash 0..1 */
    uFlash: U(0),
  };
}
export type LightUniforms = ReturnType<typeof createLightUniforms>;

const tmpA = new THREE.Color(), tmpB = new THREE.Color();
function mixHex(a: number, b: number, k: number): number {
  tmpA.set(a);
  tmpB.set(b);
  return tmpA.lerp(tmpB, k).getHex();
}
const NUM_KEYS = ['keyStrength', 'fillStrength', 'skyK', 'bounceK', 'rimK', 'shadowDepth', 'fogDensity', 'exposure', 'saturation', 'bloom', 'vignette', 'night'] as const;
const COL_KEYS = ['keyCol', 'fillCol', 'sky', 'bounce', 'rim', 'shadowTint', 'fog', 'lift', 'gain', 'zenith', 'horizon', 'cloud', 'glow'] as const;

/** Blend two rigs (k = 0: a, 1: b) into `out`. */
export function mixRig(a: Rig, b: Rig, k: number, out: Rig): Rig {
  for (const n of NUM_KEYS) out[n] = a[n] + (b[n] - a[n]) * k;
  for (const c of COL_KEYS) out[c] = mixHex(a[c], b[c], k);
  return out;
}

/**
 * The rig at a point of the Day. `clock` 0 = dawn, 0.5 = noon, 1 = dusk; `night` 0..1 blends toward the night key.
 */
export function rigAt(w: WorldLight, clock: number, night: number, out: Rig): Rig {
  const [dawn, noon, dusk, nightKey] = w.keys;
  if (clock < 0.4) mixRig(dawn, noon, smooth(clock / 0.4), out);
  else if (clock < 0.62) mixRig(noon, noon, 0, out);
  else mixRig(noon, dusk, smooth((clock - 0.62) / 0.38), out);
  if (night > 0) {
    const day = { ...out };
    mixRig(day, nightKey, night, out);
  }
  return out;
}
const smooth = (v: number) => {
  const k = v < 0 ? 0 : v > 1 ? 1 : v;
  return k * k * (3 - 2 * k);
};

/** The sun's direction for a clock 0..1 (rises at the back left, sets at the back right; low in winter). */
export function sunDir(clock: number, out: THREE.Vector3, elevation = 1): THREE.Vector3 {
  const a = -1.15 + clock * 2.3;
  const h = Math.sin(Math.PI * Math.min(1, Math.max(0, clock * 0.9 + 0.05))) * 0.85 * elevation + 0.18;
  return out.set(Math.sin(a) * 0.85, h, -Math.cos(a) * 0.55 - 0.25).normalize();
}

const lin = (c: THREE.Color, hex: number, k = 1) => c.set(hex).multiplyScalar(k);
/** Rig strengths are written in KITTEN SNACKS' units; this brings a lit white surface to about 1.0 before the tone curve. */
const LIGHT_SCALE = 0.44;

export function applyRig(u: LightUniforms, rig: Rig, keyDir: THREE.Vector3, flash = 0): void {
  u.uKeyDir.value.copy(keyDir).normalize();
  u.uKeyTx.value.crossVectors(u.uKeyDir.value, new THREE.Vector3(0, 0, 1)).normalize();
  u.uKeyTy.value.crossVectors(u.uKeyTx.value, u.uKeyDir.value).normalize();
  lin(u.uKeyCol.value, rig.keyCol, rig.keyStrength * LIGHT_SCALE * (1 + flash * 1.5));
  // the fill comes from the camera side, a little to the opposite of the key
  u.uFillDir.value.set(-keyDir.x * 0.6, 0.5, 0.8).normalize();
  lin(u.uFillCol.value, rig.fillCol, rig.fillStrength * LIGHT_SCALE);
  lin(u.uSky.value, rig.sky, rig.skyK * LIGHT_SCALE * (1 + flash * 2));
  lin(u.uBounce.value, rig.bounce, rig.bounceK * LIGHT_SCALE);
  lin(u.uRimCol.value, rig.rim, rig.rimK);
  lin(u.uShadowTint.value, rig.shadowTint);
  u.uShadowDepth.value = rig.shadowDepth;
  lin(u.uFogCol.value, rig.fog);
  u.uFogDensity.value = rig.fogDensity;
  u.uExposure.value = rig.exposure;
  u.uSaturation.value = rig.saturation;
  lin(u.uLift.value, rig.lift);
  lin(u.uGain.value, rig.gain);
  u.uVignette.value = rig.vignette;
  lin(u.uZenith.value, rig.zenith);
  lin(u.uHorizon.value, rig.horizon);
  lin(u.uCloudCol.value, rig.cloud);
  lin(u.uGlowCol.value, rig.glow);
  u.uNight.value = rig.night;
  u.uSunDir.value.copy(keyDir).normalize();
  u.uFlash.value = flash;
}

// ---- GLSL -------------------------------------------------------------------------------------

export const GLSL_HEAD_VS = /* glsl */ `precision highp float;
precision highp int;
uniform mat4 projectionMatrix;
uniform mat4 viewMatrix;
uniform mat4 modelMatrix;
uniform vec3 cameraPosition;
// safe forms: normalize() of a zero vector and atan(0, 0) are NaN on some phone GPUs, and one NaN pixel blooms
// into a black blob (KITTEN SNACKS had the same with pow() of a negative number)
vec3 nrmz(vec3 v){ return v * inversesqrt(max(dot(v, v), 1e-12)); }
float atan2z(float y, float x){ return atan(y, (x == 0.0 && y == 0.0) ? 1.0 : x); }
`;

export const GLSL_HEAD_FS = /* glsl */ `precision highp float;
precision highp int;
precision highp sampler2DShadow;
uniform vec3 cameraPosition;
out vec4 fragColor;
// safe forms: normalize() of a zero vector and atan(0, 0) are NaN on some phone GPUs, and one NaN pixel blooms
// into a black blob (KITTEN SNACKS had the same with pow() of a negative number)
vec3 nrmz(vec3 v){ return v * inversesqrt(max(dot(v, v), 1e-12)); }
float atan2z(float y, float x){ return atan(y, (x == 0.0 && y == 0.0) ? 1.0 : x); }
`;

export const GLSL_NOISE = /* glsl */ `
float hash11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec2 hash22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y); }
float vnoise3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = mix(hash13(i), hash13(i + vec3(1.0, 0.0, 0.0)), f.x), b = mix(hash13(i + vec3(0.0, 1.0, 0.0)), hash13(i + vec3(1.0, 1.0, 0.0)), f.x);
  float c = mix(hash13(i + vec3(0.0, 0.0, 1.0)), hash13(i + vec3(1.0, 0.0, 1.0)), f.x), d = mix(hash13(i + vec3(0.0, 1.0, 1.0)), hash13(i + vec3(1.0, 1.0, 1.0)), f.x);
  return mix(mix(a, b, f.y), mix(c, d, f.y), f.z); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += vnoise(p) * a; p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;

/** Tone curve, grade, vignette, sRGB. Shared by the composite pass and by materials on the low tier. */
export const GLSL_TONE = /* glsl */ `
uniform float uExposure, uSaturation, uVignette;
uniform vec3 uLift, uGain;
uniform vec2 uRes;
vec3 toneMap(vec3 x){ x *= uExposure; vec3 a = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); return mix(clamp(a, 0.0, 1.0), clamp(x, 0.0, 1.0), 0.2); }
vec3 gradeColor(vec3 c, vec2 uv){
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSaturation);
  c = c * uGain + uLift * (1.0 - c) * 1.5;
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);
  vec2 q = (uv - 0.5) * vec2(1.0, uRes.y / max(uRes.x, 1.0) * 0.62);
  float v = smoothstep(0.42, 1.05, length(q) * 1.55);
  c *= mix(vec3(1.0), uLift * 6.0 + 0.32, v * uVignette * 2.2);
  return c;
}
vec3 toSRGB(vec3 c){ return pow(clamp(c, 0.0, 1.0), vec3(0.4545)); }
`;

/**
 * Lighting. Defines:
 *   struct Surf { albedo, n, wrap, shin, spec, refl, trans, rim, ao, transCol }
 *   vec3 shade(Surf s, vec3 worldPos)     lit colour, linear
 *   vec4 finish(vec3 col, vec3 worldPos)  haze, and on the low tier tone + grade + sRGB
 */
export const GLSL_LIGHT = /* glsl */ `
uniform vec3 uKeyDir, uKeyTx, uKeyTy, uKeyCol, uFillDir, uFillCol, uSky, uBounce, uRimCol, uShadowTint, uFogCol;
uniform float uShadowDepth, uFogDensity, uDapple, uTime;
${GLSL_NOISE}
#ifdef DIRECT_OUT
${GLSL_TONE}
#endif
#ifdef USE_SHADOW
uniform sampler2DShadow uShadowMap;
uniform mat4 uShadowMat;
uniform float uShadowTexel;
float shadowAt(vec3 wp, vec3 n){
  vec3 p = (uShadowMat * vec4(wp + n * 0.03, 1.0)).xyz;
  if (p.x < 0.002 || p.x > 0.998 || p.y < 0.002 || p.y > 0.998 || p.z > 1.0) return 1.0;
  p.z -= 0.0012;
  float r = uShadowTexel * 1.7;
#if SHADOW_TAPS > 4
  float a = hash12(gl_FragCoord.xy) * 6.2832;
  vec2 c = vec2(cos(a), sin(a));
  mat2 R = mat2(c.x, c.y, -c.y, c.x);
  float s = texture(uShadowMap, p) * 2.0;
  s += texture(uShadowMap, vec3(p.xy + R * vec2(0.95, 0.10) * r, p.z));
  s += texture(uShadowMap, vec3(p.xy + R * vec2(-0.90, -0.25) * r, p.z));
  s += texture(uShadowMap, vec3(p.xy + R * vec2(0.20, 0.92) * r, p.z));
  s += texture(uShadowMap, vec3(p.xy + R * vec2(-0.15, -0.96) * r, p.z));
  s += texture(uShadowMap, vec3(p.xy + R * vec2(0.52, -0.50) * r, p.z));
  s += texture(uShadowMap, vec3(p.xy + R * vec2(-0.55, 0.48) * r, p.z));
  s += texture(uShadowMap, vec3(p.xy + R * vec2(0.42, 0.38) * r * 0.5, p.z));
  return s / 9.0;
#else
  float s = texture(uShadowMap, vec3(p.xy + vec2(0.5, 0.5) * r, p.z)) + texture(uShadowMap, vec3(p.xy + vec2(-0.5, 0.5) * r, p.z))
          + texture(uShadowMap, vec3(p.xy + vec2(0.5, -0.5) * r, p.z)) + texture(uShadowMap, vec3(p.xy + vec2(-0.5, -0.5) * r, p.z));
  return s * 0.25;
#endif
}
#else
float shadowAt(vec3 wp, vec3 n){ return 1.0; }
#endif

struct Surf { vec3 albedo; vec3 n; float wrap; float shin; float spec; float refl; float trans; float rim; float ao; vec3 transCol; };

vec3 envColor(vec3 r){
  vec3 c = mix(uBounce, uSky, smoothstep(-0.3, 0.7, r.y)) * 1.15;
  float k = max(dot(r, uKeyDir), 0.0);
  float u = dot(r, uKeyTx), v = dot(r, uKeyTy);
  float win = smoothstep(0.30, 0.22, abs(u)) * smoothstep(0.30, 0.22, abs(v)) * step(0.0, k);
  win *= smoothstep(0.012, 0.035, abs(u)) * smoothstep(0.012, 0.035, abs(v));
  return c + uKeyCol * (win * 1.5 + pow(k, 6.0) * 0.18);
}

float keyDapple(vec3 wp){
  if (uDapple <= 0.0) return 1.0;
  float d = vnoise(wp.xz * 0.5 + vec2(uTime * 0.04, 0.0)) * 0.62 + vnoise(wp.xz * 1.3 - vec2(0.0, uTime * 0.03)) * 0.38;
  return 1.0 - uDapple * smoothstep(0.4, 0.64, d);
}

vec3 shade(Surf s, vec3 wp){
  vec3 v = normalize(cameraPosition - wp);
  float vis = shadowAt(wp, s.n) * keyDapple(wp);
  float nl = dot(s.n, uKeyDir);
  float diff = clamp((nl + s.wrap) / (1.0 + s.wrap), 0.0, 1.0);
  vec3 amb = mix(uBounce, uSky, s.n.y * 0.5 + 0.5) * s.ao;
  amb *= mix(vec3(1.0), uShadowTint * 1.45, (1.0 - vis * diff) * uShadowDepth);
  vec3 fill = uFillCol * clamp((dot(s.n, uFillDir) + 0.6) / 1.6, 0.0, 1.0) * (0.5 + 0.5 * s.ao);
  vec3 col = s.albedo * (amb + uKeyCol * diff * vis + fill);
  float nv = clamp(dot(s.n, v), 0.0, 1.0);
  vec3 h = nrmz(uKeyDir + v);
  col += uKeyCol * pow(max(dot(s.n, h), 0.0), s.shin) * s.spec * vis;
  float fres = 0.05 + 0.95 * pow(1.0 - nv, 5.0);
  col += envColor(reflect(-v, s.n)) * fres * s.refl * (0.45 + 0.55 * vis) * s.ao;
  float back = pow(clamp(dot(v, -uKeyDir) * 0.5 + 0.5, 0.0, 1.0), 2.0) + clamp(-nl, 0.0, 1.0) * 0.35;
  col += uKeyCol * s.transCol * back * s.trans * (0.4 + 0.6 * vis);
  col += uRimCol * pow(1.0 - nv, 2.4) * s.rim * (0.35 + 0.65 * clamp(nl * 0.5 + 0.6, 0.0, 1.0)) * (0.5 + 0.5 * length(uKeyCol));
  return col;
}

vec4 finish(vec3 col, vec3 wp){
  float haze = 1.0 - exp(-max(0.0, -wp.z - 3.0) * uFogDensity);
  col = mix(col, uFogCol, haze);
#ifdef DIRECT_OUT
  vec2 uv = gl_FragCoord.xy / uRes;
  return vec4(toSRGB(gradeColor(toneMap(col), uv)), 1.0);
#else
  return vec4(col, 1.0);
#endif
}
`;

/** `#define` lines for a tier. */
export function tierDefines(tier: Tier, shadows: boolean): Record<string, string | number> {
  const d: Record<string, string | number> = {};
  if (shadows && tier !== 'low') {
    d.USE_SHADOW = 1;
    d.SHADOW_TAPS = tier === 'high' ? 9 : 4;
  }
  if (tier === 'low') d.DIRECT_OUT = 1;
  d[tier === 'high' ? 'TIER_HIGH' : tier === 'mid' ? 'TIER_MID' : 'TIER_LOW'] = 1;
  return d;
}

/** Depth-only fragment shader for the shadow pass. */
export const GLSL_DEPTH_FS = /* glsl */ `precision highp float;
out vec4 fragColor;
void main(){ fragColor = vec4(1.0); }
`;
