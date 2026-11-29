/**
 * The worlds' dioramas (ART_AUDIO.md 1.8). Each set is a group: one merged, painted mesh for everything that stands
 * still, plus the few moving parts (the casement windows, the curtains, the door) with their own update.
 *
 * Coordinates: y up, the camera on +z. Puff's pot stands at the origin on the set's floor (y = 0).
 */
import * as THREE from 'three';
import { Builder, M, PAT, depthMaterial, lathe, paintMaterial, roundBox } from './kit.ts';
import { GLSL_HEAD_FS, GLSL_HEAD_VS, GLSL_LIGHT, GLSL_NOISE } from './lighting.ts';
import type { Look } from './look.ts';

export interface WorldSet {
  readonly id: number;
  readonly group: THREE.Group;
  /** the box the shadow map covers */
  readonly shadowBounds: [number, number, number, number, number, number];
  /** where the pot sits and the soil level in it */
  readonly soilY: number;
  /** the camera for a Day: position and target */
  readonly camPos: THREE.Vector3;
  readonly camTarget: THREE.Vector3;
  /** 0..1 how far each opening is open (World 1: the left and right casements; World 5: the door) */
  open: number[];
  update(time: number, dt: number, wind: THREE.Vector3): void;
  dispose(): void;
}

// ---- the pot --------------------------------------------------------------------------------------

export const POT = { height: 0.72, rim: 0.56, soil: 0.66 };

/** A terracotta pot with its soil; `wet` darkens both. */
export function buildPot(look: Look, wet: { value: number }, kind = 0): THREE.Mesh {
  const b = new Builder();
  void kind;
  const H = POT.height;
  b.add(lathe([[0.001, 0], [0.38, 0], [0.4, 0.03], [0.47, H - 0.16], [0.5, H - 0.15], [0.56, H - 0.14], [0.58, H - 0.1], [0.58, H - 0.02], [0.55, H], [0.5, H], [0.49, H - 0.06]], 48),
    { color: 0xd9825a, pat: PAT.terracotta, gloss: 0.15 });
  // the soil: a soft dome inside the rim
  b.add(new THREE.CircleGeometry(0.49, 40).rotateX(-Math.PI / 2), { color: 0x6a4630, pat: PAT.soil, gloss: 0.1 }, M.at(0, POT.soil, 0));
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.12 + (i % 3) * 0.12;
    b.add(new THREE.SphereGeometry(0.06 + (i % 2) * 0.03, 8, 6), { color: 0x5e3e2a, pat: PAT.soil }, M.at(Math.cos(a) * r, POT.soil, Math.sin(a) * r, 0, 0, 0, 1, 0.45, 1));
  }
  return b.mesh(look, { caster: true, wet });
}

// ---- shaders for glass and lace -------------------------------------------------------------------

const GLASS_VS = /* glsl */ `${GLSL_HEAD_VS}
in vec3 position; in vec3 normal;
out vec3 vWorld; out vec3 vNormal; out vec2 vP;
void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWorld = wp.xyz; vNormal = normalize(mat3(modelMatrix) * normal); vP = position.xy;
  gl_Position = projectionMatrix * viewMatrix * wp; }`;
const GLASS_FS = /* glsl */ `${GLSL_HEAD_FS}
${GLSL_LIGHT}
uniform float uFog;
in vec3 vWorld; in vec3 vNormal; in vec2 vP;
void main(){
  vec3 n = normalize(vNormal);
  vec3 v = normalize(cameraPosition - vWorld);
  if (dot(n, v) < 0.0) n = -n;
  float nv = clamp(dot(n, v), 0.0, 1.0);
  float fres = 0.04 + 0.96 * pow(1.0 - nv, 5.0);
  vec3 env = envColor(reflect(-v, n));
  // a few soft diagonal streaks, as on real glass
  float streak = smoothstep(0.6, 1.0, vnoise(vec2((vP.x + vP.y) * 1.3, 0.0) + vec2(0.0, vP.x * 0.2))) * 0.18;
  float fog = uFog * (0.6 + 0.4 * vnoise(vP * 3.0));
  vec3 col = env * (fres + streak) + vec3(0.9, 0.95, 1.0) * fog * (uSky + uKeyCol * 0.3);
  float a = clamp(fres * 0.9 + streak * 0.5 + 0.035 + fog * 0.75, 0.0, 0.92);
  vec4 o = finish(col, vWorld);
  fragColor = vec4(o.rgb, a);
}`;

const LACE_VS = /* glsl */ `${GLSL_HEAD_VS}
uniform float uTime, uBillow;
uniform vec3 uWind;
in vec3 position; in vec3 normal; in vec2 uv;
out vec3 vWorld; out vec3 vNormal; out vec2 vUv;
void main(){
  vec3 p = position;
  // folds, then the draft billows the free bottom edge into the room
  float hang = 1.0 - uv.y;
  float fold = sin(uv.x * 37.0) * 0.05;
  p.z += fold + sin(uTime * 1.7 + uv.x * 9.0 + uv.y * 3.0) * 0.015 * (0.3 + hang);
  p.z += uBillow * hang * hang * (0.55 + 0.25 * sin(uTime * 3.1 + uv.x * 6.0));
  p.x += uWind.x * hang * hang * 0.06;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWorld = wp.xyz; vNormal = normalize(mat3(modelMatrix) * vec3(-cos(uv.x * 37.0) * 0.6, 0.0, 1.0)); vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const LACE_FS = /* glsl */ `${GLSL_HEAD_FS}
${GLSL_LIGHT}
uniform vec2 uRepeat;
in vec3 vWorld; in vec3 vNormal; in vec2 vUv;
void main(){
  vec2 q = vUv * uRepeat;
  vec2 f = fract(q) - 0.5;
  float r = length(f);
  float a = atan(f.y, f.x);
  // a lace rosette in every cell: petals, a ring, a hole in the middle; a fine mesh between
  float petals = smoothstep(0.03, 0.0, abs(r - 0.28 - 0.08 * cos(a * 6.0)) - 0.025);
  float ring = smoothstep(0.02, 0.0, abs(r - 0.12) - 0.012);
  float net = max(smoothstep(0.08, 0.0, abs(fract(q.x * 4.0 + q.y * 4.0) - 0.5) - 0.42), smoothstep(0.08, 0.0, abs(fract(q.x * 4.0 - q.y * 4.0) - 0.5) - 0.42)) * 0.5;
  float hem = smoothstep(0.035, 0.02, vUv.y) + smoothstep(0.97, 0.985, vUv.y);
  float m = max(max(petals, ring), max(net, hem));
  if (m < 0.08) discard;
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  Surf s; s.albedo = vec3(0.96, 0.95, 0.92); s.n = n; s.wrap = 0.8; s.shin = 10.0; s.spec = 0.02; s.refl = 0.0;
  s.trans = 0.9; s.rim = 0.4; s.ao = 1.0; s.transCol = vec3(1.0, 0.97, 0.9);
  vec4 o = finish(shade(s, vWorld), vWorld);
  fragColor = vec4(o.rgb, clamp(m, 0.0, 1.0) * 0.92);
}`;

export function glassMaterial(look: Look, fog: { value: number }): THREE.RawShaderMaterial {
  return new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: GLASS_VS, fragmentShader: GLASS_FS,
    uniforms: { ...look.uniforms, uFog: fog }, defines: { ...look.defines }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
}

// ---- World 1: the sunny windowsill -----------------------------------------------------------------

export function buildWindowsill(look: Look): WorldSet {
  const group = new THREE.Group();
  const b = new Builder();
  const CREAM = 0xf3e7d0, WHITE = 0xfbf6ec, CHIP = 0xb98a5e;
  // the sill: a wide painted board with a rounded nose, and the apron under it
  b.add(roundBox(9, 0.24, 2.7, 0.07, 3), { color: CREAM, color2: CHIP, pat: PAT.wood, gloss: 0.25 }, M.at(0, -0.12, 0.2));
  b.add(roundBox(9, 0.4, 0.12, 0.04, 2), { color: CREAM, color2: CHIP, pat: PAT.wood, gloss: 0.2 }, M.at(0, -0.46, 1.42));
  // the wall below: sage panelling
  b.add(new THREE.PlaneGeometry(12, 6), { color: 0xa9c79b, pat: PAT.paint }, M.at(0, -3.2, 1.36));
  for (const x of [-3.2, -1.1, 1.1, 3.2]) b.add(roundBox(1.7, 1.9, 0.06, 0.03, 2), { color: 0xb6d2a8, pat: PAT.paint }, M.at(x, -1.85, 1.4));
  // the wall round the window: wallpaper, with the window opening cut out (four panels)
  const WALL_Z = -1.12;
  const OX = 1.75, OY0 = 0.12, OY1 = 4.7;
  const paper = { color: 0xfdf1dc, color2: 0xf2a6b8, pat: PAT.wallpaper, p1: 3.2 };
  b.add(new THREE.PlaneGeometry(5, 8), paper, M.at(-OX - 2.5 - 0.2, 3.4, WALL_Z));
  b.add(new THREE.PlaneGeometry(5, 8), paper, M.at(OX + 2.5 + 0.2, 3.4, WALL_Z));
  b.add(new THREE.PlaneGeometry(OX * 2 + 0.4, 3), paper, M.at(0, OY1 + 0.2 + 1.5, WALL_Z));
  // the frame: jambs, head, transom bar, the casements' stiles
  const frame = { color: WHITE, pat: PAT.paint, gloss: 0.35 };
  b.add(roundBox(0.24, OY1 - OY0 + 0.3, 0.3, 0.04, 2), frame, M.at(-OX - 0.1, (OY0 + OY1) / 2, WALL_Z + 0.05));
  b.add(roundBox(0.24, OY1 - OY0 + 0.3, 0.3, 0.04, 2), frame, M.at(OX + 0.1, (OY0 + OY1) / 2, WALL_Z + 0.05));
  b.add(roundBox(OX * 2 + 0.44, 0.26, 0.32, 0.04, 2), frame, M.at(0, OY1 + 0.1, WALL_Z + 0.05));
  b.add(roundBox(OX * 2, 0.1, 0.16, 0.03, 2), frame, M.at(0, 3.45, WALL_Z));
  // the curtain rod with its finials
  b.add(new THREE.CylinderGeometry(0.035, 0.035, 5.6, 12).rotateZ(Math.PI / 2), { color: 0xc9a06a, pat: PAT.metal, gloss: 0.6 }, M.at(0, OY1 + 0.45, WALL_Z + 0.35));
  for (const x of [-2.85, 2.85]) b.add(new THREE.SphereGeometry(0.08, 12, 10), { color: 0xc9a06a, pat: PAT.metal, gloss: 0.6 }, M.at(x, OY1 + 0.45, WALL_Z + 0.35));
  // props on the sill: books with a teacup on the left, a jar of buttons and a tiny bird on the right
  b.add(roundBox(0.9, 0.16, 0.62, 0.03, 2), { color: 0x7fa6d8, pat: PAT.fabric }, M.at(-1.55, 0.08, 0.45, 0, 0.2));
  b.add(roundBox(0.82, 0.13, 0.58, 0.03, 2), { color: 0xf0a8a0, pat: PAT.fabric }, M.at(-1.5, 0.225, 0.43, 0, -0.1));
  b.add(roundBox(0.84, 0.04, 0.5, 0.01, 1), { color: 0xfff8ea }, M.at(-1.5, 0.155, 0.43, 0, -0.1));
  b.add(lathe([[0.001, 0], [0.13, 0], [0.16, 0.04], [0.2, 0.2], [0.21, 0.24], [0.19, 0.24], [0.18, 0.21]], 28), { color: 0xffffff, color2: 0x7cc6e8, pat: PAT.ceramic, p1: 0.17, p2: 0.0 }, M.at(-1.48, 0.29, 0.42));
  b.add(new THREE.TorusGeometry(0.07, 0.02, 8, 16, Math.PI * 1.3), { color: 0xffffff, pat: PAT.ceramic }, M.at(-1.27, 0.43, 0.42, 0, 0, -0.6));
  b.add(new THREE.CircleGeometry(0.17, 24).rotateX(-Math.PI / 2), { color: 0xc98a4e, gloss: 0.7 }, M.at(-1.48, 0.5, 0.42));
  b.add(lathe([[0.001, 0], [0.2, 0], [0.24, 0.05], [0.24, 0.42], [0.2, 0.46], [0.2, 0.5]], 28), { color: 0xe8f4ff, pat: PAT.gloss, gloss: 0.9 }, M.at(1.55, 0, 0.35));
  for (let i = 0; i < 12; i++) {
    const a = i * 2.2, r = 0.08 + (i % 3) * 0.04;
    b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.025, 12), { color: [0xff8fb8, 0xffd84a, 0x7ec4ff, 0x7fd07a][i % 4], gloss: 0.6 }, M.at(1.55 + Math.cos(a) * r, 0.06 + Math.floor(i / 3) * 0.08, 0.35 + Math.sin(a) * r, 0.4 * Math.sin(i), 0, 0.5 * Math.cos(i)));
  }
  b.add(roundBox(0.46, 0.06, 0.46, 0.02, 1), { color: 0xe0d0b8, pat: PAT.plain }, M.at(1.55, 0.52, 0.35));
  // a little ceramic bird
  b.add(new THREE.SphereGeometry(0.16, 16, 12), { color: 0x9ad0f0, pat: PAT.gloss, gloss: 0.8 }, M.at(2.35, 0.14, 0.6, 0, 0, 0, 1.2, 0.85, 0.9));
  b.add(new THREE.SphereGeometry(0.1, 14, 10), { color: 0x9ad0f0, pat: PAT.gloss, gloss: 0.8 }, M.at(2.2, 0.3, 0.62));
  b.add(new THREE.ConeGeometry(0.03, 0.08, 8).rotateZ(Math.PI / 2), { color: 0xffc04a }, M.at(2.1, 0.3, 0.64));
  // outside: a spring garden far behind the glass (soft under the haze and the tilt-shift)
  b.add(new THREE.PlaneGeometry(60, 30).rotateX(-Math.PI / 2), { color: 0x8cc86a, pat: PAT.grass }, M.at(0, -1.5, -18));
  b.add(roundBox(14, 1.2, 1.2, 0.5, 3), { color: 0x5e9e4a, pat: PAT.moss }, M.at(-2, -1, -8));
  for (let i = 0; i < 7; i++) {
    const x = -9 + i * 3 + Math.sin(i * 2.3) * 0.8, z = -13 - (i % 3) * 3;
    b.add(new THREE.CylinderGeometry(0.18, 0.25, 3, 8), { color: 0x7a5a42, pat: PAT.bark }, M.at(x, 0, z));
    for (let k = 0; k < 3; k++) b.add(new THREE.IcosahedronGeometry(1.4 + k * 0.2, 4), { color: [0x6fb24e, 0x84c45a, 0x5aa048][k], pat: PAT.moss }, M.at(x + (k - 1) * 0.8, 2.2 + k * 0.4, z + k * 0.3));
  }
  for (let i = 0; i < 24; i++) {
    const x = -7 + i * 0.6, z = -7.5 + Math.sin(i * 1.7) * 0.3;
    b.add(new THREE.SphereGeometry(0.16, 8, 6), { color: [0xff9ac0, 0xffe066, 0xffffff, 0xc4a8ff][i % 4], glow: 0.05 }, M.at(x, -0.3 + Math.sin(i) * 0.1, z));
  }
  const still = b.mesh(look, { caster: true });
  group.add(still);

  // the window panes: the big middle one fixed, the two side casements open on their outer hinges
  const fog = { value: 0 };
  const glass = glassMaterial(look, fog);
  const mid = new THREE.Mesh(new THREE.PlaneGeometry(2.3, OY1 - OY0), glass);
  mid.position.set(0, (OY0 + OY1) / 2, WALL_Z);
  mid.renderOrder = 2;
  group.add(mid);
  const casements: THREE.Group[] = [];
  const frameMat = paintMaterial(look);
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(side * OX, 0, WALL_Z);
    const w = OX - 1.15;
    const cb = new Builder();
    cb.add(roundBox(0.09, 3.3, 0.12, 0.02, 1), { color: WHITE, pat: PAT.paint, gloss: 0.35 }, M.at(-side * (w - 0.045), 1.78, 0));
    cb.add(roundBox(w, 0.09, 0.12, 0.02, 1), { color: WHITE, pat: PAT.paint, gloss: 0.35 }, M.at(-side * w / 2, 0.17, 0));
    cb.add(roundBox(w, 0.09, 0.12, 0.02, 1), { color: WHITE, pat: PAT.paint, gloss: 0.35 }, M.at(-side * w / 2, 3.4, 0));
    // a little brass latch
    cb.add(roundBox(0.05, 0.16, 0.06, 0.02, 1), { color: 0xd8b060, pat: PAT.metal, gloss: 0.7 }, M.at(-side * (w - 0.05), 1.9, 0.08));
    const fr = new THREE.Mesh(cb.geometry(), frameMat);
    if (look.fx.shadows) look.addCaster(fr, depthMaterial());
    hinge.add(fr);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, 3.2), glass);
    pane.position.set(-side * w / 2, 1.78, 0);
    pane.renderOrder = 2;
    hinge.add(pane);
    // the muntin between the casement and the middle pane
    group.add(hinge);
    casements.push(hinge);
  }
  const mb = new Builder();
  for (const side of [-1, 1]) mb.add(roundBox(0.1, OY1 - OY0, 0.14, 0.02, 1), { color: WHITE, pat: PAT.paint, gloss: 0.35 }, M.at(side * 1.15, (OY0 + OY1) / 2, WALL_Z));
  const mullions = new THREE.Mesh(mb.geometry(), frameMat);
  if (look.fx.shadows) look.addCaster(mullions, depthMaterial());
  group.add(mullions);

  // lace curtains, gathered at the sides
  const billow = [{ value: 0 }, { value: 0 }];
  const lace = billow.map((u) => new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: LACE_VS, fragmentShader: LACE_FS,
    uniforms: { ...look.uniforms, uBillow: u, uRepeat: { value: new THREE.Vector2(5, 9) } }, defines: { ...look.defines },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }));
  const curtains: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(1.25, 4.6, 24, 20);
    const m = new THREE.Mesh(geo, lace[side < 0 ? 0 : 1]);
    m.position.set(side * 2.05, OY1 + 0.42 - 2.3, WALL_Z + 0.45);
    m.renderOrder = 3;
    group.add(m);
    curtains.push(m);
  }

  const set: WorldSet = {
    id: 1,
    group,
    shadowBounds: [-3.2, 3.2, -0.3, 5.2, -1.4, 1.6],
    soilY: POT.soil,
    camPos: new THREE.Vector3(0, 5.2, 10.4),
    camTarget: new THREE.Vector3(0, 1.45, 0),
    open: [0, 0],
    update(time, dt, wind) {
      void time; void wind;
      for (let k = 0; k < 2; k++) {
        const side = k === 0 ? -1 : 1;
        const want = set.open[k];
        const hinge = casements[k];
        // the casement swings outward (away from the room) about its outer hinge
        const target = -side * want * 1.25;
        hinge.rotation.y += (target - hinge.rotation.y) * Math.min(1, dt * 4);
        const bu = billow[k];
        bu.value += (want * 0.9 - bu.value) * Math.min(1, dt * 2.5);
      }
      fog.value = Math.max(0, fog.value - dt * 0.02);
    },
    dispose() {
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          look.removeCaster(m);
          m.geometry.dispose();
        }
      });
      glass.dispose();
      frameMat.dispose();
      lace.forEach((l) => l.dispose());
      (still.material as THREE.Material).dispose();
    },
  };
  return set;
}

export const SETS: Record<number, (look: Look) => WorldSet> = { 1: buildWindowsill };
void GLSL_NOISE;
