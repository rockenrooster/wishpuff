/**
 * Puff's wardrobe (PLAN.md section 14): hats she wears on her head and the pots she lives in, bought with Wishes in
 * Dot's Shop. Hats are groups placed on her head every frame (stage.ts); pots replace the terracotta one.
 */
import * as THREE from 'three';
import { Builder, M, PAT, lathe, paintMaterial, roundBox, type Paint } from './kit.ts';
import type { Look } from './look.ts';
import { POT } from './sets.ts';

export const HATS = [
  { id: 'sunhat', name: 'Straw sun hat', price: 120 },
  { id: 'bow', name: 'Ribbon bow', price: 150 },
  { id: 'partyhat', name: 'Party hat', price: 180 },
  { id: 'flowercrown', name: 'Flower crown', price: 200 },
  { id: 'beanie', name: 'Bobble beanie', price: 220 },
  { id: 'antennae', name: 'Bee antennae', price: 250 },
  { id: 'tophat', name: 'Tiny top hat', price: 300 },
  { id: 'crown', name: 'Golden crown', price: 600 },
  { id: 'beret', name: 'Berry beret', price: 160 },
  { id: 'buckethat', name: 'Daisy bucket hat', price: 200 },
  { id: 'earmuffs', name: 'Fluffy earmuffs', price: 230 },
  { id: 'chefhat', name: "Chef's hat", price: 260 },
  { id: 'wizard', name: 'Starry wizard hat', price: 450 },
];
/** worn on the face (a second slot: a hat and glasses together) */
export const GLASSES = [
  { id: 'specs', name: 'Round specs', price: 140 },
  { id: 'heartspecs', name: 'Heart glasses', price: 220 },
  { id: 'starspecs', name: 'Star glasses', price: 260 },
  { id: 'shades', name: 'Flip-up shades', price: 320 },
];
export const POTS = [
  { id: 'terracotta', name: 'Terracotta pot', price: 0 },
  { id: 'painted', name: 'Painted pot', price: 250 },
  { id: 'bucket', name: 'Little bucket', price: 300 },
  { id: 'mug', name: 'Striped mug', price: 300 },
  { id: 'teacup', name: 'Teacup', price: 350 },
  { id: 'golden', name: 'Golden pot', price: 900 },
  { id: 'blueglaze', name: 'Blue glaze pot', price: 240 },
  { id: 'eggcup', name: 'Egg cup', price: 320 },
  { id: 'basket', name: 'Wicker basket', price: 380 },
  { id: 'boot', name: 'Yellow rain boot', price: 420 },
];

const sph = (r: number, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);

/** A hat, sized for a head of radius 0.33, sitting at the origin (the top of her head). */
export function buildHat(look: Look, id: string): THREE.Mesh | null {
  const b = new Builder();
  switch (id) {
    case 'sunhat':
      b.add(lathe([[0.001, 0.0], [0.5, 0.0], [0.52, 0.015], [0.3, 0.03], [0.24, 0.05], [0.23, 0.2], [0.18, 0.25], [0.001, 0.26]], 32), { color: 0xf0d890, pat: PAT.fabric });
      b.add(new THREE.CylinderGeometry(0.236, 0.243, 0.06, 28, 1, true), { color: 0xff8fb8, pat: PAT.fabric }, M.at(0, 0.08, 0));
      b.add(sph(0.05), { color: 0xff8fb8 }, M.at(0.22, 0.08, 0.08));
      break;
    case 'bow':
      for (const s of [-1, 1]) b.add(sph(0.12, 16, 12), { color: 0xff7fb0, pat: PAT.fabric }, M.at(s * 0.13, 0.04, 0, 0, 0, s * 0.4, 1, 0.75, 0.45));
      b.add(sph(0.06), { color: 0xe8608e, pat: PAT.fabric }, M.at(0, 0.04, 0.02));
      for (const s of [-1, 1]) b.add(roundBox(0.06, 0.16, 0.02, 0.01, 1), { color: 0xff7fb0, pat: PAT.fabric }, M.at(s * 0.05, -0.06, 0.02, 0, 0, s * 0.35));
      break;
    case 'partyhat':
      b.add(new THREE.ConeGeometry(0.16, 0.42, 24), { color: 0x7ec4ff, color2: 0xffffff, pat: PAT.knit, p1: 9 }, M.at(0, 0.2, 0));
      b.add(sph(0.06), { color: 0xffd84a, pat: PAT.fabric }, M.at(0, 0.43, 0));
      b.add(new THREE.TorusGeometry(0.16, 0.025, 8, 24), { color: 0xff8fb8, pat: PAT.fabric }, M.at(0, 0.01, 0, Math.PI / 2, 0, 0));
      break;
    case 'flowercrown':
      b.add(new THREE.TorusGeometry(0.27, 0.025, 8, 32), { color: 0x5fae3e, pat: PAT.leaf }, M.at(0, 0, 0, Math.PI / 2, 0, 0));
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const c = [0xff9ac0, 0xffffff, 0xffd23a][i % 3];
        for (let k = 0; k < 5; k++) { const pa = (k / 5) * Math.PI * 2; b.add(sph(0.035, 8, 6), { color: c, pat: PAT.fabric }, M.at(Math.cos(a) * 0.27 + Math.cos(pa) * 0.04, 0.02 + Math.sin(pa) * 0.04, Math.sin(a) * 0.27)); }
        b.add(sph(0.025, 6, 4), { color: 0xffb020 }, M.at(Math.cos(a) * 0.27, 0.02, Math.sin(a) * 0.27));
      }
      break;
    case 'beanie':
      b.add(new THREE.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), { color: 0xb79cf2, color2: 0xfff2e0, pat: PAT.knit, p1: 0 }, M.at(0, -0.06, 0, 0, 0, 0, 1, 0.8, 1));
      b.add(new THREE.TorusGeometry(0.29, 0.05, 10, 28), { color: 0xfff2e0, pat: PAT.knit }, M.at(0, -0.05, 0, Math.PI / 2, 0, 0));
      b.add(sph(0.09), { color: 0xfff2e0, pat: PAT.fabric }, M.at(0, 0.2, 0));
      break;
    case 'antennae':
      b.add(new THREE.TorusGeometry(0.3, 0.02, 6, 28, Math.PI), { color: 0x2a2028 }, M.at(0, -0.12, 0, 0, 0, 0));
      for (const s of [-1, 1]) {
        b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 6), { color: 0x2a2028 }, M.at(s * 0.12, 0.12, 0, 0, 0, -s * 0.3));
        b.add(sph(0.05), { color: 0xffd23a, pat: PAT.gloss, gloss: 0.6 }, M.at(s * 0.17, 0.28, 0));
      }
      break;
    case 'tophat':
      b.add(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 24), { color: 0x2a2632, pat: PAT.fabric }, M.at(0, 0.16, 0));
      b.add(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 28), { color: 0x2a2632, pat: PAT.fabric }, M.at(0, 0.01, 0));
      b.add(new THREE.CylinderGeometry(0.153, 0.153, 0.06, 24, 1, true), { color: 0xff7fb0, pat: PAT.fabric }, M.at(0, 0.06, 0));
      break;
    case 'crown':
      b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 24, 1, true), { color: 0xffc820, pat: PAT.metal, gloss: 0.8 }, M.at(0, 0.03, 0));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        b.add(new THREE.ConeGeometry(0.04, 0.12, 6), { color: 0xffc820, pat: PAT.metal, gloss: 0.8 }, M.at(Math.cos(a) * 0.19, 0.13, Math.sin(a) * 0.19));
        b.add(sph(0.022, 8, 6), { color: [0xff5a8a, 0x7ec4ff, 0x7fd07a][i % 3], pat: PAT.gloss, gloss: 0.9, glow: 0.3 }, M.at(Math.cos(a) * 0.2, 0.04, Math.sin(a) * 0.2));
      }
      break;
    case 'beret':
      b.add(sph(0.3, 24, 12), { color: 0xd84a6a, pat: PAT.fabric }, M.at(0.03, 0.03, 0, 0, 0, 0.22, 1, 0.3, 1));
      b.add(new THREE.CylinderGeometry(0.012, 0.022, 0.08, 8), { color: 0xb83a58 }, M.at(-0.03, 0.13, 0, 0, 0, 0.22));
      break;
    case 'buckethat':
      b.add(lathe([[0.001, 0.0], [0.3, 0.0], [0.44, -0.08], [0.45, -0.065], [0.31, 0.03], [0.27, 0.2], [0.2, 0.25], [0.001, 0.26]], 32), { color: 0x9ed8f0, pat: PAT.fabric });
      b.add(new THREE.CylinderGeometry(0.283, 0.29, 0.05, 28, 1, true), { color: 0xfff2a0, pat: PAT.fabric }, M.at(0, 0.06, 0));
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; b.add(sph(0.025, 8, 6), { color: 0xffffff, pat: PAT.fabric }, M.at(0.2 + Math.cos(a) * 0.035, 0.08 + Math.sin(a) * 0.035, 0.2)); }
      b.add(sph(0.02, 8, 6), { color: 0xffc020 }, M.at(0.2, 0.08, 0.215));
      break;
    case 'earmuffs':
      b.add(new THREE.TorusGeometry(0.34, 0.025, 6, 28, Math.PI), { color: 0xfff2e0, pat: PAT.fabric }, M.at(0, -0.24, 0));
      for (const s of [-1, 1]) b.add(sph(0.11, 16, 12), { color: 0xffa8c4, color2: 0xfff2e0, pat: PAT.knit, p1: 0 }, M.at(s * 0.36, -0.24, 0, 0, 0, 0, 0.6, 1, 1));
      break;
    case 'chefhat':
      b.add(new THREE.CylinderGeometry(0.21, 0.22, 0.13, 24), { color: 0xfffdf8, pat: PAT.fabric }, M.at(0, 0.04, 0));
      b.add(sph(0.17, 16, 12), { color: 0xfffdf8, pat: PAT.fabric }, M.at(0, 0.27, 0));
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; b.add(sph(0.12, 14, 10), { color: 0xfffdf8, pat: PAT.fabric }, M.at(Math.cos(a) * 0.13, 0.21, Math.sin(a) * 0.13)); }
      break;
    case 'wizard':
      b.add(new THREE.ConeGeometry(0.22, 0.6, 24), { color: 0x5a62c8, pat: PAT.fabric }, M.at(0.03, 0.3, 0, 0, 0, -0.16));
      b.add(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 32), { color: 0x5a62c8, pat: PAT.fabric }, M.at(0, 0.01, 0));
      for (const [x, y, z] of [[0.12, 0.12, 0.13], [-0.1, 0.22, 0.12], [0.06, 0.38, 0.07], [-0.14, 0.08, -0.1], [0.15, 0.25, -0.06]]) b.add(sph(0.025, 8, 6), { color: 0xffe070, pat: PAT.gloss, gloss: 0.8, glow: 0.5 }, M.at(x, y, z));
      b.add(sph(0.045, 10, 8), { color: 0xffe070, pat: PAT.gloss, gloss: 0.8, glow: 0.5 }, M.at(0.13, 0.6, 0));
      break;
    default:
      return null;
  }
  const m = new THREE.Mesh(b.geometry(), paintMaterial(look));
  m.frustumCulled = false;
  return m;
}

/** a rod between two points */
function rod(b: Builder, a: THREE.Vector3, c: THREE.Vector3, r: number, paint: Paint): void {
  const d = c.clone().sub(a);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  b.add(new THREE.CylinderGeometry(r, r, d.length(), 6), paint, new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
}

/** Glasses, sized for a head of radius 0.33, at the head's centre (her face looks along +z). */
export function buildGlasses(look: Look, id: string): THREE.Mesh | null {
  const b = new Builder();
  let shape: [number, number][];
  let paint: Paint;
  const TAU = Math.PI * 2;
  switch (id) {
    case 'specs':
      shape = Array.from({ length: 20 }, (_, k) => [Math.cos((k / 20) * TAU) * 0.075, Math.sin((k / 20) * TAU) * 0.075]);
      paint = { color: 0xc8864a, pat: PAT.gloss, gloss: 0.6 };
      break;
    case 'heartspecs':
      shape = Array.from({ length: 28 }, (_, k) => { const t = (k / 28) * TAU; return [Math.pow(Math.sin(t), 3) * 0.085, ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16) * 0.08 + 0.012]; });
      paint = { color: 0xff5a8a, pat: PAT.gloss, gloss: 0.7 };
      break;
    case 'starspecs':
      shape = Array.from({ length: 10 }, (_, k) => { const a = Math.PI / 2 + (k / 10) * TAU, r = k % 2 ? 0.045 : 0.092; return [Math.cos(a) * r, Math.sin(a) * r]; });
      paint = { color: 0xffc820, pat: PAT.metal, gloss: 0.8 };
      break;
    case 'shades':
      shape = Array.from({ length: 20 }, (_, k) => [Math.cos((k / 20) * TAU) * 0.078, Math.sin((k / 20) * TAU) * 0.072]);
      paint = { color: 0xff5a8a, pat: PAT.gloss, gloss: 0.7 };
      break;
    default:
      return null;
  }
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  for (const s of [-1, 1]) {
    // each frame follows the round of her face
    const curve = new THREE.CatmullRomCurve3(shape.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, id === 'starspecs' ? 'catmullrom' : 'centripetal', 0.2);
    b.add(new THREE.TubeGeometry(curve, 56, id === 'shades' ? 0.016 : 0.012, 6, true), paint, M.at(s * 0.11, 0.0, 0.31, 0, s * 0.3, 0));
    // the arm back to her "ear"
    rod(b, v.set(s * 0.185, 0.01, 0.285), w.set(s * 0.345, 0.02, 0.02), 0.01, paint);
    if (id === 'shades') b.add(new THREE.CylinderGeometry(0.074, 0.074, 0.01, 24), { color: 0x3a3048, pat: PAT.gloss, gloss: 0.95 }, M.at(s * 0.11, 0.135, 0.33, Math.PI / 2 - 0.5, 0, 0));
  }
  // the bridge over her nose (she has no nose: it is very cute)
  b.add(new THREE.TorusGeometry(0.034, 0.01, 6, 12, Math.PI), paint, M.at(0, 0.012, 0.325));
  const m = new THREE.Mesh(b.geometry(), paintMaterial(look));
  m.frustumCulled = false;
  return m;
}

/** The pot body for a kind (the soil is added by buildPot). */
export function potBody(b: Builder, id: string): void {
  const H = POT.height;
  const terracotta = [[0.001, 0], [0.38, 0], [0.4, 0.03], [0.47, H - 0.16], [0.5, H - 0.15], [0.56, H - 0.14], [0.58, H - 0.1], [0.58, H - 0.02], [0.55, H], [0.5, H], [0.49, H - 0.06]] as [number, number][];
  switch (id) {
    case 'painted':
      b.add(lathe(terracotta, 48), { color: 0xe8957a, color2: 0xfff4e0, pat: PAT.ceramic, p1: 0.32, p2: 1 });
      break;
    case 'bucket':
      b.add(lathe([[0.001, 0], [0.42, 0], [0.44, 0.02], [0.55, H], [0.57, H + 0.01], [0.53, H], [0.5, H - 0.04]], 40), { color: 0xb8c8d8, pat: PAT.metal, gloss: 0.6 });
      b.add(new THREE.TorusGeometry(0.58, 0.015, 6, 32, Math.PI), { color: 0x9aaab8, pat: PAT.metal }, M.at(0, H - 0.05, 0, 0, 0, 0));
      break;
    case 'mug':
      b.add(lathe([[0.001, 0], [0.5, 0], [0.52, 0.03], [0.52, H], [0.48, H], [0.47, H - 0.04]], 40), { color: 0xff8fb8, color2: 0xfffaf4, pat: PAT.knit, p1: 10, gloss: 0.6 });
      b.add(new THREE.TorusGeometry(0.17, 0.05, 10, 20, Math.PI * 1.2), { color: 0xff8fb8, pat: PAT.gloss, gloss: 0.6 }, M.at(0.55, 0.38, 0, 0, 0, -0.6 - Math.PI * 0.6 / 2 + 0.3));
      break;
    case 'teacup':
      b.add(lathe([[0.001, 0], [0.3, 0], [0.34, 0.06], [0.52, H * 0.55], [0.6, H], [0.56, H], [0.5, H - 0.05]], 40), { color: 0xfffdf8, color2: 0x7cb6e8, pat: PAT.ceramic, p1: H - 0.08, p2: 0, gloss: 0.8 });
      b.add(lathe([[0.001, -0.04], [0.75, -0.04], [0.8, 0.0], [0.72, 0.0], [0.001, 0.0]], 40), { color: 0xfffdf8, color2: 0x7cb6e8, pat: PAT.ceramic, p1: -0.02, p2: 0, gloss: 0.8 });
      b.add(new THREE.TorusGeometry(0.14, 0.04, 10, 20, Math.PI * 1.3), { color: 0xfffdf8, pat: PAT.gloss, gloss: 0.8 }, M.at(0.6, 0.32, 0, 0, 0, -0.9));
      break;
    case 'golden':
      b.add(lathe(terracotta, 48), { color: 0xffc830, pat: PAT.metal, gloss: 0.85 });
      break;
    case 'blueglaze':
      b.add(lathe(terracotta, 48), { color: 0x6aa0e0, color2: 0xffffff, pat: PAT.ceramic, p1: 0.32, p2: 1, gloss: 0.75 });
      break;
    case 'eggcup':
      b.add(lathe([[0.001, 0], [0.36, 0], [0.38, 0.03], [0.22, 0.1], [0.19, 0.2], [0.3, 0.3], [0.5, 0.48], [0.56, H], [0.52, H], [0.48, H - 0.05]], 44), { color: 0xffe68a, color2: 0xff8fb8, pat: PAT.ceramic, p1: H - 0.1, p2: 0, gloss: 0.8 });
      break;
    case 'basket':
      b.add(lathe([[0.001, 0], [0.44, 0], [0.46, 0.02], [0.56, H - 0.02], [0.53, H], [0.5, H - 0.04]], 40), { color: 0xd0a060, color2: 0xa87838, pat: PAT.knit, p1: 14 });
      b.add(new THREE.TorusGeometry(0.56, 0.035, 8, 40), { color: 0xc08e50, color2: 0x9a6a38, pat: PAT.knit, p1: 0 }, M.at(0, H - 0.01, 0, Math.PI / 2, 0, 0));
      break;
    case 'boot':
      b.add(lathe([[0.001, 0.1], [0.5, 0.1], [0.52, 0.12], [0.52, H], [0.48, H], [0.47, H - 0.04]], 40), { color: 0xffd23a, pat: PAT.gloss, gloss: 0.6 });
      b.add(roundBox(0.98, 0.27, 0.64, 0.12), { color: 0xffd23a, pat: PAT.gloss, gloss: 0.6 }, M.at(0.21, 0.135, 0));
      b.add(roundBox(1.02, 0.06, 0.68, 0.03), { color: 0x6a5040, pat: PAT.plain }, M.at(0.21, 0.02, 0));
      b.add(new THREE.TorusGeometry(0.52, 0.03, 8, 36), { color: 0xfff2a0, pat: PAT.gloss, gloss: 0.6 }, M.at(0, H - 0.01, 0, Math.PI / 2, 0, 0));
      break;
    default:
      b.add(lathe(terracotta, 48), { color: 0xd9825a, pat: PAT.terracotta, gloss: 0.15 });
  }
}
