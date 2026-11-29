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

**Not done / next (the owner's playtest decides):** the owner's ears on the sound (voice character, music mix); the
difficulty after real play; more Meadow toys (pinwheel, bubbles, kite), dressing Dandelings; stickers on photos; the
microphone blow; reduced-motion and left-handed options are in the save but only partly used; the second 12R install
(not asked); Google Play is out of scope.
