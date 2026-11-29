/**
 * The save (TECH.md section 6): localStorage["wishpuff.save.v1"] with a backup copy. Unknown fields are kept, missing
 * ones get defaults, a broken save falls back to the backup, then to a fresh one. Photos never go in here.
 */
export const SAVE_KEY = 'wishpuff.save.v1';
export const BAK_KEY = 'wishpuff.save.v1.bak';

export interface DayRecord { stars: number; best: number; plays: number }
export interface Settings {
  music: number; sfx: number; haptics: boolean; tier: 'auto' | 'low' | 'mid' | 'high'; reducedMotion: boolean | null;
  mic: boolean; leftHanded: boolean; gentle: boolean;
}
export interface Save {
  v: 1;
  name: string;
  days: Record<string, DayRecord>;
  wishes: number;
  owned: { outfit: string[]; pot: string[]; toy: string[]; decor: string[] };
  wearing: { hat: string; pot: string; face: string; neck: string };
  friends: string[];
  diary: string[];
  goals: Record<string, number>;
  meadow: { plants: { id: number; colour: number; x: number; z: number; born: number; name?: string; hat?: string; face?: string; neck?: string }[]; next: number };
  daily: { day: number; done: boolean };
  storm: { best: number };
  /** Dot's three picks of the day ("tab:id"), fixed for that date */
  picks: { day: number; items: string[] };
  flags: Record<string, boolean | number>;
  stats: Record<string, number>;
  settings: Settings;
  perf: { tier: string; scale: number };
  [k: string]: unknown;
}

export function freshSave(): Save {
  return {
    v: 1, name: 'Puff', days: {}, wishes: 0,
    owned: { outfit: [], pot: ['terracotta'], toy: [], decor: [] }, wearing: { hat: '', pot: 'terracotta', face: '', neck: '' },
    friends: [], diary: [], goals: {}, meadow: { plants: [], next: 1 }, daily: { day: 0, done: false }, storm: { best: 0 }, picks: { day: 0, items: [] },
    flags: {}, stats: {},
    settings: { music: 0.7, sfx: 0.85, haptics: true, tier: 'auto', reducedMotion: null, mic: false, leftHanded: false, gentle: false },
    perf: { tier: '', scale: 1 },
  };
}

function merge<T extends object>(base: T, over: unknown): T {
  if (!over || typeof over !== 'object') return base;
  const out = { ...base } as Record<string, unknown>;
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
    const b = (base as Record<string, unknown>)[k];
    if (b && typeof b === 'object' && !Array.isArray(b) && v && typeof v === 'object' && !Array.isArray(v)) out[k] = merge(b as object, v);
    else if (v !== undefined) out[k] = v;
  }
  return out as T;
}

export function loadSave(store: Storage | null): Save {
  for (const key of [SAVE_KEY, BAK_KEY]) {
    try {
      const raw = store?.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.v === 1) return merge(freshSave(), parsed);
    } catch {
      /* try the backup */
    }
  }
  return freshSave();
}

export function writeSave(store: Storage | null, s: Save): void {
  if (!store) return;
  try {
    const json = JSON.stringify(s);
    const prev = store.getItem(SAVE_KEY);
    if (prev) store.setItem(BAK_KEY, prev);
    store.setItem(SAVE_KEY, json);
  } catch {
    try {
      store.setItem(SAVE_KEY, JSON.stringify(s));
    } catch {
      /* storage full: keep playing */
    }
  }
}

export function totalStars(s: Save): number {
  return Object.values(s.days).reduce((n, d) => n + d.stars, 0);
}
