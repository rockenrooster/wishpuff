/**
 * WISHPUFF: the app. Screens (title, map, Day cards, pause, settings), the loop, input, saving, the updater.
 */
import * as THREE from 'three';
import type { Tier } from '../assets/art/lighting.ts';
import { icon } from '../assets/ui/icons.ts';
import type { DayDef, TaskDef } from '../sim/day.ts';
import { DAYS_PER_WORLD, WORLDS, allDays, dayById } from '../sim/days.ts';
import { AudioEngine, Haptics } from './audio.ts';
import { TOOL_INFO } from './hud.ts';
import { Play, type PlayResult } from './play.ts';
import { freshSave, loadSave, totalStars, writeSave, type Save } from './save.ts';
import { Stage } from './stage.ts';
import { Governor, PIXEL_CAP, gpuName, tierFor } from './tier.ts';

const params = new URLSearchParams(location.search);
const $ = (id: string) => document.getElementById(id)!;
declare const __BUILD__: string;
const BUILD = typeof __BUILD__ === 'string' && __BUILD__ ? `build ${__BUILD__}` : 'dev build';

interface UpdaterPlugin {
  check(): Promise<{ current: number; latest: number }>;
  install(): Promise<void>;
  addListener(event: 'progress', f: (e: { fraction: number }) => void): unknown;
}

type Screen = 'title' | 'map' | 'intro' | 'day' | 'end';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function taskText(t: TaskDef, name: string): string {
  const n = t.n ?? 1;
  switch (t.kind) {
    case 'water': return `Give ${name} ${n === 1 ? 'a drink' : `${n} drinks`}`;
    case 'pet': return `Pet her gently ${n} times`;
    case 'feed': return `Give her compost tea`;
    case 'catch': return `Catch ${n} floating seeds`;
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
  current: DayDef | null = null;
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
    (window as unknown as { __wp: unknown }).__wp = { allDays, dayById };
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
    if (this.play && !this.play.paused && this.screen === 'day') this.pauseMenu();
    this.audio.suspend();
    this.persist();
  }
  wake(): void {
    this.audio.resume();
    this.last = performance.now();
    if (this.screen === 'title') this.checkForUpdate();
  }

  back(exit: () => void): void {
    if ($('cards').innerHTML) {
      if (this.screen === 'day' && this.play?.paused) { this.resume(); return; }
      $('cards').innerHTML = '';
      if (this.screen === 'intro') { this.showMap(); return; }
      return;
    }
    if (this.screen === 'day') { this.pauseMenu(); return; }
    if (this.screen === 'map' || this.screen === 'end') { this.showTitle(); return; }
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
    if (el) el.innerHTML = this.updateButton();
  }

  // ---- input -------------------------------------------------------------------------------------

  bindInput(): void {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture?.(e.pointerId);
      if (this.screen === 'day' && this.play) this.play.pointerDown(e.pointerId, e.clientX, e.clientY);
      else if (this.screen === 'title') this.pokeTitle(e.clientX, e.clientY);
    });
    c.addEventListener('pointermove', (e) => { if (this.screen === 'day') this.play?.pointerMove(e.pointerId, e.clientX, e.clientY); });
    const up = (e: PointerEvent) => { if (this.screen === 'day') this.play?.pointerUp(e.pointerId); };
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
    if (this.play && (this.screen === 'day' || this.screen === 'end')) this.play.update(dt, this.time);
    else this.titleIdle(dt);
    this.stage.frame(this.time, dt);
    if (this.debug) $('debug').textContent = `${this.stage.tier} x${this.governor.scale} p90 ${this.governor.p90().toFixed(1)} ms ${this.play ? `t ${this.play.day.t.toFixed(1)} kept ${(this.play.day.kept * 100).toFixed(0)}%` : ''}`;
  }

  /** The title's gentle life: the light drifts through the day, a breeze now and then. */
  titleIdle(dt: number): void {
    const st = this.stage;
    st.clock = 0.42 + Math.sin(this.time * 0.05) * 0.1;
    st.night = 0;
    st.wind.set(Math.sin(this.time * 0.4) * 0.15, 0, 0.15);
    st.look.uniforms.uWind.value.set(Math.sin(this.time * 0.4) * 0.2, 0, 0);
    void dt;
  }

  // ---- screens -----------------------------------------------------------------------------------

  setScreen(s: Screen): void {
    this.screen = s;
    document.body.dataset.screen = s;
  }

  showTitle(): void {
    this.endPlay();
    this.setScreen('title');
    this.stage.setWorld(this.save.flags.world ? Number(this.save.flags.world) : 1);
    this.stage.setPuffStage(3);
    this.stage.puff.setLayout(0, this.stage.puff.seedsPer);
    this.stage.anim.setBase('idle');
    this.audio.startMusic('music.title');
    this.audio.setStems({ calm: 1, sparkle: 1, tension: 0, night: 0 });
    const stars = totalStars(this.save);
    $('screen').innerHTML = `
      <div class="title">
        <h1 class="logo"><span>Wish</span><span>puff</span></h1>
        <p class="sub">${esc(this.save.name)} is the most fragile dandelion in the world.</p>
        <div class="spacer"></div>
        <div id="upd">${this.updateButton()}</div>
        ${this.homeScreenHint()}
        <button class="wp-btn big hit" data-a="play">${icon('play', 30)} Play</button>
        <div class="row">
          <button class="wp-btn round clover hit" data-a="settings" aria-label="Settings">${icon('settings', 26)}</button>
          <div class="wp-pill stars">${icon('star', 18)} ${stars}</div>
          <div class="wp-pill wishes">${icon('wish', 18)} ${this.save.wishes}</div>
        </div>
        <p class="build">${BUILD}</p>
      </div>`;
    this.on($('screen'), {
      play: () => (this.save.name && this.save.flags.named ? this.showMap() : this.nameCard(() => this.showMap())),
      settings: () => this.settingsCard(),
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
        <span class="nm">${esc(d.name)}</span></button>`;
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
    const tools = ['hand', ...d.tools].map((t) => `<span class="tl" title="${TOOL_INFO[t as keyof typeof TOOL_INFO].name}">${icon(TOOL_INFO[t as keyof typeof TOOL_INFO].icon, 22)}</span>`).join('');
    const best = this.save.days[d.id];
    $('cards').innerHTML = `
      <div class="scrim hit" data-a="close"></div>
      <div class="wp-card card intro">
        <div class="dayn">${WORLDS[d.world - 1].name} · ${d.stage === 'wish' ? 'Wish Day' : `Day ${d.n}`}${d.boss ? ' · Big Day!' : ''}</div>
        <h2>${esc(d.name)}</h2>
        <p class="story">${esc(d.story.replace(/\bPuff\b/g, this.save.name))}</p>
        ${d.tasks.length ? `<ul class="tasks">${d.tasks.map((t) => `<li>${icon('star', 16)} ${esc(taskText(t, this.save.name))}</li>`).join('')}</ul>` : ''}
        <div class="tools">${tools}</div>
        ${best ? `<div class="best">${[0, 1, 2].map((i) => `<i class="${i < best.stars ? 'on' : ''}">${icon('star', 18)}</i>`).join('')} best ${Math.round(best.best * 100)}%</div>` : ''}
        <div class="row">
          <button class="wp-btn cream hit" data-a="close">${icon('back', 22)}</button>
          <button class="wp-btn big hit" data-a="start">${icon('play', 28)} Start</button>
        </div>
      </div>`;
    this.on($('cards'), { close: () => { $('cards').innerHTML = ''; this.showMap(d.world); }, start: () => this.startDay(d) });
  }

  startDay(d: DayDef): void {
    $('cards').innerHTML = '';
    $('screen').innerHTML = '';
    this.endPlay();
    this.current = d;
    this.setScreen('day');
    if (this.stage.world !== d.world) this.stage.setWorld(d.world);
    const p = new Play(this.stage, d, this.audio, this.haptics, this.reducedMotion);
    p.onEnd = (r) => this.endCard(d, r);
    p.onPause = () => this.pauseMenu();
    this.play = p;
  }

  endPlay(): void {
    if (this.play) {
      this.play.dispose();
      this.play = null;
    }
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
    const prev = this.save.days[d.id];
    const rec = { stars: Math.max(prev?.stars ?? 0, r.stars), best: Math.max(prev?.best ?? 0, r.kept), plays: (prev?.plays ?? 0) + 1 };
    this.save.days[d.id] = rec;
    this.save.wishes += r.wishes;
    this.save.stats.caught = (this.save.stats.caught ?? 0) + r.caught;
    this.persist();
    const all = allDays();
    const i = all.findIndex((x) => x.id === d.id);
    const next = all[i + 1];
    const nextOpen = next && (next.world === d.world || next.n === 1);
    this.audio.play(`sfx.end.${r.stars}`);
    this.audio.duck(-6, 0.2, 1.5, 1.5);
    const fluff = this.play?.day.n ? `<div class="kept"><b>${Math.round(r.kept * 100)}%</b> of her fluff kept</div>` : '';
    $('cards').innerHTML = `
      <div class="scrim"></div>
      <div class="wp-card card end">
        <div class="dayn">${d.stage === 'wish' ? 'Wish Day' : `Day ${d.n}`} · ${esc(d.name)}</div>
        <h2>${r.stars === 3 ? 'Perfect day!' : r.stars === 2 ? 'Lovely day!' : r.stars === 1 ? 'Good night, ' + esc(this.save.name) : `${esc(this.save.name)} is a little bald today`}</h2>
        <div class="bigstars">${[0, 1, 2].map((k) => `<i class="${k < r.stars ? 'on' : ''}" style="animation-delay:${0.3 + k * 0.35}s">${icon('star', 54)}</i>`).join('')}</div>
        ${fluff}
        ${d.tasks.length ? `<ul class="tasks">${d.tasks.map((t, k) => `<li class="${r.tasks[k] ? 'ok' : ''}">${icon(r.tasks[k] ? 'check' : 'close', 16)} ${esc(taskText(t, this.save.name))}</li>`).join('')}</ul>` : ''}
        <div class="gain">${icon('wish', 22)} +${r.wishes} wishes</div>
        <div class="row">
          <button class="wp-btn cream hit" data-a="map">${icon('map', 24)}</button>
          <button class="wp-btn sky hit" data-a="retry">${icon('retry', 24)}</button>
          ${next && nextOpen ? `<button class="wp-btn big hit" data-a="next">${icon('next', 28)} Next</button>` : ''}
        </div>
      </div>`;
    this.on($('cards'), {
      map: () => { $('cards').innerHTML = ''; this.showMap(d.world); },
      retry: () => this.startDay(d),
      next: () => { $('cards').innerHTML = ''; this.intro(next!); },
    });
    for (let k = 0; k < r.stars; k++) window.setTimeout(() => { this.audio.play('ui.star', { semi: k * 4 }); this.haptics.pulse(15); }, 300 + k * 350);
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
        <div class="line">Graphics <span class="seg">${(['auto', 'low', 'mid', 'high'] as const).map((t) => `<button class="hit ${s.tier === t ? 'on' : ''}" data-tier="${t}">${t === 'auto' ? 'Auto' : t === 'low' ? 'Low' : t === 'mid' ? 'Medium' : 'High'}</button>`).join('')}</span></div>
        <div class="line">Her name <button class="wp-btn small cream hit" data-a="rename">${esc(this.save.name)}</button></div>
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
      const k = el.dataset.t as 'haptics' | 'reducedMotion';
      (s as unknown as Record<string, boolean>)[k] = !(s as unknown as Record<string, boolean>)[k];
      el.setAttribute('aria-checked', String(!!(s as unknown as Record<string, boolean>)[k]));
      this.applySettings();
      this.persist();
      this.audio.play('ui.tap');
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
    });
  }

  /** click handlers for [data-a] buttons inside an element */
  on(el: HTMLElement, acts: Record<string, () => void>): void {
    el.querySelectorAll<HTMLElement>('[data-a]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const f = acts[b.dataset.a!];
      if (!f) return;
      this.audio.play('ui.tap');
      this.haptics.pulse(8);
      f();
    }));
  }
}

new App();
void DAYS_PER_WORLD;
