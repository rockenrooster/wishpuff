/**
 * Checks every baked sound and music stem without listening (the PC stays silent): decodes each file with ffmpeg and
 * looks for broken samples (NaN/Inf), clipping, a DC offset, silence, clicks (an abrupt start or end on a one-shot,
 * a jump at the seam of a loop) and a length far from the manifest's.
 *   node tools/audio/lint.ts
 * Exit code 1 when something fails; warnings are listed but pass.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MUSIC, SOUNDS } from '../../src/assets/audio/manifest.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SR = 44100;
const db = (x: number) => 20 * Math.log10(Math.max(x, 1e-9));

function decode(file: string, channels: number): Float32Array[] {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(ROOT, 'public/audio', file), '-f', 'f32le', '-ac', String(channels), '-ar', String(SR), '-'], { maxBuffer: 1 << 28 });
  const all = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
  const out: Float32Array[] = [];
  for (let c = 0; c < channels; c++) {
    const ch = new Float32Array(all.length / channels);
    for (let i = 0; i < ch.length; i++) ch[i] = all[i * channels + c];
    out.push(ch);
  }
  return out;
}

/** the 99.9th percentile of the sample-to-sample step: how big a jump this sound makes on its own */
function stepP999(x: Float32Array): number {
  const d = new Float32Array(x.length - 1);
  for (let i = 1; i < x.length; i++) d[i - 1] = Math.abs(x[i] - x[i - 1]);
  d.sort();
  return d[Math.floor(d.length * 0.999)] ?? 0;
}

const fails: string[] = [];
const warns: string[] = [];
let files = 0;

function check(file: string, chans: Float32Array[], loop: boolean, seconds: number): void {
  files++;
  for (const [c, x] of chans.entries()) {
    const tag = chans.length > 1 ? `${file} [${c ? 'R' : 'L'}]` : file;
    let peak = 0, sum = 0, bad = 0;
    for (const v of x) { if (!Number.isFinite(v)) bad++; else { peak = Math.max(peak, Math.abs(v)); sum += v; } }
    if (bad) fails.push(`${tag}: ${bad} broken samples`);
    if (db(peak) > -0.3) fails.push(`${tag}: clips (peak ${db(peak).toFixed(1)} dB)`);
    if (db(peak) < -60) fails.push(`${tag}: silent (peak ${db(peak).toFixed(1)} dB)`);
    const dc = sum / x.length;
    if (Math.abs(dc) > 0.01) warns.push(`${tag}: DC offset ${dc.toFixed(3)}`);
    const step = stepP999(x);
    if (loop) {
      // the seam: the jump from the last sample back to the first, against this sound's own biggest steps
      const jump = Math.abs(x[x.length - 1] - x[0]);
      if (jump > Math.max(step * 3, 0.02)) fails.push(`${tag}: loop seam jumps ${jump.toFixed(3)} (its own steps reach ${step.toFixed(3)})`);
    } else {
      if (Math.abs(x[0]) > Math.max(step * 3, 0.02)) warns.push(`${tag}: starts abruptly (${x[0].toFixed(3)})`);
      // the true end of the sound (the last millisecond above 5% of its peak, before any silent padding): a sound that
      // stops there while still loud clicks; a fade comes down over many milliseconds first
      const env: number[] = [];
      for (let i = 0; i < x.length; i += 44) { let m = 0; for (let j = i; j < Math.min(x.length, i + 44); j++) m = Math.max(m, Math.abs(x[j])); env.push(m); }
      let last = env.length - 1;
      while (last > 0 && env[last] < peak * 0.05) last--;
      let lvl = 0;
      for (let k = Math.max(0, last - 5); k <= last; k++) lvl = Math.max(lvl, env[k]);
      const after = env[last + 1] ?? 0;
      if (lvl > peak * 0.3 && after < lvl * 0.15) fails.push(`${tag}: stops abruptly at ${(last / 1000).toFixed(3)} s (from ${lvl.toFixed(2)} to ${after.toFixed(2)} in 1 ms)`);
    }
  }
  // the manifest holds the longest variant: a file may be shorter, never longer
  const len = chans[0].length / SR;
  if (seconds > 0 && len > seconds + 0.25) warns.push(`${file}: ${len.toFixed(2)} s, longer than the manifest's ${seconds} s`);
}

for (const s of SOUNDS) for (const f of s.files) check(f, decode(f, 1), !!s.loop, s.seconds);
for (const m of MUSIC) for (const f of Object.values(m.stems)) check(f, decode(f, 2), true, m.seconds);

console.log(`${files} files: ${SOUNDS.length} sounds (${SOUNDS.reduce((n, s) => n + s.files.length, 0)} files) and ${MUSIC.length} pieces of music (${MUSIC.length * 4} stems)`);
for (const w of warns) console.log('  warn ', w);
for (const f of fails) console.log('  FAIL ', f);
console.log(fails.length ? `${fails.length} problems` : 'no problems');
process.exitCode = fails.length ? 1 : 0;
