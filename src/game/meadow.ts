/**
 * The Meadow (PLAN.md section 13): no goal, just Puff and every Dandeling the player has planted, growing in real
 * time (sprout, bud, bloom, puff, then bud again: dandelions come back from the root). Tap one and it giggles; rain
 * waters them all; the song makes the whole meadow sing; a breeze lifts seeds from the puffs (Wishes); night brings
 * fireflies and sleepy faces. Drag to look along the hill.
 */
import * as THREE from 'three';
import { EYES, MOUTH, STAGE, createDandelions, type DandelionField } from '../assets/art/puff.ts';
import { SHAPE, createVfx, type Vfx } from '../assets/art/vfx.ts';
import { makeActor, type Actor } from '../assets/art/actors.ts';
import type { AudioEngine, Haptics } from './audio.ts';
import type { Save } from './save.ts';
import type { Stage } from './stage.ts';

const MIN = 60 * 1000;
/** growth: minutes from planting to each stage, then the cycle bud -> puff repeats every 18 hours */
export function stageOf(bornMs: number, now: number): number {
  const age = (now - bornMs) / MIN;
  if (age < 10) return STAGE.sprout;
  if (age < 60) return STAGE.bud;
  if (age < 6 * 60) return STAGE.bloom;
  const cyc = ((age - 6 * 60) % (18 * 60)) / 60;
  if (cyc < 12) return STAGE.puff;
  return cyc < 14 ? STAGE.bud : STAGE.bloom;
}

interface Bounce { i: number; t: number }

export class Meadow {
  field: DandelionField;
  vfx: Vfx;
  readonly stage: Stage;
  readonly save: Save;
  readonly audio: AudioEngine;
  readonly haptics: Haptics;
  private n = 0;
  private bounces: Bounce[] = [];
  private singT = 0;
  private rainT = 0;
  private breezeT = 0;
  night = false;
  private panX = 0;
  private panV = 0;
  private drag: { id: number; x: number; t: number; moved: boolean; x0: number; y0: number } | null = null;
  private ray = new THREE.Raycaster();
  private v2 = new THREE.Vector2();
  private v3 = new THREE.Vector3();
  private time = 0;
  private flies: { a: Actor; target: number; t: number; x: number; y: number; z: number }[] = [];
  private bubbleT = 0;
  onToast: (s: string) => void = () => {};
  /** a long press on a Dandeling: name it (the index into the drawn plants) */
  onName: (i: number) => void = () => {};
  onWishes: (n: number) => void = () => {};

  constructor(stage: Stage, save: Save, audio: AudioEngine, haptics: Haptics) {
    this.stage = stage;
    this.save = save;
    this.audio = audio;
    this.haptics = haptics;
    const cap = stage.tier === 'low' ? 60 : stage.tier === 'mid' ? 110 : 150;
    // a crowd of heads: fewer seeds each (a far puff reads as a puff with 20 parachutes)
    this.field = createDandelions(stage.look, { capacity: cap, seeds: stage.tier === 'low' ? 14 : stage.tier === 'mid' ? 20 : 28, bristles: stage.tier === 'low' ? 6 : 8, hero: false });
    stage.scene.add(this.field.object3d);
    this.vfx = createVfx(stage.look);
    stage.scene.add(this.vfx.object3d);
    this.layout();
    // Puff in the middle, in her pot, proud of them all
    stage.anim.setBase('proud');
    audio.startMusic('music.w3');
    audio.setStems({ calm: 1, sparkle: 1, tension: 0, night: 0 });
  }

  /** the newest plants, as many as the field holds, placed on the hill */
  layout(): void {
    const plants = this.save.meadow.plants.slice(-this.field.capacity);
    this.n = plants.length;
    this.field.count = this.n;
    const now = Date.now();
    plants.forEach((p, i) => {
      const d = this.field.dandy(i);
      // a loose spiral round Puff, behind and beside her (the front stays clear for the camera)
      const a = 1.2 + i * 2.39996 * 0.62;
      const rad = 1.25 + Math.sqrt(i + 1) * 0.62;
      const jx = (((p.id * 0.37) % 1) - 0.5) * 0.4, jz = (((p.id * 0.71) % 1) - 0.5) * 0.4;
      d.x = Math.cos(a) * rad * 1.25 + jx;
      d.z = -Math.abs(Math.sin(a)) * rad - 0.4 + jz;
      d.y = 0;
      d.scale = 0.5 + ((p.id * 0.37) % 1) * 0.15;
      d.colour = p.colour;
      d.stage = stageOf(p.born, now);
      d.open = 1;
      d.spread = 1;
      d.stemH = 0.9 + ((p.id * 0.71) % 1) * 0.3;
      d.yaw = Math.atan2(-d.x * 0.15, 6) ;
      d.hidden = false;
    });
    for (let i = this.n; i < this.field.capacity; i++) this.field.dandy(i).hidden = true;
  }

  count(): number {
    return this.n;
  }

  // ---- the toys ----
  rain(): void {
    this.rainT = 4;
    this.audio.loop('sfx.rain.bed', 0.6);
    this.audio.play('sfx.rain.start');
    window.setTimeout(() => this.audio.loop('sfx.rain.bed', 0), 4000);
    window.setTimeout(() => this.audio.play('vox.mmm'), 1500);
  }
  sing(): void {
    this.singT = 7;
    this.audio.play('vox.sing');
    this.audio.play('vox.sing', { delay: 0.25, semi: 4, gain: 0.7 });
    this.audio.play('vox.sing', { delay: 0.5, semi: 7, gain: 0.6 });
    this.audio.setStems({ sparkle: 1, night: 1 }, 1);
  }
  breeze(): void {
    this.breezeT = 4;
    this.audio.play('sfx.gust');
    // the puffs let go of a few seeds: Wishes
    let lifted = 0;
    for (let i = 0; i < this.n; i++) {
      const d = this.field.dandy(i);
      if (d.stage !== STAGE.puff) continue;
      const head = this.v3;
      this.field.head(i, head);
      for (let k = 0; k < 3; k++) this.vfx.put(SHAPE.glow, head.x, head.y, head.z, 1.2 + Math.random(), 0.6 + Math.random() * 0.6, 0, 4, 0xffffff, 1.2, 0.05);
      lifted += 2;
    }
    if (lifted) {
      this.onWishes(lifted);
      this.onToast(`+${lifted} wishes on the breeze`);
    }
  }
  /** a few butterflies flutter in and land on Dandelings (each lands, rests, moves on) */
  butterflies(): void {
    if (this.flies.length >= 5 || !this.n) return;
    for (let k = 0; k < 3; k++) {
      const a = makeActor(this.stage.look, 'butterfly');
      this.stage.scene.add(a.group);
      this.flies.push({ a, target: Math.floor(Math.random() * this.n), t: -k * 0.8, x: this.panX + (Math.random() < 0.5 ? -6 : 6), y: 3 + Math.random(), z: -3 - Math.random() * 4 });
    }
    this.audio.play('sfx.flutter');
  }
  /** bubbles drift across the hill; the Dandelings look up and giggle */
  bubbles(): void {
    this.bubbleT = 5;
    this.audio.play('sfx.bubbles');
    for (let k = 0; k < 4; k++) this.vfx.emit('bubbles', this.v3.set(this.panX - 3 + k * 2, 0.8, -2 - k * 2), { vx: 0.4 });
  }

  toggleNight(): void {
    this.night = !this.night;
    this.audio.setStems({ calm: this.night ? 0.4 : 1, night: this.night ? 1 : 0 }, 2);
  }

  // ---- input ----
  pointerDown(id: number, sx: number, sy: number): void {
    this.drag = { id, x: sx, t: this.time, moved: false, x0: sx, y0: sy };
  }
  pointerMove(id: number, sx: number): void {
    const d = this.drag;
    if (!d || d.id !== id) return;
    const dx = sx - d.x;
    d.x = sx;
    if (Math.abs(sx - d.x0) > 10) d.moved = true;
    if (d.moved) { this.panX -= dx * 0.012; this.panV = -dx * 0.6; }
  }
  pointerUp(id: number, sx: number, sy: number): void {
    const d = this.drag;
    if (!d || d.id !== id) return;
    this.drag = null;
    if (d.moved) return;
    if (this.time - d.t > 0.55) { const i = this.pick(sx, sy); if (i >= 0) this.onName(i); return; }
    this.tap(sx, sy);
  }
  /** the Dandeling under a screen point, or -1 */
  pick(sx: number, sy: number): number {
    const r = this.stage.renderer.domElement.getBoundingClientRect();
    this.v2.set(((sx - r.left) / r.width) * 2 - 1, -((sy - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.v2, this.stage.camera);
    let best = -1, bd = 0.5;
    const head = new THREE.Vector3();
    for (let i = 0; i < this.n; i++) {
      const rad = this.field.head(i, head);
      const dist = this.ray.ray.distanceToPoint(head) / Math.max(0.3, rad * 3);
      if (dist < bd) { bd = dist; best = i; }
    }
    return best;
  }
  /** the plants as drawn (the newest the field holds) */
  plants() {
    return this.save.meadow.plants.slice(-this.field.capacity);
  }
  private tap(sx: number, sy: number): void {
    const r = this.stage.renderer.domElement.getBoundingClientRect();
    this.v2.set(((sx - r.left) / r.width) * 2 - 1, -((sy - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.v2, this.stage.camera);
    // the nearest head to the ray
    let best = -1, bd = 0.5;
    const head = new THREE.Vector3();
    for (let i = 0; i < this.n; i++) {
      const rad = this.field.head(i, head);
      const dist = this.ray.ray.distanceToPoint(head) / Math.max(0.3, rad * 3);
      if (dist < bd) { bd = dist; best = i; }
    }
    if (best >= 0) {
      this.bounces.push({ i: best, t: 0 });
      this.field.head(best, head);
      this.vfx.emit('hearts', head.add(this.v3.set(0, 0.3, 0.2)), { scale: 0.6 });
      this.audio.play('vox.giggle', { semi: 3 + Math.random() * 4, gain: 0.8 });
      this.haptics.pulse(8);
      const p = this.save.meadow.plants.slice(-this.field.capacity)[best];
      if (p?.name) this.onToast(p.name);
    }
  }

  update(dt: number, time: number): void {
    this.time = time;
    const st = this.stage;
    st.fogK = 0.35;
    st.clock = this.night ? 0.5 : 0.45;
    st.night += ((this.night ? 1 : 0) - st.night) * Math.min(1, dt * 1.5);
    // the camera: a wide look along the hill, drag to pan
    if (!this.drag) { this.panX += this.panV * dt * 0.02; this.panV *= 1 - dt * 3; }
    this.panX = Math.max(-6, Math.min(6, this.panX));
    st.camera.position.set(this.panX, 5.6, 9.5);
    st.camera.lookAt(this.panX * 0.9, 0.9, -3);
    const wind = Math.sin(time * 0.5) * 0.2 + (this.breezeT > 0 ? 0.9 * Math.sin(Math.PI * Math.min(1, (4 - this.breezeT) / 4)) : 0);
    this.breezeT = Math.max(0, this.breezeT - dt);
    st.wind.set(wind * 0.3, 0, Math.abs(wind));
    st.look.uniforms.uWind.value.set(wind, 0, 0);
    this.singT = Math.max(0, this.singT - dt);
    if (this.singT <= 0) this.audio.setStems({ sparkle: 1, night: this.night ? 1 : 0 }, 2);
    // rain falls over the hill
    if (this.rainT > 0) {
      this.rainT -= dt;
      for (let k = 0; k < Math.floor(80 * dt + Math.random()); k++) this.vfx.put(SHAPE.drop, this.panX + (Math.random() - 0.5) * 12, 6, -2 - Math.random() * 12, 0, -9, 0, 0.7, 0xd8ecff, 1.2, 0.03);
    }
    if (this.night && Math.random() < dt * 4) this.vfx.put(SHAPE.glow, this.panX + (Math.random() - 0.5) * 10, 0.4 + Math.random() * 1.5, -2 - Math.random() * 10, 0, 0.05, 0, 5, 0xd8ff80, 2.2, 0.06);
    // each Dandeling: a sway, blinks, a bounce when tapped, singing, sleeping at night
    for (let i = 0; i < this.n; i++) {
      const d = this.field.dandy(i);
      const ph = i * 1.37;
      d.bendX = wind * 0.25 + Math.sin(time * 1.1 + ph) * 0.05 + (this.singT > 0 ? Math.sin(time * 4 + ph * 0.2) * 0.12 : 0);
      d.bendZ = Math.cos(time * 0.9 + ph) * 0.03;
      d.rx = -0.18;
      d.rz = Math.sin(time * 1.3 + ph) * 0.05;
      d.squash = 1;
      const blink = (time + ph * 3.1) % 4.3 < 0.12;
      d.eyes = this.night ? EYES.happy : blink ? EYES.happy : EYES.open;
      d.mouth = this.singT > 0 ? MOUTH.oh : MOUTH.smile;
      d.mouthOpen = this.singT > 0 ? 0.3 + 0.3 * Math.abs(Math.sin(time * 6 + ph)) : 0;
      d.blush = 0.5;
      d.aLift = -0.6 + (this.singT > 0 ? 0.6 + Math.sin(time * 4 + ph) * 0.3 : 0);
      d.bLift = d.aLift;
      d.aSwing = d.bSwing = 0.3;
      d.aCurl = d.bCurl = 0.8;
      d.lookX = Math.sin(time * 0.3 + ph) * 0.5;
      d.open = this.night ? 0.25 : 1;
    }
    // butterflies: fly to a Dandeling's head, rest a while, then pick another
    const hv = new THREE.Vector3();
    for (const f of this.flies) {
      f.t += dt;
      if (f.t < 0) continue;
      const r = this.field.head(Math.min(f.target, this.n - 1), hv);
      const tx = hv.x, ty = hv.y + r * 1.2, tz = hv.z;
      const resting = f.t > 2.5 && f.t < 6;
      const k = Math.min(1, dt * (resting ? 6 : 1.4));
      f.x += (tx - f.x) * k; f.y += (ty + (resting ? 0 : Math.sin(time * 5) * 0.2) - f.y) * k; f.z += (tz - f.z) * k;
      if (f.t > 6) { f.t = 0; f.target = Math.floor(Math.random() * this.n); }
      const g = f.a.group;
      g.visible = true;
      g.position.set(f.x, f.y, f.z);
      g.rotation.set(0.4, Math.atan2(tx - f.x, 0.5), 0);
      g.scale.setScalar(0.7);
      const flap = resting ? Math.sin(time * 2.5) * 0.5 : Math.sin(time * 14) * 1.1;
      if (f.a.parts.wingL) { f.a.parts.wingL.rotation.z = flap; f.a.parts.wingR.rotation.z = -flap; }
      if (resting && f.target < this.n) { const d = this.field.dandy(f.target); d.eyes = EYES.happy; d.blush = 1; d.lookY = 1; }
    }
    if (this.bubbleT > 0) {
      this.bubbleT -= dt;
      for (let i = 0; i < this.n; i++) { const d = this.field.dandy(i); d.lookY = 0.8; d.rx = -0.45; if ((i + Math.floor(time * 2)) % 9 === 0) { d.eyes = EYES.happy; d.mouth = MOUTH.grin; d.mouthOpen = 0.5; } }
    }
    for (const b of this.bounces) {
      b.t += dt;
      const d = this.field.dandy(b.i);
      const k = Math.sin(Math.min(1, b.t / 0.6) * Math.PI);
      d.squash = 1 + k * 0.18;
      d.eyes = EYES.happy;
      d.mouth = MOUTH.grin;
      d.mouthOpen = 0.6 * k;
      d.blush = 0.5 + k * 0.5;
      d.aLift = d.bLift = -0.6 + k * 1.6;
    }
    this.bounces = this.bounces.filter((b) => b.t < 0.8);
    this.field.update(time);
    this.vfx.update(time);
  }

  dispose(): void {
    this.stage.fogK = 1;
    for (const f of this.flies) this.stage.scene.remove(f.a.group);
    this.stage.scene.remove(this.field.object3d);
    this.field.dispose();
    this.stage.scene.remove(this.vfx.object3d);
    this.vfx.dispose();
    this.audio.loop('sfx.rain.bed', 0);
  }
}
