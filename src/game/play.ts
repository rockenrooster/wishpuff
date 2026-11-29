/**
 * A Day being played: the sim stepped at 60 Hz, the player's fingers turned into sim actions through the held tool,
 * the sim's events turned into juice (effects, sounds, buzzes, Puff's reactions), and every visual synced to the sim:
 * seeds, flyers, critters, tools, weather, light, the HUD.
 */
import * as THREE from 'three';
import { makeActor, type Actor } from '../assets/art/actors.ts';
import { STAGE } from '../assets/art/puff.ts';
import { POT, glassMaterial } from '../assets/art/sets.ts';
import { SHAPE, createVfx, type Vfx } from '../assets/art/vfx.ts';
import { lathe } from '../assets/art/kit.ts';
import { Day, FLOWER_X, TAP_X, TUNE, type DayDef, type SimEvent, type Threat, type ToolId } from '../sim/day.ts';
import { stormEvents } from '../sim/days.ts';
import type { AudioEngine, Haptics } from './audio.ts';
import { Hud, INSTANT } from './hud.ts';
import type { Stage } from './stage.ts';

const STEP = 1 / 60;
/** Mochi stands in front of the sill's front edge (z 1.55), not in the wood */
const KITTEN_Z = 1.95;
const KP = new THREE.Vector3(), KT = new THREE.Vector3(), KS = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
const s01 = (v: number) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };

export interface PlayResult { stars: number; kept: number; needs: number; tasks: boolean[]; wishes: number; caught: number }

/** what each stage of a Day draws Puff as */
const STAGE_OF: Record<string, number> = { sprout: STAGE.sprout, bud: STAGE.bud, bloom: STAGE.bloom, closing: STAGE.bloom, puff: STAGE.puff, wish: STAGE.puff };

export class Play {
  readonly day: Day;
  readonly hud = new Hud();
  tool: ToolId | 'huddle' = 'hand';
  paused = false;
  ending = 0;
  over = false;
  onEnd: (r: PlayResult) => void = () => {};
  onPause: () => void = () => {};
  private acc = 0;
  private ev: SimEvent[] = [];
  private vfx: Vfx;
  private actors = new Map<number, Actor>();
  private props: Record<string, Actor> = {};
  private jar: THREE.Mesh;
  private jarFog = { value: 0 };
  private jarY = 6;
  private handsK = 0;
  private handsSide = 1;
  private shieldK = 0;
  private umbrellaK = 0;
  private tissueT = 0;
  private dot = { on: false, t: 0, x: -3, y: 4, tx: 0, ty: 0, target: 0 };
  private ray = new THREE.Raycaster();
  private plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private v3 = new THREE.Vector3();
  private v2 = new THREE.Vector2();
  private pointer: { id: number; sx: number; sy: number; wx: number; wy: number; x0: number; y0: number; t0: number; moved: boolean; lx: number; ly: number; lt: number; lts: number; speed: number; pot: boolean; cupping: boolean; ax: number; ay: number } | null = null;
  /** when the last 'too quick' hint showed (game time) */
  private quickAt = -99;
  private canAt = new THREE.Vector3(1.6, 1.2, 0.4);
  private pouring = false;
  private weatherT = 0;
  private time = 0;
  private flashK = 0;
  private lastWeak = 0;
  private sneezeAh = 0;
  private dusk = false;
  private tipShown = false;
  private sfxCd = new Map<string, number>();
  private huddleOn: boolean;
  /** Storm Watch: events keep coming until her fluff is under a quarter */
  endless: { world: number; seed: number } | null = null;

  readonly stage: Stage;
  readonly def: DayDef;
  readonly audio: AudioEngine;
  readonly haptics: Haptics;
  readonly reducedMotion: boolean;

  constructor(stage: Stage, def: DayDef, audio: AudioEngine, haptics: Haptics, reducedMotion: boolean) {
    this.stage = stage;
    this.def = def;
    this.audio = audio;
    this.haptics = haptics;
    this.reducedMotion = reducedMotion;
    this.day = new Day(def);
    this.vfx = createVfx(stage.look);
    stage.scene.add(this.vfx.object3d);
    // Puff: her stage, a fresh head of seeds laid out for this Day
    const d = stage.puff.dandy(0);
    stage.setPuffStage(STAGE_OF[def.stage], def.stage === 'closing' ? 1 : 1);
    d.colour = 0;
    d.x = 0;
    if (this.day.n) {
      const dirs = stage.puff.setLayout(0, this.day.n);
      this.day.setDirs(dirs);
    }
    stage.anim.setBase('idle');
    stage.anim.play('wake');
    this.huddleOn = def.world >= 3 || (def.world === 3 && def.n >= 5);
    // the jar (a glass cloche)
    this.jar = new THREE.Mesh(lathe([[0.001, 2.45], [0.18, 2.42], [0.3, 2.36], [0.42, 2.48], [0.45, 2.5], [0.4, 2.38], [0.75, 2.2], [0.95, 1.8], [1.04, 1.2], [1.05, 0.0]], 40), glassMaterial(stage.look, this.jarFog));
    this.jar.renderOrder = 7;
    this.jar.visible = false;
    stage.scene.add(this.jar);
    for (const k of ['mittenA', 'mittenB', 'can', 'leafshield', 'umbrella', 'hat', 'scarf', 'lantern', 'tissue', 'dot', 'flower', 'faucet']) {
      const kind = k.startsWith('mitten') ? 'mitten' : k === 'dot' ? 'ladybug' : k;
      const a = makeActor(stage.look, kind);
      stage.scene.add(a.group);
      this.props[k] = a;
    }
    this.hud.build(this.day, this.huddleOn);
    this.hud.onTool = (t) => this.pickTool(t);
    this.hud.onPause = () => this.onPause();
    this.hud.setTool('hand');
    this.hud.setCount('food', def.tools.includes('food') ? this.day.feedsLeft : null);
    this.audio.startMusic(def.stage === 'wish' ? 'music.wish' : `music.w${def.world}`);
    this.audio.setStems({ calm: 1, sparkle: 0.6, tension: 0, night: def.night ? 1 : 0 });
    if (def.tip) window.setTimeout(() => this.hud.say(def.tip!, 6500), 900);
  }

  // ---- input ---------------------------------------------------------------------------------------

  private toWorld(sx: number, sy: number): THREE.Vector3 {
    const r = this.stage.renderer.domElement.getBoundingClientRect();
    this.v2.set(((sx - r.left) / r.width) * 2 - 1, -((sy - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.v2, this.stage.camera);
    this.plane.constant = 0;
    this.ray.ray.intersectPlane(this.plane, this.v3);
    return this.v3;
  }

  /** where a world point is on screen, 0..1 from the top */
  /** a world point on the screen, in CSS pixels */
  private screenAt(x: number, y: number, z = 0): [number, number] {
    this.v3.set(x, y, z).project(this.stage.camera);
    const r = this.stage.renderer.domElement.getBoundingClientRect();
    return [r.left + ((this.v3.x + 1) / 2) * r.width, r.top + ((1 - this.v3.y) / 2) * r.height];
  }

  /**
   * The tutorial (PLAN.md section 17): on a teaching Day, Dot points at what its tip is about (a tool, her head, the
   * pot, the first bug, an open window, a seed in the air, the side to cup, an acorn's shadow) until it is done once.
   */
  private tutorial(): void {
    const want = POINT[this.def.id];
    if (!want || this.tutDone || this.over) return;
    const d = this.day;
    const head = d.head;
    let at: [number, number] | null = null;
    if (want.startsWith('tool:')) {
      const b = document.querySelector<HTMLElement>(`#tray [data-t="${want.slice(5)}"]`);
      if (b) { const r = b.getBoundingClientRect(); at = [r.left + r.width / 2, r.top + 6]; }
    } else if (want === 'camera') {
      const b = document.querySelector<HTMLElement>('.snapbtn');
      const sitting = d.threats.some((x) => x.kind === 'butterfly' && x.phase === 'act' && x.t > 3 && x.t < 9);
      if (b && sitting) { const r = b.getBoundingClientRect(); at = [r.left + r.width / 2, r.top + 4]; }
      if ((d.counts.photo ?? 0) > 0) this.tutDone = true;
    } else if (want === 'head') {
      at = this.screenAt(head.x, head.y + 0.25, head.z + 0.2);
      if ((d.counts.pet ?? 0) > 0) this.tutDone = true;
    } else if (want === 'pot') {
      at = this.screenAt(d.potX, 0.45, 0.4);
      if (Math.abs(d.potX - this.tutPot) > 0.2) this.tutDone = true;
    } else if (want === 'bug') {
      const th = d.threats.find((x) => (x.kind === 'fly' || x.kind === 'aphids') && x.phase === 'act' && x.t >= 0);
      if (th) at = this.screenAt(th.x, th.y, 0.3);
      if ((d.counts.shoo ?? 0) > 0) this.tutDone = true;
    } else if (want === 'window') {
      const k = d.windows.findIndex((w) => w > 0.3);
      if (k >= 0) at = this.screenAt(k ? 1.45 : -1.45, 1.7, 0);
      if ((d.counts.window ?? 0) > 0) this.tutDone = true;
    } else if (want === 'flyer') {
      const f = d.flyers.find((x) => x.alive);
      if (f) at = this.screenAt(f.x, f.y, f.z);
      if (d.caught > 0) this.tutDone = true;
    } else if (want === 'side') {
      const th = d.threats.find((x) => (x.kind === 'gust' || x.kind === 'draft' || x.kind === 'kitten') && x.phase !== 'done' && x.t >= 0);
      if (th) at = this.screenAt(head.x + th.side * 0.9, head.y - 0.15, 0.3);
      if (d.hands.side !== 0) this.tutDone = true;
    } else if (want === 'acorn') {
      const th = d.threats.find((x) => x.kind === 'acorn' && x.phase === 'warn' && x.t >= 0);
      if (th) at = this.screenAt(th.x, head.y + 0.8, 0.2);
      if (this.batted) this.tutDone = true;
    }
    this.hud.point(this.tutDone || !at || d.t < 1.6 || this.paused ? null : at[0], at ? at[1] : 0);
  }

  private screenY(x: number, y: number, z = 0): number {
    this.v3.set(x, y, z).project(this.stage.camera);
    return (1 - this.v3.y) / 2;
  }

  pickTool(t: ToolId | 'huddle'): void {
    if (this.over || this.paused) return;
    if (POINT[this.def.id] === 'tool:' + t) { this.tutDone = true; this.hud.point(null); }
    const d = this.day;
    this.audio.play('ui.tap');
    this.haptics.pulse(8);
    if (INSTANT.includes(t)) {
      switch (t) {
        case 'food': if (!d.feed()) this.hud.toast('No more tea today'); this.hud.setCount('food', d.feedsLeft); break;
        case 'jar': d.toggleJar(); break;
        case 'umbrella': d.toggleUmbrella(); break;
        case 'tissue': d.tissue(); this.tissueT = 1.2; break;
        case 'ladybug': if (!d.ladybug()) this.hud.toast('No bugs for Dot to munch'); break;
        case 'song': d.sing(); break;
        case 'bubbles': d.bubbles(); break;
        case 'lantern': d.toggle('lantern'); break;
        case 'blanket': d.toggle('blanket'); break;
        case 'hat': d.toggle('hat'); break;
        case 'huddle': if (!d.doHuddle()) this.hud.toast('She needs a moment first'); break;
      }
      this.refreshTray();
      return;
    }
    this.tool = t;
    this.refreshTray();
  }

  private refreshTray(): void {
    const d = this.day;
    this.hud.setTool(this.tool, { jar: d.jar.on, umbrella: d.umbrella.on, lantern: d.lantern, blanket: d.blanket, hat: d.hat, huddle: d.huddle.t > 0 });
  }

  pointerDown(id: number, sx: number, sy: number): void {
    if (this.over || this.paused || this.pointer) return;
    const w = this.toWorld(sx, sy);
    const now = this.time;
    const onPot = this.def.beam && w.y < 1.0 && Math.abs(w.x - this.day.potX) < 0.65;
    this.pointer = { id, sx, sy, wx: w.x, wy: w.y, x0: sx, y0: sy, t0: now, moved: false, lx: w.x, ly: w.y, lt: now, lts: performance.now() / 1000, speed: 0, pot: !!onPot, cupping: false, ax: w.x, ay: w.y };
    if (this.tool === 'water') this.pouring = true;
    if (this.tool === 'shield') this.day.placeShield(w.x < this.day.head.x ? -1 : 1);
  }

  /** `stamp`: the event's own time in ms (touch screens send moves faster than frames are drawn) */
  pointerMove(id: number, sx: number, sy: number, stamp = performance.now()): void {
    const p = this.pointer;
    if (!p || p.id !== id) return;
    const w = this.toWorld(sx, sy);
    // the finger's speed from the events' own clock, smoothed over about 70 ms whatever the touch rate
    const ts = stamp / 1000;
    const dt = Math.min(0.1, Math.max(0.004, ts - p.lts));
    const sp = Math.hypot(w.x - p.lx, w.y - p.ly) / dt;
    p.speed += (sp - p.speed) * (1 - Math.exp(-dt / 0.07));
    p.lx = w.x; p.ly = w.y; p.lt = this.time; p.lts = ts;
    p.wx = w.x; p.wy = w.y; p.sx = sx; p.sy = sy;
    if (Math.hypot(sx - p.x0, sy - p.y0) > 12) p.moved = true;
    if (p.pot) { this.day.dragPot(w.x); return; }
    if (this.tool === 'hand' && !p.cupping && p.moved) this.day.stroke(w.x, w.y, p.speed, dt);
    if (this.tool === 'shield') this.day.placeShield(w.x < this.day.head.x ? -1 : 1);
  }

  pointerUp(id: number): void {
    const p = this.pointer;
    if (!p || p.id !== id) return;
    this.pointer = null;
    if (this.pouring) { this.pouring = false; this.day.pour(null); }
    if (p.cupping) { this.day.cup(0); return; }
    if (!p.moved && this.time - p.t0 < (this.tool === 'water' ? 0.18 : 0.35) && !p.pot && (this.tool === 'hand' || this.tool === 'shield' || this.tool === 'water')) {
      if (this.boopAt(p.sx, p.sy)) return;
      const r = this.day.tap(p.wx, p.wy);
      if (r === 'air') this.vfx.emit('tooFast', this.v3.set(p.wx, p.wy, 0.3));
    }
  }

  /** a critter off the stage, its shadow casters too (they piled up in the shadow pass's list) */
  private dropActor(a: Actor): void {
    this.stage.scene.remove(a.group);
    for (const c of a.group.children) this.stage.look.removeCaster(c);
  }

  /** a tap on Mochi's face boops her nose: she ducks away */
  private boopAt(sx: number, sy: number): boolean {
    for (const th of this.day.threats) {
      if (th.kind !== 'kitten' || th.phase === 'done' || th.landed) continue;
      const a = this.actors.get(th.id);
      if (!a || !a.group.visible) continue;
      const [kx, ky] = this.screenAt(a.group.position.x, a.group.position.y, a.group.position.z);
      if (Math.hypot(sx - kx, sy - ky) < 75) return this.day.boop(th.id);
    }
    return false;
  }

  // ---- the frame -----------------------------------------------------------------------------------

  update(dt: number, time: number): void {
    this.time = time;
    const d = this.day;
    const st = this.stage;
    this.tutorial();
    // a finger held beside her (anywhere on that side, down to the sill and Mochi there; one put down away from her
    // fluff may wobble): cup her on that side; slid over to her other side, the hands follow
    const p = this.pointer;
    if (p && this.tool === 'hand' && !p.pot && this.time - p.t0 > 0.16) {
      const dx = p.wx - d.head.x;
      const away = Math.hypot(p.ax - d.head.x, p.ay - d.head.y) > TUNE.haloR * 1.2 && Math.hypot(dx, p.wy - d.head.y) > TUNE.haloR * 1.1;
      if (!p.cupping && (!p.moved || away) && Math.abs(dx) > 0.45 && p.wy < d.head.y + 1.6) {
        p.cupping = true;
        d.cup(dx < 0 ? -1 : 1);
      } else if (p.cupping && d.hands.side && Math.abs(dx) > 0.45 && (dx < 0 ? -1 : 1) !== d.hands.side) d.cup(dx < 0 ? -1 : 1);
    }
    if (p?.cupping && d.hands.side === 0) p.cupping = false;
    if (p && this.tool === 'water') {
      this.canAt.set(p.wx - 0.25, p.wy + 0.45, 0.5);
    }
    // the sim, at 60 Hz
    if (!this.paused && !this.over) {
      this.acc = Math.min(this.acc + dt, 0.25);
      while (this.acc >= STEP) {
        this.acc -= STEP;
        if (this.pouring && this.pointer && this.time - this.pointer.t0 > 0.18) {
          const tip = this.spout();
          d.pour({ x: tip.x, y: tip.y });
        }
        d.step(STEP);
      }
      // her head as drawn
      const r = st.puff.head(0, this.v3);
      d.head.x = this.v3.x; d.head.y = this.v3.y; d.head.z = this.v3.z; d.head.r = r;
      d.drain(this.ev);
      for (const e of this.ev) this.juice(e);
      this.ev.length = 0;
      if (d.done && !this.dusk) this.startDusk();
      if (this.endless) {
        const evs = this.def.events;
        const last = evs.length ? evs[evs.length - 1].t : 0;
        if (last < d.t + 12) evs.push(...stormEvents(this.endless.world, Math.max(last + 3, d.t + 4), this.endless.seed++));
        if (d.kept < 0.25 && !this.dusk) { this.startDusk(); }
      }
    }
    if (this.dusk) {
      this.ending += dt;
      if (this.ending > 3.2 && !this.over) this.finish();
    }
    this.sync(dt, time);
    this.vfx.update(time);
  }

  private spout(): THREE.Vector3 {
    // the can's spout tip, tilted toward her when pouring
    const a = this.pouring ? -0.55 : 0;
    const c = this.canAt;
    return new THREE.Vector3(c.x + Math.cos(a) * 0.47 - Math.sin(a) * 0.32, c.y + Math.sin(a) * 0.47 + Math.cos(a) * 0.32, c.z);
  }

  private startDusk(): void {
    this.dusk = true;
    this.ending = 0;
    const d = this.day;
    this.hud.clearMarks();
    this.stage.anim.play('yawn');
    this.audio.play('sfx.dusk');
    this.audio.setStems({ calm: 0.7, sparkle: 0, tension: 0, night: 1 }, 2);
    this.audio.stopLoops();
    // the seeds still on her ripen: a sparkle from her head
    const h = d.head;
    this.vfx.emit('sparkles', this.v3.set(h.x, h.y, h.z + 0.3), { color: 0xffe9a0, scale: 1.6, n: 16 });
    if (d.jar.on) d.toggleJar();
    d.cup(0);
  }

  private finish(): void {
    this.over = true;
    const r = this.day.result();
    this.onEnd({ ...r, caught: this.day.caught });
  }

  private sound(id: string, o: { gain?: number; semi?: number; pan?: number; delay?: number } = {}, gap = 0): void {
    if (gap) {
      const last = this.sfxCd.get(id) ?? -9;
      if (this.time - last < gap) return;
      this.sfxCd.set(id, this.time);
    }
    this.audio.play(id, o);
  }

  /** One sim event: what the player sees, hears and feels. */
  private juice(e: SimEvent): void {
    const d = this.day;
    const st = this.stage;
    const at = (x = d.head.x, y = d.head.y, z = d.head.z + 0.3) => this.v3.set(x, y, z);
    const pan = (x: number) => Math.max(-0.8, Math.min(0.8, x / 2.5));
    switch (e.type) {
      case 'seedLost': {
        st.puff.setAttached(0, e.i!, false);
        // the hint only when the finger itself knocked seeds off, and not often
        if (e.cause === 'touch' && this.time - this.quickAt > 8) { this.quickAt = this.time; this.hud.toast('Too quick! Stroke her slowly'); }
        this.sound('sfx.seed.pip', { semi: (Math.random() - 0.3) * 6, pan: pan(e.x!) }, 0.04);
        this.haptics.pulse(6, 110);
        if (!st.anim.busy() && Math.random() < 0.35) st.anim.play('byebye');
        break;
      }
      case 'catch':
        this.vfx.emit('catch', at(e.x, e.y, (e.z ?? 0) + 0.2));
        this.sound('sfx.catch', { semi: Math.min(12, d.caught % 8) });
        this.haptics.pulse(12);
        break;
      case 'seedGone': break;
      case 'pet':
        this.vfx.emit('pet', at(e.x, e.y));
        this.sound('sfx.pet', { semi: Math.random() * 4 }, 0.25);
        if (!st.anim.busy()) st.anim.play('giggle');
        this.sound('vox.hum', {}, 1.2);
        this.haptics.pulse(5, 250);
        break;
      case 'brisk':
        // a little quick: a soft ring of air under the finger, her fluff shivers, nothing is lost
        if (Math.random() < 0.15) this.vfx.emit('tooFast', at(e.x, e.y), { scale: 0.5 });
        break;
      case 'tooFast':
        this.vfx.emit('tooFast', at(e.x, e.y));
        this.sound('sfx.whoosh.small', { gain: 0.6 }, 0.3);
        break;
      case 'giggle':
        st.anim.play('giggle');
        this.vfx.emit('giggle', at());
        this.sound('vox.giggle', {}, 0.5);
        break;
      case 'sneezeAh':
        this.sneezeAh = 2;
        st.anim.play('sneeze');
        this.sound('vox.ah', {});
        this.sound('vox.ah', { delay: 0.9, semi: 2 });
        break;
      case 'sneeze':
        this.vfx.emit('sneeze', at(d.head.x, d.head.y - 0.1));
        this.sound('vox.achoo');
        this.haptics.pulse([30, 30, 60]);
        this.shake(0.12);
        break;
      case 'sneezeSaved':
        st.anim.play('sniffle');
        this.sound('vox.sniffle');
        this.sound('vox.giggle', { delay: 0.6 });
        this.vfx.emit('hearts', at());
        break;
      case 'tissue':
        this.tissueT = 1.4;
        this.sound('sfx.tissue');
        break;
      case 'tissueEarly':
        this.tissueT = 0.8;
        this.sound('sfx.tissue', { gain: 0.6 });
        break;
      case 'hiccup':
        st.anim.play('hiccup');
        this.sound('vox.hic', { semi: Math.random() * 3 });
        this.haptics.pulse(15);
        break;
      case 'cured':
        this.sound('vox.yay');
        this.vfx.emit('hearts', at());
        break;
      case 'startle':
        if (e.kind === 'thunder') { this.sound('sfx.thunder'); this.shake(0.2); this.haptics.pulse([60, 40, 120]); }
        if (e.kind === 'owl') this.sound('sfx.owl');
        if (e.kind === 'fireworks') { this.sound('sfx.firework.bang', { pan: Math.random() - 0.5 }); this.fireworks(); this.shake(0.1); this.haptics.pulse(30); }
        if (e.v) { st.anim.play('startle'); this.sound('vox.eep', { delay: 0.05 }); }
        else st.anim.play('pet');
        break;
      case 'flash':
        this.flashK = 1;
        this.sound('sfx.lightning', { gain: 0.6 });
        break;
      case 'warn': this.onWarn(e); break;
      case 'act': this.onAct(e); break;
      case 'threatEnd': this.onEnd2(e); break;
      case 'pourStart': this.sound('sfx.pour'); break;
      case 'drink': st.anim.play('drink'); this.sound('vox.mmm', {}, 1.5); break;
      case 'sputter': this.sound('vox.sputter', {}, 0.8); if (!st.anim.busy()) st.anim.play('startle'); break;
      case 'puddle': this.hud.toast('Too much water!'); this.sound('sfx.squelch'); break;
      case 'feed': this.vfx.emit('compost', at(d.potX, POT.soil, 0.2)); this.sound('sfx.compost'); st.anim.play('eat'); this.sound('vox.nom', { delay: 0.35 }); break;
      case 'jarOn': this.sound('sfx.jar.down'); this.haptics.pulse(20); this.refreshTray(); break;
      case 'jarOff': this.sound('sfx.jar.up'); this.refreshTray(); break;
      case 'jarKnock': this.sound('sfx.jar.knock'); this.hud.toast('She needs some air!'); break;
      case 'shield': this.sound('sfx.leaf'); break;
      case 'umbrellaOn': this.sound('sfx.umbrella.open'); this.refreshTray(); break;
      case 'umbrellaOff': this.refreshTray(); break;
      case 'umbrellaFlip': this.sound('sfx.umbrella.flip'); this.hud.toast('Whoops! Inside out'); this.refreshTray(); break;
      case 'hatLost': this.sound('sfx.whoosh.small'); this.refreshTray(); break;
      case 'cup': this.sound('sfx.hands'); this.haptics.pulse(10); break;
      case 'handsTired': this.sound('sfx.hands.tired'); this.hud.toast('Your hands are tired'); break;
      case 'shoo': this.sound('sfx.flick', { pan: pan(e.x ?? 0) }); this.vfx.emit('poof', at(e.x, e.y, 0.3), { scale: 0.4 }); this.haptics.pulse(10); this.flee(e.id!); break;
      case 'eaten': this.sound('sfx.munch'); this.vfx.emit('sparkles', at(e.x, e.y, 0.3), { color: 0xffd0d0, scale: 0.3, n: 4 }); break;
      case 'ladybug': this.dot.on = true; this.dot.t = 0; this.dot.target = e.id!; this.sound('sfx.ladybug'); break;
      case 'sing': st.anim.play('sing'); this.sound('vox.sing'); for (let i = 0; i < 6; i++) window.setTimeout(() => this.vfx.emit('note', at(d.head.x + (Math.random() - 0.5), d.head.y + 0.6), { color: [0xff8fb8, 0x7ec4ff, 0xffd84a][i % 3] }), i * 600); break;
      case 'bubbles': this.vfx.emit('bubbles', at(d.head.x - 0.5, d.head.y - 0.4, 0.6), { vx: 0.2 }); this.sound('sfx.bubbles'); break;
      case 'lantern': this.sound(e.v ? 'sfx.lantern.on' : 'sfx.lantern.off'); this.refreshTray(); break;
      case 'blanket': this.sound('sfx.blanket'); this.refreshTray(); break;
      case 'hat': this.sound('sfx.blanket'); this.refreshTray(); break;
      case 'huddle': st.anim.setBase('huddle'); this.sound('vox.eep'); this.refreshTray(); break;
      case 'unhuddle': this.refreshTray(); break;
      case 'windowOpen': this.stage.set && (this.stage.set.open[e.i!] = 1); this.sound('sfx.window.open', { pan: e.i ? 0.6 : -0.6 }); break;
      case 'windowClose': this.stage.set && (this.stage.set.open[e.i!] = 0); this.sound('sfx.window.close', { pan: e.i ? 0.6 : -0.6 }); this.haptics.pulse(12); break;
      case 'doorOpen': this.stage.set && (this.stage.set.open[0] = 1); this.sound('sfx.window.open'); break;
      case 'doorClose': this.stage.set && (this.stage.set.open[0] = 0); this.sound('sfx.window.close'); break;
      case 'sprinklerOff': this.sound('sfx.tap'); this.faucetSpin = 0.8; break;
      case 'boingHop': this.sound('sfx.grasshopper.boing', { pan: (e.side ?? 0) * 0.6, gain: 0.8 }); break;
      case 'boing': this.sound('sfx.bonk'); this.sound('vox.ouch', { delay: 0.05 }); this.vfx.emit('bonk', at(d.head.x + (e.side ?? 0) * 0.6, d.head.y - 0.3)); this.shake(0.12); this.haptics.pulse([20, 30]); st.anim.play('startle'); break;
      case 'wormUp':
        this.sound('sfx.worm.pop');
        this.vfx.emit('sparkles', at(d.potX, 0.85, 0.3), { scale: 0.6 });
        if (!this.metWorm) { this.metWorm = true; this.hud.say('Wiggles the earthworm! She loosens the soil: a treat for her roots.', 4500); }
        window.setTimeout(() => this.sound('vox.hehe'), 900);
        window.setTimeout(() => this.sound('sfx.worm.wiggle'), 1700);
        break;
      case 'curl': this.sound('sfx.hedgehog.curl'); this.vfx.emit('hearts', at(d.potX + 1.2, 0.6, 0.8), { scale: 0.6 }); this.sound('vox.aww', { delay: 0.5 }); break;
      case 'land': this.sound('vox.ooh'); this.vfx.emit('hearts', at()); break;
      case 'bump': this.sound('sfx.bump', {}, 0.3); break;
      case 'birdLand': this.sound(this.def.world === 3 ? 'sfx.goldfinch' : 'sfx.bird.chirp'); break;
      case 'hop': this.sound('sfx.bird.hop', { gain: 0.6 }); break;
      case 'peck': this.sound('sfx.bird.peck'); st.anim.play('startle'); break;
      case 'beeCalled': this.sound('vox.ooh'); break;
      case 'swat': this.sound(e.kind === 'kitten' ? 'sfx.swat' : 'sfx.bonk'); this.vfx.emit('bonk', at(d.head.x + (e.side ?? 0) * 0.6, d.head.y)); this.shake(0.15); this.haptics.pulse([20, 30, 40]); st.anim.play('startle'); break;
      case 'boop': {
        this.sound('vox.kitten.mew', { semi: 4, pan: (e.side ?? 0) * 0.6 });
        this.sound('sfx.blocked', { gain: 0.6 });
        const a = this.actors.get(e.id!);
        if (a) this.vfx.emit('stars', at(a.group.position.x, a.group.position.y + 0.2, a.group.position.z + 0.3), { scale: 0.45 });
        this.haptics.pulse(12);
        break;
      }
      case 'blocked': this.sound('sfx.blocked'); this.vfx.emit('stars', at(d.head.x + (e.side ?? 0) * 0.9, d.head.y), { scale: 0.5 }); break;
      case 'thump': this.sound('sfx.thump'); this.shake(0.15); this.haptics.pulse(40); st.anim.play('startle'); break;
      case 'batted': this.batted = true; this.sound('sfx.flick'); this.vfx.emit('stars', at(e.x, e.y, 0.3), { scale: 0.4 }); break;
      case 'drip': this.sound('sfx.drip'); break;
      case 'dripCaught': this.sound('sfx.catch', { semi: -5 }); break;
      case 'needLow': this.hud.toast({ water: 'She is thirsty!', sun: 'She needs some sun', food: 'She is hungry', joy: 'She feels sad...' }[e.kind as string] ?? ''); this.sound('vox.uhoh'); break;
      case 'dusk': break;
    }
  }

  private onWarn(e: SimEvent): void {
    const k = e.kind!;
    const pan = (e.side ?? 0) * 0.7;
    if (k === 'gust' || k === 'wind' || k === 'swirl' || k === 'draft' || k === 'colddraft') this.sound('sfx.wind.rise', { pan, gain: 0.9 });
    if (k === 'kitten') this.sound('vox.kitten.mew', { pan });
    if (k === 'child') this.sound('vox.child', { pan: 0 });
    if (k === 'vacuum') this.sound('sfx.vacuum.rise', { pan });
    if (k === 'mower') this.sound('sfx.mower.rise', { pan });
    if (k === 'rain' || k === 'downpour') this.sound('sfx.rain.start');
    if (k === 'hail') this.sound('sfx.hail.start');
    if (k === 'acorn' || k === 'snowslide') this.sound('sfx.creak');
    if (k === 'owl') this.sound('sfx.owl', { gain: 0.5 });
    if (k === 'grasshopper') this.sound('sfx.grasshopper.chirp', { pan });
    if (k === 'fireworks') this.sound('sfx.firework.whistle', { pan: Math.random() - 0.5 });
    if (this.day.threats.filter((t) => t.phase !== 'done').length > 0) this.audio.setStems({ tension: 1 }, 1.2);
  }

  private onAct(e: SimEvent): void {
    const k = e.kind!;
    if (k === 'ladyfriend') {
      // Dot flies in to say hello, and away again
      this.dot.on = true; this.dot.t = 0; this.dot.target = -1;
      this.sound('sfx.ladybug');
      this.hud.say(`Hi! I'm Dot. I'll help you look after her. Keep her watered and happy!`, 5000);
      return;
    }
    const pan = (e.side ?? 0) * 0.7;
    if (k === 'gust' || k === 'swirl') { this.sound('sfx.gust', { pan }); this.haptics.pulse(25); }
    if (k === 'butterfly') this.sound('sfx.flutter');
    if (k === 'bee') this.audio.loop('sfx.bee', 0.8);
    if (k === 'fly' || k === 'moths') this.audio.loop('sfx.fly', 0.6);
    if (k === 'bird') this.sound(this.def.world === 3 ? 'sfx.goldfinch' : 'sfx.bird.chirp', { pan });
    if (k === 'frost' || k === 'colddraft') this.sound('vox.brr', { delay: 0.7 });
    if (k === 'hedgehog') {
      this.sound('sfx.hedgehog.snuffle', { pan });
      if (!this.metHedgehog) { this.metHedgehog = true; this.hud.say('Bristle the hedgehog has come to say goodnight.', 4000); }
    }
  }

  private onEnd2(e: SimEvent): void {
    const k = e.kind!;
    if (k === 'bee' && !this.day.threats.some((t) => t.kind === 'bee' && t.phase !== 'done')) this.audio.loop('sfx.bee', 0);
    if ((k === 'fly' || k === 'moths') && !this.day.threats.some((t) => (t.kind === 'fly' || t.kind === 'moths') && t.phase !== 'done')) this.audio.loop('sfx.fly', 0);
    const live = this.day.threats.some((t) => t.phase !== 'done' && !['butterfly', 'bee', 'breeze', 'fog', 'ladyfriend', 'worm', 'hedgehog'].includes(t.kind));
    if (!live) this.audio.setStems({ tension: 0 }, 3);
  }

  private metWorm = false;
  /** the garden tap's wheel turning shut */
  private faucetSpin = 0;
  private tutDone = false;
  private tutPot = 0;
  private batted = false;
  private metHedgehog = false;
  private shakeK = 0;
  private shake(k: number): void {
    if (!this.reducedMotion) this.shakeK = Math.max(this.shakeK, k);
  }

  private fireworks(): void {
    const x = (Math.random() - 0.5) * 4, y = 4 + Math.random() * 1.5, z = -6;
    const col = [0xff8fb8, 0xffd84a, 0x7ec4ff, 0xb79cf2, 0x7fd07a][Math.floor(Math.random() * 5)];
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * 6.283, b = Math.random() * 3.14;
      const v = 1.5 + Math.random();
      this.vfx.put(SHAPE.spark, x, y, z, Math.cos(a) * Math.sin(b) * v, Math.cos(b) * v, Math.sin(a) * Math.sin(b) * v, 1.4, col, 3, 0.12, 1.2);
    }
  }

  private flee(id: number): void {
    const a = this.actors.get(id);
    if (!a) return;
    (a as Actor & { fleeT?: number }).fleeT = 0.001;
  }

  // ---- the visuals -----------------------------------------------------------------------------

  private sync(dt: number, time: number): void {
    const d = this.day;
    const st = this.stage;
    const head = d.head;
    // the light: the Day's clock; night Days stay dark; a dusk push into gold; Storm Watch, a stormy afternoon
    st.clock = this.endless ? 0.55 : this.def.night ? 0.5 : 0.08 + d.clock * 0.88;
    st.night = this.def.night ? 1 : 0;
    const overcast = this.def.weather === 'cloudy' || this.def.weather === 'rain' ? 0.6 : 0;
    const raining = d.threats.some((t) => (t.kind === 'rain' || t.kind === 'downpour' || t.kind === 'hail') && t.phase === 'act');
    st.look.uniforms.uOvercast.value += ((raining ? 0.85 : overcast) - st.look.uniforms.uOvercast.value) * Math.min(1, dt * 1.5);
    this.flashK = Math.max(0, this.flashK - dt * 4);
    st.flash = this.flashK;
    // the wind she feels bends her, the full wind sways the world
    st.wind.set(d.windIn.x, d.windIn.z, Math.hypot(d.wind.x, d.wind.z));
    st.look.uniforms.uWind.value.set(d.wind.x, d.wind.z, 0);
    // Puff: base clip from her mood, her looks from her needs
    const dandy = st.puff.dandy(0);
    if (!this.dusk) {
      const base = ({ idle: 'idle', wilt: 'wilt', sad: 'wilt', sleepy: 'sleep', sing: 'sing', scared: 'scared', safe: 'idle', huddle: 'huddle', bald: 'bald' } as Record<string, string>)[d.mood] ?? 'idle';
      st.anim.setBase(base);
    } else st.anim.setBase(this.def.stage === 'closing' || this.def.night ? 'sleep' : 'proud');
    dandy.x = d.potX;
    dandy.wilt = Math.max(0, (40 - d.water) / 40) * 0.8;
    dandy.pale = this.def.night ? 0 : Math.max(0, (35 - d.sun) / 35) * 0.7;
    if (this.def.stage === 'closing') dandy.open = 1 - Math.max(0, (d.clock - 0.75) / 0.25);
    // the pot slides with her (World 1)
    if (st.pot) st.pot.position.x = d.potX;
    st.wet.value += ((d.water > 70 ? Math.min(1, (d.water - 70) / 30) : 0) - st.wet.value) * Math.min(1, dt);
    // weak seeds droop and tremble (every 0.2 s)
    if (d.n && time - this.lastWeak > 0.2) {
      this.lastWeak = time;
      for (let i = 0; i < d.n; i++) if (d.attached[i]) st.puff.setWeak(0, i, Math.max(0, Math.min(1, (d.stress[i] / d.hold[i] - 0.45) * 1.6)) + (d.hold[i] < 0.35 ? 0.35 : 0));
    }
    // flying seeds
    let k = 0;
    for (const f of d.flyers) {
      if (!f.alive || k >= st.flying.capacity) continue;
      const fade = Math.min(1, (f.life - f.age) / 1.2) * Math.min(1, f.age * 6);
      const tilt = f.vx * 0.35;
      st.flying.set(k++, f.x, f.y, f.z, Math.sin(tilt) + Math.sin(f.age * 2 + f.spin) * 0.15, 1, Math.cos(f.age * 1.7 + f.spin) * 0.15, 1, fade);
    }
    for (; k < st.flying.capacity; k++) st.flying.set(k, 0, 0, 0, 0, 1, 0, 1, 0);
    // the camera shake
    this.shakeK = Math.max(0, this.shakeK - dt * 0.8);
    if (st.set) {
      st.camera.position.copy(st.set.camPos);
      if (this.shakeK > 0) st.camera.position.add(this.v3.set(Math.sin(time * 70) * this.shakeK * 0.3, Math.cos(time * 63) * this.shakeK * 0.2, 0));
      st.camera.lookAt(st.set.camTarget);
    }
    this.syncTools(dt, time);
    this.syncThreats(dt, time);
    this.syncWeather(dt, time);
    this.hud.update(d);
  }

  private ease(cur: number, want: number, dt: number, rate = 6): number {
    return cur + (want - cur) * Math.min(1, dt * rate);
  }

  private syncTools(dt: number, time: number): void {
    const d = this.day;
    const P = this.props;
    const head = d.head;
    // hands: cupping on a side, sliding in from that edge
    this.handsK = this.ease(this.handsK, d.hands.side ? 1 : 0, dt, 9);
    if (d.hands.side) this.handsSide = d.hands.side;
    const s = this.handsSide;
    const tremble = d.hands.tired ? Math.sin(time * 40) * 0.02 : 0;
    // two mittens in a "( )" round her on that side, fingers pointing in at her head, sleeves out to the edge
    for (const [key, dy, ang] of [['mittenA', 0.45, 2.05], ['mittenB', -0.4, 1.1]] as const) {
      const a = P[key];
      a.group.visible = this.handsK > 0.02;
      const x = head.x + s * (0.98 + (1 - this.handsK) * 2.2);
      a.group.position.set(x + tremble, head.y + dy, 0.2);
      a.group.rotation.set(0, s * 0.35, s * ang);
      a.group.scale.setScalar(0.9);
    }
    // the watering can
    const can = P.can;
    can.group.visible = this.tool === 'water';
    if (can.group.visible) {
      if (!this.pointer) this.canAt.lerp(this.v3.set(head.x + 1.1, head.y - 0.1, 0.5), Math.min(1, dt * 4));
      can.group.position.copy(this.canAt);
      can.group.rotation.set(0, 0, this.ease(can.group.rotation.z, this.pouring ? -0.55 : 0, dt, 10));
      if (this.pouring && Math.random() < 0.9) {
        const tip = this.spout();
        this.vfx.emit('water', tip, { vx: -0.3 });
        if (tip.y < POT.height + 0.3 || Math.random() < 0.15) this.vfx.emit('splash', this.v3.set(tip.x, POT.soil, 0.1), { scale: 0.5 });
      }
    }
    // the jar comes down from above
    this.jarY = this.ease(this.jarY, d.jar.on ? 0 : 6, dt, d.jar.on ? 7 : 4);
    this.jar.visible = this.jarY < 5.9;
    this.jar.position.set(d.potX, POT.height - 0.02 + this.jarY, 0);
    this.jarFog.value = d.jar.fog * 0.6;
    // the leaf shield stands on its side
    this.shieldK = this.ease(this.shieldK, d.shield.side ? 1 : 0, dt, 8);
    const lf = P.leafshield;
    lf.group.visible = this.shieldK > 0.02;
    if (d.shield.side) lf.group.userData.side = d.shield.side;
    const ls = lf.group.userData.side ?? 1;
    lf.group.position.set(d.potX + ls * (1.1 + (1 - this.shieldK) * 2), 1.35, 0.15);
    lf.group.rotation.set(0, ls * 1.25, Math.sin(time * 2) * 0.03 - ls * 0.08 + d.wind.x * 0.05);
    lf.group.scale.setScalar(1.15);
    // the umbrella opens over her head
    this.umbrellaK = this.ease(this.umbrellaK, d.umbrella.on ? 1 : 0, dt, 10);
    const um = P.umbrella;
    um.group.visible = this.umbrellaK > 0.02;
    um.group.position.set(head.x, head.y + 0.95, 0.1);
    um.group.scale.set(1.55 * this.umbrellaK, 1.55 * (0.4 + 0.6 * this.umbrellaK), 1.55 * this.umbrellaK);
    um.group.rotation.set(0.15, 0, d.wind.x * 0.25 + Math.sin(time * 3) * 0.02);
    // hat, scarf (the blanket), lantern
    P.hat.group.visible = d.hat;
    P.hat.group.position.set(head.x, head.y + head.r * 0.75, 0.02);
    P.hat.group.rotation.set(-0.25, 0, 0.12);
    P.hat.group.scale.setScalar(0.85);
    P.scarf.group.visible = d.blanket;
    P.scarf.group.position.set(head.x, head.y - head.r * 0.85, 0.08);
    P.scarf.group.scale.setScalar(1.6);
    P.lantern.group.visible = d.lantern || (!!this.def.night && this.def.tools.includes('lantern'));
    P.lantern.group.position.set(d.potX + 0.95, 0, 0.6);
    P.lantern.parts.glow.visible = d.lantern;
    // the tissue at her nose
    this.tissueT = Math.max(0, this.tissueT - dt);
    P.tissue.group.visible = this.tissueT > 0;
    P.tissue.group.position.set(head.x + 0.05, head.y - head.r * 0.35, head.z + head.r * 1.1 + 0.05);
    // the bee's flower (World 2+)
    P.flower.group.visible = this.def.events.some((e) => e.kind === 'bee') && this.def.stage === 'puff';
    P.flower.group.position.set(FLOWER_X, 0, 0.35);
    // the sprinkler's garden tap: there while it sprays, glowing to say "turn me off"
    const spraying = d.threats.some((t) => t.kind === 'sprinkler' && t.phase !== 'done');
    P.faucet.group.visible = spraying || this.def.events.some((e) => e.kind === 'sprinkler');
    P.faucet.group.position.set(TAP_X, 0, 0.45);
    if (P.faucet.parts.wheel) P.faucet.parts.wheel.rotation.z += dt * (spraying ? 0 : 6) * (this.faucetSpin > 0 ? 1 : 0);
    this.faucetSpin = Math.max(0, this.faucetSpin - dt);
    if (spraying && d.sprinklerOn && Math.random() < dt * 3) this.vfx.put(SHAPE.ring, TAP_X, 0.55, 0.5, 0, 0, 0, 0.8, 0x7ec4ff, 1.4, 0.35);
    // Dot flies to the aphid she was sent for, munches it, and flies home
    const dot = this.dot;
    const da = P.dot;
    if (dot.on) {
      dot.t += dt;
      const th = d.threats.find((t) => t.id === dot.target);
      if (th && th.phase !== 'done') { dot.tx = th.x; dot.ty = th.y + 0.06; }
      else if (dot.target < 0 && dot.t < 4.5) { dot.tx = this.day.head.x - 0.75 + Math.sin(time * 1.5) * 0.15; dot.ty = this.day.head.y + 0.55 + Math.sin(time * 2.3) * 0.1; }
      else if (dot.t > 0.3) { dot.tx = -3.5; dot.ty = 4.5; if (dot.x < -3.2) dot.on = false; }
      dot.x += (dot.tx - dot.x) * Math.min(1, dt * 3.5);
      dot.y += (dot.ty - dot.y) * Math.min(1, dt * 3.5);
      da.group.visible = true;
      da.group.position.set(dot.x, dot.y + Math.sin(time * 9) * 0.02, 0.25);
      da.group.rotation.set(0, Math.atan2(dot.tx - dot.x, 0.3), 0);
      const flap = Math.sin(time * 60) * 0.8;
      da.parts.wingL.rotation.z = flap; da.parts.wingR.rotation.z = -flap;
      da.group.scale.setScalar(1.2);
    } else {
      da.group.visible = false;
      dot.x = -3.5; dot.y = 4.5;
    }
  }

  private syncThreats(dt: number, time: number): void {
    const d = this.day;
    const head = d.head;
    const seen = new Set<number>();
    for (const th of d.threats) {
      seen.add(th.id);
      const kind = th.kind === 'bird' && this.def.world === 3 ? 'goldfinch' : ACTOR_OF[th.kind];
      // markers for what is coming
      const markOn = th.phase === 'warn' && th.t >= 0 && th.warn > 0.3 && th.kind !== 'sneeze';
      this.hud.mark(th.id, th.kind, th.side, th.kind === 'kitten' || th.kind === 'bird' ? 0.62 : this.screenY(head.x, head.y), th.phase === 'warn' ? th.t / th.warn : 1, markOn);
      // wind streaks gather on the side the air comes from
      if ((th.kind === 'gust' || th.kind === 'wind' || th.kind === 'draft' || th.kind === 'colddraft' || th.kind === 'vacuum' || th.kind === 'mower') && th.t >= 0) {
        const from = th.kind === 'vacuum' ? -th.side : th.side;
        if (th.phase === 'warn' && Math.random() < dt * 10) this.streak(from * 2.6, head.y + (Math.random() - 0.5) * 2, -from * 0.8, 0.5);
        if (th.phase === 'act' && Math.random() < dt * 22) this.streak(from * 2.8, head.y + (Math.random() - 0.5) * 2.6, -from * (3 + Math.random() * 2), 1);
      }
      if (th.kind === 'swirl' && th.phase === 'act' && Math.random() < dt * 20) {
        const a = Math.random() * 6.283;
        this.vfx.put(SHAPE.streak, head.x + Math.cos(a) * 1.4, head.y + Math.sin(a) * 1.1, 0.4, -Math.sin(a) * 3, Math.cos(a) * 2.4, 0, 0.5, 0xffffff, 1.15, 0.13);
      }
      if (th.kind === 'mower' && th.phase === 'act' && Math.random() < dt * 25) this.vfx.emit('leaves', this.v3.set(th.side * 2.5, 0.3, 0.3), { vx: -th.side * 3, vy: 1.5, n: 2, color: 0x7cc84e });
      if (th.kind === 'pollen' && th.phase === 'act' && Math.random() < dt * 8) this.vfx.emit('pollen', this.v3.set(th.x, head.y + 0.2, 0.3), { vx: -th.side * 0.5 });
      if (th.kind === 'frost' && th.phase === 'act' && Math.random() < dt * 4 * d.frost) this.vfx.emit('frost', this.v3.set(head.x, head.y, 0.2));
      if (th.kind === 'static' && th.phase === 'act' && Math.random() < dt * 6) this.vfx.put(SHAPE.spark, head.x + (Math.random() - 0.5) * 1.4, head.y + (Math.random() - 0.5) * 1.4, 0.4, 0, 0, 0, 0.25, 0xc8e4ff, 3, 0.12);
      if (th.kind === 'acorn' && th.phase === 'warn' && th.t >= 0 && Math.random() < dt * 8) this.vfx.put(SHAPE.ring, th.x, head.y + 0.8, 0.2, 0, 0, 0, 0.3, 0x403040, 0.6, 0.4 + th.t / th.warn * 0.4);
      if (th.kind === 'sneeze' && th.phase === 'warn' && th.t > 0 && Math.random() < dt * 3) this.vfx.emit('pollen', this.v3.set(head.x, head.y - 0.1, 0.5));
      if (th.kind === 'drips' && th.phase === 'act' && th.s > 0.7 && Math.random() < dt * 6) this.vfx.put(SHAPE.drop, head.x, head.y + 2.4, 0.2, 0, -0.5, 0, 0.6, 0xbfe6ff, 1.4, 0.05, 9);
      if (!kind) continue;
      // critters
      let a = this.actors.get(th.id);
      if (!a && th.t >= 0 && (th.phase === 'act' || th.kind === 'kitten' || th.kind === 'child' || th.kind === 'owl' || th.kind === 'acorn' || th.kind === 'grasshopper')) {
        a = makeActor(this.stage.look, kind);
        this.stage.scene.add(a.group);
        this.actors.set(th.id, a);
      }
      if (!a) continue;
      this.poseActor(a as Actor & { fleeT?: number }, th, dt, time);
    }
    for (const [id, a] of this.actors) {
      if (!seen.has(id) || ((a as Actor & { gone?: boolean }).gone)) {
        this.dropActor(a);
        this.actors.delete(id);
      }
    }
  }

  private streak(x: number, y: number, vx: number, glow: number): void {
    this.vfx.put(SHAPE.streak, x, y, 0.5 + Math.random() * 0.6, vx, (Math.random() - 0.5) * 0.3, 0, 0.9, 0xffffff, 1.1 * glow, 0.1 + Math.random() * 0.06);
    if (Math.random() < 0.15) this.vfx.emit('leaves', this.v3.set(x, y, 0.4), { vx: vx * 0.8, n: 1, color: this.def.world === 4 ? 0xe0903a : 0xffffff });
  }

  private poseActor(a: Actor & { fleeT?: number; gone?: boolean }, th: Threat, dt: number, time: number): void {
    const d = this.day;
    const g = a.group;
    const head = d.head;
    g.visible = true;
    const flap = (rate: number, amp: number) => {
      if (a.parts.wingL) { a.parts.wingL.rotation.z = Math.sin(time * rate) * amp; a.parts.wingR.rotation.z = -Math.sin(time * rate) * amp; }
    };
    if (a.fleeT !== undefined) {
      // shooed: tumble away off the screen
      a.fleeT += dt;
      g.position.x += th.side * dt * 4 + (g.position.x > head.x ? 1 : -1) * dt * 3;
      g.position.y += dt * 2.5;
      g.rotation.z += dt * 8;
      flap(50, 0.9);
      if (a.fleeT > 1.2) a.gone = true;
      return;
    }
    const face = (tx: number) => { g.rotation.y = Math.atan2(tx - g.position.x, 0.6); };
    switch (th.kind) {
      case 'aphids': case 'ants':
        g.position.set(th.x, th.y, 0.1 + (th.landed ? 0.28 : 0.06));
        g.rotation.set(th.landed ? 0 : -1.4, 0, 0);
        g.scale.setScalar(1.3 + Math.sin(time * 18 + th.id) * 0.04);
        break;
      case 'fly': case 'moths':
        g.position.set(th.x, th.y, 0.35);
        face(head.x);
        flap(th.landed ? 8 : 70, th.landed ? 0.2 : 0.9);
        break;
      case 'butterfly':
        g.position.set(th.x, th.y, 0.4);
        face(head.x);
        g.rotation.x = 0.4;
        flap(th.landed ? 2.5 : 12, th.landed ? 0.6 : 1.1);
        g.scale.setScalar(1.2);
        break;
      case 'bee':
        g.position.set(th.x, th.y + Math.sin(time * 6) * 0.03, 0.4);
        face(head.x);
        flap(80, 0.7);
        g.scale.setScalar(1.25);
        break;
      case 'bird': {
        const pecking = th.y > 0.5;
        g.position.set(th.x + (pecking ? 0 : 0), pecking ? th.y - 0.35 : 0.0, 0.25);
        g.rotation.set(pecking ? 0.4 + Math.max(0, Math.sin(time * 14)) * 0.4 : Math.sin(time * 3) * 0.05, -th.side * 1.2, 0);
        g.position.y += Math.max(0, Math.sin(th.next * 4)) * 0.05;
        flap(4, 0.1);
        g.scale.setScalar(1);
        break;
      }
      case 'kitten': {
        // Mochi stands up in front of the sill (owner, 2026-11-29: not up through the wood): her head comes up over its
        // front edge and a paw goes onto the edge; the swat reaches out on her arm, one piece from shoulder to paw, to
        // Puff's fluff, or pats the mittens (the shield, the jar) when they are up on her side
        const s = th.side;
        const x = d.potX + s * 1.0;
        const warn = th.phase === 'warn';
        const rise = warn ? Math.min(1, th.t / 0.5) : 1;
        const swat = th.phase === 'act' ? (th.t < 0.2 ? s01(th.t / 0.2) : 1 - s01((th.t - 0.35) / 0.45)) : 0;
        // up from below the tray until her chin rests on the edge as the camera sees it (y 0.62 at z 1.95)
        let y = -1.3 + (1 - (1 - rise) ** 3) * 1.92 + Math.sin(time * 5) * 0.02 + swat * 0.2;
        if (th.phase === 'done') y -= th.t * 2.4;
        g.position.set(x, y, KITTEN_Z);
        g.rotation.set(0, -s * 0.5, Math.sin(time * 3) * 0.08);
        g.scale.setScalar(0.9);
        g.updateMatrixWorld();
        // the paw: up onto the edge, a wiggle before the swat, then out (in an arc) to her fluff or the mitten
        const onEdge = warn ? s01((th.t - 0.25) / 0.35) : th.phase === 'act' ? 1 : Math.max(0, 1 - th.t * 4);
        const wiggle = warn && th.t > th.warn - 0.5 ? Math.abs(Math.sin((th.t - (th.warn - 0.5)) * 14)) * 0.08 : 0;
        KP.set(x - s * (0.3 + 0.15 * onEdge), y - 0.3 + (0.08 - (y - 0.3)) * onEdge + wiggle, KITTEN_Z + 0.15 + (1.45 - KITTEN_Z - 0.15) * onEdge);
        if (swat > 0) {
          const block = th.saved || (!th.landed && (d.hands.side === s || d.shield.side === s || d.jar.on));
          if (block) KT.set(head.x + s * 1.08, head.y - 0.45, 0.4);
          else KT.set(head.x + s * 0.45, head.y - 0.3, head.z + 0.35);
          KP.lerp(KT, swat);
          KP.y += Math.sin(swat * Math.PI) * 0.25;
        }
        const paw = a.parts.paw, arm = a.parts.arm;
        g.worldToLocal(KP);
        paw.position.copy(KP);
        paw.rotation.set(-swat * 1.1, 0, 0);
        // the arm from her shoulder to the paw
        KS.set(-s * 0.18, -0.42, 0.08);
        KT.subVectors(KP, KS);
        const len = Math.max(0.05, KT.length());
        arm.position.copy(KS);
        arm.quaternion.setFromUnitVectors(UPV, KT.multiplyScalar(1 / len));
        arm.scale.set(1, len, 1);
        if (th.phase === 'done' && th.t > 0.8) a.gone = true;
        break;
      }
      case 'child': {
        const k = th.phase === 'warn' ? Math.min(1, th.t / th.warn) : th.phase === 'act' ? 1 : Math.max(0, 1 - th.t * 2);
        g.position.set(head.x + 0.5 - (1 - k) * 0.2, head.y - 2.6 + k * 1.7, 1.2);
        g.rotation.set(-0.4, 0, 0.2);
        if (th.saved) g.position.x += th.t * 2;
        break;
      }
      case 'ball': {
        const x = th.phase === 'warn' ? th.side * (3 - (th.t / th.warn) * 1.9) : th.side * (1.1 + th.t * 2);
        g.position.set(d.potX + x, 0, 0.5);
        g.rotation.z = -x * 2;
        break;
      }
      case 'acorn': {
        const fall = th.phase === 'warn' ? 0 : th.t;
        g.visible = th.phase !== 'warn' && !th.saved;
        g.position.set(th.x, head.y + 0.9 - fall * 3 + (th.phase === 'done' ? -th.t * 2 : 0), 0.3);
        break;
      }
      case 'grasshopper': {
        // sits chirping at the side, then three big hops to her pot (back legs kick on each)
        const sitting = th.phase === 'warn';
        g.position.set(sitting ? d.potX + th.side * 1.6 : th.x, sitting ? 0.02 + Math.abs(Math.sin(time * 18)) * 0.01 : th.y, 0.55);
        const u = (Math.max(0, th.t) % 0.9) / 0.9;
        const flying = th.phase === 'act' && th.t < 2.7;
        g.rotation.set(flying ? -0.5 + u : 0, -th.side * 1.1, 0);
        const kick = flying ? Math.max(0, 1 - u * 3) : 0;
        if (a.parts.legL) { a.parts.legL.rotation.x = -0.15 + kick * 1.3; a.parts.legR.rotation.x = -0.15 + kick * 1.3; }
        g.scale.setScalar(1.7);
        break;
      }
      case 'worm': {
        // up out of the soil beside her stem: a wiggle, a sway, back down
        const up = th.phase === 'act' ? Math.min(1, th.t / 0.6) * Math.min(1, Math.max(0, 7 - th.t) / 0.6) : 0;
        g.position.set(th.x, 0.6, 0.2);
        g.scale.setScalar(1.7);
        for (let k = 0; k < 6; k++) {
          const seg = a.parts['s' + k];
          if (!seg) continue;
          seg.position.set(Math.sin(time * 5 - k * 0.8) * 0.035 * (k / 5) * up, k * 0.065 * up, 0);
        }
        g.rotation.set(0, Math.sin(time * 1.3) * 0.4, Math.sin(time * 2.6) * 0.12 * up);
        g.visible = up > 0.02;
        break;
      }
      case 'hedgehog': {
        // trundles in, sniffs, curls into a spiky ball for a moment, trundles off
        const curl = th.t > 4 && th.t < 5.6 ? Math.sin(((th.t - 4) / 1.6) * Math.PI) : 0;
        const moving = th.t < 3 || th.t > 7.5;
        g.position.set(th.x, moving ? Math.abs(Math.sin(time * 9)) * 0.02 : 0, 0.75);
        g.rotation.set(curl * 0.7, -th.side * (moving ? 1.35 : 0.35) + (moving ? 0 : Math.sin(time * 4) * 0.15), 0);
        g.scale.set(1.5, 1.5 * (1 - curl * 0.25), 1.5 * (1 - curl * 0.12));
        break;
      }
      case 'owl': {
        g.position.set(th.side * 2.2, 3.4, -2);
        g.scale.setScalar(th.phase === 'done' ? Math.max(0, 1 - th.t * 2) : 1);
        break;
      }
      default:
        g.position.set(th.x, th.y, 0.4);
        face(head.x);
        g.scale.setScalar(1.1);
    }
    if (th.phase === 'done' && th.kind !== 'kitten' && a.fleeT === undefined) {
      // left on its own: off it goes
      a.fleeT = 0.001;
    }
  }

  private syncWeather(dt: number, time: number): void {
    const d = this.day;
    void time;
    this.weatherT += dt;
    let rain = 0, hail = 0;
    for (const th of d.threats) {
      if (th.phase !== 'act') continue;
      if (th.kind === 'rain') rain = Math.max(rain, th.power);
      if (th.kind === 'downpour') rain = Math.max(rain, 1.5);
      if (th.kind === 'sprinkler') rain = Math.max(rain, Math.max(0, Math.cos(th.t * 1.4)) ** 4 * 0.6);
      if (th.kind === 'hail') hail = 1;
    }
    const head = d.head;
    if (rain > 0) {
      this.audio.loop('sfx.rain.bed', 0.4 + rain * 0.4);
      const n = Math.floor(rain * 60 * dt + Math.random());
      for (let i = 0; i < n; i++) {
        const x = (Math.random() - 0.5) * 5.5, z = (Math.random() - 0.3) * 2.5;
        const roof = d.umbrella.on && Math.abs(x - head.x) < 0.95 && z > -0.5 && z < 0.9;
        const vy = -9 - Math.random() * 3;
        this.vfx.put(SHAPE.drop, x + d.wind.x * 0.3, 4.6, z, d.wind.x * 1.5, vy, 0, roof ? 0.32 : 0.55, 0xd8ecff, 1.2, 0.025, 0);
        if (!roof && Math.random() < 0.3) this.vfx.emit('splash', this.v3.set(x + d.wind.x * 0.6, 0.02, z), { scale: 0.25 });
      }
    } else this.audio.loop('sfx.rain.bed', 0);
    if (hail > 0) {
      const n = Math.floor(25 * dt + Math.random());
      for (let i = 0; i < n; i++) {
        const x = (Math.random() - 0.5) * 5;
        this.vfx.put(SHAPE.crumb, x, 4.6, (Math.random() - 0.3) * 2, d.wind.x, -7, 0, 0.8, 0xf4faff, 1.4, 0.07, 9, 3);
      }
    }
    // sunbeam Days: golden motes dance in the patch of sun on the sill, so you can see where to drag her
    if (this.def.beam && Math.random() < dt * 14) {
      const bx = 1.25 - 2.5 * d.clock;
      this.vfx.put(SHAPE.glow, bx + (Math.random() - 0.5) * 0.9, 0.05 + Math.random() * 0.6, (Math.random() - 0.2) * 0.9, 0.02, 0.35 + Math.random() * 0.3, 0, 2.6, 0xffe08a, 2.4, 0.05 + Math.random() * 0.04);
    }
    // snow outside (World 5) and the world's specks
    if (this.def.world === 5 && Math.random() < dt * 6) this.vfx.put(SHAPE.flake, (Math.random() - 0.5) * 8, 5, -4 - Math.random() * 4, 0.2, -0.6, 0, 6, 0xffffff, 1.2, 0.06 + Math.random() * 0.05);
    if (this.def.world === 1 && Math.random() < dt * 2) this.vfx.put(SHAPE.glow, (Math.random() - 0.5) * 3, 1 + Math.random() * 3, (Math.random() - 0.5) * 1.5, 0.05, -0.02, 0, 7, 0xfff0c8, 1.6, 0.03);
    if (this.def.night && Math.random() < dt * 1.5) this.vfx.put(SHAPE.glow, (Math.random() - 0.5) * 5, 0.5 + Math.random() * 2.5, (Math.random() - 0.5) * 2, 0, 0.05, 0, 5, 0xd8ff80, 2.2, 0.05);
  }

  /** The wish: she breathes in, then her whole puff bursts into the sky. */
  wishBlow(): number {
    const st = this.stage;
    st.anim.play('wish');
    this.audio.play('vox.ooh');
    this.audio.setStems({ calm: 1, sparkle: 1, tension: 0, night: 0 }, 0.5);
    const d = this.day;
    window.setTimeout(() => {
      const n = d.blowAll();
      for (let i = 0; i < d.n; i++) st.puff.setAttached(0, i, false);
      this.vfx.emit('sparkles', this.v3.set(d.head.x, d.head.y, d.head.z + 0.3), { color: 0xfff0b0, scale: 2.2, n: 30 });
      this.vfx.emit('hearts', this.v3.set(d.head.x, d.head.y + 0.4, d.head.z + 0.3));
      this.audio.play('sfx.gust');
      this.audio.play('sfx.end.3', { delay: 0.2 });
      this.audio.play('vox.yay', { delay: 0.9 });
      this.haptics.pulse([30, 40, 30, 40, 60]);
      void n;
    }, 1500);
    d.out.length = 0;
    return d.attachedCount();
  }

  pause(on: boolean): void {
    this.paused = on;
    if (on) this.hud.point(null);
    if (on) { this.day.pour(null); this.pouring = false; this.pointer = null; this.day.cup(0); }
  }

  dispose(): void {
    const st = this.stage;
    st.scene.remove(this.vfx.object3d);
    this.vfx.dispose();
    for (const a of this.actors.values()) this.dropActor(a);
    for (const a of Object.values(this.props)) st.scene.remove(a.group);
    st.scene.remove(this.jar);
    this.jar.geometry.dispose();
    (this.jar.material as THREE.Material).dispose();
    for (let k = 0; k < st.flying.capacity; k++) st.flying.set(k, 0, 0, 0, 0, 1, 0, 1, 0);
    if (st.set) st.set.open = st.set.open.map(() => 0);
    st.wind.set(0, 0, 0);
    this.hud.hide();
    this.audio.stopLoops();
  }
}

/** what Dot points at on each teaching Day (the tutorial) */
const POINT: Record<string, string> = {
  '1-01': 'tool:water', '1-02': 'pot', '1-03': 'head', '1-04': 'bug', '1-05': 'camera', '1-06': 'window', '1-07': 'flyer', '1-08': 'side', '1-09': 'side',
  '1-10': 'tool:tissue', '1-11': 'tool:ladybug', '1-14': 'tool:jar', '2-08': 'tool:shield', '2-09': 'tool:umbrella', '3-05': 'tool:huddle',
  '3-06': 'tool:song', '3-09': 'tool:bubbles', '3-11': 'tool:hat', '4-05': 'acorn', '4-06': 'tool:lantern', '5-04': 'tool:blanket',
};

/** which actor a threat shows as */
const ACTOR_OF: Partial<Record<string, string>> = {
  aphids: 'aphid', ants: 'ant', fly: 'fly', moths: 'moth', butterfly: 'butterfly', bee: 'bee', bird: 'bird', kitten: 'kitten',
  grasshopper: 'grasshopper', worm: 'worm', hedgehog: 'hedgehog',
  child: 'childhand', ball: 'ball', mouse: 'mouse', frog: 'frog', squirrel: 'squirrel', snail: 'snail', caterpillar: 'caterpillar', acorn: 'acorn', owl: 'owl',
};
