// TURKEY RUN — boot, the fixed-step loop, menus and the screenshot mode.
// One clear job: wire the world, the renderer, the input and the audio together
// and keep them stepping at 60 Hz. Everything game-specific lives elsewhere.

import { AudioEngine } from './audio.js';
import { STEP, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { Input } from './input.js';
import { makeRandom } from './random.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import {
  EVENT_FLAP, EVENT_MILESTONE, EVENT_OVER, EVENT_PICKUP, EVENT_PLAYER_HIT,
  EVENT_WIN, World,
} from './world.js';

const BEST_KEY = 'turkey-run-best';

function loadBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Private mode or no storage: the score still shows this session.
  }
}

function drainEvents(world, audio) {
  for (const event of world.events) {
    if (event === EVENT_PICKUP) audio.pickup();
    else if (event === EVENT_PLAYER_HIT) audio.playerHit();
    else if (event === EVENT_FLAP) audio.dash();
    else if (event === EVENT_MILESTONE) audio.waveHorn();
    else if (event === EVENT_OVER) audio.gameOver();
    else if (event === EVENT_WIN) audio.victory();
  }
  world.events.length = 0;
}

function main() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  const seed = Number(params.get('seed')) || 1;
  const random = makeRandom(seed * 2654435761);
  const world = new World(random);
  const input = new Input();
  const audio = new AudioEngine();
  input.attach(canvas);

  world.best = loadBest();
  const shotMode = shotName !== null;

  if (shotMode) {
    const staged = stageShot(shotName, world);
    world.best = Math.max(world.best, staged.best);
    render(ctx, world);
    window.__shotReady = true;
  }

  // Debug handle for the headless tests (state reads and forced transitions).
  window.__turkey = {
    world,
    get screen() {
      return world.screen;
    },
    get score() {
      return world.score;
    },
    start() {
      world.startGame();
    },
    damage(amount) {
      world.debugDamage(amount);
    },
    win() {
      world.debugWin();
    },
    flap() {
      world.flap();
    },
  };

  if (shotMode) return;

  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    accumulator += elapsed;

    audio.unlock();
    if (input.wasPressed('KeyM')) audio.setMuted(!audio.muted);

    while (accumulator >= STEP) {
      accumulator -= STEP;
      stepFrame();
    }
    render(ctx, world);
    input.endFrame();
    requestAnimationFrame(frame);
  }

  function stepFrame() {
    if (world.screen === 'title') {
      if (input.wasPressed('Enter') || input.mouseClicked || input.anyKey) {
        world.startGame();
      } else {
        world.step(STEP, input);
      }
      return;
    }
    if (world.screen === 'over' || world.screen === 'win') {
      if (world.score > world.best) {
        world.best = world.score;
        saveBest(world.best);
      }
      if (input.wasPressed('KeyR') || input.mouseClicked) {
        world.startGame();
      }
      world.step(STEP, input);
      return;
    }
    if (world.screen === 'paused') {
      if (input.wasPressed('KeyP') || input.wasPressed('Escape')) world.screen = 'play';
      return;
    }
    // screen === 'play'
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      world.screen = 'paused';
      input.endFrame();
      return;
    }
    world.step(STEP, input);
    drainEvents(world, audio);
    if (world.screen === 'over' || world.screen === 'win') {
      if (world.score > world.best) {
        world.best = world.score;
        saveBest(world.best);
      }
      drainEvents(world, audio);
    }
  }

  requestAnimationFrame(frame);
}

main();
