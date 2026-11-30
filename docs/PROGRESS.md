# WISHPUFF — progress

Newest first. What exists, as built, and what is next. The plan is `PLAN.md`; its build order is section 20.

## 2026-11-29 (night, first session; the owner asleep, Claude deciding everything)

**Live:** public repository https://github.com/rockenrooster/wishpuff; every publish (`node tools/publish.mjs`) builds a
signed release APK (`build-N`, `releases/latest/download/wishpuff.apk`, the in-app updater sees it) and the web app on
https://rockenrooster.github.io/wishpuff/. Release key made with `tools/release-key.ps1 -Generate` (keys\ and a copy in
`D:\Stuff\DevFolder\_backups\Wishpuff\keys\`; certificate SHA-256 `d7eb85b5...7aba10`). Builds 1-9 published that night.

**Built:**
- The plan: `PLAN.md` (game), `ART_AUDIO.md` (look and sound), `TECH.md` (tech, tests, pipeline, milestones).
- The engine, from KITTEN SNACKS: `look.ts` (shadow map, HDR, bloom, tilt-shift, grade), `lighting.ts` with four rigs
  per world (dawn, noon, dusk, night) blended along the Day's clock, the key light following the sun, `kit.ts` (painted
  primitives merged into one mesh: wood, terracotta, soil, wallpaper, ceramic, knit, moss, bark, brick, snow...),
  `vfx.ts` (particles: sparkles, hearts, notes, drops, leaves, wind streaks, bubbles, fireflies, flakes, sparks),
  `grass.ts` (instanced blades leaning with the wind and gust fronts), `sky.ts` (gradient, sun, moon, clouds, stars,
  lightning; it follows the camera).
- **Puff** (`puff.ts`, clips in `src/game/puffAnim.ts`): a dandelion field (state in a float texture) drawing any number
  of dandelions with faces: eyes (open, happy, sleepy, sad, wide, shut), brows, blush, freckles, seven mouths; stem,
  toothed rosette, two leaf hands under her chin (turned to the camera), 71 bloom petals, bracts, a bud with sepals and
  a gold tuft, a sprout with seed leaves, and up to 170 seed parachutes (beak + 20 bristles as camera-facing ribbons,
  backlit glow) laid out round a face window and a chin gap. Flying seeds are a second instanced mesh. 24 clips.
- **Five worlds** (`sets.ts`, `worlds.ts`): the sunny windowsill (casements that swing open, lace curtains, sunbeam
  patch), the cottage garden (picket fence, foxgloves, sunflowers, birdbath, gnome, shed), the windy meadow (long grass,
  stone wall, picnic, windmill turning, kites), the rainy woods (mossy stone, trunks, log, ferns, toadstools, stream),
  the frosty greenhouse (bench, stove, glass frames, snowy garden, fairy lights, a door that opens).
- **The sim** (`src/sim/day.ts`): wind (breeze, gusts, steady wind, swirls, drafts, vacuum, mower, a child's breath),
  shields (cupped hands with stamina, leaf shield, jar, umbrella, huddle), 110-160 seeds each with a hold, stress from
  wind, shakes, touch speed and hits, cascades, flyers you can catch; the four needs and their effect on fragility; 40
  event kinds; 13 tools; tasks; stars; wishes. **105 Days** (`days.ts`): World 1 by hand (it teaches), Worlds 2-5 by a
  seeded composer (every Day's name and story by hand, teaching Days and four bosses by hand, combos and stronger air
  late on). **The bot** (`bot.ts`, `tools/daycheck.ts`) plays them all, working on the tasks too.
- **The game** (`src/game`): title, naming card, season map, Day intro card, the Day (HUD: need dials, fluff counter,
  sun clock, tool tray, edge markers, Dot's tips, toasts, camera), pause, score card, settings, save with backup, the
  in-app updater, full screen on phones, the back button. Critters and props (`actors.ts`): aphid, ant, fly, moth, Dot,
  bee, butterfly, sparrow, Mochi the kitten, a child's hand, ball, mouse, frog, squirrel, snail, caterpillar, acorn, owl
  eyes; mittens, watering can, leaf shield, umbrella, sun hat, scarf, lantern, tissue, the bee's flower, the glass jar.
- **The Wish** (each world's Day 21): Make a wish, choose one of three, swipe up to blow: her whole puff bursts into the
  sky. **The Seed Flight** (`flight.ts`): you are the wind; birds, smoke, rain clouds, webs, branches, kites; dew
  sparkles, warm rings, stray seeds; every seed that lands becomes a Dandeling (the last 15% always make it).
- **The Meadow** (`meadow.ts`): every Dandeling grows in real time (sprout 10 min, bud 1 h, bloom 6 h, then puff, and
  round again); tap one (it giggles), hold one (name it), rain, song (they all sing), breeze (wishes on the wind),
  day and night with fireflies; drag to look along the hill. 12 colours, rare ones from flights.
- **Dot's Shop**: 8 hats (sun hat, bow, party hat, flower crown, beanie, bee antennae, top hat, crown) and 6 pots
  (terracotta, painted, bucket, mug, teacup, golden), bought with Wishes, worn everywhere (`wardrobe.ts`).
- **Daily Dew** (one seeded Day a date, +100 wishes the first clear), **Storm Watch** (endless, unlocked by World 1's
  boss; best time kept), **the Album** (seasons, Dandeling colours, friends met, wishes made, photos, things met).
- **Photos** (`photos.ts`): the camera in Days and the Meadow takes a framed print (her name, the date), kept under
  its own key (24 at most), viewed and deleted in the Album.
- **Sound** (`tools/audio`): Puff's formant voice (giggles, eep, ooh, mmm, hum, yawn, achoo, sniffle, hic, sigh, yay,
  uh-oh, sputter, sing), ~60 effects, 6 pieces (title, five worlds) x 4 stems (calm, sparkle, tension, night) that fade
  with what happens. Baked offline; nothing was listened to on the PC (silent rule): checked by loudness numbers and
  spectrograms only.
- Testing: `npm test` (9 tests: Days, layout, wind/hands, touch, tissue, catching, bot bounds, bosses); the PC
  emulator AVD Wishpuff_API35 (`tools/emu.sh`, `tools/look.sh`, `tools/cdp.mjs`) for every screen and mode.

**Later that night (builds 6-9):** the sunbeam moves the right way (golden motes show where it is); the Meadow got its
own short-grass hill with the Dandelings in a spiral round Puff, butterflies that land on them and bubbles they look
up at; NEW badges on tools in the intro card; a Help card (Settings) with every tool; compact trays; every wish now
comes true (a hat, a pot, 30 blooming Dandelings or extra Wishes, shown on the flight's score card); the flight
happens in the open sky (the room is hidden); the back button cannot quit mid-flight; blow into the microphone for
wishes (Settings, off by default; RECORD_AUDIO in the manifest, asked by Android the first time; swipe always works).
**The updater was tested for real:** the signed GitHub build-7 installed on the emulator showed "New version! Tap to
update" against build-8.

**Bot report:** World 1 careful 87-100% fluff, mostly 3 stars; novice 59-100%. Worlds 3-5 Days 10-20: careful
85-100% (2-3 stars), novice 64-97% (1-3 stars).

**Before morning (build 10):**
- **Goals** (`src/game/goals.ts`): 40 little achievements with Wishes (first drink, pets, catches, sneezes stopped,
  windows, Dot's lunch, a flawless puff Day, stars, wishes, seeds landed, Meadow size, colours, names, things owned,
  dressed Dandelings, photos, Daily Dews, Storm Watch times, each season, friends met, free flights). Checked after
  Days, flights, Storm Watch, shopping, naming, photos and the Meadow; each new one is a toast with a chime. The Album
  lists them all. The Day's counts now add up in `save.stats`.
- **Free flights**: when Dandelings are puffs, the Meadow shows "Free flight": their seeds fly a course from a random
  world (30 + 6 a puff, 140 at most), landers become new Dandelings, wishes for landers and dew; the puffs that flew go
  back to bud (puffs again in about six hours), so it cannot be farmed.
- **Dress-up in the Meadow**: the hat button opens a bar of everything owned; pick one and tap Dandelings (tap again:
  off; "Take off" clears both). Each worn item is a mesh sharing the item's geometry, placed on the head every frame.
- **More to wear**: 5 hats (berry beret, daisy bucket hat, fluffy earmuffs, chef's hat, starry wizard hat), a second
  slot for **glasses** (round specs, heart glasses, star glasses, flip-up shades; Dot's Shop has a Glasses tab; she
  wears a hat and glasses together), 4 pots (blue glaze, egg cup, wicker basket, yellow rain boot). Now 13 hats,
  4 glasses, 10 pots.
- **Meadow toys**: a heart kite on a string from Puff's leaf (everyone watches it), a music box on a stone (a new baked
  sound `sfx.musicbox`: a little waltz on a comb that winds down; the meadow sways and hums, notes rise), and a
  **rainbow** after the rain (not at night) that fits the view.
- **Settings**: Gentle mode (`gentle()` in `days.ts`: every third bump or gust stays away unless a task needs it,
  wind x0.85, warnings 1.3x sooner; not in Storm Watch) and Left-handed (mirrors the tool tray).
- `tools/audio/bake.ts <prefix>` now keeps the other sounds' manifest lines (it used to zero them).
- Tests: 10 (a gentle-mode test added). Checked on the emulator: every new hat, glasses and pot, the kite, music box,
  rainbow, dress-up bar, glasses tab, settings, goals list, and a free flight end to end.

**Build 11:**
- **The toy box** (the Meadow's tray is now rain, song, toy box, dress-up, day/night): eight toys in a grid, one tap
  plays one. New: a **pinwheel** (whirls up the breeze: Wishes from the puffs), a **wind chime** on a shepherd's hook
  (new baked sound `sfx.chime`, struck tubes on a pentatonic scale; tubes swing, everyone listens with eyes shut), a
  **firefly jar** (the lid lifts, 26 fireflies spiral out and dance, brighter at night, then go home) and a **sun
  lamp** (a warm glow and golden motes; the whole meadow sunbathes). With the kite, music box, bubbles, butterflies,
  rain, song and the rainbow, that is the plan's ten Meadow toys. Props live in `src/assets/art/toys.ts`.
- **Decorate photos** (Album, a photo, Decorate): 9 frames (none, gingham, polka, stripes, gold, wood, clouds, starry
  night, rainbow) as a band round the print, and 20 stickers drawn by code with a white die-cut edge (heart, star,
  sparkle, dandelion clock, sun, cloud, drop, rainbow, moon, leaf, daisy, tulip, ladybug, bee, butterfly, note, bow,
  crown, mushroom, "wish!"); pick one, tap the photo, Undo; Save keeps it as a new photo (`photos.ts`).
- Checked on the emulator: every toy, both decorated prints, the save.

## 2026-11-29 (day): finishing the plan (the owner: "Yes we should finish the project")

Everything PLAN.md section 19 counts is now there (25 outfits, 17 pots, 10 toys, 12 colours, 20 stickers, 8 frames,
40 goals, 20 critters, 9 pieces of music, 128 sounds):
- **A third wardrobe slot, the neck** (`buildNeck` in `wardrobe.ts`, placed where her stem meets her head; Dot's Shop
  has a Neck tab, the Meadow's dress-up bar has them too): stripy scarf, polka bow tie, dew pearl necklace, ladybug
  wings. **4 more hats**: straw boater, star clip, yellow rain hat (a sou'wester; a hood hid in her fluff), cosy
  headphones. **7 more pots**: dotty tin can, watering can, seashell (with a starfish), teapot, birdhouse,
  wheelbarrow, snow globe (with a snowman). Now 17 hats + 4 glasses + 4 neck = 25 outfits, 17 pots.
- **Daily Dew twists** (`TWISTS`, `dailyDay` in `days.ts`), one a date in turn: Gusty day, Double sneezes, Only hands,
  Visiting day, Topsy-turvy wind; the tray always holds what the twist needs. The first clear **with a star** gives
  +100 wishes and **a rare seed** (`dailyColour`: silver, moonglow, rainbow, golden now and then) planted in the
  Meadow. `node tools/dailycheck.ts 40` and a test: careful 2-3 stars, novice 1-3 on every twist.
- **New critters** (`actors.ts`, sim `day.ts`, `play.ts`): **Wiggles the earthworm** (pops out of her soil: food and
  joy; garden and woods), **Bristle the hedgehog** (trundles by at dusk and at night, curls up: joy), **the
  grasshopper** (three big hops from its side, the last a jolt on the pot rim; flick it mid-hop or shield that side;
  World 3, Day 10 "Grasshopper Hop" has three), **goldfinches** (the windy meadow's birds, gold with a red face). They
  join Days on their own dice, so every other event stays where it was; the bot still gets 2-3 stars (careful).
  Friends: 14 (Wiggles and Bristle added). 20 critters.
- **The Meadow**: friends visit on their own (Bumble the bee hovers over three Dandelings, Dot sits on one, Shelly the
  snail crawls along the front, and once met Pip hops about, Wiggles pops up, Bristle comes at night); **swipe up on
  a puff to blow it**: its seeds drift away (the stage's flying seeds), up to three new Dandelings sprout (past the
  cap: Wishes), it goes back to bud. Its own ambience day and night (birds; crickets).
- **The Album has tabs**: Seasons, Friends, Diary (**the weather diary**: everything she has lived through, one of
  each, 43 kinds), Things (every hat, glasses, neck thing and pot, owned ones bright), Photos, Goals.
- **Settings**: Credits, and Start over (asks first; keeps the settings; clears Days, Wishes, Dandelings, things,
  goals and photos).
- **Stickers can be dragged** after placing them (press on one to move it).
- **The tutorial pointer** (PLAN.md section 17): on each teaching Day Dot bobs over what its tip is about (the new
  tool, her head, the pot, the first bug, the open window, a seed in the air, the side to cup, an acorn's shadow)
  until it is done once (`POINT` in `play.ts`).
- **Music**: three new pieces, `music.meadow` (a waltz with the Dandelings' choir), `music.wish` (slow, starry) and
  `music.flight` (up and away), each with the four stems.
- **Sounds**: 49 more (`tools/audio/extra.ts`): the new critters, the Meadow visitors, blowing a puff, planting, the
  toys (kite, pinwheel, sun lamp, fireflies, rainbow), dressing (fabric, glasses, wings, pearls), pots, more of her
  voice (wow, whee, hehe, mwah, nom, brr, aww, hmm, ouch, snore) and the Dandelings' tiny voices, and the interface
  (open, close, tabs, toggles, buy, wear, goal, sticker, shutter, nope, reset), the rare seed and the twist.
  `node tools/audio/bake.ts missing` bakes only new files; `node tools/audio/specs.ts <ids>` draws spectrograms.
  Still never listened to on the PC: loudness numbers and spectrograms only.

**Build 13 (the owner: "black nan artifacting just like kitten snacks had", "Shadows also need to move across smooth
and not juddery"):**
- **Black blobs**: one NaN (or Inf) pixel from a phone GPU's maths went into the bloom blur and was smeared into a
  black blob. Now the blur's first step drops NaN/Inf pixels (told by their bits, `floatBitsToUint`: a compiler may
  fold `isnan()` away, never the bits; `FS_DOWN` in `look.ts`) and the final picture gives such a pixel the colour of
  the good pixels round it (`FS_COMPOSITE`). Checked on the emulator with planted NaN particles beside red controls:
  the controls glow, the NaN ones leave no trace (before: black dots, smeared by the blur). The likely sources are gone
  too: `atan(0, 0)` (undefined in GLSL; at a particle's exact centre, on the knit/metal/ceramic patterns' axes, at
  the top of her bud) is now `atan2z` or guarded, and every `normalize()` that could see a zero vector in the
  dandelion shaders (bristles pointing straight at the camera, the stem of a hidden Dandeling, the highlight
  direction) is `nrmz` (both in the shared GLSL header in `lighting.ts`). KITTEN SNACKS' own cause (pow() of a
  negative number) was already fixed in this engine.
- **Shadows**: the shadow map was re-aimed only after the sun had moved 0.03 rad, so shadows stepped across the
  Day. Now it follows the sun every frame it moves (`stage.ts`), with no allocation (`fitShadowCamera`).

**Build 14 (the owner's /goal "finish the project": the last details of PLAN.md):**
- **Dot's stall in the Meadow** (section 14: "a little stall in the Meadow run by Dot"): a striped awning over a
  counter of goods, Dot sitting on the roof looking about; tap it and her shop opens over the Meadow
  (`buildStall` in `src/assets/art/decor.ts`). **Today's picks**: the shop opens on three things a quarter off (one
  to wear, one pot or toy, one decoration), fixed for the date (`save.picks`), new ones tomorrow.
- **Toys are collected** (section 14: shop, wishes): pinwheel, bubbles and butterflies to start with; kite, music
  box, wind chime, firefly jar and sun lamp at Dot's stall (150-300) or from a wish. The toy box shows the locked
  ones (a tap takes you to the stall). Anyone who already had the Meadow keeps every toy (`flags.toysV1`).
- **Meadow decorations** (6, bought at the stall or wished for; they stand round the edges of the hill): toadstool
  ring, flag bunting, little bench, birdbath, paper lanterns (they glow at night), lily pond.
- **Wishes now give what they say** (section 12: a friend, an outfit, a pot, a toy, a decoration): "Sunshine every
  morning" the sun lamp, "Rain that only waters" the watering-can pot, "A kite of my own" the kite, "Lanterns in
  every tree" the paper lanterns, "A puddle to splash in" the lily pond, "A song for the owl" the music box (a thing
  already owned: 200 wishes instead).
- The Meadow's day and night follow the clock (20:00-06:00 is night; the button still swaps). Storm Watch's best
  time shows on the title. A tap on Puff on the title may cost her a seed that floats away (section 16). Two more
  goals (Meadow Maker, Toy Box Full): 42. The Album's Things page lists toys and decorations too.
- **"Take a photo of X"** (section 10's last task kind): `photo` counts while a butterfly sits on her head (`Day.photo`,
  the camera button calls it). Day 1-5 "Sunny Mane" teaches it (Dot points at the camera when the butterfly lands),
  "Butterfly Garden" (2-13) asks for one too. The careful bot takes it (3 stars on 1-5).

**Build 16 (the last checks a machine can make, for the goal "finish the project"):**
- **Difficulty, every Day**: `node tools/daycheck.ts 0 5` plays all 105 Days five times each with both bots (1,050
  plays): the careful bot always gets 2 or 3 stars (3 stars on 94% of World 1's plays down to 59% of World 4's), the
  novice never 0. It found **4 World 5 Days whose tray left out a tool they needed** (the tray holds 6 and filled in
  event order: 5-19 "Countdown" had a tissue task with no tissue, and sneezes and drips with no tissue or umbrella;
  5-06 and 5-13 no umbrella for drips; 5-17 no jar for a roof slide). A full tray now keeps the tasks' tools and the
  only answer to a sneeze, drips or a roof slide (`compose` in `days.ts`; `node tools/traycheck.ts` and a test check
  every Day). It also found **cold drafts up to power 1.14** for 11 s (they stripped a novice who missed the door):
  steady winds are capped at 1. Two new tests: every tray, and every Day within the bot bounds (1 play each).
- **Sound, every file**: `node tools/audio/lint.ts` decodes all 302 files (128 sounds, 9 pieces x 4 stems) and checks
  for broken samples, clipping, silence, DC offset, a sound that stops while loud, a click at a loop's seam, a length
  past the manifest's. It found the three "rise" sounds (wind, vacuum, mower) stopping at full loudness (a click as
  the gust hits; now a 40 ms fade) and an offset in the mower and twist sounds (filtered out). Now: no problems.
  What it cannot tell is whether a sound is pleasant: that is still the owner's ears.

**Build 17 (the owner's first playtest notes, 2026-11-29: "Sounds are fine"; petting "says 'gently!' all the time
like I'm doing it too hard"; "we have hazards that can make the dandelion sad right?"):**
- **Petting fits a real finger**: the finger's speed was timed by drawn frames (touch screens send moves faster than
  frames, so it came out high) and the gentle line was 1.7 world units a second (about 3.6 cm/s on a phone: slower
  than anyone strokes). Now the speed comes from the touch events' own clock, smoothed over about 70 ms; a stroke up
  to 3.5 units/s (about 7.5 cm/s) is a pet, up to 6 (about 13 cm/s) only makes the fluff shiver, faster knocks seeds
  off. The "Gently!" toast that popped up at random on any quick move is gone: "Too quick! Stroke her slowly" shows
  only when the finger really knocked a seed off, at most every 8 s. Checked on the emulator with touch events at
  125 Hz: a slow stroke 5 pets and no loss, a brisk one no loss, a swipe 1 seed and the hint.
- **Frights make her sad** (PLAN.md section 5, "Joy drains when scared", was missing): thunder, owls, fireworks,
  the kitten, acorns, hail and grasshoppers now take Joy too, unless she is comforted (petting, a song). Already
  there: thirst, hunger, no sun, the jar for too long, too much water, frost, losing seeds and shooing a friend.
- Tests: 14 (the stroke test covers the three speeds; a new fright test); all 105 Days still in the bot bounds.

**Build 18 (the owner: "I can't get the wish mechanic to work at all"; "Make sure all the mechanics work well with
great UI and UX"):** every mechanic now checked the way a player does it: `tools/touch.sh` sends Android's own taps,
holds and swipes to the emulator (the WebView sees a finger), `node tools/mechcheck.ts` runs 49 checks (every Day tool
and gesture, the Wish, the flight, the Meadow, the cards) and reads the game's state. The earlier checks called the
game's functions or dispatched events from JS, which skipped what a finger meets. What real touches found and fixed:
- **The Wish**: with the mic setting on, choosing a wish asked Android for the microphone right then; its dialog
  paused the game (the pause card covered the swipe). Now the microphone is asked for when the setting is switched
  on, the Wish never asks or pauses, and the swipe is caught by a layer over the whole screen (a swipe started on
  the tool tray or the screen's edge was lost), up 70 px anywhere or a quick flick; a tap says what to do.
- **Cards ignored a finger on their text**: the UI layer passes touches through except on buttons, so long cards
  (the Album's goals, Help) did not scroll under a finger, and the photo-decorating canvas never got a touch
  (stickers could not be placed). Cards now take the touches on them; the Album's tabs stay pinned while it scrolls.
- **Off the screen**: the bee's flower (x 1.9) and the sprinkler's tap (x 2.0, and nothing drawn) were past the edge
  of a phone in portrait; the flower is at 1.25 and a garden tap (green pipe, red wheel, glowing while it sprays)
  stands at -1.3. The grasshopper sat and hopped off-screen; it now hops in view.
- **Seeds blown off raced away** (2.4 units/s, off the screen in under a second): they float now (at most 0.8/s
  sideways), 2-5 s to catch as PLAN.md says; a fingertip-wide catch zone.
- **With the watering can picked, a tap poured**: a quick tap is the hand now (catch, flick, close a window); only a
  press held 0.18 s pours.
- **Finger speed in the seed flight** was timed by frames (accidental gusts on fast touch screens): touch-event time.
- The flight's score card said "Perfect day!": it says "What a flight!" again.
- The novice bot notices a missed threat after 3 s of seeds flying (a person sees them), and the gentle-mode test
  compares averages: 14 tests, all 105 Days x 5 plays in bounds.

**Build 19 (the owner: "And finish the project"): a last round of real-touch checks, now 69 (`tools/mechcheck.ts`):**
- **A new player's first session** from a cleared save: the title, the name card with Android's keyboard, the map,
  Day 1 (Dot's tip and pointer, watering by holding over the pot), its score card. Day 1's title says her name
  ("Hello, Daisy"), as the rest of the game already did. **The Daily Dew opens after her first wish** (it sent a new
  player into a World 4 Day with tools never taught) and only picks Days from worlds the player has opened; Storm
  Watch shows locked until Day 20 instead of being hidden; a tap on either says when it opens.
- **Android's Back on every screen** (10 checks with the real key): a card closes first and the screen under it stays
  whole (the shop or the Album over the title left it with no buttons), the Meadow's toy box, dress-up bar and shop
  close before the Meadow does (the tray stayed hidden), a score card goes on to the map (it left a bare screen), the
  free flight's card to the Meadow, a Day pauses and Back again goes on, the flight and the wish carry on.
- **Every other button**: pause (Again, Map), the score card's Next, the map's world tabs, Settings (Help, Credits,
  Start over kept), Storm Watch, a free flight's "To the Meadow", deleting a photo. Long cards keep their closing
  button pinned at the bottom (Help's "Got it" was off the screen until scrolled).
- **A small phone** (360 x 640, the emulator's display changed and reset): every screen fits.

**Build 20 (the owner: "I cannot block a kitten no matter how hard I try", "it comes up through the wood table",
"the paw disconnects from the cat"):**
- **Mochi stands in front of the sill** (she was drawn inside the board): she comes up from below the tray until her
  chin rests on the front edge, a paw goes onto the edge, and the swat reaches out on her arm (one cream piece from her
  shoulder to the paw, stretched every frame) to Puff's fluff, or pats the mitten when the hands are up. She has a
  chest and a white bib now.
- **Blocking her**: hands (or the shield, or the jar) up on her side at any moment once she is up, and she pats them
  instead (only hands up at the very frame of the swat counted, so letting go a moment early failed); hands put up
  during the paw's 0.2 s reach still stop it. A finger held anywhere on her side cups Puff, down to the sill and Mochi
  herself (it had to be within 1.6 of Puff's head height: a finger on Mochi did nothing); one put down away from Puff's
  fluff may wobble; sliding to Puff's other side moves the hands. **A tap on Mochi's face boops her nose**: she ducks
  away. Day 9's tip says both.
- 4 new real-touch checks (73): no hands (her swat lands), a finger held on her, hands up beside Puff a moment, a boop.
- Critters' shadow casters leave with them (the shadow pass's list grew all session).

**Build 21 (the owner: "the android updater doesn't seem to successfully re-launch the app after an update"):**
- KITTEN SNACKS' fix ported: the checked download opens in Android's own installer screen (ACTION_VIEW of a
  FileProvider link) instead of a `PackageInstaller` session. Android closes the app to replace it and lets no app open
  itself afterwards; the installer's screen outlives the game and ends on "App installed" with Open, which brings it
  straight back. `ApkInstallReceiver` is gone (docs/RELEASE_PIPELINE.md).
- The update button was dead on a fresh launch (drawn after the title bound its taps, it only worked once the title
  was drawn again): it binds its own tap now.
- Checked on the emulator with a local release-signed build 19 updating itself to GitHub's build 20: first tap
  downloads, "update this app?", "App installed", Open: build 20 in front. The update from build 20 still runs build
  20's old updater (closes to the home screen); from build 21 on, updates end on Open.

**Not done / next (the owner's playtest decides):** the sound is accepted ("Sounds are fine"); next the rest of the playtest;
the difficulty after real play; installing on a phone (only when asked); Google Play is out of scope.
