# WISHPUFF — art and audio

The look and sound of the game, precise enough to build from. Everything is made by code: meshes from blended
ellipsoids, curves and strips; materials and faces in shaders; sounds synthesised offline into OGG files. No downloaded
art or sound.

---

## Part 1: Art

### 1.1 The look in one paragraph

A tilt-shifted miniature: a fixed camera looks down at about 28 degrees onto a small diorama, the top and bottom of the
screen melt into soft blur, the middle is crisp. One warm key light with real shadows, a cool sky fill, bounce light from
the ground, haze toward the back, a gentle S-curve grade, vignette and bloom. Surfaces are soft and rounded, colours
pastel but never washed out. Puff's seed parachutes are the brightest, most delicate thing on screen: thin, translucent,
glowing at their tips when the sun is behind them.

### 1.2 Palette

| Name | Hex | Use |
|---|---|---|
| Butter | `#ffd84a` | bloom petals, the sun, highlights on buttons |
| Gold | `#f2a81d` | petal bases, the Wish Jar, stars |
| Fluff | `#fffaf0` | seed parachutes (with the rim light they go to `#fff4d6`) |
| Receptacle | `#f4ecc8` | her face's skin, a pale cream with a green hint |
| Blush | `#ff9aa8` | cheeks |
| Leaf | `#5fae3e`, deep `#3c7d2a`, midrib `#b9e28a` | leaves, stem |
| Stem base | `#a8566b` | the reddish base of the stem (real dandelions) |
| Sky | `#9fd3ff` | daytime sky fill |
| Dusk | `#ffb07a` | the key light at dusk |
| Night | `#2b2f63` | night sky, shadows |
| Cocoa | `#5b3a2e` | interface text (KITTEN SNACKS' cocoa, kept for readability) |
| Clover | `#7fd07a`, Sky `#7ec4ff`, Blossom `#ff8fb8`, Lilac `#b79cf2` | interface buttons |

### 1.3 The camera and the frame

- Portrait, the diorama fills the screen. Puff's head sits at 45-50% of the screen height, her pot or rosette at 62-66%.
- The sharp band covers 30% to 75% of the screen height (tilt-shift ramps outside it).
- Threats enter from the left and right edges and from above; nothing important appears under the tool tray.
- The camera never moves in a Day except a small push-in at dusk and a shake on the biggest hits (off in reduced
  motion). The Meadow has pan and pinch zoom. The flight camera rises with the flock.

### 1.4 Puff, built

Units: her full height (rosette to the top of the puff) is about 2.1.

- **Rosette**: 7 basal leaves around the pot, each a strip mesh of 24 segments along its length with 5 backward-pointing
  lobes ("lion's teeth") cut into its outline, a raised midrib, a slight cup across, lying out and curling up at the
  tip. Leaf shader: wrap lighting, translucency toward the key light (green glow), a glossy sheen, a lighter midrib
  line, veins as faint lines. They breathe and sway.
- **Stem**: a tube of radius 0.06 tapering to 0.05, height 0.95, 20 rings x 12 sides, bent in the vertex shader along a
  quadratic curve (wind and pose), reddish at the base turning green, faintly translucent, a fine fuzz of rim light.
- **Arms**: two small toothed leaves at 75% of the stem, 0.45 long. Pose parameters per arm: lift, swing forward, curl,
  twist. Clips use them to wave, clap, hug herself, hide her face, hold her bald spot, point, drink.
- **Head (receptacle)**: an ellipsoid 0.36 x 0.33 x 0.33 around the top of the stem, facing the camera, the face drawn in
  its shader (KITTEN SNACKS' face, section 1.5). Its back and rim are dimpled where the seeds sit (tiny dots).
- **Seed parachutes (puff stage)**: N seeds (Puff 150, Dandelings 36) on a Fibonacci sphere round the head, *except* a
  front cone of 42 degrees (the face window): seeds there are skipped, seeds from 42 to 75 degrees lean outward so the
  fluff frames the face like a hood. Each seed: a brown achene at the surface (tiny), a white **beak** stalk 0.32 long, a
  **pappus** of 20 bristles (Dandelings 10) radiating from the beak's tip, each bristle a camera-facing ribbon 0.2 long,
  spread 70-85 degrees from the beak's axis in a shallow cup. Bristle shader: soft white, alpha falls off along its
  length with fine barbs (a hash), warm at the tips when lit from behind, strong rim with the key light (bloom catches
  it). Drawn after the opaque scene without depth writes.
- **Loose seeds**: seeds with low hold droop a little (beak bent downward) and tremble faintly: the player can see which
  ones will go first.
- **Detached seeds**: the same seed mesh, simulated on the CPU (position, velocity, a slow spin, the parachute on top),
  drifting with the wind, rising in warm air, fading after 6 s (the ones caught sparkle into the Wish Jar).
- **Bloom stage**: 120 strap petals (ray florets) in five rings round the face, outer ones longest (0.42) and lying
  outward, inner ones short and upright; each petal a slightly curved quad with a toothed tip (5 teeth in its alpha),
  butter yellow to gold at the base, translucent (they glow with the sun behind), a faint centre crease. They part when
  she smiles, close at night.
- **Bud**: green bracts (12 pointed ellipsoids) wrapped round the head, a gold tuft peeking out of the top, the outer
  bracts curled down (real dandelion buds).
- **Sprout**: two round cotyledon leaves and a tiny stem; the face on a small round seed-head bud.
- **Moods in the body**: Water droops the stem and arms; Joy lifts or drops the head and opens the eyes; Sun makes the
  colours saturated or pale (a uniform); Food greens the leaves.

### 1.5 Her face

- Eyes: KITTEN SNACKS' open eye (a big dark iris with a gradient, two highlights, a glossy specular), happy arcs, sleepy
  half-lids, sad (inner corners up), wide (surprised). Positioned 0.38 apart, a little below the centre (baby schema).
  Blinks on her own clock; tracks the finger when it is near (the eye highlight shifts).
- Brows: two soft short strokes that tilt for worry, lift for surprise.
- Blush: two soft ovals, strength from 0.3 (calm) to 1 (pleased, embarrassed).
- Mouth: a small smile line; open oval ("oh", "eep"); a tiny grin; a pout; a wide yawn; a sneeze scrunch.
- Freckles: five tiny gold dots on each cheek (seed dots).
- A soft sheen across the forehead (the receptacle is a little waxy).

### 1.6 Puff's clips (animation)

Clips are functions of time that fill a pose (stem bend x/z, head tilt/turn/roll, head squash, arm lift/swing/curl x2,
rosette breathe, fluff spread, face). Cross-faded over 0.15-0.25 s.

| Clip | Use |
|---|---|
| idle | breathing sway, looking about, small blinks |
| happy | a little wiggle, eyes arcs, arms up |
| giggle | quick shakes (the giggle loses a few weak seeds), arms to mouth |
| pet | leans into the finger, eyes closed, blush up, a purr-hum |
| drink | sips (head bobs), "mmm" |
| sunbathe | stretches up toward the sun, eyes closed, arms out |
| eat | a happy bounce when compost tea lands |
| scared | shivers, arms hug herself, eyes wide |
| cover | arms over her face (big wind, thunder) |
| sneeze | ah (head back) ... ah ... CHOO (a snap forward that throws seeds) / saved by the tissue (a sniffle and giggle) |
| hiccup | a jolt and "hic" |
| startle | a jump (stem squashes then stretches) |
| byebye | looks after a lost seed, waves an arm, a little sigh |
| bald | blushing, holding a leaf over the bald patch |
| yawn / sleep | dusk and night: a stretch, a big yawn, eyes closed, a slow breath, the little "pff" snore |
| wake | dawn: blink, stretch, a happy shake |
| huddle | tucks in: fluff spread to 0.3, eyes squeezed |
| sing | sways to the beat, mouth opens on the notes |
| proud | the score card: poses, arms up, sparkles |
| wilt | thirsty or hot: droops, half-lid eyes |
| wish | the Wish: eyes shut, a deep breath in, then the burst and a beaming bald wave |

### 1.7 Critters

Built like KITTEN SNACKS' kittens: smooth unions of ellipsoids with baked occlusion, a pose texture from code clips, the
same face language where they have faces. Sizes relative to Puff's height (2.1).

| Critter | Shape and look | Clips |
|---|---|---|
| Dot (ladybug) | red domed shell with seven black spots, black head with big eyes, tiny legs; wings that open | fly, land, walk, eat (munch), wave, sleep |
| Bumble (bee) | round fuzzy body, yellow-black bands, little wings (blurred quads), round eyes | hover, bumble, land, wiggle |
| Flutter (butterfly) | slim body, four big wing quads (pastel patterns in the shader) | flap, glide, land, rest |
| Aphid | tiny lime-green beads with eyes | crawl, nibble, flick (tumble) |
| Ant | three-bead body, thin legs | march, carry, tumble |
| Fly | black, buzzing wings | buzz, land, rub hands |
| Caterpillar | six green beads in a row, antennae | inch, munch, curl |
| Snail | spiral shell, soft grey-blue body, eye stalks | glide, peek, hide |
| Sparrow / goldfinch | round bird body, beak, tail, hop legs | hop, peck, fly away, chirp |
| Mochi (kitten) | KITTEN SNACKS-style cream kitten head and paw | peek, wiggle, swat, sleep |
| Child's hand | a big soft cartoon hand with a sleeve | reach, wiggle fingers, chase bubbles |
| Grasshopper, frog, squirrel, mouse, moth, owl, hedgehog, worm | same method | each 3-4 clips |

The player's **hands** (cupping, holding tools) are cartoon mittens in knitted wool (a stripe pattern in the shader),
with a cosy sleeve.

### 1.8 Worlds (sets)

Each set is built from rounded primitives and painted in its shader (wood grain, wallpaper, brick, moss, glass), plus a
backdrop (a gradient sky dome with clouds, sun and moon) and an instanced ground cover (grass blades or moss tufts)
that leans with the wind (the wind is always visible in the grass).

| World | Set | Light (noon) | Ambient specks |
|---|---|---|---|
| 1 Sunny Windowsill | painted sill, sash window with panes (reflections), lace curtains (vertex wave in drafts), wallpaper, kettle, teacups, books, Mochi on the radiator; the spring garden blurred outside | warm morning sun through the window: a sunbeam pool on the sill | dust motes in the beam |
| 2 Cottage Garden | raised bed with soil, picket fence, foxgloves, sunflowers, birdbath, gnome, shed, grass | high summer sun, dappled leaf shadow | pollen fluff |
| 3 Windy Meadow | rolling hill of long grass (dense, waving), wildflowers, windmill far off, picnic blanket, racing clouds | bright, crisp, big sky | seeds of other flowers, petals |
| 4 Rainy Woods | moss, toadstools, ferns, fallen log, stream, tree trunks, leaf litter, fog | soft overcast, green-grey; lantern-warm at night | falling leaves, drizzle |
| 5 Frosty Greenhouse | glass panes and white frame, frosted corners, potting bench, stove, fairy lights, snow outside | low winter sun, cold blue fill, warm stove glow | snow outside, frost sparkles |

**Time of day**: every rig has dawn, noon, dusk and night keys; the Day's clock blends them (key direction follows the
sun, colours, fog, exposure, bloom). Night: moon key, deep blue fill, fireflies (glowing particles that blink),
stars in the sky.

**Weather**: rain streaks (instanced lines falling, with splash rings on surfaces and drops on leaves), hail (white
bouncing beads), snow (drifting flakes), fog (height fog in the haze term), lightning (a flash of the whole grade and
a forked bolt in the sky), clouds darkening the sky dome, heat shimmer (a screen-space wobble in the composite on
heatwave Days, off in reduced motion).

### 1.9 Effects

KITTEN SNACKS' particle system (one instanced mesh, motion in the vertex shader), with these shapes: puff, sparkle star,
heart, ring, note, z, leaf (a little twirling leaf), droplet, petal, wind streak (a white curved swoosh, the Ghibli
kind), pollen mote, dew sparkle, firefly (blinking glow), frost crystal, confetti.

| Effect | When |
|---|---|
| fx.pet | sparkles and a heart under a gentle stroke |
| fx.tooFast | a ring of air and shivering fluff when the finger is too fast |
| fx.catch | a seed caught: sparkle burst, a trail to the Wish Jar |
| fx.water | the pour: a stream of droplets, splashes, the soil darkens |
| fx.compost | crumbs and green sparkles |
| fx.sneeze | a white puff and seeds |
| fx.giggle | tiny notes and hearts |
| fx.shield / fx.jar / fx.umbrella | a soft dust puff when placed |
| fx.gustWarn | wind streaks gathering at the edge |
| fx.thunder | the flash, a screen shake |
| fx.wish | the burst: every seed, sparkles, a swirl of light |
| fx.dusk | the ripe seeds' sparkle trail to the jar |
| fx.stars | the score card's stars |
| fx.fireflies | night |

### 1.10 Interface

KITTEN SNACKS' interface kit (gummy buttons, cream cards, pills, toggles, sliders), re-coloured: the primary button is
Butter with a Gold edge; secondary Clover, Sky, Blossom, Lilac. Rounded system font, weight 800, cocoa text. Icons drawn
as SVG in the same style (24-unit grid, rounded strokes): hand, watering can, compost, jar, leaf, umbrella, tissue,
ladybug, note, bubbles, lantern, blanket, sun hat, camera, wardrobe, rain cloud, pinwheel, chime, music box, kite,
sun, moon, wish (a puff), star, drop, heart, leaf-food, play, pause, retry, home, map, settings, close, check, lock.
Every interactive element has a visibly different rest, hover/focus, pressed and disabled state (the owner's rule).

---

## Part 2: Audio

### 2.1 The sound in one paragraph

Airy, glassy and tender: a music box and a celesta for sparkle, a harp and a kalimba for warmth, a breathy wooden flute
for melody, pizzicato strings for mischief, a glass-harmonica pad for air, soft choir "ooh"s for wonder. Everything
sits in a little hall reverb with a stereo spread. Puff's voice is a tiny breathy girl-like coo, never squeaky-shrill.
Wind is the main sound effect and must be beautiful: filtered noise that moves, swirls and whistles, never harsh.
This is a new sound identity, not KITTEN SNACKS' (the owner's rule for new games: their own sound).

### 2.2 Buses and mixing

```
 effects ---> sfx ---+
 Puff, critters -> vox -+--> master: high-pass 60 Hz -> gentle glue compressor -> limiter (-1 dBTP) -> out
 interface ---> ui ---+
 ambience ---> amb --+
 music stems -> music -> tension low-pass + duck under voices
```

- Loudness baked into every file (play at gain 1 on its bus), as in KITTEN SNACKS. Targets: effects -20 to -16 LUFS
  short-term, voices -18, ambience beds -30, music -22 integrated.
- Voices duck the music by 3 dB; the Wish ducks everything but its own swell.
- Stereo files for music and ambience (width), mono for effects and voices (panned live by the screen position of their
  source).

### 2.3 Music

Generated offline by `tools/audio/music.ts` into looping stems per piece. Each world piece has four stems that the game
fades in and out on bar lines:

| Stem | Role |
|---|---|
| calm | pad, harp/kalimba ostinato, the melody on flute or celesta |
| sparkle | music box and glockenspiel countermelody (added when she is happy) |
| tension | pizzicato ostinato, low drone, soft timpani pulse (in while a threat is near) |
| night | a slower, lullaby variant for dusk and night |

| Piece | Key, tempo, feel | Lead |
|---|---|---|
| Title | F major, 76 bpm, a waltz | music box |
| World 1 Windowsill | G major, 88, morning | celesta + flute |
| World 2 Garden | D major, 96, sunny bounce | kalimba + whistle flute |
| World 3 Meadow | A major (mixolydian touches), 104, open and windy | flute + choir ooh |
| World 4 Woods | E minor (dorian), 80, gentle rain | harp + low flute |
| World 5 Greenhouse | B flat major, 72, snowy | glockenspiel + strings |
| Meadow | C major, 84, lazy | kalimba + choir; grows with the Meadow's size |
| Wish | a swell in the world's key that resolves on a choir chord | everything |
| Flight | in the world's key, 112, soaring | flute + strings |
| Day end jingle | 3 s, by stars | celesta |

### 2.4 Puff's voice

A small formant voice: a breathy source (a sine plus band-passed noise), formants for "ee", "oo", "ah", "mm", a gentle
vibrato, a rise at the end of happy sounds; pitch around 700-1100 Hz (a tiny voice, a baby schema), short. Variants (3
to 6 each) for: giggle, eep, ooh, mmm, ahh, hum, yawn, snore, achoo (with ah-ah lead-ins), sniffle, hic, sigh (bye-bye),
yay, uh-oh, pout ("hmph"), wheee, knock (on the jar), sing (5 sung notes on "la" and "oo" that follow the music's key).

### 2.5 Effects list (the first bake)

| Group | Sounds |
|---|---|
| Seeds | detach "pip" (a soft pluck with an airy tail, 6 variants, pitched up the scale in a cascade), drift shimmer, catch sparkle, ripen (dusk), wish burst |
| Wind | breeze bed (loop), gust rising + whoosh (left/right panned), swirl, gale, draft through a window (whistle), streak whoosh |
| Water | pour (bubbly), splash on soil, drink sip, puddle squelch, raindrop on leaf, rain bed (loop), downpour bed, umbrella drum, hail clatter, drip on glass |
| Weather | thunder near / far, lightning crackle, frost tinkle, snow slide whump, firework whistle + bang + crackle |
| Tools | can pick up, compost sprinkle, jar down (glass clunk), jar fog, jar knock, leaf whoosh + place, umbrella pop, umbrella flip, tissue rustle, bubble blow + pops, lantern click + hum, blanket rustle, hands cup (soft fwump), hands tired tremble |
| Critters | bee buzz (loop, cute low saw with vibrato), ladybug wing flutter + munch, aphid squeak, ant march patter, fly buzz, butterfly flutter, snail squish, sparrow chirp + flap, kitten mew + paw swat, caterpillar munch, frog croak, owl hoot, squirrel chitter, mouse squeak, moth flutter |
| House | window creak + latch, door creak + slam, vacuum roar (loop), kettle whistle, mower rumble (loop), sprinkler tick |
| Interface | tap (soft wood), select (glass), back, star 1/2/3 (celesta), coin (Wishes), unlock, page turn, toggle |
| Day | dawn chime, dusk chime, day end jingles 0-3 stars |

Ambience beds per world: kitchen (clock tick, a far kettle, birds outside), garden (birdsong, distant mower), meadow
(wind in grass, larks), woods (stream, drizzle, woodpecker), greenhouse (stove crackle, snow hush), night (crickets),
Meadow (bees, breeze).

### 2.6 Haptics

Short ticks for taps and catches, a soft double for a pet, a long rumble for thunder and bosses, a sharp tick for each
lost seed (rate-limited, 8 a second at most), nothing during the music's quiet moments. Off in Settings.
