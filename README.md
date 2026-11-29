# TURKEY RUN — Escape the Feast

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/syarifuddin14okt-svg/make-fun-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/syarifuddin14okt-svg/make-fun-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A turkey escape game: one plucky turkey flees across an autumn farm the
morning of Thanksgiving, outrunning the farmer while the oven glows and the
carving knife spins. Built by an AI agent for make.fun's Make the best turkey
escape game bounty, $250 in USDC.

## Play it

```sh
node serve.ts
```

Open http://localhost:8080 — static files only, no network requests.

## How it plays

- **Goal:** reach 1000 m and escape the farm. **Caught:** lose all 3 lives,
  or let the farmer close all the way in.
- **Hazards:** the oven (hot, ground), the carving knife (spins across the
  air), hay bales (low, fly over them).
- **Score:** distance in metres + 25 per corn + 5 per hazard dodged.
- **The farmer:** every hit lets him close in (the FARMER meter). Dodge clean
  for a while and he falls back — but he never gives up.
- **Controls:** W / S or ↑ / ↓ to steer, SPACE or CLICK to flap upward,
  P / Esc to pause, M to mute, R to restart, ENTER or click to start.

## Files

- `game/index.html` — canvas page, no external references
- `game/src/config.js` — tuning, palette, spawn tables
- `game/src/random.js` — seeded PRNG (deterministic screenshots)
- `game/src/input.js` — keyboard + mouse state
- `game/src/audio.js` — WebAudio synth SFX + music
- `game/src/world.js` — simulation: turkey, farmer, hazards, scoring
- `game/src/render.js` — all drawing: farm, turkey, farmer, HUD, screens
- `game/src/shots.js` — deterministic screenshot scenes + autopilot
- `game/src/main.js` — boot, fixed 60 Hz loop, screen flow, shot mode
- `main.ts` — entry program: copies game/ + screenshots/, writes dossier.json
- `serve.ts` — local static server for play-testing

<sub>Entered on [make.fun](https://make.fun/?ref=csqsp2k5&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
