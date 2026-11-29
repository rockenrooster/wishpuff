/**
 * The stage: the three.js scene of a Day (and the title): the world's set, the sky, Puff in her pot, flying seeds,
 * effects. It shows the sim's state and never decides anything (TECH.md section 2).
 */
import * as THREE from 'three';
import { WORLD_LIGHT, applyRig, rigAt, sunDir, type Rig, type Tier } from '../assets/art/lighting.ts';
import { createLook, type Look } from '../assets/art/look.ts';
import { createDandelions, createFlyingSeeds, type DandelionField, type FlyingSeeds } from '../assets/art/puff.ts';
import { POT, buildPot, type WorldSet } from '../assets/art/sets.ts';
import { SETS } from '../assets/art/worlds.ts';
import { createSky, type Sky } from '../assets/art/sky.ts';
import { buildGlasses, buildHat, buildNeck } from '../assets/art/wardrobe.ts';
import { PuffAnimator, applyPose } from './puffAnim.ts';

/** the moon's light: high, from the back right */
const MOON_KEY = new THREE.Vector3(0.4, 0.75, -0.55).normalize();

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  look: Look;
  tier: Tier;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
  sky: Sky;
  set: WorldSet | null = null;
  world = 1;
  pot: THREE.Mesh | null = null;
  wet = { value: 0 };
  puff: DandelionField;
  flying: FlyingSeeds;
  anim = new PuffAnimator();
  /** the Day's clock 0 (dawn) .. 1 (dusk), and how much of night (0..1) */
  clock = 0.35;
  night = 0;
  flash = 0;
  /** haze multiplier (the Meadow looks far down the hill) */
  fogK = 1;
  /** what she wears: a hat id ('' none), a pot id, glasses and a neck thing ('' none) */
  outfit = { hat: '', pot: 'terracotta', face: '', neck: '' };
  private hat: THREE.Mesh | null = null;
  private faceM: THREE.Mesh | null = null;
  private neckM: THREE.Mesh | null = null;
  private hq = new THREE.Quaternion();
  private hp = new THREE.Vector3();
  private hy = new THREE.Vector3();
  /** the wind at Puff (x, z) and gustiness */
  wind = new THREE.Vector3();
  private rig: Rig = { ...WORLD_LIGHT[0].keys[1] };
  private key = new THREE.Vector3();
  private lastKey = new THREE.Vector3();
  private w = 1;
  private h = 1;
  private pr = 1;

  constructor(renderer: THREE.WebGLRenderer, tier: Tier) {
    this.renderer = renderer;
    this.tier = tier;
    this.look = createLook(renderer, tier);
    this.sky = createSky(this.look);
    this.puff = createDandelions(this.look, { capacity: 1, seeds: tier === 'low' ? 130 : 170, bristles: tier === 'high' ? 20 : tier === 'mid' ? 16 : 12, hero: true });
    this.flying = createFlyingSeeds(this.look, 400, tier === 'low' ? 10 : 14);
    this.build();
  }

  private build(): void {
    this.scene.add(this.sky.object3d);
    this.scene.add(this.puff.object3d);
    this.scene.add(this.flying.object3d);
    this.setWorld(1);
  }

  setWorld(id: number): void {
    if (this.set) {
      this.scene.remove(this.set.group);
      this.set.dispose();
    }
    if (this.pot) {
      this.scene.remove(this.pot);
      this.look.removeCaster(this.pot);
      this.pot.geometry.dispose();
    }
    this.world = id;
    const make = SETS[id] ?? SETS[1];
    this.set = make(this.look);
    this.scene.add(this.set.group);
    this.pot = buildPot(this.look, this.wet, this.outfit.pot);
    this.scene.add(this.pot);
    const d = this.puff.dandy(0);
    d.x = 0; d.y = POT.soil; d.z = 0;
    this.camera.position.copy(this.set.camPos);
    this.camera.lookAt(this.set.camTarget);
    this.lastKey.set(0, 0, 0);
  }

  setTier(tier: Tier): void {
    if (tier === this.tier) return;
    this.tier = tier;
    this.scene.clear();
    this.puff.dispose();
    this.flying.dispose();
    this.sky.dispose();
    this.set?.dispose();
    this.set = null;
    this.look.dispose();
    this.look = createLook(this.renderer, tier);
    this.sky = createSky(this.look);
    this.puff = createDandelions(this.look, { capacity: 1, seeds: tier === 'low' ? 130 : 170, bristles: tier === 'high' ? 20 : tier === 'mid' ? 16 : 12, hero: true });
    this.flying = createFlyingSeeds(this.look, 400, tier === 'low' ? 10 : 14);
    this.scene.add(this.sky.object3d, this.puff.object3d, this.flying.object3d);
    const w = this.world;
    this.world = 0;
    this.setWorld(w);
    const o = this.outfit;
    this.outfit = { hat: '', pot: o.pot, face: '', neck: '' };
    this.hat = null;
    this.faceM = null;
    this.neckM = null;
    this.setOutfit(o.hat, o.pot, o.face, o.neck);
    this.resize(this.w, this.h, this.pr);
  }

  resize(w: number, h: number, pixelRatio: number): void {
    this.w = w; this.h = h; this.pr = pixelRatio;
    this.look.setSize(w, h, pixelRatio);
    this.camera.aspect = w / h;
    // keep the same width of the diorama on any screen: narrower screens get a wider vertical angle
    const wantW = 3.3;
    const dist = this.camera.position.distanceTo(this.set?.camTarget ?? new THREE.Vector3());
    const vfov = 2 * Math.atan(wantW / 2 / this.camera.aspect / dist);
    this.camera.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(vfov), 30, 52);
    this.camera.updateProjectionMatrix();
  }

  /** Light: the world's rig at the clock, the key following the sun. */
  private light(): void {
    const wl = WORLD_LIGHT[this.world === 6 ? 2 : (this.world - 1) % WORLD_LIGHT.length];
    rigAt(wl, this.clock, this.night, this.rig);
    sunDir(this.clock, this.key, this.world === 5 ? 0.7 : 1);
    if (this.night > 0) {
      // the moon: high, from the back right
      this.key.lerp(MOON_KEY, this.night).normalize();
    }
    applyRig(this.look.uniforms, this.rig, this.key, this.flash);
    this.look.uniforms.uFogDensity.value *= this.fogK;
    this.look.uniforms.uDapple.value = wl.dapple;
    this.look.fx.bloom = this.rig.bloom;
    // the shadows follow the sun every frame it moves (re-aiming them only now and then made them step across)
    if (this.set && !this.lastKey.equals(this.key)) {
      this.look.fitShadow(this.set.shadowBounds);
      this.lastKey.copy(this.key);
    }
  }

  /** Dress her: a hat ('' for none), a pot, glasses and a neck thing ('' for none). */
  setOutfit(hat: string, pot: string, face = '', neck = ''): void {
    const potChanged = pot !== this.outfit.pot;
    this.outfit = { hat, pot, face, neck };
    if (this.hat) { this.scene.remove(this.hat); this.hat.geometry.dispose(); this.hat = null; }
    const h = buildHat(this.look, hat);
    if (h) { this.hat = h; this.scene.add(h); }
    if (this.faceM) { this.scene.remove(this.faceM); this.faceM.geometry.dispose(); this.faceM = null; }
    const g = buildGlasses(this.look, face);
    if (g) { this.faceM = g; this.scene.add(g); }
    if (this.neckM) { this.scene.remove(this.neckM); this.neckM.geometry.dispose(); this.neckM = null; }
    const nk = buildNeck(this.look, neck);
    if (nk) { this.neckM = nk; this.scene.add(nk); }
    if (potChanged && this.pot) {
      const x = this.pot.position.x;
      this.scene.remove(this.pot);
      this.look.removeCaster(this.pot);
      this.pot.geometry.dispose();
      this.pot = buildPot(this.look, this.wet, pot);
      this.pot.position.x = x;
      this.scene.add(this.pot);
    }
  }

  frame(time: number, dt: number): void {
    this.light();
    // the sky is always round the camera (the flight climbs far above the diorama)
    this.sky.object3d.position.copy(this.camera.position);
    this.set?.update(time, dt, this.wind);
    const pose = this.anim.update(dt);
    const d = this.puff.dandy(0);
    applyPose(pose, d);
    // the wind bends her stem (and sways it a little on its own)
    d.bendX += this.wind.x * 0.18;
    d.bendZ += this.wind.y * 0.1;
    this.puff.update(time);
    if (this.hat) {
      const r = this.puff.head(0, this.hp);
      this.puff.headQuat(0, this.hq);
      this.hy.set(0, 1, 0).applyQuaternion(this.hq);
      this.hat.position.copy(this.hp).addScaledVector(this.hy, r * 0.82);
      this.hat.quaternion.copy(this.hq);
      this.hat.scale.setScalar((r / 0.33) * (d.stage === 3 ? 0.95 : 0.85));
      this.hat.visible = !d.hidden;
    }
    if (this.faceM) {
      const r = this.puff.head(0, this.hp);
      this.puff.headQuat(0, this.faceM.quaternion);
      this.faceM.position.copy(this.hp);
      this.faceM.scale.setScalar(r / 0.33);
      this.faceM.visible = !d.hidden && d.stage !== 0;
    }
    if (this.neckM) {
      // where her stem meets her head
      const r = this.puff.head(0, this.hp);
      this.puff.headQuat(0, this.neckM.quaternion);
      this.hy.set(0, 1, 0).applyQuaternion(this.neckM.quaternion);
      this.neckM.position.copy(this.hp).addScaledVector(this.hy, -r * 0.82);
      this.neckM.scale.setScalar(r / 0.33);
      this.neckM.visible = !d.hidden && d.stage !== 0;
    }
    this.flying.commit();
    this.look.render(this.scene, this.camera, time);
  }

  /** Puff's growth stage, as the field's numbers. */
  setPuffStage(stage: number, open = 1): void {
    const d = this.puff.dandy(0);
    d.stage = stage;
    d.open = open;
  }
}
