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
