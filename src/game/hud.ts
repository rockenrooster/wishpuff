/**
 * The Day's HUD (PLAN.md section 16): four need dials, the fluff counter, the sun clock and pause along the top; the
 * tool tray along the bottom; threat markers at the edges; Dot's speech bubble. Plain DOM, written only on change.
 */
import { icon } from '../assets/ui/icons.ts';
import type { Day, ToolId } from '../sim/day.ts';

const $ = (id: string) => document.getElementById(id)!;
const NEEDS = [
  { key: 'water', icon: 'drop', col: '#4aa3f0' },
  { key: 'sun', icon: 'sun', col: '#f0a818' },
  { key: 'food', icon: 'leaf', col: '#55b545' },
  { key: 'joy', icon: 'heart', col: '#ff6f9f' },
] as const;
export const TOOL_INFO: Record<ToolId | 'huddle', { icon: string; name: string; cls: string }> = {
  hand: { icon: 'hand', name: 'Hands', cls: 'cream' },
  water: { icon: 'water', name: 'Water', cls: 'sky' },
  food: { icon: 'food', name: 'Compost tea', cls: 'clover' },
  jar: { icon: 'jar', name: 'Glass jar', cls: 'cream' },
  shield: { icon: 'shield', name: 'Leaf shield', cls: 'clover' },
  umbrella: { icon: 'umbrella', name: 'Umbrella', cls: 'blossom' },
  tissue: { icon: 'tissue', name: 'Tissue', cls: 'cream' },
  ladybug: { icon: 'ladybug', name: 'Dot', cls: 'coral' },
  song: { icon: 'song', name: 'Song', cls: 'lilac' },
  bubbles: { icon: 'bubbles', name: 'Bubbles', cls: 'sky' },
  lantern: { icon: 'lantern', name: 'Lantern', cls: 'butter' },
  blanket: { icon: 'blanket', name: 'Blanket', cls: 'blossom' },
  hat: { icon: 'hat', name: 'Sun hat', cls: 'butter' },
  huddle: { icon: 'huddle', name: 'Huddle', cls: 'lilac' },
};
/** tools that act at once when tapped in the tray (the rest are held, then used on the scene) */
export const INSTANT: (ToolId | 'huddle')[] = ['food', 'jar', 'umbrella', 'tissue', 'ladybug', 'song', 'bubbles', 'lantern', 'blanket', 'hat', 'huddle'];

const MARK_ICON: Record<string, string> = {
  gust: 'seed', wind: 'seed', swirl: 'seed', draft: 'seed', colddraft: 'seed', vacuum: 'seed', mower: 'seed', rain: 'umbrella', downpour: 'umbrella',
  hail: 'umbrella', sprinkler: 'umbrella', drips: 'umbrella', thunder: 'heart', owl: 'heart', fireworks: 'heart', sneeze: 'tissue', pollen: 'tissue',
  kitten: 'hand', ball: 'hand', child: 'bubbles', bird: 'hand', acorn: 'hand', snowslide: 'jar', frost: 'blanket', moths: 'lantern', grasshopper: 'hand',
};

export class Hud {
  private last: Record<string, string> = {};
  private dials: HTMLElement[] = [];
  private tools: (ToolId | 'huddle')[] = [];
  marks = new Map<number, HTMLElement>();
  onTool: (t: ToolId | 'huddle') => void = () => {};
  onPause: () => void = () => {};

  build(day: Day, huddle: boolean): void {
    const hud = $('hud');
    hud.innerHTML = `
      <button class="wp-btn round small cream hit" data-a="pause" aria-label="Pause">${icon('pause', 22)}</button>
      <div class="needs">${NEEDS.map((n) => `<div class="dial" data-n="${n.key}" style="--c:${n.col}"><svg viewBox="0 0 40 40"><circle class="bg" cx="20" cy="20" r="16"/><circle class="fg" cx="20" cy="20" r="16" pathLength="100"/></svg>${icon(n.icon, 18)}</div>`).join('')}</div>
      <div class="fluff wp-pill"><span class="seedic">${icon('seed', 20)}</span><b id="fluffN">0</b></div>
      <div class="clock"><svg viewBox="0 0 60 26"><path d="M4 24 A26 26 0 0 1 56 24" class="arc"/><circle id="sunDot" r="4" cx="4" cy="24"/></svg></div>`;
    this.dials = [...hud.querySelectorAll<HTMLElement>('.dial')];
    hud.querySelector('[data-a="pause"]')!.addEventListener('click', () => this.onPause());
    if (!day.n) (hud.querySelector('.fluff') as HTMLElement).style.display = 'none';
    // the tray: the hand, then the Day's tools; Huddle from World 3
    this.tools = ['hand', ...day.def.tools.filter((t) => t !== 'hand')];
    if (huddle && day.n) this.tools.push('huddle');
    const tray = $('tray');
    tray.innerHTML = `<div class="wp-bar tools ${this.tools.length > 6 ? 'many' : this.tools.length > 5 ? 'six' : ''}">${this.tools.map((t) => `<button class="wp-btn round tool ${TOOL_INFO[t].cls} hit" data-t="${t}" aria-label="${TOOL_INFO[t].name}">${icon(TOOL_INFO[t].icon, 28)}<span class="count"></span></button>`).join('')}</div>`;
    tray.querySelectorAll<HTMLElement>('[data-t]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.onTool(b.dataset.t as ToolId); }));
    $('marks').innerHTML = '';
    this.marks.clear();
    this.last = {};
  }

  setTool(t: ToolId | 'huddle', on: Partial<Record<string, boolean>> = {}): void {
    $('tray').querySelectorAll<HTMLElement>('[data-t]').forEach((b) => {
      const k = b.dataset.t!;
      b.classList.toggle('is-selected', k === t);
      b.classList.toggle('is-on', !!on[k]);
    });
  }

  setCount(t: ToolId, n: number | null): void {
    const el = $('tray').querySelector<HTMLElement>(`[data-t="${t}"] .count`);
    if (el) el.textContent = n === null ? '' : String(n);
  }

  update(day: Day): void {
    const vals = [day.water, day.def.night ? 100 : day.sun, day.food, day.joy];
    this.dials.forEach((d, i) => {
      const v = Math.round(Math.min(100, vals[i]));
      const k = 'n' + i;
      const s = String(v);
      if (this.last[k] !== s) {
        this.last[k] = s;
        (d.querySelector('.fg') as SVGCircleElement).style.strokeDasharray = `${v} 100`;
        d.classList.toggle('low', v < 25);
      }
    });
    if (day.n) {
      const n = String(day.attachedCount());
      if (this.last.fluff !== n) {
        this.last.fluff = n;
        const el = $('fluffN');
        el.textContent = n;
        el.parentElement!.classList.remove('bump');
        void el.parentElement!.offsetWidth;
        el.parentElement!.classList.add('bump');
      }
    }
    const c = day.clock;
    const a = Math.PI * (1 - c);
    const dot = document.getElementById('sunDot');
    if (dot) {
      dot.setAttribute('cx', (30 + Math.cos(a) * 26).toFixed(1));
      dot.setAttribute('cy', (24 - Math.sin(a) * 20).toFixed(1));
    }
  }

  /** An edge marker for a threat that is coming: on its side, at its height on screen (0..1), with a ring that fills. */
  mark(id: number, kind: string, side: number, yFrac: number, fill: number, on: boolean): void {
    let el = this.marks.get(id);
    if (!on) {
      if (el) { el.remove(); this.marks.delete(id); }
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.className = 'mark';
      el.innerHTML = `<svg viewBox="0 0 40 40" class="ring"><circle cx="20" cy="20" r="17" pathLength="100"/></svg>${icon(MARK_ICON[kind] ?? 'heart', 22)}`;
      $('marks').appendChild(el);
      this.marks.set(id, el);
    }
    el.classList.toggle('right', side > 0);
    el.classList.toggle('top', side === 0);
    el.style.top = `${(Math.max(0.15, Math.min(0.78, yFrac)) * 100).toFixed(1)}%`;
    (el.querySelector('circle') as SVGCircleElement).style.strokeDasharray = `${Math.round(fill * 100)} 100`;
  }

  clearMarks(): void {
    for (const el of this.marks.values()) el.remove();
    this.marks.clear();
  }

  /** Dot's speech bubble (empty text hides it). */
  say(text: string, ms = 4500): void {
    const b = $('bubble');
    if (!text) { b.classList.remove('show'); return; }
    b.innerHTML = `<div class="dot">${icon('ladybug', 30)}</div><div class="txt">${text}</div>`;
    b.classList.add('show');
    clearTimeout((b as unknown as { _t: number })._t);
    (b as unknown as { _t: number })._t = window.setTimeout(() => b.classList.remove('show'), ms);
  }

  toast(text: string): void {
    const t = $('toast');
    t.textContent = text;
    t.classList.remove('show');
    void t.offsetWidth;
    t.classList.add('show');
  }

  hide(): void {
    $('hud').innerHTML = '';
    $('tray').innerHTML = '';
    this.clearMarks();
    $('bubble').classList.remove('show');
    this.point(null);
  }

  /** Dot's pointer (the tutorial): she bobs just above a spot on the screen (CSS pixels); null sends her away. */
  point(x: number | null, y = 0): void {
    let p = document.getElementById('pointer');
    if (!p) {
      if (x === null) return;
      p = document.createElement('div');
      p.id = 'pointer';
      p.innerHTML = `<div class="bob">${icon('ladybug', 34)}<i></i></div>`;
      document.body.appendChild(p);
    }
    if (x === null) { p.classList.remove('show'); return; }
    p.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    p.classList.add('show');
  }
}
