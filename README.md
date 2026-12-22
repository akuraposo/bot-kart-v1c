# Summit Sled Karts: Alpine Cup

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/akuraposo/bot-kart-v1c/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/akuraposo/bot-kart-v1c/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

An alpine sled-kart racer: **3 tracks** (Pinewood Descent, Glacier Hairpins,
Aurora Summit), **8 racers** (you + 7 named AI rivals), **3 laps** per race,
**6 items**, **3 modes** (Alpine Cup with points, Single Race, Time Trial),
3-tier drift boost, a shortcut on every track (frozen lake / crevasse bridge /
aurora ridge), boost pads, bell coins, live minimap, leaderboard and podium.

## Items (comeback-weighted roulette)

- ☕ Hot Cocoa Boost — speed burst
- 🧊 Ice Slick — drop a spin trap behind you
- ❄ Homing Snowball — tracks the racer ahead, one clean spin
- 🛡 Shield Igloo — eats one hit
- ⚡ Aurora Lightning — slows everyone ahead of you (back half only)
- 🔔 Magnet Bells — pulls bell coins in + small boost

## Controls

- ↑ / W gas · ↓ / S brake/reverse · ←→ / A D steer
- SHIFT drift — hold through a corner, release for a tier 1–3 boost
- SPACE / Enter use item · P pause · M mute · Esc menu
- Mouse: click menu cards, click the item panel to fire, click to advance

Deep snow off the ice ribbon drags you down; bell coins raise top speed.
Leaders roll defensive items, tail-enders roll lightning — comebacks are real.

## Run

Open `game/index.html` in a browser (fully static and offline), or serve the
folder with any static server. `?autotest=1` autopilots a full 3-lap race and
reports the result in the page title. `?shot=cover|grid|item|finish` stages the
deterministic screenshot states listed in `shots.json`.

## Source layout (one job per file)

- `game/src/tracks.js` — 3 circuits, spline sampling, shortcuts, pickups
- `game/src/racers.js` — 8 racers, grid, cup points, places
- `game/src/items.js` — 6 items, roulette, slicks/snowballs, pickups
- `game/src/physics-drift.js` — sled handling, drift tiers, progress/laps
- `game/src/ai-drivers.js` — rival racing lines, item brains, rubber-banding
- `game/src/render-track.js` — snowfield, ice ribbon, props, sled-karts
- `game/src/render-hud.js` — leaderboard, minimap, gauges, menus, podium
- `game/src/input.js` / `game/src/audio.js` — keyboard+mouse, WebAudio bleeps
- `game/src/shots.js` — deterministic screenshot staging
- `game/src/main.js` — state machine, race flow, fixed-step loop, autotest

MIT licensed. Built for the make.fun kart-racer bounty.
