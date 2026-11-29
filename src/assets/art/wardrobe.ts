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
  { id: 'boater', name: 'Straw boater', price: 170 },
  { id: 'starclip', name: 'Star clip', price: 130 },
  { id: 'rainhat', name: 'Yellow rain hat', price: 240 },
  { id: 'headphones', name: 'Cosy headphones', price: 280 },
];
/** worn at her neck, where the stem meets her head (a third slot) */
export const NECK = [
  { id: 'scarf', name: 'Stripy scarf', price: 180 },
  { id: 'bowtie', name: 'Polka bow tie', price: 160 },
  { id: 'pearls', name: 'Dew pearl necklace', price: 340 },
  { id: 'wings', name: 'Ladybug wings', price: 380 },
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
  { id: 'tincan', name: 'Dotty tin can', price: 200 },
  { id: 'wcan', name: 'Watering can', price: 340 },
  { id: 'shell', name: 'Seashell', price: 360 },
  { id: 'teapot', name: 'Teapot', price: 380 },
  { id: 'birdhouse', name: 'Birdhouse', price: 420 },
  { id: 'barrow', name: 'Wheelbarrow', price: 480 },
  { id: 'globe', name: 'Snow globe', price: 700 },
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
    case 'boater': {
      const straw = { color: 0xf0d088, color2: 0xd8b068, pat: PAT.knit, p1: 0 };
      const navy = { color: 0x4a5aa8, pat: PAT.fabric };
      b.add(new THREE.CylinderGeometry(0.44, 0.44, 0.022, 36), straw, M.at(0, 0.01, 0));
      b.add(new THREE.CylinderGeometry(0.225, 0.235, 0.17, 30), straw, M.at(0, 0.1, 0));
      b.add(new THREE.CylinderGeometry(0.239, 0.241, 0.055, 30, 1, true), navy, M.at(0, 0.05, 0));
      // a little bow on the band, front right
      for (const s of [-1, 1]) b.add(sph(0.045, 10, 8), navy, M.at(0.17 + s * 0.03, 0.05, 0.17 - s * 0.03, 0, Math.PI / 4, s * 0.5, 1, 0.6, 0.4));
      b.add(sph(0.022, 8, 6), { color: 0x3a4a98 }, M.at(0.172, 0.05, 0.175));
      break;
    }
    case 'starclip': {
      // a gold star clipped at the edge of her face, a tiny one beside it
      const star = (r: number) => {
        const sh = new THREE.Shape();
        for (let k = 0; k < 10; k++) {
          const a = Math.PI / 2 + (k / 10) * Math.PI * 2, rr = k % 2 ? r * 0.45 : r;
          if (k) sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        return new THREE.ExtrudeGeometry(sh, { depth: r * 0.25, bevelEnabled: true, bevelThickness: r * 0.12, bevelSize: r * 0.12, bevelSegments: 2 });
      };
      b.add(star(0.1), { color: 0xffc820, pat: PAT.metal, gloss: 0.85, glow: 0.2 }, M.at(0.19, -0.12, 0.28, -0.45, 0.55, -0.3));
      b.add(star(0.05), { color: 0xff8fb8, pat: PAT.gloss, gloss: 0.85, glow: 0.2 }, M.at(0.29, -0.24, 0.23, -0.3, 0.8, 0.4));
      break;
    }
    case 'rainhat': {
      // a yellow sou'wester: a round crown, a brim short in front and long at the back to keep the rain off her fluff
      const yellow = { color: 0xffd23a, pat: PAT.gloss, gloss: 0.55 };
      b.add(new THREE.SphereGeometry(0.27, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), yellow, M.at(0, -0.05, 0, 0, 0, 0, 1, 0.9, 1));
      b.add(lathe([[0.25, -0.03], [0.34, -0.07], [0.44, -0.13], [0.47, -0.15], [0.46, -0.16], [0.25, -0.05]], 36), yellow, M.at(0, 0, -0.12, 0, 0, 0, 1, 1, 1.3));
      b.add(new THREE.CylinderGeometry(0.272, 0.276, 0.045, 28, 1, true), { color: 0xf0a820, pat: PAT.gloss, gloss: 0.5 }, M.at(0, -0.02, 0));
      for (let q = 0; q < 5; q++) { const a = (q / 5) * Math.PI * 2; b.add(sph(0.022, 8, 6), { color: 0xffffff }, M.at(0.2 + Math.cos(a) * 0.03, 0.05 + Math.sin(a) * 0.03, 0.17)); }
      b.add(sph(0.018, 8, 6), { color: 0xff8fb8 }, M.at(0.2, 0.05, 0.175));
      break;
    }
    case 'headphones': {
      const mint = { color: 0x8fe0c8, pat: PAT.gloss, gloss: 0.7 };
      b.add(new THREE.TorusGeometry(0.4, 0.032, 8, 32, Math.PI), mint, M.at(0, -0.24, 0.06));
      for (const s of [-1, 1]) {
        b.add(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 24), mint, M.at(s * 0.4, -0.26, 0.06, 0, 0, Math.PI / 2));
        b.add(new THREE.TorusGeometry(0.105, 0.035, 8, 24), { color: 0xffb0c8, pat: PAT.fabric }, M.at(s * 0.355, -0.26, 0.06, 0, Math.PI / 2, 0));
        b.add(sph(0.055, 12, 8), { color: 0xffffff, pat: PAT.gloss, gloss: 0.8 }, M.at(s * 0.455, -0.26, 0.06, 0, 0, 0, 0.4, 1, 1));
        b.add(sph(0.028, 8, 6), { color: 0xff7fb0, glow: 0.8 }, M.at(s * 0.475, -0.26, 0.06));
      }
      break;
    }
    default:
      return null;
  }
  const m = new THREE.Mesh(b.geometry(), paintMaterial(look));
  m.frustumCulled = false;
  return m;
}

/**
 * Things worn at her neck, sized for a head of radius 0.33: the origin is where her stem meets her head (her head's
 * centre is 0.27 above it), her face looks along +z, her leaf hands start just above and in front.
 */
export function buildNeck(look: Look, id: string): THREE.Mesh | null {
  const b = new Builder();
  switch (id) {
    case 'scarf': {
      const knit = { color: 0xe8505e, color2: 0xfff2e0, pat: PAT.knit, p1: 9 };
      b.add(new THREE.TorusGeometry(0.085, 0.05, 10, 24), knit, M.at(0, -0.1, 0, Math.PI / 2, 0, 0));
      // two tails hanging in front, a fringe at their ends
      b.add(roundBox(0.09, 0.26, 0.04, 0.018, 2), knit, M.at(0.06, -0.22, 0.1, 0.15, 0, 0.22));
      b.add(roundBox(0.085, 0.2, 0.04, 0.018, 2), knit, M.at(-0.02, -0.19, 0.12, 0.2, 0, -0.12));
      for (let i = 0; i < 3; i++) {
        b.add(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 5), { color: 0xfff2e0, pat: PAT.fabric }, M.at(0.11 - i * 0.03 + 0.0, -0.37, 0.12, 0.15, 0, 0.22));
        b.add(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 5), { color: 0xfff2e0, pat: PAT.fabric }, M.at(-0.0 - i * 0.028 + 0.025, -0.31, 0.14, 0.2, 0, -0.12));
      }
      break;
    }
    case 'bowtie': {
      const indigo = { color: 0x5a62c8, pat: PAT.fabric };
      for (const s of [-1, 1]) {
        b.add(sph(0.065, 14, 10), indigo, M.at(s * 0.07, -0.08, 0.075, 0, 0, s * 0.15, 1.1, 0.75, 0.45));
        for (const [x, y] of [[0.05, 0.015], [0.09, -0.02], [0.06, -0.03]]) b.add(sph(0.011, 8, 6), { color: 0xffffff }, M.at(s * x, -0.08 + y, 0.102 - Math.abs(x - 0.07) * 0.25, 0, 0, 0, 1, 1, 0.4));
      }
      b.add(sph(0.032, 12, 10), { color: 0x4a52b0, pat: PAT.fabric }, M.at(0, -0.08, 0.09, 0, 0, 0, 1, 1.1, 0.75));
      break;
    }
    case 'pearls': {
      // a string of pearls round her stem, dipping in front, and a drop of dew
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        b.add(sph(0.026, 10, 8), { color: 0xfff6ee, pat: PAT.gloss, gloss: 0.95, glow: 0.1 }, M.at(Math.sin(a) * 0.125, -0.08 - 0.05 * Math.max(0, Math.cos(a)), Math.cos(a) * 0.125 + 0.02));
      }
      b.add(sph(0.016, 8, 6), { color: 0xffc830, pat: PAT.metal, gloss: 0.8 }, M.at(0, -0.15, 0.148));
      b.add(sph(0.04, 14, 12), { color: 0xbfe8ff, pat: PAT.gloss, gloss: 0.95, glow: 0.5 }, M.at(0, -0.2, 0.15, 0, 0, 0, 1, 1.25, 1));
      break;
    }
    case 'wings': {
      // two red ladybug wing cases behind her head, big enough to peek out of her fluff, black spots on both sides
      const red = { color: 0xe8322a, pat: PAT.gloss, gloss: 0.85 };
      const black = { color: 0x1e1a24, pat: PAT.gloss, gloss: 0.9 };
      const R = [0.38, 0.27, 0.07];
      for (const s of [-1, 1]) {
        const W = M.at(s * 0.47, 0.4, -0.3, 0.25, s * 0.55, s * 0.5);
        b.add(sph(1, 24, 16), red, W.clone().multiply(M.at(0, 0, 0, 0, 0, 0, R[0], R[1], R[2])));
        for (const [u, v] of [[0.13, 0.07], [-0.1, 0.1], [0.12, -0.11], [-0.12, -0.07], [0.0, 0.0], [0.2, -0.02]]) {
          const z = R[2] * Math.sqrt(Math.max(0, 1 - (u / R[0]) ** 2 - (v / R[1]) ** 2));
          for (const f of [-1, 1]) b.add(sph(0.04, 10, 8), black, W.clone().multiply(M.at(s * u, v, f * z, 0, 0, 0, 1, 1, 0.3)));
        }
      }
      b.add(sph(0.05, 10, 8), black, M.at(0, 0.2, -0.16));
      break;
    }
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
    case 'tincan':
      b.add(lathe([[0.001, 0], [0.46, 0], [0.48, 0.02], [0.48, H - 0.03], [0.5, H - 0.01], [0.5, H], [0.47, H], [0.46, H - 0.03]], 40), { color: 0xc8d0da, pat: PAT.metal, gloss: 0.7 });
      for (const y of [0.08, H - 0.08]) b.add(new THREE.TorusGeometry(0.484, 0.012, 6, 40), { color: 0xb0b8c4, pat: PAT.metal, gloss: 0.7 }, M.at(0, y, 0, Math.PI / 2, 0, 0));
      // a paper label with pink dots and a band
      b.add(new THREE.CylinderGeometry(0.487, 0.487, 0.34, 40, 1, true), { color: 0xffe08a, color2: 0xff8fb8, pat: PAT.ceramic, p1: 0, p2: 1, gloss: 0.2 }, M.at(0, 0.37, 0));
      break;
    case 'wcan': {
      const tin = { color: 0x8fc4a4, pat: PAT.metal, gloss: 0.6 };
      b.add(lathe([[0.001, 0], [0.46, 0], [0.5, 0.03], [0.52, H - 0.03], [0.54, H], [0.5, H], [0.48, H - 0.04]], 40), tin);
      // the spout out to the right with its rose, the handle on the left, a yellow band
      b.add(new THREE.CylinderGeometry(0.04, 0.07, 0.62, 12), tin, M.at(0.72, 0.44, 0, 0, 0, -0.95));
      b.add(new THREE.CylinderGeometry(0.1, 0.055, 0.07, 14), { color: 0xa8d8b8, pat: PAT.metal, gloss: 0.7 }, M.at(0.98, 0.64, 0, 0, 0, -0.95));
      b.add(new THREE.TorusGeometry(0.2, 0.04, 8, 22, Math.PI * 1.22), tin, M.at(-0.64, 0.4, 0, 0, 0, Math.PI * 0.39));
      b.add(new THREE.TorusGeometry(0.515, 0.02, 6, 40), { color: 0xffd84a, pat: PAT.gloss, gloss: 0.6 }, M.at(0, 0.32, 0, Math.PI / 2, 0, 0));
      break;
    }
    case 'shell': {
      const shell = { color: 0xffd6c4, color2: 0xfff4ec, pat: PAT.ceramic, p1: 0.62, p2: 0, gloss: 0.75 };
      const rib = { color: 0xffb8a4, pat: PAT.gloss, gloss: 0.7 };
      b.add(lathe([[0.001, 0], [0.3, 0], [0.32, 0.05], [0.46, 0.25], [0.58, H - 0.08], [0.63, H], [0.57, H], [0.5, H - 0.05]], 44), shell);
      // ribs fanning up the sides, a scalloped rim
      const v = new THREE.Vector3(), w = new THREE.Vector3(), u = new THREE.Vector3();
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        v.set(c * 0.335, 0.06, s * 0.335); w.set(c * 0.475, 0.25, s * 0.475); u.set(c * 0.6, H - 0.06, s * 0.6);
        rod(b, v, w, 0.026, rib);
        rod(b, w, u, 0.026, rib);
        b.add(sph(0.065, 10, 8), rib, M.at(c * 0.61, H - 0.01, s * 0.61, 0, 0, 0, 1, 0.45, 1));
      }
      // a little starfish friend on the front
      const S = M.at(-0.2, 0.36, 0.5, 0, -0.4, 0);
      b.add(sph(0.035, 10, 8), { color: 0xff9a5a, pat: PAT.gloss, gloss: 0.6 }, S.clone().multiply(M.at(0, 0, 0, 0, 0, 0, 1, 1, 0.5)));
      for (let k = 0; k < 5; k++) {
        const t = Math.PI / 2 + (k / 5) * Math.PI * 2;
        b.add(new THREE.ConeGeometry(0.028, 0.1, 8), { color: 0xff9a5a, pat: PAT.gloss, gloss: 0.6 }, S.clone().multiply(M.at(0.05 * Math.cos(t), 0.05 * Math.sin(t), 0, 0, 0, t - Math.PI / 2, 1, 1, 0.5)));
      }
      break;
    }
    case 'teapot': {
      const china = { color: 0xfffaf2, color2: 0x7fb0e8, pat: PAT.ceramic, p1: 0.36, p2: 1, gloss: 0.8 };
      b.add(lathe([[0.001, 0], [0.34, 0], [0.4, 0.04], [0.56, 0.2], [0.62, 0.38], [0.6, 0.52], [0.54, H - 0.04], [0.5, H], [0.47, H], [0.46, H - 0.04]], 44), china);
      b.add(new THREE.CylinderGeometry(0.045, 0.09, 0.46, 14), china, M.at(0.72, 0.42, 0, 0, 0, -0.85));
      b.add(new THREE.TorusGeometry(0.2, 0.045, 10, 22, Math.PI * 1.22), china, M.at(-0.64, 0.4, 0, 0, 0, Math.PI * 0.39));
      b.add(new THREE.TorusGeometry(0.5, 0.03, 8, 40), { color: 0x7fb0e8, pat: PAT.gloss, gloss: 0.8 }, M.at(0, H - 0.01, 0, Math.PI / 2, 0, 0));
      break;
    }
    case 'birdhouse': {
      // a little wooden birdhouse with an open top for her soil: four walls, a soil floor, a door hole and a perch
      const wood = { color: 0x9ad0f0, pat: PAT.wood };
      for (const s of [-1, 1]) {
        b.add(roundBox(1.04, H, 0.08, 0.03), wood, M.at(0, H / 2, s * 0.48));
        b.add(roundBox(0.08, H, 0.9, 0.03), wood, M.at(s * 0.48, H / 2, 0));
      }
      b.add(roundBox(0.92, 0.04, 0.92, 0.01, 1), { color: 0x6a4630, pat: PAT.soil, gloss: 0.1 }, M.at(0, POT.soil - 0.025, 0));
      b.add(new THREE.CircleGeometry(0.11, 24), { color: 0x2a2030 }, M.at(0, 0.36, 0.523));
      b.add(new THREE.TorusGeometry(0.11, 0.02, 6, 24), { color: 0xfff6ec, pat: PAT.gloss, gloss: 0.5 }, M.at(0, 0.36, 0.525));
      b.add(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8), { color: 0xd8b080, pat: PAT.wood }, M.at(0, 0.18, 0.58, Math.PI / 2, 0, 0));
      // a red gable trim over the door
      rod(b, new THREE.Vector3(-0.46, 0.5, 0.53), new THREE.Vector3(0, 0.69, 0.53), 0.025, { color: 0xff7a6a, pat: PAT.gloss, gloss: 0.5 });
      rod(b, new THREE.Vector3(0.46, 0.5, 0.53), new THREE.Vector3(0, 0.69, 0.53), 0.025, { color: 0xff7a6a, pat: PAT.gloss, gloss: 0.5 });
      break;
    }
    case 'barrow': {
      // a red wheelbarrow tub (a little long) on its wheel, legs and handles
      const red = { color: 0xff6a5a, pat: PAT.gloss, gloss: 0.55 };
      const dark = { color: 0x4a4050, pat: PAT.metal, gloss: 0.5 };
      b.add(lathe([[0.001, 0.26], [0.42, 0.26], [0.46, 0.29], [0.56, H], [0.58, H + 0.01], [0.54, H], [0.5, H - 0.04]], 40), red, M.at(0, 0, 0, 0, 0, 0, 1.22, 1, 1));
      b.add(new THREE.TorusGeometry(0.16, 0.05, 10, 24), { color: 0x3a3048, pat: PAT.plain }, M.at(0.78, 0.21, 0));
      b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 12), { color: 0xffd84a, pat: PAT.gloss, gloss: 0.6 }, M.at(0.78, 0.21, 0, Math.PI / 2, 0, 0));
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI; b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), { color: 0xffd84a }, M.at(0.78, 0.21, 0, 0, 0, a)); }
      for (const s of [-1, 1]) {
        rod(b, new THREE.Vector3(0.5, 0.36, s * 0.09), new THREE.Vector3(0.78, 0.21, s * 0.07), 0.022, dark);
        rod(b, new THREE.Vector3(-0.36, 0.3, s * 0.28), new THREE.Vector3(-0.42, 0.02, s * 0.3), 0.025, dark);
        rod(b, new THREE.Vector3(-0.6, H - 0.08, s * 0.26), new THREE.Vector3(-0.88, 0.5, s * 0.29), 0.028, { color: 0xc89060, pat: PAT.wood });
        b.add(new THREE.CapsuleGeometry(0.04, 0.1, 4, 8), { color: 0x4a4050, pat: PAT.gloss, gloss: 0.4 }, M.at(-0.93, 0.48, s * 0.3, 0, 0, Math.PI / 2 + 0.4));
      }
      break;
    }
    case 'globe': {
      // a snow globe: a glossy glass bowl on a golden base (she grows out of the top), snowflakes, a tiny snowman
      b.add(lathe([[0.001, 0], [0.62, 0], [0.66, 0.03], [0.65, 0.14], [0.6, 0.18], [0.001, 0.18]], 44), { color: 0xd8a040, pat: PAT.metal, gloss: 0.8 });
      const prof: [number, number][] = [[0.001, 0.18], [0.4, 0.18], [0.52, 0.28], [0.6, 0.43], [0.59, 0.58], [0.54, H], [0.5, H], [0.49, H - 0.04]];
      b.add(lathe(prof, 44), { color: 0xd4ecff, pat: PAT.gloss, gloss: 0.95, glow: 0.15 });
      const rAt = (y: number) => { for (let i = 2; i < 6; i++) if (y <= prof[i][1]) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; return r0 + ((y - y0) / (y1 - y0)) * (r1 - r0); } return 0.54; };
      for (let k = 0; k < 24; k++) {
        const a = k * 2.39996, y = 0.25 + ((k * 0.618034) % 1) * 0.42, r = rAt(y) + 0.006;
        b.add(sph(0.018, 6, 4), { color: 0xffffff, glow: 0.8 }, M.at(Math.cos(a) * r, y, Math.sin(a) * r));
      }
      const snow = { color: 0xfffdf8, pat: PAT.snow };
      b.add(sph(0.06, 12, 10), snow, M.at(0.32, 0.24, 0.52));
      b.add(sph(0.042, 12, 10), snow, M.at(0.32, 0.33, 0.52));
      b.add(new THREE.ConeGeometry(0.012, 0.04, 6), { color: 0xff9a40 }, M.at(0.32, 0.33, 0.57, Math.PI / 2, 0, 0));
      b.add(new THREE.TorusGeometry(0.04, 0.012, 6, 16), { color: 0xff7fb0, pat: PAT.knit }, M.at(0.32, 0.29, 0.52, Math.PI / 2, 0, 0));
      for (const s of [-1, 1]) b.add(sph(0.008, 6, 4), { color: 0x1e1a24 }, M.at(0.32 + s * 0.015, 0.345, 0.56));
      break;
    }
    default:
      b.add(lathe(terracotta, 48), { color: 0xd9825a, pat: PAT.terracotta, gloss: 0.15 });
  }
}
