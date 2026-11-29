/**
 * One Day, simulated (TECH.md section 4): wind, Puff's fragile seeds, her four needs, the tools, the threats and the
 * score. Pure and seeded: no clock, no Math.random, no three.js. The game feeds it the player's actions and draws its
 * state; the bot (bot.ts) and the tests play it with no screen at all.
 *
 * Space: Puff's pot at x = potX on the floor (y = 0), her head at `head` (the stage keeps it where it is drawn).
 * Left is -x. A threat's `side` is where it comes from (-1 left, 1 right).
 */
import { seedLayout } from './layout.ts';
import { rng } from './rng.ts';

export type ToolId = 'hand' | 'water' | 'food' | 'jar' | 'shield' | 'umbrella' | 'tissue' | 'ladybug' | 'song' | 'bubbles' | 'lantern' | 'blanket' | 'hat';
export type StageId = 'sprout' | 'bud' | 'bloom' | 'closing' | 'puff' | 'wish';
export type EventKind =
  | 'breeze' | 'gust' | 'swirl' | 'wind' | 'draft' | 'rain' | 'downpour' | 'hail' | 'thunder' | 'sneeze' | 'pollen' | 'hiccups'
  | 'aphids' | 'ants' | 'bee' | 'butterfly' | 'caterpillar' | 'snail' | 'bird' | 'kitten' | 'child' | 'ball' | 'vacuum'
  | 'mower' | 'sprinkler' | 'heat' | 'frost' | 'acorn' | 'leaf' | 'owl' | 'fog' | 'squirrel' | 'frog' | 'colddraft' | 'drips'
  | 'snowslide' | 'mouse' | 'moths' | 'fireworks' | 'static' | 'fly' | 'ladyfriend' | 'grasshopper' | 'worm' | 'hedgehog';
export type TaskKind = 'water' | 'pet' | 'feed' | 'catch' | 'giggle' | 'butterfly' | 'bee' | 'noJar' | 'needs' | 'window' | 'tissue' | 'shoo' | 'sun' | 'calm' | 'noBird' | 'sing' | 'keep' | 'photo';

export interface EventDef { t: number; kind: EventKind; side?: number; power?: number; dur?: number; n?: number }
export interface TaskDef { kind: TaskKind; n?: number }
export interface DayDef {
  id: string; world: number; n: number; name: string; story: string; tip?: string;
  stage: StageId; seconds: number; seeds: number; seed: number;
  drain: { water: number; sun: number; food: number; joy: number };
  start?: { water?: number; sun?: number; food?: number; joy?: number };
  tools: ToolId[]; events: EventDef[]; tasks: TaskDef[];
  /** fluff kept for 1, 2, 3 stars */
  lines: [number, number, number];
  /** the sunbeam moves along the sill (World 1): drag the pot to follow it */
  beam?: boolean;
  /** the Day happens in the dark (night halves of Worlds 4 and 5) */
  night?: boolean;
  weather?: 'clear' | 'cloudy' | 'rain' | 'snow' | 'fog';
  /** sun drains water this much faster (heatwave Days) */
  heat?: number;
  boss?: boolean;
  /** compost tea uses */
  feeds?: number;
  /** gentle mode (Settings): warnings come sooner */
  gentle?: boolean;
  /** the Daily Dew's twist, shown on its card */
  twist?: string;
}

export interface SimEvent { type: string; i?: number; kind?: string; side?: number; x?: number; y?: number; z?: number; v?: number; id?: number; cause?: string }

export interface Flyer { i: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; alive: boolean; spin: number }

export interface Threat {
  id: number; kind: EventKind; side: number; power: number; dur: number; n: number;
  phase: 'warn' | 'act' | 'done';
  /** seconds in the current phase */
  t: number;
  warn: number;
  x: number; y: number; z: number;
  /** progress (climbing aphids, hopping bird) */
  s: number;
  /** a timer for the next tick of whatever it does */
  next: number;
  /** comforted / saved / distracted */
  saved: boolean;
  /** hits left (pecks, hiccups) */
  left: number;
  landed: boolean;
}

/** Tuning (bot-checked, TECH.md 4.7). */
export const TUNE = {
  // finger speeds in world units a second (her fluff is about 1.3 across; on a phone a unit is about 2 cm):
  gentle: 3.5,          // below this a stroke is a pet (an ordinary slow stroke; owner, 2026-11-29: 1.7 said 'Gently!' all the time)
  rough: 6.0,           // above this seeds fly; in between the fluff only shivers (a warning)
  kWind: 0.5,           // stress of a full-power gust on an exposed seed (times |wind|^1.3)
  kShake: 1.05,
  kTouch: 0.32,
  over: 0.06,           // seconds a seed's stress must stay above its hold
  haloR: 0.78,
  handsDrain: 0.11, handsRegen: 0.22,
  jarStuffy: 4,         // seconds under the jar before she gets stuffy
  jarMax: 12,
  catchR: 0.46,         // a drifting seed is a moving target: a fingertip's width round it
  shooR: 0.4,
  pour: 22,             // water per second from the can
};

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** the top of her soil (POT.soil in sets.ts) */
const POT_SOIL = 0.66;
/** where the bee's flower stands and the sprinkler's garden tap is: on screen on a phone in portrait (they were at
 *  1.9 and 2.0, past the right edge, where no one could tap them) */
export const FLOWER_X = 1.25;
export const TAP_X = -1.3;
const smooth = (v: number) => { const k = clamp(v, 0, 1); return k * k * (3 - 2 * k); };

export class Day {
  readonly def: DayDef;
  readonly r: () => number;
  t = 0;
  done = false;
  /** Puff's head (world), as drawn */
  head = { x: 0, y: 1.8, z: 0, r: 0.33 };
  potX = 0;
  water: number; sun: number; food: number; joy: number;
  private needSum = 0;
  private needT = 0;
  // seeds
  readonly n: number;
  readonly dir: Float32Array;
  readonly hold: Float32Array;
  readonly attached: Uint8Array;
  /** this step's stress on each seed (the stage trembles the ones near their hold) */
  readonly stress: Float32Array;
  private overT: Float32Array;
  lost = 0;
  caught = 0;
  flyers: Flyer[] = [];
  // the air
  wind = { x: 0, z: 0 };
  /** the wind as it reaches her after shields */
  windIn = { x: 0, z: 0 };
  breeze = 0.12;
  // protection
  hands = { side: 0, stamina: 1, tired: false };
  jar = { on: false, t: 0, fog: 0 };
  shield = { side: 0 };
  umbrella = { on: false, cool: 0 };
  blanket = false;
  hat = false;
  lantern = false;
  huddle = { t: 0, cool: 0 };
  singing = 0;
  // pouring: the can's spout this step (null: not pouring)
  pourAt: { x: number; y: number } | null = null;
  windows = [0, 0];
  doorOpen = 0;
  sprinklerOn = false;
  frost = 0;
  wetFluff = 0;
  // mood
  fright = 0;
  shake = 0;
  petT = 0;
  giggleCd = 0;
  /** the sim's view of what Puff is doing, for the animator */
  mood: string = 'idle';
  // threats
  threats: Threat[] = [];
  private nextId = 1;
  private evIdx = 0;
  private toolUses: Partial<Record<ToolId, number>> = {};
  feedsLeft: number;
  counts: Record<string, number> = {};
  /** events since the last drain */
  out: SimEvent[] = [];
  private touch = { x: 0, y: 0, k: 0 };
  private lastTap = { x: 0, y: 0, t: -9 };

  constructor(def: DayDef) {
    this.def = def;
    this.r = rng(def.seed);
    const s = def.start ?? {};
    this.water = s.water ?? 78;
    this.sun = s.sun ?? 75;
    this.food = s.food ?? 80;
    this.joy = s.joy ?? 80;
    this.feedsLeft = def.feeds ?? 3;
    const puffy = def.stage === 'puff' || def.stage === 'wish';
    this.n = puffy ? def.seeds : 0;
    this.dir = new Float32Array(this.n * 3);
    this.hold = new Float32Array(this.n);
    this.attached = new Uint8Array(this.n).fill(1);
    this.stress = new Float32Array(this.n);
    this.overT = new Float32Array(this.n);
    if (this.n) this.dir.set(seedLayout(this.n).dir);
    for (let i = 0; i < this.n; i++) {
      const u = this.r();
      // about 8% weak seeds, the rest from firm to strong
      this.hold[i] = u < 0.08 ? 0.15 + this.r() * 0.2 : 0.45 + Math.pow(this.r(), 0.8) * 0.55;
    }
  }

  /** The seed directions as drawn (puff.ts seedLayout), copied in by the game; the sim's own layout otherwise. */
  setDirs(d: Float32Array): void {
    this.dir.set(d.subarray(0, this.n * 3));
  }

  get clock(): number {
    return clamp(this.t / this.def.seconds, 0, 1);
  }
  get kept(): number {
    return this.n ? this.attachedCount() / this.n : 1;
  }
  attachedCount(): number {
    let k = 0;
    for (let i = 0; i < this.n; i++) k += this.attached[i];
    return k;
  }
  has(tool: ToolId): boolean {
    return tool === 'hand' || this.def.tools.includes(tool);
  }
  count(k: string, v = 1): void {
    this.counts[k] = (this.counts[k] ?? 0) + v;
  }
  private emit(e: SimEvent): void {
    this.out.push(e);
  }

  // ---- the player's actions --------------------------------------------------------------------

  /** A finger moving at (x, y) in Puff's plane at `speed` world units a second, for `dt` seconds. */
  stroke(x: number, y: number, speed: number, dt = 1 / 60): void {
    const d = Math.hypot(x - this.head.x, y - this.head.y);
    if (d > TUNE.haloR * 1.2 || this.jar.on) return;
    if (this.hasThreat('static', 'act')) {
      this.touch = { x, y, k: Math.max(this.touch.k, 1.4) };
      return;
    }
    if (speed <= TUNE.gentle) {
      this.petT += dt;
      if (this.petT > 0.35) {
        this.petT = 0;
        this.joy = clamp(this.joy + 3, 0, 100);
        this.fright = Math.max(0, this.fright - 0.25);
        this.count('pet');
        this.emit({ type: 'pet', x, y });
        // comfort counts against a coming boom or bang
        for (const th of this.threats) if ((th.kind === 'thunder' || th.kind === 'owl' || th.kind === 'fireworks') && th.phase === 'warn') th.saved = true;
      }
    } else if (speed <= TUNE.rough) {
      // a little quick: the fluff shivers under the finger, nothing lets go (the player feels the line coming)
      this.emit({ type: 'brisk', x, y, v: speed });
    } else {
      this.touch = { x, y, k: Math.max(this.touch.k, (speed - TUNE.rough) * 0.9) };
      this.emit({ type: 'tooFast', x, y, v: speed });
    }
  }

  /** A tap at (x, y): catch a seed, shoo a critter, close a window... or a puff of air near her head. */
  tap(x: number, y: number): string {
    // a double tap: a clap (birds)
    const clap = this.t - this.lastTap.t < 0.45 && Math.hypot(x - this.lastTap.x, y - this.lastTap.y) < 0.8;
    this.lastTap = { x, y, t: this.t };
    // flying seeds first
    let best = -1, bd = TUNE.catchR;
    for (let k = 0; k < this.flyers.length; k++) {
      const f = this.flyers[k];
      if (!f.alive) continue;
      const d = Math.hypot(f.x - x, f.y - y);
      if (d < bd) { bd = d; best = k; }
    }
    if (best >= 0) {
      const f = this.flyers[best];
      f.alive = false;
      this.caught++;
      this.count('catch');
      this.joy = clamp(this.joy + 2, 0, 100);
      this.emit({ type: 'catch', i: f.i, x: f.x, y: f.y, z: f.z });
      return 'catch';
    }
    // critters
    for (const th of this.threats) {
      if (th.phase === 'done' || !this.shooable(th)) continue;
      const r = th.kind === 'bird' ? 0.5 : th.kind === 'kitten' ? 0.7 : th.kind === 'grasshopper' ? 0.5 : TUNE.shooR;
      if (Math.hypot(th.x - x, th.y - y) < r || (th.kind === 'bird' && clap && Math.abs(th.x - x) < 1.2)) {
        this.shoo(th);
        this.airPuff(x, y, 0.5);
        return 'shoo';
      }
    }
    // the open window, the door, the sprinkler's tap
    for (let k = 0; k < 2; k++) {
      const wx = k === 0 ? -1.45 : 1.45;
      if (this.windows[k] > 0.3 && Math.abs(x - wx) < 0.45 && y > 0.4 && y < 3.6) {
        this.windows[k] = 0;
        this.count('window');
        this.emit({ type: 'windowClose', i: k });
        for (const th of this.threats) if (th.kind === 'draft' && (th.side < 0 ? 0 : 1) === k && th.phase !== 'done') this.end(th);
        return 'window';
      }
    }
    if (this.doorOpen > 0.3 && x > 1.2 && y < 3) {
      this.doorOpen = 0;
      this.count('window');
      this.emit({ type: 'doorClose' });
      for (const th of this.threats) if (th.kind === 'colddraft' && th.phase !== 'done') this.end(th);
      return 'door';
    }
    if (this.sprinklerOn && Math.abs(x - TAP_X) < 0.45 && y < 1.2) {
      this.sprinklerOn = false;
      this.emit({ type: 'sprinklerOff' });
      for (const th of this.threats) if (th.kind === 'sprinkler' && th.phase !== 'done') this.end(th);
      return 'tap';
    }
    // a falling acorn's shadow
    for (const th of this.threats) {
      if (th.kind === 'acorn' && th.phase === 'warn' && Math.abs(th.x - x) < 0.6 && y > this.head.y) {
        th.saved = true;
        this.end(th);
        this.emit({ type: 'batted', id: th.id, x: th.x, y: th.y });
        return 'bat';
      }
      if (th.kind === 'drips' && th.phase === 'act' && Math.abs(x - this.head.x) < 0.5 && y > this.head.y + 0.4) {
        th.s = 0;
        this.emit({ type: 'dripCaught' });
        return 'drip';
      }
    }
    // the flower that calls the bee
    if (Math.abs(x - FLOWER_X) < 0.45 && y < 1.2) {
      for (const th of this.threats) if (th.kind === 'bee' && th.phase === 'act' && !th.saved) {
        th.saved = true;
        this.count('bee');
        this.emit({ type: 'beeCalled', id: th.id });
        return 'flower';
      }
    }
    // nothing there: a tap near her head is a puff of air
    this.airPuff(x, y, 0.55);
    return 'air';
  }

  private airPuff(x: number, y: number, k: number): void {
    const d = Math.hypot(x - this.head.x, y - this.head.y);
    if (d < TUNE.haloR * 1.1 && !this.jar.on) this.touch = { x, y, k: Math.max(this.touch.k, k) };
  }

  private shooable(th: Threat): boolean {
    switch (th.kind) {
      case 'aphids': case 'ants': case 'fly': case 'caterpillar': case 'snail': case 'mouse': case 'squirrel': case 'moths':
        return th.phase === 'act';
      case 'grasshopper': return th.phase === 'act' && th.t < 2.7;
      case 'bird': return th.phase === 'act';
      case 'bee': case 'butterfly': return th.phase === 'act';
      default: return false;
    }
  }

  private shoo(th: Threat): void {
    if (th.kind === 'butterfly' || th.kind === 'bee') {
      this.joy = clamp(this.joy - 8, 0, 100);
      this.count('shooFriend');
    } else this.count('shoo');
    this.emit({ type: 'shoo', id: th.id, kind: th.kind, x: th.x, y: th.y });
    this.end(th);
  }

  /** The camera (PLAN.md section 10, "take a photo of X"): a photo counts while a butterfly sits on her head. */
  photo(): boolean {
    const ok = this.threats.some((t) => t.kind === 'butterfly' && t.phase === 'act' && t.t > 3 && t.t < 9);
    if (ok) this.count('photo');
    return ok;
  }

  /** A tap on Mochi herself (a boop on the nose) before her paw lands: she ducks back down. */
  boop(id: number): boolean {
    const th = this.threats.find((t) => t.id === id);
    if (!th || th.kind !== 'kitten' || th.phase === 'done' || th.landed) return false;
    th.saved = true;
    this.count('boop');
    this.emit({ type: 'boop', id, kind: 'kitten', side: th.side });
    this.end(th);
    return true;
  }

  /** Cup her in two hands on one side (-1, 1), or 0 to let go. */
  cup(side: number): void {
    if (side !== 0 && this.hands.stamina < 0.12) return;
    if (side !== this.hands.side) this.emit({ type: side ? 'cup' : 'uncup', side });
    this.hands.side = side;
  }

  /** The watering can's spout at (x, y), pouring; call every step while pouring, `null` when not. */
  pour(at: { x: number; y: number } | null): void {
    if (at && !this.pourAt) this.emit({ type: 'pourStart' });
    if (!at && this.pourAt) {
      this.emit({ type: 'pourEnd' });
      if (this.counts.pourT && this.counts.pourT > 0.6) this.count('water');
      this.counts.pourT = 0;
    }
    this.pourAt = at;
  }

  feed(): boolean {
    if (this.feedsLeft <= 0) return false;
    this.feedsLeft--;
    this.food = clamp(this.food + 38, 0, 100);
    this.joy = clamp(this.joy + 6, 0, 100);
    this.count('feed');
    this.emit({ type: 'feed' });
    return true;
  }

  toggleJar(): void {
    this.jar.on = !this.jar.on;
    this.jar.t = 0;
    if (this.jar.on) this.count('jar');
    this.emit({ type: this.jar.on ? 'jarOn' : 'jarOff' });
  }

  placeShield(side: number): void {
    this.shield.side = side;
    this.emit({ type: 'shield', side });
  }

  toggleUmbrella(): void {
    if (!this.umbrella.on && this.umbrella.cool > 0) return;
    this.umbrella.on = !this.umbrella.on;
    this.emit({ type: this.umbrella.on ? 'umbrellaOn' : 'umbrellaOff' });
  }

  /** The tissue: saves a sneeze in its last moments. */
  tissue(): boolean {
    for (const th of this.threats) {
      if (th.kind === 'sneeze' && th.phase === 'warn' && th.t > th.warn - 1.3) {
        th.saved = true;
        this.count('tissue');
        this.emit({ type: 'tissue', id: th.id });
        return true;
      }
    }
    this.emit({ type: 'tissueEarly' });
    return false;
  }

  ladybug(): boolean {
    for (const th of this.threats) {
      if ((th.kind === 'aphids' || th.kind === 'ants') && th.phase === 'act' && !th.saved) {
        th.saved = true;
        th.next = 1.1;
        this.emit({ type: 'ladybug', id: th.id, x: th.x, y: th.y });
        return true;
      }
    }
    return false;
  }

  sing(): void {
    this.singing = 6;
    this.fright = 0;
    this.count('song');
    if (this.clock > 0.8) this.count('sing');
    for (const th of this.threats) if ((th.kind === 'thunder' || th.kind === 'owl' || th.kind === 'fireworks') && th.phase === 'warn') th.saved = true;
    this.emit({ type: 'sing' });
  }

  bubbles(): void {
    this.count('bubbles');
    this.emit({ type: 'bubbles' });
    for (const th of this.threats) {
      if (th.phase === 'done') continue;
      if (th.kind === 'kitten' || th.kind === 'child' || th.kind === 'squirrel' || th.kind === 'mouse') { th.saved = true; if (th.phase === 'act' || th.kind !== 'kitten') this.end(th); }
      if (th.kind === 'bird' || th.kind === 'bee') { this.emit({ type: 'shoo', id: th.id, kind: th.kind, x: th.x, y: th.y }); this.end(th); }
    }
  }

  toggle(what: 'lantern' | 'blanket' | 'hat'): void {
    this[what] = !this[what];
    this.emit({ type: what, v: this[what] ? 1 : 0 });
  }

  doHuddle(): boolean {
    if (this.huddle.cool > 0 || this.huddle.t > 0) return false;
    this.huddle.t = 4;
    this.huddle.cool = 10;
    this.emit({ type: 'huddle' });
    return true;
  }

  dragPot(x: number): void {
    this.potX = clamp(x, -1.3, 1.3);
  }

  // ---- the step --------------------------------------------------------------------------------

  /** Advance the Day by dt seconds (the game steps it at 60 Hz). */
  step(dt: number): void {
    if (this.done) return;
    this.t += dt;
    const d = this.def;
    // the Day's script
    while (this.evIdx < d.events.length && d.events[this.evIdx].t <= this.t) this.spawn(d.events[this.evIdx++]);
    // the air: a breeze, then every gust, wind, swirl and draft
    const breezeK = this.def.weather === 'fog' ? 0.5 : 1;
    let wx = Math.sin(this.t * 0.37 + 1.3) * this.breeze * breezeK + Math.sin(this.t * 1.13) * 0.04;
    let wz = Math.sin(this.t * 0.29) * 0.05;
    for (const th of this.threats) {
      if (th.phase !== 'act') continue;
      const a = this.airOf(th);
      wx += a.x;
      wz += a.z;
    }
    this.wind.x = wx;
    this.wind.z = wz;
    // shields: each blocks the wind coming from its side
    const from = wx > 0 ? -1 : 1;
    let block = 0;
    if (this.hands.side === from) block = Math.max(block, 0.9);
    if (this.shield.side === from) block = Math.max(block, 0.85);
    if (this.jar.on) block = 1;
    let bz = this.jar.on ? 1 : this.hands.side ? 0.6 : 0;
    this.windIn.x = wx * (1 - block);
    this.windIn.z = wz * (1 - bz);
    const wmag = Math.hypot(this.windIn.x, this.windIn.z);
    // umbrella flips in a strong wind
    if (this.umbrella.on && Math.hypot(wx, wz) > 0.82 && block < 0.8) {
      this.umbrella.on = false;
      this.umbrella.cool = 3;
      this.emit({ type: 'umbrellaFlip' });
    }
    this.umbrella.cool = Math.max(0, this.umbrella.cool - dt);
    // the hat flies off in a strong wind
    if (this.hat && wmag > 0.85) {
      this.hat = false;
      this.emit({ type: 'hatLost' });
    }
    // hands tire
    if (this.hands.side) {
      this.hands.stamina = Math.max(0, this.hands.stamina - TUNE.handsDrain * dt);
      this.joy = clamp(this.joy + 0.8 * dt, 0, 100);
      if (this.hands.stamina < 0.2 && !this.hands.tired) { this.hands.tired = true; this.emit({ type: 'handsTired' }); }
      if (this.hands.stamina <= 0) this.cup(0);
    } else {
      this.hands.stamina = Math.min(1, this.hands.stamina + TUNE.handsRegen * dt);
      if (this.hands.stamina > 0.4) this.hands.tired = false;
    }
    // the jar
    if (this.jar.on) {
      this.jar.t += dt;
      this.jar.fog = Math.min(1, this.jar.fog + dt * 0.12);
      if (this.jar.t > TUNE.jarStuffy) this.joy = clamp(this.joy - 3 * dt, 0, 100);
      if (this.jar.t > TUNE.jarMax && (this.jar.t - dt) <= TUNE.jarMax) this.emit({ type: 'jarKnock' });
      if (this.jar.t > TUNE.jarMax + 3) this.toggleJar();
    } else this.jar.fog = Math.max(0, this.jar.fog - dt * 0.3);
    // huddle
    if (this.huddle.t > 0) {
      this.huddle.t = Math.max(0, this.huddle.t - dt);
      this.joy = clamp(this.joy - 2 * dt, 0, 100);
      if (this.huddle.t === 0) this.emit({ type: 'unhuddle' });
    }
    this.huddle.cool = Math.max(0, this.huddle.cool - dt);
    this.singing = Math.max(0, this.singing - dt);
    // needs
    this.needs(dt);
    // threats
    for (const th of this.threats) if (th.phase !== 'done') this.threatStep(th, dt);
    this.threats = this.threats.filter((th) => th.phase !== 'done' || th.t < 1.5);
    for (const th of this.threats) if (th.phase === 'done') th.t += dt;
    // Puff's own shakes: fright, low joy
    // a fright makes her sad too (PLAN.md section 5: Joy drains when scared), unless someone comforts her
    if (this.fright > 0.15) this.joy = clamp(this.joy - this.fright * 10 * dt, 0, 100);
    this.fright = Math.max(0, this.fright - dt * 0.5);
    if (this.joy < 35) this.shake = Math.max(this.shake, 0.1 * (1 - this.joy / 35) + 0.02);
    if (this.fright > 0.3) this.shake = Math.max(this.shake, this.fright * 0.2);
    // seeds
    if (this.n) this.seeds(dt, wmag);
    this.shake = Math.max(0, this.shake - dt * 3);
    this.touch.k = 0;
    this.giggleCd = Math.max(0, this.giggleCd - dt);
    // the average of the needs (sun not at night)
    this.needSum += ((this.water + this.food + this.joy + (d.night ? this.joy : this.sun)) / 4) * dt;
    this.needT += dt;
    this.moodOf();
    if (this.t >= d.seconds) {
      this.done = true;
      this.emit({ type: 'dusk' });
    }
  }

  private needs(dt: number): void {
    const d = this.def;
    const day = d.night ? 0 : Math.pow(Math.sin(Math.PI * clamp(this.clock * 0.96 + 0.02, 0, 1)), 0.6);
    const cloud = d.weather === 'cloudy' ? 0.55 : d.weather === 'rain' ? 0.35 : d.weather === 'fog' ? 0.5 : d.weather === 'snow' ? 0.6 : 1;
    let light = day * cloud;
    if (d.beam) {
      const beamX = 1.25 - 2.5 * this.clock; // the light patch through the window moves right to left as the sun crosses
      light *= smooth((0.8 - Math.abs(this.potX - beamX)) / 0.45) * 0.9 + 0.1;
    }
    if (this.jar.on) light *= 0.25;
    if (this.umbrella.on) light *= 0.45;
    if (this.blanket) light *= 0.2;
    if (this.hat) light *= 0.65;
    if (this.huddle.t > 0) light *= 0.3;
    const heat = d.heat ?? 1;
    // sun: fills in the light, drains in the shade; heatwave: too much sun wilts her
    if (!d.night) {
      const target = light * 100;
      const rate = target > this.sun ? 9 : 3.2 * d.drain.sun;
      this.sun = clamp(this.sun + Math.sign(target - this.sun) * Math.min(Math.abs(target - this.sun), rate * dt), 0, 100);
    }
    // water: drains (faster in the sun and the heat); pours and rain fill it
    this.water -= d.drain.water * (0.6 + 0.6 * light) * heat * dt;
    if (this.pourAt) {
      this.counts.pourT = (this.counts.pourT ?? 0) + dt;
      const onHead = this.pourAt.y > this.head.y - this.head.r * 1.4 && Math.abs(this.pourAt.x - this.head.x) < TUNE.haloR;
      if (onHead) {
        // on her head: heavy drops knock seeds, and she sputters
        if (this.n && this.r() < dt * 14) this.hitSeed(0.75, 0.3);
        if (this.r() < dt * 2) this.emit({ type: 'sputter' });
        this.water += TUNE.pour * 0.3 * dt;
      } else if (Math.abs(this.pourAt.x - this.potX) < 0.75 && !this.jar.on) {
        this.water += TUNE.pour * dt;
        if (this.water > 70 && this.r() < dt * 1.5) this.emit({ type: 'drink' });
        // a sip cures hiccups
        for (const th of this.threats) if (th.kind === 'hiccups' && th.phase === 'act') { this.end(th); this.emit({ type: 'cured' }); }
      }
    }
    if (this.water > 100) {
      this.counts.soggy = (this.counts.soggy ?? 0) + dt;
      if (this.counts.soggy > 2.5) {
        this.joy = clamp(this.joy - 4 * dt, 0, 100);
        if ((this.counts.soggy - dt) <= 2.5) this.emit({ type: 'puddle' });
      }
    } else this.counts.soggy = 0;
    this.water = clamp(this.water, 0, 108);
    this.food = clamp(this.food - d.drain.food * dt, 0, 100);
    // joy drifts toward how she feels overall
    const want = 55 + 0.45 * ((Math.min(this.water, 100) + this.food + (d.night ? 80 : this.sun)) / 3 - 50) + (this.lantern && d.night ? 10 : 0) + (this.singing > 0 ? 15 : 0);
    this.joy = clamp(this.joy + (want - this.joy) * 0.04 * d.drain.joy * dt, 0, 100);
    if (this.frost > 0) this.joy = clamp(this.joy - this.frost * 2 * dt, 0, 100);
    // warnings for the HUD and her voice
    for (const [k, v] of [['water', this.water], ['sun', d.night ? 100 : this.sun], ['food', this.food], ['joy', this.joy]] as const) {
      const low = v < 25;
      const key = 'low_' + k;
      if (low && !this.counts[key]) { this.counts[key] = 1; this.emit({ type: 'needLow', kind: k }); }
      if (!low && v > 35 && this.counts[key]) this.counts[key] = 0;
    }
    if (this.sun > 50) this.count('sunT', dt);
  }

  /** How fragile she is right now (PLAN.md section 6). */
  moodMul(): number {
    let m = 1;
    if (this.water < 40) m += ((40 - this.water) / 40) * 0.6;
    if (this.food < 30) m += ((30 - this.food) / 30) * 0.3;
    if (this.joy < 35) m += ((35 - this.joy) / 35) * 0.4;
    if (!this.def.night && this.sun < 25) m += 0.2;
    if (this.joy > 75 && this.water > 50) m *= 0.85;
    if (this.frost > 0.3) m *= 1 + this.frost;
    m = Math.min(m, 1.5);
    if (this.huddle.t > 0) m *= 0.3;
    return m;
  }

  private seeds(dt: number, wmag: number): void {
    const mm = this.moodMul();
    const wx = this.windIn.x, wz = this.windIn.z;
    const wl = Math.max(1e-6, Math.hypot(wx, wz));
    const ux = wx / wl, uz = wz / wl;
    const windS = Math.pow(wmag, 1.3) * TUNE.kWind;
    const shakeS = this.shake * TUNE.kShake;
    const hx = this.head.x, hy = this.head.y;
    for (let i = 0; i < this.n; i++) {
      if (!this.attached[i]) { this.stress[i] = 0; continue; }
      const dx = this.dir[i * 3], dy = this.dir[i * 3 + 1], dz = this.dir[i * 3 + 2];
      // seeds on the downwind side and at the silhouette catch the most
      const down = dx * ux + dz * uz;
      const exposure = 0.75 + 0.25 * Math.max(0, down) + 0.15 * (1 - Math.abs(down)) * (1 - Math.abs(dy));
      let s = windS * exposure;
      s += shakeS * (0.55 + 0.45 * ((i * 0.618) % 1));
      if (this.touch.k > 0) {
        const tx = hx + dx * TUNE.haloR * 0.85, ty = hy + dy * TUNE.haloR * 0.85;
        const td = Math.hypot(tx - this.touch.x, ty - this.touch.y);
        if (td < 0.42) s += this.touch.k * TUNE.kTouch * (1 - td / 0.42);
      }
      s *= mm;
      this.stress[i] = s;
      if (s > this.hold[i]) {
        this.overT[i] += dt;
        if (this.overT[i] > TUNE.over + ((i * 0.37) % 1) * 0.05) this.detach(i, this.touch.k > 0 ? 'touch' : wmag > 0.3 ? 'wind' : 'shake');
      } else this.overT[i] = Math.max(0, this.overT[i] - dt);
    }
    // the flying ones drift on the wind (the full wind, not the shielded one)
    for (const f of this.flyers) {
      if (!f.alive) continue;
      f.age += dt;
      const lift = 0.2 + 0.1 * Math.sin(f.age * 2 + f.spin);
      // a parachute: it drifts with the wind but floats (at most 0.8 a second sideways), so a player has 2 to 5 s to catch it
      const drift = Math.max(-0.8, Math.min(0.8, this.wind.x * 1.1));
      f.vx += (drift - f.vx) * 1.6 * dt + Math.sin(f.age * 3.1 + f.spin * 5) * 0.25 * dt;
      f.vy += (lift - f.vy) * 1.5 * dt;
      f.vz += (this.wind.z * 1.5 - f.vz) * 1.2 * dt;
      f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
      if (f.age > f.life || Math.abs(f.x) > 4.5 || f.y > 7) {
        f.alive = false;
        this.emit({ type: 'seedGone', i: f.i });
      }
    }
  }

  /** The wish: every seed lets go at once and rises. */
  blowAll(): number {
    let n = 0;
    for (let i = 0; i < this.n; i++) {
      if (!this.attached[i]) continue;
      this.detach(i, 'wish');
      const f = this.flyers[this.flyers.length - 1];
      for (const g of this.flyers) if (g.i === i && g.alive) { g.vy = 1.6 + this.r() * 1.6; g.vx = this.dir[i * 3] * 1.4 + (this.r() - 0.5); g.life = 3.5 + this.r() * 1.5; }
      void f;
      n++;
    }
    this.joy = 100;
    return n;
  }

  /** Let seed i go: it becomes a flyer. */
  detach(i: number, cause: string): void {
    if (!this.attached[i]) return;
    this.attached[i] = 0;
    this.overT[i] = 0;
    this.lost++;
    const dx = this.dir[i * 3], dy = this.dir[i * 3 + 1], dz = this.dir[i * 3 + 2];
    const R = TUNE.haloR * 0.9;
    const f: Flyer = {
      i, x: this.head.x + dx * R, y: this.head.y + dy * R, z: this.head.z + dz * R,
      vx: dx * 0.5 + this.windIn.x * 0.7, vy: dy * 0.4 + 0.3, vz: dz * 0.4,
      age: 0, life: 4.5 + this.r() * 2.5, alive: true, spin: this.r() * 6.28,
    };
    const slot = this.flyers.findIndex((g) => !g.alive);
    if (slot >= 0) this.flyers[slot] = f;
    else this.flyers.push(f);
    this.joy = clamp(this.joy - 0.35, 0, 100);
    this.emit({ type: 'seedLost', i, cause, x: f.x, y: f.y, z: f.z });
  }

  /** A hit on her head (a drop, a hailstone, a beak): one seed and its neighbours, stress `k`; `top` biases to the top. */
  private hitSeed(k: number, top: number): void {
    if (!this.n) return;
    // pick an attached seed, biased upward
    let best = -1, bs = -9;
    for (let tries = 0; tries < 6; tries++) {
      const i = Math.floor(this.r() * this.n);
      if (!this.attached[i]) continue;
      const sc = this.dir[i * 3 + 1] * top + this.r();
      if (sc > bs) { bs = sc; best = i; }
    }
    if (best < 0) return;
    const mm = this.moodMul();
    const bx = this.dir[best * 3], by = this.dir[best * 3 + 1], bz = this.dir[best * 3 + 2];
    for (let i = 0; i < this.n; i++) {
      if (!this.attached[i]) continue;
      const dot = this.dir[i * 3] * bx + this.dir[i * 3 + 1] * by + this.dir[i * 3 + 2] * bz;
      if (dot < 0.93) continue;
      const s = k * mm * (dot > 0.99 ? 1 : 0.6);
      if (s > this.hold[i]) this.detach(i, 'hit');
    }
  }

  /** A blow from one direction (side x, front z): the seeds facing it feel up to `k`. */
  private burst(sx: number, sz: number, k: number, cause: string): void {
    const mm = this.moodMul();
    for (let i = 0; i < this.n; i++) {
      if (!this.attached[i]) continue;
      const face = this.dir[i * 3] * sx + this.dir[i * 3 + 2] * sz;
      if (face < 0.1) continue;
      const s = k * mm * (0.45 + 0.55 * face) * (0.8 + 0.4 * ((i * 0.618) % 1));
      if (s > this.hold[i]) this.detach(i, cause);
    }
  }

  /** Pluck one seed (a beak): it goes whatever its hold. */
  private pluck(): void {
    for (let tries = 0; tries < 20; tries++) {
      const i = Math.floor(this.r() * this.n);
      if (this.attached[i]) { this.detach(i, 'peck'); return; }
    }
  }

  private moodOf(): void {
    let m = 'idle';
    if (this.water < 25 || (this.def.heat && this.sun > 92)) m = 'wilt';
    if (this.joy < 30) m = 'sad';
    if (this.def.night && this.clock > 0.1) m = this.lantern ? 'idle' : 'sleepy';
    if (this.singing > 0) m = 'sing';
    if (this.fright > 0.4) m = 'scared';
    if (this.hands.side || this.jar.on) m = m === 'scared' ? 'scared' : 'safe';
    if (this.huddle.t > 0) m = 'huddle';
    if (this.n && this.kept < 0.4) m = m === 'idle' ? 'bald' : m;
    this.mood = m;
  }

  // ---- threats ---------------------------------------------------------------------------------

  private warnTime(base: number): number {
    const g = this.def.gentle ? 1.3 : 1;
    return (this.def.weather === 'fog' || this.threats.some((t) => t.kind === 'fog' && t.phase === 'act') ? base * 0.65 : base) * g;
  }

  spawn(e: EventDef): void {
    const n = e.n ?? 1;
    if (e.kind === 'aphids' || e.kind === 'ants') {
      for (let k = 0; k < n; k++) this.spawnOne({ ...e, n: 1, t: e.t + k * 1.6, side: e.side ?? (this.r() < 0.5 ? -1 : 1) }, k * 1.6);
      return;
    }
    this.spawnOne(e, 0);
  }

  private spawnOne(e: EventDef, delay: number): void {
    const side = e.side ?? (this.r() < 0.5 ? -1 : 1);
    const kind = e.kind;
    const warn: Record<string, number> = {
      gust: 1.5, swirl: 1.6, wind: 1.4, draft: 1.3, rain: 2, downpour: 2, hail: 1.8, thunder: 1.6 + this.r(), sneeze: 2.0,
      kitten: 1.8, child: 2.1, ball: 1.3, vacuum: 2.2, mower: 2.4, acorn: 1.6, snowslide: 2.0, owl: 1.4, fireworks: 1.3, colddraft: 1.3,
      grasshopper: 1.3,
    };
    const th: Threat = {
      id: this.nextId++, kind, side, power: e.power ?? 1, dur: e.dur ?? 1, n: e.n ?? 1,
      phase: 'warn', t: -delay, warn: this.warnTime(warn[kind] ?? 0.01),
      x: side * 3, y: 1.8, z: 0, s: 0, next: 0, saved: false, left: e.n ?? 1, landed: false,
    };
    this.threats.push(th);
  }

  private hasThreat(kind: EventKind, phase?: 'warn' | 'act'): boolean {
    return this.threats.some((t) => t.kind === kind && (phase ? t.phase === phase : t.phase !== 'done'));
  }

  private end(th: Threat): void {
    if (th.phase === 'done') return;
    th.phase = 'done';
    th.t = 0;
    if (th.kind === 'draft') this.windows[th.side < 0 ? 0 : 1] = 0;
    this.emit({ type: 'threatEnd', id: th.id, kind: th.kind, side: th.side });
  }

  /** The air a threat pushes this step. */
  private airOf(th: Threat): { x: number; z: number } {
    const t = th.t;
    switch (th.kind) {
      case 'gust': {
        const p = smooth(t / 0.25) * (1 - smooth((t - 0.25 - th.dur) / 0.55));
        return { x: -th.side * th.power * p, z: 0.15 * th.power * p };
      }
      case 'wind': case 'draft': case 'colddraft': {
        const p = smooth(t / 0.6) * (0.85 + 0.15 * Math.sin(t * 2.3));
        return { x: -th.side * th.power * p, z: 0.1 * p };
      }
      case 'swirl': {
        const p = smooth(t / 0.4) * (1 - smooth((t - th.dur) / 0.6));
        const a = t * 3.2;
        return { x: Math.cos(a) * th.power * p, z: Math.sin(a) * th.power * p * 0.8 };
      }
      case 'vacuum': {
        // it passes: the suction grows as it comes near, pulling toward it
        const k = Math.sin(Math.PI * clamp(t / th.dur, 0, 1));
        return { x: th.side * th.power * k * k, z: 0.2 * k };
      }
      case 'mower': {
        const k = Math.sin(Math.PI * clamp(t / th.dur, 0, 1));
        return { x: -th.side * th.power * 0.8 * k * k, z: 0.1 * k };
      }
      case 'child': {
        // the breath, from the front
        if (th.saved) return { x: 0, z: 0 };
        const p = smooth(t / 0.2) * (1 - smooth((t - 0.6) / 0.4));
        return { x: 0, z: -th.power * p * 1.1 };
      }
      default: return { x: 0, z: 0 };
    }
  }

  private threatStep(th: Threat, dt: number): void {
    th.t += dt;
    if (th.t < 0) return;
    const covered = this.jar.on;
    const handsOn = (side: number) => this.hands.side === side;
    const shielded = (side: number) => this.hands.side === side || this.shield.side === side || this.jar.on;
    if (th.phase === 'warn') {
      if (th.t === dt || th.t - dt <= 0) this.onWarn(th);
      // Mochi up at the sill: hands (or the shield, or the jar) on her side at any moment once she is up, and she pats
      // them instead of Puff, at once (owner, 2026-11-29: only hands up at the very frame of the swat counted)
      if (th.kind === 'kitten' && th.t > 0.3 && shielded(th.side)) th.saved = true;
      if (th.t >= th.warn || (th.kind === 'kitten' && th.saved && th.t > 0.7)) { th.phase = 'act'; th.t = 0; this.onAct(th); }
      return;
    }
    // act
    const H = this.head;
    switch (th.kind) {
      case 'gust': case 'swirl':
        if (th.t > th.dur + 1) this.end(th);
        break;
      case 'wind': case 'draft': case 'colddraft':
        if (th.kind === 'colddraft' && !this.blanket) this.frost = Math.min(1, this.frost + dt * 0.08);
        if (th.t > th.dur) this.end(th);
        break;
      case 'vacuum': case 'mower':
        if (th.kind === 'mower' && th.t > th.dur * 0.3 && th.t < th.dur * 0.7 && !covered && !shielded(th.side) && this.r() < dt * 3) this.hitSeed(0.6, 0);
        if (th.t > th.dur) this.end(th);
        break;
      case 'rain': case 'downpour': case 'hail': case 'sprinkler': {
        const hail = th.kind === 'hail';
        const pow = th.kind === 'downpour' ? 1.4 : th.power;
        let spray = 1;
        if (th.kind === 'sprinkler') {
          spray = Math.max(0, Math.cos(th.t * 1.4)) ** 4;
          if (!this.sprinklerOn) { this.end(th); break; }
        }
        const roof = this.umbrella.on || covered;
        if (!roof) {
          const rate = Math.min(4, (hail ? 2 : 3.5) * pow) * spray * (this.hat ? 0.6 : 1) * (this.hands.side ? 0.6 : 1);
          if (this.r() < rate * dt) this.hitSeed(hail ? 0.95 : 0.38 + 0.25 * pow, 1);
          if (!hail) this.wetFluff = Math.min(1, this.wetFluff + dt * 0.05 * pow);
          if (hail && this.r() < dt) this.fright = Math.min(1, this.fright + 0.3);
        }
        if (!covered && !hail) this.water = clamp(this.water + (this.umbrella.on ? 1.5 : 3.5) * pow * spray * dt, 0, 108);
        if (th.t > th.dur) this.end(th);
        break;
      }
      case 'thunder': case 'owl': case 'fireworks':
        if (th.t < dt * 1.5) {
          const k = th.saved || covered ? 0.12 : th.kind === 'owl' ? 0.4 : 0.55;
          this.shake = Math.max(this.shake, k);
          this.fright = Math.min(1, this.fright + (th.saved ? 0.1 : 0.6));
          if (!th.saved && !covered) this.count('startled');
          this.emit({ type: 'startle', kind: th.kind, v: th.saved || covered ? 0 : 1 });
        }
        if (th.t > 0.8) this.end(th);
        break;
      case 'sneeze':
        if (th.t < dt * 1.5) {
          if (th.saved) { this.emit({ type: 'sneezeSaved' }); this.joy = clamp(this.joy + 4, 0, 100); }
          else {
            this.emit({ type: 'sneeze' });
            this.shake = Math.max(this.shake, 0.35);
            // a burst out of the front of her puff
            if (this.n) {
              const mm = this.moodMul();
              for (let i = 0; i < this.n; i++) {
                if (!this.attached[i]) continue;
                const front = this.dir[i * 3 + 2];
                if (front < -0.25) continue;
                const s = (0.45 + 0.4 * (front + 0.25) / 1.25) * mm * (0.8 + 0.4 * ((i * 0.618) % 1));
                if (s > this.hold[i]) this.detach(i, 'sneeze');
              }
            }
          }
        }
        if (th.t > 0.6) this.end(th);
        break;
      case 'pollen':
        // a gold cloud drifting through: sneezes come while it is on her
        th.x = th.side * (2.6 - th.t * 0.5);
        if (!covered && !shielded(th.side) && !this.umbrella.on && th.next <= 0 && Math.abs(th.x) < 1.2) {
          this.spawnOne({ t: this.t, kind: 'sneeze' }, 0);
          th.next = 5;
        }
        th.next -= dt;
        if (th.t > th.dur) this.end(th);
        break;
      case 'hiccups':
        th.next -= dt;
        if (th.next <= 0) {
          th.next = 1.6 + this.r() * 0.8;
          this.shake = Math.max(this.shake, 0.3);
          this.emit({ type: 'hiccup' });
          if (--th.left <= 0) this.end(th);
        }
        break;
      case 'aphids': case 'ants': {
        // climb the stem from the pot rim to her head, then tickle; Dot (saved) eats them
        if (th.saved) { th.next -= dt; if (th.next <= 0) { this.count('aphidEaten'); this.emit({ type: 'eaten', id: th.id, x: th.x, y: th.y }); this.end(th); } break; }
        const speed = th.kind === 'ants' ? 0.11 : 0.075;
        th.s = Math.min(1.12, th.s + speed * dt);
        const s = Math.min(th.s, 1);
        th.x = this.potX + th.side * (0.5 * (1 - Math.min(1, s * 4))) + th.side * 0.06;
        th.y = 0.66 + s * (H.y - H.r - 0.66);
        if (th.s >= 1) {
          th.landed = true;
          th.next -= dt;
          if (th.next <= 0) {
            th.next = th.kind === 'ants' ? 1.8 : 2.6;
            this.giggle();
            this.food = clamp(this.food - 2, 0, 100);
          }
        }
        if (th.t > 40) this.end(th);
        break;
      }
      case 'fly': case 'moths': {
        // buzz round her head, land, tickle; the lantern draws moths away
        const a = th.t * (th.kind === 'fly' ? 2.6 : 1.7) + th.id;
        if (th.kind === 'moths' && this.lantern) { th.x += (1.6 - th.x) * dt; th.y += (2.6 - th.y) * dt; if (th.t > 6) this.end(th); break; }
        if (th.t < 4) { th.x = H.x + Math.cos(a) * 1.15 * th.side; th.y = H.y + 0.3 + Math.sin(a * 1.3) * 0.5; }
        else {
          th.landed = true;
          th.x += (H.x + 0.25 * th.side - th.x) * dt * 3; th.y += (H.y + 0.45 - th.y) * dt * 3;
          th.next -= dt;
          if (th.next <= 0) {
            th.next = 1.6;
            if (th.kind === 'fly') this.giggle();
            else if (!covered) this.hitSeed(0.5, 0.5);
          }
        }
        if (th.t > 12) this.end(th);
        break;
      }
      case 'butterfly': {
        // flutter in, land on her head for a while (joy), then lift off (a seed or two flutter away)
        if (th.t < 3) { th.x = H.x + th.side * (2.4 - th.t * 0.75); th.y = H.y + 0.9 + Math.sin(th.t * 5) * 0.2; }
        else if (th.t < 9) {
          if (!th.landed) { th.landed = true; this.emit({ type: 'land', id: th.id, kind: 'butterfly' }); this.count('butterfly'); }
          th.x += (H.x + 0.1 - th.x) * dt * 4; th.y += (H.y + H.r + 0.45 - th.y) * dt * 4;
          this.joy = clamp(this.joy + 4 * dt, 0, 100);
        } else {
          if (th.t - dt < 9 && this.n && !covered) this.hitSeed(0.42, 1);
          th.x += th.side * dt * 1.5; th.y += dt;
          if (th.t > 12) this.end(th);
        }
        break;
      }
      case 'bee': {
        // in bloom: a happy visit; on a puff: bumbles into the fluff until called to the flower
        const a = th.t * 2.2 + th.id;
        if (th.saved) { th.x += (FLOWER_X - th.x) * dt * 2; th.y += (0.9 - th.y) * dt * 2; if (th.t > 14) this.end(th); break; }
        th.x = H.x + Math.cos(a) * 1.0; th.y = H.y + 0.2 + Math.sin(a * 1.7) * 0.4;
        if (this.def.stage === 'bloom') {
          this.joy = clamp(this.joy + 2 * dt, 0, 100);
          if (th.t > 8) { this.count('bee'); this.end(th); }
        } else {
          th.next -= dt;
          if (th.next <= 0) { th.next = 2.4; if (!covered) { this.hitSeed(0.55, 0); this.emit({ type: 'bump', id: th.id }); } }
          if (th.t > 16) this.end(th);
        }
        break;
      }
      case 'bird': {
        // lands at the side, hops closer, then pecks seeds
        if (th.t < dt * 1.5) { th.x = this.potX + th.side * 2.4; th.y = 0.05; this.emit({ type: 'birdLand', id: th.id }); }
        th.next -= dt;
        const dist = Math.abs(th.x - this.potX);
        if (th.next <= 0) {
          th.next = 1.3;
          if (dist > 0.75) { th.x -= th.side * 0.42; this.emit({ type: 'hop', id: th.id }); }
          else if (th.left > 0 && !covered) {
            th.y = H.y - 0.2; th.x = this.potX + th.side * 0.62;
            if (this.n) this.pluck();
            this.count('peck');
            this.emit({ type: 'peck', id: th.id });
            th.left--;
            th.next = 0.6;
          } else if (th.left <= 0) this.end(th);
        }
        break;
      }
      case 'kitten': case 'ball':
        // the swat lands as the paw arrives (0.2 s in for Mochi's reach): hands put up by then still stop it
        if (!th.landed && th.t >= (th.kind === 'kitten' ? 0.2 : 0)) {
          th.landed = true;
          if (th.saved || shielded(th.side) || covered) { th.saved = true; this.count('blocked'); this.emit({ type: 'blocked', kind: th.kind, side: th.side }); }
          else {
            this.shake = Math.max(this.shake, 0.4);
            this.fright = Math.min(1, this.fright + 0.5);
            this.burst(th.side, 0, th.kind === 'kitten' ? 0.85 : 0.65, th.kind);
            this.emit({ type: 'swat', kind: th.kind, side: th.side });
          }
        }
        if (th.t > 1.2) this.end(th);
        break;
      case 'child':
        if (th.t < dt * 1.5 && (handsOn(-1) || handsOn(1))) th.saved = true;
        if (th.t > 1.4) this.end(th);
        break;
      case 'acorn': case 'snowslide':
        if (th.t < dt * 1.5) {
          if (!covered && !(this.umbrella.on && th.kind === 'acorn') && this.huddle.t <= 0) {
            this.shake = Math.max(this.shake, th.kind === 'acorn' ? 0.65 : 0.75);
            if (th.kind === 'acorn') this.hitSeed(0.9, 1);
            this.fright = Math.min(1, this.fright + 0.5);
            this.emit({ type: 'thump', kind: th.kind });
          } else this.emit({ type: 'blocked', kind: th.kind });
        }
        if (th.t > 0.8) this.end(th);
        break;
      case 'heat':
        if (th.t > th.dur) this.end(th);
        break;
      case 'frost':
        if (!this.blanket && !(this.lantern && th.power < 1.2)) this.frost = Math.min(1, this.frost + dt * 0.06 * th.power);
        else this.frost = Math.max(0, this.frost - dt * 0.15);
        if (th.t > th.dur) { this.frost = 0; this.end(th); }
        break;
      case 'drips':
        th.next -= dt;
        th.s = Math.min(1, th.s + dt / 1.6);
        if (th.s >= 1 && th.next <= 0) {
          th.next = 0.5; th.s = 0;
          if (!this.umbrella.on && !covered && !this.hat) { this.hitSeed(0.6, 1); this.emit({ type: 'drip' }); }
        }
        if (th.t > th.dur) this.end(th);
        break;
      case 'squirrel': case 'frog': case 'mouse': case 'caterpillar': case 'snail':
        th.next -= dt;
        th.x = this.potX + th.side * (1.6 - Math.min(th.t * 0.25, 0.8));
        th.y = 0.1;
        if (th.next <= 0) {
          th.next = th.kind === 'squirrel' ? 1.1 : 2;
          if (th.kind === 'squirrel') this.shake = Math.max(this.shake, 0.22);
          if (th.kind === 'frog' && !shielded(th.side) && !covered) this.hitSeed(0.5, 0);
          if (th.kind === 'mouse' || th.kind === 'caterpillar' || th.kind === 'snail') this.food = clamp(this.food - 3, 0, 100);
        }
        if (th.t > (th.dur || 10)) this.end(th);
        break;
      case 'static':
        if (th.t > th.dur) this.end(th);
        break;
      case 'grasshopper': {
        // three big hops toward her pot from its side; the third lands on the rim: a jolt, unless shielded, covered or
        // huddled (or flicked away mid-hop)
        const hop = Math.min(3, Math.floor(th.t / 0.9));
        const u = hop >= 3 ? 1 : (th.t % 0.9) / 0.9;
        const x0 = 1.6 - hop * 0.32, x1 = 1.6 - Math.min(3, hop + 1) * 0.32;
        th.x = this.potX + th.side * (x0 + (x1 - x0) * u);
        th.y = 0.05 + (hop >= 3 ? 0.62 : Math.sin(u * Math.PI) * 0.75 + u * 0.6 * (hop === 2 ? 1 : 0));
        if (hop < 3 && Math.floor((th.t - dt) / 0.9) !== hop) this.emit({ type: 'boingHop', id: th.id, side: th.side });
        if (th.t >= 2.7 && th.t - dt < 2.7) {
          th.landed = true;
          if (shielded(th.side) || covered || this.huddle.t > 0) this.emit({ type: 'blocked', kind: 'grasshopper', side: th.side });
          else {
            this.shake = Math.max(this.shake, 0.35);
            this.fright = Math.min(1, this.fright + 0.3);
            this.burst(th.side, 0, 0.42, 'grasshopper');
            this.emit({ type: 'boing', id: th.id, side: th.side });
          }
        }
        if (th.t > 3.3) this.end(th);
        break;
      }
      case 'worm':
        // Wiggles pops up out of her soil for a little dance: the soil gets loosened (food) and she giggles (joy)
        if (th.t < dt * 1.5) { th.x = this.potX + th.side * 0.24; th.y = POT_SOIL; this.emit({ type: 'wormUp', id: th.id }); this.count('worm'); }
        this.food = clamp(this.food + 2.2 * dt, 0, 100);
        this.joy = clamp(this.joy + 1.5 * dt, 0, 100);
        if (th.t > 7) this.end(th);
        break;
      case 'hedgehog':
        // Bristle snuffles up beside her pot, sniffs, curls up for a moment, and trundles off again: joy
        th.x = this.potX + th.side * (2.6 - Math.min(th.t, 3) * 0.55 + Math.max(0, th.t - 7.5) * 0.8);
        th.y = 0;
        if (th.t > 2 && th.t < 7.5) this.joy = clamp(this.joy + 2.5 * dt, 0, 100);
        if (th.t >= 4 && th.t - dt < 4) this.emit({ type: 'curl', id: th.id });
        if (th.t > 10.5) this.end(th);
        break;
      case 'fog': case 'breeze':
        if (th.kind === 'breeze') this.breeze = 0.12 + 0.45 * th.power;
        if (th.t > th.dur) { if (th.kind === 'breeze') this.breeze = 0.12; this.end(th); }
        break;
      default:
        if (th.t > (th.dur || 1)) this.end(th);
    }
  }

  private onWarn(th: Threat): void {
    if (th.kind === 'draft') { this.windows[th.side < 0 ? 0 : 1] = 1; this.emit({ type: 'windowOpen', i: th.side < 0 ? 0 : 1 }); }
    if (th.kind === 'colddraft') { this.doorOpen = 1; this.emit({ type: 'doorOpen' }); }
    if (th.kind === 'sprinkler') this.sprinklerOn = true;
    if (th.kind === 'acorn') th.x = this.head.x + (this.r() - 0.5) * 0.5;
    if (th.kind === 'sneeze') this.emit({ type: 'sneezeAh' });
    if (th.kind === 'thunder') this.emit({ type: 'flash' });
    if (th.kind === 'hiccups') { th.next = 0.5; }
    if (th.warn > 0.05) this.emit({ type: 'warn', id: th.id, kind: th.kind, side: th.side, v: th.warn });
  }

  private onAct(th: Threat): void {
    if (th.kind === 'hiccups') th.left = th.n > 1 ? th.n : 7;
    if (th.kind === 'bird') th.left = th.n > 1 ? th.n : 4;
    if (th.kind === 'aphids' || th.kind === 'ants') { th.x = this.potX + th.side * 0.5; th.y = 0.66; th.next = 0; }
    if (th.kind === 'fly' || th.kind === 'moths') th.next = 1;
    if (th.kind === 'bee') th.next = 2;
    if (th.kind === 'fireworks' && th.n > 1) {
      // a volley: more bangs follow
      for (let k = 1; k < th.n; k++) this.spawnOne({ t: this.t, kind: 'fireworks', side: th.side }, k * (1.6 + this.r()));
      th.n = 1;
    }
    this.emit({ type: 'act', id: th.id, kind: th.kind, side: th.side });
  }

  private giggle(): void {
    if (this.giggleCd > 0) return;
    this.giggleCd = 0.9;
    this.shake = Math.max(this.shake, 0.24);
    this.count('giggle');
    this.emit({ type: 'giggle' });
  }

  // ---- the end ---------------------------------------------------------------------------------

  needsAvg(): number {
    return this.needT ? this.needSum / this.needT : 0;
  }

  taskDone(t: TaskDef): boolean {
    const c = this.counts;
    const n = t.n ?? 1;
    switch (t.kind) {
      case 'water': return (c.water ?? 0) >= n;
      case 'pet': return (c.pet ?? 0) >= n;
      case 'feed': return (c.feed ?? 0) >= n;
      case 'catch': return (c.catch ?? 0) >= n;
      case 'giggle': return (c.giggle ?? 0) >= n;
      case 'butterfly': return (c.butterfly ?? 0) >= n && !c.shooFriend;
      case 'photo': return (c.photo ?? 0) >= 1;
      case 'bee': return (c.bee ?? 0) >= n;
      case 'noJar': return !c.jar;
      case 'needs': return this.needsAvg() >= (t.n ?? 60);
      case 'window': return (c.window ?? 0) >= n;
      case 'tissue': return (c.tissue ?? 0) >= n;
      case 'shoo': return (c.shoo ?? 0) + (c.aphidEaten ?? 0) >= n;
      case 'sun': return (c.sunT ?? 0) >= this.def.seconds * (t.n ?? 60) / 100;
      case 'calm': return !this.counts.startled;
      case 'noBird': return !c.peck;
      case 'sing': return (c.sing ?? 0) >= 1;
      case 'keep': return this.kept * 100 >= (t.n ?? 90);
    }
  }

  result(): { kept: number; needs: number; tasks: boolean[]; stars: number; wishes: number } {
    const kept = this.kept;
    const needs = this.needsAvg();
    const tasks = this.def.tasks.map((t) => this.taskDone(t));
    const [l1, l2, l3] = this.def.lines;
    let stars = 0;
    if (this.n) {
      if (kept >= l1) stars = 1;
      if (stars && kept >= l2 && needs >= 40) stars = 2;
      if (stars === 2 && kept >= l3 && needs >= 48 && tasks.every(Boolean)) stars = 3;
    } else {
      stars = 1;
      if (needs >= 50) stars = 2;
      if (stars === 2 && needs >= 58 && tasks.every(Boolean)) stars = 3;
    }
    const wishes = this.attachedCount() + this.caught + stars * 5 + (this.n ? 0 : 10);
    return { kept, needs, tasks, stars, wishes };
  }

  /** Hand the queued events over (and clear them). */
  drain(into: SimEvent[]): void {
    for (const e of this.out) into.push(e);
    this.out.length = 0;
  }
}
