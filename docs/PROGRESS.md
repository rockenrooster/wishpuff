# WISHPUFF — progress

Newest first. What exists, as built, and what is next. The plan is `PLAN.md`; its build order is section 20.

## 2026-11-29 (night, first session; the owner asleep, Claude deciding)

**Built:**
- The plan: `PLAN.md` (game), `ART_AUDIO.md` (look and sound), `TECH.md` (tech, tests, pipeline, milestones).
- The engine, ported from KITTEN SNACKS: `look.ts` (shadow map, HDR, bloom, tilt-shift, grade), `lighting.ts` with
  four rigs per world (dawn, noon, dusk, night) blended along the Day's clock and the key light following the sun,
  `kit.ts` (painted primitives merged into one mesh: wood, terracotta, soil, wallpaper, ceramic, knit, moss...),
  `vfx.ts` (particles: sparkles, hearts, notes, drops, leaves, wind streaks, bubbles, fireflies, flakes...).
- **Puff** (`puff.ts`, `puffClips` in `src/game/puffAnim.ts`): a dandelion field drawing any number of dandelions with
  faces (state in a float texture): face (eyes, brows, blush, freckles, mouths), stem, toothed rosette, two leaf hands
  under her chin, 76 bloom petals, bracts, a bud with sepals and a gold tuft, a sprout with seed leaves, and up to 170
  seed parachutes (beak + 20 bristles as camera-facing ribbons, backlit glow) with a face window and a chin gap.
  Flying seeds are a second instanced mesh. 24 clips (idle, happy, giggle, pet, drink, sunbathe, eat, scared, cover,
  sneeze, sniffle, hiccup, startle, byebye, bald, yawn, sleep, wake, huddle, sing, proud, wilt, wish, look).
- **World 1 set** (`sets.ts`): the sunny windowsill: painted sill, sage panelling, wallpaper, the window with two
  casements that swing open (drafts), lace curtains that billow, books and teacup, a jar of buttons, a ceramic bird, a
  blurred spring garden outside, the terracotta pot; the sky dome (`sky.ts`: gradient, sun and moon, clouds, stars).
- **The sim** (`src/sim/day.ts`): wind (breeze, gusts, steady wind, swirls, drafts, vacuum, mower, a child's breath),
  shields (cupped hands with stamina, leaf shield, jar, huddle), 110-160 seeds each with a hold, stress from wind,
  shakes, touch speed and hits, cascades, flyers you can catch; the four needs with their effects on fragility; 40
  event kinds; the tools; tasks; stars; wishes.
- **105 Days** (`src/sim/days.ts`): World 1 written by hand (it teaches), Worlds 2-5 by a seeded composer with every
  Day's name and story, the teaching Days and the four bosses by hand. **The bot** (`bot.ts`, `tools/daycheck.ts`)
  plays them all.
- **The game**: title (her name), naming card, season map (21 stones a world), Day intro card, the Day (HUD: need
  dials, fluff counter, sun clock, tool tray, edge markers, Dot's tips, toasts), pause, score card (stars, fluff kept,
  tasks, wishes), settings, save with backup, the in-app updater, full screen on phones, the back button.
- Critters and props (`actors.ts`): aphid, ant, fly, moth, Dot the ladybug, bee, butterfly, sparrow, Mochi the
  kitten, a child's hand, ball, mouse, frog, squirrel, snail, caterpillar, acorn, owl eyes; mittens, watering can,
  leaf shield, umbrella, sun hat, scarf, lantern, tissue, the bee's flower; the glass jar.
- The Android project (Capacitor 6, id `dev.wishpuff.game`, debug `.dev`) with KITTEN SNACKS' updater; the release
  and Pages workflows; `tools/publish.mjs`, `tools/release-key.ps1`; app icon and splash from a close-up of Puff.
- Testing: the PC emulator (AVD Wishpuff_API35) driven over the WebView debugger (`tools/emu.sh`, `tools/cdp.mjs`,
  `tools/look.sh`).

**Bot report (2 seeds each):** World 1 careful 87-100% fluff and mostly 3 stars, novice 59-100%. Worlds 2-5 are too
easy for the careful bot (most 2 stars only because of tasks); a difficulty pass is next.

**Not done yet (in order):** sounds and music; the sets of Worlds 2-5 (they show the windowsill for now); the Wish Day
ceremony and the Seed Flight; the Meadow; collections, the shop, daily Day, Storm Watch; the difficulty pass.
