/**
 * The set-building kit: primitives merged into one geometry per set, painted by one shader with procedural patterns
 * (ART_AUDIO.md 1.8). A primitive carries its albedo and a material (pattern, gloss, two parameters); the shader
 * draws wood, terracotta, soil, wallpaper, ceramic, metal, knit, moss, bark, stone and the rest from the primitive's own
 * object-space position, so nothing needs a texture.
 *
 *   const b = new Builder();
 *   b.add(new THREE.BoxGeometry(4, 0.2, 2), { color: 0xf4ead8, pat: PAT.wood }, matrix);
 *   const mesh = b.mesh(look);     one draw call
 */
import * as THREE from 'three';
import { GLSL_DEPTH_FS, GLSL_HEAD_FS, GLSL_HEAD_VS, GLSL_LIGHT } from './lighting.ts';
import type { Look } from './look.ts';

export const PAT = {
  plain: 0, wood: 1, terracotta: 2, soil: 3, wallpaper: 4, ceramic: 5, metal: 6, knit: 7, moss: 8, bark: 9,
  stone: 10, grass: 11, fabric: 12, paint: 13, snow: 14, frost: 15, leaf: 16, brick: 17, cloth: 18, gloss: 19,
} as const;

export interface Paint {
  color: number;
  pat?: number;
  /** 0 matte .. 1 glossy */
  gloss?: number;
  /** pattern parameters (stripe colour, scale...) */
  p1?: number;
  p2?: number;
  /** a second colour for two-colour patterns (sRGB hex) */
  color2?: number;
  /** emissive strength (a lamp, the stove's glow) */
  glow?: number;
}

const VS = /* glsl */ `${GLSL_HEAD_VS}
in vec3 position; in vec3 normal; in vec3 aColor; in vec3 aColor2; in vec4 aMat; in vec3 aLocal;
out vec3 vWorld; out vec3 vNormal; out vec3 vColor; out vec3 vColor2; out vec4 vMat; out vec3 vLocal;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz; vNormal = normalize(mat3(modelMatrix) * normal);
  vColor = aColor; vColor2 = aColor2; vMat = aMat; vLocal = aLocal;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FS = /* glsl */ `${GLSL_HEAD_FS}
${GLSL_LIGHT}
uniform float uWet;
in vec3 vWorld; in vec3 vNormal; in vec3 vColor; in vec3 vColor2; in vec4 vMat; in vec3 vLocal;
void main(){
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  int pat = int(vMat.x + 0.5);
  float gloss = fract(vMat.y);
  float glow = floor(vMat.y) / 10.0;
  float p1 = vMat.z, p2 = vMat.w;
  vec3 alb = vColor;
  vec3 p = vLocal;
  float ao = 1.0;
  float spec = 0.04 + gloss * 0.5, shin = mix(8.0, 140.0, gloss), refl = gloss * 0.4, trans = 0.0, rim = 0.2;
  if (pat == 1) {                                     // painted wood: planks, grain, a few chips showing the wood
    // planks run along x; grain streaks along them; a few small chips where the paint wore off
    float plank = floor(p.z * 1.4 + 0.5);
    float g = vnoise(vec2(p.x * 2.5 + plank * 7.1, p.z * 30.0 + plank * 3.0)) * 0.6 + vnoise(vec2(p.x * 0.8, p.z * 9.0)) * 0.4;
    alb *= 0.93 + 0.08 * g;
    float seam = smoothstep(0.025, 0.0, abs(fract(p.z * 1.4 + 0.5) - 0.5) - 0.475);
    alb *= 1.0 - seam * 0.22;
    float chip = smoothstep(0.86, 0.9, vnoise(p.xz * vec2(11.0, 15.0) + p.y * 3.0)) * smoothstep(0.55, 0.7, vnoise(p.xz * 2.0));
    alb = mix(alb, vColor2, chip * 0.7);
  } else if (pat == 2) {                              // terracotta: speckles, darker when wet near the bottom
    float sp = step(0.86, hash13(floor(p * 60.0)));
    alb *= 0.92 + 0.12 * vnoise(p.xy * 6.0 + p.z * 4.0);
    alb = mix(alb, alb * 0.75, sp * 0.4);
    alb = mix(alb, alb * vec3(0.72, 0.62, 0.58), uWet * smoothstep(0.5, 0.0, p.y) * 0.7);
  } else if (pat == 3) {                              // soil: crumbs and a wet sheen
    float c = vnoise(p.xz * 16.0) * 0.6 + vnoise(p.xz * 45.0) * 0.4;
    alb *= 0.65 + 0.55 * c;
    alb = mix(alb, alb * 0.55, uWet);
    spec = 0.05 + uWet * 0.4; shin = 60.0; refl = uWet * 0.15;
    ao = 0.7 + 0.3 * c;
  } else if (pat == 4) {                              // wallpaper: cream with tiny flowers in a half-drop grid
    vec2 q = vec2(p.x, p.y) * p1;
    vec2 cell = floor(q + vec2(0.0, floor(q.x) * 0.5));
    vec2 f = fract(q + vec2(0.0, floor(q.x) * 0.5)) - 0.5;
    float a = atan2z(f.y, f.x);
    float flower = smoothstep(0.22, 0.18, length(f) - 0.06 * cos(a * 5.0));
    float centre = smoothstep(0.07, 0.04, length(f));
    alb = mix(alb, vColor2, flower * 0.75);
    alb = mix(alb, vec3(1.0, 0.86, 0.45), centre);
    // faint stripes
    alb *= 0.97 + 0.03 * step(0.5, fract(p.x * p1 * 0.5));
  } else if (pat == 5) {                              // glazed ceramic with a band or dots
    float band = step(abs(p.y - p1), 0.03 + p2 * 0.04);
    float dots = p2 > 0.5 ? smoothstep(0.32, 0.25, length(fract(vec2(atan2z(p.x, p.z) * 2.5, p.y * 8.0)) - 0.5)) : 0.0;
    alb = mix(alb, vColor2, max(band, dots));
    spec = 0.7; shin = 120.0; refl = 0.35;
  } else if (pat == 6) {                              // metal: brushed, a soft sheen
    alb *= 0.92 + 0.08 * vnoise(vec2(p.y * 80.0, atan2z(p.x, p.z) * 3.0));
    spec = 0.9; shin = 60.0; refl = 0.6;
  } else if (pat == 7) {                              // knitted wool: rows of little vees, stripes of colour2
    vec2 q = vec2(atan2z(p.x, p.z) * 9.0, p.y * 22.0);
    float v = abs(fract(q.x) - 0.5) * 2.0;
    float row = fract(q.y + v * 0.5);
    alb *= 0.82 + 0.22 * smoothstep(0.0, 0.5, row) * smoothstep(1.0, 0.6, row);
    alb = mix(alb, vColor2, step(0.5, fract(p.y * p1)) * step(0.01, p1));
    rim = 0.6;
  } else if (pat == 8) {                              // moss: soft and lumpy
    float m = vnoise(p.xz * 12.0 + p.y * 6.0) * 0.6 + vnoise(p.xz * 40.0) * 0.4;
    alb *= 0.7 + 0.5 * m; rim = 0.7; trans = 0.2;
  } else if (pat == 9) {                              // bark: vertical furrows
    float f = vnoise(vec2(atan2z(p.x, p.z) * 4.0, p.y * 1.2)) * 0.7 + vnoise(vec2(atan2z(p.x, p.z) * 12.0, p.y * 5.0)) * 0.3;
    alb *= 0.6 + 0.6 * f; ao = 0.6 + 0.4 * f;
  } else if (pat == 10) {                             // stone: blotchy, a little lichen
    float s = vnoise(p.xy * 3.0 + p.z * 2.0) * 0.6 + vnoise(p.xz * 11.0) * 0.4;
    alb *= 0.78 + 0.35 * s;
    alb = mix(alb, vec3(0.75, 0.8, 0.45), smoothstep(0.72, 0.8, vnoise(p.xz * 5.0 + 3.0)) * 0.5);
  } else if (pat == 11) {                             // grass ground: dark-light patches
    float g = vnoise(p.xz * 2.0) * 0.6 + vnoise(p.xz * 9.0) * 0.4;
    alb *= 0.8 + 0.3 * g;
  } else if (pat == 12 || pat == 18) {                // fabric: a weave, plaid with colour2
    float w = sin(p.x * 220.0) * sin(p.y * 220.0 + p.z * 220.0) * 0.5 + 0.5;
    alb *= 0.94 + 0.06 * w;
    if (pat == 18) { float pl = max(step(0.7, fract(p.x * p1)), step(0.7, fract(p.z * p1 + p.y * p1))); alb = mix(alb, vColor2, pl * 0.6); }
    rim = 0.5;
  } else if (pat == 13) {                             // painted wall: soft roller texture
    alb *= 0.97 + 0.05 * vnoise(p.xy * 8.0);
  } else if (pat == 14) {                             // snow: bright, sparkly
    alb *= 0.95 + 0.05 * vnoise(p.xz * 20.0);
    spec = 0.6; shin = 90.0; rim = 0.6;
    alb += vec3(1.0) * step(0.985, hash13(floor(p * 140.0))) * 0.6;
  } else if (pat == 15) {                             // frost on glass: feathery
    float f = vnoise(p.xy * 18.0) * 0.5 + vnoise(p.xy * 60.0) * 0.5;
    alb = mix(alb, vec3(0.95, 0.98, 1.0), smoothstep(0.45, 0.8, f) * p1);
  } else if (pat == 16) {                             // leaf: veins
    float v = smoothstep(0.08, 0.0, abs(fract(p.x * 8.0 + abs(p.z) * 4.0) - 0.5) - 0.45);
    alb = mix(alb, alb * 1.35, v * 0.4); trans = 0.45; spec = 0.25; shin = 50.0;
  } else if (pat == 17) {                             // brick
    vec2 q = vec2(p.x * 3.0, p.y * 6.0);
    q.x += step(1.0, mod(floor(q.y), 2.0)) * 0.5;
    vec2 f = fract(q);
    float mortar = max(smoothstep(0.06, 0.0, f.y), smoothstep(0.04, 0.0, f.x));
    alb *= 0.85 + 0.2 * hash12(floor(q));
    alb = mix(alb, vColor2, mortar);
  } else if (pat == 19) {
    spec = 0.8; shin = 150.0; refl = 0.4;
  } else {
    alb *= 0.96 + 0.06 * vnoise(p.xy * 5.0 + p.z * 3.0);
  }
  Surf s; s.albedo = alb; s.n = n; s.wrap = 0.45; s.shin = shin; s.spec = spec; s.refl = refl;
  s.trans = trans; s.rim = rim; s.ao = ao; s.transCol = alb;
  vec3 col = shade(s, vWorld) + vColor * glow * 2.0;
  fragColor = finish(col, vWorld);
}`;

const DEPTH_VS = /* glsl */ `${GLSL_HEAD_VS}
in vec3 position;
void main(){ gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`;

/** Merges painted primitives into one geometry. */
export class Builder {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private col2: number[] = [];
  private mat: number[] = [];
  private loc: number[] = [];
  private idx: number[] = [];
  private c = new THREE.Color();

  add(g: THREE.BufferGeometry, paint: Paint, m?: THREE.Matrix4): this {
    const geo = g.index ? g : g;
    const p = geo.getAttribute('position');
    if (!geo.getAttribute('normal')) geo.computeVertexNormals();
    const n = geo.getAttribute('normal');
    const base = this.pos.length / 3;
    const v = new THREE.Vector3(), nn = new THREE.Vector3();
    const nm = m ? new THREE.Matrix3().getNormalMatrix(m) : null;
    this.c.set(paint.color); // three converts sRGB hex to linear itself
    const c1 = [this.c.r, this.c.g, this.c.b];
    this.c.set(paint.color2 ?? paint.color);
    const c2 = [this.c.r, this.c.g, this.c.b];
    const matv = [paint.pat ?? 0, Math.floor((paint.glow ?? 0) * 10) + Math.min(0.99, paint.gloss ?? 0.1), paint.p1 ?? 0, paint.p2 ?? 0];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      this.loc.push(v.x, v.y, v.z);
      if (m) v.applyMatrix4(m);
      nn.fromBufferAttribute(n, i);
      if (nm) nn.applyMatrix3(nm).normalize();
      this.pos.push(v.x, v.y, v.z);
      this.nor.push(nn.x, nn.y, nn.z);
      this.col.push(...c1);
      this.col2.push(...c2);
      this.mat.push(...matv);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(base + geo.index.getX(i));
    else for (let i = 0; i < p.count; i++) this.idx.push(base + i);
    g.dispose();
    return this;
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aColor2', new THREE.Float32BufferAttribute(this.col2, 3));
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.mat, 4));
    g.setAttribute('aLocal', new THREE.Float32BufferAttribute(this.loc, 3));
    g.setIndex(this.idx);
    return g;
  }

  /** One mesh with the paint shader; it casts shadows when `caster`. `wet` is shared (soil and pot darken). */
  mesh(look: Look, opts: { caster?: boolean; wet?: { value: number } } = {}): THREE.Mesh {
    const geo = this.geometry();
    const mat = paintMaterial(look, opts.wet);
    const mesh = new THREE.Mesh(geo, mat);
    if (opts.caster && look.fx.shadows) look.addCaster(mesh, depthMaterial());
    return mesh;
  }
}

const sharedWet = { value: 0 };
export function paintMaterial(look: Look, wet = sharedWet): THREE.RawShaderMaterial {
  return new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS,
    uniforms: { ...look.uniforms, uWet: wet }, defines: { ...look.defines }, side: THREE.DoubleSide,
  });
}
let depthMat: THREE.RawShaderMaterial | null = null;
export function depthMaterial(): THREE.RawShaderMaterial {
  return (depthMat ??= new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: DEPTH_VS, fragmentShader: GLSL_DEPTH_FS, colorWrite: false, side: THREE.DoubleSide }));
}

// ---- small geometry helpers --------------------------------------------------------------------

export const M = {
  /** translate, rotate (x, y, z radians, order XYZ), scale */
  at(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): THREE.Matrix4 {
    return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  },
};

/** A rounded box (bevelled by `r`). */
export function roundBox(w: number, h: number, d: number, r = 0.04, seg = 3): THREE.BufferGeometry {
  // a box whose vertices are pushed onto a rounded shape: a sphere-ish corner per vertex
  const g = new THREE.BoxGeometry(w, h, d, Math.max(2, seg * 2), Math.max(2, seg * 2), Math.max(2, seg * 2));
  const p = g.getAttribute('position');
  const v = new THREE.Vector3(), inner = new THREE.Vector3();
  const hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    inner.set(THREE.MathUtils.clamp(v.x, -hw, hw), THREE.MathUtils.clamp(v.y, -hh, hh), THREE.MathUtils.clamp(v.z, -hd, hd));
    const off = v.clone().sub(inner);
    if (off.lengthSq() > 1e-12) off.setLength(r);
    p.setXYZ(i, inner.x + off.x, inner.y + off.y, inner.z + off.z);
  }
  g.computeVertexNormals();
  return g;
}

/** A lathe from a profile of [radius, height] points. */
export function lathe(points: [number, number][], seg = 32): THREE.BufferGeometry {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg);
}
