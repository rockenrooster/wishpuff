/**
 * WISHPUFF: the app. Screens (title, map, Day cards, pause, settings), the loop, input, saving, the updater.
 */
import * as THREE from 'three';
import type { Tier } from '../assets/art/lighting.ts';
import { icon } from '../assets/ui/icons.ts';
import type { DayDef, TaskDef } from '../sim/day.ts';
import { DAYS_PER_WORLD, WORLDS, allDays, dailyColour, dailyDay, dayById, gentle, stormDay } from '../sim/days.ts';
import { GLASSES, HATS, NECK, POTS } from '../assets/art/wardrobe.ts';
import { DECOR } from '../assets/art/decor.ts';
import { AudioEngine, Haptics } from './audio.ts';
import { Flight, type FlightResult } from './flight.ts';
import { Meadow, stageOf } from './meadow.ts';
import { STAGE } from '../assets/art/puff.ts';
import { BAND, FRAMES, STICKERS, decorate, framePhoto, frameSwatch, loadPhotos, savePhotos, stickerCanvas, type Placed } from './photos.ts';
import { FRIENDS, GOALS, newGoals, type GoalCtx } from './goals.ts';
import { TOOL_INFO } from './hud.ts';
import { Play, type PlayResult } from './play.ts';
import { BAK_KEY, freshSave, loadSave, totalStars, writeSave, type Save } from './save.ts';
import { Stage } from './stage.ts';
import { Governor, PIXEL_CAP, gpuName, tierFor } from './tier.ts';

const params = new URLSearchParams(location.search);
/** the title's floating seeds use the stage's flying seeds from here up */
const TITLE_SEEDS = 380;
const $ = (id: string) => document.getElementById(id)!;
declare const __BUILD__: string;
const BUILD = typeof __BUILD__ === 'string' && __BUILD__ ? `build ${__BUILD__}` : 'dev build';

interface UpdaterPlugin {
  check(): Promise<{ current: number; latest: number }>;
  install(): Promise<void>;
  addListener(event: 'progress', f: (e: { fraction: number }) => void): unknown;
}

type Screen = 'title' | 'map' | 'intro' | 'day' | 'end' | 'flight' | 'meadow';

/** the Meadow's toys (PLAN.md section 13): three to start with, the rest from Dot's stall or a wish */
const TOYS = [
  { id: 'pinwheel', name: 'Pinwheel', price: 0 }, { id: 'bubbles', name: 'Bubble wand', price: 0 }, { id: 'butterfly', name: 'Butterflies', price: 0 },
  { id: 'kite', name: 'Heart kite', price: 150 }, { id: 'musicbox', name: 'Music box', price: 200 }, { id: 'chime', name: 'Wind chime', price: 220 },
  { id: 'fireflies', name: 'Firefly jar', price: 260 }, { id: 'sunlamp', name: 'Sun lamp', price: 300 },
];
type ShopTab = 'pick' | 'hat' | 'face' | 'neck' | 'pot' | 'toy' | 'decor';
interface ShopItem { id: string; name: string; price: number }
const KIND_NAME: Record<ShopTab, string> = { pick: '', hat: 'Hat', face: 'Glasses', neck: 'Neck', pot: 'Pot', toy: 'Toy', decor: 'Meadow' };
function shopList(t: ShopTab): ShopItem[] {
  return t === 'hat' ? HATS : t === 'face' ? GLASSES : t === 'neck' ? NECK : t === 'pot' ? POTS : t === 'toy' ? TOYS : t === 'decor' ? DECOR : [];
}
/** today's picks: a quarter off, in fives */
const pickPrice = (p: number) => Math.max(5, Math.round((p * 0.75) / 5) * 5);

/** Dandeling colours (puff.ts order): names and swatches */
const COLOURS = ['Classic gold', 'Cream', 'Strawberry', 'Lavender', 'Sky blue', 'Mint', 'Peach', 'Coral', 'Silver', 'Moonglow', 'Rainbow', 'Golden'];
const SWATCH = ['#ffd23a', '#fff0b8', '#ff8fb8', '#c4a8ff', '#8cc8ff', '#9ef0c4', '#ffc49a', '#ff8a7a', '#e4e8f0', '#d8f4ff', 'conic-gradient(#ff7fb0,#ffd84a,#7fd07a,#7ec4ff,#b79cf2,#ff7fb0)', '#ffc820'];
/** the weather diary's names for what she lives through (section 9) */
const EVENT_NAMES: Record<string, string> = {
  breeze: 'Breeze', gust: 'Gust', swirl: 'Swirl', wind: 'Steady wind', draft: 'Draft', rain: 'Rain', downpour: 'Downpour', hail: 'Hail',
  thunder: 'Thunder', sneeze: 'Sneeze', pollen: 'Pollen cloud', hiccups: 'Hiccups', aphids: 'Aphids', ants: 'Ants', bee: 'Bee', butterfly: 'Butterfly',
  caterpillar: 'Caterpillar', snail: 'Snail', bird: 'Sparrow', goldfinch: 'Goldfinch', kitten: 'Kitten paw', child: 'Curious child', ball: 'Rolling ball',
  vacuum: 'Vacuum cleaner', mower: 'Lawnmower', sprinkler: 'Sprinkler', heat: 'Heatwave', frost: 'Frost', acorn: 'Falling acorn', leaf: 'Falling leaves',
  owl: 'Owl', fog: 'Fog', squirrel: 'Squirrel', frog: 'Frog', colddraft: 'Cold draft', drips: 'Drips', snowslide: 'Roof snow', mouse: 'Mouse',
  moths: 'Moths', fireworks: 'Fireworks', static: 'Static', fly: 'Fly', ladyfriend: 'Dot says hello', grasshopper: 'Grasshopper', worm: 'Earthworm',
  hedgehog: 'Hedgehog',
};
let diaryKinds: string[] | null = null;
/** every kind of thing a Day can bring (so the diary can be finished) */
function diaryList(): string[] {
  if (!diaryKinds) {
    const set = new Set<string>();
    for (const d of allDays()) for (const e of d.events) set.add(e.kind);
    if (set.has('bird')) set.add('goldfinch');
    diaryKinds = [...set].sort((a, b) => (EVENT_NAMES[a] ?? a).localeCompare(EVENT_NAMES[b] ?? b));
  }
  return diaryKinds;
}
/** a Day's name, with hers where it means her ("Hello, Puff" on Day 1) */
const dayName = (d: DayDef, name: string) => (d.id === '1-01' ? `Hello, ${name}` : d.name);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function taskText(t: TaskDef, name: string): string {
  const n = t.n ?? 1;
  switch (t.kind) {
    case 'water': return `Give ${name} ${n === 1 ? 'a drink' : `${n} drinks`}`;
    case 'pet': return `Pet her gently ${n} times`;
    case 'feed': return `Give her compost tea`;
    case 'catch': return `Catch ${n} floating seeds`;
    case 'photo': return 'Take a photo of the butterfly on her head';
    case 'giggle': return `Make her giggle ${n} times`;
    case 'butterfly': return `Let the butterfly land`;
    case 'bee': return `Call the bee to the flower`;
    case 'noJar': return `Never use the jar`;
    case 'needs': return `Keep her happy (needs ${n}%+)`;
    case 'window': return `Close the window${n > 1 ? ` ${n} times` : ''}`;
    case 'tissue': return `Stop ${n} sneeze${n > 1 ? 's' : ''} with the tissue`;
    case 'shoo': return `Flick away ${n} bugs`;
    case 'sun': return `Keep her in the sun`;
    case 'calm': return `Calm her before every boom`;
    case 'noBird': return `No seeds for the birds`;
    case 'sing': return `Sing to her at sunset`;
    case 'keep': return `Keep ${n}% of her fluff`;
  }
}

class App {
  store = (() => {
    try {
      return params.has('fresh') ? null : window.localStorage;
    } catch {
      return null;
    }
  })();
  save: Save = params.has('fresh') ? freshSave() : loadSave(this.store);
  canvas = $('gl') as HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  stage: Stage;
  governor: Governor;
  audio = new AudioEngine();
  haptics = new Haptics();
  screen: Screen = 'title';
  play: Play | null = null;
  flight: Flight | null = null;
  meadow: Meadow | null = null;
  /** seeds that let go on the title (a tap on her), floating off */
  titleSeeds: { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number }[] = [];
  current: DayDef | null = null;
  /** the wish: waiting for a swipe up (the pointer's start y) */
  wishArmed: { y0: number } | null = null;
  /** seeds planted by the last flight (for its score card) */
  planted = -1;
  /** a photo is taken right after the next frame is drawn */
  snapNow = false;
  /** what the last wish brought (shown on the flight's score card) */
  wishCame = '';
  mapWorld = 1;
  time = 0;
  last = performance.now();
  raf = 0;
  debug = params.has('debug');
  private upd = { latest: 0, progress: -1, listening: false, checkedAt: -Infinity };

  constructor() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    const forced = params.get('tier') as Tier | null;
    const setting = this.save.settings.tier;
    const tier: Tier = forced && ['low', 'mid', 'high'].includes(forced) ? forced : setting !== 'auto' ? setting : ((this.save.perf.tier as Tier) || tierFor(gpuName(this.renderer)));
    this.governor = new Governor(tier, setting === 'auto' && !forced ? this.save.perf.scale || 1 : 1);
    this.governor.enabled = setting === 'auto' && !forced;
    this.stage = new Stage(this.renderer, tier);
    this.applySettings();
    // the mic setting switched on before build 18: use the microphone at wishes only if Android already allows it
    if (this.save.settings.mic && !this.save.flags.micOk) {
      void navigator.permissions?.query({ name: 'microphone' as PermissionName }).then((p) => { if (p.state === 'granted') { this.save.flags.micOk = 1; this.persist(); } }).catch(() => {});
    }
    // build 14: the Meadow's toys come from Dot's stall now; whoever already had the Meadow keeps every toy
    if (!this.save.flags.toysV1) {
      if (this.save.meadow.plants.length) for (const t of TOYS) if (t.price && !this.save.owned.toy.includes(t.id)) this.save.owned.toy.push(t.id);
      this.save.flags.toysV1 = 1;
      this.persist();
    }
    this.resize();
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => (document.hidden ? this.sleep() : this.wake()));
    const capApp = (window as unknown as { Capacitor?: { Plugins?: { App?: { addListener(ev: string, f: () => void): unknown; exitApp(): void } } } }).Capacitor?.Plugins?.App;
    if (capApp) {
      capApp.addListener('backButton', () => this.back(() => capApp.exitApp()));
      capApp.addListener('pause', () => this.sleep());
      capApp.addListener('resume', () => this.wake());
    }
    document.addEventListener('pointerdown', () => {
      this.haptics.armed = true;
      this.audio.unlock();
      this.fullScreen();
    }, { capture: true });
    this.bindInput();
    if (params.has('mute')) this.audio.muted = true;
    this.showTitle();
    this.raf = requestAnimationFrame((t) => this.frame(t));
    (window as unknown as { __game: App }).__game = this;
    // for checks over CDP (tools/touch.sh): the Days, and where a point of the scene is on the screen (CSS pixels)
    (window as unknown as { __wp: unknown }).__wp = {
      allDays, dayById,
      screen: (x: number, y: number, z: number) => {
        const v = new THREE.Vector3(x, y, z).project(this.stage.camera);
        const r = this.canvas.getBoundingClientRect();
        return [Math.round(r.left + ((v.x + 1) / 2) * r.width), Math.round(r.top + ((1 - v.y) / 2) * r.height)];
      },
    };
  }

  // ---- system ------------------------------------------------------------------------------------

  applySettings(): void {
    const s = this.save.settings;
    this.audio.setVolumes(s.music, s.sfx);
    this.haptics.on = s.haptics;
    document.body.classList.toggle('left-handed', s.leftHanded);
  }

  get reducedMotion(): boolean {
    const s = this.save.settings.reducedMotion;
    return s ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  persist(): void {
    this.save.perf = { tier: this.governor.tier, scale: this.governor.scale };
    writeSave(this.store, this.save);
  }

  resize(): void {
    const w = window.innerWidth, h = window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, PIXEL_CAP[this.stage.tier]) * this.governor.scale;
    this.stage.resize(w, h, pr);
  }

  sleep(): void {
    if (this.play && !this.play.paused && this.screen === 'day' && this.play.def.stage !== 'wish') this.pauseMenu();
    this.audio.suspend();
    this.persist();
  }
  wake(): void {
    this.audio.resume();
    this.last = performance.now();
    if (this.screen === 'title') this.checkForUpdate();
  }

  /** the furthest world the player has opened */
  reach(): number {
    let w = 1;
    for (let k = 2; k <= 5; k++) if (this.save.days[`${k - 1}-21`]) w = k;
    return w;
  }

  /**
   * Android's Back: a card closes first (the screen under it stays whole), the Meadow's panels close before the Meadow
   * does, a score card goes on to the map (the Meadow after a free flight), a Day pauses; the flight and the wish run
   * to their end; on the title it leaves the app.
   */
  back(exit: () => void): void {
    if (this.screen === 'flight' || this.wishArmed) return;
    if (this.screen === 'end') {
      $('cards').innerHTML = '';
      const id = this.current?.id ?? '';
      if (id === 'flight') this.showMeadow();
      else if (id.startsWith('daily-') || id === 'storm') this.showTitle();
      else this.showMap(this.current?.world ?? 0);
      return;
    }
    if ($('cards').innerHTML) {
      if (this.screen === 'day' && this.play?.paused) { this.resume(); return; }
      $('cards').innerHTML = '';
      if (this.screen === 'intro') this.showMap();
      else if (this.screen === 'title') this.showTitle();
      else if (this.screen === 'meadow') $('tray').style.visibility = '';
      return;
    }
    if (this.screen === 'meadow') {
      if ($('screen').innerHTML) {
        $('screen').innerHTML = '';
        $('tray').style.visibility = '';
        if (this.meadow) this.meadow.dressWith = null;
        return;
      }
      this.showTitle();
      return;
    }
    if (this.screen === 'day') { this.pauseMenu(); return; }
    if (this.screen === 'map') { this.showTitle(); return; }
    exit();
  }

  fullScreen(): void {
    const touch = matchMedia('(pointer: coarse)').matches;
    const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
    const inApp = !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
    if (!touch || standalone || inApp || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
    document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('portrait').catch(() => {})).catch(() => {});
  }

  homeScreenHint(): string {
    const iphone = /iPhone|iPod/.test(navigator.userAgent);
    const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (!iphone || standalone || this.save.flags.homeHint) return '';
    return `<button class="wp-pill a2hs hit" data-a="a2hs">Tap <b>Share</b>, then <b>Add to Home Screen</b> ${icon('close', 16)}</button>`;
  }

  updater(): UpdaterPlugin | null {
    return (window as unknown as { Capacitor?: { Plugins?: { Updater?: UpdaterPlugin } } }).Capacitor?.Plugins?.Updater ?? null;
  }

  checkForUpdate(): void {
    const u = this.updater();
    if (!u || this.upd.progress >= 0) return;
    const now = performance.now() / 1000;
    if (now - this.upd.checkedAt < 60) return;
    this.upd.checkedAt = now;
    if (!this.upd.listening) {
      this.upd.listening = true;
      u.addListener('progress', (e) => { this.upd.progress = e.fraction; this.showUpdate(); });
    }
    u.check().then((r) => { if (r.latest > r.current) this.upd.latest = r.latest; this.showUpdate(); }).catch(() => {});
  }

  updateButton(): string {
    if (!this.upd.latest) return '';
    const p = this.upd.progress;
    return `<button class="wp-pill update hit" data-a="update">${p >= 0 ? `Downloading ${Math.round(p * 100)}%` : 'New version! Tap to update'}</button>`;
  }

  showUpdate(): void {
    const el = document.getElementById('upd');
    if (!el) return;
    // drawn after the title bound its buttons (the check answers later): bind its own tap, or it was dead until the
    // title was drawn again
    el.innerHTML = this.updateButton();
    this.on(el, { update: () => this.update() });
  }

  // ---- input -------------------------------------------------------------------------------------

  bindInput(): void {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture?.(e.pointerId);
      if (this.wishArmed) { this.wishArmed.y0 = e.clientY; return; }
      if (this.screen === 'flight' && this.flight) { this.flight.pointerDown(e.pointerId, e.clientX, e.clientY, e.timeStamp); return; }
      if (this.screen === 'meadow' && this.meadow) { this.meadow.pointerDown(e.pointerId, e.clientX, e.clientY); return; }
      if (this.screen === 'day' && this.play) this.play.pointerDown(e.pointerId, e.clientX, e.clientY);
      else if (this.screen === 'title') this.pokeTitle(e.clientX, e.clientY);
    });
    c.addEventListener('pointermove', (e) => {
      if (this.wishArmed) { if (this.wishArmed.y0 >= 0 && this.wishArmed.y0 - e.clientY > 90) this.blow(); return; }
      if (this.screen === 'flight') { this.flight?.pointerMove(e.pointerId, e.clientX, e.clientY, e.timeStamp); return; }
      if (this.screen === 'meadow') { this.meadow?.pointerMove(e.pointerId, e.clientX, e.clientY); return; }
      if (this.screen === 'day') this.play?.pointerMove(e.pointerId, e.clientX, e.clientY, e.timeStamp);
    });
    const up = (e: PointerEvent) => {
      if (this.screen === 'flight') { this.flight?.pointerUp(e.pointerId); return; }
      if (this.screen === 'meadow') { this.meadow?.pointerUp(e.pointerId, e.clientX, e.clientY); return; }
      if (this.screen === 'day') this.play?.pointerUp(e.pointerId);
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
  }

  /** A close-up of Puff for the app icon (tools/make_icons.py crops the screenshot). */
  iconShot(): void {
    this.showTitle();
    $('ui').style.display = 'none';
    const st = this.stage;
    st.anim.setBase('look');
    const h = new THREE.Vector3();
    st.puff.head(0, h);
    st.set!.camPos.set(h.x, h.y + 0.5, h.z + 5.6);
    st.set!.camTarget.set(h.x, h.y + 0.05, h.z);
    st.camera.position.copy(st.set!.camPos);
    st.camera.lookAt(st.set!.camTarget);
    st.look.focus.set(0, 1, 0.3);
  }

  /** On the title, tapping Puff makes her giggle (and, being a dandelion, a seed may float away). */
  pokeTitle(x: number, y: number): void {
    void x; void y;
    this.stage.anim.play(Math.random() < 0.5 ? 'giggle' : 'happy');
    this.audio.play('vox.giggle');
    this.haptics.pulse(10);
    // she is fragile even here (PLAN.md section 16): now and then a seed lets go and floats off
    const f = this.stage.puff;
    if (Math.random() < 0.35 && this.titleSeeds.length < 12) {
      for (let tries = 0; tries < 16; tries++) {
        const k = Math.floor(Math.random() * f.seedsPer);
        if (!f.attached(0, k)) continue;
        const at = new THREE.Vector3(), dir = new THREE.Vector3();
        f.seedTip(0, k, at, dir);
        f.setAttached(0, k, false);
        this.titleSeeds.push({ x: at.x, y: at.y, z: at.z, vx: dir.x * 0.3 + 0.25, vy: 0.3 + Math.max(0, dir.y) * 0.3, vz: dir.z * 0.3, age: 0 });
        this.audio.play('sfx.seed.pip', { delay: 0.1 });
        this.audio.play('vox.eep', { delay: 0.3 });
        break;
      }
    }
  }

  // ---- the loop ----------------------------------------------------------------------------------

  frame(now: number): void {
    this.raf = requestAnimationFrame((t) => this.frame(t));
    const ms = now - this.last;
    this.last = now;
    const dt = Math.min(0.1, ms / 1000);
    this.time += dt;
    const g = this.governor.frame(ms, this.time);
    if (g === 'scale') this.resize();
    else if (g === 'tier' && this.screen !== 'day') {
      this.stage.setTier(this.governor.tier);
      this.resize();
    }
    if (this.flight) { this.flight.update(dt, this.time); this.flightHud(); }
    else if (this.meadow) this.meadow.update(dt, this.time);
    else if (this.play && (this.screen === 'day' || this.screen === 'end')) this.play.update(dt, this.time);
    else this.titleIdle(dt);
    this.stage.frame(this.time, dt);
    if (this.snapNow) { this.snapNow = false; this.snap(); }
    if (this.debug) $('debug').textContent = `${this.stage.tier} x${this.governor.scale} p90 ${this.governor.p90().toFixed(1)} ms ${this.play ? `t ${this.play.day.t.toFixed(1)} kept ${(this.play.day.kept * 100).toFixed(0)}%` : ''}`;
  }

  /** The title's gentle life: the light drifts through the day, a breeze now and then, a lost seed floats away. */
  titleIdle(dt: number): void {
    const st = this.stage;
    st.clock = 0.42 + Math.sin(this.time * 0.05) * 0.1;
    st.night = 0;
    st.wind.set(Math.sin(this.time * 0.4) * 0.15, 0, 0.15);
    st.look.uniforms.uWind.value.set(Math.sin(this.time * 0.4) * 0.2, 0, 0);
    this.titleSeeds.forEach((s, k) => {
      s.age += dt;
      s.vx += (0.35 - s.vx) * dt * 0.5; s.vy += (0.12 - s.vy) * dt * 0.4;
      s.x += (s.vx + Math.sin(s.age * 2.6 + k) * 0.15) * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      st.flying.set(TITLE_SEEDS + k, s.x, s.y, s.z, s.vx * 0.2, 1, s.vz * 0.2, 1, Math.min(1, s.age * 4) * Math.max(0, Math.min(1, (7 - s.age) / 1.5)));
    });
    if (this.titleSeeds.length && this.titleSeeds.every((s) => s.age > 7)) this.clearTitleSeeds();
  }

  /** the title's floating seeds go (they would hang in the air of the next screen) */
  clearTitleSeeds(): void {
    for (let k = 0; k < this.titleSeeds.length; k++) this.stage.flying.set(TITLE_SEEDS + k, 0, 0, 0, 0, 1, 0, 1, 0);
    this.titleSeeds.length = 0;
  }

  // ---- screens -----------------------------------------------------------------------------------

  setScreen(s: Screen): void {
    if (s !== 'title') this.clearTitleSeeds();
    this.screen = s;
    document.body.dataset.screen = s;
    $('tray').style.visibility = '';
  }

  showTitle(): void {
    this.endPlay();
    this.setScreen('title');
    this.stage.setWorld(this.save.flags.world ? Number(this.save.flags.world) : 1);
    this.stage.setPuffStage(3);
    this.stage.puff.setLayout(0, this.stage.puff.seedsPer);
    this.wear();
    this.stage.anim.setBase('idle');
    this.audio.startMusic('music.title');
    this.audio.setStems({ calm: 1, sparkle: 1, tension: 0, night: 0 });
    const stars = totalStars(this.save);
    const dailyOpen = !!this.save.days['1-21'], stormOpen = !!this.save.days['1-20'];
    $('screen').innerHTML = `
      <div class="title">
        <h1 class="logo"><span>Wish</span><span>puff</span></h1>
        <p class="sub">${esc(this.save.name)} is the most fragile dandelion in the world.</p>
        <div class="spacer"></div>
        <div id="upd">${this.updateButton()}</div>
        ${this.homeScreenHint()}
        <button class="wp-btn big hit" data-a="play">${icon('play', 30)} Play</button>
        <div class="row">
          <button class="wp-btn clover hit" data-a="meadow">${icon('meadow', 24)} Meadow <span class="ct">${this.save.meadow.plants.length}</span></button>
          <button class="wp-btn blossom hit" data-a="shop">${icon('shop', 24)} Shop</button>
        </div>
        <div class="row">
          <button class="wp-btn sky small hit ${dailyOpen ? '' : 'locked'}" data-a="daily">${icon(dailyOpen ? 'drop' : 'lock', 20)} Daily Dew${this.save.daily.day === this.today() && this.save.daily.done ? ` ${icon('check', 16)}` : ''}</button>
          <button class="wp-btn lilac small hit ${stormOpen ? '' : 'locked'}" data-a="storm">${icon(stormOpen ? 'seed' : 'lock', 20)} Storm Watch${stormOpen && this.save.storm.best ? ` <span class="ct">${Math.floor(this.save.storm.best / 60)}:${String(this.save.storm.best % 60).padStart(2, '0')}</span>` : ''}</button>
          <button class="wp-btn cream small hit" data-a="album">${icon('album', 20)} Album</button>
        </div>
        <div class="row">
          <button class="wp-btn round cream hit" data-a="settings" aria-label="Settings">${icon('settings', 26)}</button>
          <div class="wp-pill stars">${icon('star', 18)} ${stars}</div>
          <div class="wp-pill wishes">${icon('wish', 18)} ${this.save.wishes}</div>
        </div>
        <p class="build">${BUILD}</p>
      </div>`;
    this.on($('screen'), {
      play: () => (this.save.name && this.save.flags.named ? this.showMap() : this.nameCard(() => this.showMap())),
      settings: () => { this.audio.play('ui.open'); this.settingsCard(); },
      meadow: () => this.showMeadow(),
      shop: () => { this.audio.play('ui.open'); this.shopCard(); },
      daily: () => (dailyOpen ? this.intro(dailyDay(this.today(), this.reach())) : this.toast(`The Daily Dew opens after ${this.save.name}'s first wish`)),
      storm: () => (stormOpen ? this.startStorm() : this.toast('Storm Watch opens after the windowsill\'s big Day 20')),
      album: () => { this.audio.play('ui.open'); this.albumCard(); },
      update: () => this.update(),
      a2hs: () => { this.save.flags.homeHint = true; this.persist(); this.showTitle(); },
    });
    this.checkForUpdate();
  }

  update(): void {
    const u = this.updater();
    if (!u || this.upd.progress >= 0) return;
    this.upd.progress = 0;
    this.showUpdate();
    void u.install().catch(() => { this.upd.progress = -1; this.showUpdate(); });
  }

  /** first launch: what is her name? */
  nameCard(then: () => void): void {
    $('cards').innerHTML = `
      <div class="scrim hit"></div>
      <div class="wp-card card name">
        <h2>What is her name?</h2>
        <p>Your little dandelion needs a name.</p>
        <input id="nameIn" class="hit" maxlength="16" value="${esc(this.save.name || 'Puff')}" autocomplete="off" />
        <button class="wp-btn big hit" data-a="ok">${icon('check', 26)} That's her!</button>
      </div>`;
    const inp = $('nameIn') as HTMLInputElement;
    this.on($('cards'), {
      ok: () => {
        const v = inp.value.trim().slice(0, 16);
        this.save.name = v || 'Puff';
        this.save.flags.named = true;
        this.persist();
        $('cards').innerHTML = '';
        this.audio.play('vox.yay');
        then();
      },
    });
  }

  /** The season map: a world's 21 Days as stepping stones. */
  showMap(world = 0): void {
    this.endPlay();
    this.setScreen('map');
    const days = allDays();
    const unlockedWorld = (w: number) => w === 1 || !!this.save.days[`${w - 1}-21`];
    if (!world) {
      // the furthest world reached
      world = 1;
      for (let w = 2; w <= 5; w++) if (unlockedWorld(w)) world = w;
      if (this.mapWorld && unlockedWorld(this.mapWorld)) world = this.mapWorld;
    }
    this.mapWorld = world;
    if (this.stage.world !== world) this.stage.setWorld(world);
    this.save.flags.world = world;
    const list = days.filter((d) => d.world === world);
    const open = (d: DayDef) => d.n === 1 ? unlockedWorld(d.world) : !!this.save.days[`${d.world}-${String(d.n - 1).padStart(2, '0')}`];
    const stones = list.map((d) => {
      const rec = this.save.days[d.id];
      const ok = open(d);
      const st = rec?.stars ?? 0;
      const wish = d.stage === 'wish';
      return `<button class="stone ${wish ? 'wish' : ''} ${ok ? 'hit' : 'locked'} ${rec ? 'done' : ''}" data-d="${d.id}" ${ok ? '' : 'disabled'}>
        <span class="n">${wish ? icon('wish', 30) : ok ? d.n : icon('lock', 18)}</span>
        <span class="st">${[0, 1, 2].map((i) => `<i class="${i < st ? 'on' : ''}">${icon('star', 13)}</i>`).join('')}</span>
        <span class="nm">${esc(dayName(d, this.save.name))}</span></button>`;
    }).join('');
    const tabs = WORLDS.map((w) => `<button class="tab hit ${w.id === world ? 'on' : ''}" data-w="${w.id}" ${unlockedWorld(w.id) ? '' : 'disabled'}>${unlockedWorld(w.id) ? w.id : icon('lock', 14)}</button>`).join('');
    $('screen').innerHTML = `
      <div class="map">
        <div class="maptop">
          <button class="wp-btn round small cream hit" data-a="home" aria-label="Home">${icon('home', 22)}</button>
          <div class="tabs">${tabs}</div>
          <div class="wp-pill">${icon('star', 16)} ${totalStars(this.save)}</div>
        </div>
        <div class="worldname"><b>${WORLDS[world - 1].name}</b><span>${WORLDS[world - 1].season}</span></div>
        <div class="stones scroll">${stones}</div>
      </div>`;
    this.on($('screen'), { home: () => this.showTitle() });
    $('screen').querySelectorAll<HTMLElement>('[data-w]').forEach((b) => b.addEventListener('click', () => { this.audio.play('ui.tap'); this.showMap(Number(b.dataset.w)); }));
    $('screen').querySelectorAll<HTMLElement>('[data-d]').forEach((b) => b.addEventListener('click', () => { this.audio.play('ui.tap'); this.intro(dayById(b.dataset.d!)!); }));
    // scroll to the next Day to play
    const next = list.find((d) => open(d) && !this.save.days[d.id]);
    if (next) requestAnimationFrame(() => $('screen').querySelector(`[data-d="${next.id}"]`)?.scrollIntoView({ block: 'center' }));
    this.audio.startMusic(`music.w${world}`);
    this.audio.setStems({ calm: 1, sparkle: 0.5, tension: 0, night: 0 });
  }

  intro(d: DayDef): void {
    this.setScreen('intro');
    this.current = d;
    // a tool is NEW on the Day it first appears in the campaign
    const seen = new Set<string>();
    for (const x of allDays()) { if (x.id === d.id) break; for (const t of x.tools) seen.add(t); }
    const tools = ['hand', ...d.tools].map((t) => `<span class="tl ${d.n && !seen.has(t) && t !== 'hand' ? 'new' : ''}" title="${TOOL_INFO[t as keyof typeof TOOL_INFO].name}">${icon(TOOL_INFO[t as keyof typeof TOOL_INFO].icon, 22)}</span>`).join('');
    const best = this.save.days[d.id];
    $('cards').innerHTML = `
      <div class="scrim hit" data-a="close"></div>
      <div class="wp-card card intro">
        <div class="dayn">${WORLDS[d.world - 1].name} · ${d.id.startsWith('daily-') ? 'Today' : d.stage === 'wish' ? 'Wish Day' : `Day ${d.n}`}${d.boss ? ' · Big Day!' : ''}</div>
        <h2>${esc(dayName(d, this.save.name))}</h2>
        ${d.twist ? `<div class="twist">${icon('drop', 16)} ${esc(d.twist)}</div>` : ''}
        <p class="story">${esc(d.story.replace(/\bPuff\b/g, this.save.name))}</p>
        ${d.tasks.length ? `<ul class="tasks">${d.tasks.map((t) => `<li>${icon('star', 16)} ${esc(taskText(t, this.save.name))}</li>`).join('')}</ul>` : ''}
        ${d.twist ? `<p class="small">${this.save.daily.day === this.today() && this.save.daily.done ? 'Today&#39;s rare seed is planted. Play again for fun.' : `Finish with a star: +100 wishes and a rare ${COLOURS[dailyColour(this.today())]} seed.`}</p>` : ''}
        <div class="tools">${tools}</div>
        ${best ? `<div class="best">${[0, 1, 2].map((i) => `<i class="${i < best.stars ? 'on' : ''}">${icon('star', 18)}</i>`).join('')} best ${Math.round(best.best * 100)}%</div>` : ''}
        <div class="row">
          <button class="wp-btn cream hit" data-a="close">${icon('back', 22)}</button>
          <button class="wp-btn big hit" data-a="start">${icon('play', 28)} Start</button>
        </div>
      </div>`;
    this.on($('cards'), { close: () => { $('cards').innerHTML = ''; if (d.n) this.showMap(d.world); else this.showTitle(); }, start: () => this.startDay(d) });
    if (d.twist) this.audio.play('sfx.twist', { delay: 0.2 });
  }

  startDay(d: DayDef): void {
    $('cards').innerHTML = '';
    $('screen').innerHTML = '';
    this.endPlay();
    this.current = d;
    this.setScreen('day');
    if (this.stage.world !== d.world) this.stage.setWorld(d.world);
    const p = new Play(this.stage, this.save.settings.gentle && d.id !== 'storm' ? gentle(d) : d, this.audio, this.haptics, this.reducedMotion);
    p.onEnd = (r) => this.endCard(d, r);
    p.onPause = () => this.pauseMenu();
    this.play = p;
    if (d.stage === 'wish') window.setTimeout(() => { if (this.play === p) this.wishButton(d); }, 2500);
    this.cameraButton();
  }

  /** the camera button, top right under the counters */
  cameraButton(): void {
    const b = document.createElement('button');
    b.className = 'wp-btn round small cream hit snapbtn';
    b.setAttribute('aria-label', 'Take a photo');
    b.innerHTML = icon('camera', 22);
    b.addEventListener('click', (e) => { e.stopPropagation(); this.snapNow = true; });
    $('hud').appendChild(b);
  }

  snap(): void {
    try {
      const url = framePhoto(this.canvas, this.save.name);
      const list = loadPhotos(this.store);
      list.unshift(url);
      savePhotos(this.store, list);
      this.save.stats.photos = (this.save.stats.photos ?? 0) + 1;
      this.persist();
      this.checkGoals();
      this.audio.play('ui.shutter');
      if (this.play && this.screen === 'day' && this.play.day.photo()) { this.toast('What a lovely photo!'); this.audio.play('ui.star', { semi: 4, delay: 0.3 }); }
      this.haptics.pulse(20);
      const f = document.createElement('div');
      f.className = 'flashfx';
      document.body.appendChild(f);
      window.setTimeout(() => f.remove(), 500);
      this.toast('Photo saved to the Album');
    } catch {
      this.toast('No photo this time');
    }
  }

  // ---- the Wish (PLAN.md section 12) -------------------------------------------------------------

  wishButton(d: DayDef): void {
    $('screen').innerHTML = `<div class="wishbar"><button class="wp-btn big hit" data-a="wish">${icon('wish', 30)} Make a wish</button></div>`;
    this.play?.hud.say(`Her puff is perfect: ${esc(this.save.name)} is ready. Make a wish!`, 6000);
    this.on($('screen'), { wish: () => this.wishCard(d) });
  }

  wishCard(d: DayDef): void {
    const WISHES: Record<number, string[]> = {
      1: ['A friend to play with', 'Sunshine every morning', 'A little hat for my head'],
      2: ['A garden full of bees', 'Rain that only waters', 'Seeds that fly far'],
      3: ['To touch a cloud', 'A kite of my own', 'Wind that is always kind'],
      4: ['Lanterns in every tree', 'A puddle to splash in', 'A song for the owl'],
      5: ['Spring, at last', 'A meadow full of Dandelings', 'To stay together forever'],
    };
    const list = WISHES[d.world] ?? WISHES[1];
    $('screen').innerHTML = '';
    $('cards').innerHTML = `
      <div class="scrim"></div>
      <div class="wp-card card wish">
        <h2>Close your eyes...</h2>
        <p class="story">...and make a wish with ${esc(this.save.name)}.</p>
        ${list.map((w, i) => `<button class="wp-btn ${['sky', 'blossom', 'clover'][i]} hit wishopt" data-a="w${i}">${icon('wish', 22)} ${esc(w)}</button>`).join('')}
      </div>`;
    // every wish comes true (PLAN.md section 12): a hat, a pot, more Dandelings or Wishes
    const GIFTS: Record<number, ({ hat: string } | { pot: string } | { wishes: number } | { plants: number } | { toy: string } | { decor: string })[]> = {
      1: [{ wishes: 150 }, { toy: 'sunlamp' }, { hat: 'sunhat' }],
      2: [{ hat: 'antennae' }, { pot: 'wcan' }, { wishes: 250 }],
      3: [{ hat: 'partyhat' }, { toy: 'kite' }, { hat: 'flowercrown' }],
      4: [{ decor: 'lanterns' }, { decor: 'pond' }, { toy: 'musicbox' }],
      5: [{ hat: 'crown' }, { plants: 30 }, { pot: 'golden' }],
    };
    const choose = (i: number) => {
      $('cards').innerHTML = '';
      this.save.flags[`wish_w${d.world}`] = i;
      const g = (GIFTS[d.world] ?? GIFTS[1])[i];
      let came = '';
      if ('hat' in g) { if (!this.save.owned.outfit.includes(g.hat)) this.save.owned.outfit.push(g.hat); this.save.wearing.hat = g.hat; came = HATS.find((h) => h.id === g.hat)?.name.toLowerCase() ?? 'a hat'; }
      if ('pot' in g) { if (!this.save.owned.pot.includes(g.pot)) this.save.owned.pot.push(g.pot); came = POTS.find((h) => h.id === g.pot)?.name.toLowerCase() ?? 'a pot'; }
      if ('wishes' in g) { this.save.wishes += g.wishes; came = `${g.wishes} extra wishes`; }
      if ('toy' in g || 'decor' in g) {
        const t: ShopTab = 'toy' in g ? 'toy' : 'decor';
        const id = 'toy' in g ? g.toy : g.decor;
        const name = shopList(t).find((x) => x.id === id)?.name.toLowerCase() ?? 'a surprise';
        if (this.ownedOf(t).includes(id)) { this.save.wishes += 200; came = `${name} (you had one already: 200 extra wishes)`; }
        else { this.ownedOf(t).push(id); came = t === 'toy' ? `a ${name} for the Meadow's toy box` : `a ${name} in the Meadow`; }
      }
      if ('plants' in g) {
        const m = this.save.meadow;
        for (let k = 0; k < g.plants; k++) m.plants.push({ id: m.next++, colour: 1 + (k % 11), x: 0, z: 0, born: Date.now() - 6 * 3600000 });
        came = `${g.plants} Dandelings already blooming in the Meadow`;
      }
      this.wishCame = came;
      this.persist();
      if ('hat' in g) this.wear();
      $('screen').innerHTML = `<div class="blowzone"><div class="blowhint"><div class="arrow">${icon('next', 40)}</div><b>${this.save.settings.mic && this.save.flags.micOk ? 'Blow into your phone, or swipe up over her!' : 'Swipe up over her to blow!'}</b></div></div>`;
      $('tray').style.visibility = 'hidden';
      this.wishArmed = { y0: -1 };
      this.armBlowZone();
      if (this.save.settings.mic && this.save.flags.micOk) void this.listenForBlow();
    };
    this.on($('cards'), { w0: () => choose(0), w1: () => choose(1), w2: () => choose(2) });
  }

  /**
   * The wish's swipe, caught by a layer over the whole screen (the owner on the 12R: "I can't get the wish mechanic to
   * work at all": a swipe started on the tool tray went to the tools, one from the screen's bottom edge to Android's
   * home gesture). Up 70 px anywhere, or a quick flick up; a tap says what to do.
   */
  private armBlowZone(): void {
    const z = document.querySelector<HTMLElement>('.blowzone');
    if (!z) return;
    let y0 = -1, t0 = 0, id = -1;
    z.addEventListener('pointerdown', (e) => {
      id = e.pointerId; y0 = e.clientY; t0 = e.timeStamp;
      try { z.setPointerCapture(e.pointerId); } catch { /* a pointer already gone */ }
    });
    z.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id || y0 < 0) return;
      const dy = y0 - e.clientY;
      if (dy > 70 || (dy > 35 && e.timeStamp - t0 < 250)) { y0 = -1; this.blow(); }
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      if (y0 >= 0 && Math.abs(y0 - e.clientY) < 12) this.toast('Put your finger on her and slide it up!');
      y0 = -1; id = -1;
    };
    z.addEventListener('pointerup', end);
    z.addEventListener('pointercancel', end);
  }

  /**
   * Asked when the mic setting is switched on (Android's own question then, not in the middle of a wish, where its
   * dialog covered the swipe); if the answer is no, the setting goes back off.
   */
  async askForMic(toggle?: HTMLElement): Promise<void> {
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true });
      st.getTracks().forEach((t) => t.stop());
      this.save.flags.micOk = 1;
      this.persist();
    } catch {
      this.save.settings.mic = false;
      this.save.flags.micOk = 0;
      this.persist();
      toggle?.setAttribute('aria-checked', 'false');
      this.toast('No microphone: you can always swipe up to blow');
    }
  }

  /** The microphone (Settings, off by default): a breath on the mic is a burst of low rumbling noise. */
  private micStop: (() => void) | null = null;
  async listenForBlow(): Promise<void> {
    const ctx = this.audio.ctx;
    if (!ctx || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (!this.wishArmed) { stream.getTracks().forEach((t) => t.stop()); return; }
      const src = ctx.createMediaStreamSource(stream);
      const an = ctx.createAnalyser();
      an.fftSize = 1024;
      src.connect(an);
      const bins = new Uint8Array(an.frequencyBinCount);
      let loud = 0;
      const lowBins = Math.max(4, Math.round((600 / (ctx.sampleRate / 2)) * bins.length));
      const timer = window.setInterval(() => {
        an.getByteFrequencyData(bins);
        let e = 0;
        for (let i = 1; i < lowBins; i++) e += bins[i];
        e /= lowBins;
        loud = e > 150 ? loud + 1 : Math.max(0, loud - 1);
        if (loud >= 5) this.blow();
      }, 50);
      this.micStop = () => { window.clearInterval(timer); src.disconnect(); stream.getTracks().forEach((t) => t.stop()); this.micStop = null; };
    } catch {
      this.toast('No microphone: swipe up to blow');
    }
  }

  blow(): void {
    if (!this.wishArmed || !this.play || !this.current) return;
    this.micStop?.();
    this.wishArmed = null;
    $('screen').innerHTML = '';
    const d = this.current;
    const n = this.play.wishBlow();
    this.play.hud.hide();
    window.setTimeout(() => this.startFlight(d, Math.max(n, 40)), 3600);
  }

  startFlight(d: DayDef, seeds: number): void {
    this.endPlay();
    $('screen').innerHTML = '';
    $('cards').innerHTML = '';
    this.setScreen('flight');
    const f = new Flight(this.stage, d.world, seeds, this.audio, this.haptics);
    f.onEnd = (r) => this.flightEnd(d, r);
    this.flight = f;
    $('hud').innerHTML = `<div class="flighthud"><div class="wp-pill">${icon('seed', 20)} <b id="flN">${seeds}</b></div><div class="height"><i id="flH"></i></div><div class="wp-pill">${icon('wish', 18)} <b id="flD">0</b></div></div>`;
    this.toast('Drag to blow them along. Flick for a gust!');
  }

  flightHud(): void {
    const f = this.flight;
    if (!f) return;
    const n = document.getElementById('flN'), h = document.getElementById('flH'), dd = document.getElementById('flD');
    if (n) n.textContent = String(f.alive());
    if (h) h.style.height = `${Math.round(f.progress() * 100)}%`;
    if (dd) dd.textContent = String(f.dew);
  }

  flightEnd(d: DayDef, r: FlightResult): void {
    const k = r.total ? r.planted / r.total : 0;
    const stars = k >= 0.75 ? 3 : k >= 0.5 ? 2 : 1;
    // the seeds that landed become Dandelings in the Meadow
    const m = this.save.meadow;
    for (let i = 0; i < r.planted; i++) {
      const roll = Math.random();
      const colour = roll < 0.01 ? 11 : roll < 0.03 ? 10 : roll < 0.05 ? 9 : roll < 0.6 ? 0 : 1 + Math.floor(Math.random() * 8);
      m.plants.push({ id: m.next++, colour, x: (Math.random() - 0.5) * 16, z: -2 - Math.random() * 12, born: Date.now() });
    }
    if (m.plants.length > 400) m.plants.splice(0, m.plants.length - 400);
    this.save.stats.planted = (this.save.stats.planted ?? 0) + r.planted;
    if (d.id === 'flight') { this.save.stats.flights = (this.save.stats.flights ?? 0) + 1; this.freeFlightEnd(r); return; }
    const res: PlayResult = { stars, kept: k, needs: 100, tasks: [], wishes: r.planted + r.dew + 25, caught: 0 };
    if (this.flight) { this.flight.dispose(); this.flight = null; }
    $('hud').innerHTML = '';
    this.planted = r.planted;
    this.endCard(d, res);
  }

  goalCtx(): GoalCtx {
    const days = allDays();
    const worldDone = (w: number) => !!this.save.days[`${w}-21`];
    let seasonPerfect = false;
    for (let w = 1; w <= 5 && !seasonPerfect; w++) seasonPerfect = days.filter((d) => d.world === w).every((d) => (this.save.days[d.id]?.stars ?? 0) >= 3);
    return { totalStars: totalStars(this.save), worldDone, seasonPerfect };
  }

  /** Check the goals; each new one is a toast with its wishes, one after another. */
  checkGoals(): void {
    const got = newGoals(this.save, this.goalCtx());
    if (!got.length) return;
    this.persist();
    got.forEach((g, i) => window.setTimeout(() => {
      this.toast(`Goal: ${g.name}! +${g.wishes} wishes`);
      this.audio.play('ui.goal');
      this.audio.play('vox.mwah', { delay: 0.7 });
      this.haptics.pulse(15);
    }, 2200 + i * 2300));
  }

  /** add the Day's counts to the lifetime stats (the goals read them) */
  addStats(counts: Record<string, number>, extra: Record<string, number> = {}): void {
    const st = this.save.stats;
    for (const k of ['water', 'feed', 'pet', 'tissue', 'window', 'shoo', 'aphidEaten']) if (counts[k]) st[k] = (st[k] ?? 0) + counts[k];
    for (const [k, v] of Object.entries(extra)) st[k] = (st[k] ?? 0) + v;
  }

  toast(text: string): void {
    const t = $('toast');
    t.textContent = text;
    t.classList.remove('show');
    void t.offsetWidth;
    t.classList.add('show');
  }

  endPlay(): void {
    this.wishArmed = null;
    this.micStop?.();
    if (this.play) {
      this.play.dispose();
      this.play = null;
    }
    if (this.flight) {
      this.flight.dispose();
      this.flight = null;
      $('hud').innerHTML = '';
    }
    if (this.meadow) {
      this.meadow.dispose();
      this.meadow = null;
      $('hud').innerHTML = '';
      $('tray').innerHTML = '';
      const st = this.stage;
      if (st.set) { st.camera.position.copy(st.set.camPos); st.camera.lookAt(st.set.camTarget); }
    }
  }

  // ---- the Meadow (PLAN.md section 13) ------------------------------------------------------------

  showMeadow(): void {
    this.endPlay();
    $('screen').innerHTML = '';
    this.setScreen('meadow');
    this.stage.setWorld(6);
    this.stage.setPuffStage(3);
    this.stage.puff.setLayout(0, this.stage.puff.seedsPer);
    const m = new Meadow(this.stage, this.save, this.audio, this.haptics);
    m.onToast = (s) => this.toast(s);
    m.onWishes = (n) => { this.save.wishes += n; this.persist(); const w = document.getElementById('mwish'); if (w) w.textContent = String(this.save.wishes); };
    this.meadow = m;
    const n = m.count();
    const puffs = m.puffs();
    $('hud').innerHTML = `<div class="meadowtop"><button class="wp-btn round small cream hit" data-a="home" aria-label="Home">${icon('home', 22)}</button><div class="wp-pill">${icon('meadow', 20)} <b id="mcount">${n}</b></div><div class="wp-pill">${icon('wish', 18)} <b id="mwish">${this.save.wishes}</b></div></div>
      ${puffs ? `<button class="wp-btn small sky hit flyfree" data-a="flyfree">${icon('seed', 20)} Free flight</button>` : ''}`;
    $('tray').innerHTML = `<div class="wp-bar tools six">
      <button class="wp-btn round tool sky hit" data-m="rain" aria-label="Rain">${icon('umbrella', 28)}</button>
      <button class="wp-btn round tool lilac hit" data-m="sing" aria-label="Sing">${icon('song', 28)}</button>
      <button class="wp-btn round tool clover hit" data-m="toys" aria-label="Toy box">${icon('toybox', 28)}</button>
      <button class="wp-btn round tool blossom hit" data-m="dress" aria-label="Dress up">${icon('hat', 28)}</button>
      <button class="wp-btn round tool butter hit" data-m="night" aria-label="Day and night">${icon('lantern', 28)}</button>
    </div>`;
    this.on($('hud'), { home: () => this.showTitle(), flyfree: () => { const k = m.puffs(); if (k) this.freeFlight(k); else this.toast('No puffs right now'); } });
    this.cameraButton();
    m.onName = (i) => this.nameDandeling(m, i);
    $('tray').querySelectorAll<HTMLElement>('[data-m]').forEach((b) => b.addEventListener('click', () => {
      this.audio.play('ui.tap');
      const k = b.dataset.m!;
      if (k === 'rain') m.rain();
      if (k === 'sing') m.sing();
      if (k === 'night') m.toggleNight();
      if (k === 'dress') this.dressBar(m);
      if (k === 'toys') this.toyBox(m);
    }));
    m.onDress = () => { this.persist(); this.checkGoals(); };
    m.onPlanted = () => { this.persist(); this.checkGoals(); $('mcount').textContent = String(this.save.meadow.plants.length); };
    m.onStall = () => this.meadowShop();
    if (puffs && !this.save.flags.blowHint) { this.save.flags.blowHint = true; this.persist(); window.setTimeout(() => this.toast('Swipe up on a puff to blow its seeds!'), 3800); }
    this.checkGoals();
    if (!n) this.toast('Make a wish to plant your first Dandelings here');
    else this.toast('Tap a Dandeling. Hold one to name it.');
  }

  /** Dot's Shop from her stall in the Meadow: the tray hides while it is open, and the Meadow carries on behind it. */
  meadowShop(tab: ShopTab = 'pick'): void {
    $('screen').innerHTML = '';
    $('tray').style.visibility = 'hidden';
    this.audio.play('ui.open');
    this.shopCard(tab, () => { $('tray').style.visibility = ''; this.checkGoals(); });
  }

  /** The Meadow's toy box: eight toys in a grid; one tap plays one (and closes the box). */
  toyBox(m: Meadow): void {
    const toys: [string, string, () => void][] = [
      ['pinwheel', 'Pinwheel', () => m.pinwheel()],
      ['bubbles', 'Bubbles', () => m.bubbles()],
      ['butterfly', 'Butterflies', () => m.butterflies()],
      ['kite', 'Kite', () => m.kiteFly()],
      ['musicbox', 'Music box', () => m.musicBox()],
      ['chime', 'Wind chime', () => m.chime()],
      ['fireflies', 'Fireflies', () => m.fireflies()],
      ['sunlamp', 'Sun lamp', () => m.sunLamp()],
    ];
    const have = (id: string) => TOYS.some((t) => t.id === id && t.price === 0) || this.save.owned.toy.includes(id);
    const box = document.createElement('div');
    box.className = 'wp-card toybox';
    box.innerHTML = `<div class="grid">${toys.map(([id, name]) => `<button class="toy hit ${have(id) ? '' : 'locked'}" data-toy="${id}">${icon(have(id) ? id : 'lock', 30)}<span>${have(id) ? name : `${icon('wish', 12)} ${TOYS.find((t) => t.id === id)?.price ?? ''}`}</span></button>`).join('')}</div>
      <button class="wp-btn small cream hit" data-a="close">${icon('close', 18)} Close</button>`;
    $('screen').innerHTML = '';
    $('screen').appendChild(box);
    $('tray').style.visibility = 'hidden';
    const close = () => { box.remove(); $('tray').style.visibility = ''; };
    box.querySelectorAll<HTMLElement>('[data-toy]').forEach((b) => b.addEventListener('click', () => {
      this.audio.play('ui.tap');
      close();
      if (!have(b.dataset.toy!)) { this.meadowShop('toy'); return; }
      toys.find((t) => t[0] === b.dataset.toy)?.[2]();
    }));
    this.on(box, { close: () => { this.audio.play('ui.tap'); close(); } });
  }

  /** Dress-up in the Meadow: pick something she owns, then tap Dandelings to put it on (tap again: off). */
  dressBar(m: Meadow): void {
    const have = [...HATS, ...GLASSES, ...NECK].filter((it) => this.save.owned.outfit.includes(it.id));
    if (!have.length) { this.toast("Buy things to wear in Dot's Shop first"); this.audio.play('ui.nope'); return; }
    const bar = document.createElement('div');
    bar.className = 'wp-card dressbar';
    const pick = (id: string) => {
      m.dressWith = id;
      bar.querySelectorAll<HTMLElement>('[data-w]').forEach((b) => b.classList.toggle('on', b.dataset.w === id));
    };
    bar.innerHTML = `<div class="tip">${icon('hat', 18)} Pick one, then tap Dandelings</div>
      <div class="chips">${have.map((it) => `<button class="chip hit" data-w="${it.id}">${esc(it.name)}</button>`).join('')}<button class="chip hit" data-w="">Take off</button></div>
      <button class="wp-btn small hit" data-a="done">${icon('check', 18)} Done</button>`;
    $('screen').innerHTML = '';
    $('screen').appendChild(bar);
    $('tray').style.visibility = 'hidden';
    bar.querySelectorAll<HTMLElement>('[data-w]').forEach((b) => b.addEventListener('click', () => { this.audio.play('ui.tap'); pick(b.dataset.w!); }));
    this.on(bar, { done: () => { m.dressWith = null; bar.remove(); $('tray').style.visibility = ''; this.audio.play('ui.tap'); } });
    pick(have[0].id);
  }

  /** A free flight: the puffed Dandelings' seeds over a course from any world. */
  freeFlight(puffs: number): void {
    const w = 1 + Math.floor(Math.random() * 5);
    const base = allDays().find((x) => x.world === w && x.stage === 'wish')!;
    const d: DayDef = { ...base, id: 'flight', name: 'Free Flight' };
    // their seeds fly: the puffs go back to bud (puffs again in about six hours)
    const now = Date.now();
    for (const p of this.meadow?.plants() ?? []) if (stageOf(p.born, now) === STAGE.puff) p.born = now - 18 * 3600e3;
    this.persist();
    this.current = d;
    this.stage.setWorld(6);
    this.startFlight(d, Math.min(140, 30 + puffs * 6));
  }

  freeFlightEnd(r: FlightResult): void {
    if (this.flight) { this.flight.dispose(); this.flight = null; }
    $('hud').innerHTML = '';
    const wishes = r.planted + r.dew + 10;
    this.save.wishes += wishes;
    this.persist();
    this.setScreen('end');
    this.audio.play('sfx.end.2');
    $('cards').innerHTML = `
      <div class="scrim"></div>
      <div class="wp-card card end">
        <div class="dayn">Free Flight</div>
        <h2>${r.planted} new Dandelings!</h2>
        <div class="kept">They landed in the Meadow and are already sprouting. The Dandelings that flew are budding again: puffs in about six hours.</div>
        <div class="gain">${icon('wish', 22)} +${wishes} wishes</div>
        <div class="row">
          <button class="wp-btn big clover hit" data-a="meadow">${icon('meadow', 26)} To the Meadow</button>
        </div>
      </div>`;
    this.on($('cards'), { meadow: () => { $('cards').innerHTML = ''; this.showMeadow(); } });
    this.checkGoals();
  }

  nameDandeling(m: Meadow, i: number): void {
    const p = m.plants()[i];
    if (!p) return;
    $('cards').innerHTML = `
      <div class="scrim hit"></div>
      <div class="wp-card card name">
        <h2>Name this Dandeling</h2>
        <input id="nameIn" class="hit" maxlength="16" value="${esc(p.name ?? '')}" placeholder="Little one" autocomplete="off" />
        <button class="wp-btn big hit" data-a="ok">${icon('check', 26)} Done</button>
      </div>`;
    const inp = $('nameIn') as HTMLInputElement;
    this.on($('cards'), {
      ok: () => {
        const v = inp.value.trim().slice(0, 16);
        if (v) p.name = v; else delete p.name;
        this.persist();
        this.checkGoals();
        $('cards').innerHTML = '';
        if (v) { this.toast(`Hello, ${v}!`); this.audio.play('vox.yay', { semi: 4 }); }
      },
    });
  }

  pauseMenu(): void {
    if (!this.play || this.play.over) return;
    this.play.pause(true);
    this.audio.duck(-8, 0.2, 0.3, 0);
    $('cards').innerHTML = `
      <div class="scrim hit"></div>
      <div class="wp-card card pause">
        <h2>Paused</h2>
        <button class="wp-btn big hit" data-a="resume">${icon('play', 28)} Keep going</button>
        <div class="row">
          <button class="wp-btn sky hit" data-a="retry">${icon('retry', 24)} Again</button>
          <button class="wp-btn clover hit" data-a="map">${icon('map', 24)} Map</button>
          <button class="wp-btn round cream hit" data-a="settings" aria-label="Settings">${icon('settings', 24)}</button>
        </div>
      </div>`;
    this.on($('cards'), {
      resume: () => this.resume(),
      retry: () => this.startDay(this.current!),
      map: () => { $('cards').innerHTML = ''; this.showMap(this.current?.world); },
      settings: () => this.settingsCard(() => this.pauseMenu()),
    });
  }

  resume(): void {
    $('cards').innerHTML = '';
    this.play?.pause(false);
  }

  endCard(d: DayDef, r: PlayResult): void {
    this.setScreen('end');
    if (d.id === 'storm') { this.stormEnd(r); return; }
    const daily = d.id.startsWith('daily-');
    let rare = '';
    if (daily) {
      const first = !(this.save.daily.day === this.today() && this.save.daily.done);
      if (first && r.stars >= 1) {
        this.save.daily = { day: this.today(), done: true };
        r.wishes += 100;
        const c = dailyColour(this.today());
        const m = this.save.meadow;
        m.plants.push({ id: m.next++, colour: c, x: 0, z: 0, born: Date.now() });
        rare = COLOURS[c];
        this.save.stats.rare = (this.save.stats.rare ?? 0) + 1;
        window.setTimeout(() => { this.audio.play('sfx.rare'); this.audio.play('vox.wow', { delay: 0.6 }); }, 1400);
      }
    } else {
      const prev = this.save.days[d.id];
      this.save.days[d.id] = { stars: Math.max(prev?.stars ?? 0, r.stars), best: Math.max(prev?.best ?? 0, r.kept), plays: (prev?.plays ?? 0) + 1 };
    }
    for (const e of d.events) if (!this.save.diary.includes(e.kind)) this.save.diary.push(e.kind);
    if (d.world === 3 && d.events.some((e) => e.kind === 'bird') && !this.save.diary.includes('goldfinch')) this.save.diary.push('goldfinch');
    if (this.play) this.addStats(this.play.day.counts, { flawless: this.play.day.n && this.play.day.kept >= 1 && d.stage === 'puff' ? 1 : 0, dailies: daily ? 1 : 0 });
    if ((d.tools.includes('ladybug') || d.events.some((e) => e.kind === 'ladyfriend')) && !this.save.diary.includes('ladybug')) this.save.diary.push('ladybug');
    this.save.wishes += r.wishes;
    this.save.stats.caught = (this.save.stats.caught ?? 0) + r.caught;
    this.persist();
    const all = allDays();
    const i = all.findIndex((x) => x.id === d.id);
    const next = all[i + 1];
    const nextOpen = !daily && next && (next.world === d.world || next.n === 1);
    this.audio.play(`sfx.end.${r.stars}`);
    this.audio.duck(-6, 0.2, 1.5, 1.5);
    const fluff = this.planted >= 0 ? `<div class="kept"><b>${this.planted}</b> seeds landed in the faraway meadow</div>${this.wishCame ? `<div class="gain">${icon('wish', 20)} Your wish came true: ${esc(this.wishCame)}!</div>` : ''}` : this.play?.day.n ? `<div class="kept"><b>${Math.round(r.kept * 100)}%</b> of her fluff kept</div>` : '';
    const flown = this.planted >= 0;
    this.planted = -1;
    this.wishCame = '';
    $('cards').innerHTML = `
      <div class="scrim"></div>
      <div class="wp-card card end">
        <div class="dayn">${daily ? 'Daily Dew' : d.stage === 'wish' ? 'Wish Day' : `Day ${d.n}`} · ${esc(dayName(d, this.save.name))}</div>
        <h2>${flown ? (r.stars === 3 ? 'What a flight!' : r.stars === 2 ? 'A lovely flight!' : 'They made it!') : r.stars === 3 ? 'Perfect day!' : r.stars === 2 ? 'Lovely day!' : r.stars === 1 ? 'Good night, ' + esc(this.save.name) : `${esc(this.save.name)} is a little bald today`}</h2>
        <div class="bigstars">${[0, 1, 2].map((k) => `<i class="${k < r.stars ? 'on' : ''}" style="animation-delay:${0.3 + k * 0.35}s">${icon('star', 54)}</i>`).join('')}</div>
        ${fluff}
        ${d.tasks.length ? `<ul class="tasks">${d.tasks.map((t, k) => `<li class="${r.tasks[k] ? 'ok' : ''}">${icon(r.tasks[k] ? 'check' : 'close', 16)} ${esc(taskText(t, this.save.name))}</li>`).join('')}</ul>` : ''}
        <div class="gain">${icon('wish', 22)} +${r.wishes} wishes</div>
        ${rare ? `<div class="gain rare"><span class="sw" style="background:${SWATCH[COLOURS.indexOf(rare)]}"></span> A rare seed! A ${esc(rare)} Dandeling is sprouting in the Meadow.</div>` : ''}
        <div class="row">
          <button class="wp-btn cream hit" data-a="map">${icon('map', 24)}</button>
          <button class="wp-btn sky hit" data-a="retry">${icon('retry', 24)}</button>
          ${next && nextOpen ? `<button class="wp-btn big hit" data-a="next">${icon('next', 28)} Next</button>` : ''}
        </div>
      </div>`;
    this.on($('cards'), {
      map: () => { $('cards').innerHTML = ''; if (daily) this.showTitle(); else this.showMap(d.world); },
      retry: () => this.startDay(d),
      next: () => { $('cards').innerHTML = ''; this.intro(next!); },
    });
    for (let k = 0; k < r.stars; k++) window.setTimeout(() => { this.audio.play('ui.star', { semi: k * 4 }); this.haptics.pulse(15); }, 300 + k * 350);
    this.checkGoals();
  }

  /** today as a number, YYYYMMDD (the Daily Dew's seed) */
  today(): number {
    const t = new Date();
    return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate();
  }

  startStorm(): void {
    const w = 2 + Math.floor(Math.random() * 4);
    const d = stormDay(w);
    this.startDay(d);
    if (this.play) {
      this.play.endless = { world: w, seed: Math.floor(Math.random() * 1e6) };
      this.play.hud.say('Storm Watch! How long can you keep her fluff on?', 4000);
    }
  }

  stormEnd(r: PlayResult): void {
    const secs = Math.round(this.play?.day.t ?? 0);
    const best = this.save.storm.best;
    if (secs > best) this.save.storm.best = secs;
    this.save.wishes += Math.round(secs / 2);
    this.persist();
    void r;
    this.audio.play(secs > best ? 'sfx.end.3' : 'sfx.end.1');
    $('cards').innerHTML = `
      <div class="scrim"></div>
      <div class="wp-card card end">
        <div class="dayn">Storm Watch</div>
        <h2>${secs > best ? 'A new best!' : 'What a storm!'}</h2>
        <div class="kept"><b>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</b> before she was a little bald</div>
        <div class="best">Best ${Math.floor(this.save.storm.best / 60)}:${String(this.save.storm.best % 60).padStart(2, '0')}</div>
        <div class="gain">${icon('wish', 22)} +${Math.round(secs / 2)} wishes</div>
        <div class="row">
          <button class="wp-btn cream hit" data-a="home">${icon('home', 24)}</button>
          <button class="wp-btn big hit" data-a="again">${icon('retry', 26)} Again</button>
        </div>
      </div>`;
    this.on($('cards'), { home: () => { $('cards').innerHTML = ''; this.showTitle(); }, again: () => { $('cards').innerHTML = ''; this.startStorm(); } });
    if (this.play) this.addStats(this.play.day.counts);
    this.persist();
    this.checkGoals();
  }

  /** what she wears, on the stage */
  wear(): void {
    const w = this.save.wearing;
    this.stage.setOutfit(w.hat, w.pot, w.face, w.neck);
  }

  /** what the player owns of a kind of thing */
  private ownedOf(t: ShopTab): string[] {
    const o = this.save.owned;
    return t === 'pot' ? o.pot : t === 'toy' ? o.toy : t === 'decor' ? o.decor : o.outfit;
  }

  /** Today at Dot's stall (PLAN.md section 14): one thing to wear, one pot or toy, one decoration; fixed for the date. */
  todaysPicks(): [ShopTab, ShopItem][] {
    const s = this.save;
    const day = this.today();
    if (s.picks.day !== day) {
      let seed = (day * 2654435761) >>> 0;
      const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      const from = (c: [ShopTab, ShopItem][]) => {
        const free = c.filter(([t, it]) => it.price > 0 && !this.ownedOf(t).includes(it.id));
        return free.length ? free[Math.floor(r() * free.length)] : null;
      };
      const of = (t: ShopTab) => shopList(t).map((it) => [t, it] as [ShopTab, ShopItem]);
      const got = [from([...of('hat'), ...of('face'), ...of('neck')]), from([...of('pot'), ...of('toy')]), from(of('decor'))];
      s.picks = { day, items: got.filter((x): x is [ShopTab, ShopItem] => !!x).map(([t, it]) => `${t}:${it.id}`) };
      this.persist();
    }
    const out: [ShopTab, ShopItem][] = [];
    for (const k of s.picks.items) {
      const [t, id] = k.split(':') as [ShopTab, string];
      const it = shopList(t).find((x) => x.id === id);
      if (it) out.push([t, it]);
    }
    return out;
  }

  /**
   * Dot's Shop (her stall in the Meadow, or from the title): today's three picks a quarter off, then everything by
   * kind: hats, glasses, neck things and pots (she wears them at once), toys (for the Meadow's toy box) and decorations
   * (they stand in the Meadow). `back` runs when it closes (the title by default).
   */
  shopCard(tab: ShopTab = 'pick', back?: () => void): void {
    const s = this.save;
    const done = back ?? (() => this.showTitle());
    const TABS: [ShopTab, string][] = [['pick', 'Today'], ['hat', 'Hats'], ['face', 'Glasses'], ['neck', 'Neck'], ['pot', 'Pots'], ['toy', 'Toys'], ['decor', 'Meadow']];
    const worn = (t: ShopTab) => (t === 'hat' || t === 'face' || t === 'neck' || t === 'pot' ? s.wearing[t] : null);
    const rows: [ShopTab, ShopItem, number][] = tab === 'pick' ? this.todaysPicks().map(([t, it]) => [t, it, pickPrice(it.price)]) : shopList(tab).map((it) => [tab, it, it.price]);
    const items = rows.map(([t, it, price]) => {
      const have = it.price === 0 || this.ownedOf(t).includes(it.id);
      const on = worn(t) === it.id;
      const can = s.wishes >= price;
      const label = on ? `${icon('check', 14)} Wearing` : have ? (t === 'toy' ? 'In the toy box' : t === 'decor' ? 'In the Meadow' : 'Wear') : `${icon('wish', 14)} ${price}`;
      return `<button class="item hit ${on ? 'on' : ''} ${have ? 'have' : can ? '' : 'poor'}" data-t="${t}" data-i="${it.id}" data-p="${price}">${tab === 'pick' ? `<span class="kd">${KIND_NAME[t]}</span>` : ''}<span class="nm">${esc(it.name)}</span><span class="pr">${label}</span></button>`;
    }).join('');
    const w = worn(tab);
    const none = w !== null && tab !== 'pot' ? `<button class="item hit ${w ? '' : 'on'}" data-t="${tab}" data-i="" data-p="0"><span class="nm">${tab === 'hat' ? 'No hat' : tab === 'face' ? 'No glasses' : 'Nothing'}</span><span class="pr">${w ? 'Wear' : `${icon('check', 14)} Wearing`}</span></button>` : '';
    $('cards').innerHTML = `
      <div class="wp-card card shop">
        <div class="shoptop"><b>${icon('ladybug', 22)} Dot's Shop</b><span class="wp-pill">${icon('wish', 16)} ${s.wishes}</span></div>
        <div class="tabs">${TABS.map(([id, label]) => `<button class="hit ${id === tab ? 'on' : ''}" data-tab="${id}">${label}</button>`).join('')}</div>
        ${tab === 'pick' ? `<p class="small">${rows.length ? 'Today at my stall, a quarter off! New things tomorrow.' : 'Nothing new today: you have everything I make!'}</p>` : ''}
        <div class="items">${none}${items}</div>
        <button class="wp-btn hit" data-a="close">${icon('check', 22)} Done</button>
      </div>`;
    const card = $('cards');
    card.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => b.addEventListener('click', () => { this.audio.play('ui.tab'); this.shopCard(b.dataset.tab as ShopTab, back); }));
    card.querySelectorAll<HTMLElement>('[data-i]').forEach((b) => b.addEventListener('click', () => {
      const t = b.dataset.t as ShopTab, id = b.dataset.i!, price = Number(b.dataset.p);
      const it = shopList(t).find((x) => x.id === id);
      const list = this.ownedOf(t);
      if (it && it.price > 0 && !list.includes(id)) {
        if (s.wishes < price) { this.audio.play('ui.nope'); this.toast('Not enough wishes yet'); return; }
        s.wishes -= price;
        list.push(id);
        this.audio.play('ui.buy');
        this.audio.play('vox.yay', { delay: 0.2 });
        if (t === 'toy') this.toast(`${it.name}: in the Meadow's toy box!`);
        if (t === 'decor') { this.toast(`${it.name}: it is in the Meadow now!`); this.meadow?.placeDecor(); }
        this.checkGoals();
      } else if (t === 'toy' || t === 'decor') {
        this.audio.play('ui.tap');
        this.toast(t === 'toy' ? "It is in the Meadow's toy box" : 'It is in the Meadow');
        return;
      } else {
        this.audio.play(t === 'pot' ? 'sfx.pot' : t === 'face' ? 'sfx.glasses' : id === 'wings' ? 'sfx.wings' : id === 'pearls' ? 'sfx.pearls' : t === 'neck' ? 'sfx.dress' : 'ui.wear');
        if (id) this.audio.play('vox.hehe', { delay: 0.35 });
      }
      if (t === 'pot') s.wearing.pot = id || 'terracotta';
      else if (t === 'hat' || t === 'face' || t === 'neck') s.wearing[t] = id;
      if (t !== 'toy' && t !== 'decor') { this.wear(); this.stage.anim.play('happy'); }
      this.persist();
      this.shopCard(tab, back);
    }));
    this.on(card, { close: () => { card.innerHTML = ''; done(); } });
    if (!this.meadow) $('screen').innerHTML = '';
  }

  /** The Album (PLAN.md section 16): seasons, friends, the weather diary, her things, photos and goals, as tabs. */
  albumCard(tab = 'seasons'): void {
    const s = this.save;
    const TABS: [string, string][] = [['seasons', 'Seasons'], ['friends', 'Friends'], ['diary', 'Diary'], ['things', 'Things'], ['photos', 'Photos'], ['goals', 'Goals']];
    let body = '';
    if (tab === 'seasons') {
      const per = WORLDS.map((w) => {
        const st = allDays().filter((d) => d.world === w.id).reduce((n, d) => n + (s.days[d.id]?.stars ?? 0), 0);
        return `<div class="season"><span>${esc(w.name)}</span><div class="bar"><i style="width:${Math.round((st / 63) * 100)}%"></i></div><b>${st}/63</b></div>`;
      }).join('');
      const plants = s.meadow.plants;
      const colours = new Set(plants.map((p) => p.colour));
      const WISHES: Record<number, string[]> = {
        1: ['A friend to play with', 'Sunshine every morning', 'A little hat for my head'], 2: ['A garden full of bees', 'Rain that only waters', 'Seeds that fly far'],
        3: ['To touch a cloud', 'A kite of my own', 'Wind that is always kind'], 4: ['Lanterns in every tree', 'A puddle to splash in', 'A song for the owl'],
        5: ['Spring, at last', 'A meadow full of Dandelings', 'To stay together forever'],
      };
      const wishes = [1, 2, 3, 4, 5].filter((w) => s.flags[`wish_w${w}`] !== undefined).map((w) => `<li>${icon('wish', 14)} ${esc(WISHES[w][Number(s.flags[`wish_w${w}`])])}</li>`).join('') || '<li>No wishes made yet</li>';
      body = `<h3>Seasons</h3>${per}
        <h3>Dandelings · ${plants.length} · colours ${colours.size}/12</h3>
        <div class="swatches">${COLOURS.map((n, i) => `<span class="sw ${colours.has(i) ? 'got' : ''}" title="${n}" style="background:${colours.has(i) ? SWATCH[i] : '#eadfcd'}"></span>`).join('')}</div>
        <h3>Wishes made</h3><ul class="wl">${wishes}</ul>
        <p class="small">Seeds caught: ${s.stats.caught ?? 0} · Storm Watch best: ${Math.floor(s.storm.best / 60)}:${String(s.storm.best % 60).padStart(2, '0')} · Rare seeds: ${s.stats.rare ?? 0}</p>`;
    } else if (tab === 'friends') {
      body = `<h3>Friends · ${FRIENDS.filter((f) => s.diary.includes(f.kind)).length}/${FRIENDS.length}</h3>
        <div class="friends">${FRIENDS.map((f) => `<span class="fr ${s.diary.includes(f.kind) ? 'got' : ''}">${s.diary.includes(f.kind) ? `<b>${esc(f.name)}</b> the ${esc(f.what)}` : '?'}</span>`).join('')}</div>
        <p class="small">Friends are met on the Days. Some of them visit the Meadow too.</p>`;
    } else if (tab === 'diary') {
      const kinds = diaryList();
      const met = kinds.filter((k) => s.diary.includes(k)).length;
      body = `<h3>Weather diary · ${met}/${kinds.length}</h3>
        <p class="small">Everything ${esc(s.name)} has lived through, one of each.</p>
        <div class="diary">${kinds.map((k) => `<span class="dk ${s.diary.includes(k) ? 'got' : ''}">${s.diary.includes(k) ? `${icon('check', 12)} ${esc(EVENT_NAMES[k] ?? k)}` : '?'}</span>`).join('')}</div>`;
    } else if (tab === 'things') {
      const sec = (title: string, list: { id: string; name: string; price: number }[], owned: string[]) => {
        const has = (it: { id: string; price: number }) => it.price === 0 || owned.includes(it.id);
        return `<h3>${title} · ${list.filter(has).length}/${list.length}</h3><div class="things">${list.map((it) => `<span class="th ${has(it) ? 'got' : ''}">${esc(it.name)}</span>`).join('')}</div>`;
      };
      body = sec('Hats', HATS, s.owned.outfit) + sec('Glasses', GLASSES, s.owned.outfit) + sec('Neck', NECK, s.owned.outfit) + sec('Pots', POTS, s.owned.pot)
        + sec('Toys', TOYS, s.owned.toy) + sec('Meadow', DECOR, s.owned.decor)
        + `<button class="wp-btn small butter hit" data-a="shop">${icon('ladybug', 18)} Dot's Shop</button>`;
    } else if (tab === 'photos') {
      body = `<h3>Photos · ${loadPhotos(this.store).length}</h3>
        <div class="photos">${loadPhotos(this.store).map((u, i) => `<img class="ph hit" data-p="${i}" src="${u}" alt="">`).join('') || '<span class="small">Tap the camera in a Day or the Meadow.</span>'}</div>`;
    } else {
      body = `<h3>Goals · ${GOALS.filter((g) => s.goals[g.id]).length}/${GOALS.length}</h3>
        <ul class="goals">${GOALS.map((g) => `<li class="${s.goals[g.id] ? 'ok' : ''}">${icon(s.goals[g.id] ? 'check' : 'star', 14)}<span><b>${esc(g.name)}</b> ${esc(g.text)}</span><i>+${g.wishes}</i></li>`).join('')}</ul>`;
    }
    $('cards').innerHTML = `
      <div class="scrim hit" data-a="close"></div>
      <div class="wp-card card album">
        <h2>${esc(s.name)}'s Album</h2>
        <div class="tabs">${TABS.map(([id, label]) => `<button class="hit ${id === tab ? 'on' : ''}" data-tab="${id}">${label}</button>`).join('')}</div>
        <div class="page">${body}</div>
        <button class="wp-btn hit" data-a="close">${icon('check', 22)} Close</button>
      </div>`;
    this.on($('cards'), { close: () => { $('cards').innerHTML = ''; }, shop: () => { $('cards').innerHTML = ''; this.shopCard(); } });
    $('cards').querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => b.addEventListener('click', () => { this.audio.play('ui.tab'); this.albumCard(b.dataset.tab!); }));
    $('cards').querySelectorAll<HTMLElement>('[data-p]').forEach((el) => el.addEventListener('click', () => this.photoCard(Number(el.dataset.p))));
  }

  photoCard(i: number): void {
    const list = loadPhotos(this.store);
    const u = list[i];
    if (!u) return;
    $('cards').innerHTML = `
      <div class="scrim hit" data-a="back"></div>
      <div class="wp-card card photo">
        <img src="${u}" alt="">
        <div class="row">
          <button class="wp-btn coral hit" data-a="del">${icon('close', 22)} Delete</button>
          <button class="wp-btn blossom hit" data-a="decor">${icon('heart', 22)} Decorate</button>
          <button class="wp-btn hit" data-a="back">${icon('back', 22)} Back</button>
        </div>
      </div>`;
    this.on($('cards'), {
      decor: () => this.decorCard(i),
      back: () => this.albumCard('photos'),
      del: () => { list.splice(i, 1); savePhotos(this.store, list); this.albumCard('photos'); },
    });
  }

  /** Decorate a photo: a frame round it, stickers where you tap; saved as a new photo (the first stays as it was). */
  decorCard(i: number): void {
    const u = loadPhotos(this.store)[i];
    if (!u) return;
    let frame = 'none';
    let pick = STICKERS[0];
    const placed: Placed[] = [];
    $('cards').innerHTML = `
      <div class="scrim hit"></div>
      <div class="wp-card card decor">
        <canvas id="decorC" class="hit"></canvas>
        <div class="frames">${FRAMES.map((f) => `<button class="fr hit ${f === frame ? 'on' : ''}" data-f="${f}" aria-label="${f} frame"><img src="${frameSwatch(f)}" alt=""></button>`).join('')}</div>
        <div class="stk">${STICKERS.map((k) => `<button class="st hit ${k === pick ? 'on' : ''}" data-k="${k}" aria-label="${k} sticker"><img src="${stickerCanvas(k, 64).toDataURL()}" alt=""></button>`).join('')}</div>
        <p class="hint">Pick a sticker, tap the photo. Drag a sticker to move it.</p>
        <div class="row">
          <button class="wp-btn cream small hit" data-a="undo">${icon('retry', 18)} Undo</button>
          <button class="wp-btn clover small hit" data-a="save">${icon('check', 18)} Save</button>
          <button class="wp-btn small hit" data-a="back">${icon('back', 18)} Back</button>
        </div>
      </div>`;
    const card = $('cards');
    const cv = $('decorC') as HTMLCanvasElement;
    const img = new Image();
    const draw = () => {
      if (!img.naturalWidth) return;
      const c = decorate(img, frame, placed);
      cv.width = c.width;
      cv.height = c.height;
      cv.getContext('2d')!.drawImage(c, 0, 0);
    };
    img.onload = draw;
    img.src = u;
    card.querySelectorAll<HTMLElement>('[data-f]').forEach((b) => b.addEventListener('click', () => {
      frame = b.dataset.f!;
      card.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('on', x === b));
      this.audio.play('ui.tap');
      draw();
    }));
    card.querySelectorAll<HTMLElement>('[data-k]').forEach((b) => b.addEventListener('click', () => {
      pick = b.dataset.k!;
      card.querySelectorAll('[data-k]').forEach((x) => x.classList.toggle('on', x === b));
      this.audio.play('ui.tap');
    }));
    // press on a sticker to drag it; press anywhere else to stick a new one there (and drag it into place)
    let held: { p: Placed; dx: number; dy: number; id: number } | null = null;
    let queued = false;
    const at = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const band = frame === 'none' ? 0 : BAND;
      return { x: ((e.clientX - r.left) / r.width) * cv.width - band, y: ((e.clientY - r.top) / r.height) * cv.height - band };
    };
    cv.addEventListener('pointerdown', (e) => {
      if (!img.naturalWidth) return;
      const q = at(e);
      let hit = -1;
      for (let k = placed.length - 1; k >= 0; k--) if (Math.hypot(placed[k].x - q.x, placed[k].y - q.y) < placed[k].s * 0.55) { hit = k; break; }
      if (hit >= 0) {
        const p = placed.splice(hit, 1)[0];
        placed.push(p);
        held = { p, dx: p.x - q.x, dy: p.y - q.y, id: e.pointerId };
        this.audio.play('ui.tap');
      } else {
        const p: Placed = { k: pick, x: q.x, y: q.y, s: 110, r: (Math.random() - 0.5) * 0.5 };
        placed.push(p);
        held = { p, dx: 0, dy: 0, id: e.pointerId };
        this.audio.play('ui.sticker');
        this.haptics.pulse(8);
      }
      try { cv.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
      draw();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!held || held.id !== e.pointerId) return;
      const q = at(e);
      held.p.x = q.x + held.dx;
      held.p.y = q.y + held.dy;
      if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); }
    });
    const drop = (e: PointerEvent) => { if (held && held.id === e.pointerId) { held = null; draw(); } };
    cv.addEventListener('pointerup', drop);
    cv.addEventListener('pointercancel', drop);
    this.on(card, {
      undo: () => { placed.pop(); draw(); this.audio.play('ui.tap'); },
      save: () => {
        if (!placed.length && frame === 'none') { this.photoCard(i); return; }
        const list = loadPhotos(this.store);
        list.unshift(decorate(img, frame, placed).toDataURL('image/jpeg', 0.82));
        savePhotos(this.store, list);
        this.audio.play('ui.star', { semi: 7 });
        this.toast('Saved as a new photo');
        this.photoCard(0);
      },
      back: () => this.photoCard(i),
    });
  }

  settingsCard(back?: () => void): void {
    const s = this.save.settings;
    const tog = (k: string, on: boolean) => `<button class="wp-toggle hit" role="switch" aria-checked="${on}" data-t="${k}"></button>`;
    $('cards').innerHTML = `
      <div class="scrim hit" data-a="close"></div>
      <div class="wp-card card settings">
        <h2>Settings</h2>
        <label>${icon('music', 20)} Music <input type="range" class="wp-slider hit" min="0" max="1" step="0.05" value="${s.music}" data-s="music"></label>
        <label>${icon('sound', 20)} Sounds <input type="range" class="wp-slider hit" min="0" max="1" step="0.05" value="${s.sfx}" data-s="sfx"></label>
        <div class="line">${icon('haptics', 20)} Buzz ${tog('haptics', s.haptics)}</div>
        <div class="line">Calm motion ${tog('reducedMotion', !!s.reducedMotion)}</div>
        <div class="line">Blow into the mic for wishes ${tog('mic', s.mic)}</div>
        <div class="line"><span>Gentle mode <small>fewer surprises, softer wind</small></span> ${tog('gentle', s.gentle)}</div>
        <div class="line">Left-handed ${tog('leftHanded', s.leftHanded)}</div>
        <div class="line">Graphics <span class="seg">${(['auto', 'low', 'mid', 'high'] as const).map((t) => `<button class="hit ${s.tier === t ? 'on' : ''}" data-tier="${t}">${t === 'auto' ? 'Auto' : t === 'low' ? 'Low' : t === 'mid' ? 'Medium' : 'High'}</button>`).join('')}</span></div>
        <div class="line">Her name <button class="wp-btn small cream hit" data-a="rename">${esc(this.save.name)}</button></div>
        <div class="line">How to play <button class="wp-btn small clover hit" data-a="help">${icon('leaf', 18)} Help</button></div>
        <div class="line">About the game <button class="wp-btn small cream hit" data-a="credits">${icon('heart', 18)} Credits</button></div>
        <div class="line">Start over <button class="wp-btn small coral hit" data-a="reset">${icon('retry', 18)} Reset</button></div>
        <button class="wp-btn hit" data-a="close">${icon('check', 24)} Done</button>
        <p class="build">Wishpuff ${BUILD}</p>
      </div>`;
    const card = $('cards');
    card.querySelectorAll<HTMLInputElement>('[data-s]').forEach((el) => {
      const paint = () => el.style.setProperty('--v', `${Number(el.value) * 100}%`);
      paint();
      el.addEventListener('input', () => {
        (s as unknown as Record<string, number>)[el.dataset.s!] = Number(el.value);
        paint();
        this.applySettings();
      });
      el.addEventListener('change', () => { this.persist(); this.audio.play('ui.tap'); });
    });
    card.querySelectorAll<HTMLElement>('[data-t]').forEach((el) => el.addEventListener('click', () => {
      const k = el.dataset.t as 'haptics' | 'reducedMotion' | 'mic' | 'gentle' | 'leftHanded';
      (s as unknown as Record<string, boolean>)[k] = !(s as unknown as Record<string, boolean>)[k];
      el.setAttribute('aria-checked', String(!!(s as unknown as Record<string, boolean>)[k]));
      this.applySettings();
      this.persist();
      if (k === 'mic' && s.mic) void this.askForMic(el);
      this.audio.play((s as unknown as Record<string, boolean>)[k] ? 'ui.toggle.on' : 'ui.toggle.off');
    }));
    card.querySelectorAll<HTMLElement>('[data-tier]').forEach((el) => el.addEventListener('click', () => {
      s.tier = el.dataset.tier as Save['settings']['tier'];
      this.persist();
      const t: Tier = s.tier === 'auto' ? tierFor(gpuName(this.renderer)) : s.tier;
      this.governor = new Governor(t);
      this.governor.enabled = s.tier === 'auto';
      if (this.screen !== 'day') { this.stage.setTier(t); this.resize(); }
      this.settingsCard(back);
    }));
    this.on(card, {
      close: () => { card.innerHTML = ''; back?.(); },
      rename: () => this.nameCard(() => this.settingsCard(back)),
      help: () => this.helpCard(() => this.settingsCard(back)),
      credits: () => this.creditsCard(() => this.settingsCard(back)),
      reset: () => this.resetCard(() => this.settingsCard(back)),
    });
  }

  /** Who made it and with what. */
  creditsCard(back: () => void): void {
    $('cards').innerHTML = `
      <div class="scrim hit" data-a="back"></div>
      <div class="wp-card card credits">
        <h2>${icon('heart', 26)} Wishpuff</h2>
        <p>Made for a dandelion, and for everyone who looks after one.</p>
        <p class="small">Every picture, sound and song in the game is drawn or played by code: the dandelions, the critters, the worlds, ${esc(this.save.name)}'s little voice and the music.</p>
        <p class="small">Built with three.js, Vite and Capacitor.</p>
        <p class="small">Be gentle. Make a wish.</p>
        <p class="build">Wishpuff ${BUILD}</p>
        <button class="wp-btn hit" data-a="back">${icon('check', 22)} Lovely</button>
      </div>`;
    this.on($('cards'), { back });
  }

  /** Start over: forget every Day, Wish, Dandeling, thing owned and photo (the settings stay). Asks first. */
  resetCard(back: () => void): void {
    $('cards').innerHTML = `
      <div class="scrim hit" data-a="back"></div>
      <div class="wp-card card reset">
        <h2>Start over?</h2>
        <p>This forgets all of ${esc(this.save.name)}'s Days and stars, Wishes, Dandelings, things she owns, goals and photos.</p>
        <p class="small"><b>It cannot be undone.</b> Your settings stay as they are.</p>
        <div class="row">
          <button class="wp-btn hit" data-a="back">${icon('back', 22)} Keep everything</button>
          <button class="wp-btn coral hit" data-a="wipe">${icon('retry', 22)} Start over</button>
        </div>
      </div>`;
    this.on($('cards'), {
      back,
      wipe: () => {
        const fresh = freshSave();
        fresh.settings = this.save.settings;
        this.save = fresh;
        this.persist();
        try { this.store?.removeItem(BAK_KEY); } catch { /* fine */ }
        savePhotos(this.store, []);
        this.audio.play('ui.reset');
        window.setTimeout(() => location.reload(), 700);
      },
    });
  }

  /** How to play: every tool in a line. */
  helpCard(back: () => void): void {
    const rows: [string, string, string][] = [
      ['hand', 'Hands', 'Stroke her head SLOWLY to pet her. Tap bugs to flick them. Tap floating seeds to catch them. Press and hold beside her to cup her on that side.'],
      ['water', 'Watering can', 'Pick it, then press and hold over her pot. Not on her head!'],
      ['food', 'Compost tea', 'A snack for her soil, three a Day.'],
      ['jar', 'Glass jar', 'Covers her from everything for a few seconds. She needs air and sun, so not for long.'],
      ['shield', 'Leaf shield', 'Drag it to the side the wind comes from.'],
      ['umbrella', 'Umbrella', 'Keeps rain, hail and drips off her. A strong gust turns it inside out.'],
      ['tissue', 'Tissue', 'When she goes "ah... ah...", tap it just before the sneeze.'],
      ['ladybug', 'Dot', 'Sends Dot to munch an aphid.'],
      ['song', 'Song', 'Calms her (sing before thunder booms).'],
      ['bubbles', 'Bubbles', 'Children, kittens and birds would rather chase bubbles.'],
      ['lantern', 'Lantern', 'Light at night: she is braver, and moths go to it.'],
      ['blanket', 'Blanket', 'Keeps the frost off. Take it off for the sun.'],
      ['hat', 'Sun hat', 'Shade on a hot day.'],
      ['huddle', 'Huddle', 'She tucks her fluff in tight for a few seconds.'],
    ];
    $('cards').innerHTML = `
      <div class="scrim hit" data-a="back"></div>
      <div class="wp-card card help">
        <h2>How to look after ${esc(this.save.name)}</h2>
        <p class="small">Every seed on her head is fragile. Things coming show a marker at the edge first. Keep her four dials up: water, sun, food and joy. A sad, thirsty dandelion loses fluff more easily.</p>
        <div class="helprows">${rows.map(([ic, n, t]) => `<div class="hr"><span class="tl">${icon(TOOL_INFO[ic as keyof typeof TOOL_INFO]?.icon ?? ic, 22)}</span><div><b>${n}</b><br>${t}</div></div>`).join('')}</div>
        <button class="wp-btn hit" data-a="back">${icon('check', 22)} Got it</button>
      </div>`;
    this.on($('cards'), { back });
  }

  /** click handlers for [data-a] buttons inside an element */
  on(el: HTMLElement, acts: Record<string, () => void>): void {
    el.querySelectorAll<HTMLElement>('[data-a]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const f = acts[b.dataset.a!];
      if (!f) return;
      const a = b.dataset.a!;
      this.audio.play(a === 'close' || a === 'back' ? 'ui.close' : 'ui.tap');
      this.haptics.pulse(8);
      f();
    }));
  }
}

new App();
void DAYS_PER_WORLD;
