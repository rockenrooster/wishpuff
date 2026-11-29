/**
 * The Seed Flight (PLAN.md section 12): after a wish, the player is the wind. The flock of seeds rises through the
 * sky; it drifts toward the finger (a quick flick is a gust); birds, webs, rain clouds and branches cost seeds;
 * sparkles are Wishes, warm rings gather the flock and speed it up, lost seeds join it. At the top, the faraway
 * meadow: every seed that lands is a new Dandeling.
 */
import * as THREE from 'three';
import { makeActor, type Actor } from '../assets/art/actors.ts';
import { Builder, M, PAT, paintMaterial } from '../assets/art/kit.ts';
import { SHAPE, createVfx, type Vfx } from '../assets/art/vfx.ts';
import { rng } from '../sim/rng.ts';
import type { AudioEngine, Haptics } from './audio.ts';
import type { Stage } from './stage.ts';

interface Seed { x: number; y: number; vx: number; vy: number; alive: boolean; lost: number; spin: number; ox: number; oy: number }
type HazKind = 'bird' | 'web' | 'cloud' | 'branch' | 'kite' | 'smoke';
interface Haz { kind: HazKind; x: number; y: number; r: number; vx: number; t: number; actor?: THREE.Object3D; hit: number }
interface Pick { kind: 'dew' | 'ring' | 'stray'; x: number; y: number; taken: boolean }

export interface FlightResult { planted: number; total: number; dew: number }

const HEIGHT = 150;

export class Flight {
  seeds: Seed[] = [];
  haz: Haz[] = [];
  picks: Pick[] = [];
  y = 0;
  speed = 2.1;
  target = 0;
  boost = 0;
  dew = 0;
  done = false;
  landing = 0;
  onEnd: (r: FlightResult) => void = () => {};
  private vfx: Vfx;
  private actors: Actor[] = [];
  private clouds: THREE.Mesh[] = [];
  private group = new THREE.Group();
  private r: () => number;
  private pointer: { id: number; x: number; lx: number; lt: number; v: number } | null = null;
  private ray = new THREE.Raycaster();
  private plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private v3 = new THREE.Vector3();
  private v2 = new THREE.Vector2();
  private time = 0;
  private camBase: THREE.Vector3;
  readonly total: number;
  readonly stage: Stage;
  readonly audio: AudioEngine;
  readonly haptics: Haptics;
  readonly world: number;

  constructor(stage: Stage, world: number, count: number, audio: AudioEngine, haptics: Haptics) {
    this.stage = stage;
    this.world = world;
    this.audio = audio;
    this.haptics = haptics;
    this.total = Math.min(count, stage.flying.capacity - 40);
    this.r = rng(world * 101 + 7);
    this.vfx = createVfx(stage.look);
    stage.scene.add(this.vfx.object3d);
    stage.scene.add(this.group);
    const head = new THREE.Vector3();
    stage.puff.head(0, head);
    for (let i = 0; i < this.total; i++) {
      const a = this.r() * Math.PI * 2, d = Math.sqrt(this.r()) * 0.7;
      const oa = this.r() * Math.PI * 2, od = Math.sqrt(this.r()) * (0.45 + Math.min(0.5, count / 300));
      this.seeds.push({ x: head.x + Math.cos(a) * d, y: head.y + 0.6 + Math.sin(a) * d * 0.7, vx: Math.cos(a) * 0.5, vy: 1 + this.r(), alive: true, lost: 0, spin: this.r() * 6, ox: Math.cos(oa) * od, oy: Math.sin(oa) * od * 0.8 });
    }
    this.y = head.y + 0.6;
    this.camBase = stage.camera.position.clone();
    this.course();
    // clouds at every height, near and far
    const cb = new Builder();
    for (let k = 0; k < 5; k++) cb.add(new THREE.SphereGeometry(0.8 + (k % 2) * 0.4, 16, 10), { color: 0xffffff, pat: PAT.fabric }, M.at(k * 0.8 - 1.6, Math.sin(k * 2) * 0.3, 0, 0, 0, 0, 1, 0.7, 0.8));
    const cg = cb.geometry();
    const cm = paintMaterial(stage.look);
    for (let i = 0; i < 26; i++) {
      const m = new THREE.Mesh(cg, cm);
      const far = i % 3;
      m.position.set((this.r() - 0.5) * (10 + far * 8), 8 + i * 6.2 + this.r() * 3, -4 - far * 9);
      m.scale.setScalar(0.8 + far * 0.6);
      this.group.add(m);
      this.clouds.push(m);
    }
    stage.anim.setBase('proud');
    // the flight is out in the open sky: the room or garden stays below, out of the picture
    if (stage.set) stage.set.group.visible = false;
    if (stage.pot) stage.pot.visible = false;
    stage.puff.object3d.visible = false;
    audio.startMusic('music.flight');
    audio.setStems({ calm: 1, sparkle: 1, tension: 0, night: 0 }, 1);
    audio.play('vox.whee', { delay: 0.6 });
  }

  /** The course: hazards and pickups up to the top, harder toward the end and in later worlds. */
  private course(): void {
    const r = this.r;
    const kinds: HazKind[] = this.world === 1 ? ['bird', 'smoke', 'cloud'] : this.world === 2 ? ['bird', 'smoke', 'web'] : this.world === 3 ? ['bird', 'kite', 'cloud'] : this.world === 4 ? ['branch', 'web', 'bird', 'cloud'] : ['bird', 'cloud', 'branch'];
    let y = 16;
    while (y < HEIGHT - 12) {
      const k = kinds[Math.floor(r() * kinds.length)];
      const x = (r() - 0.5) * 3.4;
      const hz: Haz = { kind: k, x, y, r: k === 'cloud' ? 1.1 : k === 'web' ? 0.7 : k === 'branch' ? 1.4 : k === 'smoke' ? 0.8 : k === 'kite' ? 0.5 : 0.45, vx: k === 'bird' || k === 'kite' ? (r() < 0.5 ? -1 : 1) * (1.2 + r() * 0.8) : 0, t: 0, hit: 0 };
      if (k === 'branch') hz.x = r() < 0.5 ? -2.2 : 2.2;
      this.haz.push(hz);
      // sparkles in arcs, a warm ring now and then, stray seeds
      for (let j = 0; j < 4; j++) this.picks.push({ kind: 'dew', x: -x * 0.6 + Math.sin(j) * 0.5, y: y + 3 + j * 0.8, taken: false });
      if (r() < 0.3) this.picks.push({ kind: 'ring', x: (r() - 0.5) * 2.4, y: y + 5, taken: false });
      if (r() < 0.25) this.picks.push({ kind: 'stray', x: (r() - 0.5) * 3, y: y + 4, taken: false });
      y += 8 - Math.min(2.5, y / 60);
    }
    for (const h of this.haz) {
      let a: THREE.Object3D | undefined;
      if (h.kind === 'bird') { const act = makeActor(this.stage.look, 'bird'); this.actors.push(act); a = act.group; }
      else {
        const b = new Builder();
        if (h.kind === 'cloud') { for (let k = 0; k < 4; k++) b.add(new THREE.SphereGeometry(0.6, 14, 10), { color: 0x7a7e96, pat: PAT.fabric }, M.at(k * 0.55 - 0.8, Math.sin(k * 3) * 0.15, 0, 0, 0, 0, 1, 0.7, 0.8)); }
        else if (h.kind === 'web') { for (let k = 0; k < 8; k++) b.add(new THREE.CylinderGeometry(0.008, 0.008, 1.5, 4), { color: 0xffffff, glow: 0.3 }, M.at(0, 0, 0, 0, 0, (k / 8) * Math.PI)); for (let k = 1; k < 5; k++) b.add(new THREE.TorusGeometry(k * 0.16, 0.006, 4, 10), { color: 0xffffff, glow: 0.3 }, M.at(0, 0, 0)); }
        else if (h.kind === 'branch') { b.add(new THREE.CylinderGeometry(0.1, 0.16, 3.2, 8).rotateZ(Math.PI / 2), { color: 0x6a5040, pat: PAT.bark }, M.at(0, 0, 0)); for (let k = 0; k < 6; k++) b.add(new THREE.SphereGeometry(0.25, 8, 6), { color: this.world === 5 ? 0xf4f8ff : 0x5e9a3e, pat: PAT.leaf }, M.at(-1.2 + k * 0.45, 0.15 + (k % 2) * 0.1, 0.05, 0, 0, 0, 1, 0.5, 1)); }
        else if (h.kind === 'kite') { b.add(new THREE.OctahedronGeometry(0.45, 0), { color: 0xff8fb8, pat: PAT.cloth, color2: 0xffffff, p1: 2 }, M.at(0, 0, 0, 0, 0, 0, 0.8, 1.2, 0.08)); b.add(new THREE.CylinderGeometry(0.006, 0.006, 6, 4), { color: 0xffffff }, M.at(0.6, -3, 0, 0, 0, 0.2)); }
        else { for (let k = 0; k < 5; k++) b.add(new THREE.SphereGeometry(0.35 + k * 0.08, 10, 8), { color: 0x9a9498, pat: PAT.fabric }, M.at(Math.sin(k) * 0.2, k * 0.4 - 0.8, 0)); }
        a = new THREE.Mesh(b.geometry(), paintMaterial(this.stage.look));
      }
      a.position.set(h.x, h.y, 0);
      this.group.add(a);
      a.visible = true;
      h.actor = a;
    }
  }

  // ---- input: the finger is the wind ----
  private toWorldX(sx: number, sy: number): number {
    const r = this.stage.renderer.domElement.getBoundingClientRect();
    this.v2.set(((sx - r.left) / r.width) * 2 - 1, -((sy - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.v2, this.stage.camera);
    this.ray.ray.intersectPlane(this.plane, this.v3);
    return this.v3.x;
  }
  pointerDown(id: number, sx: number, sy: number, stamp = performance.now()): void {
    const x = this.toWorldX(sx, sy);
    this.pointer = { id, x, lx: x, lt: stamp / 1000, v: 0 };
    this.target = x;
  }
  /** `stamp`: the event's own time in ms (a touch screen sends moves faster than frames: timing by frames made gusts) */
  pointerMove(id: number, sx: number, sy: number, stamp = performance.now()): void {
    const p = this.pointer;
    if (!p || p.id !== id) return;
    const x = this.toWorldX(sx, sy);
    const ts = stamp / 1000;
    const dt = Math.min(0.1, Math.max(0.004, ts - p.lt));
    p.v += ((x - p.lx) / dt - p.v) * (1 - Math.exp(-dt / 0.05));
    if (Math.abs(p.v) > 9) this.gust(Math.sign(p.v));
    p.lx = x; p.lt = ts; p.x = x;
    this.target = x;
  }
  pointerUp(id: number): void {
    if (this.pointer?.id === id) this.pointer = null;
  }
  private gustCd = 0;
  private gust(dir: number): void {
    if (this.gustCd > 0) return;
    this.gustCd = 0.5;
    for (const s of this.seeds) if (s.alive) s.vx += dir * 2.2;
    this.audio.play('sfx.whoosh.small');
    this.vfx.put(SHAPE.streak, this.flockX(), this.y, 0.4, dir * 6, 0, 0, 0.5, 0xffffff, 1.2, 0.2);
  }

  private flockX(): number {
    let sx = 0, n = 0;
    for (const s of this.seeds) if (s.alive) { sx += s.x; n++; }
    return n ? sx / n : 0;
  }
  alive(): number {
    return this.seeds.reduce((n, s) => n + (s.alive ? 1 : 0), 0);
  }

  update(dt: number, time: number): void {
    this.time = time;
    this.gustCd = Math.max(0, this.gustCd - dt);
    const st = this.stage;
    // rising: the flock climbs, the camera follows; the light turns golden on the way up
    const climb = this.done ? 0 : this.speed * (1 + this.boost * 0.8);
    this.boost = Math.max(0, this.boost - dt * 0.4);
    this.y += climb * dt;
    const k = Math.min(1, this.y / HEIGHT);
    st.clock = 0.6 + k * 0.36;
    st.night = 0;
    st.wind.set(0, 0, 0);
    st.look.uniforms.uWind.value.set((this.target - this.flockX()) * 0.3, 0, 0);
    const cy = this.y + 0.8;
    st.camera.position.set(this.camBase.x * 0.3, cy + 0.6, this.camBase.z);
    st.camera.lookAt(0, cy, 0);
    // the flock: toward the finger, together, apart, upward with the climb
    const fx = this.flockX();
    let n = 0;
    for (const s of this.seeds) {
      if (!s.alive) {
        // a lost seed tumbles down and away
        if (s.lost < 2.5) { s.lost += dt; s.vy -= dt * 1.5; s.x += s.vx * dt; s.y += s.vy * dt; }
        continue;
      }
      n++;
      const want = (this.pointer ? this.target : fx) + s.ox - s.x;
      s.vx += want * 1.8 * dt + Math.sin(time * 1.3 + s.spin * 3) * 0.5 * dt;
      s.vx *= 1 - dt * 1.4;
      const dy = this.y + s.oy - s.y;
      s.vy += (dy * 1.5 + climb - s.vy) * dt * 2;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.x = Math.max(-2.6, Math.min(2.6, s.x));
    }
    // separation, cheaply: neighbours by index
    for (let i = 0; i < this.seeds.length; i++) {
      const a = this.seeds[i], b = this.seeds[(i * 7 + 3) % this.seeds.length];
      if (!a.alive || !b.alive || a === b) continue;
      const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
      if (d2 < 0.04 && d2 > 1e-6) { a.x += dx * 0.05; a.y += dy * 0.05; }
    }
    // hazards
    for (const h of this.haz) {
      h.t += dt;
      if (h.vx) { h.x += h.vx * dt; if (Math.abs(h.x) > 3.4) h.vx = -h.vx; }
      if (h.actor) {
        h.actor.position.set(h.x, h.y, 0);
        if (h.kind === 'bird') { h.actor.rotation.y = h.vx > 0 ? Math.PI / 2 : -Math.PI / 2; h.actor.position.y += Math.sin(time * 6 + h.y) * 0.08; }
        if (h.kind === 'smoke') h.actor.position.x += Math.sin(time + h.y) * 0.2;
      }
      if (Math.abs(h.y - this.y) > 3) continue;
      if (h.kind === 'cloud' && this.r() < dt * 30) this.vfx.put(SHAPE.drop, h.x + (this.r() - 0.5) * 1.8, h.y - 0.3, 0.1, 0, -4, 0, 0.5, 0xc8e0ff, 1.2, 0.03);
      for (const s of this.seeds) {
        if (!s.alive) continue;
        const dx = s.x - h.x, dy = s.y - h.y;
        const inside = h.kind === 'branch' ? Math.abs(dy) < 0.22 && Math.abs(dx) < 1.6 : h.kind === 'cloud' ? Math.abs(dx) < 1.1 && dy < 0 && dy > -1.6 : dx * dx + dy * dy < h.r * h.r;
        if (!inside) continue;
        const rate = h.kind === 'cloud' ? 1.4 : h.kind === 'smoke' ? 2.2 : h.kind === 'web' ? 7 : h.kind === 'branch' ? 9 : 5.5;
        if (h.kind === 'cloud') s.vy -= dt * 4;
        if (this.r() < rate * dt && this.alive() > Math.ceil(this.total * 0.15)) { this.lose(s); h.hit++; }
      }
    }
    // pickups
    for (const p of this.picks) {
      if (p.taken || Math.abs(p.y - this.y) > 2.5) continue;
      if (p.kind === 'dew' && this.r() < dt * 4) this.vfx.put(SHAPE.star, p.x, p.y, 0.2, 0, 0, 0, 0.4, 0xfff0a0, 2.4, 0.18);
      if (p.kind === 'ring' && this.r() < dt * 10) { const a = this.r() * 6.28; this.vfx.put(SHAPE.glow, p.x + Math.cos(a) * 0.6, p.y + Math.sin(a) * 0.6, 0.2, 0, 0, 0, 0.6, 0xffc878, 2, 0.12); }
      if (p.kind === 'stray' && this.r() < dt * 3) this.vfx.put(SHAPE.glow, p.x, p.y, 0.2, 0, 0, 0, 0.5, 0xffffff, 1.6, 0.1);
      for (const s of this.seeds) {
        if (!s.alive) continue;
        if (Math.hypot(s.x - p.x, s.y - p.y) < (p.kind === 'ring' ? 0.7 : 0.35)) {
          p.taken = true;
          if (p.kind === 'dew') { this.dew++; this.audio.play('sfx.catch', { semi: (this.dew % 8) }); this.vfx.emit('catch', this.v3.set(p.x, p.y, 0.3)); }
          if (p.kind === 'ring') { this.boost = 1; this.audio.play('sfx.gust'); this.vfx.emit('sparkles', this.v3.set(p.x, p.y, 0.3), { color: 0xffc878, scale: 1.2, n: 10 }); }
          if (p.kind === 'stray') {
            for (let k = 0; k < 3; k++) { const dead = this.seeds.find((d) => !d.alive && d.lost >= 2.5); if (dead) { dead.alive = true; dead.lost = 0; dead.x = p.x; dead.y = p.y; dead.vx = 0; dead.vy = 1; } }
            this.audio.play('vox.yay');
          }
          break;
        }
      }
    }
    // the end: the faraway meadow
    if (!this.done && (this.y >= HEIGHT || n === 0)) {
      this.done = true;
      this.landing = 0;
      this.audio.play('sfx.end.3');
      this.vfx.emit('confetti', this.v3.set(0, this.y + 1, 0));
    }
    if (this.done) {
      this.landing += dt;
      if (this.landing > 3.5) {
        this.onEnd({ planted: this.alive(), total: this.total, dew: this.dew });
        this.onEnd = () => {};
      }
    }
    // draw the seeds
    let i = 0;
    for (const s of this.seeds) {
      if (i >= st.flying.capacity) break;
      const fade = s.alive ? 1 : Math.max(0, 1 - s.lost / 2.5);
      st.flying.set(i++, s.x, s.y, 0.2 + ((s.spin * 7) % 1) * 0.3, Math.sin(s.vx * 0.3) + Math.sin(time + s.spin) * 0.1, 1, Math.cos(time * 1.3 + s.spin) * 0.1, 1.25, fade);
    }
    for (; i < st.flying.capacity; i++) st.flying.set(i, 0, 0, 0, 0, 1, 0, 1, 0);
    this.vfx.update(time);
  }

  private lose(s: Seed): void {
    s.alive = false;
    s.lost = 0;
    s.vy = -0.5;
    this.audio.play('sfx.seed.pip', { semi: -5 + Math.random() * 3 });
    this.haptics.pulse(6, 120);
  }

  /** 0..1 how far up */
  progress(): number {
    return Math.min(1, this.y / HEIGHT);
  }

  dispose(): void {
    if (this.stage.set) this.stage.set.group.visible = true;
    if (this.stage.pot) this.stage.pot.visible = true;
    this.stage.puff.object3d.visible = true;
    this.stage.scene.remove(this.vfx.object3d);
    this.vfx.dispose();
    this.stage.scene.remove(this.group);
    for (let k = 0; k < this.stage.flying.capacity; k++) this.stage.flying.set(k, 0, 0, 0, 0, 1, 0, 1, 0);
    void this.actors;
  }
}
