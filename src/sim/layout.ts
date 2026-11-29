/** Where the seeds sit on Puff's head (shared by the sim and the renderer, puff.ts). */
/** Seed directions on a head: a Fibonacci sphere without the face window (42 degrees round +z) or the stem. */
export function seedLayout(n: number, seed = 1): { dir: Float32Array; len: Float32Array } {
  const dir = new Float32Array(n * 3), len = new Float32Array(n);
  let k = 0;
  let r = seed * 9301 + 49297;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  // how many points on the whole sphere give n outside the windows: about 1 / 0.78 of n
  for (let total = Math.ceil(n / 0.74); k < n; total += 4) {
    k = 0;
    const g = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < total && k < n; i++) {
      const y = 1 - ((i + 0.5) / total) * 2;
      const rad = Math.sqrt(1 - y * y);
      const a = i * g;
      let x = Math.cos(a) * rad, z = Math.sin(a) * rad, yy = y;
      const front = z; // cos of the angle to +z
      if (front > Math.cos(0.74)) continue; // the face window
      if (yy < -0.22 && front > 0.18) continue; // the chin: her leaf hands show there
      if (yy < -0.9) continue; // where the stem goes in
      let L = 1;
      if (front > Math.cos(1.3)) {
        // round the face: lean outward, shorter, so the fluff frames her face like a hood
        const k2 = (front - Math.cos(1.3)) / (Math.cos(0.74) - Math.cos(1.3));
        x *= 1 + k2 * 0.5; yy *= 1 + k2 * 0.5; z -= k2 * 0.35;
        const m = Math.hypot(x, yy, z);
        x /= m; yy /= m; z /= m;
        L = 0.72 + 0.2 * (1 - k2);
        if (yy < -0.22 && z > 0.18) continue;
      }
      dir[k * 3] = x; dir[k * 3 + 1] = yy; dir[k * 3 + 2] = z;
      len[k] = L * (0.9 + rnd() * 0.18);
      k++;
    }
  }
  return { dir, len };
}

