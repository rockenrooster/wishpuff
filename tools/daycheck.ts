// Plays every Day with the bot (careful and novice, several seeds) and prints a report:
//   node tools/daycheck.ts [world] [seeds]
import { playDay } from '../src/sim/bot.ts';
import { allDays } from '../src/sim/days.ts';

const world = Number(process.argv[2] ?? 0);
const seeds = Number(process.argv[3] ?? 3);
const days = allDays().filter((d) => !world || d.world === world);
let fails = 0;
const rows: string[] = [];
for (const d of days) {
  const c = [], nv = [];
  for (let s = 1; s <= seeds; s++) {
    c.push(playDay(d, 'careful', s));
    nv.push(playDay(d, 'novice', s));
  }
  const avg = (a: { kept: number }[]) => a.reduce((x, y) => x + y.kept, 0) / a.length;
  const stars = (a: { stars: number }[]) => a.map((x) => x.stars).join('');
  const cBad = c.some((x) => x.stars < 2), nBad = nv.some((x) => x.stars < 1);
  if (cBad || nBad) fails++;
  rows.push(`${d.id} ${d.stage.padEnd(7)} ${d.name.padEnd(26)} careful ${stars(c)} kept ${(avg(c) * 100).toFixed(0).padStart(3)}%  novice ${stars(nv)} kept ${(avg(nv) * 100).toFixed(0).padStart(3)}%  lines ${d.lines.join('/')} ${cBad || nBad ? ' <<' : ''}`);
}
console.log(rows.join('\n'));
const all = days.length;
console.log(`\n${all} Days; ${fails} outside the bounds (careful >= 2 stars, novice >= 1 star)`);
