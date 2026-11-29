# WISHPUFF — notes for Claude sessions

The owner's sixth game: take care of Puff, the most fragile dandelion in the world (water, sun, food, joy) and keep
every wisp of her fluff on through drafts, sneezes, bugs, birds and storms; make wishes, fly seeds, grow a meadow.
Made on 2026-11-29 from the owner's brief while they slept ("super content rich", "cute and adorable exactly like
kitten snacks, with added extreme fragility", same project layout and pipeline as the other games, KITTEN SNACKS'
graphics engine). The owner calls their wife a dandelion: Puff can be renamed (Settings).

Read `docs/PROGRESS.md` first (what exists and what is next), then `docs/PLAN.md` (the game), `docs/ART_AUDIO.md`
(look and sound), `docs/TECH.md` (how it is built and tested), `docs/RELEASE_PIPELINE.md`.

## Commands (repository root)

| Task | Command |
|---|---|
| Tests (sim, Days, bot bounds, save) | `npm test` |
| Type check | `npm run typecheck` |
| The bot over every Day (careful and novice), a report | `node tools/daycheck.ts [world] [seeds]` |
| Bake audio into `public/audio` (ffmpeg) | `npm run audio` (`node tools/audio/bake.ts missing`: only new files) |
| Spectrograms of sound recipes | `node tools/audio/specs.ts sfx.gust vox.giggle` (captures/spec_*.png) |
| The bot over the Daily Dew's twists | `node tools/dailycheck.ts [count]` |
| Every Day's tray holds the tools it needs | `node tools/traycheck.ts` |
| Every sound file checked (clips, clicks, loop seams, NaN; ffmpeg) | `node tools/audio/lint.ts` |
| Real touches on the emulator (Android's own input: a finger, not JS) | `tools/touch.sh cal`, then `tap X Y`, `hold X Y ms`, `swipe X1 Y1 X2 Y2 ms`, `el "<selector>"`, `at X Y Z` (CSS px) |
| Every mechanic with real touches (73 checks: tools, gestures, Mochi, Wish, flight, Meadow, cards, Back, buttons) | `node tools/mechcheck.ts [name ...]` |
| Android debug APK into `apk\wishpuff-debug.apk` (JDK 17, Capacitor 6) | `build-apk.cmd` |
| The emulator (AVD Wishpuff_API35, port 5610, headless, silent, 4 cores) | `tools/emu.sh start`, `install`, `launch`, `shot <png>`, `js "<expr>"`, `log`, `stop` |
| Build, install and shoot states on the emulator | `tools/look.sh <name> "<js>" ...` (NOBUILD=1 to skip the build) |
| Contact sheet of shots | `python tools/sheet.py out.png a.png b.png --w 360 [--crop x0,y0,x1,y1]` |
| App and web icons from a close-up of Puff | `tools/emu.sh js "__game.iconShot(); 1"`, `tools/emu.sh shot captures/icon_scene.png`, `python tools/make_icons.py` |
| Publish to GitHub (main) = Pages + a release APK | `node tools/publish.mjs "what changed"` (commit on master first) |

Node 24 runs the `.ts` files in `src/sim`, `tools` and `tests` directly: strippable syntax only, `.ts` imports.
In the WebView, `window.__game` is the app and `window.__wp` has `allDays`, `dayById` (for checks over CDP).

## Owner's rules (from the other games, they apply here)

- **PC runs are silent and off screen.** The emulator runs `-no-window -no-audio`. No local web server and no browser
  build on the PC (they crashed it): test the APK on the emulator. Install on the owner's phones only when asked.
- **Shared phones**: always `adb -s <serial>`; never kill the adb server, reboot, `logcat -c` or change settings.
- **APK and Pages go out together**: every publish builds both (the workflows do).
- **No subagents, no Fable** (the owner's standing preference on the recent games): the session does the work.
- **An original game**: no other game's names, characters, pictures or sounds.
- Public repository `rockenrooster/wishpuff`: `main` is written only by `tools/publish.mjs` (one commit per publish,
  a check for personal details from `tools/private-words.txt`, gitignored). Never push `master`.
- The release key lives in `keys\` (gitignored), a copy in `D:\Stuff\DevFolder\_backups\Wishpuff\keys\`. Never make
  another: a build signed with another key cannot update installed copies.

## Conventions

- `src/sim` imports nothing outside itself, no clock, no `Math.random`. `src/assets` imports three.js, never
  `src/game`. `src/game` imports both.
- Shaders: GLSL ES 3.00; no variable-indexed arrays in fragment shaders (look colours up in the vertex shader); no
  loops with non-constant bounds.
- No allocation per frame in update paths. Photos (when they exist) never go in the save.
- Update `docs/PROGRESS.md` at the end of every work session.
