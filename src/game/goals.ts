/**
 * Goals (PLAN.md section 14): forty little achievements, each with a Wishes reward, checked from the save. A goal
 * once reached stays reached (save.goals[id] = the time). `newGoals` returns the ones just reached.
 */
import type { Save } from './save.ts';

export interface Goal { id: string; name: string; text: string; wishes: number; ok(s: Save, x: GoalCtx): boolean }
export interface GoalCtx { totalStars: number; worldDone: (w: number) => boolean; seasonPerfect: boolean }

const st = (s: Save, k: string) => s.stats[k] ?? 0;
const named = (s: Save) => s.meadow.plants.filter((p) => p.name).length;
const colours = (s: Save) => new Set(s.meadow.plants.map((p) => p.colour)).size;
const wishesMade = (s: Save) => [1, 2, 3, 4, 5].filter((w) => s.flags[`wish_w${w}`] !== undefined).length;
/** the critters she meets become friends (PLAN.md section 14) */
export const FRIENDS = [
  { kind: 'ladybug', name: 'Dot', what: 'ladybug' }, { kind: 'bee', name: 'Bumble', what: 'bee' }, { kind: 'butterfly', name: 'Flutter', what: 'butterfly' },
  { kind: 'kitten', name: 'Mochi', what: 'kitten' }, { kind: 'bird', name: 'Pip', what: 'sparrow' }, { kind: 'snail', name: 'Shelly', what: 'snail' },
  { kind: 'frog', name: 'Ribbit', what: 'frog' }, { kind: 'squirrel', name: 'Acorn', what: 'squirrel' }, { kind: 'owl', name: 'Hoot', what: 'owl' },
  { kind: 'moths', name: 'Lumi', what: 'moth' }, { kind: 'mouse', name: 'Nibbles', what: 'mouse' }, { kind: 'aphids', name: 'Sprout', what: 'aphid (a cheeky one)' },
  { kind: 'worm', name: 'Wiggles', what: 'earthworm' }, { kind: 'hedgehog', name: 'Bristle', what: 'hedgehog' },
];
const FRIEND_KINDS = FRIENDS.map((f) => f.kind);
const friends = (s: Save) => FRIEND_KINDS.filter((k) => s.diary.includes(k)).length;

export const GOALS: Goal[] = [
  { id: 'drink', name: 'First Drink', text: 'Give her her very first drink', wishes: 20, ok: (s) => st(s, 'water') >= 1 },
  { id: 'water25', name: 'Green Thumb', text: 'Water her 25 times', wishes: 60, ok: (s) => st(s, 'water') >= 25 },
  { id: 'tea10', name: 'Tea Time', text: 'Give her compost tea 10 times', wishes: 50, ok: (s) => st(s, 'feed') >= 10 },
  { id: 'pet25', name: 'Gentle Touch', text: 'Pet her 25 times', wishes: 50, ok: (s) => st(s, 'pet') >= 25 },
  { id: 'pet200', name: 'Best Friends', text: 'Pet her 200 times', wishes: 150, ok: (s) => st(s, 'pet') >= 200 },
  { id: 'catch10', name: 'Catcher', text: 'Catch 10 floating seeds', wishes: 50, ok: (s) => st(s, 'caught') >= 10 },
  { id: 'catch100', name: 'Wish Net', text: 'Catch 100 floating seeds', wishes: 150, ok: (s) => st(s, 'caught') >= 100 },
  { id: 'tissue5', name: 'Bless You', text: 'Stop 5 sneezes with the tissue', wishes: 60, ok: (s) => st(s, 'tissue') >= 5 },
  { id: 'window10', name: 'Draft Stopper', text: 'Close 10 windows and doors', wishes: 60, ok: (s) => st(s, 'window') >= 10 },
  { id: 'shoo25', name: 'Bug Flicker', text: 'Flick 25 bugs away', wishes: 60, ok: (s) => st(s, 'shoo') >= 25 },
  { id: 'dot10', name: "Dot's Lunch", text: 'Let Dot munch 10 aphids', wishes: 60, ok: (s) => st(s, 'aphidEaten') >= 10 },
  { id: 'clean', name: 'Not a Single Seed', text: 'End a puff Day with every seed on her head', wishes: 120, ok: (s) => st(s, 'flawless') >= 1 },
  { id: 'season', name: 'Shining Season', text: 'Three stars on every Day of a season', wishes: 250, ok: (_s, x) => x.seasonPerfect },
  { id: 'stars50', name: 'Star Collector', text: 'Collect 50 stars', wishes: 80, ok: (_s, x) => x.totalStars >= 50 },
  { id: 'stars150', name: 'Star Gazer', text: 'Collect 150 stars', wishes: 150, ok: (_s, x) => x.totalStars >= 150 },
  { id: 'stars300', name: 'Superstar', text: 'Collect 300 stars', wishes: 300, ok: (_s, x) => x.totalStars >= 300 },
  { id: 'wish1', name: 'First Wish', text: 'Make your first wish', wishes: 50, ok: (s) => wishesMade(s) >= 1 },
  { id: 'wish5', name: 'Wishmaker', text: 'Make all five wishes', wishes: 300, ok: (s) => wishesMade(s) >= 5 },
  { id: 'land50', name: 'Seed Flier', text: 'Land 50 seeds in the faraway meadow', wishes: 80, ok: (s) => st(s, 'planted') >= 50 },
  { id: 'land500', name: 'Sky Gardener', text: 'Land 500 seeds', wishes: 250, ok: (s) => st(s, 'planted') >= 500 },
  { id: 'meadow25', name: 'Little Meadow', text: 'Grow 25 Dandelings', wishes: 80, ok: (s) => s.meadow.plants.length >= 25 },
  { id: 'meadow100', name: 'Big Meadow', text: 'Grow 100 Dandelings', wishes: 200, ok: (s) => s.meadow.plants.length >= 100 },
  { id: 'colours6', name: 'Colour Hunter', text: 'Find 6 Dandeling colours', wishes: 100, ok: (s) => colours(s) >= 6 },
  { id: 'colours12', name: 'Rainbow Keeper', text: 'Find all 12 Dandeling colours', wishes: 400, ok: (s) => colours(s) >= 12 },
  { id: 'names5', name: 'Name Giver', text: 'Name 5 Dandelings', wishes: 60, ok: (s) => named(s) >= 5 },
  { id: 'hats5', name: 'Hat Lover', text: 'Own 5 things to wear', wishes: 120, ok: (s) => s.owned.outfit.length >= 5 },
  { id: 'pots4', name: 'Potter', text: 'Own 4 pots', wishes: 120, ok: (s) => s.owned.pot.length >= 4 },
  { id: 'decor3', name: 'Meadow Maker', text: 'Put 3 decorations in the Meadow', wishes: 120, ok: (s) => s.owned.decor.length >= 3 },
  { id: 'toys5', name: 'Toy Box Full', text: 'Own all 8 Meadow toys', wishes: 150, ok: (s) => s.owned.toy.length >= 5 },
  { id: 'dress10', name: 'Tiny Tailor', text: 'Dress up 10 Dandelings', wishes: 80, ok: (s) => s.meadow.plants.filter((p) => p.hat || p.face || p.neck).length >= 10 },
  { id: 'photos10', name: 'Shutterbug', text: 'Take 10 photos', wishes: 80, ok: (s) => st(s, 'photos') >= 10 },
  { id: 'daily5', name: 'Morning Dew', text: 'Finish 5 Daily Dews', wishes: 150, ok: (s) => st(s, 'dailies') >= 5 },
  { id: 'storm2', name: 'Storm Chaser', text: 'Last 2 minutes in Storm Watch', wishes: 100, ok: (s) => s.storm.best >= 120 },
  { id: 'storm4', name: 'Eye of the Storm', text: 'Last 4 minutes in Storm Watch', wishes: 250, ok: (s) => s.storm.best >= 240 },
  { id: 'w1', name: 'Spring', text: 'Finish the Sunny Windowsill', wishes: 100, ok: (_s, x) => x.worldDone(1) },
  { id: 'w2', name: 'Early Summer', text: 'Finish the Cottage Garden', wishes: 150, ok: (_s, x) => x.worldDone(2) },
  { id: 'w3', name: 'High Summer', text: 'Finish the Windy Meadow', wishes: 200, ok: (_s, x) => x.worldDone(3) },
  { id: 'w4', name: 'Autumn', text: 'Finish the Rainy Woods', wishes: 250, ok: (_s, x) => x.worldDone(4) },
  { id: 'w5', name: 'The Great Wish', text: 'Finish the Frosty Greenhouse', wishes: 400, ok: (_s, x) => x.worldDone(5) },
  { id: 'friends6', name: 'Friend Maker', text: 'Meet 6 friends', wishes: 100, ok: (s) => friends(s) >= 6 },
  { id: 'friends12', name: 'Everyone Loves Her', text: `Meet all ${FRIENDS.length} friends`, wishes: 300, ok: (s) => friends(s) >= FRIENDS.length },
  { id: 'free5', name: 'Free Spirit', text: 'Take 5 free flights from the Meadow', wishes: 150, ok: (s) => st(s, 'flights') >= 5 },
];

/** The goals reached now that were not before; they are marked (and their wishes given) here. */
export function newGoals(s: Save, x: GoalCtx): Goal[] {
  const out: Goal[] = [];
  for (const g of GOALS) {
    if (s.goals[g.id]) continue;
    if (g.ok(s, x)) {
      s.goals[g.id] = Date.now();
      s.wishes += g.wishes;
      out.push(g);
    }
  }
  return out;
}
