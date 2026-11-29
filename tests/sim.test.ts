// The sim, the 105 Days and the bot (TECH.md section 7). Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { playDay } from '../src/sim/bot.ts';
import { Day, type DayDef } from '../src/sim/day.ts';
import { TWISTS, allDays, answersOf, dailyDay, dayById, gentle, unlocked } from '../src/sim/days.ts';
import { seedLayout } from '../src/sim/layout.ts';

const calm = (o: Partial<DayDef> = {}): DayDef => ({
  id: 't', world: 1, n: 1, name: 't', story: '', stage: 'puff', seconds: 20, seeds: 120, seed: 3,
  drain: { water: 0.3, sun: 0.3, food: 0.1, joy: 1 }, tools: ['water', 'food', 'jar'], events: [], tasks: [], lines: [0.4, 0.6, 0.8], ...o,
});
const run = (d: Day, s: number) => { for (let i = 0; i < s * 60; i++) { d.step(1 / 60); d.out.length = 0; } };

test('105 Days, ids unique, every World ends with a Wish', () => {
  const days = allDays();
  assert.equal(days.length, 105);
  assert.equal(new Set(days.map((d) => d.id)).size, 105);
  for (let w = 1; w <= 5; w++) {
    const list = days.filter((d) => d.world === w);
    assert.equal(list.length, 21);
    assert.equal(list[20].stage, 'wish');
    for (const d of list) {
      assert.ok(d.lines[0] <= d.lines[1] && d.lines[1] <= d.lines[2], d.id);
      for (const e of d.events) assert.ok(e.t > 0 && e.t < d.seconds, `${d.id} event at ${e.t}`);
    }
  }
});

test('seed layout keeps the face window and the chin clear', () => {
  const { dir } = seedLayout(150);
  for (let i = 0; i < 150; i++) {
    const y = dir[i * 3 + 1], z = dir[i * 3 + 2];
    assert.ok(z <= Math.cos(0.74) + 1e-6, 'a seed in front of her face');
    assert.ok(!(y < -0.22 && z > 0.18), 'a seed on her chin');
  }
});

test('a calm Day keeps every seed; deterministic', () => {
  const a = new Day(calm()), b = new Day(calm());
  run(a, 20); run(b, 20);
  assert.equal(a.lost, 0);
  assert.equal(a.water.toFixed(6), b.water.toFixed(6));
});

test('an unblocked gust costs seeds; cupped hands on that side save them', () => {
  const ev = [{ t: 2, kind: 'gust' as const, side: -1, power: 1.1 }];
  const open = new Day(calm({ events: ev }));
  run(open, 8);
  const cupped = new Day(calm({ events: ev }));
  for (let i = 0; i < 8 * 60; i++) { if (i === 60) cupped.cup(-1); cupped.step(1 / 60); cupped.out.length = 0; }
  assert.ok(open.lost > 8, `gust took ${open.lost}`);
  assert.ok(cupped.lost < open.lost / 3, `cupped lost ${cupped.lost} vs ${open.lost}`);
});

test('a fast finger loosens seeds, a slow one pets', () => {
  const d = new Day(calm());
  for (let i = 0; i < 60; i++) { d.stroke(d.head.x + 0.3, d.head.y, 0.8); d.step(1 / 60); }
  assert.equal(d.lost, 0);
  assert.ok((d.counts.pet ?? 0) >= 1);
  // an ordinary stroke (about 6 cm/s on a phone) pets, a brisk one only makes the fluff shiver, a swipe loses seeds
  for (let i = 0; i < 60; i++) { d.stroke(d.head.x + 0.3, d.head.y, 2.8); d.step(1 / 60); }
  assert.equal(d.lost, 0);
  for (let i = 0; i < 60; i++) { d.stroke(d.head.x + 0.3, d.head.y + 0.2, 5); d.step(1 / 60); }
  assert.equal(d.lost, 0, 'a brisk stroke is only a warning');
  for (let i = 0; i < 30; i++) { d.stroke(d.head.x + 0.3, d.head.y + 0.2, 10); d.step(1 / 60); }
  assert.ok(d.lost > 0);
});

test('a fright makes her sad unless comforted', () => {
  const a = new Day(calm()), b = new Day(calm());
  a.joy = b.joy = 70;
  (a as unknown as { fright: number }).fright = 0.8;
  for (let i = 0; i < 120; i++) { a.step(1 / 60); b.step(1 / 60); }
  assert.ok(a.joy < b.joy - 3, `scared ${a.joy.toFixed(1)} vs calm ${b.joy.toFixed(1)}`);
});

test('the tissue saves a sneeze', () => {
  const ev = [{ t: 1, kind: 'sneeze' as const }];
  const plain = new Day(calm({ events: ev }));
  run(plain, 6);
  const saved = new Day(calm({ events: ev, tools: ['tissue'] }));
  for (let i = 0; i < 6 * 60; i++) { if (i === Math.round(2.4 * 60)) assert.ok(saved.tissue()); saved.step(1 / 60); saved.out.length = 0; }
  assert.ok(plain.lost > 3);
  assert.equal(saved.lost, 0);
});

test('caught seeds count as wishes', () => {
  const d = new Day(calm({ events: [{ t: 1, kind: 'gust', side: 1, power: 1.2 }] }));
  run(d, 3);
  const f = d.flyers.find((g) => g.alive)!;
  assert.ok(f);
  assert.equal(d.tap(f.x, f.y), 'catch');
  assert.equal(d.caught, 1);
});

test('the bot: careful reaches 2 stars on every World 1 Day, novice 1 star', () => {
  for (const d of allDays().filter((x) => x.world === 1)) {
    assert.ok(playDay(d, 'careful', 1).stars >= 2, `${d.id} careful`);
    assert.ok(playDay(d, 'novice', 1).stars >= 1, `${d.id} novice`);
  }
});

test('the boss Days are playable', () => {
  for (const id of ['1-20', '2-20', '3-20', '4-20', '5-20']) {
    const r = playDay(dayById(id)!, 'careful', 2);
    assert.ok(r.stars >= 1, `${id}: ${r.stars} stars, kept ${r.kept}`);
  }
});

test('gentle mode: fewer bumps, never easier to fail', () => {
  let fewer = 0;
  for (const d of allDays().filter((x) => x.stage !== 'wish')) {
    const g = gentle(d);
    assert.ok(g.events.length <= d.events.length, d.id);
    if (g.events.length < d.events.length || g.events.some((e, i) => (e.power ?? 1) < (d.events[i]?.power ?? 1))) fewer++;
    for (const e of g.events) assert.ok(d.events.some((o) => o.t === e.t && o.kind === e.kind), d.id);
  }
  assert.ok(fewer > 60, `only ${fewer} Days got gentler`);
  // on average over several plays (one play is a coin toss either way)
  for (const id of ['1-20', '3-14', '5-20']) {
    const d = dayById(id)!;
    const avg = (def: DayDef) => [1, 2, 3, 4, 5, 6].reduce((n, s) => n + playDay(def, 'novice', s).kept, 0) / 6;
    assert.ok(avg(gentle(d)) >= avg(d) - 0.02, id);
  }
});

test('the Daily Dew: every twist comes round, each one is playable', () => {
  const seen = new Set<string>();
  for (let k = 0; k < 40; k++) {
    const key = 20260000 + k * 37;
    const d = dailyDay(key);
    seen.add(d.twist!);
    if (d.twist === 'Only hands') assert.deepEqual(d.tools, ['water', 'food']);
    if (d.twist === 'Double sneezes') assert.ok(d.tools.includes('tissue'), `${key} has a tissue`);
    assert.ok(d.tools.length <= 6, `${key} tray`);
    const r = playDay(d, 'careful', 1);
    assert.ok(r.stars >= 1, `${key} ${d.twist} (world ${d.world}): ${r.stars} stars, kept ${r.kept}`);
  }
  assert.equal(seen.size, TWISTS.length);
});

test('every tray holds what its Day needs: the tools its tasks use, the only answer to a sneeze, drips or a roof slide', () => {
  const ONLY: Record<string, string> = { sneeze: 'tissue', drips: 'umbrella', snowslide: 'jar' };
  for (const d of allDays()) {
    assert.ok(d.tools.length <= 6, `${d.id} tray of ${d.tools.length}`);
    for (const t of d.tasks) {
      if (t.kind === 'tissue') assert.ok(d.tools.includes('tissue'), `${d.id}: a tissue task without a tissue`);
      if (t.kind === 'sing') assert.ok(d.tools.includes('song'), `${d.id}: a song task without the song`);
    }
    for (const e of d.events) {
      const k = ONLY[e.kind];
      if (k && unlocked(k as never, d.world, d.n)) assert.ok(d.tools.includes(k as never), `${d.id}: ${e.kind} without the ${k}`);
      assert.ok(answersOf(e.kind).length >= 0);
    }
  }
});

test('every Day: the careful bot gets 2 stars or more, the novice 1 or more', () => {
  for (const d of allDays()) {
    assert.ok(playDay(d, 'careful', 1).stars >= 2, `${d.id} careful`);
    assert.ok(playDay(d, 'novice', 1).stars >= 1, `${d.id} novice`);
  }
});
