/**
 * The Meadow's decorations (PLAN.md sections 13-14: bought at Dot's stall or wished for) and Dot's stall itself.
 * Each is one painted mesh standing on the hill at its own spot (the Meadow places it), built the first time it shows.
 */
import * as THREE from 'three';
import { Builder, M, PAT, lathe, paintMaterial, roundBox, type Paint } from './kit.ts';
import type { Look } from './look.ts';

export interface DecorDef { id: string; name: string; price: number; x: number; z: number; ry: number }
/** where each one stands: round the edges of the hill, never in front of Puff or on the toys' spots */
export const DECOR: DecorDef[] = [
  { id: 'mushrooms', name: 'Toadstool ring', price: 160, x: 3.4, z: -0.3, ry: 0 },
  { id: 'bunting', name: 'Flag bunting', price: 180, x: -3.0, z: -3.1, ry: 0.08 },
  { id: 'bench', name: 'Little bench', price: 200, x: 2.55, z: 1.05, ry: -0.35 },
  { id: 'birdbath', name: 'Birdbath', price: 220, x: -4.4, z: -0.9, ry: 0 },
  { id: 'lanterns', name: 'Paper lanterns', price: 260, x: 3.0, z: -3.1, ry: -0.08 },
  { id: 'pond', name: 'Lily pond', price: 320, x: -5.3, z: -2.5, ry: 0.3 },
];
/** Dot's stall: front left of the hill, turned a little toward Puff */
export const STALL = { x: -1.25, z: 1.6, ry: 0.3 };

const sph = (r: number, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
const mesh = (look: Look, b: Builder): THREE.Mesh => {
  const m = new THREE.Mesh(b.geometry(), paintMaterial(look));
  m.frustumCulled = false;
  return m;
};
/** a rod between two points */
function rod(b: Builder, a: THREE.Vector3, c: THREE.Vector3, r: number, paint: Paint): void {
  const d = c.clone().sub(a);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  b.add(new THREE.CylinderGeometry(r, r, d.length(), 6), paint, new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
}
/** a string hung between two post tops, sagging: points along it */
function sag(a: THREE.Vector3, c: THREE.Vector3, drop: number, n: number): THREE.Vector3[] {
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n;
    return a.clone().lerp(c, t).add(new THREE.Vector3(0, -drop * 4 * t * (1 - t), 0));
  });
}

/** A decoration, in its own space (the origin on the ground at its spot). */
export function buildDecor(look: Look, id: string): THREE.Mesh | null {
  const b = new Builder();
  const wood = { color: 0xc89a68, pat: PAT.wood };
  switch (id) {
    case 'mushrooms':
      // seven red toadstools with white spots in a fairy ring, and a little one in the middle
      for (let k = 0; k < 8; k++) {
        const a = (k / 7) * Math.PI * 2, r = k === 7 ? 0 : 0.45;
        const h = k === 7 ? 0.12 : 0.16 + ((k * 0.37) % 1) * 0.1, s = k === 7 ? 0.7 : 1;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        b.add(new THREE.CylinderGeometry(0.03 * s, 0.04 * s, h, 10), { color: 0xfff6e8, pat: PAT.fabric }, M.at(x, h / 2, z));
        b.add(new THREE.SphereGeometry(0.09 * s, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), { color: 0xe8443a, pat: PAT.gloss, gloss: 0.6 }, M.at(x, h - 0.01, z, 0, 0, 0, 1, 0.75, 1));
        for (let j = 0; j < 4; j++) { const ja = j * 1.7 + k; b.add(sph(0.016 * s, 6, 4), { color: 0xffffff }, M.at(x + Math.cos(ja) * 0.05 * s, h + 0.035 * s, z + Math.sin(ja) * 0.05 * s, 0, 0, 0, 1, 0.5, 1)); }
      }
      break;
    case 'bunting': {
      // two posts and a sagging string of little flags in sweet-shop colours
      const L = 2.8;
      for (const s of [-1, 1]) {
        b.add(new THREE.CylinderGeometry(0.035, 0.045, 1.6, 8), wood, M.at((s * L) / 2, 0.8, 0));
        b.add(sph(0.06), { color: 0xffd84a, pat: PAT.gloss, gloss: 0.5 }, M.at((s * L) / 2, 1.63, 0));
      }
      const pts = sag(new THREE.Vector3(-L / 2, 1.5, 0), new THREE.Vector3(L / 2, 1.5, 0), 0.35, 12);
      for (let k = 0; k < 12; k++) rod(b, pts[k], pts[k + 1], 0.008, { color: 0xfff6e8 });
      const cols = [0xff8fb8, 0x7ec4ff, 0xffd84a, 0x9ef0c4, 0xc4a8ff];
      for (let k = 1; k < 12; k++) {
        const p = pts[k];
        const tri = new THREE.Shape();
        tri.moveTo(-0.09, 0); tri.lineTo(0.09, 0); tri.lineTo(0, -0.2); tri.lineTo(-0.09, 0);
        b.add(new THREE.ExtrudeGeometry(tri, { depth: 0.01, bevelEnabled: false }), { color: cols[k % cols.length], pat: PAT.cloth, color2: 0xffffff, p1: 30 }, M.at(p.x, p.y, -0.005));
      }
      break;
    }
    case 'bench':
      // a little garden bench: a slatted seat and back, painted mint, wooden feet
      for (let k = 0; k < 3; k++) b.add(roundBox(1.1, 0.04, 0.1, 0.015, 1), { color: 0x9ed8c0, pat: PAT.wood }, M.at(0, 0.42, -0.12 + k * 0.12));
      for (let k = 0; k < 2; k++) b.add(roundBox(1.1, 0.09, 0.035, 0.015, 1), { color: 0x9ed8c0, pat: PAT.wood }, M.at(0, 0.62 + k * 0.16, -0.22, -0.18, 0, 0));
      for (const s of [-1, 1]) {
        b.add(roundBox(0.06, 0.42, 0.06, 0.015, 1), { color: 0x7ab8a0, pat: PAT.wood }, M.at(s * 0.48, 0.21, 0.1));
        b.add(roundBox(0.06, 0.82, 0.06, 0.015, 1), { color: 0x7ab8a0, pat: PAT.wood }, M.at(s * 0.48, 0.41, -0.2, -0.12, 0, 0));
        b.add(roundBox(0.06, 0.05, 0.42, 0.015, 1), { color: 0x7ab8a0, pat: PAT.wood }, M.at(s * 0.5, 0.6, -0.02));
      }
      // a cushion with a heart
      b.add(roundBox(0.32, 0.07, 0.26, 0.035, 2), { color: 0xffb0c8, color2: 0xffffff, pat: PAT.cloth, p1: 12 }, M.at(0.22, 0.48, 0.0));
      break;
    case 'birdbath':
      // a stone birdbath: a fluted pedestal, a wide basin, a disc of glinting water, a pebble or two
      b.add(lathe([[0.001, 0], [0.24, 0], [0.24, 0.05], [0.12, 0.1], [0.08, 0.2], [0.07, 0.55], [0.1, 0.62], [0.001, 0.62]], 20), { color: 0xd8d0c4, pat: PAT.stone });
      b.add(lathe([[0.001, 0.6], [0.2, 0.6], [0.4, 0.7], [0.44, 0.76], [0.4, 0.77], [0.36, 0.73], [0.001, 0.72]], 28), { color: 0xd8d0c4, pat: PAT.stone });
      b.add(new THREE.CircleGeometry(0.37, 28).rotateX(-Math.PI / 2), { color: 0x8cc8ff, pat: PAT.gloss, gloss: 0.95, glow: 0.15 }, M.at(0, 0.735, 0));
      b.add(sph(0.05), { color: 0xb8b0a8, pat: PAT.stone }, M.at(0.18, 0.75, 0.1, 0, 0, 0, 1, 0.6, 1));
      break;
    case 'lanterns': {
      // paper lanterns on a string between two posts; they glow (brighter in the dark)
      const L = 2.8;
      for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.035, 0.045, 1.7, 8), wood, M.at((s * L) / 2, 0.85, 0));
      const pts = sag(new THREE.Vector3(-L / 2, 1.62, 0), new THREE.Vector3(L / 2, 1.62, 0), 0.3, 12);
      for (let k = 0; k < 12; k++) rod(b, pts[k], pts[k + 1], 0.008, { color: 0x6a5040 });
      const cols = [0xffb04a, 0xff7f9a, 0xffe07a, 0xffa0c8, 0xffc860];
      for (let k = 2; k < 12; k += 2) {
        const p = pts[k];
        b.add(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 4), { color: 0x6a5040 }, M.at(p.x, p.y - 0.04, p.z));
        b.add(sph(0.11, 16, 12), { color: cols[(k / 2) % cols.length], pat: PAT.knit, color2: 0xfff0d0, p1: 14, glow: 0.9 }, M.at(p.x, p.y - 0.18, p.z, 0, 0, 0, 1, 1.15, 1));
        b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), { color: 0x6a5040 }, M.at(p.x, p.y - 0.06, p.z));
      }
      break;
    }
    case 'pond':
      // a little pond: a ring of round stones, still water, three lily pads and a pink water lily
      b.add(new THREE.CircleGeometry(0.62, 36).rotateX(-Math.PI / 2), { color: 0x6aa8d8, pat: PAT.gloss, gloss: 0.95, glow: 0.08 }, M.at(0, 0.02, 0, 0, 0, 0, 1.3, 1, 1));
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; b.add(sph(0.1 + (k % 3) * 0.02, 10, 8), { color: [0xb8b0a8, 0xcac2b8, 0xa8a098][k % 3], pat: PAT.stone }, M.at(Math.cos(a) * 0.82, 0.04, Math.sin(a) * 0.64, 0, 0, 0, 1, 0.6, 1)); }
      for (const [x, z, r] of [[-0.25, 0.1, 0.16], [0.2, -0.18, 0.13], [0.3, 0.22, 0.11]]) {
        b.add(new THREE.CircleGeometry(r, 18, 0.4, Math.PI * 2 - 0.4).rotateX(-Math.PI / 2), { color: 0x5fae3e, pat: PAT.leaf }, M.at(x, 0.035, z));
      }
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; b.add(sph(0.035, 8, 6), { color: 0xff9ac0, pat: PAT.fabric }, M.at(-0.25 + Math.cos(a) * 0.04, 0.07, 0.1 + Math.sin(a) * 0.04, 0, 0, 0, 1, 0.6, 1.6)); }
      b.add(sph(0.025, 8, 6), { color: 0xffd84a }, M.at(-0.25, 0.08, 0.1));
      break;
    default:
      return null;
  }
  return mesh(look, b);
}

/** Dot's stall: a wooden counter with goods on it under a striped awning (Dot herself sits on top: an actor). */
export function buildStall(look: Look): THREE.Mesh {
  const b = new Builder();
  const wood = { color: 0xf0cc98, pat: PAT.wood };
  b.add(roundBox(0.9, 0.5, 0.42, 0.04), wood, M.at(0, 0.25, 0));
  b.add(roundBox(0.96, 0.05, 0.48, 0.02), { color: 0xd8a870, pat: PAT.wood }, M.at(0, 0.52, 0));
  // Dot's sign on the front: a big ladybug
  b.add(sph(0.12, 18, 12), { color: 0xe8322a, pat: PAT.gloss, gloss: 0.8 }, M.at(0, 0.27, 0.215, 0, 0, 0, 1, 0.85, 0.25));
  for (const [x, y] of [[-0.05, 0.31], [0.05, 0.31], [-0.06, 0.22], [0.06, 0.22]]) b.add(sph(0.022, 8, 6), { color: 0x1e1a24 }, M.at(x, y, 0.245, 0, 0, 0, 1, 1, 0.4));
  b.add(roundBox(0.006, 0.2, 0.01, 0.002, 1), { color: 0x1e1a24 }, M.at(0, 0.27, 0.247));
  // posts and a striped awning, with a scalloped edge
  for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.025, 0.025, 0.82, 8), wood, M.at(s * 0.42, 0.93, -0.17));
  for (let k = 0; k < 7; k++) {
    const x = -0.45 + (k + 0.5) * (0.9 / 7);
    const col = k % 2 ? 0xffffff : 0xff8fb8;
    b.add(roundBox(0.9 / 7 + 0.004, 0.02, 0.62, 0.008, 1), { color: col, pat: PAT.fabric }, M.at(x, 1.24, 0.06, 0.4, 0, 0));
    b.add(new THREE.SphereGeometry(0.065, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), { color: col, pat: PAT.fabric }, M.at(x, 1.12, 0.34, 0.4, 0, 0, 1, 0.8, 0.5));
  }
  // goods: a tiny pot with a sprout, a party hat, a jar of sweets, a ribbon
  b.add(lathe([[0.001, 0], [0.06, 0], [0.075, 0.1], [0.08, 0.11], [0.001, 0.11]], 14), { color: 0xd9825a, pat: PAT.terracotta }, M.at(-0.28, 0.545, 0.05));
  b.add(sph(0.03, 8, 6), { color: 0x7cc84e }, M.at(-0.28, 0.68, 0.05, 0, 0, 0, 1.4, 0.7, 1));
  b.add(new THREE.ConeGeometry(0.06, 0.16, 12), { color: 0x7ec4ff, color2: 0xffffff, pat: PAT.knit, p1: 9 }, M.at(-0.05, 0.625, 0.08));
  b.add(lathe([[0.001, 0], [0.07, 0], [0.075, 0.13], [0.05, 0.15], [0.001, 0.15]], 14), { color: 0xe8f4ff, pat: PAT.gloss, gloss: 0.9, glow: 0.1 }, M.at(0.2, 0.545, 0.0));
  for (let k = 0; k < 6; k++) b.add(sph(0.022, 8, 6), { color: [0xff8fb8, 0xffd84a, 0x9ef0c4][k % 3], pat: PAT.gloss, gloss: 0.7 }, M.at(0.2 + Math.cos(k * 2.1) * 0.035, 0.58 + (k % 3) * 0.035, Math.sin(k * 2.1) * 0.035));
  b.add(sph(0.04, 10, 8), { color: 0xc4a8ff, pat: PAT.fabric }, M.at(0.34, 0.565, 0.12, 0, 0, 0, 1.4, 0.4, 0.8));
  return mesh(look, b);
}

/** the paper lanterns' light spots (decor space), for the glow at night */
export function lanternSpots(): THREE.Vector3[] {
  const pts = sag(new THREE.Vector3(-1.4, 1.62, 0), new THREE.Vector3(1.4, 1.62, 0), 0.3, 12);
  const out: THREE.Vector3[] = [];
  for (let k = 2; k < 12; k += 2) out.push(new THREE.Vector3(pts[k].x, pts[k].y - 0.18, pts[k].z));
  return out;
}
