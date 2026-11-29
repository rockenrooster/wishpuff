/**
 * Puff's wardrobe (PLAN.md section 14): hats she wears on her head and the pots she lives in, bought with Wishes in
 * Dot's Shop. Hats are groups placed on her head every frame (stage.ts); pots replace the terracotta one.
 */
import * as THREE from 'three';
import { Builder, M, PAT, lathe, paintMaterial, roundBox } from './kit.ts';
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
];
export const POTS = [
  { id: 'terracotta', name: 'Terracotta pot', price: 0 },
  { id: 'painted', name: 'Painted pot', price: 250 },
  { id: 'bucket', name: 'Little bucket', price: 300 },
  { id: 'mug', name: 'Striped mug', price: 300 },
  { id: 'teacup', name: 'Teacup', price: 350 },
  { id: 'golden', name: 'Golden pot', price: 900 },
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
    default:
      return null;
  }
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
    default:
      b.add(lathe(terracotta, 48), { color: 0xd9825a, pat: PAT.terracotta, gloss: 0.15 });
  }
}
