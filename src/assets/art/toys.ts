/**
 * The Meadow's toys (PLAN.md section 13): a heart kite, a music box, a pinwheel, a wind chime, a firefly jar, a sun
 * lamp, and the rainbow after rain. Each is built the first time it is used; the Meadow (src/game/meadow.ts) moves
 * the parts.
 */
import * as THREE from 'three';
import { Builder, M, PAT, lathe, paintMaterial } from './kit.ts';
import { GLSL_HEAD_FS, GLSL_HEAD_VS } from './lighting.ts';
import type { Look } from './look.ts';
import { glassMaterial } from './sets.ts';

const mesh = (look: Look, b: Builder): THREE.Mesh => {
  const m = new THREE.Mesh(b.geometry(), paintMaterial(look));
  m.frustumCulled = false;
  return m;
};

/** a heart kite with a tail of bows and its string (a unit-long rod scaled to length) */
export function buildKite(look: Look): { g: THREE.Mesh; bows: THREE.Mesh[]; line: THREE.Mesh } {
  const heart = new THREE.Shape();
  for (let k = 0; k <= 40; k++) {
    const t = (k / 40) * Math.PI * 2;
    const x = Math.pow(Math.sin(t), 3) * 0.55, y = ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16) * 0.55 + 0.08;
    if (k === 0) heart.moveTo(x, y); else heart.lineTo(x, y);
  }
  const b = new Builder();
  b.add(new THREE.ExtrudeGeometry(heart, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 }), { color: 0xff8fc0, color2: 0xffffff, pat: PAT.cloth, p1: 2, glow: 0.12 }, M.at(0, 0, -0.015));
  b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.95, 5), { color: 0xc8a070, pat: PAT.wood }, M.at(0, -0.05, -0.04));
  b.add(new THREE.CylinderGeometry(0.012, 0.012, 1.0, 5), { color: 0xc8a070, pat: PAT.wood }, M.at(0, 0.12, -0.04, 0, 0, Math.PI / 2));
  const g = new THREE.Mesh(b.geometry(), paintMaterial(look));
  g.frustumCulled = false;
  const bows: THREE.Mesh[] = [];
  for (let k = 0; k < 6; k++) {
    const bb = new Builder();
    for (const s of [-1, 1]) bb.add(new THREE.ConeGeometry(0.06, 0.12, 8), { color: [0xffd84a, 0x7ec4ff, 0xb79cf2][k % 3], pat: PAT.cloth }, M.at(s * 0.06, 0, 0, 0, 0, s * Math.PI / 2));
    const m = new THREE.Mesh(bb.geometry(), paintMaterial(look));
    m.frustumCulled = false;
    bows.push(m);
  }
  const line = new THREE.Mesh(new Builder().add(new THREE.CylinderGeometry(0.008, 0.008, 1, 4), { color: 0xfffaf0 }).geometry(), paintMaterial(look));
  line.frustumCulled = false;
  return { g, bows, line };
}

/** a little music box on a stone: its lid opens, the crank turns */
export function buildMusicBox(look: Look): { g: THREE.Group; lid: THREE.Mesh; crank: THREE.Mesh } {
  const g = new THREE.Group();
  const b = new Builder();
  b.add(new THREE.CylinderGeometry(0.34, 0.4, 0.3, 12), { color: 0xb8b0a4, pat: PAT.stone }, M.at(0, 0.15, 0));
  b.add(new THREE.BoxGeometry(0.46, 0.24, 0.32), { color: 0xffa8c4, color2: 0xfff2e0, pat: PAT.paint }, M.at(0, 0.42, 0));
  b.add(new THREE.BoxGeometry(0.48, 0.03, 0.34), { color: 0xffd23a, pat: PAT.metal, gloss: 0.8 }, M.at(0, 0.31, 0));
  b.add(new THREE.BoxGeometry(0.4, 0.02, 0.26), { color: 0xd8c070, pat: PAT.metal, gloss: 0.8 }, M.at(0, 0.545, 0));
  // the tiny dancer inside: a dandelion seed on a pin
  b.add(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 4), { color: 0xffffff }, M.at(0, 0.61, 0));
  b.add(new THREE.SphereGeometry(0.035, 8, 6), { color: 0xfff8e8, glow: 0.4 }, M.at(0, 0.68, 0));
  const body = new THREE.Mesh(b.geometry(), paintMaterial(look));
  body.frustumCulled = false;
  const lb = new Builder();
  lb.add(new THREE.BoxGeometry(0.48, 0.05, 0.34), { color: 0xffa8c4, color2: 0xfff2e0, pat: PAT.paint }, M.at(0, 0.025, 0.17));
  lb.add(new THREE.SphereGeometry(0.04, 8, 6), { color: 0xffd23a, pat: PAT.metal, gloss: 0.8 }, M.at(0, 0.06, 0.17));
  const lid = new THREE.Mesh(lb.geometry(), paintMaterial(look));
  lid.position.set(0, 0.54, -0.17);
  lid.frustumCulled = false;
  const cb = new Builder();
  cb.add(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 5), { color: 0xffd23a, pat: PAT.metal }, M.at(0.04, 0, 0, 0, 0, Math.PI / 2));
  cb.add(new THREE.BoxGeometry(0.02, 0.1, 0.02), { color: 0xffd23a, pat: PAT.metal }, M.at(0.08, 0.04, 0));
  cb.add(new THREE.SphereGeometry(0.025, 8, 6), { color: 0xfff2e0 }, M.at(0.1, 0.09, 0));
  const crank = new THREE.Mesh(cb.geometry(), paintMaterial(look));
  crank.position.set(0.23, 0.42, 0);
  crank.frustumCulled = false;
  g.add(body, lid, crank);
  return { g, lid, crank };
}

const RAINBOW_VS = /* glsl */ `${GLSL_HEAD_VS}
in vec3 position;
out vec2 vP;
void main(){ vP = position.xy; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`;
const RAINBOW_FS = /* glsl */ `${GLSL_HEAD_FS}
uniform float uA;
in vec2 vP;
void main(){
  float r = (length(vP) - 6.6) / 1.4;                      // 0 inner (violet) .. 1 outer (red)
  vec3 hue = clamp(abs(mod((1.0 - r) * 0.8 * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  vec3 col = mix(vec3(1.0), hue, 0.75);
  float a = smoothstep(0.0, 0.15, r) * smoothstep(1.0, 0.85, r) * smoothstep(0.0, 2.5, vP.y) * uA;
  if (a < 0.003) discard;
#ifdef DIRECT_OUT
  fragColor = vec4(col, a);
#else
  fragColor = vec4(pow(col, vec3(2.2)) * 1.25, a);
#endif
}`;

/** the rainbow: a ring's upper half, banded by radius (6.6 inner .. 8 outer); `uA` fades it */
export function buildRainbow(look: Look): THREE.Mesh {
  const geo = new THREE.RingGeometry(6.6, 8, 96, 1, 0, Math.PI);
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: RAINBOW_VS, fragmentShader: RAINBOW_FS, uniforms: { uA: { value: 0 } }, defines: { ...look.defines }, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  return m;
}

/** a paper pinwheel on a striped stick; the wheel spins round its z */
export function buildPinwheel(look: Look): { g: THREE.Group; wheel: THREE.Mesh } {
  const g = new THREE.Group();
  const b = new Builder();
  b.add(new THREE.CylinderGeometry(0.018, 0.018, 1.1, 6), { color: 0xffffff, color2: 0xff8fb8, pat: PAT.knit, p1: 12 }, M.at(0, 0.55, 0));
  const wb = new Builder();
  const cols = [0xff8fb8, 0xffd84a, 0x7ec4ff, 0x9ef0c4];
  for (let k = 0; k < 4; k++) {
    const vane = new THREE.Shape();
    vane.moveTo(0, 0);
    vane.lineTo(0.3, 0.02);
    vane.quadraticCurveTo(0.31, 0.27, 0.05, 0.3);
    vane.lineTo(0, 0);
    wb.add(new THREE.ExtrudeGeometry(vane, { depth: 0.01, bevelEnabled: false, curveSegments: 6 }), { color: cols[k], pat: PAT.paint }, M.at(0, 0, 0, 0, 0, (k * Math.PI) / 2).multiply(M.at(0, 0, 0, 0.35, 0, 0)));
  }
  wb.add(new THREE.SphereGeometry(0.035, 8, 6), { color: 0xffffff, pat: PAT.gloss, gloss: 0.6 }, M.at(0, 0, 0.03));
  const wheel = mesh(look, wb);
  wheel.position.set(0, 1.1, 0.03);
  g.add(mesh(look, b), wheel);
  return { g, wheel };
}

/** a wind chime on a shepherd's hook: five tubes and a clapper with a leaf sail, each on its own pivot */
export function buildChime(look: Look): { g: THREE.Group; tubes: THREE.Group[] } {
  const g = new THREE.Group();
  const b = new Builder();
  const iron = { color: 0x4a4a52, pat: PAT.metal, gloss: 0.5 };
  b.add(new THREE.CylinderGeometry(0.02, 0.025, 1.9, 6), iron, M.at(0, 0.95, 0));
  b.add(new THREE.TorusGeometry(0.22, 0.02, 6, 16, Math.PI), iron, M.at(-0.22, 1.9, 0, 0, Math.PI, 0));
  b.add(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 3), { color: 0xfff8e8 }, M.at(-0.44, 1.82, 0));
  b.add(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 16), { color: 0xc8a070, pat: PAT.wood }, M.at(-0.44, 1.73, 0));
  g.add(mesh(look, b));
  const tubes: THREE.Group[] = [];
  const cols = [0xd8e8f8, 0xfff0c0, 0xffd8e8, 0xd8f8e8, 0xe8e0ff];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    const len = 0.26 + k * 0.05;
    const tb = new Builder();
    tb.add(new THREE.CylinderGeometry(0.003, 0.003, 0.08, 3), { color: 0xfff8e8 }, M.at(0, -0.04, 0));
    tb.add(new THREE.CylinderGeometry(0.02, 0.02, len, 10), { color: cols[k], pat: PAT.metal, gloss: 0.85 }, M.at(0, -0.08 - len / 2, 0));
    const pivot = new THREE.Group();
    pivot.add(mesh(look, tb));
    pivot.position.set(-0.44 + Math.cos(a) * 0.1, 1.715, Math.sin(a) * 0.1);
    g.add(pivot);
    tubes.push(pivot);
  }
  const cb = new Builder();
  cb.add(new THREE.CylinderGeometry(0.003, 0.003, 0.5, 3), { color: 0xfff8e8 }, M.at(0, -0.25, 0));
  cb.add(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 12), { color: 0xc8a070, pat: PAT.wood }, M.at(0, -0.3, 0));
  cb.add(new THREE.SphereGeometry(0.07, 10, 8), { color: 0x7fd07a, pat: PAT.leaf }, M.at(0, -0.58, 0, 0, 0, 0, 0.8, 1.3, 0.15));
  const clap = new THREE.Group();
  clap.add(mesh(look, cb));
  clap.position.set(-0.44, 1.715, 0);
  g.add(clap);
  tubes.push(clap);
  return { g, tubes };
}

/** a glass jar of fireflies on a flat stone; the lid lifts off */
export function buildFireflyJar(look: Look): { g: THREE.Group; lid: THREE.Mesh } {
  const g = new THREE.Group();
  const b = new Builder();
  b.add(new THREE.CylinderGeometry(0.26, 0.3, 0.12, 10), { color: 0x9a9284, pat: PAT.stone }, M.at(0, 0.06, 0));
  for (let k = 0; k < 7; k++) b.add(new THREE.SphereGeometry(0.02, 6, 4), { color: 0xd8ff80, glow: 1.6 }, M.at(Math.cos(k * 2.4) * 0.09, 0.2 + (k % 4) * 0.06, Math.sin(k * 2.4) * 0.09));
  const glass = new THREE.Mesh(lathe([[0.001, 0.12], [0.16, 0.12], [0.18, 0.15], [0.19, 0.42], [0.15, 0.48], [0.14, 0.52]], 24), glassMaterial(look, { value: 0 }));
  glass.frustumCulled = false;
  const lb = new Builder();
  lb.add(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16), { color: 0xff8fb8, pat: PAT.fabric }, M.at(0, 0.025, 0));
  lb.add(new THREE.SphereGeometry(0.03, 8, 6), { color: 0xffd23a }, M.at(0, 0.06, 0));
  const lid = mesh(look, lb);
  lid.position.set(0, 0.52, 0);
  g.add(mesh(look, b), glass, lid);
  return { g, lid };
}

/** a little sun lamp: a stand that curves over, a shade and a warm bulb that always glows (it points along -x) */
export function buildSunLamp(look: Look): { g: THREE.Group; bulb: THREE.Vector3 } {
  const g = new THREE.Group();
  const b = new Builder();
  const brass = { color: 0xffc830, pat: PAT.metal, gloss: 0.8 };
  b.add(new THREE.CylinderGeometry(0.2, 0.24, 0.06, 18), { color: 0xfff2e0, pat: PAT.ceramic, gloss: 0.6 }, M.at(0, 0.03, 0));
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), brass, M.at(0, 0.6, 0));
  b.add(new THREE.TorusGeometry(0.2, 0.02, 6, 12, Math.PI / 2), brass, M.at(-0.2, 1.2, 0));
  b.add(new THREE.ConeGeometry(0.17, 0.2, 18, 1, true), { color: 0xff8fb8, pat: PAT.gloss, gloss: 0.6 }, M.at(-0.3, 1.33, 0, 0, 0, -0.7));
  b.add(new THREE.SphereGeometry(0.075, 12, 8), { color: 0xfff2c0, glow: 2.2 }, M.at(-0.36, 1.26, 0));
  g.add(mesh(look, b));
  return { g, bulb: new THREE.Vector3(-0.38, 1.24, 0) };
}
