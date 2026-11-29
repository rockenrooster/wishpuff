/**
 * Critters and tool props (ART_AUDIO.md 1.7), built from rounded primitives with the set kit's paint shader. Each is
 * a group with named moving parts (wings, paws, lids); the game poses them every frame.
 *
 *   const a = makeActor(look, 'ladybug');  scene.add(a.group);  a.parts.wingL.rotation.z = ...
 */
import * as THREE from 'three';
import { Builder, M, PAT, depthMaterial, lathe, paintMaterial, roundBox, type Paint } from './kit.ts';
import type { Look } from './look.ts';

export interface Actor { kind: string; group: THREE.Group; parts: Record<string, THREE.Object3D> }

let mat: THREE.RawShaderMaterial | null = null;
let matLook: Look | null = null;
function material(look: Look): THREE.RawShaderMaterial {
  if (!mat || matLook !== look) {
    mat = paintMaterial(look);
    matLook = look;
  }
  return mat;
}

const sph = (r: number, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
const BLACK: Paint = { color: 0x1e1a24, pat: PAT.gloss, gloss: 0.9 };
const WHITE: Paint = { color: 0xffffff, pat: PAT.gloss, gloss: 0.8 };

/** a cute eye: a dark glossy ball with a white glint */
function eye(b: Builder, x: number, y: number, z: number, r: number): void {
  b.add(sph(r, 12, 10), BLACK, M.at(x, y, z));
  b.add(sph(r * 0.38, 8, 6), { color: 0xffffff, glow: 0.6 }, M.at(x - r * 0.3, y + r * 0.35, z + r * 0.72));
}

/** A template part (never drawn itself: copies share its geometry and material). */
function part(look: Look, b: Builder, _caster = false): THREE.Mesh {
  return new THREE.Mesh(b.geometry(), material(look));
}

const cache = new Map<string, () => Actor>();

/** Build an actor of a kind (the meshes are shared between copies of a kind). */
export function makeActor(look: Look, kind: string): Actor {
  const key = kind;
  let f = cache.get(key);
  if (!f || matLook !== look) {
    f = build(look, kind);
    cache.set(key, f);
  }
  return f();
}

export function clearActorCache(): void {
  cache.clear();
}

function build(look: Look, kind: string): () => Actor {
  const parts: Record<string, THREE.Mesh> = {};
  const B = () => new Builder();
  switch (kind) {
    case 'aphid': {
      const b = B();
      b.add(sph(0.055), { color: 0x9be05a, pat: PAT.gloss, gloss: 0.7 }, M.at(0, 0.04, 0, 0, 0, 0, 1, 0.8, 1.25));
      b.add(sph(0.035), { color: 0xb4ec74, pat: PAT.gloss, gloss: 0.6 }, M.at(0, 0.05, 0.07));
      eye(b, 0.017, 0.062, 0.095, 0.011); eye(b, -0.017, 0.062, 0.095, 0.011);
      parts.body = part(look, b);
      break;
    }
    case 'ant': {
      const b = B();
      b.add(sph(0.045), { color: 0x4a2e24, pat: PAT.gloss, gloss: 0.8 }, M.at(0, 0.04, -0.05, 0, 0, 0, 1, 0.85, 1.2));
      b.add(sph(0.025), { color: 0x4a2e24, pat: PAT.gloss, gloss: 0.8 }, M.at(0, 0.04, 0.01));
      b.add(sph(0.032), { color: 0x5a382c, pat: PAT.gloss, gloss: 0.8 }, M.at(0, 0.045, 0.055));
      eye(b, 0.014, 0.055, 0.08, 0.009); eye(b, -0.014, 0.055, 0.08, 0.009);
      parts.body = part(look, b);
      break;
    }
    case 'fly': case 'moth': {
      const moth = kind === 'moth';
      const b = B();
      b.add(sph(0.06), { color: moth ? 0xd8c8a8 : 0x3a3a48, pat: moth ? PAT.fabric : PAT.gloss, gloss: moth ? 0.1 : 0.6 }, M.at(0, 0, 0, 0, 0, 0, 0.9, 0.85, 1.4));
      eye(b, 0.03, 0.025, 0.07, moth ? 0.022 : 0.03); eye(b, -0.03, 0.025, 0.07, moth ? 0.022 : 0.03);
      parts.body = part(look, b);
      for (const s of [-1, 1]) {
        const w = B();
        w.add(sph(0.1, 12, 8), { color: moth ? 0xf0e4cc : 0xdce8ff, pat: moth ? PAT.fabric : PAT.gloss, gloss: 0.5 }, M.at(s * 0.09, 0, 0, 0, 0, 0, 1, 0.08, 0.6));
        parts[s < 0 ? 'wingL' : 'wingR'] = part(look, w);
      }
      break;
    }
    case 'ladybug': {
      const b = B();
      b.add(sph(0.11, 20, 14), { color: 0xe8322a, pat: PAT.gloss, gloss: 0.85 }, M.at(0, 0.05, -0.01, 0, 0, 0, 1, 0.78, 1.1));
      for (const [x, z] of [[0.05, 0.03], [-0.05, 0.03], [0.065, -0.05], [-0.065, -0.05], [0, -0.08], [0.02, 0.07], [-0.02, 0.07]]) {
        const y = 0.05 + 0.085 * Math.sqrt(Math.max(0, 1 - (x / 0.11) ** 2 - (z / 0.12) ** 2));
        b.add(sph(0.022, 10, 8), BLACK, M.at(x, y, z, 0, 0, 0, 1, 0.4, 1));
      }
      b.add(roundBox(0.006, 0.08, 0.2, 0.003, 1), BLACK, M.at(0, 0.13, -0.01));
      b.add(sph(0.06, 16, 12), BLACK, M.at(0, 0.06, 0.1));
      // big friendly eyes
      for (const s of [-1, 1]) {
        b.add(sph(0.026, 12, 10), WHITE, M.at(s * 0.03, 0.08, 0.145));
        b.add(sph(0.014, 10, 8), BLACK, M.at(s * 0.03, 0.08, 0.165));
        b.add(sph(0.005, 6, 4), { color: 0xffffff, glow: 0.8 }, M.at(s * 0.03 - 0.004, 0.086, 0.177));
        b.add(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 6), BLACK, M.at(s * 0.025, 0.13, 0.12, 0.5, 0, s * 0.4));
        b.add(sph(0.01, 8, 6), BLACK, M.at(s * 0.038, 0.16, 0.135));
      }
      b.add(sph(0.012, 8, 6), { color: 0xff9aa8 }, M.at(0.045, 0.06, 0.15));
      b.add(sph(0.012, 8, 6), { color: 0xff9aa8 }, M.at(-0.045, 0.06, 0.15));
      parts.body = part(look, b, true);
      for (const s of [-1, 1]) {
        const w = B();
        w.add(sph(0.11, 12, 8), { color: 0xf4f0ff, pat: PAT.gloss, gloss: 0.6 }, M.at(s * 0.12, 0, -0.05, 0, 0, 0, 1, 0.06, 0.6));
        parts[s < 0 ? 'wingL' : 'wingR'] = part(look, w);
      }
      break;
    }
    case 'bee': {
      const b = B();
      b.add(sph(0.11, 20, 14), { color: 0xffcf3a, pat: PAT.fabric }, M.at(0, 0, -0.02, 0, 0, 0, 1, 0.95, 1.25));
      for (const z of [-0.05, 0.03]) b.add(new THREE.TorusGeometry(0.1, 0.022, 8, 24), { color: 0x2a2028, pat: PAT.fabric }, M.at(0, 0, z, 0, 0, 0, 1, 0.98, 1));
      b.add(sph(0.075, 16, 12), { color: 0x2a2028, pat: PAT.fabric }, M.at(0, 0.02, 0.12));
      for (const s of [-1, 1]) {
        b.add(sph(0.024, 12, 10), WHITE, M.at(s * 0.03, 0.04, 0.18));
        b.add(sph(0.013, 10, 8), BLACK, M.at(s * 0.03, 0.04, 0.198));
        b.add(new THREE.CylinderGeometry(0.004, 0.004, 0.07, 6), BLACK, M.at(s * 0.025, 0.1, 0.15, 0.6, 0, s * 0.3));
        b.add(sph(0.012, 8, 6), BLACK, M.at(s * 0.04, 0.13, 0.18));
        b.add(sph(0.014, 8, 6), { color: 0xff9aa8 }, M.at(s * 0.055, 0.015, 0.17));
      }
      parts.body = part(look, b, true);
      for (const s of [-1, 1]) {
        const w = B();
        w.add(sph(0.09, 12, 8), { color: 0xeef6ff, pat: PAT.gloss, gloss: 0.7 }, M.at(s * 0.08, 0, 0, 0, 0, 0, 1, 0.06, 0.6));
        parts[s < 0 ? 'wingL' : 'wingR'] = part(look, w);
      }
      break;
    }
    case 'butterfly': {
      const b = B();
      b.add(sph(0.025), { color: 0x4a3a5a, pat: PAT.fabric }, M.at(0, 0, 0, 0, 0, 0, 1, 1, 5));
      b.add(sph(0.025), { color: 0x4a3a5a, pat: PAT.fabric }, M.at(0, 0.005, 0.12));
      for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.003, 0.003, 0.09, 6), BLACK, M.at(s * 0.02, 0.04, 0.16, 0.7, 0, s * 0.35));
      parts.body = part(look, b);
      for (const s of [-1, 1]) {
        const w = B();
        w.add(sph(0.16, 16, 10), { color: 0xff9ad0, color2: 0xffffff, pat: PAT.ceramic, p1: 0.0, p2: 1.0, gloss: 0.3 }, M.at(s * 0.15, 0, 0.06, 0, 0.3 * s, 0, 1, 0.05, 0.85));
        w.add(sph(0.11, 16, 10), { color: 0xc4a8ff, pat: PAT.gloss, gloss: 0.3 }, M.at(s * 0.11, 0, -0.1, 0, -0.4 * s, 0, 1, 0.05, 0.75));
        parts[s < 0 ? 'wingL' : 'wingR'] = part(look, w);
      }
      break;
    }
    case 'bird': case 'goldfinch': {
      // Pip the sparrow; on the windy meadow, goldfinches (they love dandelion seeds): gold, a red face, a black cap
      const gold = kind === 'goldfinch';
      const b = B();
      const brown = { color: gold ? 0xffd23a : 0xb07a4e, pat: PAT.fabric };
      const pale = { color: gold ? 0xfff4c8 : 0xf4e6cc, pat: PAT.fabric };
      b.add(sph(0.22, 20, 14), brown, M.at(0, 0.22, 0, 0, 0, 0, 1, 0.9, 1.2));
      b.add(sph(0.18, 16, 12), pale, M.at(0, 0.18, 0.08, 0, 0, 0, 0.95, 0.85, 1));
      b.add(sph(0.15, 18, 14), gold ? { color: 0xfff0d8, pat: PAT.fabric } : brown, M.at(0, 0.43, 0.17));
      b.add(sph(0.1, 14, 10), pale, M.at(0, 0.39, 0.25));
      if (gold) {
        b.add(sph(0.085, 14, 10), { color: 0xe8443a, pat: PAT.fabric }, M.at(0, 0.45, 0.25, 0, 0, 0, 1.15, 0.8, 0.6));
        b.add(sph(0.12, 14, 10), { color: 0x2a2028, pat: PAT.fabric }, M.at(0, 0.53, 0.12, 0, 0, 0, 1, 0.45, 1));
      }
      b.add(new THREE.ConeGeometry(0.035, 0.1, 10).rotateX(Math.PI / 2), { color: 0xf0b040, pat: PAT.gloss, gloss: 0.5 }, M.at(0, 0.43, 0.34));
      eye(b, 0.07, 0.47, 0.28, 0.026); eye(b, -0.07, 0.47, 0.28, 0.026);
      b.add(sph(0.025, 8, 6), { color: 0xff9aa8 }, M.at(0.09, 0.4, 0.27));
      b.add(sph(0.025, 8, 6), { color: 0xff9aa8 }, M.at(-0.09, 0.4, 0.27));
      b.add(sph(0.1, 12, 8), { color: 0x8a5a3a, pat: PAT.fabric }, M.at(0, 0.3, -0.3, -0.6, 0, 0, 0.8, 0.25, 1.4));
      for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6), { color: 0xe8a050 }, M.at(s * 0.06, 0.05, 0.02));
      parts.body = part(look, b, true);
      for (const s of [-1, 1]) {
        const w = B();
        w.add(sph(0.14, 12, 10), { color: gold ? 0x2a2028 : 0x9a6a42, pat: PAT.fabric }, M.at(s * 0.06, -0.02, -0.06, 0, 0, 0, 0.35, 0.8, 1.3));
        if (gold) w.add(sph(0.06, 10, 8), { color: 0xffd23a, pat: PAT.fabric }, M.at(s * 0.085, -0.02, 0.0, 0, 0, 0, 0.3, 0.5, 1.4));
        parts[s < 0 ? 'wingL' : 'wingR'] = part(look, w);
        parts[s < 0 ? 'wingL' : 'wingR'].position.set(s * 0.19, 0.27, 0);
      }
      break;
    }
    case 'kitten': {
      // Mochi: a big round cream head that peeks over the edge, and a paw
      const b = B();
      const cream = { color: 0xfff0d8, pat: PAT.fabric };
      b.add(sph(0.42, 28, 20), cream, M.at(0, 0, 0, 0, 0, 0, 1.12, 0.95, 1));
      for (const s of [-1, 1]) {
        b.add(new THREE.ConeGeometry(0.16, 0.3, 16), cream, M.at(s * 0.27, 0.38, 0, 0, 0, -s * 0.35));
        b.add(new THREE.ConeGeometry(0.09, 0.18, 12), { color: 0xffb0c0 }, M.at(s * 0.26, 0.37, 0.06, 0, 0, -s * 0.35));
        b.add(sph(0.075, 14, 12), BLACK, M.at(s * 0.16, 0.04, 0.37));
        b.add(sph(0.026, 8, 6), { color: 0xffffff, glow: 0.7 }, M.at(s * 0.16 - 0.025, 0.07, 0.435));
        b.add(sph(0.06, 10, 8), { color: 0xffb0c0 }, M.at(s * 0.27, -0.1, 0.32));
      }
      b.add(sph(0.035, 10, 8), { color: 0xff8fa8, pat: PAT.gloss, gloss: 0.6 }, M.at(0, -0.06, 0.42));
      // her chest and tummy under the head (she stands up against the front of the sill), a white bib
      b.add(sph(0.34, 22, 16), cream, M.at(0, -0.62, -0.06, 0, 0, 0, 1, 1.35, 0.8));
      b.add(sph(0.2, 16, 12), { color: 0xffffff, pat: PAT.fabric }, M.at(0, -0.5, 0.17, 0, 0, 0, 1, 1.25, 0.45));
      parts.body = part(look, b, true);
      // her arm: a unit-long tube from the shoulder (y 0 to 1), stretched to the paw each frame
      const arm = B();
      arm.add(new THREE.CylinderGeometry(0.075, 0.1, 1, 14), cream, M.at(0, 0.5, 0));
      parts.arm = part(look, arm, true);
      const p = B();
      p.add(sph(0.15, 18, 14), cream, M.at(0, 0, 0, 0, 0, 0, 1, 0.8, 1.1));
      for (let i = 0; i < 3; i++) p.add(sph(0.032, 10, 8), { color: 0xffb0c0 }, M.at(-0.07 + i * 0.07, -0.07, 0.11));
      p.add(sph(0.05, 10, 8), { color: 0xffb0c0 }, M.at(0, -0.1, 0.02));
      parts.paw = part(look, p, true);
      break;
    }
    case 'childhand': {
      const b = B();
      const skin = { color: 0xffd6bc, pat: PAT.plain };
      b.add(sph(0.2, 18, 14), skin, M.at(0, 0, 0, 0, 0, 0, 1, 1.15, 0.5));
      for (let i = 0; i < 4; i++) b.add(new THREE.CapsuleGeometry(0.045, 0.16, 4, 10), skin, M.at(-0.13 + i * 0.087, 0.27 + Math.abs(i - 1.5) * -0.02, 0));
      b.add(new THREE.CapsuleGeometry(0.05, 0.12, 4, 10), skin, M.at(0.21, 0.02, 0.02, 0, 0, -0.9));
      b.add(new THREE.CylinderGeometry(0.2, 0.22, 0.5, 20), { color: 0x7ec4ff, color2: 0xffffff, pat: PAT.knit, p1: 8 }, M.at(0, -0.42, 0));
      parts.body = part(look, b, true);
      break;
    }
    case 'ball': {
      const b = B();
      b.add(sph(0.24, 24, 18), { color: 0xff8a7a, color2: 0xffffff, pat: PAT.ceramic, p1: 0.0, p2: 0.4 }, M.at(0, 0.24, 0));
      parts.body = part(look, b, true);
      break;
    }
    case 'mouse': case 'frog': case 'squirrel': case 'snail': case 'caterpillar': {
      const b = B();
      if (kind === 'mouse') {
        b.add(sph(0.12, 16, 12), { color: 0xc8bcbc, pat: PAT.fabric }, M.at(0, 0.1, 0, 0, 0, 0, 1, 0.85, 1.3));
        b.add(sph(0.08, 14, 10), { color: 0xc8bcbc, pat: PAT.fabric }, M.at(0, 0.14, 0.14));
        for (const s of [-1, 1]) { b.add(sph(0.055, 12, 10), { color: 0xffb0c0 }, M.at(s * 0.07, 0.22, 0.1, 0, 0, 0, 1, 1, 0.3)); eye(b, s * 0.035, 0.16, 0.21, 0.016); }
        b.add(sph(0.014, 8, 6), { color: 0xff8fa8 }, M.at(0, 0.13, 0.225));
      } else if (kind === 'frog') {
        b.add(sph(0.18, 18, 12), { color: 0x7cc84e, pat: PAT.gloss, gloss: 0.6 }, M.at(0, 0.12, 0, 0, 0, 0, 1.2, 0.7, 1));
        for (const s of [-1, 1]) { b.add(sph(0.07, 12, 10), { color: 0x7cc84e, pat: PAT.gloss, gloss: 0.6 }, M.at(s * 0.1, 0.24, 0.08)); eye(b, s * 0.1, 0.26, 0.14, 0.035); }
        b.add(sph(0.12, 14, 10), { color: 0xe8f4b0 }, M.at(0, 0.09, 0.08, 0, 0, 0, 1, 0.6, 0.8));
      } else if (kind === 'squirrel') {
        b.add(sph(0.16, 16, 12), { color: 0xc8703a, pat: PAT.fabric }, M.at(0, 0.18, 0, 0, 0, 0, 1, 1.2, 1));
        b.add(sph(0.11, 14, 12), { color: 0xc8703a, pat: PAT.fabric }, M.at(0, 0.4, 0.06));
        b.add(sph(0.18, 14, 12), { color: 0xd8844a, pat: PAT.fabric }, M.at(0, 0.36, -0.2, 0, 0, 0, 0.9, 1.4, 0.8));
        for (const s of [-1, 1]) { b.add(new THREE.ConeGeometry(0.035, 0.09, 8), { color: 0xc8703a }, M.at(s * 0.06, 0.52, 0.04)); eye(b, s * 0.05, 0.43, 0.15, 0.022); }
      } else if (kind === 'snail') {
        b.add(sph(0.1, 14, 10), { color: 0xb8c0d8, pat: PAT.gloss, gloss: 0.5 }, M.at(0, 0.05, 0.05, 0, 0, 0, 0.8, 0.5, 2.2));
        b.add(new THREE.TorusGeometry(0.08, 0.05, 10, 20), { color: 0xd89a5a, pat: PAT.ceramic, color2: 0xf4c890, p1: 0, p2: 0 }, M.at(0, 0.13, -0.02, 0, Math.PI / 2, 0));
        for (const s of [-1, 1]) { b.add(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 6), { color: 0xb8c0d8 }, M.at(s * 0.03, 0.12, 0.2, 0.3, 0, s * 0.2)); eye(b, s * 0.04, 0.17, 0.22, 0.014); }
      } else {
        for (let i = 0; i < 6; i++) b.add(sph(0.045, 12, 10), { color: i % 2 ? 0x8cd860 : 0x7cc84e, pat: PAT.gloss, gloss: 0.5 }, M.at(0, 0.045 + Math.sin(i * 0.8) * 0.02, -i * 0.07));
        eye(b, 0.022, 0.07, 0.035, 0.014); eye(b, -0.022, 0.07, 0.035, 0.014);
      }
      parts.body = part(look, b, true);
      break;
    }
    case 'worm': {
      // Wiggles: a pink earthworm, six soft rings (each its own part, so it can wiggle), a face on the last
      for (let i = 0; i < 6; i++) {
        const b = B();
        const r = i === 5 ? 0.075 : 0.058 - Math.abs(i - 2.5) * 0.004;
        b.add(sph(r, 14, 10), { color: i % 2 ? 0xf4a0a8 : 0xf8b4ba, pat: PAT.gloss, gloss: 0.6 }, M.at(0, 0, 0));
        if (i === 3) b.add(new THREE.TorusGeometry(0.058, 0.012, 6, 16), { color: 0xe88894, pat: PAT.gloss, gloss: 0.5 }, M.at(0, 0, 0, Math.PI / 2, 0, 0));
        if (i === 5) {
          eye(b, 0.03, 0.025, 0.058, 0.015); eye(b, -0.03, 0.025, 0.058, 0.015);
          for (const s of [-1, 1]) b.add(sph(0.014, 8, 6), { color: 0xff7f9a }, M.at(s * 0.05, -0.008, 0.05));
          b.add(new THREE.TorusGeometry(0.014, 0.004, 6, 10, Math.PI), { color: 0x8a3a4a }, M.at(0, -0.01, 0.072, 0, 0, Math.PI));
        }
        parts['s' + i] = part(look, b, true);
      }
      break;
    }
    case 'hedgehog': {
      // Bristle: a round brown back of soft spikes, a cream face with a black button nose
      const b = B();
      b.add(sph(0.2, 20, 14), { color: 0x7a5640, pat: PAT.fabric }, M.at(0, 0.14, -0.03, 0, 0, 0, 1, 0.8, 1.15));
      const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
      for (let k = 0; k < 90; k++) {
        const y = 1 - ((k + 0.5) / 90) * 2, rad = Math.sqrt(1 - y * y), a = k * 2.39996;
        dir.set(Math.cos(a) * rad, y, Math.sin(a) * rad);
        if (dir.y < -0.15 || dir.z > 0.45) continue;
        pos.set(dir.x * 0.2, 0.14 + dir.y * 0.16, -0.03 + dir.z * 0.23);
        q.setFromUnitVectors(up, dir);
        b.add(new THREE.ConeGeometry(0.03, 0.1, 6), { color: k % 3 ? 0x5a3e2e : 0x9a7458, pat: PAT.fabric }, new THREE.Matrix4().compose(pos.clone().addScaledVector(dir, 0.04), q, one));
      }
      const cream = { color: 0xf4dcc0, pat: PAT.fabric };
      b.add(sph(0.11, 16, 12), cream, M.at(0, 0.1, 0.15, 0, 0, 0, 0.95, 0.8, 1.05));
      b.add(sph(0.06, 12, 10), cream, M.at(0, 0.08, 0.25, 0, 0, 0, 0.8, 0.7, 1.1));
      b.add(sph(0.026, 10, 8), BLACK, M.at(0, 0.09, 0.315));
      eye(b, 0.052, 0.14, 0.23, 0.018); eye(b, -0.052, 0.14, 0.23, 0.018);
      for (const s of [-1, 1]) {
        b.add(sph(0.03, 10, 8), { color: 0xc89a80, pat: PAT.fabric }, M.at(s * 0.09, 0.2, 0.15, 0, 0, 0, 1, 1, 0.5));
        b.add(sph(0.018, 8, 6), { color: 0xff9aa8 }, M.at(s * 0.075, 0.1, 0.24));
        for (const z of [0.1, -0.12]) b.add(sph(0.035, 8, 6), { color: 0x5a3e2e, pat: PAT.fabric }, M.at(s * 0.11, 0.02, z, 0, 0, 0, 1, 0.6, 1.2));
      }
      parts.body = part(look, b, true);
      break;
    }
    case 'grasshopper': {
      // a bouncy green grasshopper: big eyes, long antennae, two strong back legs (parts, they kick when it hops)
      const b = B();
      const green = { color: 0x8cd860, pat: PAT.gloss, gloss: 0.5 };
      b.add(sph(0.06, 14, 10), green, M.at(0, 0.08, -0.04, 0, 0, 0, 0.9, 0.9, 2.0));
      b.add(sph(0.058, 14, 10), green, M.at(0, 0.11, 0.1, 0, 0, 0, 1, 1.1, 1.05));
      eye(b, 0.036, 0.14, 0.14, 0.022); eye(b, -0.036, 0.14, 0.14, 0.022);
      for (const s of [-1, 1]) {
        b.add(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 5), { color: 0x6aa848 }, M.at(s * 0.03, 0.24, 0.06, -0.5, 0, s * 0.25));
        b.add(sph(0.014, 8, 6), { color: 0xff9aa8 }, M.at(s * 0.05, 0.095, 0.15));
        for (const z of [0.07, 0.0]) b.add(new THREE.CylinderGeometry(0.007, 0.007, 0.1, 5), { color: 0x6aa848 }, M.at(s * 0.05, 0.03, z, 0, 0, s * 0.5));
      }
      parts.body = part(look, b, true);
      for (const s of [-1, 1]) {
        const l = B();
        l.add(new THREE.CapsuleGeometry(0.022, 0.15, 4, 8), { color: 0x7cc84e, pat: PAT.gloss, gloss: 0.5 }, M.at(0, 0.05, -0.06, -1.0, 0, 0));
        l.add(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), { color: 0x6aa848 }, M.at(0, 0.0, -0.13, 0.7, 0, 0));
        parts[s < 0 ? 'legL' : 'legR'] = part(look, l);
        parts[s < 0 ? 'legL' : 'legR'].position.set(s * 0.065, 0.06, 0);
      }
      break;
    }
    case 'acorn': {
      const b = B();
      b.add(sph(0.06, 14, 12), { color: 0xc89048, pat: PAT.gloss, gloss: 0.6 }, M.at(0, -0.02, 0, 0, 0, 0, 1, 1.3, 1));
      b.add(sph(0.065, 14, 10), { color: 0x8a6034, pat: PAT.bark }, M.at(0, 0.045, 0, 0, 0, 0, 1, 0.6, 1));
      b.add(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 6), { color: 0x6a4a2a }, M.at(0, 0.09, 0));
      parts.body = part(look, b, true);
      break;
    }
    case 'owl': {
      const b = B();
      for (const s of [-1, 1]) {
        b.add(sph(0.12, 14, 12), { color: 0xffd040, glow: 1.6 }, M.at(s * 0.16, 0, 0));
        b.add(sph(0.06, 10, 8), { color: 0x101010 }, M.at(s * 0.16, 0, 0.08));
      }
      parts.body = part(look, b);
      break;
    }
    // ---- tools ----
    case 'mitten': {
      const b = B();
      const knit = { color: 0xff9eb6, color2: 0xfff2e0, pat: PAT.knit, p1: 7 };
      b.add(sph(0.27, 22, 16), knit, M.at(0, 0, 0, 0, 0, 0, 1.0, 1.15, 0.6));
      b.add(new THREE.CapsuleGeometry(0.09, 0.13, 6, 12), knit, M.at(0.22, -0.05, 0.04, 0, 0, -0.75));
      b.add(new THREE.CylinderGeometry(0.21, 0.21, 0.16, 22), { color: 0xfff2e0, color2: 0xff9eb6, pat: PAT.knit, p1: 18 }, M.at(0, -0.33, 0));
      b.add(new THREE.CylinderGeometry(0.22, 0.25, 0.32, 22), { color: 0x9ad0f0, color2: 0xffffff, pat: PAT.knit, p1: 4 }, M.at(0, -0.56, 0));
      parts.body = part(look, b, true);
      break;
    }
    case 'can': {
      const b = B();
      const metal = { color: 0x8fc4a4, pat: PAT.metal, gloss: 0.6 };
      b.add(lathe([[0.001, 0], [0.2, 0], [0.22, 0.04], [0.22, 0.28], [0.18, 0.32], [0.08, 0.34], [0.08, 0.36]], 28), metal, M.at(0, 0, 0));
      b.add(new THREE.CylinderGeometry(0.025, 0.045, 0.42, 12), metal, M.at(0.3, 0.2, 0, 0, 0, -1.0));
      b.add(new THREE.CylinderGeometry(0.06, 0.035, 0.05, 12), { color: 0xa8d8b8, pat: PAT.metal, gloss: 0.7 }, M.at(0.47, 0.32, 0, 0, 0, -1.0));
      b.add(new THREE.TorusGeometry(0.13, 0.025, 8, 20, Math.PI), metal, M.at(-0.08, 0.32, 0, 0, 0, 0.6));
      b.add(new THREE.TorusGeometry(0.2, 0.015, 6, 28), { color: 0xffd84a, pat: PAT.gloss, gloss: 0.6 }, M.at(0, 0.18, 0, Math.PI / 2, 0, 0));
      parts.body = part(look, b, true);
      break;
    }
    case 'leafshield': {
      const b = B();
      b.add(sph(0.5, 24, 16), { color: 0x6cbf45, pat: PAT.leaf, gloss: 0.3 }, M.at(0, 0, 0, 0, 0, 0, 0.62, 1.25, 0.06));
      b.add(new THREE.CylinderGeometry(0.02, 0.03, 1.4, 8), { color: 0xa8d880 }, M.at(0, -0.1, 0.03));
      parts.body = part(look, b, true);
      break;
    }
    case 'umbrella': {
      const b = B();
      for (let i = 0; i < 8; i++) {
        const g = new THREE.CylinderGeometry(0.02, 0.62, 0.3, 4, 1, true, (i / 8) * Math.PI * 2, Math.PI / 4);
        b.add(g, { color: i % 2 ? 0xff8fb8 : 0xfff4e6, pat: PAT.fabric }, M.at(0, 0, 0));
      }
      b.add(sph(0.04, 10, 8), { color: 0xffd84a, pat: PAT.gloss, gloss: 0.8 }, M.at(0, 0.17, 0));
      b.add(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 8), { color: 0xd8b080, pat: PAT.wood }, M.at(0, -0.3, 0));
      b.add(new THREE.TorusGeometry(0.06, 0.015, 6, 14, Math.PI), { color: 0xd8b080 }, M.at(0.06, -0.75, 0, 0, 0, Math.PI));
      parts.body = part(look, b, true);
      break;
    }
    case 'hat': {
      const b = B();
      b.add(lathe([[0.001, 0.0], [0.5, 0.0], [0.52, 0.015], [0.3, 0.03], [0.24, 0.05], [0.23, 0.2], [0.18, 0.25], [0.001, 0.26]], 32), { color: 0xf0d890, pat: PAT.fabric }, M.at(0, 0, 0));
      b.add(new THREE.CylinderGeometry(0.236, 0.243, 0.06, 28, 1, true), { color: 0xff8fb8, pat: PAT.fabric }, M.at(0, 0.08, 0));
      b.add(sph(0.05, 10, 8), { color: 0xff8fb8 }, M.at(0.22, 0.08, 0.08));
      parts.body = part(look, b, true);
      break;
    }
    case 'scarf': {
      const b = B();
      b.add(new THREE.TorusGeometry(0.11, 0.05, 10, 24), { color: 0xff9eb6, color2: 0xfff2e0, pat: PAT.knit, p1: 9 }, M.at(0, 0, 0, Math.PI / 2, 0, 0));
      b.add(roundBox(0.09, 0.32, 0.04, 0.02, 2), { color: 0xff9eb6, color2: 0xfff2e0, pat: PAT.knit, p1: 9 }, M.at(0.07, -0.16, 0.1, 0.1, 0, 0.25));
      parts.body = part(look, b);
      break;
    }
    case 'lantern': {
      const b = B();
      const frame = { color: 0x5a4a5a, pat: PAT.metal, gloss: 0.5 };
      b.add(roundBox(0.3, 0.04, 0.3, 0.015, 1), frame, M.at(0, 0, 0));
      b.add(roundBox(0.3, 0.04, 0.3, 0.015, 1), frame, M.at(0, 0.42, 0));
      for (const [x, z] of [[0.13, 0.13], [-0.13, 0.13], [0.13, -0.13], [-0.13, -0.13]]) b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6), frame, M.at(x, 0.21, z));
      b.add(new THREE.ConeGeometry(0.2, 0.14, 4).rotateY(Math.PI / 4), frame, M.at(0, 0.5, 0));
      b.add(new THREE.TorusGeometry(0.06, 0.012, 6, 14, Math.PI), frame, M.at(0, 0.58, 0));
      parts.body = part(look, b, true);
      const g = B();
      g.add(sph(0.1, 14, 10), { color: 0xffd090, glow: 2.5 }, M.at(0, 0.21, 0, 0, 0, 0, 1, 1.3, 1));
      parts.glow = part(look, g);
      break;
    }
    case 'tissue': {
      const b = B();
      b.add(sph(0.2, 16, 10), { color: 0xfffcf6, pat: PAT.fabric }, M.at(0, 0, 0, 0.2, 0, 0.3, 1, 0.75, 0.12));
      parts.body = part(look, b);
      break;
    }
    case 'faucet': {
      // the sprinkler's garden tap: a green standpipe, a red wheel to turn it off (its own part, it spins shut), a hose
      const b = B();
      const green = { color: 0x5fae6e, pat: PAT.metal, gloss: 0.6 };
      b.add(new THREE.CylinderGeometry(0.045, 0.055, 0.5, 12), green, M.at(0, 0.25, 0));
      b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 10), green, M.at(0.07, 0.42, 0, 0, 0, Math.PI / 2));
      b.add(new THREE.TorusGeometry(0.09, 0.022, 8, 20, Math.PI * 1.4), { color: 0x7cc84e, pat: PAT.gloss, gloss: 0.5 }, M.at(0.2, 0.3, 0.05, 0, 0, -0.6));
      b.add(sph(0.05, 10, 8), { color: 0x4a8a5a, pat: PAT.metal }, M.at(0, 0.02, 0, 0, 0, 0, 1.6, 0.4, 1.6));
      parts.body = part(look, b, true);
      const w = B();
      w.add(new THREE.TorusGeometry(0.07, 0.016, 6, 18), { color: 0xe8443a, pat: PAT.gloss, gloss: 0.7 }, M.at(0, 0, 0));
      for (let k = 0; k < 3; k++) w.add(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 5), { color: 0xe8443a }, M.at(0, 0, 0, 0, 0, (k / 3) * Math.PI));
      parts.wheel = part(look, w);
      parts.wheel.position.set(0, 0.56, 0.02);
      break;
    }
    case 'flower': {
      // the bee's flower (World 2): a little clover pot at the right
      const b = B();
      b.add(lathe([[0.001, 0], [0.16, 0], [0.2, 0.22], [0.22, 0.24], [0.2, 0.26]], 20), { color: 0x9ad0f0, pat: PAT.ceramic, color2: 0xffffff, p1: 0.12, p2: 0 }, M.at(0, 0, 0));
      b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), { color: 0x6cbf45 }, M.at(0, 0.38, 0));
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.add(sph(0.06, 10, 8), { color: 0xff9ad0 }, M.at(Math.cos(a) * 0.07, 0.54, Math.sin(a) * 0.07 + 0.02, 0, 0, 0, 1, 0.6, 1)); }
      b.add(sph(0.04, 10, 8), { color: 0xffd84a }, M.at(0, 0.55, 0.04));
      parts.body = part(look, b, true);
      break;
    }
    default: {
      const b = B();
      b.add(sph(0.1), { color: 0xff00ff });
      parts.body = part(look, b);
    }
  }
  // copies share geometry and material
  return () => {
    const group = new THREE.Group();
    const p: Record<string, THREE.Object3D> = {};
    for (const [k, m] of Object.entries(parts)) {
      const c = new THREE.Mesh(m.geometry, m.material);
      c.position.copy(m.position);
      c.frustumCulled = false;
      if (look.fx.shadows && (k === 'body' || k === 'paw' || k === 'arm')) look.addCaster(c, depthMaterial());
      group.add(c);
      p[k] = c;
    }
    group.visible = false;
    return { kind, group, parts: p };
  };
}
