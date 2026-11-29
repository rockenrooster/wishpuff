/**
 * The sky dome (ART_AUDIO.md 1.8): a gradient from the horizon to the zenith, the sun's or moon's glow, soft moving
 * clouds that darken with the weather, stars and a moon at night, and a lightning flash. It reads the shared light
 * uniforms (uZenith, uHorizon, uCloudCol, uGlowCol, uNight, uSunDir, uOvercast, uFlash).
 */
import * as THREE from 'three';
import { GLSL_NOISE, GLSL_TONE } from './lighting.ts';
import type { Look } from './look.ts';

const VS = /* glsl */ `precision highp float;
uniform mat4 projectionMatrix; uniform mat4 viewMatrix; uniform mat4 modelMatrix;
in vec3 position;
out vec3 vDir;
void main(){
  vDir = position;
  vec4 p = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

const FS = /* glsl */ `precision highp float;
uniform vec3 uZenith, uHorizon, uCloudCol, uGlowCol, uSunDir;
uniform float uNight, uOvercast, uFlash, uTime, uCloudK;
${GLSL_NOISE}
#ifdef DIRECT_OUT
${GLSL_TONE}
#endif
in vec3 vDir; out vec4 fragColor;
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHorizon, uZenith, smoothstep(-0.05, 0.6, h));
  // a warm band near the horizon
  col = mix(col, uHorizon * 1.08, smoothstep(0.25, 0.0, abs(h - 0.04)) * 0.35);
  // the sun (or the moon at night): disc and glow
  vec3 sd = normalize(uSunDir);
  float c = max(dot(d, sd), 0.0);
  float disc = smoothstep(0.9994, 0.9997, c);
  col += uGlowCol * (pow(c, 8.0) * 0.45 + pow(c, 64.0) * 0.8) * (1.0 - uOvercast * 0.7);
  vec3 moonDir = normalize(vec3(-sd.x, max(0.25, sd.y), sd.z));
  float mc = max(dot(d, moonDir), 0.0);
  float moon = smoothstep(0.99935, 0.99965, mc) * uNight;
  // a crescent: the moon minus a shifted disc
  float bite = smoothstep(0.99945, 0.99975, max(dot(d, normalize(moonDir + vec3(0.012, 0.006, 0.0))), 0.0));
  col += vec3(1.0, 0.97, 0.88) * max(0.0, moon - bite * 0.85) * 1.6 + vec3(0.6, 0.7, 1.0) * pow(mc, 40.0) * 0.25 * uNight;
  col += uGlowCol * disc * 3.0 * (1.0 - uNight) * (1.0 - uOvercast);
  // stars
  if (uNight > 0.01) {
    vec2 sp = vec2(atan(d.x, (d.x == 0.0 && d.z == 0.0) ? 1.0 : d.z) * 40.0, h * 80.0);
    vec2 cell = floor(sp);
    vec2 f = fract(sp) - 0.5;
    float r = hash12(cell);
    float tw = 0.6 + 0.4 * sin(uTime * (1.5 + r * 3.0) + r * 40.0);
    float star = smoothstep(0.08, 0.0, length(f - (hash22(cell) - 0.5) * 0.6)) * step(0.86, r) * tw;
    col += vec3(1.0, 0.96, 0.9) * star * uNight * smoothstep(0.02, 0.2, h) * 1.4;
  }
  // clouds: soft fbm sheets drifting across, more and darker when overcast
  vec2 cp = d.xz / max(h + 0.18, 0.06) * 0.9 + vec2(uTime * 0.012, uTime * 0.004);
  float n = fbm(cp * 1.3) * 0.65 + fbm(cp * 3.1 + 7.0) * 0.35;
  float cover = mix(0.56, 0.3, uOvercast) - uCloudK * 0.08;
  float cl = smoothstep(cover, cover + 0.22, n) * smoothstep(-0.02, 0.18, h);
  vec3 ccol = mix(uCloudCol, uCloudCol * 0.55 + uZenith * 0.2, uOvercast);
  // lit edges toward the sun
  ccol += uGlowCol * pow(c, 4.0) * 0.35 * (1.0 - uOvercast);
  col = mix(col, ccol, cl * (0.75 + 0.25 * uOvercast));
  col = mix(col, ccol * 0.85, uOvercast * 0.55 * smoothstep(-0.1, 0.4, h));
  col += vec3(0.9, 0.92, 1.0) * uFlash * 1.5;
#ifdef DIRECT_OUT
  col = toSRGB(gradeColor(toneMap(col), gl_FragCoord.xy / uRes));
#endif
  fragColor = vec4(col, 1.0);
}`;

export interface Sky {
  readonly object3d: THREE.Mesh;
  /** 0..1 how cloudy a clear day is */
  clouds: number;
  dispose(): void;
}

export function createSky(look: Look): Sky {
  const geo = new THREE.SphereGeometry(80, 32, 16);
  const uCloudK = { value: 0.5 };
  const mat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS,
    uniforms: { ...look.uniforms, uCloudK },
    defines: { ...look.defines }, side: THREE.BackSide, depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  const sky: Sky = {
    object3d: mesh,
    get clouds() {
      return uCloudK.value;
    },
    set clouds(v: number) {
      uCloudK.value = v;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
  return sky;
}
