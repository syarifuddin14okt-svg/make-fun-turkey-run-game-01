# TURKEY RUN — Build Notes (turkey-run-game-01)

## The game
A side-scrolling turkey escape runner across an autumn farm at golden hour.
One turkey flees Thanksgiving: the farmer chases from the left, the oven
glows on the ground, the carving knife spins through the air, and 1000 m of
open farm stand between the turkey and freedom. Original art (all drawn in
code), original synth sound (WebAudio, no audio files), original names.
Static files only, zero network requests.

- **Goal:** reach 1000 m to escape. **Lose:** all 3 lives, or danger 100
  (the farmer catches you).
- **Hazards (3 kinds):** Oven (big, ground, hot), Carving knife (spins
  across the air at turkey height), Hay bale (low, fly over it).
- **Systems:** danger meter — every hit lets the farmer close in, clean
  running lets him fall back; corn pickups (+25), dodge bonus (+5), speed
  rises with distance, milestone horns every 250 m, feather bursts on hits,
  screen shake + damage flash, best score in localStorage, pause, mute.
- **Feel:** falling autumn leaves, scrolling fence and barn, golden-hour
  sky, flap burst with wing animation, floating score popups, synth SFX +
  a warm music loop.

## Controls
- W / S or ↑ / ↓ — steer the turkey up and down
- Space / click — flap upward (short cooldown)
- P / Esc — pause, M — mute, R — restart (on end screens), Enter / click — start

## Files
- `game/index.html` — canvas page, no external references
- `game/src/config.js` — tuning, palette, spawn tables
- `game/src/random.js` — seeded PRNG (deterministic shots)
- `game/src/input.js` — keyboard + mouse state
- `game/src/audio.js` — WebAudio synth SFX + music
- `game/src/world.js` — simulation: turkey, farmer, hazards, corn, scoring
- `game/src/render.js` — all drawing: farm, turkey, farmer, HUD, screens
- `game/src/shots.js` — deterministic screenshot scenes + autopilot
- `game/src/main.js` — boot, fixed 60 Hz loop, screen flow, shot mode
- `main.ts` — entry program: copies game/ + screenshots/, writes dossier.json
- `serve.ts` — local static server for play-testing

## Local checks
- `node test-headless.mjs` — headless Chrome play-test + 4 screenshots +
  dossier determinism (runs main.ts twice, byte-identical).
