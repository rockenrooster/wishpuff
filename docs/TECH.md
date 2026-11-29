# WISHPUFF — technical plan

## 1. Stack

The same stack as KITTEN SNACKS (proven on the owner's phones and the PC):

| Layer | Choice |
|---|---|
| Language | TypeScript 7, strict, ES modules; Node 24 runs `src/sim`, `tools` and `tests` directly (strippable syntax, `.ts` imports) |
| Build | Vite 8 |
| 3D | three.js 0.187 on WebGL2, custom GLSL ES 3.00 shaders (`RawShaderMaterial`) |
| UI | plain DOM + CSS over the canvas, inline SVG icons |
| Audio | Web Audio playing baked OGG files (synthesised by `tools/audio`, ffmpeg) |
| Android | Capacitor 6 with JDK 17, Haptics and App plugins, the in-app updater (KITTEN SNACKS' Java) |
| Tests | `node --test` |

## 2. Architecture

```
 pointer ──► input/tools ──► sim (src/sim: Day state, wind, fluff, needs, events, score) ──► events ──► juice
                                   ▲  fixed 60 Hz steps, seeded, no clock                           │ (sound, haptics,
                                   │                                                                │  effects, voice)
                                 bot (Node: plays Days headless)                                    ▼
                                                                stage (three.js: reads sim state each frame, draws)
```

- `src/sim` imports nothing outside itself, never reads a clock or `Math.random` (seeded `rng.ts`). A Day can be played
  to dusk with no stage at all: the bot and the tests do exactly that.
- `src/assets` (art kit and audio manifest) imports three.js and never `src/game`.
- `src/game` glues them: the app, screens, the stage, input, audio engine, save.
- The stage never decides anything: it shows the sim's state (seed list, needs, threats, tools, Puff's mood) and plays
  the sim's events (seed lost, gust warned, tool placed...).

## 3. Folder layout

```
Wishpuff/
  CLAUDE.md  README.md  index.html  package.json  vite.config.ts  tsconfig.json  capacitor.config.json  build-apk.cmd
  .github/workflows/ release.yml pages.yml
  docs/      PLAN.md ART_AUDIO.md TECH.md PROGRESS.md RELEASE_PIPELINE.md
  public/    manifest.webmanifest icons/ audio/
  src/
    sim/     rng.ts wind.ts fluff.ts needs.ts threats.ts day.ts days.ts score.ts bot.ts meadow.ts flight.ts
    assets/  palette.ts
      art/   lighting.ts look.ts puff.ts puffClips.ts seeds.ts critters.ts critterClips.ts sets.ts sky.ts grass.ts
             weather.ts vfx.ts props.ts hands.ts dress.ts
      audio/ manifest.ts (generated)
      ui/    theme.css icons.ts
    game/    main.ts stage.ts screens.ts hud.ts input.ts audio.ts save.ts tier.ts juice.ts meadow.ts flight.ts photo.ts
  tools/     publish.mjs release-key.ps1 make_icons.py emu.sh cdp.mjs daycheck.ts audio/ (synth.ts voices.ts sfx.ts music.ts bake.ts)
  tests/     *.test.ts
  android/   the Capacitor project, id dev.wishpuff.game (debug: dev.wishpuff.game.dev)
  keys/      the release keystore and its password (gitignored)
```

## 4. The simulation (`src/sim`)

### 4.1 Space

Metres-like units. Puff's pot at the origin, the camera on +z looking at her. Her head at about (0, 1.55, 0) for an
adult puff; the sim keeps her head position (the stage bends it with the wind, the sim knows the bend too).
Left is -x, right is +x. Threats live on a few simple paths: from the left or right edge (x = -/+5.5), from above
(y = 5), along the stem (a parameter 0..1), on the sill or ground (y = 0).

### 4.2 Wind

`wind(t)`: a vector (x, y) = the Day's base breeze + active gusts (each: side, peak power, rise 0.25 s, hold, fall) +
steady winds + swirls (a rotating vector) + a little smooth noise. Shields reduce wind *from their side* at Puff's head:
cupped hands 90%, leaf shield 85%, jar 100% from everywhere, huddle multiplies the result's effect on seeds by 0.3. The
same wind drives the grass, the stem bend, the flying seeds and the streak particles, so what the player sees is what
the sim computes.

### 4.3 Fluff

- `seeds[i]`: direction on the head (a Fibonacci sphere outside the face window), `hold` (0.2..1, about 8% "weak" seeds
  under 0.35), `attached`, and when detached: position, velocity, spin, age, `caught`.
- Stress each step: `windPressure(dir) * |w| * k_wind + shake * k_shake + touch(dir) * k_touch + hits`, times the
  needs/mood multiplier (PLAN.md section 6). `windPressure` is larger on the side the wind comes from and at the
  silhouette, smaller on the back.
- A seed whose stress passes its hold for 60 ms in a row detaches (cascades come out naturally).
- Flying seeds drift: `v += (wind - v) * drag * dt + lift + noise`; they leave the screen or fade at 6 s.
- Catching: a tap within 0.35 (screen-space radius ~28 px) of a flying seed's projected position.

### 4.4 Needs

Four numbers 0..100 with per-Day drain rates and the effects of PLAN.md section 5. Sun is computed from the sun's
position, shades (jar, umbrella, blanket, sun hat, clouds), and in World 1 the pot's x against the sunbeam's x.

### 4.5 Threats and the Day script

A Day is data:

```ts
interface DayDef {
  id: string; world: 1|2|3|4|5; n: number; name: string; story: string;
  stage: 'sprout'|'bud'|'bloom'|'closing'|'puff'|'wish';
  seconds: number; seeds: number; seed: number;
  drain: { water: number; sun: number; food: number; joy: number };
  tools: ToolId[]; events: EventDef[]; tasks: TaskDef[];
  lines: [number, number, number];   // fluff kept for 1, 2, 3 stars
  night?: boolean; weather?: 'clear'|'cloudy'|'rain'|'snow'|'fog'; heat?: number;
}
interface EventDef { t: number; kind: EventKind; side?: -1|0|1; power?: number; dur?: number; n?: number }
```

`days.ts` builds the 105 Days from per-world templates: hand-written beats for the teaching Days and bosses, and a
seeded composer for the rest (pools of events per world, a difficulty budget rising through the world, spacing rules so
two hard threats never land inside one telegraph, at least one kind visitor per Day). Every threat follows the same
life: `warn` (telegraph, >= 1.2 s) -> `active` -> `done`, and the sim emits events for each change.

### 4.6 Score

Fluff kept = attached seeds at dusk / seeds at dawn. Needs score = the time-average of the four needs. Tasks are
counters the sim keeps. Stars from PLAN.md section 10. Wishes = seeds kept + caught + 5 per star.

### 4.7 The bot

`bot.ts` plays a Day through the same input the player has (tool picks, taps, holds), reacting to telegraphs after a
reaction time (careful: 0.35 s, novice: 0.8 s, with mistakes). `tools/daycheck.ts` runs both on all Days: careful must
reach 3 stars on at least 80% of Days and 2 stars on all; novice must reach 1 star on all. The composer's budget is
tuned until that holds.

## 5. Rendering

KITTEN SNACKS' look pipeline, ported (`look.ts`, `lighting.ts`): shadow map (MID 1024 / HIGH 2048), HDR main pass with
MSAA, blur chain, tilt-shift, bloom, tone curve, grade, vignette, grain; LOW draws straight to the canvas with the tone
curve in each material. New in this game:

- **Time-of-day rigs**: every world has four rigs (dawn, noon, dusk, night); the stage blends two each frame and moves
  the key light with the sun. The shadow camera re-fits when the key moves more than a few degrees.
- **The dandelion field** (`puff.ts`): one system draws any number of dandelions (Puff alone in a Day, Puff plus up to
  150 Dandelings in the Meadow). Per-dandelion state lives in a small float texture (position, scale, bend, head tilt,
  stage, colour, face, arm poses), so the instanced meshes (heads with faces, stems, leaves, arms, petals, bracts,
  seeds) read it in their vertex shaders. Seeds are instances with a dandelion index and an attached flag; flying seeds
  are a second instanced mesh written from the sim each frame.
- **Grass** (`grass.ts`): instanced blades (HIGH 6 000, MID 3 500, LOW 1 500) bent by the wind field (the sim's wind
  plus travelling gust fronts), with flowers mixed in.
- **Sky** (`sky.ts`): a dome with a gradient, sun and moon discs with glow, stars, procedural clouds that move and darken.
- **Weather** (`weather.ts`): instanced rain lines, splash rings, hail beads, snow flakes, the lightning bolt.

### 5.1 Budgets (Motorola One 5G Ace = MID, 60 fps)

| | LOW | MID | HIGH |
|---|---|---|---|
| Draw calls | 30 | 55 | 80 |
| Triangles | 150 k | 300 k | 550 k |
| Puff seeds x bristles | 120 x 12 | 150 x 16 | 150 x 20 |
| Meadow Dandelings | 60 | 100 | 150 |
| Particles | 400 | 900 | 1 800 |

No allocation per frame in update paths; pools for flying seeds, particles, critters and DOM cards. The frame-time
governor of KITTEN SNACKS (`tier.ts`) lowers the render scale, then the tier.

## 6. Save

`localStorage["wishpuff.save.v1"]` (plus `.bak`), photos under their own key (never in the save):

```json
{ "v": 1, "name": "Puff", "days": { "1-01": { "stars": 3, "best": 0.97 } }, "wishes": 120,
  "owned": { "outfit": ["sunhat"], "pot": ["terracotta"], "toy": [] }, "wearing": { "hat": "sunhat", "pot": "terracotta" },
  "friends": ["dot"], "diary": ["gust"], "goals": {}, "meadow": { "plants": [], "names": {} },
  "daily": { "day": 0, "done": false }, "storm": { "best": 0 }, "flags": {},
  "settings": { "music": 0.7, "sfx": 0.8, "haptics": true, "tier": "auto", "reducedMotion": null, "mic": false,
                "leftHanded": false, "gentle": false } }
```

Unknown fields are kept, missing ones get defaults, a parse error falls back to `.bak`.

## 7. Testing (the PC stays silent; no web server and no browser on the PC: the owner's rules)

| Check | What |
|---|---|
| `npm test` | sim: wind, fluff detachment, needs, events, scoring, every Day builds and its script is sane; bot results within bounds; save round-trip |
| `node tools/daycheck.ts` | the bot on all 105 Days (careful and novice) with a report |
| `npm run typecheck` | types |
| Emulator | `build-apk.cmd`, install on an AVD started `-no-window -no-audio -gpu host`, drive the WebView through its debugger (`tools/cdp.mjs`: `window.__game`), `adb exec-out screencap` for pictures; check fps and errors |
| Audio | offline renders, loudness and peak numbers from the bake, spectrograms in `captures/audio` |

## 8. Release pipeline (as KITTEN SNACKS, `docs/RELEASE_PIPELINE.md`)

- Public repository `rockenrooster/wishpuff`; its `main` is written only by `node tools/publish.mjs` (one commit per
  publish, a check for personal details first); the local `master` history never leaves the PC.
- `release.yml`: every push to `main` builds the release APK (`vite build --mode app`, `cap sync`, Gradle) with the build
  number = the commit count, signs it with the release key's secrets, and publishes release `build-N` with
  `wishpuff.apk` (so `releases/latest/download/wishpuff.apk` is always the newest).
- `pages.yml`: every push to `main` builds the web app to GitHub Pages: https://rockenrooster.github.io/wishpuff/
  (full screen on the first touch on phones, Add to Home Screen hint on iPhones).
- The release key: `pwsh -File tools\release-key.ps1 -Generate` (made once; keystore and password in `keys\`,
  gitignored, a copy in `D:\Stuff\DevFolder\_backups\Wishpuff\keys\`; the owner backs it up).
- The in-app updater: a GitHub build asks GitHub for the latest release each time the title shows (at most once a
  minute); a gold "New version!" button downloads and installs it (Android asks to confirm).

## 9. Milestones

| M | Content | Done when |
|---|---|---|
| M1 | Scaffold + pipeline: Vite/TS/three, Capacitor Android with the updater, workflows, key, Pages, icons | a signed `build-1` release and the Pages site exist |
| M2 | Engine port + Puff (all stages, face, clips, seeds), windowsill set, sky, grass, look | Puff looks finished on the emulator |
| M3 | Sim: wind, fluff, needs, tools, threats; the Day loop; HUD, cards, map, title, save; World 1 | World 1 plays start to end, bot-checked |
| M4 | Audio: music, ambience, effects, voice; juice table; haptics | every event has its sound |
| M5 | Worlds 2-5: sets, critters, events, tools, bosses; 105 Days bot-checked | all Days winnable |
| M6 | Wish Days + Seed Flight | five flights |
| M7 | Meadow: growth, toys, dress-up, names, photos, shop | the sandbox |
| M8 | Collections, goals, daily, Storm Watch, settings, accessibility | all of PLAN.md |
| M9+ | Polish passes | owner's notes |
