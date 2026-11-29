# WISHPUFF — the game plan

*Owner's brief (2026-11-29): a super content-rich game about taking care of a fragile dandelion: protect it, feed it,
water it. Same project layout as the other games (GitHub Pages, release key, in-app updater), a graphics engine like
KITTEN SNACKS', the cute and adorable factor of KITTEN SNACKS, plus extreme fragility, because she is a dandelion.
Audio and visuals at KITTEN SNACKS' quality or better. Claude decides everything (the owner is asleep).*

Companion documents: `ART_AUDIO.md` (how it looks and sounds), `TECH.md` (how it is built, tested and shipped),
`PROGRESS.md` (what exists today).

---

## 1. The one-line pitch

**Puff is the most fragile dandelion in the world. Keep her watered, fed, sunny and happy, and keep every last wisp of
her fluff on her head, through drafts, sneezes, bees, birds, storms and lawnmowers. Then, when her puff is perfect,
make a wish, become the wind, and carry her seeds across the sky to plant a meadow of little Dandelings.**

## 2. Pillars

1. **Adorable first.** Puff has big glossy eyes, blushing cheeks, a tiny mouth, a voice of breathy giggles and "eep!"s,
   and two leaf arms she waves, hugs herself with and hides her face behind. Everything she does has a little animation,
   a sound and (on the phone) a buzz. KITTEN SNACKS' rule applies: every interaction is juicy.
2. **Extreme fragility.** Her seed head is a sphere of real parachutes. Wind, a fast finger, a sneeze, a giggle, a
   raindrop, a bee bumping her, her own fright: each can send seeds floating away, one by one, glowing in the light.
   The player learns to be *gentle*: slow strokes, careful aim, calm music. Neglect makes her *more* fragile (a thirsty,
   sad dandelion sheds faster), so care and protection are one system.
3. **Losses are beautiful, not punishing.** A lost seed drifts off with a sigh and a wave from Puff, and can still be
   caught in mid-air and saved as a Wish. Nothing dies. Days can always be replayed.
4. **A storybook diorama.** Five tilt-shifted miniature worlds through the seasons, lit like KITTEN SNACKS (shadow map,
   bloom, tone curve, colour grade, vignette), with weather, a sun that crosses the sky and night with fireflies.
5. **Lots to do, lots to collect.** 105 Days, 5 Wish Flights, a living Meadow sandbox that fills with your Dandelings,
   12 friends, 24 outfits, 16 pots, 10 garden toys, 12 Dandeling colours, a photo album with stickers, a daily Day and
   an endless storm.

## 3. The core loop

```
   Day (90-180 s)                         Season (world)                        Forever
 ┌───────────────────────┐   stars, seeds  ┌───────────────────────────┐  seeds  ┌──────────────────────────┐
 │ dawn: Puff wakes      │ ─────────────►  │ 20 Days, then the Wish:    │ ─────►  │ the Meadow: Dandelings   │
 │ care: water/sun/food/ │                 │ choose a wish, blow,       │         │ grow, bloom, puff, seed; │
 │   joy                 │  Wishes (coins) │ Seed Flight carries the    │         │ dress up, name, photos;  │
 │ protect: telegraphed  │ ─────────────►  │ seeds to the Meadow        │         │ friends visit            │
 │   threats + tools     │   Dot's Shop    └───────────────────────────┘         └──────────────────────────┘
 │ dusk: stars + seeds   │   (outfits, pots, toys)          ▲  daily Day, Storm Watch, collections, goals
 └───────────────────────┘
```

- **A Day** is one level: a sun arc from dawn to dusk, compressed into 1.5 to 3 minutes. Puff's needs drain, threats
  come in (always telegraphed), the player uses the Day's tools. At dusk: stars (fluff kept, needs, the Day's tasks) and
  the seeds still on her head go into the Wish Jar.
- **The Wish Jar** holds *Wishes*, the game's soft currency (seeds kept at dusk, seeds caught in mid-air, star bonuses,
  the daily). Spent in **Dot's Shop** on outfits, pots, toys and Meadow decorations. Nothing is ever sold for money.
- **Each world ends with a Wish Day**: the biggest, most glowing puff of the season. Choose one of three wishes (each a
  reward), blow (swipe up, or blow into the microphone when that setting is on), and every seed bursts into the sky.
  The **Seed Flight** follows: the player *is the wind*, steering the flock up through the sky past birds, webs and rain
  to a faraway meadow. Every seed that lands becomes a Dandeling in the Meadow.
- **The Meadow** is the KITTEN SNACKS Playroom of this game: no goal, just Puff and all her Dandelings on a grassy hill.
  They grow in real time (sprout, bud, bloom, puff), so there is something new on every visit.

## 4. Puff

- **Name**: the player names her on the first launch ("What is her name?", default **Puff**; changeable in Settings).
  The game calls her by that name everywhere and uses she/her.
- **Body**: a rosette of toothed dandelion leaves at the base; a short, chubby, slightly bendy stem; two small toothed
  leaves just under her head that work as arms; the head (her face on a soft receptacle) framed by a halo of seed
  parachutes in the puff stage, or by a lion's mane of yellow petals in the bloom stage.
- **Face**: KITTEN SNACKS' face language: eyes open / happy arcs / sleepy / sad / wide; blush that deepens when she is
  pleased or embarrassed; mouth closed smile, open "oh", tiny grin, pout, yawn. Freckles of seed dots on her cheeks.
- **Stages** (a Day says which one):

| Stage | Look | Fragile part | Where |
|---|---|---|---|
| Sprout | two round seed leaves and a tiny curled face-bud | none (learn care) | World 1, Days 1-2 |
| Bud | a green bud with a gold tuft, face on the bud | none | World 1 Day 3; the first Day of every world |
| Bloom | a sunny yellow mane of 120 petals round her face | petals (a few, they regrow by dusk) | early Days of each world |
| Closing | the bloom folds shut at dusk (cutscene) | none | the Day before the first puff Day |
| **Puff** | 100 to 180 seed parachutes, a glowing white halo | **every seed** | most Days |
| Wish puff | the season's biggest puff, sparkling | every seed (the Wish) | each Wish Day |

- **Moods**: Joy shows on her face and in her posture (perky, droopy, wilted); she shivers when scared, trembles before
  a sneeze, giggles when tickled, sighs and waves bye-bye at every seed she loses, covers her bald spots with her leaves
  when she has lost a lot and blushes about it.
- **Voice**: tiny, breathy, high: giggles ("hee-hee"), "eep!", "ooh", "mmm" (drinking), "ahh" (sunshine), humming,
  a sleepy yawn, little snores ("pff... pff"), "a-a-a-CHOO!", "bye-bye" sighs, "yay!", worried "uh-oh". Synthesised, not
  recorded (ART_AUDIO.md).

## 5. Needs

Four needs, shown as four small round dials at the top of the screen, each with an icon and a fill:

| Need | Drains when | Filled by | Too low | Too much |
|---|---|---|---|---|
| **Water** | always; fast in heat and sun | the watering can on the soil; rain on the soil; mist | stem droops, leaves curl: **seeds loosen faster** | over 100% for 3 s: a puddle, soggy roots, Joy falls |
| **Sun** | in shade, under the jar or the umbrella, on cloudy days; never at night (she sleeps) | sunbeams: drag the pot into the light (World 1), open the curtain, move the shade | pale, sleepy, sheds a little | heatwave Days: over 90% she wilts unless watered |
| **Food** | slowly, faster after a big storm | compost tea and treats on the soil (a few a Day) | pale leaves, weak stem (looser seeds) | none |
| **Joy** | when scared, lonely, stuffy (jar), thirsty, losing seeds | gentle pets on her head, songs, friends visiting, sunshine, catching her lost seeds | trembles: **sheds seeds on her own** | none |

Needs never kill her; they change her looks, her voice and how easily she sheds. Between Days she is reset to good.

## 6. Fragility (the heart of the game)

Every seed has its own **hold** (0.2 to 1.0; a few weak ones droop visibly and tremble). Every frame each attached seed
feels a **stress**: wind on its side of the head (less behind shields), shakes (her own shivers, giggles, sneezes,
startles, hiccups), touch (the speed of a finger near her head), hits (raindrops, hail, a bee, a beak). Stress above
hold: the seed lets go (with a few tens of ms of stagger so a gust peels seeds off in a lovely cascade), and flies off
downwind as a real little parachute.

- **Stress multipliers**: thirsty x1.4, hungry x1.2, sad x1.3, sunless x1.1, happy and calm x0.8; while she *huddles*
  (tucks her fluff in, section 8) x0.3.
- **Touch**: a finger moving near her head pushes air: speed under the *gentle* line = a pet (Joy up, a soft chime,
  the fluff parts under the finger and springs back); over it = seeds fly. The fluff *shivers* as the finger nears the
  line, and a soft ring shows the air, so the player learns the speed by feel.
- **Catching**: a seed in the air for 2 to 5 s can be tapped: it goes into the Wish Jar with a sparkle (it does not go
  back on her head). Catching is the busy, happy part of a windy moment.
- **Visuals of loss**: bald patches show where seeds were; under 40% she blushes and covers her head with a leaf; under
  15% she is "a little bald dandelion" and the Day still goes on.
- **Typical costs** (tuned by the bot, TECH.md): an unblocked gust 10-25% of the seeds; a sneeze 8-15%; a bird peck
  3-6 seeds; a fast finger 1-5; a giggle 1-3; a heavy rain 10-20% unless covered; a breeze only the weak seeds.

## 7. Tools

The bottom tray holds the Day's tools (four to six at once). Tap a tool to hold it; the hand (pet, shoo, catch, cup) is
always there. Each tool is a small 3D prop with its own animation and sound.

| Tool | Use | Catch |
|---|---|---|
| **Hand** (always) | stroke her head slowly to pet; tap critters to shoo; tap floating seeds to catch; **press and hold beside her to cup her** in two mittened hands on that side (blocks wind and rain from that side) | shooing too close to her head is a draft; cupping hands tire (a stamina ring) and start to shake |
| **Watering can** | hold over the pot: it tilts and pours; Water rises | on her head instead of the soil: seeds fall and she sputters; too much: a puddle |
| **Compost tea** | tap the soil: Food up | three a Day |
| **Glass jar** | tap: a cloche over her; blocks everything | no sun, she gets stuffy (Joy drains), the glass fogs; at most 8-12 s, then she knocks |
| **Leaf shield** | drag a big leaf to her left or right: blocks wind from that side until moved | the wind can come from the other side |
| **Umbrella** | tap: a tiny umbrella over her; blocks rain, hail, drips, harsh sun | a strong gust flips it inside out unless the hand steadies it |
| **Tissue** | when she goes "ah... ah...", tap to hold it under her nose: no sneeze | too early or too late: ACHOO |
| **Ladybug (Dot)** | send Dot: she flies to the nearest aphid and eats it | one aphid at a time |
| **Song** | a short rhythm strip: tap the notes; she sings along, calms (stops trembling), Joy up; at night she falls asleep | missed notes: she giggles (a few seeds) |
| **Bubbles** | blow bubbles: distracts kids, the kitten, birds and bees for a while | bubbles that pop on her shake her |
| **Lantern** | at night: lights the dark (she is less scared), draws moths away to it | moths circle it, not her, only while it is lit |
| **Blanket** | wrap her on cold nights: no frost, Joy up | blocks sun; take it off at dawn |
| **Sun hat** | shade on heatwave Days without losing all sun | wind can lift it |

And the **environment answers taps** where it makes sense: close the open window (World 1), shut the greenhouse door
(World 5), turn off the sprinkler (World 2), call the bee to a flower (World 2), drag the pot along the sill to follow
the sunbeam (World 1).

## 8. Puff's own move: Huddle

From World 3, the button with her face: she tucks all her fluff in tight (real dandelion clocks close up when the air is
wet). For up to 4 s: seeds x0.3 stress, no sun, Joy drains. Then a cool-down. The answer to a gust the player cannot
otherwise block.

## 9. Threats and events

Every threat is telegraphed by sight (in the world and with an edge marker showing its shape and side), by sound, and
by haptics where it matters, at least 1.2 s before it can cost a seed. Events by world (section 11) come from this
list:

| # | Event | Telegraph | What it does | Answers |
|---|---|---|---|---|
| 1 | Breeze | grass ripples, a soft whoosh | weak seeds only | none needed; keep her calm |
| 2 | Gust (left / right) | white wind streaks and leaves at the edge, a rising whoosh, an arrow marker | big peel-off on the open side | cup hands on that side, leaf shield, jar, huddle |
| 3 | Swirl | streaks circling | from all sides | jar, huddle |
| 4 | Steady wind | the grass leans for 6-12 s | constant pull from one side | leaf shield |
| 5 | Draft (indoors) | the window/door swings open with a creak | steady wind until closed | tap the window/door to close it, shield |
| 6 | Rain | clouds darken, pitter-patter | drops hit her: some seeds; drops on the soil water her | umbrella (keeps the watering), jar |
| 7 | Downpour | heavy clouds, thunder rumble | many drops | umbrella + hands |
| 8 | Hail | white streaks, clatter | hard hits | umbrella, jar |
| 9 | Thunder | lightning flash, then 1-3 s, then the boom | she jumps out of her skin (startle: seeds) | comfort her between flash and boom (stroke or song) |
| 10 | Sneeze | her nose twitches, "ah... ah..." | big burst | tissue at the right moment |
| 11 | Pollen cloud | gold motes drift in | sneezes come faster | umbrella or shield in its path |
| 12 | Hiccups | "hic!" | each hiccup jolts a few seeds | the watering can: a sip on her leaves cures it |
| 13 | Aphids | tiny green bugs climb the pot and stem | they nibble: Food drains; at the head they tickle (giggles) | flick them (hand, low on the stem), Dot |
| 14 | Ants | a line of ants | they tickle her stem: giggles | flick, or let them pass while she is calm |
| 15 | Bee | buzzing, a bee wobbles in | lovely in bloom (Joy, pollen); on a puff it bumbles into the fluff | call it to a nearby flower; bubbles |
| 16 | Butterfly | flutters in | lands on her: lots of Joy; its take-off flutters 1-2 seeds | leave it (a photo moment) |
| 17 | Caterpillar | munching sound | eats a leaf: Food drains | pick it up and drop it on the clover |
| 18 | Snail | a silvery trail up the pot | slow; slimes a leaf | pick it up and move it |
| 19 | Sparrow / goldfinch | hops closer in stages | pecks seeds | clap (double tap) or bubbles before it reaches her |
| 20 | Kitten paw (World 1) | two ears peek over the sill, a wiggle | a playful swat from the side | jar, shield, or toss a toy (bubbles) |
| 21 | Curious child (World 3) | a big hand and "ooh, a wish!" | tries to blow her | bubbles to distract, cup hands |
| 22 | Rolling ball | a ball bounces toward the pot | bump: shake | cup hands or shield on that side |
| 23 | Vacuum cleaner (World 1 boss) | a roar grows from one side | strong suction from one side, then the other | shield, jar, close the door |
| 24 | Lawnmower (World 2 boss) | rumble, grass clippings | blast of clippings and wind as it passes, twice | shield, umbrella, then jar at the pass |
| 25 | Sprinkler | tick-tick-tick, a sweeping spray | spray hits her | umbrella, or tap the tap to turn it off |
| 26 | Heatwave | heat shimmer, the sun grows | water and sun climb/drain fast | water often, sun hat, umbrella shade |
| 27 | Frost | blue sparkles creep in | frost crystals on her fluff: shaking then costs double | blanket, lantern warmth |
| 28 | Falling acorns / chestnuts (World 4) | a rustle above, a shadow grows | a hit is a big shake | tap the shadow to bat it away, umbrella |
| 29 | Falling leaves | leaves twirl down | a leaf landing on her covers her sun; tickles | flick it off gently |
| 30 | Owl hoot (night) | two eyes in the dark | startle | lantern, comfort |
| 31 | Fog | the world greys | telegraphs shorter | lantern helps see |
| 32 | Squirrel | chitter, digging | the ground shakes | bubbles, shoo |
| 33 | Frog | a croak, a hop | splashes from the puddle | shield |
| 34 | Cold draft (World 5) | the greenhouse door rattles | cold steady wind | shut the door, blanket |
| 35 | Drips (World 5) | drops gather on the glass roof | drip hits | umbrella, catch with hand |
| 36 | Roof snow slide (World 5) | creak, a slab slides | a thump that shakes everything | jar or huddle at the thump |
| 37 | Mouse (World 5) | squeak, a nose in the pots | nibbles leaves | toss a crumb (bubbles slot: treat), shoo |
| 38 | Moths (night) | fluttering toward the light | they bump her | lantern |
| 39 | Fireworks (World 5 boss) | whistle, then bang | big startles, sparks | comfort, song, jar |
| 40 | Static (World 5) | crackle | fluff stands up (cute), a touch then zaps seeds | no touching until it fades |

Kind visitors (butterfly, bee in bloom, ladybug, worm, friends) give Joy and photo moments; the game always mixes them
in so a Day is never only scary.

## 10. A Day, in detail

- **Intro card**: the Day's name and a one-line story ("A breezy morning. Someone left the window open!"), the goals,
  the tools, Dot's tip for anything new.
- **Dawn**: the sun rises, Puff wakes (yawn, stretch, blink), needs start at 70-90%.
- **The day**: the sun crosses the sky (lighting and shadows move with it), events follow the Day's script with a seeded
  shuffle, the music adds a tension layer while a threat is near and resolves when it passes.
- **Dusk**: the light goes gold, threats stop, she yawns; the seeds still on her ripen and go into the Wish Jar with a
  sparkle trail. In the bloom stage she folds her petals for the night.
- **The score card**: fluff kept (a big percentage and her portrait), needs (the four dials' average), tasks (ticks),
  stars, Wishes earned, a "best" mark, buttons: Next, Replay, Map.
- **Stars**: 1 star: she made it to dusk with at least the Day's floor (usually 40%). 2 stars: fluff at or above the
  Day's second line (60-80%) and needs averaged at least 40%. 3 stars: fluff at or above the third line (80-95%) and
  every task done. The lines rise through each world.
- **Tasks** (one to three a Day, from a pool): water her N times; keep Joy above 50%; make her giggle N times *gently*;
  catch N floating seeds; let the butterfly land; befriend the bee; sing at sunset; never use the jar; keep every
  need above 30%; no seed lost to the bird; take a photo of X (the camera button on the HUD).
- **Pause**: the bottom-left button; the sim stops, the world keeps swaying.
- **Fail?** There is none: a Day always reaches dusk. Below the floor it is 0 stars ("Puff is a little bald today"), a
  hug animation, Replay.

## 11. The five worlds

Each world is a season, a diorama, a music piece in its own key, its own critters and hazards, and two to three new
tools. 20 Days each plus the Wish Day (105 Days). Days 1-5 teach one new thing each, 6-15 mix, 16-19 are hard, Day 20
is the boss, then the Wish.

### World 1: Sunny Windowsill (spring, indoors)
A cottage kitchen window: terracotta pot on a painted wooden sill, lace curtains, a sash window that opens onto a
blurred spring garden, a kettle, teacups, a sleepy cream-coloured kitten called Mochi on the radiator.
- **Stages**: sprout (Days 1-2), bud (3), bloom (4-5), closing (6), puff from Day 7.
- **New**: needs and care (water, compost tea), the sunbeam that moves along the sill (drag the pot), petting, shooing,
  catching, cupped hands, the tissue, the jar (Day 14).
- **Events**: drafts (window, door), sneezes (pepper from cooking, dust from the curtain), a fly, aphids, Mochi's paw,
  hiccups, kettle steam (warm, she likes it).
- **Boss, Day 20 "Spring Cleaning"**: the vacuum cleaner sweeps the kitchen twice, drafts from both sides, Mochi
  startled into a leap.
- **Wish flight 1, "Out the Window"**: through the window, over the kitchen garden, up past the cottage roof.

### World 2: Cottage Garden (early summer)
A raised garden bed with a picket fence, foxgloves and sunflowers, a birdbath, a hose, a garden gnome, a shed.
- **Stages**: bud (1), bloom (2-4), closing (5), puff from 6.
- **New**: gusts from the sides, the leaf shield, the umbrella, Dot the ladybug, calling the bee.
- **Events**: gusts, light rain, bees, butterflies, aphid swarms, ants, sparrows, the sprinkler, a rolling ball, a snail.
- **Boss, Day 20 "Mowing Monday"**: the lawnmower passes twice, clippings and wind; sparrows follow it.
- **Wish flight 2, "Over the Fence"**: over the fence, the rooftops of the lane, the church tower.

### World 3: Windy Meadow (high summer)
An open hill of long grass and wildflowers, a distant windmill, kites, racing clouds, a picnic blanket.
- **Stages**: bloom (1-2), closing (3), puff from 4.
- **New**: swirls, steady wind, Huddle, the song, bubbles.
- **Events**: strong gusts, swirls, pollen sneezes, goldfinches, grasshoppers, the curious child, a kite string,
  heatwave, thunder.
- **Boss, Day 20 "The Big Storm"**: thunder, downpour, gale, and the picnic flying away.
- **Wish flight 3, "Into the Clouds"**: up the hillside, through the clouds, past a hot-air balloon.

### World 4: Rainy Woods (autumn)
A mossy forest edge: toadstools, ferns, a babbling stream, falling leaves, a fallen log, fog at dawn.
- **Stages**: bud (1), bloom (2), closing (3), puff from 4.
- **New**: night halves (Days end in the dark), the lantern, falling acorns, fog.
- **Events**: rain and downpours, hail, acorns, falling leaves, squirrel, frog, owl, moths, fog, hiccups.
- **Boss, Day 20 "Hailstorm Night"**: hail, thunder and an owl in the dark.
- **Wish flight 4, "Through the Canopy"**: between branches and spider webs, up through the treetops.

### World 5: Frosty Greenhouse (winter)
A Victorian glass greenhouse at the bottom of a snowy garden: fairy lights, potting bench, a little stove, snow on the
roof, a robin outside.
- **Stages**: bud (1), bloom (2), closing (3), puff from 4.
- **New**: frost, the blanket, the sun hat (warm sun through glass), static.
- **Events**: cold drafts (door), drips, roof snow slides, frost, a mouse, moths, static, fireworks.
- **Boss, Day 20 "Fireworks Night"**: New Year: whistles, bangs, sparks, frost.
- **Wish flight 5, "The Great Wish"**: over the snowy village under the northern lights, and down into a spring meadow:
  the ending, where every Dandeling the player planted blooms at once. Credits roll over the Meadow.

## 12. The Wish and the Seed Flight

- **Wish Day**: no threats, a golden afternoon; Dot and every friend met gather round. The player picks one of three
  **wishes** (each the world's special reward: a friend, an outfit, a pot, a toy, a Meadow decoration). "Close your
  eyes... make your wish... and blow!" A swipe up (or a real breath into the microphone, Settings, off by default) and
  her whole puff bursts into the sky with a swell of music. Puff, bald and beaming, waves.
- **Seed Flight** (75-90 s, portrait, rising): the flock of seeds (as many as her Wish puff held, 100-180) rises
  through a scrolling sky; parallax hills, houses, trees and clouds slide by. **The player is the wind**: the flock
  drifts toward the finger; a flick is a gust that dashes the flock aside. Seeds that hit a hazard are lost (they
  sigh): branches, spider webs (stick), birds (swoop), rain clouds (soak: sink and fall), chimney smoke, kite strings,
  hail, sprinklers, fireworks. Pickups: dew sparkles (Wishes), warm updrafts (a speed boost that pulls the flock
  together), lost seeds (join the flock). At the top the flock sails to the faraway meadow and settles; each seed that
  lands is a new Dandeling.
- **Free Flights**: from the Meadow, any Dandeling in the puff stage can be blown to start a flight over a random
  course from the five, for Wishes and more Dandelings.

## 13. The Meadow (sandbox)

A grassy hill under an open sky, Puff in her pot at the centre, every Dandeling the player has planted around her.
- **Living**: each Dandeling grows in real time (planted, sprout 10 min, bud 1 h, bloom 6 h, puff 12 h, then the cycle
  again from bud: dandelions are perennial). A puffed Dandeling that is blown (by the player, a toy or a breeze) sheds
  seeds that plant new Dandelings nearby, up to the Meadow's cap (150 on high, 100 mid, 60 low); past the cap, the
  seeds float up as Wishes.
- **Day and night**: follows the clock (or a toggle); at night they close and sleep, fireflies come out, the moon rises.
- **Interactions**: gentle pets (each one giggles in its own voice), a **rain cloud** tool (water all), the **song**
  (every Dandeling sings a harmony: a choir that grows with the Meadow), **pinwheel** (a breeze: careful!), **bubble
  wand**, **wind chime**, **music box**, **kite**, **firefly jar**, **rainbow** (after rain), **sun lamp**; friends
  visit (bees, butterflies, ladybugs, snails, Pip the sparrow once befriended).
- **Dress-up**: tap a Dandeling with the wardrobe tool: hats, bows, glasses, scarves (the 24 outfits), on Puff too.
- **Names**: every Dandeling can be named; names stay across launches.
- **Photos**: the camera button: frame, shoot, decorate with stickers and frames, keep in the Album (12 to 24 photos,
  kept outside the save, KITTEN SNACKS' lesson).
- **Pots**: Puff's pot can be swapped from the 16 pots (Dot's Shop or wishes).

## 14. Collections, goals and the shop

| Collection | How many | How |
|---|---|---|
| **Friends** | 12: Dot (ladybug), Bumble (bee), Flutter (butterfly), Shelly (snail), Wiggles (earthworm), Pip (sparrow), Ribbit (frog), Nibbles (mouse), Lumi (moth), Bristle (hedgehog), Acorn (squirrel), Hoot (owl) | a Day's friendship condition (let Flutter land three times; call Bumble to a flower...) |
| **Outfits** | 24: sun hat, straw boater, beanie, flower crown, ribbon bow, party hat, tiny crown, chef hat, beret, bucket hat, top hat, headphones, heart glasses, round glasses, sunglasses, scarf, bow tie, pearl dew necklace, raincoat hood, ear muffs, bee antennae, ladybug wings, star clip, wizard hat | Dot's Shop, wishes, goals |
| **Pots** | 16: terracotta, painted terracotta, teacup, rain boot, tin can, teapot, mug, seashell, egg cup, wheelbarrow, bucket, watering can, basket, birdhouse, snow globe, golden pot | shop, wishes |
| **Toys** | 10 Meadow toys (section 13) | shop, wishes |
| **Dandeling colours** | 12: classic gold, cream, strawberry pink, lavender, sky blue, mint, peach, coral, silver, moonglow (glows at night), rainbow prism, golden (very rare) | each planted seed rolls a colour; flights and wishes raise the odds |
| **Weather diary** | the 40 events of section 9 | survive one of each |
| **Stickers and frames** | 20 stickers, 8 frames | world sets, goals |
| **Goals** | 40 achievements ("a whole Day without losing a seed", "100 seeds caught", "befriend every friend") | Album tab |

**Dot's Shop**: a little stall in the Meadow run by Dot: three items on display each day (one outfit, one pot or toy,
one decoration), prices 20 to 400 Wishes, everything also earnable.

## 15. More modes

- **Daily Dew**: one special Day every day (a seeded world, stage and twist: "Upside-down wind", "Double sneezes",
  "Only hands"), one try for the reward (a rare-colour Dandeling seed), replays for practice.
- **Storm Watch** (after World 3): endless; the weather gets wilder every 30 s; how long until she drops under 25%?
  Personal best on the title.

## 16. Screens and interface

KITTEN SNACKS' interface kit, re-coloured for the meadow (butter yellow, leaf green, sky blue, cream, blossom pink):
gummy buttons with a clear hover and pressed state, cream cards, pills, the rounded system font.

1. **Title**: Puff in her pot in the current world's diorama, swaying; Play (big), Meadow, Album, Shop, Settings; the
   gold update button on GitHub builds; the build number. Tap Puff: she giggles (and a seed or two may fly: she is
   fragile even here).
2. **Season map**: a storybook path of 21 stepping stones per world (Days as little flowers showing their stars, the
   Wish as a glowing puff), world tabs at the top, locked worlds as sleeping buds.
3. **Day intro card** (section 10).
4. **The Day HUD**: top: the four need dials, the fluff counter (a ring round her portrait, the number inside), the
   sun clock (a sun moving along an arc). Bottom: the tool tray, pause. Edges: threat markers.
5. **Score card**, **Wish screen**, **Flight HUD** (flock count, sparkles, height bar).
6. **Meadow HUD**: a bottom bar of tools (hand, water, song, toys, wardrobe, camera), trays that rise from it.
7. **Album**: tabs: Friends, Outfits, Pots, Dandelings, Weather, Photos, Goals.
8. **Settings**: music, effects, haptics, graphics (Auto / Low / Medium / High), reduced motion, blow into the
   microphone, left-handed tray, her name, credits, reset.

## 17. Tutorial

Dot the ladybug teaches, one thing at a time, in World 1's first Days: speech bubbles over the scene, a paw-print
pointer (KITTEN SNACKS' hint paw becomes a ladybug-dot pointer). Day 1 water, Day 2 sun, Day 3 food and petting (the
gentle line), Day 4 shooing, Day 5 catching, Day 7 the first puff ("she is very fragile now..."), Day 8 cupping,
Day 10 tissue, Day 14 jar. Every later new thing gets one card and one Dot bubble.

## 18. Accessibility

Telegraphs use shape and side, never colour alone; reduced motion (no camera shake, fewer particles, softer flashes);
haptics toggle; left-handed tray; a slower "gentle" mode (threats 25% fewer, telegraphs 30% longer) in Settings.

## 19. Content numbers (the target)

| | Count |
|---|---|
| Days | 100 + 5 Wish Days |
| Seed Flights | 5 courses + free flights |
| Event types | 40 |
| Tools | 13 + Huddle + 6 environment taps |
| Critters (animated) | 20 (12 friends, aphid, ant, fly, caterpillar, grasshopper, goldfinch, kitten, child's hand) |
| Outfits / pots / toys / colours | 24 / 16 / 10 / 12 |
| Stickers / frames / goals | 20 / 8 / 40 |
| Music | 5 world pieces (calm, tension, night layers), a Meadow piece, a Wish theme, a flight theme, a title theme |
| Sounds | 120+ effects and voice lines |

## 20. Build order

1. Engine port, Puff in every stage, the windowsill world, the care loop and fragility, World 1 Days, the pipeline
   (repository, APK with updater, Pages, release key). A complete, shippable first version.
2. Worlds 2-5 with their events, tools and bosses; all 105 Days, checked by the bot.
3. Wish Days and the Seed Flight.
4. The Meadow: growth, toys, dress-up, names, photos, shop.
5. Collections, goals, daily, Storm Watch.
6. Polish passes: animation, sound, juice, performance on low phones.

Each step ends with a release build and Pages together, as in KITTEN SNACKS.
