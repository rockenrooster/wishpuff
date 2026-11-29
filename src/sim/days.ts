/**
 * The 105 Days (PLAN.md section 11): World 1 written by hand (it teaches), Worlds 2-5 from a seeded composer over
 * each world's events, with every Day's name and story, the teaching Days and the bosses written by hand.
 * `npm test` checks every Day builds; tools/daycheck.ts plays them all with the bot.
 */
import type { DayDef, EventDef, EventKind, StageId, TaskDef, ToolId } from './day.ts';
import { hashSeed, rng } from './rng.ts';

export const WORLDS = [
  { id: 1, name: 'Sunny Windowsill', season: 'Spring' },
  { id: 2, name: 'Cottage Garden', season: 'Early summer' },
  { id: 3, name: 'Windy Meadow', season: 'High summer' },
  { id: 4, name: 'Rainy Woods', season: 'Autumn' },
  { id: 5, name: 'Frosty Greenhouse', season: 'Winter' },
];

type Spec = Partial<DayDef> & { name: string; story: string };
const E = (t: number, kind: EventKind, o: Partial<EventDef> = {}): EventDef => ({ t, kind, ...o });
const T = (kind: TaskDef['kind'], n?: number): TaskDef => (n === undefined ? { kind } : { kind, n });

// ---- World 1: written by hand -------------------------------------------------------------------

const W1: Spec[] = [
  { name: 'Hello, Puff', story: 'A tiny sprout on a sunny windowsill. She is thirsty!', stage: 'sprout', seconds: 70, start: { water: 30 }, drain: { water: 1.1, sun: 0.5, food: 0.05, joy: 1 },
    tools: ['water'], events: [E(20, 'ladyfriend')], tasks: [T('water', 2)], tip: 'Tap the watering can below, then press and hold over her pot to give her a drink.' },
  { name: 'Little Leaves', story: 'The sunbeam creeps along the sill. Keep her in the light.', stage: 'sprout', seconds: 75, beam: true, start: { sun: 40 },
    tools: ['water'], events: [], tasks: [T('sun', 55)], tip: 'Drag her pot along the sill to follow the sunbeam.' },
  { name: 'A Tiny Bud', story: 'A bud! She is hungry for something good.', stage: 'bud', seconds: 80, start: { food: 30 },
    tools: ['water', 'food'], events: [], tasks: [T('feed'), T('pet', 4)], tip: 'Stroke her head slowly to pet her. Slowly! Then tap the compost tea for a snack.' },
  { name: 'First Bloom', story: 'Her first sunny mane, and the bugs have noticed.', stage: 'bloom', seconds: 85,
    tools: ['water', 'food'], events: [E(14, 'fly', { side: -1 }), E(34, 'aphids', { n: 3 }), E(60, 'fly', { side: 1 })], tasks: [T('shoo', 3)], tip: 'Tap a bug to flick it away.' },
  { name: 'Sunny Mane', story: 'A butterfly wants to say hello. Let her land!', stage: 'bloom', seconds: 90, beam: true,
    tools: ['water', 'food'], events: [E(16, 'butterfly', { side: -1 }), E(42, 'aphids', { n: 2 }), E(62, 'butterfly', { side: 1 })], tasks: [T('butterfly'), T('photo'), T('sun', 50)],
    tip: 'When the butterfly lands on her head, tap the camera for a photo!' },
  { name: 'Goodnight, Bloom', story: 'The windows keep swinging open. Tonight she folds up to become a wish.', stage: 'closing', seconds: 90,
    tools: ['water', 'food'], events: [E(22, 'draft', { side: -1, dur: 25, power: 0.55 }), E(58, 'draft', { side: 1, dur: 25, power: 0.55 })], tasks: [T('window', 2)], tip: 'Tap an open window to close it.' },
  { name: 'Wish Clock', story: 'She woke up as a puff! She is so very fragile now...', stage: 'puff', seconds: 80,
    tools: ['water', 'food'], events: [E(8, 'breeze', { power: 0.9, dur: 50 })], tasks: [T('catch', 3)], lines: [0.4, 0.75, 0.9],
    tip: 'If a seed flies away, tap it in the air to catch it as a wish. Pet her ever so gently.' },
  { name: 'Breezy Morning', story: 'Drafts from both windows. Keep her fluff on!', stage: 'puff', seconds: 90,
    tools: ['water', 'food'], events: [E(14, 'draft', { side: -1, dur: 12, power: 0.75 }), E(38, 'gust', { side: 1, power: 0.85 }), E(56, 'draft', { side: 1, dur: 12, power: 0.75 }), E(76, 'gust', { side: -1, power: 0.9 })],
    tasks: [T('keep', 80)], tip: 'Press and hold beside her to cup her in your hands on that side.' },
  { name: 'Mochi Wakes Up', story: 'Mochi the kitten thinks Puff is a toy.', stage: 'puff', seconds: 90,
    tools: ['water', 'food'], events: [E(18, 'kitten', { side: -1 }), E(40, 'kitten', { side: 1 }), E(58, 'gust', { side: -1, power: 0.8 }), E(74, 'kitten', { side: -1 })],
    tasks: [T('keep', 80)], tip: 'When Mochi peeks over the sill, hold a finger on that side to cup Puff, or boop Mochi on the nose.' },
  { name: 'Pepper and Dust', story: 'Someone is cooking with pepper. Ah... ah...', stage: 'puff', seconds: 95,
    tools: ['water', 'food', 'tissue'], events: [E(14, 'sneeze'), E(32, 'sneeze'), E(44, 'fly', { side: 1 }), E(60, 'sneeze'), E(80, 'sneeze')],
    tasks: [T('tissue', 3)], tip: 'When she goes "ah... ah...", tap the tissue just before the sneeze.' },
  { name: 'Aphid Parade', story: 'A line of tiny green bugs is marching up her stem. Dot can help!', stage: 'puff', seconds: 95,
    tools: ['water', 'food', 'ladybug'], events: [E(10, 'aphids', { n: 4 }), E(42, 'aphids', { n: 4 }), E(72, 'gust', { side: -1, power: 0.85 })],
    tasks: [T('shoo', 6)], tip: 'Flick bugs low on her stem: a tap near her head is a puff of air. Or send Dot.' },
  { name: 'Hiccup Day', story: 'Hic! Every hiccup shakes her fluff.', stage: 'puff', seconds: 90,
    tools: ['water', 'food', 'tissue'], events: [E(14, 'hiccups', { n: 8 }), E(40, 'draft', { side: 1, dur: 10, power: 0.7 }), E(62, 'hiccups', { n: 8 })],
    tasks: [T('water', 2)], tip: 'A little drink cures hiccups.' },
  { name: 'Busy Kitchen', story: 'Pots, pans, pepper and a curious kitten.', stage: 'puff', seconds: 105,
    tools: ['water', 'food', 'tissue', 'ladybug'], events: [E(12, 'draft', { side: -1, dur: 10, power: 0.75 }), E(30, 'sneeze'), E(40, 'fly', { side: 1 }), E(55, 'kitten', { side: 1 }), E(74, 'gust', { side: -1, power: 0.95 }), E(90, 'sneeze')],
    tasks: [T('keep', 80), T('pet', 3)] },
  { name: 'The Glass Jar', story: 'Both windows burst open at once! Time for the jar.', stage: 'puff', seconds: 95,
    tools: ['water', 'food', 'jar'], events: [E(20, 'draft', { side: -1, dur: 9, power: 0.95 }), E(21, 'draft', { side: 1, dur: 9, power: 0.95 }), E(55, 'gust', { side: -1, power: 1.0 }), E(56.5, 'gust', { side: 1, power: 1.0 })],
    tasks: [T('keep', 75)], tip: 'Tap the jar to cover her. She cannot stay under it for long: she needs air and sun.' },
  { name: 'Wind and Whiskers', story: 'Drafts and pounces, back and forth.', stage: 'puff', seconds: 100,
    tools: ['water', 'food', 'tissue', 'jar'], events: [E(12, 'kitten', { side: 1 }), E(26, 'draft', { side: -1, dur: 10, power: 0.8 }), E(44, 'kitten', { side: -1 }), E(60, 'gust', { side: 1, power: 1.0 }), E(78, 'kitten', { side: 1 }), E(88, 'sneeze')],
    tasks: [T('keep', 80)] },
  { name: 'Kettle Morning', story: 'Steam, pepper and hiccups. What a morning!', stage: 'puff', seconds: 100,
    tools: ['water', 'food', 'tissue', 'ladybug', 'jar'], events: [E(10, 'sneeze'), E(22, 'aphids', { n: 3 }), E(36, 'hiccups', { n: 6 }), E(55, 'sneeze'), E(66, 'draft', { side: 1, dur: 10, power: 0.8 }), E(84, 'sneeze')],
    tasks: [T('tissue', 2), T('feed')] },
  { name: 'Sunbeam Chase', story: 'The sun races across the sill. Keep her warm!', stage: 'puff', seconds: 105, beam: true,
    tools: ['water', 'food', 'jar'], events: [E(16, 'draft', { side: -1, dur: 10, power: 0.7 }), E(38, 'fly', { side: 1 }), E(52, 'gust', { side: 1, power: 0.95 }), E(76, 'draft', { side: 1, dur: 10, power: 0.8 })],
    tasks: [T('sun', 55), T('keep', 80)] },
  { name: 'Everything at Once', story: 'A very busy day on the windowsill.', stage: 'puff', seconds: 115,
    tools: ['water', 'food', 'tissue', 'ladybug', 'jar'], events: [E(10, 'aphids', { n: 3 }), E(22, 'kitten', { side: -1 }), E(34, 'sneeze'), E(46, 'draft', { side: 1, dur: 10, power: 0.85 }), E(60, 'hiccups', { n: 6 }), E(74, 'gust', { side: -1, power: 1.05 }), E(90, 'kitten', { side: 1 }), E(102, 'sneeze')],
    tasks: [T('keep', 78), T('needs', 55)] },
  { name: "Mochi's Big Pounce", story: 'Mochi is very, very awake today.', stage: 'puff', seconds: 105,
    tools: ['water', 'food', 'jar'], events: [E(12, 'kitten', { side: -1 }), E(26, 'kitten', { side: 1 }), E(38, 'gust', { side: -1, power: 1.0 }), E(50, 'kitten', { side: -1 }), E(64, 'kitten', { side: 1 }), E(78, 'gust', { side: 1, power: 1.05 }), E(92, 'kitten', { side: -1 })],
    tasks: [T('keep', 80)] },
  { name: 'Spring Cleaning', story: 'The vacuum cleaner is coming. Hold on to your fluff!', stage: 'puff', seconds: 110, boss: true,
    tools: ['water', 'food', 'tissue', 'jar'], events: [E(14, 'vacuum', { side: -1, dur: 7, power: 1.0 }), E(30, 'sneeze'), E(42, 'vacuum', { side: 1, dur: 7, power: 1.05 }), E(58, 'draft', { side: -1, dur: 8, power: 0.85 }), E(59, 'draft', { side: 1, dur: 8, power: 0.85 }), E(76, 'sneeze'), E(86, 'vacuum', { side: -1, dur: 8, power: 1.15 })],
    tasks: [T('keep', 75)] },
];

// ---- Worlds 2-5: names, stories, bosses ---------------------------------------------------------

const NAMES: Record<number, [string, string][]> = {
  2: [
    ['Garden Gate', 'A new home in the garden bed. Everything smells of earth.'], ['Hello, Bumble', 'A fuzzy bee wants to visit her sunny mane.'],
    ['Picket Fence Breeze', 'The wind slips between the fence posts.'], ["Dot's Garden", 'Dot knows every aphid here by name.'],
    ['Sunset Fold', 'Tonight she folds her petals and dreams of being a wish.'], ['Fluff in the Flowerbed', 'A puff among the foxgloves.'],
    ['Sideways Wind', 'Gusts come in sideways over the fence.'], ['Leaf Shield', 'A big leaf makes a fine windbreak.'],
    ['First Raindrops', 'Grey clouds. Every raindrop knocks her fluff.'], ['Sparrow Morning', 'The sparrows think her seeds are breakfast.'],
    ['Ants on Parade', 'Ants tickle! Try not to make her giggle.'], ['Sprinkler Tick-Tock', 'Tick, tick, tick... splash!'],
    ['Butterfly Garden', 'So many butterflies. Let them land.'], ['A Rolling Ball', 'Someone is playing ball nearby.'],
    ['Snail Trail', 'A silvery snail is heading for her leaves.'], ['Gusty Gate', 'The garden gate bangs in the wind.'],
    ['Shower and Sparrows', 'Rain, then hungry birds.'], ['The Gnome Sees All', 'Even the gnome is worried today.'],
    ['Garden Party', 'Everyone came to visit at once.'], ['Mowing Monday', 'The lawnmower! It is coming this way!'],
    ['Over the Fence', 'Her puff is perfect. Time to make a wish.'],
  ],
  3: [
    ['Hilltop Bloom', 'Up on the windy hill, sunny and bright.'], ['Kite Weather', 'Kites dance overhead in the wind.'],
    ['Folding Up', 'Dusk on the hill. She closes up to become a wish.'], ['Big Sky Puff', 'A puff under a very big sky.'],
    ['Swirly Whirly', 'The wind spins round and round. Let her huddle!'], ['Sing for Me', 'A song keeps her calm.'],
    ['Pollen Season', 'Gold pollen everywhere. Ah... ah...'], ['Goldfinch Visit', 'Goldfinches love dandelion seeds.'],
    ['Picnic Blanket', 'Children! They love blowing dandelions...'], ['Grasshopper Hop', 'Boing! Boing! Something is bouncing about.'],
    ['Heatwave', 'So hot. Keep her watered and shaded.'], ['Steady Westerly', 'The wind blows and blows from one side.'],
    ['Racing Clouds', 'Clouds race past, and so does the wind.'], ['Little Hands', 'Little hands reaching for a wish.'],
    ['Thunder Far Away', 'A rumble on the horizon.'], ['Windmill Turning', 'The windmill turns fast today.'],
    ['Pollen and Gales', 'Sneezes in a gale. Oh dear.'], ['All the Kites', 'Every kite in the county is up.'],
    ['Before the Storm', 'The air goes still and heavy...'], ['The Big Storm', 'Thunder, rain and a gale on the hill!'],
    ['Into the Clouds', 'Her puff is perfect. Time to make a wish.'],
  ],
  4: [
    ['Mossy Bud', 'A soft green bud by a mossy stone.'], ['Drizzle Bloom', 'A sunny bloom in the gentle drizzle.'],
    ['Toadstool Dusk', 'The toadstools glow. She folds up for the night.'], ['Puff Under the Ferns', 'A puff in the dripping woods.'],
    ['Acorn Season', 'Acorns fall from the oak. Watch their shadows!'], ['Lantern Light', 'The woods get dark. A lantern helps.'],
    ['Pitter Patter', 'Rain on every leaf.'], ['Foggy Morning', 'Fog hides what is coming.'],
    ['Frog Pond', 'A frog splashes in the puddle.'], ['Squirrel Business', 'A squirrel is burying something nearby.'],
    ['Hailstones', 'Little ice balls from the sky!'], ['Owl at Midnight', 'Who-hoo! Something hoots in the dark.'],
    ['Leaf Fall', 'Leaves twirl down all day long.'], ['Moth Dance', 'Moths come to dance in the dark.'],
    ['Downpour', 'It is really raining now.'], ['Stream Song', 'The stream sings and the wind joins in.'],
    ['Chestnut Drop', 'Heavy chestnuts drop without warning.'], ['Fog and Owls', 'A foggy night full of hoots.'],
    ['Thunder in the Pines', 'The storm rolls through the trees.'], ['Hailstorm Night', 'Hail, thunder and an owl, all in the dark.'],
    ['Through the Canopy', 'Her puff is perfect. Time to make a wish.'],
  ],
  5: [
    ['Winter Bud', 'A warm greenhouse in the snow.'], ['Bloom Under Glass', 'Sunshine through frosty glass.'],
    ['Fairy Lights', 'The fairy lights twinkle as she folds up.'], ['First Frost', 'Frost creeps in. A blanket will help.'],
    ['Drip, Drop', 'Melting snow drips through the roof.'], ['Door Left Open', 'Brr! Someone left the door open.'],
    ['Snow on the Roof', 'The snow on the glass roof creaks...'], ['Sweater Sparks', 'Static! Her fluff stands on end. No touching!'],
    ['Tiny Visitor', 'A little mouse has come in from the cold.'], ['Lantern Moths', 'Moths around the lamp at night.'],
    ['Cold Snap', 'The coldest day of the year.'], ['Robin at the Window', 'A robin taps the glass.'],
    ['Icicle Morning', 'Icicles drip in the morning sun.'], ['Stove Crackle', 'The stove crackles and pops.'],
    ['Blizzard Outside', 'Snow swirls outside. The door rattles.'], ['Frost Ferns', 'Frost ferns grow on the glass.'],
    ['Midnight Snow', 'A snowy night in the greenhouse.'], ['Everything Frosty', 'Frost, drips, drafts and mice.'],
    ['Countdown', 'Almost the new year...'], ['Fireworks Night', 'Fireworks! Bang! Whizz! Crackle!'],
    ['The Great Wish', 'The last and biggest wish of all.'],
  ],
};

/** World pools: events with a cost, the first Day they appear, and the tools that answer them. */
interface Pool { kind: EventKind; cost: number; from: number; power?: [number, number]; dur?: [number, number]; n?: [number, number]; side?: boolean; night?: boolean }
const POOLS: Record<number, Pool[]> = {
  2: [
    { kind: 'gust', cost: 1, from: 6, power: [0.75, 1.05], side: true }, { kind: 'bee', cost: 0.5, from: 2 }, { kind: 'butterfly', cost: 0.2, from: 1 },
    { kind: 'aphids', cost: 0.5, from: 1, n: [2, 4] }, { kind: 'ants', cost: 0.5, from: 11, n: [3, 4] }, { kind: 'rain', cost: 0.9, from: 9, power: [0.5, 0.9], dur: [8, 14] },
    { kind: 'bird', cost: 0.9, from: 10, side: true }, { kind: 'sprinkler', cost: 0.8, from: 12, dur: [10, 16] }, { kind: 'ball', cost: 0.7, from: 14, side: true },
    { kind: 'snail', cost: 0.3, from: 15, side: true, dur: [10, 14] }, { kind: 'wind', cost: 1.1, from: 8, power: [0.6, 0.85], dur: [6, 10], side: true },
  ],
  3: [
    { kind: 'gust', cost: 1, from: 4, power: [0.85, 1.2], side: true }, { kind: 'swirl', cost: 1.3, from: 5, power: [0.8, 1.05], dur: [2, 3] },
    { kind: 'wind', cost: 1.1, from: 12, power: [0.7, 0.95], dur: [6, 10], side: true }, { kind: 'pollen', cost: 0.9, from: 7, dur: [9, 12], side: true },
    { kind: 'sneeze', cost: 0.7, from: 7 }, { kind: 'bird', cost: 0.9, from: 8, side: true }, { kind: 'child', cost: 1.1, from: 9 },
    { kind: 'ball', cost: 0.7, from: 10, side: true }, { kind: 'thunder', cost: 0.6, from: 15 }, { kind: 'rain', cost: 0.9, from: 13, power: [0.6, 1.0], dur: [8, 12] },
    { kind: 'butterfly', cost: 0.2, from: 1 }, { kind: 'bee', cost: 0.5, from: 1 },
  ],
  4: [
    { kind: 'rain', cost: 0.9, from: 2, power: [0.6, 1.0], dur: [8, 14] }, { kind: 'downpour', cost: 1.3, from: 15, dur: [7, 10] }, { kind: 'hail', cost: 1.3, from: 11, dur: [5, 8] },
    { kind: 'acorn', cost: 0.8, from: 5 }, { kind: 'frog', cost: 0.6, from: 9, side: true, dur: [8, 10] }, { kind: 'squirrel', cost: 0.6, from: 10, side: true, dur: [7, 10] },
    { kind: 'owl', cost: 0.6, from: 12, night: true }, { kind: 'moths', cost: 0.6, from: 14, night: true, side: true }, { kind: 'fog', cost: 0.4, from: 8, dur: [20, 30] },
    { kind: 'hiccups', cost: 0.6, from: 7, n: [5, 7] }, { kind: 'thunder', cost: 0.6, from: 15 }, { kind: 'gust', cost: 1, from: 4, power: [0.8, 1.1], side: true },
    { kind: 'butterfly', cost: 0.2, from: 1 },
  ],
  5: [
    { kind: 'frost', cost: 0.8, from: 4, power: [0.8, 1.3], dur: [18, 26] }, { kind: 'colddraft', cost: 1.1, from: 6, power: [0.7, 1.0], dur: [8, 12], side: false },
    { kind: 'drips', cost: 0.7, from: 5, dur: [10, 16] }, { kind: 'snowslide', cost: 0.9, from: 7 }, { kind: 'static', cost: 0.5, from: 8, dur: [8, 12] },
    { kind: 'mouse', cost: 0.4, from: 9, side: true, dur: [8, 10] }, { kind: 'moths', cost: 0.6, from: 10, night: true, side: true }, { kind: 'hiccups', cost: 0.6, from: 11, n: [5, 7] },
    { kind: 'sneeze', cost: 0.7, from: 12 }, { kind: 'gust', cost: 1, from: 6, power: [0.8, 1.1], side: true }, { kind: 'fireworks', cost: 0.8, from: 19, n: [2, 4] },
    { kind: 'butterfly', cost: 0.2, from: 2 },
  ],
};

/** Tools that answer each event (the tray shows the Day's). */
const ANSWERS: Partial<Record<EventKind, ToolId[]>> = {
  sneeze: ['tissue'], pollen: ['tissue', 'umbrella'], aphids: ['ladybug'], ants: ['ladybug'], rain: ['umbrella'], downpour: ['umbrella', 'jar'],
  hail: ['umbrella', 'jar'], sprinkler: ['umbrella'], gust: ['shield', 'jar'], wind: ['shield'], swirl: ['jar'], draft: ['shield'],
  colddraft: ['blanket', 'shield'], frost: ['blanket', 'lantern'], drips: ['umbrella'], snowslide: ['jar'], owl: ['lantern', 'song'],
  moths: ['lantern'], fireworks: ['song', 'jar'], thunder: ['song'], child: ['bubbles'], bird: ['bubbles'], kitten: ['bubbles'],
  squirrel: ['bubbles'], mouse: ['bubbles'], acorn: ['umbrella'], heat: ['hat', 'umbrella'], hiccups: ['water'],
};
/** The tools that answer an event (the tray check, tools/traycheck.ts). */
export function answersOf(kind: EventKind): ToolId[] {
  return ANSWERS[kind] ?? [];
}
/** When each tool unlocks: [world, day]. */
const UNLOCK: Record<ToolId, [number, number]> = {
  hand: [1, 1], water: [1, 1], food: [1, 3], tissue: [1, 10], ladybug: [1, 11], jar: [1, 14], shield: [2, 8], umbrella: [2, 9],
  song: [3, 6], bubbles: [3, 9], hat: [3, 11], lantern: [4, 6], blanket: [5, 4],
};
export function unlocked(tool: ToolId, w: number, n: number): boolean {
  const [uw, un] = UNLOCK[tool];
  return w > uw || (w === uw && n >= un);
}

const STAGE_START: Record<number, StageId[]> = {
  2: ['bud', 'bloom', 'bloom', 'bloom', 'closing'],
  3: ['bloom', 'bloom', 'closing'],
  4: ['bud', 'bloom', 'closing'],
  5: ['bud', 'bloom', 'closing'],
};
const NIGHTS: Record<number, number[]> = { 4: [6, 12, 14, 18, 20], 5: [10, 17, 20] };

/** Hand-written teaching Days and bosses for Worlds 2-5: n -> events (+ tasks, tools). */
const HAND: Record<string, Partial<DayDef>> = {
  '2-8': { events: [E(14, 'wind', { side: -1, power: 0.75, dur: 10 }), E(40, 'wind', { side: 1, power: 0.75, dur: 10 }), E(66, 'gust', { side: -1, power: 0.95 })], tasks: [T('keep', 80)], tip: 'Drag the big leaf to the side the wind comes from.' },
  '2-9': { events: [E(14, 'rain', { power: 0.7, dur: 14 }), E(46, 'butterfly'), E(60, 'rain', { power: 0.8, dur: 12 })], tasks: [T('keep', 80)], weather: 'cloudy', tip: 'Tap the umbrella to open it over her. Rain on the soil still waters her.' },
  '2-20': { boss: true, events: [E(12, 'bird', { side: 1 }), E(22, 'mower', { side: -1, dur: 8, power: 1.0 }), E(38, 'gust', { side: 1, power: 1.0 }), E(48, 'bird', { side: -1 }), E(60, 'mower', { side: 1, dur: 8, power: 1.1 }), E(78, 'aphids', { n: 3 }), E(88, 'mower', { side: -1, dur: 9, power: 1.2 })], tasks: [T('keep', 72)] },
  '3-5': { events: [E(14, 'swirl', { power: 0.9, dur: 2.5 }), E(36, 'gust', { side: -1, power: 1.0 }), E(56, 'swirl', { power: 1.0, dur: 3 }), E(74, 'gust', { side: 1, power: 1.05 })], tasks: [T('keep', 75)], tip: 'Tap her face button to let her huddle: she tucks her fluff in tight for a few seconds.' },
  '3-6': { events: [E(16, 'thunder'), E(34, 'gust', { side: 1, power: 0.9 }), E(52, 'thunder'), E(70, 'thunder')], tasks: [T('calm')], tip: 'When the lightning flashes, sing to her or pet her before the boom.' },
  '3-9': { events: [E(14, 'child'), E(34, 'bird', { side: -1 }), E(50, 'child'), E(70, 'gust', { side: 1, power: 1.0 })], tasks: [T('keep', 75)], tip: 'Blow bubbles: children (and birds) would much rather chase bubbles.' },
  '3-11': { heat: 2.2, events: [E(20, 'butterfly'), E(40, 'gust', { side: -1, power: 0.9 }), E(64, 'bee')], tasks: [T('water', 3), T('needs', 55)], tip: 'In a heatwave she drinks fast. The sun hat gives her shade.' },
  '3-20': { boss: true, weather: 'rain', events: [E(10, 'thunder'), E(18, 'rain', { power: 0.9, dur: 18 }), E(26, 'gust', { side: -1, power: 1.1 }), E(40, 'thunder'), E(48, 'swirl', { power: 1.05, dur: 3 }), E(60, 'downpour', { dur: 10 }), E(66, 'thunder'), E(78, 'gust', { side: 1, power: 1.2 }), E(92, 'thunder')], tasks: [T('keep', 70)] },
  '4-5': { events: [E(14, 'acorn'), E(30, 'acorn'), E(44, 'rain', { power: 0.6, dur: 10 }), E(62, 'acorn'), E(76, 'acorn')], tasks: [T('keep', 78)], tip: 'Watch for an acorn\'s shadow: tap it to bat the acorn away.' },
  '4-6': { events: [E(16, 'moths', { side: -1 }), E(36, 'owl'), E(54, 'moths', { side: 1 }), E(72, 'owl')], tasks: [T('keep', 80)], tip: 'Light the lantern: she is less scared, and moths fly to it instead of her.' },
  '4-20': { boss: true, weather: 'rain', events: [E(10, 'owl'), E(18, 'hail', { dur: 7 }), E(30, 'thunder'), E(38, 'moths', { side: -1 }), E(48, 'hail', { dur: 8 }), E(58, 'thunder'), E(66, 'owl'), E(76, 'downpour', { dur: 9 }), E(86, 'thunder'), E(94, 'hail', { dur: 6 })], tasks: [T('keep', 68)] },
  '5-4': { events: [E(10, 'frost', { power: 1.0, dur: 30 }), E(48, 'frost', { power: 1.1, dur: 30 })], tasks: [T('keep', 80)], tip: 'Wrap her in the blanket when the frost creeps in. Unwrap her for the sun.' },
  '5-8': { events: [E(12, 'static', { dur: 12 }), E(34, 'gust', { side: -1, power: 0.9 }), E(50, 'static', { dur: 12 }), E(70, 'gust', { side: 1, power: 0.9 })], tasks: [T('keep', 80)], tip: 'Static! Do not touch her while her fluff crackles.' },
  '5-20': { boss: true, events: [E(10, 'fireworks', { n: 3 }), E(24, 'frost', { power: 1.2, dur: 30 }), E(34, 'fireworks', { n: 4 }), E(50, 'colddraft', { dur: 10, power: 0.9 }), E(64, 'fireworks', { n: 4 }), E(80, 'snowslide'), E(90, 'fireworks', { n: 5 })], tasks: [T('keep', 70)] },
};

const r2 = (v: number) => Math.round(v * 100) / 100;

function compose(w: number, n: number, name: string, story: string): DayDef {
  const id = `${w}-${String(n).padStart(2, '0')}`;
  const seed = hashSeed('wishpuff-' + id);
  const r = rng(seed);
  const stage: StageId = n === 21 ? 'wish' : STAGE_START[w][n - 1] ?? 'puff';
  const night = (NIGHTS[w] ?? []).includes(n);
  const hand = HAND[`${w}-${n}`];
  const seconds = n === 21 ? 600 : hand?.boss ? 110 : Math.round(85 + Math.min(n, 18) * 1.6 + r() * 8);
  // the difficulty budget rises through the world and from world to world
  const budget = stage === 'puff' ? 2.2 + (w - 2) * 0.6 + n * 0.22 : 1.2;
  const pool = POOLS[w].filter((p) => p.from <= n && (!p.night || night));
  const events: EventDef[] = [];
  if (!hand?.events && n !== 21) {
    let spent = 0;
    let t = 10 + r() * 4;
    let guard = 0;
    while (pool.length && spent < budget && t < seconds - 12 && guard++ < 40) {
      const p = pool[Math.floor(r() * pool.length)];
      if (stage !== 'puff' && p.cost > 0.9) continue;
      const ev: EventDef = { t: r2(t), kind: p.kind };
      if (p.side) ev.side = r() < 0.5 ? -1 : 1;
      if (p.power) ev.power = r2((p.power[0] + r() * (p.power[1] - p.power[0]) * Math.min(1, n / 15)) * (1 + Math.max(0, w - 2) * 0.05));
      // a steady wind lasts many seconds: never stronger than 1 (World 5's cold drafts reached 1.14 and stripped her)
      if ((p.kind === 'wind' || p.kind === 'colddraft') && (ev.power ?? 0) > 1) ev.power = 1;
      if (p.dur) ev.dur = r2(p.dur[0] + r() * (p.dur[1] - p.dur[0]));
      if (p.n) ev.n = Math.round(p.n[0] + r() * (p.n[1] - p.n[0]));
      events.push(ev);
      spent += p.cost * (ev.power ?? 1);
      // from the middle of a world on (and more in later worlds), a second thing can come close behind
      if (stage === 'puff' && n >= 10 && w >= 3 && r() < 0.18 + (w - 3) * 0.08) {
        const q = pool[Math.floor(r() * pool.length)];
        if (q.kind !== p.kind && q.cost <= 1) {
          const ev2: EventDef = { t: r2(t + 1.2 + r() * 1.5), kind: q.kind };
          if (q.side) ev2.side = r() < 0.5 ? -1 : 1;
          if (q.power) ev2.power = r2(q.power[0] + r() * (q.power[1] - q.power[0]) * 0.6);
          if (q.dur) ev2.dur = r2(q.dur[0]);
          if (q.n) ev2.n = q.n[0];
          events.push(ev2);
          spent += q.cost;
        }
      }
      // room to answer: a telegraph and a breath between hard things
      t += (w >= 4 ? 4.8 : 5.5) + (ev.dur ?? 0) * 0.5 + r() * (9 - Math.min(5, n * 0.25));
    }
    // always one kind visitor
    if (!events.some((e) => e.kind === 'butterfly' || e.kind === 'bee')) events.push({ t: r2(seconds * 0.45), kind: r() < 0.5 ? 'butterfly' : 'bee', side: r() < 0.5 ? -1 : 1 });
    // later friends and hoppers, on their own dice (so every other event of the Day stays as it was):
    // Wiggles in the garden and the woods, Bristle at dusk and at night, grasshoppers on the windy meadow, goldfinches
    const rx = rng(seed ^ 0x5bd1e995);
    const sd = () => (rx() < 0.5 ? -1 : 1);
    if ((w === 2 || w === 4) && rx() < 0.4) events.push({ t: r2(seconds * (0.3 + rx() * 0.3)), kind: 'worm', side: sd() });
    if ((w === 4 && night) || (w === 2 && stage === 'closing')) events.push({ t: r2(seconds * (0.5 + rx() * 0.2)), kind: 'hedgehog', side: sd() });
    if (w === 3 && n === 10) for (const f of [0.22, 0.48, 0.74]) events.push({ t: r2(seconds * f), kind: 'grasshopper', side: sd() });
    else if (w === 3 && stage === 'puff' && n > 10 && n < 20 && rx() < 0.35) events.push({ t: r2(seconds * (0.35 + rx() * 0.4)), kind: 'grasshopper', side: sd() });
    if (w === 3 && n === 8 && !events.some((e) => e.kind === 'bird')) events.push({ t: r2(seconds * 0.4), kind: 'bird', side: sd() });
    events.sort((a, b) => a.t - b.t);
  }
  const evs = hand?.events ?? events;
  // the tray: water and food always, then whatever answers the Day's events (if unlocked), the jar from its unlock on
  const tools = new Set<ToolId>(['water', 'food']);
  for (const e of evs) for (const tool of ANSWERS[e.kind] ?? []) if (unlocked(tool, w, n)) tools.add(tool);
  if (stage === 'puff' && unlocked('jar', w, n)) tools.add('jar');
  if (night && unlocked('lantern', w, n)) tools.add('lantern');
  if (hand?.heat && unlocked('hat', w, n)) tools.add('hat');
  if (n === HAND_TOOL_DAY[w]?.n) tools.add(HAND_TOOL_DAY[w].tool);
  const list = [...tools].slice(0, 6);
  // "take a photo of X" (section 10): the butterflies' own Day asks for one
  const tasks: TaskDef[] = [...(hand?.tasks ?? pickTasks(r, stage, evs)), ...(name === 'Butterfly Garden' ? [T('photo')] : [])];
  // a full tray still holds what the tasks ask for and the only answer to a sneeze, drips or a roof slide (the least
  // needed tool makes room; tools/traycheck.ts checks every Day)
  const need = new Set<ToolId>();
  for (const t of tasks) { if (t.kind === 'tissue') need.add('tissue'); if (t.kind === 'sing') need.add('song'); }
  for (const e of evs) {
    const k: ToolId | null = e.kind === 'sneeze' ? 'tissue' : e.kind === 'drips' ? 'umbrella' : e.kind === 'snowslide' ? 'jar' : null;
    if (k && unlocked(k, w, n)) need.add(k);
  }
  for (const k of need) {
    if (list.includes(k)) continue;
    const keep = new Set<ToolId>(['water', 'food', ...need, ...(n === HAND_TOOL_DAY[w]?.n ? [HAND_TOOL_DAY[w].tool] : [])]);
    let j = list.length - 1;
    while (j >= 0 && keep.has(list[j])) j--;
    if (j >= 0) list[j] = k;
  }
  const l2 = Math.min(0.78, 0.6 + w * 0.012 + n * 0.004);
  const l3 = Math.min(0.92, 0.82 + w * 0.01 + n * 0.002);
  return {
    id, world: w, n, name, story, tip: hand?.tip, stage, seconds, seeds: 110 + w * 10, seed,
    drain: { water: 0.6 + w * 0.04, sun: 0.6, food: 0.22, joy: 1 },
    tools: list, events: evs, tasks, lines: [0.4, r2(l2), r2(l3)],
    night, weather: hand?.weather ?? (evs.some((e) => e.kind === 'rain' || e.kind === 'downpour' || e.kind === 'hail') ? 'cloudy' : w === 5 ? 'snow' : 'clear'),
    heat: hand?.heat, boss: hand?.boss,
  };
}
/** The Day a world puts a new tool in the tray even if no event asks for it (it is taught then). */
const HAND_TOOL_DAY: Record<number, { n: number; tool: ToolId }> = { 2: { n: 8, tool: 'shield' }, 3: { n: 6, tool: 'song' }, 4: { n: 6, tool: 'lantern' }, 5: { n: 4, tool: 'blanket' } };

function pickTasks(r: () => number, stage: StageId, evs: EventDef[]): TaskDef[] {
  const opts: TaskDef[] = [];
  if (stage === 'puff') opts.push(T('keep', 75 + Math.floor(r() * 3) * 5), T('catch', 3 + Math.floor(r() * 3)));
  else opts.push(T('pet', 4), T('needs', 55));
  opts.push(T('water', 2), T('feed'));
  if (evs.some((e) => e.kind === 'butterfly')) opts.push(T('butterfly'));
  if (evs.some((e) => e.kind === 'bee')) opts.push(T('bee'));
  if (evs.some((e) => e.kind === 'sneeze')) opts.push(T('tissue', 1));
  if (evs.some((e) => e.kind === 'bird')) opts.push(T('noBird'));
  if (evs.some((e) => e.kind === 'aphids' || e.kind === 'ants')) opts.push(T('shoo', 2));
  const a = opts[Math.floor(r() * 2)];
  let b = opts[2 + Math.floor(r() * (opts.length - 2))];
  if (b.kind === a.kind) b = opts[2];
  return [a, b];
}

function fromSpec(n: number, s: Spec): DayDef {
  const id = `1-${String(n).padStart(2, '0')}`;
  return {
    id, world: 1, n, name: s.name, story: s.story, tip: s.tip, stage: s.stage ?? 'puff', seconds: s.seconds ?? 90, seeds: 110,
    seed: hashSeed('wishpuff-' + id), drain: s.drain ?? { water: 0.6, sun: 0.6, food: 0.2, joy: 1 }, start: s.start,
    tools: s.tools ?? ['water', 'food'], events: s.events ?? [], tasks: s.tasks ?? [], lines: s.lines ?? [0.4, 0.62, 0.84],
    beam: s.beam, boss: s.boss, weather: 'clear',
  };
}

let cache: DayDef[] | null = null;
/** Every Day, in order (World 1 Day 1 .. World 5 Day 21). */
export function allDays(): DayDef[] {
  if (cache) return cache;
  const out: DayDef[] = W1.map((s, i) => fromSpec(i + 1, s));
  out.push(fromSpec(21, { name: 'First Wish', story: 'Her puff is perfect. Time to make your very first wish.', stage: 'wish', seconds: 600, tools: [] }));
  for (let w = 2; w <= 5; w++) NAMES[w].forEach(([name, story], i) => out.push(compose(w, i + 1, name, story)));
  cache = out;
  return out;
}

/** The Daily Dew (PLAN.md section 15): one seeded Day for each date, from a later world's pool, with a twist. */
/**
 * Gentle mode (Settings): every third bump or gust stays away (never one a task needs), the wind is softer and the
 * warnings come sooner. The stars ask the same.
 */
export function gentle(def: DayDef): DayDef {
  const need = new Set(def.tasks.map((t) => t.kind));
  const WIND = new Set<EventKind>(['gust', 'swirl', 'wind', 'draft', 'colddraft']);
  const BUMPS = new Set<EventKind>(['kitten', 'child', 'ball', 'vacuum', 'mower', 'acorn', 'bird', 'squirrel', 'owl', 'fireworks', 'snowslide', 'hail', 'thunder', 'downpour']);
  const keepWind = need.has('catch') || need.has('window');
  let k = 0;
  const events = def.events
    .filter((e) => !((BUMPS.has(e.kind) || (WIND.has(e.kind) && !keepWind)) && ++k % 3 === 2))
    .map((e) => (WIND.has(e.kind) ? { ...e, power: (e.power ?? 1) * 0.85 } : e));
  return { ...def, events, gentle: true };
}

/** The Daily Dew's twists (PLAN.md section 15): each date gets one, in turn. */
export const TWISTS = [
  { id: 'gusty', name: 'Gusty day', story: 'Every gust is a little stronger today.' },
  { id: 'sneezy', name: 'Double sneezes', story: 'Pollen everywhere: every sneeze comes twice!' },
  { id: 'hands', name: 'Only hands', story: 'No tools today: just your hands, water and tea.' },
  { id: 'visitors', name: 'Visiting day', story: 'Butterflies and bees keep dropping by.' },
  { id: 'topsy', name: 'Topsy-turvy wind', story: 'The wind keeps changing its mind!' },
] as const;
/** The rare Dandeling colour a date's first clear plants: silver, moonglow or rainbow, and golden now and then. */
export function dailyColour(dateKey: number): number {
  return [9, 8, 10, 9, 10, 8, 9, 11][dateKey % 8];
}

/** `reach`: the furthest world the player has opened (the Daily Dew never sends them past it) */
export function dailyDay(dateKey: number, reach = 5): DayDef {
  const r = rng(dateKey * 2654435761);
  const w = 2 + Math.floor(r() * Math.max(1, Math.min(4, reach - 1)));
  const n = 10 + Math.floor(r() * 9);
  const base = compose(w, n, 'Daily Dew', '');
  const tw = TWISTS[dateKey % TWISTS.length];
  const R = rng(dateKey * 40503 + 7);
  const T = base.seconds;
  const side = () => (R() < 0.5 ? -1 : 1);
  const WINDY = new Set<EventKind>(['gust', 'wind', 'swirl', 'draft', 'colddraft']);
  let events: EventDef[] = base.events.map((e) => ({ ...e }));
  let tasks = base.tasks;
  const first: ToolId[] = [];
  if (tw.id === 'gusty') {
    events = events.map((e) => (WINDY.has(e.kind) ? { ...e, power: r2(Math.min(1.4, (e.power ?? 1) * 1.15)) } : e));
    if (!events.some((e) => e.kind === 'gust')) for (const f of [0.3, 0.62]) events.push({ t: r2(T * f), kind: 'gust', side: side(), power: 0.95 });
    first.push('shield');
  } else if (tw.id === 'sneezy') {
    if (!events.some((e) => e.kind === 'sneeze')) for (const f of [0.25, 0.5, 0.75]) events.push({ t: r2(T * f), kind: 'sneeze' });
    for (const e of events.filter((x) => x.kind === 'sneeze')) events.push({ t: r2(e.t + 3.5), kind: 'sneeze' });
    first.push('tissue');
  } else if (tw.id === 'hands') {
    // only what hands (cupping, flicking, petting, the watering can) can answer
    const HANDY = new Set<EventKind>(['breeze', 'gust', 'wind', 'draft', 'colddraft', 'rain', 'aphids', 'ants', 'fly', 'moths', 'bee', 'butterfly', 'bird',
      'ball', 'kitten', 'child', 'squirrel', 'mouse', 'snail', 'caterpillar', 'frog', 'acorn', 'thunder', 'owl', 'fireworks', 'hiccups', 'fog', 'static', 'heat', 'sprinkler']);
    events = events.filter((e) => HANDY.has(e.kind));
    tasks = base.stage === 'puff' ? [{ kind: 'keep', n: 70 }, { kind: 'water', n: 2 }] : [{ kind: 'pet', n: 4 }, { kind: 'water', n: 2 }];
  } else if (tw.id === 'visitors') {
    for (const f of [0.2, 0.45, 0.7]) events.push({ t: r2(T * f + 1.5), kind: 'butterfly', side: side() });
    events.push({ t: r2(T * 0.58), kind: 'bee', side: side() });
  } else {
    // topsy-turvy: every gust, wind and draft comes back from the other side
    for (const e of events.filter((x) => x.side && (x.kind === 'gust' || x.kind === 'wind' || x.kind === 'draft'))) {
      events.push({ ...e, t: r2(e.t + (e.kind === 'gust' ? 2.6 : (e.dur ?? 6) + 1.5)), side: -e.side!, power: r2((e.power ?? 1) * 0.8) });
    }
    first.push('shield');
  }
  events = events.filter((e) => e.t < T - 4).sort((a, b) => a.t - b.t);
  // the tray: water and food, the twist's own tool, then what the Day's events need
  let tools: ToolId[] = ['water', 'food'];
  if (tw.id !== 'hands') {
    const want: ToolId[] = [...first];
    for (const e of events) want.push(...(ANSWERS[e.kind] ?? []));
    if (base.stage === 'puff') want.push('jar');
    if (base.night) want.push('lantern');
    for (const t of want) if (unlocked(t, w, n) && !tools.includes(t) && tools.length < 6) tools.push(t);
  } else tools = ['water', 'food'];
  return { ...base, id: `daily-${dateKey}`, name: 'Daily Dew', story: tw.story, twist: tw.name, n: 0, events, tasks, tools };
}

/** Storm Watch: an endless Day; its events are added as it runs (play.ts). */
export function stormDay(world: number): DayDef {
  const base = compose(world, 12, 'Storm Watch', 'How long can you keep her fluff on?');
  return { ...base, id: 'storm', n: 0, seconds: 100000, events: [], tasks: [], weather: 'cloudy', tools: [...new Set([...base.tools, 'jar', 'umbrella', 'shield'] as ToolId[])].filter((t) => t !== 'hat') };
}

/** More events for Storm Watch after time t: harder the longer it runs. */
export function stormEvents(world: number, t: number, seed: number): EventDef[] {
  const r = rng(seed);
  const pool = POOLS[Math.max(2, world)].filter((p) => !p.night);
  const out: EventDef[] = [];
  const k = Math.min(2.2, 1 + t / 120);
  let at = t;
  for (let i = 0; i < 3; i++) {
    const p = pool[Math.floor(r() * pool.length)];
    const ev: EventDef = { t: r2(at), kind: p.kind };
    if (p.side) ev.side = r() < 0.5 ? -1 : 1;
    if (p.power) ev.power = r2(Math.min(1.5, (p.power[0] + r() * (p.power[1] - p.power[0])) * (0.85 + 0.25 * k)));
    if (p.dur) ev.dur = r2(p.dur[0] + r() * (p.dur[1] - p.dur[0]));
    if (p.n) ev.n = Math.round(p.n[0] + r() * (p.n[1] - p.n[0]));
    out.push(ev);
    at += Math.max(2.6, 7.5 - t / 40) + r() * 2;
  }
  return out;
}

export function dayById(id: string): DayDef | undefined {
  return allDays().find((d) => d.id === id);
}
export const DAYS_PER_WORLD = 21;
