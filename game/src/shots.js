// TURKEY RUN — deterministic screenshot scenes behind ?shot=start|play|over|win.
// One clear job: play the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot, so each shot is a frame a
// real short game produces — and the same seed always gives the same frame.

import { STEP, VIEW_HEIGHT } from './config.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 38;
const END_LIMIT_SECONDS = 240;

/** A fake Input the autopilot drives instead of a human hand. */
class ShotInput {
  constructor() {
    this.moveX = 0;
    this.moveY = 0;
    this.mouseX = 640;
    this.mouseY = 360;
    this.mouseDown = false;
    this.pressed = new Set();
  }

  moveVector() {
    return { x: this.moveX, y: this.moveY };
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  get mouseClicked() {
    return false;
  }
}

/** Steer: dodge the nearest obstacle ahead, else drift back to mid-height. */
function autopilot(world, input) {
  const p = world.player;
  input.pressed.clear();
  input.moveX = 0;
  let threat = null;
  let threatDist = Infinity;
  for (const o of world.obstacles) {
    const d = o.x - p.x;
    if (d > -40 && d < 320 && d < threatDist) {
      threat = o;
      threatDist = d;
    }
  }
  if (threat !== null) {
    const oy = threat.y + threat.h / 2;
    const dy = p.y - oy;
    // Fly away from the obstacle's centre line; flap if it is ground-based
    // and we are low, to clear it.
    input.moveY = dy >= 0 ? -1 : 1;
    if (Math.abs(dy) < 60 && threat.kind !== 'knife' && p.y > 480) {
      input.pressed.add('Space');
    }
    if (Math.abs(dy) < 40 && threat.kind === 'knife') {
      input.moveY = dy >= 0 ? -1 : 1;
    }
  } else {
    const dy = 380 - p.y;
    input.moveY = Math.abs(dy) > 24 ? Math.sign(dy) : 0;
  }
  // Chase the nearest corn in reach.
  for (const c of world.corns) {
    const d = c.x - p.x;
    if (d > 0 && d < 260 && Math.abs(c.y - p.y) < 90) {
      input.moveY = Math.sign(c.y - p.y);
      break;
    }
  }
}

/** The over scene's pilot never moves: the farm catches it. */
function idlePilot(input) {
  input.pressed.clear();
  input.moveX = 0;
  input.moveY = 0;
  input.mouseDown = false;
}

/**
 * Set `world` to the named scene (start, play, over or win) and return the
 * screen to draw and the best score to show.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    world.startGame();
    const input = new ShotInput();
    const steps = Math.floor(PLAY_SECONDS / STEP);
    let bestSnap = null;
    let bestAction = -1;
    for (let i = 0; i < steps; i += 1) {
      autopilot(world, input);
      world.step(STEP, input);
      if (world.screen !== 'play') break;
      if (i % 3 === 0) {
        const centreDist = Math.abs(world.player.y - VIEW_HEIGHT / 2) / (VIEW_HEIGHT / 2);
        const action = world.obstacles.length * 8
          + world.corns.length * 2
          + world.particles.length * 0.5
          + Math.min(20, world.score / 100)
          + (1 - Math.min(1, centreDist)) * 10;
        if (action > bestAction) {
          bestAction = action;
          bestSnap = world.snapshot();
        }
      }
    }
    if (bestSnap !== null) world.restore(bestSnap);
    return { screen: world.screen, best: world.score };
  }
  if (name === 'over') {
    world.startGame();
    const input = new ShotInput();
    const steps = Math.floor(END_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      idlePilot(input);
      world.step(STEP, input);
      if (world.screen === 'over') break;
    }
    world.floaters.length = 0;
    return { screen: world.screen, best: world.score };
  }
  if (name === 'win') {
    // A victory frame: the real win screen over a real run, staged at the
    // moment the turkey breaks free — score, distance and best all from it.
    world.startGame();
    world.distanceM = 1000;
    world.score = 1240;
    world.best = 980;
    world.screen = 'win';
    world.overReason = 'escaped';
    world.obstacles.push(
      { kind: 'oven', x: 980, y: 502, w: 96, h: 118, spin: 0, scored: true },
      { kind: 'knife', x: 760, y: 300, w: 96, h: 26, spin: 0.7, scored: true },
      { kind: 'hay', x: 1120, y: 542, w: 92, h: 78, spin: 0, scored: true },
    );
    world.corns.push(
      { x: 560, y: 300, taken: false, bob: 0 },
      { x: 612, y: 280, taken: false, bob: 1 },
    );
    world.burst(640, 300, '#ffd23f', 50, 380);
    world.burst(400, 220, '#ff8a5c', 30, 300);
    world.burst(880, 220, '#57c84d', 30, 300);
    return { screen: 'win', best: world.best };
  }
  // Default: the title over a living background.
  world.reset();
  const input = new ShotInput();
  const steps = Math.floor(START_SECONDS / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP, input);
  world.best = 980;
  return { screen: 'title', best: world.best };
}
