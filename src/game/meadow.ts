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
import { GLASSES, NECK, buildGlasses, buildHat, buildNeck } from '../assets/art/wardrobe.ts';
import { buildChime, buildFireflyJar, buildKite, buildMusicBox, buildPinwheel, buildRainbow, buildSunLamp } from '../assets/art/toys.ts';
import { DECOR, STALL, buildDecor, buildStall, lanternSpots } from '../assets/art/decor.ts';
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
  private drag: { id: number; x: number; t: number; moved: boolean; vert: boolean; x0: number; y0: number; y: number } | null = null;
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
  /** friends who drop by (section 13): Bumble, Dot, Shelly, and once met Pip, Wiggles and Bristle (at night) */
  private visitors: { a: Actor; kind: string; t: number; side: number; target: number; x: number; y: number; z: number; stops: number; gone: boolean }[] = [];
  private visitT = 7;
  /** seeds of a blown puff, drifting away (drawn with the stage's flying seeds) */
  private drifts: { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; s: number }[] = [];
  private driftK = 0;
  /** Dot's stall (she sits on its roof) and the decorations the player owns */
  private stall: THREE.Mesh;
  private dot: Actor;
  private decor = new Map<string, THREE.Mesh>();
  private lanterns = lanternSpots();
  /** a tap on Dot's stall: open her shop */
  onStall: () => void = () => {};
  onToast: (s: string) => void = () => {};
  /** new Dandelings came up from a blown puff (save them) */
  onPlanted: () => void = () => {};
  /** a long press on a Dandeling: name it (the index into the drawn plants) */
  onName: (i: number) => void = () => {};
  onWishes: (n: number) => void = () => {};
  /** a Dandeling was dressed (save it) */
  onDress: () => void = () => {};
  /** dress-up: the hat or glasses a tap puts on ('' takes both off); null when not dressing */
  dressWith: string | null = null;
  private wearCache = new Map<string, THREE.Mesh | null>();
  /** slot 0 a hat, 1 glasses, 2 at the neck */
  private worn: { i: number; m: THREE.Mesh; slot: number }[] = [];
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
    this.stall = buildStall(stage.look);
    this.stall.position.set(STALL.x, 0, STALL.z);
    this.stall.rotation.y = STALL.ry;
    stage.scene.add(this.stall);
    this.dot = makeActor(stage.look, 'ladybug');
    stage.scene.add(this.dot.group);
    this.placeDecor();
    // Puff in the middle, in her pot, proud of them all
    stage.anim.setBase('proud');
    audio.startMusic('music.meadow');
    audio.setStems({ calm: 1, sparkle: 1, tension: 0, night: 0 });
    audio.loop('sfx.meadow.day', 0.55, 1.5);
    // day and night follow the clock (the tray's button still swaps them)
    const hour = new Date().getHours();
    if (hour >= 20 || hour < 6) this.toggleNight();
  }

  /** the decorations the player owns, standing at their spots (built the first time) */
  placeDecor(): void {
    for (const d of DECOR) {
      const have = this.save.owned.decor.includes(d.id);
      let m = this.decor.get(d.id);
      if (have && !m) {
        m = buildDecor(this.stage.look, d.id) ?? undefined;
        if (!m) continue;
        m.position.set(d.x, 0, d.z);
        m.rotation.y = d.ry;
        this.stage.scene.add(m);
        this.decor.set(d.id, m);
      }
      if (m) m.visible = have;
    }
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
    if (!this.wearCache.has(id)) this.wearCache.set(id, buildHat(this.stage.look, id) ?? buildGlasses(this.stage.look, id) ?? buildNeck(this.stage.look, id));
    return this.wearCache.get(id) ?? null;
  }
  /** what the drawn Dandelings wear, rebuilt when it changes (never per frame) */
  private dressAll(): void {
    for (const w of this.worn) this.stage.scene.remove(w.m);
    this.worn.length = 0;
    this.plants().forEach((p, i) => {
      for (const [id, slot] of [[p.hat, 0], [p.face, 1], [p.neck, 2]] as [string | undefined, number][]) {
        const src = id ? this.item(id) : null;
        if (!src) continue;
        const m = new THREE.Mesh(src.geometry, src.material);
        m.frustumCulled = false;
        this.stage.scene.add(m);
        this.worn.push({ i, m, slot });
      }
    });
  }
  private dress(i: number): void {
    const p = this.plants()[i];
    const id = this.dressWith;
    if (!p || id === null) return;
    if (!id) { delete p.hat; delete p.face; delete p.neck; }
    else if (GLASSES.some((g) => g.id === id)) { if (p.face === id) delete p.face; else p.face = id; }
    else if (NECK.some((g) => g.id === id)) { if (p.neck === id) delete p.neck; else p.neck = id; }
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
    this.audio.play('sfx.kite');
    this.audio.play('sfx.flutter', { delay: 0.5 });
    this.audio.play('vox.whee', { delay: 0.8 });
    this.audio.play('vox.dandeling.ooh', { delay: 1.4 });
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
    this.audio.play('sfx.pinwheel');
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
    this.audio.play('sfx.fireflies', { delay: 0.4 });
    this.audio.play('vox.ooh', { delay: 0.9 });
    this.audio.play('vox.dandeling.ooh', { delay: 1.5, semi: 2 });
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
    this.audio.play('sfx.sunlamp');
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
    this.audio.play('sfx.rainbow');
    this.audio.play('vox.wow', { delay: 0.9 });
    for (let k = 0; k < 3; k++) this.audio.play('vox.dandeling.ooh', { delay: 1.4 + k * 0.35, semi: k * 2 });
  }

  toggleNight(): void {
    this.night = !this.night;
    this.audio.setStems({ calm: this.night ? 0.4 : 1, night: this.night ? 1 : 0 }, 2);
    this.audio.loop('sfx.meadow.day', this.night ? 0 : 0.55, 1.5);
    this.audio.loop('sfx.meadow.night', this.night ? 0.6 : 0, 1.5);
    if (this.night) this.audio.play('vox.snore', { delay: 2.5 });
  }

  /**
   * Blow a puffed Dandeling (a swipe up on it): its seeds drift away; a few come up as new Dandelings (up to the
   * Meadow's cap, past it they float up as Wishes); it goes back to bud (a puff again in about six hours).
   */
  blow(i: number): void {
    const p = this.plants()[i];
    const d = this.field.dandy(i);
    if (!p || d.stage !== STAGE.puff) return;
    const head = new THREE.Vector3();
    const r = this.field.head(i, head);
    for (let k = 0; k < 26; k++) {
      const a = Math.random() * Math.PI * 2, e = (Math.random() - 0.3) * 1.2;
      this.drifts.push({
        x: head.x + Math.cos(a) * r * 1.4, y: head.y + Math.sin(e) * r * 1.4, z: head.z + Math.sin(a) * r * 0.8,
        vx: 0.5 + Math.random() * 0.9, vy: 0.35 + Math.random() * 0.7, vz: -0.3 - Math.random() * 0.6, age: -k * 0.02, life: 4.5 + Math.random() * 2, s: d.scale * 1.25,
      });
    }
    if (this.drifts.length > 120) this.drifts.splice(0, this.drifts.length - 120);
    this.bounces.push({ i, t: 0 });
    this.vfx.emit('sparkles', head, { scale: 0.9, color: 0xfff6d8 });
    this.audio.play('sfx.puff.blow');
    this.audio.play('vox.whee', { delay: 0.25, semi: 7, gain: 0.8 });
    this.haptics.pulse([10, 20, 10]);
    const now = Date.now();
    p.born = now - 18 * 3600e3;
    const m = this.save.meadow;
    const room = Math.max(0, this.field.capacity - m.plants.length);
    const grow = Math.min(3, room);
    for (let k = 0; k < grow; k++) m.plants.push({ id: m.next++, colour: Math.random() < 0.75 ? p.colour : Math.floor(Math.random() * 8), x: 0, z: 0, born: now });
    const wishes = 3 + (3 - grow) * 4;
    this.onWishes(wishes);
    window.setTimeout(() => {
      if (grow) { this.audio.play('sfx.seeds.plant'); this.onToast(`${grow} new Dandeling${grow > 1 ? 's' : ''} sprouting · +${wishes} wishes`); }
      else this.onToast(`The Meadow is full: the seeds float up as +${wishes} wishes`);
    }, 1200);
    this.layout();
    this.dressAll();
    this.onPlanted();
  }

  /** a friend drops by; at most two at once */
  visit(kind?: string): void {
    if (!this.n || this.visitors.length >= 2) return;
    const met = (k: string) => this.save.diary.includes(k);
    const pool = this.night ? ['ladybug', ...(met('hedgehog') ? ['hedgehog'] : [])] : ['bee', 'ladybug', 'snail', ...(met('bird') ? ['bird'] : []), ...(met('worm') ? ['worm'] : [])];
    const free = pool.filter((k) => !this.visitors.some((v) => v.kind === k));
    const k = kind && free.includes(kind) ? kind : free[Math.floor(Math.random() * free.length)];
    if (!k) return;
    const a = makeActor(this.stage.look, k);
    this.stage.scene.add(a.group);
    const side = Math.random() < 0.5 ? -1 : 1;
    const v = { a, kind: k, t: 0, side, target: Math.floor(Math.random() * this.n), x: this.panX + side * 7, y: 3, z: -1 - Math.random() * 3, stops: 0, gone: false };
    if (k === 'snail' || k === 'hedgehog') { v.x = this.panX + side * 2.6; v.y = 0; v.z = 2.0; }
    if (k === 'bird') { v.x = this.panX + side * 3.2; v.y = 3.5; v.z = 1.8; }
    if (k === 'worm') { const d = this.field.dandy(v.target); v.x = d.x + 0.3; v.y = 0; v.z = d.z + 0.35; }
    this.visitors.push(v);
    const NAME: Record<string, string> = { bee: 'Bumble the bee', ladybug: 'Dot', snail: 'Shelly the snail', bird: 'Pip', worm: 'Wiggles', hedgehog: 'Bristle the hedgehog' };
    this.onToast(`${NAME[k]} came to visit!`);
    this.audio.play('vox.hmm', { delay: 0.9 });
    const S: Record<string, string> = { bee: 'sfx.bee.happy', ladybug: 'sfx.ladybug', snail: 'sfx.snail.slide', bird: 'sfx.pip.tweet', worm: 'sfx.worm.pop', hedgehog: 'sfx.hedgehog.snuffle' };
    this.audio.play(S[k]);
  }

  private moveVisitor(v: Meadow['visitors'][number], dt: number, time: number): void {
    v.t += dt;
    const g = v.a.group;
    g.visible = true;
    const p = v.a.parts;
    const flap = (rate: number, amp: number) => { if (p.wingL) { p.wingL.rotation.z = Math.sin(time * rate) * amp; p.wingR.rotation.z = -Math.sin(time * rate) * amp; } };
    const tgt = Math.min(v.target, this.n - 1);
    const hv = this.hv;
    const look = (i: number, up: number) => { if (i < this.n) { const d = this.field.dandy(i); d.eyes = EYES.happy; d.blush = 1; d.lookY = up; d.mouth = MOUTH.smile; } };
    if (v.kind === 'bee' || v.kind === 'ladybug') {
      // fly to a Dandeling's head; the bee hovers over three in turn, Dot sits on one for a while; then away
      const r = this.field.head(tgt, hv);
      const sit = v.kind === 'ladybug';
      const leaving = v.stops >= (sit ? 1 : 3);
      const tx = leaving ? this.panX + v.side * 8 : hv.x, ty = leaving ? 4.5 : hv.y + r * (sit ? 1.02 : 1.45), tz = leaving ? -2 : hv.z + (sit ? 0.05 : 0.1);
      const k = Math.min(1, dt * (leaving ? 0.9 : 1.6));
      v.x += (tx - v.x) * k; v.y += (ty - v.y) * k; v.z += (tz - v.z) * k;
      const near = Math.hypot(tx - v.x, ty - v.y, tz - v.z) < 0.12;
      if (!leaving && near) {
        look(tgt, 1);
        if (!sit && Math.random() < dt * 0.6) this.vfx.emit('hearts', this.v3.set(v.x, v.y + 0.1, v.z), { scale: 0.35, n: 1 });
        if (v.t > (sit ? 7 : 3.2)) { v.stops++; v.t = 0; v.target = Math.floor(Math.random() * this.n); }
      }
      if (leaving && v.t > 4) v.gone = true;
      g.position.set(v.x, v.y + (sit && near ? 0 : Math.sin(time * 6) * 0.04), v.z);
      g.rotation.set(0, Math.atan2(tx - v.x, 0.6), 0);
      g.scale.setScalar(sit ? 0.8 : 0.75);
      if (sit && near && !leaving) { flap(0, 0); if (p.wingL) { p.wingL.visible = false; p.wingR.visible = false; } }
      else { if (p.wingL) { p.wingL.visible = true; p.wingR.visible = true; } flap(sit ? 60 : 80, 0.8); }
      return;
    }
    if (v.kind === 'snail' || v.kind === 'hedgehog') {
      // a slow walk along the front of the hill; the Dandelings near it lean down to look; Bristle stops to sniff
      const slow = v.kind === 'snail' ? 0.24 : 0.5;
      const stop = v.kind === 'hedgehog' && v.t > 9 && v.t < 13;
      if (!stop) v.x -= v.side * slow * dt;
      const curl = v.kind === 'hedgehog' && v.t > 10.5 && v.t < 12 ? Math.sin(((v.t - 10.5) / 1.5) * Math.PI) : 0;
      if (v.kind === 'hedgehog' && v.t >= 10.5 && v.t - dt < 10.5) this.audio.play('sfx.hedgehog.curl');
      g.position.set(v.x, stop ? 0 : Math.abs(Math.sin(time * (v.kind === 'snail' ? 2 : 9))) * 0.015, v.z);
      g.rotation.set(curl * 0.7, -v.side * (stop ? 0.4 : 1.25), 0);
      g.scale.set(v.kind === 'snail' ? 1.7 : 1.25, (v.kind === 'snail' ? 1.7 : 1.25) * (1 - curl * 0.25), v.kind === 'snail' ? 1.7 : 1.25);
      if (v.kind === 'snail' && Math.floor(v.t / 7) !== Math.floor((v.t - dt) / 7)) this.audio.play('sfx.snail.slide');
      if (v.kind === 'snail' && Math.random() < dt * 4) this.vfx.put(SHAPE.glow, v.x + v.side * 0.25, 0.02, v.z, 0, 0, 0, 3, 0xe8f0ff, 1.2, 0.03);
      for (let i = 0; i < this.n; i++) {
        const d = this.field.dandy(i);
        if (Math.abs(d.x - v.x) < 1.3 && d.z > -2.6) { d.lookX = THREE.MathUtils.clamp((v.x - d.x) * 0.8, -1, 1); d.lookY = -0.7; d.rx = 0.05; if (curl > 0.3) { d.eyes = EYES.happy; d.blush = 1; } }
      }
      if (Math.abs(v.x - this.panX) > 4) v.gone = true;
      return;
    }
    if (v.kind === 'bird') {
      // Pip drops in, hops about in front of everyone, chirps, and flies off again
      const landing = v.t < 1;
      const leaving = v.t > 10;
      if (landing) { v.y += (0 - v.y) * Math.min(1, dt * 4); flap(30, 0.9); }
      else if (leaving) { v.y += dt * 2.5; v.x += v.side * dt * 3; flap(30, 0.9); if (v.t > 12.5) v.gone = true; }
      else {
        const hop = Math.floor((v.t - 1) / 0.8);
        const u = ((v.t - 1) % 0.8) / 0.8;
        if (hop < 4 && u < dt / 0.8) { v.x -= v.side * 0.35; this.audio.play('sfx.bird.hop', { gain: 0.5 }); }
        v.y = hop < 4 ? Math.sin(u * Math.PI) * 0.12 : 0;
        if (hop === 5 && u < dt / 0.8) this.audio.play('sfx.pip.tweet');
        flap(4, 0.1);
        for (let i = 0; i < this.n; i++) { const d = this.field.dandy(i); if (Math.abs(d.x - v.x) < 1.6) { d.lookX = THREE.MathUtils.clamp((v.x - d.x) * 0.7, -1, 1); d.lookY = -0.5; } }
      }
      g.position.set(v.x, v.y, v.z);
      g.rotation.set(0, -v.side * 1.1 + (v.t > 5 && v.t < 9 ? Math.sin(time * 3) * 0.6 : 0), 0);
      g.scale.setScalar(0.8);
      return;
    }
    // Wiggles: up out of the grass in front of a Dandeling, a wiggle, and back down
    if (v.t >= 1.6 && v.t - dt < 1.6) this.audio.play('sfx.worm.wiggle');
    const up = Math.min(1, v.t / 0.6) * Math.min(1, Math.max(0, 6.5 - v.t) / 0.6);
    g.position.set(v.x, -0.04, v.z);
    g.scale.setScalar(1.1);
    for (let k = 0; k < 6; k++) { const seg = p['s' + k]; if (seg) seg.position.set(Math.sin(time * 5 - k * 0.8) * 0.035 * (k / 5) * up, k * 0.065 * up, 0); }
    g.rotation.set(0, Math.sin(time * 1.3) * 0.5, 0);
    g.visible = up > 0.02;
    look(tgt, -0.8);
    if (v.t > 6.6) v.gone = true;
  }

  // ---- input ----
  pointerDown(id: number, sx: number, sy: number): void {
    this.drag = { id, x: sx, t: this.time, moved: false, vert: false, x0: sx, y0: sy, y: sy };
  }
  pointerMove(id: number, sx: number, sy = 0): void {
    const d = this.drag;
    if (!d || d.id !== id) return;
    const dx = sx - d.x;
    d.x = sx;
    d.y = sy;
    // a mostly-up stroke is a blow, not a pan
    if (!d.moved && !d.vert && Math.abs(sy - d.y0) > 12 && Math.abs(sy - d.y0) > Math.abs(sx - d.x0) * 1.3) d.vert = true;
    if (!d.vert && Math.abs(sx - d.x0) > 10) d.moved = true;
    if (d.moved) { this.panX -= dx * 0.012; this.panV = -dx * 0.6; }
  }
  pointerUp(id: number, sx: number, sy: number): void {
    const d = this.drag;
    if (!d || d.id !== id) return;
    this.drag = null;
    if (d.vert) {
      if (sy - d.y0 < -40) {
        const i = this.pick(d.x0, d.y0);
        if (i >= 0 && this.field.dandy(i).stage === STAGE.puff) this.blow(i);
        else this.onToast('Swipe up on a puff to blow it');
      }
      return;
    }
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
    if (this.dressWith === null && this.ray.ray.distanceToPoint(this.v3.set(STALL.x, 0.7, STALL.z)) < 0.6) {
      this.audio.play('sfx.ladybug');
      this.haptics.pulse(10);
      this.onStall();
      return;
    }
    // the nearest head to the ray
    let best = -1, bd = 0.5;
    const head = new THREE.Vector3();
    for (let i = 0; i < this.n; i++) {
      const rad = this.field.head(i, head);
      const dist = this.ray.ray.distanceToPoint(head) / Math.max(0.3, rad * 3);
      if (dist < bd) { bd = dist; best = i; }
    }
    if (best >= 0) {
      if (this.dressWith !== null) {
        this.dress(best);
        this.field.head(best, head);
        this.vfx.emit('sparkles', head, { scale: 0.6 });
        const w = this.dressWith;
        this.audio.play(GLASSES.some((g) => g.id === w) ? 'sfx.glasses' : w === 'wings' ? 'sfx.wings' : w === 'pearls' ? 'sfx.pearls' : 'sfx.dress');
      }
      this.bounces.push({ i: best, t: 0 });
      this.field.head(best, head);
      this.vfx.emit('hearts', head.add(this.v3.set(0, 0.3, 0.2)), { scale: 0.6 });
      this.audio.play('vox.dandeling', { semi: Math.random() * 3 - 1, gain: 0.9 });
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
    // Dot on her stall's roof: a little bob, looking about
    const dg = this.dot.group;
    dg.visible = true;
    dg.position.set(STALL.x + Math.sin(STALL.ry) * 0.05, 1.33 + Math.abs(Math.sin(time * 1.7)) * 0.025, STALL.z + 0.06);
    dg.rotation.set(0.15, STALL.ry + Math.sin(time * 0.45) * 0.7, 0);
    dg.scale.setScalar(1.25);
    if (this.dot.parts.wingL) { this.dot.parts.wingL.visible = false; this.dot.parts.wingR.visible = false; }
    // the paper lanterns shine at night
    const lm = this.decor.get('lanterns');
    if (lm?.visible && this.stage.night > 0.3) {
      for (const p of this.lanterns) {
        this.kv.copy(p).applyAxisAngle(UP, lm.rotation.y).add(lm.position);
        this.vfx.put(SHAPE.glow, this.kv.x, this.kv.y, this.kv.z, 0, 0, 0, 0.09, 0xffc070, 2.2 * this.stage.night, 0.32);
      }
    }
    // friends drop by now and then
    this.visitT -= dt;
    if (this.visitT <= 0) { this.visitT = 20 + Math.random() * 20; this.visit(); }
    for (const v of this.visitors) this.moveVisitor(v, dt, time);
    for (let k = this.visitors.length - 1; k >= 0; k--) if (this.visitors[k].gone) { this.stage.scene.remove(this.visitors[k].a.group); this.visitors.splice(k, 1); }
    // a blown puff's seeds drift off on the breeze
    if (this.drifts.length || this.driftK) {
      const fs = this.stage.flying;
      let k = 0;
      for (const s of this.drifts) {
        s.age += dt;
        if (s.age < 0) continue;
        s.vx += (wind * 0.4 - s.vx * 0.15) * dt; s.vy += (0.08 - s.vy * 0.3) * dt;
        s.x += (s.vx + Math.sin(s.age * 3 + k) * 0.25) * dt; s.y += s.vy * dt; s.z += s.vz * dt;
        const al = Math.min(1, s.age * 4) * Math.min(1, (s.life - s.age) / 1.2);
        if (k < fs.capacity) fs.set(k++, s.x, s.y, s.z, s.vx * 0.15, 1, s.vz * 0.15, s.s, Math.max(0, al));
      }
      for (let j = k; j < this.driftK; j++) fs.set(j, 0, 0, 0, 0, 1, 0, 1, 0);
      this.driftK = k;
      for (let j = this.drifts.length - 1; j >= 0; j--) if (this.drifts[j].age > this.drifts[j].life) this.drifts.splice(j, 1);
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
    // hats on top of heads, glasses on faces, neck things where the stem meets the head (after the field placed the heads)
    for (const w of this.worn) {
      const d = this.field.dandy(w.i);
      const r = this.field.head(w.i, this.hv);
      this.field.headQuat(w.i, this.hq);
      w.m.quaternion.copy(this.hq);
      this.hy.set(0, 1, 0).applyQuaternion(this.hq);
      if (w.slot === 1) { w.m.position.copy(this.hv); w.m.scale.setScalar(r / 0.33); }
      else if (w.slot === 2) { w.m.position.copy(this.hv).addScaledVector(this.hy, -r * 0.82); w.m.scale.setScalar(r / 0.33); }
      else {
        w.m.position.copy(this.hv).addScaledVector(this.hy, r * 0.82);
        w.m.scale.setScalar((r / 0.33) * (d.stage === STAGE.puff ? 0.95 : 0.85));
      }
      w.m.visible = !d.hidden && (w.slot === 0 || d.stage !== STAGE.sprout);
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
    for (const v of this.visitors) this.stage.scene.remove(v.a.group);
    this.stage.scene.remove(this.stall, this.dot.group);
    this.stall.geometry.dispose();
    for (const m of this.decor.values()) { this.stage.scene.remove(m); m.geometry.dispose(); }
    for (let j = 0; j < this.driftK; j++) this.stage.flying.set(j, 0, 0, 0, 0, 1, 0, 1, 0);
    this.audio.loop('sfx.bee', 0);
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
    this.audio.loop('sfx.meadow.day', 0, 0.8);
    this.audio.loop('sfx.meadow.night', 0, 0.8);
  }
}
