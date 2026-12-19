# Lantern Coast Courier

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Nghyuu/best-flight-game-entry-2/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Nghyuu/best-flight-game-entry-2/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

Entered in the [best flight game bounty on make.fun](https://make.fun/bounty/best-flight-game-20261219-1200) — more at [make.fun](https://make.fun).

A dawn mail run over a coastal valley. You fly a cream-and-teal courier plane
with lanterns on her wingtips, out of a lantern-lit grass strip, over
patchwork fields, a winding river, the hill town of Lanternwick, a harbour
coast and a snow-capped ridge — and every sortie ends the same way: bring her
home and land.

## The three sorties

1. **Lantern Ring Run** — thread eight glowing lantern rings over coast,
   river and town, then land back on the strip.
2. **Parcel for Lanternwick** — drop the mail crate by parachute onto the
   town green (SPACE), then land home. Closer to the bullseye, more points.
3. **Dawn Landing** — take off, fly the circuit, and grease the touchdown:
   slow, level, gentle sink, on the runway.

Fuel burns, airframes suffer, slow flight stalls, and the clock is the dawn
itself. Altitude, speed and heading sit on big readouts and on the lit wooden
instrument panel — altimeter, airspeed, attitude ball, compass and fuel.

## Play

Open `game/index.html` in a desktop browser. No network, no build step.

- **W/S** (or Shift/Ctrl) throttle · **A/D** or **←/→** bank
- **↓** climb (pull back) · **↑** descend · mouse drag also steers
- **SPACE** drop crate · **C** cockpit view · **P** pause · **R** restart
- **M** mute · **H** help

Take off with full throttle and a gentle pull past 55 kt. Land slow and
level on the lantern strip. Sounds are synthesised WebAudio — engine, wind,
ring chimes and a soft touchdown thump.

## Layout

- `main.ts` — Node 22 entry: copies `game/` + `screenshots/` to
  `$MAKEFUN_OUTPUT_DIR` and writes `dossier.json` via `vendor/makefun-game.ts`
- `game/index.html` + `game/src/` — the game, one job per classic script:
  `flight-model.js`, `terrain.js`, `aircraft-render.js`,
  `hud-instruments.js`, `missions.js`, `audio.js`, `input.js`, `main-loop.js`
- `screenshots/` — real headless-Chromium captures (`?shot=cover|cockpit|mission|landing`)

MIT licensed; see `LICENSE`.
