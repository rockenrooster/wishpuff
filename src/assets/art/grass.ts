/**
 * Grass (ART_AUDIO.md 1.8): instanced blades that lean with the wind (uWind) and with travelling gust fronts, so the
 * wind is always visible. A few blades carry a little flower head.
 *
 *   const g = createGrass(look, { count: 3000, area: [-4, 4, -6, 2.5], avoid: [[0, 0, 0.8]], colour: 0x6cbf45 });
 */
import * as THREE from 'three';
import { GLSL_HEAD_FS, GLSL_HEAD_VS, GLSL_LIGHT } from './lighting.ts';
import type { Look } from './look.ts';

const VS = /* glsl */ `${GLSL_HEAD_VS}
uniform float uTime;
uniform vec3 uWind;
uniform float uHeight;
in vec3 position;   // x: side -1/1, y: t along 0..1
in vec4 aBlade;     // x, z, height, yaw
in vec4 aBlade2;    // lean, colour mix, flower (0 none, 1..4 colour), phase
out vec3 vWorld; out vec3 vNormal; out float vT; flat out float vMix; flat out float vFlower; out float vSide;
void main(){
  float t = position.y;
  float h = aBlade.z * uHeight;
  float yaw = aBlade.w;
  vec3 fwd = vec3(sin(yaw), 0.0, cos(yaw));
  vec3 side = vec3(cos(yaw), 0.0, -sin(yaw));
  // the wind: the global wind plus a gust front rolling across in x, plus each blade's own sway
  float front = sin(aBlade.x * 0.9 - uTime * 3.0 * sign(uWind.x + 0.001) + aBlade.y * 0.3) * 0.5 + 0.5;
  float w = uWind.x * (0.7 + 0.6 * front) + sin(uTime * 1.7 + aBlade2.w * 6.28) * 0.12;
  float wz = uWind.y * 0.5 + cos(uTime * 1.3 + aBlade2.w * 4.0) * 0.06;
  vec2 bend = vec2(w, wz) * 0.55 + aBlade2.x * vec2(sin(yaw), cos(yaw));
  vec3 p = vec3(aBlade.x, 0.0, aBlade.y);
  p += vec3(bend.x, 0.0, bend.y) * h * t * t;
  p.y += h * t * (1.0 - 0.3 * dot(bend, bend) * t);
  float width = 0.028 * (1.0 - t * 0.85) * (0.6 + aBlade.z);
  p += side * position.x * width;
  vWorld = p; vNormal = normalize(fwd + vec3(0.0, 0.3, 0.0)); vT = t; vMix = aBlade2.y; vFlower = aBlade2.z; vSide = position.x;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const FS = /* glsl */ `${GLSL_HEAD_FS}
${GLSL_LIGHT}
uniform vec3 uGrassA, uGrassB, uTip;
in vec3 vWorld; in vec3 vNormal; in float vT; flat in float vMix; flat in float vFlower; in float vSide;
void main(){
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  vec3 alb = mix(uGrassA, uGrassB, vMix) * (0.55 + 0.45 * vT);
  alb = mix(alb, uTip, smoothstep(0.7, 1.0, vT) * 0.5);
  if (vFlower > 0.5 && vT > 0.86) {
    vec3 fc = vFlower < 1.5 ? vec3(1.0, 0.62, 0.78) : vFlower < 2.5 ? vec3(1.0, 0.86, 0.3) : vFlower < 3.5 ? vec3(0.98, 0.98, 1.0) : vec3(0.75, 0.6, 1.0);
    alb = fc;
  }
  Surf s; s.albedo = alb; s.n = n; s.wrap = 0.7; s.shin = 20.0; s.spec = 0.06; s.refl = 0.0;
  s.trans = 0.5; s.rim = 0.25; s.ao = 0.45 + 0.55 * vT; s.transCol = vec3(0.6, 1.0, 0.3);
  fragColor = finish(shade(s, vWorld), vWorld);
}`;

export interface GrassOptions {
  count: number;
  /** [x0, x1, z0, z1] */
  area: [number, number, number, number];
  /** circles to keep clear: [x, z, r] */
  avoid?: [number, number, number][];
  height?: number;
  colour?: number;
  colour2?: number;
  /** 0..1 how many blades carry a flower */
  flowers?: number;
  seed?: number;
}

export function createGrass(look: Look, o: GrassOptions): THREE.Mesh {
  const segs = 4;
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= segs; i++) pos.push(-1, i / segs, 0, 1, i / segs, 0);
  for (let i = 0; i < segs; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const base = new THREE.BufferGeometry();
  base.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  base.setIndex(idx);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  g.setAttribute('position', base.getAttribute('position'));
  const a = new Float32Array(o.count * 4), b = new Float32Array(o.count * 4);
  let s = (o.seed ?? 7) * 7919;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const [x0, x1, z0, z1] = o.area;
  let k = 0;
  for (let tries = 0; k < o.count && tries < o.count * 4; tries++) {
    // denser toward the camera
    const z = z0 + (z1 - z0) * Math.sqrt(r());
    const x = x0 + (x1 - x0) * r();
    if (o.avoid?.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
    const h = 0.25 + r() * 0.45 + (z < 0 ? r() * 0.3 : 0);
    a.set([x, z, h, r() * 6.283], k * 4);
    b.set([(r() - 0.5) * 0.4, r(), r() < (o.flowers ?? 0) ? 1 + Math.floor(r() * 4) : 0, r()], k * 4);
    k++;
  }
  g.setAttribute('aBlade', new THREE.InstancedBufferAttribute(a, 4));
  g.setAttribute('aBlade2', new THREE.InstancedBufferAttribute(b, 4));
  g.instanceCount = k;
  const c = (h: number) => new THREE.Color(h);
  const mat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS,
    uniforms: { ...look.uniforms, uHeight: { value: o.height ?? 1 }, uGrassA: { value: c(o.colour ?? 0x4e9a38) }, uGrassB: { value: c(o.colour2 ?? 0x86c850) }, uTip: { value: c(0xd8f08a) } },
    defines: { ...look.defines }, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  return mesh;
}
