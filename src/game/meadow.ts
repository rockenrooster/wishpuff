/**
 * The Meadow (PLAN.md section 13): no goal, just Puff and every Dandeling the player has planted, growing in real
 * time (sprout, bud, bloom, puff, then bud again: dandelions come back from the root). Tap one and it giggles; rain
 * waters them all; the song makes the whole meadow sing; a breeze lifts seeds from the puffs (Wishes); night brings
 * fireflies and sleepy faces. Drag to look along the hill. The toy box: pinwheel, bubbles, butterflies, kite, music
 * box, wind chime, firefly jar, sun lamp (and a rainbow after rain); the props are in src/assets/art/toys.ts.
 */
import * as THREE from 'three';
import { EYES, MOUTH, STAGE, createDandelions, type DandelionField } from '../assets/art/puff.ts';
import { SHAPE, createVfx, type Vfx } from '../assets/art/vfx.ts';
import { makeActor, type Actor } from '../assets/art/actors.ts';
import { GLASSES, buildGlasses, buildHat } from '../assets/art/wardrobe.ts';
import { buildChime, buildFireflyJar, buildKite, buildMusicBox, buildPinwheel, buildRainbow, buildSunLamp } from '../assets/art/toys.ts';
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

const UP = new THREE.Vector3(0, 1, 0);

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
  private kite: { g: THREE.Mesh; bows: THREE.Mesh[]; line: THREE.Mesh } | null = null;
  private kiteT = 0;
  private kiteX = 0;
  private rainbow: THREE.Mesh | null = null;
  private rainbowT = 0;
  private box: { g: THREE.Group; lid: THREE.Mesh; crank: THREE.Mesh } | null = null;
  private boxT = 0;
  private noteT = 0;
  private kv = new THREE.Vector3();
  private kw = new THREE.Vector3();
  private pin: { g: THREE.Group; wheel: THREE.Mesh } | null = null;
  private pinT = 0;
  private chimeP: { g: THREE.Group; tubes: THREE.Group[] } | null = null;
  private chimeT = 0;
  private jar: { g: THREE.Group; lid: THREE.Mesh } | null = null;
  private jarT = 0;
  private lamp: { g: THREE.Group; bulb: THREE.Vector3 } | null = null;
  private lampT = 0;
  onToast: (s: string) => void = () => {};
  /** a long press on a Dandeling: name it (the index into the drawn plants) */
  onName: (i: number) => void = () => {};
  onWishes: (n: number) => void = () => {};
  /** a Dandeling was dressed (save it) */
  onDress: () => void = () => {};
  /** dress-up: the hat or glasses a tap puts on ('' takes both off); null when not dressing */
  dressWith: string | null = null;
  private wearCache = new Map<string, THREE.Mesh | null>();
  private worn: { i: number; m: THREE.Mesh; face: boolean }[] = [];
  private hq = new THREE.Quaternion();
  private hy = new THREE.Vector3();
  private hv = new THREE.Vector3();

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
    this.dressAll();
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

  private item(id: string): THREE.Mesh | null {
    if (!this.wearCache.has(id)) this.wearCache.set(id, buildHat(this.stage.look, id) ?? buildGlasses(this.stage.look, id));
    return this.wearCache.get(id) ?? null;
  }
  /** what the drawn Dandelings wear, rebuilt when it changes (never per frame) */
  private dressAll(): void {
    for (const w of this.worn) this.stage.scene.remove(w.m);
    this.worn.length = 0;
    this.plants().forEach((p, i) => {
      for (const [id, face] of [[p.hat, false], [p.face, true]] as [string | undefined, boolean][]) {
        const src = id ? this.item(id) : null;
        if (!src) continue;
        const m = new THREE.Mesh(src.geometry, src.material);
        m.frustumCulled = false;
        this.stage.scene.add(m);
        this.worn.push({ i, m, face });
      }
    });
  }
  private dress(i: number): void {
    const p = this.plants()[i];
    const id = this.dressWith;
    if (!p || id === null) return;
    if (!id) { delete p.hat; delete p.face; }
    else if (GLASSES.some((g) => g.id === id)) { if (p.face === id) delete p.face; else p.face = id; }
    else if (p.hat === id) delete p.hat;
    else p.hat = id;
    this.dressAll();
    this.onDress();
  }

  /** how many Dandelings are puffs right now (they can fly) */
  puffs(): number {
    let k = 0;
    for (let i = 0; i < this.n; i++) if (this.field.dandy(i).stage === STAGE.puff) k++;
    return k;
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

  /** a heart kite rises over the hill on a string from Puff's leaf; everyone watches it */
  kiteFly(): void {
    if (this.kiteT > 0) return;
    if (!this.kite) {
      this.kite = buildKite(this.stage.look);
      this.stage.scene.add(this.kite.g, this.kite.line, ...this.kite.bows);
    }
    this.kiteT = 16;
    this.audio.play('sfx.whoosh.small');
    this.audio.play('sfx.flutter', { delay: 0.5 });
    this.audio.play('vox.yay', { delay: 0.8 });
    this.stage.anim.play('happy');
  }
  /** a little tune; the meadow sways in three-four time and hums along */
  musicBox(): void {
    if (this.boxT > 0) return;
    if (!this.box) {
      this.box = buildMusicBox(this.stage.look);
      this.box.g.position.set(-1.05, 0, 1.0);
      this.box.g.rotation.y = 0.5;
      this.stage.scene.add(this.box.g);
    }
    this.box.g.visible = true;
    this.boxT = 10;
    this.audio.play('sfx.musicbox');
    this.audio.duck(-14, 0.5, 1.5, 8.5);
    this.stage.anim.play('sing');
  }
  /** a pinwheel: it whirls up a breeze that lifts a few seeds from the puffs (Wishes) */
  pinwheel(): void {
    if (this.pinT > 0) return;
    if (!this.pin) {
      this.pin = buildPinwheel(this.stage.look);
      this.pin.g.position.set(1.1, 0, 1.0);
      this.stage.scene.add(this.pin.g);
    }
    this.pin.g.visible = true;
    this.pinT = 6;
    this.audio.play('sfx.whoosh.small');
  }
  /** a wind chime: soft notes, a gentle sway; everyone closes their eyes and listens */
  chime(): void {
    if (this.chimeT > 0) return;
    if (!this.chimeP) {
      this.chimeP = buildChime(this.stage.look);
      this.chimeP.g.position.set(1.45, 0, 0.15);
      this.stage.scene.add(this.chimeP.g);
    }
    this.chimeP.g.visible = true;
    this.chimeT = 6;
    this.audio.play('sfx.chime');
    this.audio.duck(-6, 0.4, 1.5, 4);
  }
  /** a jar of fireflies: they spiral out and dance round the hill, brighter at night */
  fireflies(): void {
    if (this.jarT > 0) return;
    if (!this.jar) {
      this.jar = buildFireflyJar(this.stage.look);
      this.jar.g.position.set(-0.6, 0, 1.45);
      this.stage.scene.add(this.jar.g);
    }
    this.jar.g.visible = true;
    this.jarT = 14;
    this.audio.play('sfx.jar.up');
    this.audio.play('sfx.seed.pip', { delay: 0.3 });
    this.audio.play('vox.ooh', { delay: 0.9 });
  }
  /** a sun lamp: a warm glow; the whole meadow sunbathes */
  sunLamp(): void {
    if (this.lampT > 0) return;
    if (!this.lamp) {
      this.lamp = buildSunLamp(this.stage.look);
      this.lamp.g.position.set(-1.35, 0, 0.3);
      this.lamp.g.rotation.y = Math.PI;
      this.stage.scene.add(this.lamp.g);
      this.lamp.g.updateMatrixWorld(true);
    }
    this.lamp.g.visible = true;
    this.lampT = 9;
    this.audio.play('sfx.lantern.on');
    this.audio.play('vox.ahh', { delay: 0.8 });
    this.stage.anim.play('sunbathe');
  }

  /** after rain: a rainbow over the far hill, as wide as the view */
  private startRainbow(): void {
    if (!this.rainbow) {
      this.rainbow = buildRainbow(this.stage.look);
      this.stage.scene.add(this.rainbow);
    }
    // fit it under the top of the view, 29 units away (the camera looks 0.36 rad down)
    const cam = this.stage.camera;
    const half = THREE.MathUtils.degToRad(cam.fov / 2);
    const top = 5.6 + 29.5 * Math.tan(half - 0.36);
    const halfW = 29.5 * Math.tan(Math.atan(cam.aspect * Math.tan(half)));
    const s = Math.min(1.1, (halfW * 0.82) / 8);
    this.rainbow.scale.setScalar(s);
    this.rainbow.position.set(this.panX * 0.9, top - 8 * s - 2.6, -20);
    this.rainbowT = 11;
    this.audio.play('sfx.dusk');
    this.audio.play('vox.ooh', { delay: 0.7 });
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
      if (this.dressWith !== null) { this.dress(best); this.field.head(best, head); this.vfx.emit('sparkles', head, { scale: 0.6 }); }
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
      if (this.rainT <= 0 && !this.night) this.startRainbow();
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
      d.lookY = 0;
      d.open = this.night ? 0.25 : 1;
      // the music box: a slow waltz, eyes shut, humming
      if (this.boxT > 0) {
        const sway = Math.sin(time * 3.08 + ph * 0.15) * 0.14;
        d.bendX += sway; d.rz += sway * 0.6;
        d.eyes = EYES.happy; d.mouth = MOUTH.oh; d.mouthOpen = 0.15; d.blush = 0.8;
      }
      // the kite and the rainbow: everyone looks up
      if (this.kiteT > 0) { d.lookX = THREE.MathUtils.clamp((this.kiteX - d.x) * 0.35, -1, 1); d.lookY = 0.9; d.rx = -0.4; }
      if (this.rainbowT > 0 && this.rainbowT < 10) { d.lookY = 1; d.rx = -0.45; d.eyes = EYES.wide; }
      // the chime: eyes shut, a slow sway, a little smile
      if (this.chimeT > 0.5) { d.eyes = EYES.happy; d.bendX += Math.sin(time * 1.6 + ph) * 0.1; d.blush = 0.8; }
      // fireflies: wide eyes following them about
      if (this.jarT > 1 && this.jarT < 13) { d.eyes = EYES.wide; d.lookX = Math.sin(time * 1.3 + ph) * 0.9; d.lookY = 0.3 + Math.sin(time * 0.9 + ph) * 0.4; d.mouth = MOUTH.oh; d.mouthOpen = 0.2; }
      // the sun lamp: faces up, eyes shut, rosy
      if (this.lampT > 0.6) { d.rx = -0.5; d.lookY = 1; d.eyes = EYES.happy; d.mouth = MOUTH.smile; d.blush = 1; d.aLift = d.bLift = 0.2; }
    }
    // butterflies: fly to a Dandeling's head, rest a while, then pick another
    const hv = this.hv;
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
    for (let k = this.bounces.length - 1; k >= 0; k--) if (this.bounces[k].t >= 0.8) this.bounces.splice(k, 1);
    this.toys(dt, time, wind);
    this.field.update(time);
    // hats on top of heads, glasses on faces (after the field placed the heads)
    for (const w of this.worn) {
      const d = this.field.dandy(w.i);
      const r = this.field.head(w.i, this.hv);
      this.field.headQuat(w.i, this.hq);
      w.m.quaternion.copy(this.hq);
      if (w.face) { w.m.position.copy(this.hv); w.m.scale.setScalar(r / 0.33); }
      else {
        this.hy.set(0, 1, 0).applyQuaternion(this.hq);
        w.m.position.copy(this.hv).addScaledVector(this.hy, r * 0.82);
        w.m.scale.setScalar((r / 0.33) * (d.stage === STAGE.puff ? 0.95 : 0.85));
      }
      w.m.visible = !d.hidden && (!w.face || d.stage !== STAGE.sprout);
    }
    this.vfx.update(time);
  }

  private toys(dt: number, time: number, wind: number): void {
    // the kite: figure-eights over the hill, rising in and drifting down at the end
    const k = this.kite;
    if (k) {
      const on = this.kiteT > 0;
      k.g.visible = k.line.visible = on;
      for (const b of k.bows) b.visible = on;
      if (on) {
        this.kiteT -= dt;
        const t = 16 - this.kiteT;
        const up = Math.min(1, t / 2.5) * Math.min(1, Math.max(0, this.kiteT) / 2.5);
        const x = this.panX * 0.9 + Math.sin(t * 0.55) * 1.6;
        const y = 1.3 + up * (2.5 + Math.sin(t * 1.1) * 0.5 + wind * 0.6);
        const z = -1.6 + Math.cos(t * 0.55) * 0.7;
        this.kiteX = x;
        const bank = Math.cos(t * 0.55) * 0.4 + Math.sin(time * 3) * 0.06;
        k.g.position.set(x, y, z);
        k.g.rotation.set(0.12, 0, bank);
        k.g.scale.setScalar(0.72);
        // the tail waves behind it
        for (let i = 0; i < k.bows.length; i++) {
          const b = k.bows[i];
          b.position.set(x + Math.sin(bank) * 0.36 + Math.sin(time * 3.2 + i * 0.9) * 0.04 * (i + 1), y - 0.46 - i * 0.2, z - 0.02);
          b.scale.setScalar(0.8);
          b.rotation.set(0, 0, Math.sin(time * 4 + i) * 0.5);
        }
        // the string, down to Puff's leaf
        const r = this.stage.puff.head(0, this.kv);
        this.kv.x += r * 1.15; this.kv.y -= r * 1.05; this.kv.z += r * 0.5;
        this.kw.set(x - Math.sin(bank) * 0.36, y - 0.36 * Math.cos(bank), z).sub(this.kv);
        const len = this.kw.length();
        k.line.position.copy(this.kv).addScaledVector(this.kw, 0.5);
        k.line.quaternion.setFromUnitVectors(UP, this.kw.multiplyScalar(1 / Math.max(len, 1e-3)));
        k.line.scale.set(1, len, 1);
      }
    }
    // the rainbow: fades in, holds, fades out
    if (this.rainbow) {
      this.rainbowT = Math.max(0, this.rainbowT - dt);
      const a = Math.min(1, (11 - this.rainbowT) / 2) * Math.min(1, this.rainbowT / 2.5);
      (this.rainbow.material as THREE.RawShaderMaterial).uniforms.uA.value = a * 0.72;
      this.rainbow.visible = this.rainbowT > 0;
    }
    // the music box: the lid opens, the crank turns, notes rise
    const bx = this.box;
    if (bx) {
      const on = this.boxT > 0;
      this.boxT = Math.max(0, this.boxT - dt);
      const open = on ? Math.min(1, (10 - this.boxT) / 0.5) * Math.min(1, this.boxT / 0.6) : 0;
      bx.lid.rotation.x = -1.9 * open;
      if (on) {
        bx.crank.rotation.x -= dt * 4 * Math.min(1, this.boxT / 3);
        this.noteT -= dt;
        if (this.noteT <= 0 && this.boxT > 1) {
          this.noteT = 0.42;
          this.kv.set(-1.05, 0.75, 1.0);
          this.vfx.emit('note', this.kv, { scale: 0.7 });
        }
      } else if (bx.g.visible && open === 0) bx.g.visible = false;
    }
    // the pinwheel: whirls up, the breeze comes, it slows and goes
    if (this.pin) {
      const was = this.pinT;
      this.pinT = Math.max(0, this.pinT - dt);
      if (was > 5.2 && this.pinT <= 5.2) this.breeze();
      const spin = this.pinT > 0 ? 3 + 22 * Math.min(1, (6 - this.pinT) / 0.8) * Math.min(1, this.pinT / 2.5) : 0;
      this.pin.wheel.rotation.z -= spin * dt;
      this.pin.g.visible = this.pinT > 0;
    }
    // the chime: the tubes swing (each its own way), sparkles drift off them
    if (this.chimeP) {
      this.chimeT = Math.max(0, this.chimeT - dt);
      const env = Math.min(1, this.chimeT / 2);
      this.chimeP.tubes.forEach((p, i) => { p.rotation.z = Math.sin(time * 3.1 + i * 1.7) * 0.3 * env; p.rotation.x = Math.cos(time * 2.6 + i * 2.3) * 0.22 * env; });
      if (this.chimeT > 1 && Math.random() < dt * 5) this.vfx.put(SHAPE.spark, 1.01 + (Math.random() - 0.5) * 0.3, 1.45 + Math.random() * 0.2, 0.15, (Math.random() - 0.5) * 0.3, 0.3, 0, 1.2, 0xfff0c0, 1.6, 0.05);
      this.chimeP.g.visible = this.chimeT > 0;
    }
    // the fireflies: out of the jar in a spiral, dancing about, then home again
    if (this.jar) {
      const j = this.jar;
      this.jarT = Math.max(0, this.jarT - dt);
      const t = 14 - this.jarT;
      const open = Math.min(1, t / 0.6) * Math.min(1, this.jarT / 0.8);
      j.lid.position.set(0.12 * open, 0.52 + 0.1 * open, 0);
      j.lid.rotation.z = -0.9 * open;
      if (this.jarT > 0) {
        const glow = this.night ? 3 : 2.6;
        for (let i = 0; i < 26; i++) {
          const age = t - i * 0.14;
          if (age < 0) continue;
          const home = Math.min(1, this.jarT / 2.5);
          const ph = i * 2.39996;
          const r = Math.min(3.2, age * 0.9) * home;
          const a = ph + age * (0.5 + (i % 5) * 0.08);
          const x = -0.6 + Math.cos(a) * r * 1.2;
          const y = 0.5 + (Math.min(2, age * 0.5) + Math.sin(age * 1.7 + ph) * 0.3) * home;
          const z = 1.45 - Math.abs(Math.sin(a)) * r - 0.3 * home;
          const tw = 0.6 + 0.4 * Math.sin(time * 7 + ph);
          this.vfx.put(SHAPE.glow, x, y, z, 0, 0, 0, 0.09, 0xd8ff80, glow * tw, 0.085);
        }
      }
      j.g.visible = this.jarT > 0;
    }
    // the sun lamp: a warm glow at the bulb, golden motes drifting down onto the hill
    if (this.lamp) {
      this.lampT = Math.max(0, this.lampT - dt);
      if (this.lampT > 0) {
        this.kv.copy(this.lamp.bulb).applyMatrix4(this.lamp.g.matrixWorld);
        const on = Math.min(1, (9 - this.lampT) / 0.6) * Math.min(1, this.lampT / 1.2);
        this.vfx.put(SHAPE.glow, this.kv.x, this.kv.y, this.kv.z, 0, 0, 0, 0.09, 0xffd890, 2.0 * on, 0.5);
        if (Math.random() < dt * 14 * on) this.vfx.put(SHAPE.glow, this.kv.x + 0.1 + Math.random() * 0.4, this.kv.y - 0.1, this.kv.z + (Math.random() - 0.5) * 0.6, 0.35 + Math.random() * 0.4, -0.45, (Math.random() - 0.5) * 0.3, 2.2, 0xffe0a0, 1.8, 0.04);
      }
      this.lamp.g.visible = this.lampT > 0;
    }
  }

  dispose(): void {
    this.stage.fogK = 1;
    for (const f of this.flies) this.stage.scene.remove(f.a.group);
    for (const w of this.worn) this.stage.scene.remove(w.m);
    for (const m of this.wearCache.values()) m?.geometry.dispose();
    if (this.kite) { this.stage.scene.remove(this.kite.g, this.kite.line, ...this.kite.bows); this.kite.g.geometry.dispose(); this.kite.line.geometry.dispose(); for (const b of this.kite.bows) b.geometry.dispose(); }
    if (this.rainbow) { this.stage.scene.remove(this.rainbow); this.rainbow.geometry.dispose(); (this.rainbow.material as THREE.Material).dispose(); }
    for (const g of [this.box?.g, this.pin?.g, this.chimeP?.g, this.jar?.g, this.lamp?.g]) {
      if (!g) continue;
      this.stage.scene.remove(g);
      g.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    }
    this.stage.scene.remove(this.field.object3d);
    this.field.dispose();
    this.stage.scene.remove(this.vfx.object3d);
    this.vfx.dispose();
    this.audio.loop('sfx.rain.bed', 0);
  }
}
