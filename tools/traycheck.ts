/** Every Day's tray has the tools its tasks need and an answer for each of its events: node tools/traycheck.ts */
import { allDays, answersOf, unlocked } from '../src/sim/days.ts';

const TASK_TOOL: Record<string, string> = { tissue: 'tissue', sing: 'song', feed: 'food', water: 'water' };
// events the hands (cupping, flicking, petting) or Puff's huddle answer well enough on their own
const HANDY = new Set(['breeze', 'gust', 'wind', 'draft', 'swirl', 'aphids', 'ants', 'fly', 'bee', 'butterfly', 'ladyfriend', 'ball', 'kitten', 'child', 'bird',
  'squirrel', 'mouse', 'snail', 'caterpillar', 'frog', 'acorn', 'thunder', 'owl', 'fireworks', 'fog', 'static', 'heat', 'sprinkler', 'hiccups', 'grasshopper', 'worm', 'hedgehog', 'colddraft', 'leaf']);
let bad = 0;
for (const d of allDays()) {
  if (d.stage === 'wish') continue;
  const miss: string[] = [];
  for (const t of d.tasks) { const tool = TASK_TOOL[t.kind]; if (tool && !d.tools.includes(tool as never)) miss.push(`task ${t.kind} needs ${tool}`); }
  for (const e of new Set(d.events.map((x) => x.kind))) {
    const ans = answersOf(e).filter((t) => unlocked(t, d.world, d.n));
    if (ans.length && !ans.some((t) => d.tools.includes(t)) && !HANDY.has(e)) miss.push(`${e} needs ${ans.join('/')}`);
  }
  if (miss.length) { bad++; console.log(d.id, d.name.padEnd(24), d.tools.join(','), ' | ', miss.join('; ')); }
}
console.log(`${bad} Days short of a tool`);
