[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/eagizoku-netizen/makefun-turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/eagizoku-netizen/makefun-turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Gobble Getaway — Turkey Escape

Thanksgiving is coming — and you are the main course. **Gobble Getaway** is a complete
browser game where a turkey outruns the farmer across the farmyard, through the barn,
and past the kitchen ovens, escaping 1500 metres away or ending up as dinner.

## How to play

- **Jump** — Space, ↑, W, or click: clear fences, ovens and carving knives.
  Jump again in mid-air for a **double jump**.
- **Hide** — ↓ or S (or hold the lower half of the screen): crouch in a haystack and
  the farmer loses your trail — but bump into hay standing up and you stumble.
- **Dash** — Shift or X: a burst of speed that buys distance from the farmer.
- **Grab corn** (+10) and feathers (+25) to stay ahead. Dodge a hazard for +2.
- **Pause** with P, **mute** with M. The best score is saved in your browser.

The farmer never stops: every second he closes in, and every hit costs a life and
brings him closer. Lose all 3 lives, or let him catch you, and you are caught.
Reach 1500 m and you escape into the wild.

The game gets harder as you run: the farmyard gives way to the barn, then the
kitchen, where hot ovens join the falling knives. All art is drawn on canvas in one
autumn palette, and all sounds are synthesized with WebAudio — no files, no network.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network:
`game/` is plain static files.

## Files

- `game/` — the game (`index.html`, `src/config.js`, `src/world.js`,
  `src/render.js`, `src/input.js`, `src/audio.js`, `src/main.js`, `src/shots.js`)
- `screenshots/` — title, play, caught and escaped scenes, rendered by the game itself
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun dossier library (unchanged)

Built for the [turkey-run-game-01 bounty on make.fun](https://make.fun/bounty/turkey-run-game-01).
