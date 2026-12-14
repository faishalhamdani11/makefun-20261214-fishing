# Tidebound — ride the tide to the fish: 12 species, 4 spots, 4 baits, 3 rods

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Rank](https://make.fun/badge/best-fishing-game-20261213-1200/faishalhamdani11/makefun-20261214-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Reward](https://make.fun/badge/best-fishing-game-20261213-1200/faishalhamdani11/makefun-20261214-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A complete fishing game for the desktop browser, built around one idea: **the
tide is the engine**. Twice a day the current turns, and while it floods or
ebbs it physically carries your lure across the water. Where the lure drifts,
which depth zone you swim it through, what bait is on the hook and which
species is feeding at that hour decide what bites — not a waiting timer.

## How a day plays

- **Pick a spot** (keys 1–4 or click): Kelp Dock, Mangrove Bend, Coral Drop,
  Lighthouse Deep. Each has its own depth, current strength and species.
- **Read the tide gauge**: flood pushes the lure right, ebb drags it back,
  slack water barely moves. The current is drawn as a bright band with
  streaming chevrons, so you can see it carry your bait.
- **Charge the cast** (hold SPACE / mouse, release): power and rod reach set
  where the lure lands in the current.
- **Drift and steer** (arrow keys / WASD): swim the lure between the surface,
  mid and deep zones, jig with SPACE to draw attention, R to reel in.
- **Read the bite**: nibbles first, then a short true-bite window. Striking
  at a nibble usually spooks the fish; striking late loses it.
- **Fight by reading, not mashing**: hold SPACE to reel while the fish rests,
  release when it surges with the current. Tension past the rod's limit snaps
  the line; a slack line lets the hook fall out.
- **The day log counts everything**: every catch with species, weight and
  coins, the running day value, and the best catch. At 18:00 lines come out
  and the day is graded.
- **Spend the day's worth** in the tackle shop (B): 4 baits that different
  species actually prefer, and 3 rods that change cast reach, tension limit
  and reel speed.

## The twelve species

Sardine, Mackerel, Sea Bass, Red Snapper, Mangrove Jack, Coral Trout,
Barracuda, Mahi-mahi, Yellowfin Tuna, Giant Grouper, Golden Koi (slack water
only) and Moonfish (dusk, deep, glow lure). Each has its own drawn shape,
colours, weight range, coin value, fight strength and surge rhythm.

## Run it

Serve `game/` with any static HTTP server and open `game/index.html` in a
desktop browser. No build step, no network requests, no external assets —
art is canvas-drawn and every sound is synthesised with WebAudio.

Deterministic demo scenes used for the screenshots: `?demo=cover`,
`?demo=depth`, `?demo=shop`, `?demo=climax`.

## Source layout

- `game/src/fish-species.js` — the 12 species table and the parametric fish renderer
- `game/src/tide-and-spots.js` — 4 spots, day clock, tide cycle and current
- `game/src/cast-and-reel.js` — cast, drift, bite window, tension/surge fight
- `game/src/day-log-shop.js` — day log, coins, 4 baits, 3 rods, shop rules
- `game/src/render-scene.js` — sky, water, visible current, dock, HUD, panels
- `game/src/audio-synth.js` — WebAudio-synthesised sound cues
- `game/src/main.js` — state, input, game loop, demo scenes
- `main.ts` — hand-in program; `vendor/makefun-game.ts` — kit library, unchanged

MIT licensed; see `LICENSE`.
