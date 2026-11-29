/**
 * Photos (PLAN.md section 13): a snapshot of the 3D scene with a soft frame, her name and the date, kept in the
 * Album. Stored under their own key (never in the save: KITTEN SNACKS' lesson), newest first, at most 24.
 */
const KEY = 'wishpuff.photos.v1';
const MAX = 24;

export function loadPhotos(store: Storage | null): string[] {
  try {
    const raw = store?.getItem(KEY);
    const a = raw ? JSON.parse(raw) : [];
    return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function savePhotos(store: Storage | null, list: string[]): void {
  if (!store) return;
  const keep = list.slice(0, MAX);
  // the oldest give way if storage is full
  for (let n = keep.length; n > 0; n--) {
    try {
      store.setItem(KEY, JSON.stringify(keep.slice(0, n)));
      return;
    } catch {
      /* too big: drop one and try again */
    }
  }
}

/** Frame a canvas snapshot: a cream border, rounded corners, a few hearts, her name and the date. */
export function framePhoto(src: HTMLCanvasElement, name: string): string {
  const w = 540;
  const sh = Math.round((src.height / src.width) * w);
  // a portrait crop round the middle (where she is)
  const ch = Math.min(sh, Math.round(w * 1.25));
  const c = document.createElement('canvas');
  const pad = 22, foot = 70;
  c.width = w + pad * 2;
  c.height = ch + pad + foot;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fffaf0';
  g.fillRect(0, 0, c.width, c.height);
  g.save();
  const r = 18;
  g.beginPath();
  g.moveTo(pad + r, pad);
  g.arcTo(pad + w, pad, pad + w, pad + ch, r);
  g.arcTo(pad + w, pad + ch, pad, pad + ch, r);
  g.arcTo(pad, pad + ch, pad, pad, r);
  g.arcTo(pad, pad, pad + w, pad, r);
  g.closePath();
  g.clip();
  const sy = ((sh - ch) / 2 / sh) * src.height;
  g.drawImage(src, 0, sy, src.width, (ch / sh) * src.height, pad, pad, w, ch);
  g.restore();
  // little hearts in the corners
  const heart = (x: number, y: number, s: number, col: string) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x, y + s * 0.3);
    g.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
    g.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
    g.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
    g.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
    g.fill();
  };
  heart(pad + 26, pad + 14, 26, '#ff8fb8');
  heart(pad + w - 30, pad + 20, 20, '#ffd84a');
  g.fillStyle = '#5b3a2e';
  g.font = '800 30px ui-rounded, system-ui, sans-serif';
  g.textBaseline = 'middle';
  g.fillText(name, pad + 6, pad + ch + foot / 2);
  g.font = '700 20px ui-rounded, system-ui, sans-serif';
  g.textAlign = 'right';
  g.fillStyle = '#a0806a';
  const d = new Date();
  g.fillText(`${d.getDate()} ${d.toLocaleString('en', { month: 'short' })} ${d.getFullYear()}`, pad + w - 6, pad + ch + foot / 2);
  return c.toDataURL('image/jpeg', 0.82);
}

// ---- decorating (PLAN.md section 13): a frame band round the print and stickers anywhere on it ----

const TAU = Math.PI * 2;
export const FRAMES = ['none', 'gingham', 'polka', 'stripes', 'gold', 'wood', 'clouds', 'stars', 'rainbow'];
export const STICKERS = ['heart', 'star', 'sparkle', 'puff', 'sun', 'cloud', 'drop', 'rainbow', 'moon', 'leaf', 'daisy', 'tulip', 'ladybug', 'bee', 'butterfly', 'note', 'bow', 'crown', 'mushroom', 'wish'];
/** the frame band's width in pixels */
export const BAND = 26;

const rnd = (i: number) => (((Math.sin(i * 127.1 + 0.3) * 43758.5453) % 1) + 1) % 1;

function star(g: CanvasRenderingContext2D, R: number, r: number, n = 5, x = 0, y = 0): void {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const q = i % 2 ? r : R;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
}

function rrect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** a little face: dot eyes, a smile, rosy cheeks */
function face(g: CanvasRenderingContext2D, s: number, y = 0, x = 0): void {
  g.fillStyle = '#4a3028';
  for (const sx of [-1, 1]) { g.beginPath(); g.arc(x + sx * s * 0.12, y, s * 0.04, 0, TAU); g.fill(); }
  g.strokeStyle = '#4a3028';
  g.lineWidth = s * 0.03;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(x, y + s * 0.03, s * 0.06, 0.15 * Math.PI, 0.85 * Math.PI);
  g.stroke();
  g.fillStyle = 'rgba(255,110,150,0.45)';
  for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(x + sx * s * 0.2, y + s * 0.07, s * 0.05, s * 0.03, 0, 0, TAU); g.fill(); }
}

/** one sticker's picture, centred on (0, 0), about `s` across */
function drawSticker(g: CanvasRenderingContext2D, k: string, s: number): void {
  const fill = (c: string) => { g.fillStyle = c; g.fill(); };
  const line = (c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  const circle = (x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
  switch (k) {
    case 'heart':
      g.beginPath();
      g.moveTo(0, 0.42 * s);
      g.bezierCurveTo(-0.58 * s, 0.02 * s, -0.48 * s, -0.46 * s, 0, -0.2 * s);
      g.bezierCurveTo(0.48 * s, -0.46 * s, 0.58 * s, 0.02 * s, 0, 0.42 * s);
      fill('#ff6f9c');
      g.beginPath(); g.ellipse(-0.2 * s, -0.16 * s, 0.08 * s, 0.05 * s, -0.6, 0, TAU); fill('rgba(255,255,255,0.6)');
      break;
    case 'star':
      star(g, 0.5 * s, 0.23 * s); fill('#ffd23a');
      face(g, 0.85 * s, 0.05 * s);
      break;
    case 'sparkle':
      star(g, 0.48 * s, 0.09 * s, 4); fill('#ffe066');
      star(g, 0.16 * s, 0.035 * s, 4, 0.3 * s, -0.3 * s); fill('#ffffff');
      star(g, 0.12 * s, 0.03 * s, 4, -0.3 * s, 0.28 * s); fill('#fff2a8');
      break;
    case 'puff':
      g.beginPath(); g.moveTo(0, 0.05 * s); g.lineTo(0.04 * s, 0.5 * s); line('#6ab04a', 0.05 * s);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU, c = Math.cos(a), d = Math.sin(a);
        g.beginPath(); g.moveTo(c * 0.07 * s, d * 0.07 * s - 0.1 * s); g.lineTo(c * 0.36 * s, d * 0.36 * s - 0.1 * s); line('#c8bca0', 0.018 * s);
        circle(c * 0.38 * s, d * 0.38 * s - 0.1 * s, 0.035 * s); fill('#f0ead8');
      }
      circle(0, -0.1 * s, 0.07 * s); fill('#d8c8a0');
      break;
    case 'sun':
      for (let i = 0; i < 12; i++) {
        g.save(); g.rotate((i / 12) * TAU);
        g.beginPath(); g.moveTo(-0.07 * s, -0.3 * s); g.lineTo(0, -0.49 * s); g.lineTo(0.07 * s, -0.3 * s); fill('#ffb020');
        g.restore();
      }
      circle(0, 0, 0.31 * s); fill('#ffd84a');
      face(g, s, 0.02 * s);
      break;
    case 'cloud': {
      const parts = [[-0.22, 0.06, 0.18], [0, -0.08, 0.25], [0.23, 0.06, 0.17], [0.05, 0.12, 0.18]];
      for (const [x, y, r] of parts) { circle(x * s, y * s, r * s); line('#9ccfff', 0.07 * s); }
      for (const [x, y, r] of parts) { circle(x * s, y * s, r * s); fill('#f6fbff'); }
      face(g, 0.8 * s, 0.05 * s);
      break;
    }
    case 'drop':
      g.beginPath();
      g.moveTo(0, -0.47 * s);
      g.bezierCurveTo(0.12 * s, -0.26 * s, 0.34 * s, -0.04 * s, 0.34 * s, 0.14 * s);
      g.arc(0, 0.14 * s, 0.34 * s, 0, Math.PI);
      g.bezierCurveTo(-0.34 * s, -0.04 * s, -0.12 * s, -0.26 * s, 0, -0.47 * s);
      fill('#7ec4ff');
      g.beginPath(); g.ellipse(-0.15 * s, -0.02 * s, 0.05 * s, 0.1 * s, 0.4, 0, TAU); fill('rgba(255,255,255,0.7)');
      face(g, 0.75 * s, 0.18 * s);
      break;
    case 'rainbow':
      ['#ff7a8a', '#ffb060', '#ffe070', '#8ee08a', '#7ec4ff', '#b79cf2'].forEach((c, i) => { g.beginPath(); g.arc(0, 0.2 * s, (0.44 - i * 0.055) * s, Math.PI, TAU); line(c, 0.058 * s); });
      for (const x of [-0.33, 0.33]) { circle(x * s, 0.24 * s, 0.12 * s); line('#cfe8ff', 0.05 * s); circle(x * s, 0.24 * s, 0.12 * s); fill('#ffffff'); }
      break;
    case 'moon':
      circle(0, 0, 0.42 * s); fill('#ffe070');
      g.globalCompositeOperation = 'destination-out';
      circle(0.2 * s, -0.14 * s, 0.36 * s); fill('#000');
      g.globalCompositeOperation = 'source-over';
      g.beginPath(); g.arc(-0.2 * s, 0.02 * s, 0.05 * s, 0.1 * Math.PI, 0.9 * Math.PI); line('#4a3028', 0.03 * s);
      g.beginPath(); g.ellipse(-0.24 * s, 0.14 * s, 0.05 * s, 0.03 * s, 0, 0, TAU); fill('rgba(255,110,150,0.5)');
      star(g, 0.08 * s, 0.035 * s, 5, 0.3 * s, 0.25 * s); fill('#fff2a8');
      break;
    case 'leaf':
      g.save(); g.rotate(-0.5);
      g.beginPath(); g.moveTo(0, -0.47 * s); g.quadraticCurveTo(0.44 * s, -0.1 * s, 0, 0.42 * s); g.quadraticCurveTo(-0.44 * s, -0.1 * s, 0, -0.47 * s); fill('#7fd07a');
      g.beginPath(); g.moveTo(0, -0.36 * s); g.lineTo(0, 0.48 * s); line('#4f9e4a', 0.03 * s);
      for (const y of [-0.15, 0.05, 0.22]) for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(0, y * s); g.lineTo(sx * 0.14 * s, (y - 0.1) * s); line('#5fae5a', 0.02 * s); }
      g.restore();
      break;
    case 'daisy':
      for (let i = 0; i < 9; i++) {
        g.save(); g.rotate((i / 9) * TAU);
        g.beginPath(); g.ellipse(0, -0.27 * s, 0.1 * s, 0.2 * s, 0, 0, TAU); fill('#ffffff'); line('#e4dccc', 0.02 * s);
        g.restore();
      }
      circle(0, 0, 0.14 * s); fill('#ffc020');
      face(g, 0.55 * s, 0);
      break;
    case 'tulip':
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 0.48 * s); line('#5aa84a', 0.05 * s);
      g.beginPath(); g.ellipse(0.12 * s, 0.32 * s, 0.06 * s, 0.17 * s, 0.6, 0, TAU); fill('#6ab85a');
      g.beginPath();
      g.moveTo(-0.25 * s, -0.32 * s); g.lineTo(-0.12 * s, -0.14 * s); g.lineTo(0, -0.36 * s); g.lineTo(0.12 * s, -0.14 * s); g.lineTo(0.25 * s, -0.32 * s);
      g.quadraticCurveTo(0.27 * s, 0.06 * s, 0, 0.06 * s); g.quadraticCurveTo(-0.27 * s, 0.06 * s, -0.25 * s, -0.32 * s);
      fill('#ff7fb0');
      break;
    case 'ladybug':
      circle(0, -0.3 * s, 0.15 * s); fill('#3a2a2a');
      circle(0, 0.05 * s, 0.37 * s); fill('#ff4a4a');
      g.beginPath(); g.moveTo(0, -0.31 * s); g.lineTo(0, 0.42 * s); line('#3a2a2a', 0.03 * s);
      for (const [x, y] of [[-0.17, -0.06], [0.17, -0.06], [-0.2, 0.17], [0.2, 0.17], [-0.08, 0.32], [0.08, 0.32]]) { circle(x * s, y * s, 0.06 * s); fill('#3a2a2a'); }
      for (const sx of [-1, 1]) { circle(sx * 0.06 * s, -0.33 * s, 0.03 * s); fill('#ffffff'); }
      break;
    case 'bee':
      for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * 0.12 * s, -0.25 * s, 0.12 * s, 0.17 * s, sx * 0.45, 0, TAU); fill('rgba(225,242,255,0.95)'); line('#9ccfff', 0.025 * s); }
      g.beginPath(); g.ellipse(0, 0.06 * s, 0.38 * s, 0.26 * s, 0, 0, TAU); fill('#ffd23a');
      g.save(); g.beginPath(); g.ellipse(0, 0.06 * s, 0.38 * s, 0.26 * s, 0, 0, TAU); g.clip();
      g.fillStyle = '#3a2a2a'; for (const x of [0.0, 0.18]) g.fillRect(x * s, -0.3 * s, 0.08 * s, 0.7 * s);
      g.restore();
      g.beginPath(); g.moveTo(0.37 * s, 0.03 * s); g.lineTo(0.48 * s, 0.07 * s); g.lineTo(0.37 * s, 0.11 * s); fill('#3a2a2a');
      face(g, 0.55 * s, 0.04 * s, -0.2 * s);
      break;
    case 'butterfly':
      for (const sx of [-1, 1]) {
        g.beginPath(); g.ellipse(sx * 0.21 * s, -0.12 * s, 0.21 * s, 0.17 * s, sx * 0.5, 0, TAU); fill('#ff9ac0');
        g.beginPath(); g.ellipse(sx * 0.17 * s, 0.17 * s, 0.13 * s, 0.11 * s, -sx * 0.4, 0, TAU); fill('#c4a8ff');
        circle(sx * 0.23 * s, -0.14 * s, 0.05 * s); fill('#fff2f8');
        g.beginPath(); g.moveTo(0, -0.2 * s); g.quadraticCurveTo(sx * 0.06 * s, -0.4 * s, sx * 0.14 * s, -0.44 * s); line('#6a4a5a', 0.02 * s);
      }
      g.beginPath(); g.ellipse(0, 0.02 * s, 0.05 * s, 0.25 * s, 0, 0, TAU); fill('#6a4a5a');
      break;
    case 'note':
      g.beginPath(); g.ellipse(-0.12 * s, 0.27 * s, 0.16 * s, 0.11 * s, -0.4, 0, TAU); fill('#9a6ae0');
      g.fillStyle = '#9a6ae0'; g.fillRect(0.0, -0.42 * s, 0.06 * s, 0.7 * s);
      g.beginPath(); g.moveTo(0.06 * s, -0.42 * s); g.quadraticCurveTo(0.34 * s, -0.3 * s, 0.26 * s, -0.04 * s); g.quadraticCurveTo(0.24 * s, -0.22 * s, 0.06 * s, -0.24 * s); fill('#9a6ae0');
      break;
    case 'bow':
      for (const sx of [-1, 1]) {
        g.beginPath(); g.moveTo(0, 0); g.lineTo(sx * 0.22 * s, 0.42 * s); g.lineTo(sx * 0.1 * s, 0.4 * s); g.closePath(); fill('#e8608e');
        g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(sx * 0.2 * s, -0.36 * s, sx * 0.52 * s, -0.26 * s, sx * 0.44 * s, 0); g.bezierCurveTo(sx * 0.52 * s, 0.26 * s, sx * 0.2 * s, 0.3 * s, 0, 0); fill('#ff7fb0');
      }
      circle(0, 0, 0.09 * s); fill('#e8608e');
      break;
    case 'crown':
      g.beginPath();
      g.moveTo(-0.4 * s, 0.28 * s); g.lineTo(-0.45 * s, -0.22 * s); g.lineTo(-0.2 * s, 0.02 * s); g.lineTo(0, -0.36 * s); g.lineTo(0.2 * s, 0.02 * s); g.lineTo(0.45 * s, -0.22 * s); g.lineTo(0.4 * s, 0.28 * s); g.closePath();
      fill('#ffc820');
      g.fillStyle = '#f0a818'; g.fillRect(-0.4 * s, 0.15 * s, 0.8 * s, 0.13 * s);
      for (const [x, y, c] of [[-0.45, -0.22, '#ff6f9c'], [0, -0.36, '#7ec4ff'], [0.45, -0.22, '#9ee89a']] as [number, number, string][]) { circle(x * s, y * s, 0.06 * s); fill(c); }
      break;
    case 'mushroom':
      rrect(g, -0.13 * s, 0, 0.26 * s, 0.42 * s, 0.09 * s); fill('#fff0d8'); line('#e0c8a8', 0.02 * s);
      g.beginPath(); g.ellipse(0, 0.04 * s, 0.44 * s, 0.36 * s, 0, Math.PI, TAU); g.closePath(); fill('#ff5a5a');
      for (const [x, y, r] of [[-0.22, -0.1, 0.06], [0.05, -0.22, 0.07], [0.25, -0.06, 0.05], [-0.04, -0.04, 0.04]]) { circle(x * s, y * s, r * s); fill('#ffffff'); }
      face(g, 0.45 * s, 0.2 * s);
      break;
    case 'wish':
      rrect(g, -0.47 * s, -0.3 * s, 0.94 * s, 0.5 * s, 0.2 * s);
      g.moveTo(-0.1 * s, 0.2 * s); g.lineTo(-0.22 * s, 0.4 * s); g.lineTo(0.06 * s, 0.2 * s);
      fill('#ffffff'); line('#ff8fb8', 0.04 * s);
      g.fillStyle = '#ff6f9c'; g.font = `800 ${Math.round(0.27 * s)}px ui-rounded, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('wish!', 0, -0.05 * s);
      break;
  }
}

const stickers = new Map<string, HTMLCanvasElement>();
/** a sticker: its picture with a white die-cut edge (cached per size) */
export function stickerCanvas(k: string, s = 96): HTMLCanvasElement {
  const key = `${k}:${s}`;
  const hit = stickers.get(key);
  if (hit) return hit;
  const pad = Math.round(s * 0.14);
  const a = document.createElement('canvas');
  a.width = a.height = s + pad * 2;
  const ga = a.getContext('2d')!;
  ga.translate(a.width / 2, a.height / 2);
  drawSticker(ga, k, s);
  const b = document.createElement('canvas');
  b.width = b.height = a.width;
  const gb = b.getContext('2d')!;
  const e = Math.max(2, s * 0.06);
  for (let i = 0; i < 12; i++) gb.drawImage(a, Math.cos((i / 12) * TAU) * e, Math.sin((i / 12) * TAU) * e);
  gb.globalCompositeOperation = 'source-in';
  gb.fillStyle = '#ffffff';
  gb.fillRect(0, 0, b.width, b.height);
  gb.globalCompositeOperation = 'source-over';
  gb.drawImage(a, 0, 0);
  stickers.set(key, b);
  return b;
}

/** paint a frame's pattern over the whole canvas (the print covers the middle) */
export function paintFrame(g: CanvasRenderingContext2D, f: string, w: number, h: number, band: number): void {
  switch (f) {
    case 'gingham':
      g.fillStyle = '#ffe4ee'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,120,170,0.35)';
      for (let x = 0; x < w; x += 18) g.fillRect(x, 0, 9, h);
      for (let y = 0; y < h; y += 18) g.fillRect(0, y, w, 9);
      break;
    case 'polka':
      g.fillStyle = '#c8f0dc'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffffff';
      for (let y = 0, row = 0; y < h + 18; y += 16, row++) for (let x = (row % 2) * 9; x < w + 18; x += 18) { g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.fill(); }
      break;
    case 'stripes':
      g.fillStyle = '#ece2ff'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#c4a8ff'; g.lineWidth = 7;
      for (let d = -h; d < w + h; d += 20) { g.beginPath(); g.moveTo(d, 0); g.lineTo(d + h, h); g.stroke(); }
      break;
    case 'gold': {
      const gr = g.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, '#fff0b0'); gr.addColorStop(0.5, '#e8b030'); gr.addColorStop(1, '#ffe28a');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < (w * h) / 900; i++) { g.beginPath(); g.arc(rnd(i) * w, rnd(i + 0.5) * h, 1.6, 0, TAU); g.fill(); }
      break;
    }
    case 'wood':
      g.fillStyle = '#d0a070'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(140,90,50,0.45)'; g.lineWidth = 2;
      for (let y = 4; y < h; y += 7) { g.beginPath(); for (let x = 0; x <= w; x += 12) g.lineTo(x, y + Math.sin(x * 0.03 + y) * 2.5); g.stroke(); }
      break;
    case 'clouds':
      g.fillStyle = '#bfe4ff'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffffff';
      for (let x = 0; x < w + 30; x += 28) for (const y of [band * 0.5, h - band * 0.5]) { g.beginPath(); g.arc(x, y + ((x / 28) % 2 ? 4 : -3), band * 0.42, 0, TAU); g.fill(); }
      for (let y = 0; y < h + 30; y += 28) for (const x of [band * 0.5, w - band * 0.5]) { g.beginPath(); g.arc(x + ((y / 28) % 2 ? 3 : -3), y, band * 0.42, 0, TAU); g.fill(); }
      break;
    case 'stars':
      g.fillStyle = '#2e3070'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffe680';
      for (let i = 0; i < (w * h) / 1000; i++) { const r = 2 + rnd(i + 0.71) * 3.5; star(g, r, r * 0.45, 5, rnd(i) * w, rnd(i + 0.37) * h); g.fill(); }
      break;
    case 'rainbow':
      ['#ff8a9a', '#ffb870', '#ffe680', '#9ee89a', '#8cc8ff', '#c4a8ff'].forEach((c, i) => { const t = band / 6; g.fillStyle = c; g.fillRect(i * t, i * t, w - 2 * i * t, h - 2 * i * t); });
      break;
    default:
      g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h);
  }
}

/** a frame's little swatch for the picker */
export function frameSwatch(f: string): string {
  const c = document.createElement('canvas');
  c.width = c.height = 56;
  const g = c.getContext('2d')!;
  paintFrame(g, f, 56, 56, 28);
  if (f === 'none') { g.strokeStyle = '#e0c8b0'; g.lineWidth = 4; g.beginPath(); g.moveTo(12, 44); g.lineTo(44, 12); g.stroke(); }
  return c.toDataURL();
}

export interface Placed { k: string; x: number; y: number; s: number; r: number }

/** the decorated print: a frame band round it (none for 'none') and the stickers on top */
export function decorate(img: HTMLImageElement, frame: string, placed: Placed[]): HTMLCanvasElement {
  const band = frame === 'none' ? 0 : BAND;
  const c = document.createElement('canvas');
  c.width = img.naturalWidth + band * 2;
  c.height = img.naturalHeight + band * 2;
  const g = c.getContext('2d')!;
  if (band) paintFrame(g, frame, c.width, c.height, band);
  g.drawImage(img, band, band);
  for (const p of placed) {
    const sc = stickerCanvas(p.k, 96);
    const w = sc.width * (p.s / 96);
    g.save();
    g.translate(band + p.x, band + p.y);
    g.rotate(p.r);
    g.shadowColor = 'rgba(90,60,40,0.3)';
    g.shadowBlur = 6;
    g.shadowOffsetY = 3;
    g.drawImage(sc, -w / 2, -w / 2, w, w);
    g.restore();
  }
  return c;
}
