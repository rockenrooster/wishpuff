# Wishpuff

Puff is the most fragile dandelion in the world. Keep her watered, fed, sunny and happy, and keep every last wisp of
her fluff on her head through drafts, sneezes, bees, birds, storms and lawnmowers. Then, when her puff is perfect,
make a wish.

- **Play on Android**: download https://github.com/rockenrooster/wishpuff/releases/latest/download/wishpuff.apk on the
  phone and open it. It updates itself: when a newer build is out, the title shows a gold button.
- **Play in a browser**: https://rockenrooster.github.io/wishpuff/ (on a phone it goes full screen on the first touch;
  on an iPhone, Share, then Add to Home Screen).

## What is in it

- **105 Days** across five seasons: a sunny windowsill, a cottage garden, a windy meadow, rainy woods and a frosty
  greenhouse. Each Day runs from dawn to dusk: her four needs (water, sun, food, joy), threats that are always
  telegraphed (gusts, drafts, sneezes, aphids, a kitten's paw, rain, hail, thunder, birds, bees, frost, fireworks and
  more) and the tools to answer them (cupped hands, watering can, compost tea, glass jar, leaf shield, umbrella,
  tissue, Dot the ladybug, a song, bubbles, lantern, blanket, sun hat).
- **Extreme fragility**: every seed on her head is a real little parachute with its own hold. Wind, a fast finger, a
  sneeze, a giggle, a raindrop can send seeds floating away, glowing in the light; tap them in the air to catch them
  as wishes. Pet her slowly.
- **Name her**: she is called Puff until you give her a name.
- **Wishes and the Seed Flight**: each season ends with a Wish. Choose one, swipe up to blow, and then *be the wind*:
  carry her seeds up through the sky past birds, webs and rain clouds to a faraway meadow.
- **The Meadow**: every seed that lands becomes a Dandeling that grows in real time (sprout, bud, bloom, puff). Pet
  them, name them, make it rain, make them all sing, watch the fireflies at night.
- **Dot's Shop**: hats and pots for her, bought with Wishes. **Daily Dew**, **Storm Watch**, the **Album** with
  friends, colours, wishes and **photos** (the camera button).

The full plan is in `docs/PLAN.md`; what exists today is in `docs/PROGRESS.md`.

## Where things are

| Folder | What |
|---|---|
| `docs/` | the plan, the art and audio bible, the tech plan, progress |
| `src/sim/` | the rules: a Day, the 105 Days, the bot |
| `src/assets/` | all art as code (Puff, critters, worlds, effects), the interface kit, the sound list |
| `src/game/` | the app: screens, the Day controller, the stage, sound |
| `tools/` | the emulator scripts, the Day checker, icons, publishing, the sound synthesiser |
| `android/` | the Capacitor Android project with the updater |
