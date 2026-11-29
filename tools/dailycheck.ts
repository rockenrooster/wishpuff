/** The bot over the Daily Dew for a run of dates: node tools/dailycheck.ts [count] */
import { playDay } from '../src/sim/bot.ts';
import { dailyDay } from '../src/sim/days.ts';

const n = Number(process.argv[2] ?? 30);
const by: Record<string, number[][]> = {};
for (let k = 0; k < n; k++) {
  const d = dailyDay(20261201 + k * 37);
  const c = playDay(d, 'careful', 1), v = playDay(d, 'novice', 1);
  (by[d.twist!] ??= []).push([c.stars, v.stars, Math.round(c.kept * 100), Math.round(v.kept * 100)]);
}
for (const [t, rs] of Object.entries(by)) console.log(t.padEnd(18), rs.map((r) => `${r[0]}/${r[1]}`).join(' '), ' kept', rs.map((r) => `${r[2]}/${r[3]}`).join(' '));
