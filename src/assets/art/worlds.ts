/**
 * Worlds 2-5's dioramas (ART_AUDIO.md 1.8): the cottage garden, the windy meadow, the rainy woods and the frosty
 * greenhouse. World 1 (the windowsill) is in sets.ts. `SETS` maps a world to its builder.
 */
import * as THREE from 'three';
import { createGrass, type GrassOptions } from './grass.ts';
import { Builder, M, PAT, lathe, paintMaterial, roundBox } from './kit.ts';
import type { Look } from './look.ts';
import { POT, buildWindowsill, glassMaterial, type WorldSet } from './sets.ts';

function disposeAll(group: THREE.Group, look: Look): void {
  group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      look.removeCaster(m);
      m.geometry.dispose();
    }
  });
}

type Update = (set: WorldSet, movers: THREE.Object3D[], time: number, dt: number) => void;

function outdoor(id: number, look: Look, build: (b: Builder, group: THREE.Group, movers: THREE.Object3D[]) => void, grass: GrassOptions | null, update?: Update): WorldSet {
  const group = new THREE.Group();
  const b = new Builder();
  const movers: THREE.Object3D[] = [];
  build(b, group, movers);
  const still = b.mesh(look, { caster: true });
  group.add(still);
  if (grass) {
    const q = look.tier === 'high' ? 1 : look.tier === 'mid' ? 0.6 : 0.3;
    group.add(createGrass(look, { ...grass, count: Math.round(grass.count * q) }));
  }
  const set: WorldSet = {
    id, group,
    shadowBounds: [-3.4, 3.4, -0.2, 4.5, -2.6, 1.8],
    soilY: POT.soil,
    camPos: new THREE.Vector3(0, 5.0, 10.4),
    camTarget: new THREE.Vector3(0, 1.45, 0),
    open: [0, 0],
    update(time, dt) { update?.(set, movers, time, dt); },
    dispose() { disposeAll(group, look); },
  };
  return set;
}

/** a soft round tree: a trunk and a cluster of leafy balls */
function tree(b: Builder, x: number, z: number, s: number, cols: number[], trunk = 0x7a5a42): void {
  b.add(new THREE.CylinderGeometry(0.18 * s, 0.28 * s, 3 * s, 8), { color: trunk, pat: PAT.bark }, M.at(x, 1.5 * s - 0.2, z));
  for (let k = 0; k < 4; k++) b.add(new THREE.IcosahedronGeometry((1.2 + (k % 2) * 0.3) * s, 3), { color: cols[k % cols.length], pat: PAT.moss }, M.at(x + Math.sin(k * 2.1) * 0.8 * s, (2.9 + Math.cos(k * 1.7) * 0.5) * s, z + Math.cos(k * 2.1) * 0.4 * s));
}

// ---- World 2: the cottage garden ---------------------------------------------------------------------

export function buildGarden(look: Look): WorldSet {
  return outdoor(2, look, (b) => {
    b.add(new THREE.PlaneGeometry(40, 30).rotateX(-Math.PI / 2), { color: 0x78b84e, pat: PAT.grass }, M.at(0, 0, -8));
    // the raised bed the pot stands in
    b.add(roundBox(4.6, 0.3, 2.6, 0.08, 2), { color: 0x6a4630, pat: PAT.soil }, M.at(0, 0.0, -0.2));
    for (const [x, z, w, d] of [[0, 1.1, 4.8, 0.18], [0, -1.5, 4.8, 0.18], [-2.35, -0.2, 0.18, 2.8], [2.35, -0.2, 0.18, 2.8]]) b.add(roundBox(w, 0.42, d, 0.05, 2), { color: 0xb08860, pat: PAT.wood, color2: 0x8a6440 }, M.at(x, 0.1, z));
    // the white picket fence behind
    for (let i = -9; i <= 9; i++) {
      b.add(roundBox(0.22, 1.5, 0.08, 0.03, 1), { color: 0xfbf6ec, pat: PAT.paint, gloss: 0.3 }, M.at(i * 0.42, 0.75, -3.2));
      b.add(new THREE.ConeGeometry(0.16, 0.2, 4).rotateY(Math.PI / 4), { color: 0xfbf6ec, pat: PAT.paint }, M.at(i * 0.42, 1.58, -3.2));
    }
    for (const y of [0.45, 1.15]) b.add(roundBox(8.2, 0.12, 0.06, 0.02, 1), { color: 0xf0ebe0, pat: PAT.paint }, M.at(0, y, -3.26));
    // foxgloves and sunflowers along the fence
    for (let i = 0; i < 7; i++) {
      const x = -3.4 + i * 1.12 + Math.sin(i * 3) * 0.2;
      if (i % 2) {
        b.add(new THREE.CylinderGeometry(0.03, 0.04, 2.2, 6), { color: 0x5a9a3a }, M.at(x, 1.1, -2.7));
        b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 22), { color: 0x5a3a1a, pat: PAT.soil }, M.at(x, 2.25, -2.6, 1.3, 0, 0));
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2;
          b.add(new THREE.SphereGeometry(0.13, 8, 6), { color: 0xffd23a }, M.at(x + Math.cos(a) * 0.36, 2.25 + Math.sin(a) * 0.36 * 0.27, -2.58 + Math.sin(a) * 0.36 * 0.96, 1.3, 0, a, 1, 0.3, 1.8));
        }
      } else {
        b.add(new THREE.CylinderGeometry(0.025, 0.035, 1.6, 6), { color: 0x5a9a3a }, M.at(x, 0.8, -2.6));
        for (let k = 0; k < 9; k++) b.add(new THREE.ConeGeometry(0.08, 0.16, 8).rotateX(Math.PI), { color: [0xe87ab8, 0xf4a0d0, 0xc87ae0][i % 3] }, M.at(x + Math.sin(k * 2.4) * 0.05, 0.9 + k * 0.08, -2.55));
      }
    }
    // the birdbath on the left, the gnome on the right, a shed far behind
    b.add(new THREE.CylinderGeometry(0.12, 0.18, 0.9, 12), { color: 0xc8c0b0, pat: PAT.stone }, M.at(-2.9, 0.45, -1.4));
    b.add(lathe([[0.001, 0], [0.5, 0.0], [0.55, 0.1], [0.5, 0.14], [0.001, 0.08]], 28), { color: 0xd0c8b8, pat: PAT.stone }, M.at(-2.9, 0.9, -1.4));
    b.add(new THREE.CircleGeometry(0.46, 24).rotateX(-Math.PI / 2), { color: 0x8ccaf0, pat: PAT.gloss, gloss: 0.9 }, M.at(-2.9, 1.0, -1.4));
    b.add(new THREE.SphereGeometry(0.22, 14, 10), { color: 0x4a7ad0, pat: PAT.fabric }, M.at(2.85, 0.26, -1.2, 0, 0, 0, 1, 1.2, 1));
    b.add(new THREE.SphereGeometry(0.15, 14, 10), { color: 0xffd8bc }, M.at(2.85, 0.6, -1.16));
    b.add(new THREE.ConeGeometry(0.17, 0.42, 14), { color: 0xe8322a, pat: PAT.fabric }, M.at(2.85, 0.88, -1.2, -0.15, 0, 0));
    b.add(new THREE.SphereGeometry(0.16, 12, 10), { color: 0xffffff, pat: PAT.fabric }, M.at(2.85, 0.5, -1.04, 0, 0, 0, 1, 0.8, 0.6));
    b.add(roundBox(3, 2.4, 2, 0.1, 2), { color: 0x9ac0d8, pat: PAT.wood, color2: 0x7a9ab0 }, M.at(4.5, 1.2, -9));
    b.add(new THREE.ConeGeometry(2.3, 1.2, 4).rotateY(Math.PI / 4), { color: 0xb05a4a, pat: PAT.brick, color2: 0x8a3a30 }, M.at(4.5, 3.0, -9));
    tree(b, -6, -12, 1.3, [0x6fb24e, 0x84c45a, 0x5aa048]);
    tree(b, 1, -16, 1.6, [0x6aa84a, 0x7cbc56]);
    tree(b, 8, -13, 1.2, [0x78b850, 0x5e9e44]);
    b.add(roundBox(30, 1.6, 1.8, 0.6, 3), { color: 0x5a9a48, pat: PAT.moss }, M.at(0, 0.6, -6.5));
  }, { count: 3600, area: [-5, 5, -6.2, 3], avoid: [[0, -0.2, 2.6], [-2.9, -1.4, 0.6], [2.85, -1.2, 0.4]], flowers: 0.05 });
}

// ---- World 3: the windy meadow -----------------------------------------------------------------------

export function buildMeadow(look: Look, sandbox = false): WorldSet {
  return outdoor(sandbox ? 6 : 3, look, (b, group, movers) => {
    b.add(new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), { color: 0x8cc456, pat: PAT.grass }, M.at(0, 0, -10));
    for (let i = 0; i < 5; i++) b.add(new THREE.SphereGeometry(9 + i * 2, 32, 16), { color: [0x7cb850, 0x8cc460, 0x6eaa48, 0x98cc6a, 0x80bc58][i], pat: PAT.grass }, M.at(-20 + i * 11, -6 + (i % 2) * 1.5, -30 - (i % 3) * 6, 0, 0, 0, 1.6, 0.6, 1));
    for (let i = 0; i < 16; i++) b.add(new THREE.DodecahedronGeometry(0.35 + (i % 3) * 0.08, 1), { color: 0xb8b0a0, pat: PAT.stone }, M.at(-6 + i * 0.8, 0.25, -7 + Math.sin(i) * 0.2, i, i * 2, 0, 1, 0.7, 1));
    b.add(roundBox(1.8, 0.03, 1.4, 0.01, 1), { color: 0xff8a8a, color2: 0xffffff, pat: PAT.cloth, p1: 4 }, M.at(-3.0, 0.02, 0.4, 0, 0.3, 0));
    b.add(lathe([[0.001, 0], [0.25, 0], [0.32, 0.28], [0.3, 0.32]], 18), { color: 0xd8b070, pat: PAT.fabric }, M.at(-3.2, 0.03, 0.2));
    b.add(new THREE.TorusGeometry(0.22, 0.03, 8, 20, Math.PI), { color: 0xc8a060 }, M.at(-3.2, 0.32, 0.2));
    for (let i = 0; i < 40; i++) {
      const x = -5 + ((i * 0.27) % 10) + Math.sin(i * 7) * 0.5, z = -5.5 + ((i * 0.61) % 1) * 6;
      if (Math.hypot(x, z + 0.2) < 1.6) continue;
      b.add(new THREE.SphereGeometry(0.07, 8, 6), { color: [0xffffff, 0xffd23a, 0xff9ac0, 0xb89cff, 0xff8a6a][i % 5] }, M.at(x, 0.45 + (i % 3) * 0.1, z, 0, 0, 0, 1, 0.6, 1));
    }
    // the windmill on the hill (its sails turn) and two kites
    b.add(new THREE.CylinderGeometry(0.6, 1.0, 4.5, 10), { color: 0xf4ead8, pat: PAT.paint }, M.at(7, 1.6, -20));
    b.add(new THREE.ConeGeometry(0.9, 1.2, 10), { color: 0x8a5a4a, pat: PAT.brick, color2: 0x6a4030 }, M.at(7, 4.4, -20));
    const sails = new Builder();
    for (let k = 0; k < 4; k++) sails.add(roundBox(0.35, 2.6, 0.04, 0.02, 1), { color: 0xf8f0e0, pat: PAT.cloth, color2: 0xd8c8b0, p1: 6 }, M.at(Math.sin((k * Math.PI) / 2) * 1.3, Math.cos((k * Math.PI) / 2) * 1.3, 0, 0, 0, -(k * Math.PI) / 2));
    const sm = new THREE.Mesh(sails.geometry(), paintMaterial(look));
    sm.position.set(7, 4.0, -19.1);
    group.add(sm);
    movers.push(sm);
    for (const [x, y, c] of [[-4, 7.5, 0xff8fb8], [5, 8.5, 0x7ec4ff]] as const) {
      const kb = new Builder();
      kb.add(new THREE.OctahedronGeometry(0.5, 0), { color: c, pat: PAT.cloth, color2: 0xffffff, p1: 2 }, M.at(0, 0, 0, 0, 0, 0, 0.8, 1.2, 0.08));
      for (let k = 0; k < 5; k++) kb.add(new THREE.SphereGeometry(0.06, 6, 4), { color: [0xffd84a, 0xffffff][k % 2] }, M.at(0.05 * k, -0.7 - k * 0.25, 0));
      const km = new THREE.Mesh(kb.geometry(), paintMaterial(look));
      km.position.set(x, y, -12);
      group.add(km);
      movers.push(km);
    }
  }, sandbox
    ? { count: 6000, area: [-9, 9, -11, 3.2], avoid: [[0, 0, 0.9], [-3.0, 0.4, 1.0]], height: 0.42, colour: 0x5c9e3a, colour2: 0x9ad05a, flowers: 0.1 }
    : { count: 5200, area: [-5.5, 5.5, -6.5, 3.2], avoid: [[0, 0, 1.5], [-3.0, 0.4, 1.0], [0, 1.6, 1.4]], height: 1.15, colour: 0x5c9e3a, colour2: 0x9ad05a, flowers: 0.07 },
  (_set, movers, time) => {
    movers[0].rotation.z = time * 1.1;
    movers[1].position.y = 7.5 + Math.sin(time * 0.8) * 0.4; movers[1].rotation.z = Math.sin(time * 1.1) * 0.25;
    movers[2].position.y = 8.5 + Math.sin(time * 0.7 + 2) * 0.5; movers[2].rotation.z = Math.sin(time * 0.9 + 1) * 0.3;
  });
}

// ---- World 4: the rainy woods ------------------------------------------------------------------------

export function buildWoods(look: Look): WorldSet {
  return outdoor(4, look, (b) => {
    b.add(new THREE.PlaneGeometry(40, 30).rotateX(-Math.PI / 2), { color: 0x5e7a3a, pat: PAT.moss }, M.at(0, 0, -8));
    // the mossy stone under the pot
    b.add(new THREE.SphereGeometry(1.1, 24, 14), { color: 0x9a9a8a, pat: PAT.stone }, M.at(0, -0.62, 0, 0, 0, 0, 1.3, 0.62, 1.1));
    b.add(new THREE.SphereGeometry(1.12, 24, 14, 0, Math.PI * 2, 0, 0.9), { color: 0x6a9a3a, pat: PAT.moss }, M.at(0, -0.6, 0, 0.2, 0, 0, 1.32, 0.64, 1.12));
    for (const [x, z, s] of [[-3.6, -2.6, 1.3], [3.8, -3.2, 1.5], [-6.5, -7, 1.6], [6.5, -9, 1.8], [3.0, -13, 2.0]] as const) {
      b.add(new THREE.CylinderGeometry(0.45 * s, 0.6 * s, 12, 12), { color: 0x6a5240, pat: PAT.bark }, M.at(x, 5.5, z));
      b.add(new THREE.CylinderGeometry(0.7 * s, 0.9 * s, 0.4, 12), { color: 0x5a7a3a, pat: PAT.moss }, M.at(x, 0.15, z));
    }
    b.add(new THREE.CylinderGeometry(0.42, 0.5, 4.2, 14).rotateZ(Math.PI / 2), { color: 0x7a5a40, pat: PAT.bark }, M.at(-1.6, 0.35, -2.2, 0, 0.35, 0));
    for (let i = 0; i < 10; i++) {
      const x = i < 5 ? -2.4 - i * 0.5 : 1.9 + (i - 5) * 0.55, z = -0.6 - (i % 3) * 0.7;
      for (let k = 0; k < 6; k++) b.add(new THREE.SphereGeometry(0.4, 10, 6), { color: k % 2 ? 0x4e8a34 : 0x5e9a3e, pat: PAT.leaf }, M.at(x + Math.cos(k) * 0.2, 0.35, z + Math.sin(k) * 0.2, 0.9 - k * 0.1, k * 1.05, 0, 0.35, 0.08, 1.6));
    }
    for (const [x, z, s] of [[1.5, 0.6, 1], [1.8, 0.3, 0.7], [-1.7, 0.7, 0.85], [2.6, -0.8, 1.2], [-2.8, -0.5, 0.9]] as const) {
      b.add(new THREE.CylinderGeometry(0.05 * s, 0.07 * s, 0.3 * s, 8), { color: 0xf4ecd8 }, M.at(x, 0.15 * s, z));
      b.add(new THREE.SphereGeometry(0.2 * s, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), { color: 0xe8423a, pat: PAT.gloss, gloss: 0.6 }, M.at(x, 0.27 * s, z, 0, 0, 0, 1, 0.75, 1));
      for (let k = 0; k < 5; k++) b.add(new THREE.SphereGeometry(0.03 * s, 6, 4), { color: 0xffffff }, M.at(x + Math.cos(k * 1.3) * 0.11 * s, 0.38 * s, z + Math.sin(k * 1.3) * 0.11 * s, 0, 0, 0, 1, 0.5, 1));
    }
    b.add(new THREE.PlaneGeometry(14, 1.2).rotateX(-Math.PI / 2), { color: 0x6aa8c8, pat: PAT.gloss, gloss: 0.95 }, M.at(0, 0.03, -4.4, 0, 0.08, 0));
    for (let i = 0; i < 30; i++) b.add(new THREE.SphereGeometry(0.08, 6, 4), { color: [0xe0903a, 0xc8602a, 0xe8b040][i % 3] }, M.at(-4 + ((i * 0.37) % 1) * 8, 0.02, -3.6 + ((i * 0.71) % 1) * 4.6, 0, i, 0, 1, 0.12, 0.7));
  }, { count: 1600, area: [-5, 5, -6, 3], avoid: [[0, 0, 1.4], [-1.6, -2.2, 1.0]], height: 0.6, colour: 0x4a7a30, colour2: 0x6a9a3a, flowers: 0 });
}

// ---- World 5: the frosty greenhouse --------------------------------------------------------------------

export function buildGreenhouse(look: Look): WorldSet {
  const fog = { value: 0.25 };
  const glass = glassMaterial(look, fog);
  let door: THREE.Group | null = null;
  const lights: THREE.Mesh[] = [];
  const set = outdoor(5, look, (b, group, movers) => {
    b.add(new THREE.PlaneGeometry(14, 10).rotateX(-Math.PI / 2), { color: 0xb87a5a, pat: PAT.brick, color2: 0x8a5a44 }, M.at(0, -0.9, -1));
    b.add(roundBox(6, 0.16, 2.6, 0.04, 2), { color: 0xa87a50, pat: PAT.wood, color2: 0x7a5434 }, M.at(0, -0.08, 0.1));
    for (const x of [-2.7, 2.7]) for (const z of [-1, 1.2]) b.add(roundBox(0.14, 0.9, 0.14, 0.03, 1), { color: 0x8a6440, pat: PAT.wood }, M.at(x, -0.5, z));
    b.add(lathe([[0.001, 0], [0.28, 0], [0.3, 0.3], [0.33, 0.33]], 18), { color: 0xd9825a, pat: PAT.terracotta }, M.at(-2.2, 0, -0.5));
    b.add(lathe([[0.001, 0], [0.22, 0], [0.24, 0.24], [0.27, 0.27]], 18), { color: 0xd9825a, pat: PAT.terracotta }, M.at(-1.6, 0, -0.7));
    b.add(new THREE.SphereGeometry(0.3, 12, 8), { color: 0x6a9a4a, pat: PAT.leaf }, M.at(-2.2, 0.45, -0.5, 0, 0, 0, 1, 0.8, 1));
    b.add(roundBox(0.9, 1.3, 0.8, 0.08, 2), { color: 0x3a3440, pat: PAT.metal, gloss: 0.4 }, M.at(3.6, -0.25, -2.2));
    b.add(roundBox(0.5, 0.35, 0.05, 0.02, 1), { color: 0xff9a40, glow: 1.5 }, M.at(3.6, -0.25, -1.79));
    b.add(new THREE.CylinderGeometry(0.1, 0.1, 3.4, 10), { color: 0x3a3440, pat: PAT.metal }, M.at(3.6, 2.1, -2.2));
    const frame = { color: 0xf4f6f8, pat: PAT.paint, gloss: 0.4 };
    for (let i = -4; i <= 4; i++) b.add(roundBox(0.08, 5, 0.08, 0.02, 1), frame, M.at(i * 1.1, 1.6, -3));
    for (const y of [-0.9, 1.4, 4.0]) b.add(roundBox(9, 0.08, 0.08, 0.02, 1), frame, M.at(0, y, -3));
    for (let i = -4; i <= 4; i++) b.add(roundBox(0.08, 0.08, 4.2, 0.02, 1), frame, M.at(i * 1.1, 4.8, -1.2, -0.38, 0, 0));
    b.add(new THREE.PlaneGeometry(40, 20).rotateX(-Math.PI / 2), { color: 0xf4f8ff, pat: PAT.snow }, M.at(0, -1.0, -14));
    for (let i = 0; i < 6; i++) {
      const x = -9 + i * 3.4, z = -9 - (i % 2) * 4;
      b.add(new THREE.ConeGeometry(1.2, 3.4, 10), { color: 0x3e6a4a, pat: PAT.moss }, M.at(x, 0.8, z));
      b.add(new THREE.ConeGeometry(1.0, 1.6, 10), { color: 0xf4f8ff, pat: PAT.snow }, M.at(x, 2.0, z));
    }
    b.add(roundBox(3.2, 2.4, 2.4, 0.1, 2), { color: 0xc89a8a, pat: PAT.brick, color2: 0xa87a6a }, M.at(-5.5, 0.4, -12));
    b.add(new THREE.ConeGeometry(2.4, 1.2, 4).rotateY(Math.PI / 4), { color: 0xf4f8ff, pat: PAT.snow }, M.at(-5.5, 2.2, -12));
    b.add(roundBox(0.5, 0.6, 0.05, 0.02, 1), { color: 0xffd090, glow: 1.2 }, M.at(-5.5, 0.6, -10.78));
    const back = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), glass);
    back.position.set(0, 1.6, -3.02);
    back.renderOrder = 2;
    group.add(back);
    for (let i = 0; i < 18; i++) {
      const lb = new Builder();
      lb.add(new THREE.SphereGeometry(0.06, 8, 6), { color: [0xffd890, 0xff9ac0, 0x9ad8ff, 0xb8ffa0][i % 4], glow: 2.2 });
      const m = new THREE.Mesh(lb.geometry(), paintMaterial(look));
      m.position.set(-4.2 + i * 0.5, 3.7 - Math.sin((i / 17) * Math.PI) * 0.4, -2.85);
      group.add(m);
      lights.push(m);
    }
    // the door on the right swings open for a cold draft
    door = new THREE.Group();
    door.position.set(2.2, -0.9, 1.6);
    const db = new Builder();
    db.add(roundBox(0.08, 2.6, 1.4, 0.02, 1), frame, M.at(0, 1.3, -0.7));
    db.add(new THREE.SphereGeometry(0.05, 8, 6), { color: 0xd8b060, pat: PAT.metal }, M.at(0.08, 1.2, -1.25));
    door.add(new THREE.Mesh(db.geometry(), paintMaterial(look)));
    const dg = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.4).rotateY(Math.PI / 2), glass);
    dg.position.set(0.0, 1.3, -0.7);
    dg.renderOrder = 2;
    door.add(dg);
    group.add(door);
    movers.push(door);
  }, null, (s, _m, time, dt) => {
    if (door) door.rotation.y += ((s.open[0] ? 1.2 : 0) - door.rotation.y) * Math.min(1, dt * 3);
    lights.forEach((m, i) => m.scale.setScalar(0.8 + 0.35 * Math.max(0, Math.sin(time * 2 + i * 1.7))));
    fog.value = 0.22 + 0.06 * Math.sin(time * 0.2);
  });
  const dispose = set.dispose;
  set.dispose = () => { dispose(); glass.dispose(); };
  set.camPos.set(0, 4.6, 10.2);
  set.camTarget.set(0, 1.35, 0);
  return set;
}

export const SETS: Record<number, (look: Look) => WorldSet> = { 1: buildWindowsill, 2: buildGarden, 3: (l) => buildMeadow(l), 4: buildWoods, 5: buildGreenhouse, 6: (l) => buildMeadow(l, true) };
