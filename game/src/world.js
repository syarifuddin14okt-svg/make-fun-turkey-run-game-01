// TURKEY RUN — the simulation: turkey, farmer, ovens, knives, corn, scoring.
// One clear job: everything the game *is*, stepped at a fixed 60 Hz, with no
// drawing and no sound. It pushes event names into `events` for the audio side.
//
// The run: the turkey flees right across an autumn farm while the world
// scrolls left. The farmer chases from the left edge — every hit lets him
// close in (danger). Dodge the oven and the carving knife, grab corn, and
// reach 1000 m to escape. Lose all 3 lives, or let danger hit 100, and the
// farmer catches you.

import {
  BASE_SPEED, CORN_SCORE, DANGER_DECAY, DANGER_GRACE, DANGER_PER_HIT,
  DODGE_SCORE, GOAL_DISTANCE_M, GROUND_Y, MAX_SPEED, SPEED_PER_100M,
  START_LIVES, STEP, TURKEY_RADIUS, TURKEY_X, VIEW_HEIGHT, VIEW_WIDTH,
} from './config.js';

export const EVENT_PICKUP = 'pickup';
export const EVENT_PLAYER_HIT = 'hit';
export const EVENT_FLAP = 'flap';
export const EVENT_OVER = 'over';
export const EVENT_WIN = 'win';
export const EVENT_MILESTONE = 'milestone';

const MIN_Y = 130; // highest the turkey can fly
const MAX_Y = GROUND_Y - 24; // lowest (feet on the ground)
const MOVE_SPEED = 340; // px/s vertical steering
const FLAP_VY = -640; // flap burst
const GRAVITY = 1500; // gentle pull back down after a flap
const FLAP_COOLDOWN = 0.45;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export class World {
  constructor(random) {
    this.random = random;
    this.events = [];
    this.reset();
  }

  reset() {
    this.screen = 'title';
    this.time = 0;
    this.score = 0;
    this.best = 0;
    this.distanceM = 0;
    this.scrollPx = 0;
    this.cornEaten = 0;
    this.dodged = 0;
    this.lives = START_LIVES;
    this.danger = 0;
    this.speed = BASE_SPEED;
    this.player = {
      x: TURKEY_X, y: 430, vy: 0, flapCooldown: 0, invulnerable: 0,
      flapAnim: 0, runPhase: 0,
    };
    this.obstacles = []; // {kind:'oven'|'knife'|'hay', x, y, w, h, spin, scored}
    this.corns = []; // {x, y, taken, bob}
    this.particles = []; // {x, y, vx, vy, life, maxLife, color, size, grav}
    this.floaters = []; // {x, y, text, life, color}
    this.leaves = []; // ambient falling leaves {x, y, vx, vy, size, color, rot, vr}
    this.spawnTimer = 2.2; // grace: the run opens calm so the player settles
    this.cornTimer = 1.6;
    this.sinceHit = 99;
    this.milestone = 0;
    this.flash = 0;
    this.shake = 0;
    this.overReason = '';
    this.endT = 0;
    for (let i = 0; i < 26; i += 1) {
      this.leaves.push(this.newLeaf(this.random() * VIEW_WIDTH, true));
    }
  }

  newLeaf(x, anywhere = false) {
    const colors = ['#d94f2b', '#e8a13a', '#b8542e', '#c96a1e'];
    return {
      x,
      y: anywhere ? this.random() * VIEW_HEIGHT : -20,
      vx: -30 - this.random() * 40,
      vy: 26 + this.random() * 42,
      size: 5 + this.random() * 7,
      color: colors[Math.floor(this.random() * colors.length)],
      rot: this.random() * Math.PI * 2,
      vr: (this.random() - 0.5) * 2.4,
    };
  }

  startGame() {
    this.reset();
    this.screen = 'play';
    this.spawnCornArc(); // an opening corn trail teaches the steering at once
  }

  speedNow() {
    return Math.min(MAX_SPEED, BASE_SPEED + (this.distanceM / 100) * SPEED_PER_100M);
  }

  /** Where the farmer's boots are: danger 0 -> far left, 100 -> on the turkey. */
  farmerX() {
    return 46 + (this.danger / 100) * (TURKEY_X - 46 - 70);
  }

  step(dt, input) {
    this.time += dt;
    // Ambient leaves always drift, on every screen.
    for (const leaf of this.leaves) {
      leaf.x += (leaf.vx - this.speed * 0.15) * dt;
      leaf.y += leaf.vy * dt;
      leaf.rot += leaf.vr * dt;
      if (leaf.y > VIEW_HEIGHT + 20 || leaf.x < -20) {
        Object.assign(leaf, this.newLeaf(VIEW_WIDTH + 20 + this.random() * 80));
      }
    }
    this.updateParticles(dt);
    this.updateFloaters(dt);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.2);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);

    if (this.screen === 'title') {
      // Idle turkey on the title: gentle bob, wings folded.
      this.player.runPhase += dt * 6;
      this.player.y = 430 + Math.sin(this.time * 2) * 6;
      return;
    }
    if (this.screen === 'over' || this.screen === 'win') {
      this.endT += dt;
      return;
    }
    if (this.screen !== 'play') return;

    const p = this.player;
    this.speed = this.speedNow();
    this.scrollPx += this.speed * dt;
    this.distanceM = this.scrollPx / 10;
    this.score = Math.floor(this.distanceM) + this.cornEaten * CORN_SCORE
      + this.dodged * DODGE_SCORE;
    this.sinceHit += dt;
    if (this.sinceHit > DANGER_GRACE && this.danger > 0) {
      this.danger = Math.max(0, this.danger - DANGER_DECAY * dt);
    }
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (p.flapCooldown > 0) p.flapCooldown -= dt;
    if (p.flapAnim > 0) p.flapAnim -= dt;

    // Milestones every 250 m: a horn and a floater.
    const nextMilestone = (this.milestone + 1) * 250;
    if (this.distanceM >= nextMilestone && this.distanceM < GOAL_DISTANCE_M) {
      this.milestone += 1;
      this.events.push(EVENT_MILESTONE);
      this.addFloater(p.x + 40, p.y - 60, `${nextMilestone} m!`, '#ffd23f');
    }

    // Steering: W/S or arrows move, Space / click flaps upward.
    const mv = input.moveVector();
    p.vy += GRAVITY * dt * 0.35; // light gravity so a flap arcs
    p.y += mv.y * MOVE_SPEED * dt + p.vy * dt;
    p.vy *= 0.92;
    if (input.wasPressed('Space') || input.mouseClicked) this.flap();
    // Clamp to the flight band, but never cancel a velocity that points
    // back inside it (a flap from the ground must survive the clamp).
    if (p.y < MIN_Y) { p.y = MIN_Y; if (p.vy < 0) p.vy = 0; }
    if (p.y > MAX_Y) { p.y = MAX_Y; if (p.vy > 0) p.vy = 0; }
    p.runPhase += dt * (10 + this.speed / 40);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnObstacle();
      // Spawn gap shrinks as the run gets faster.
      const gap = Math.max(0.62, 1.25 - this.distanceM / 1400);
      this.spawnTimer = gap * (0.85 + this.random() * 0.4);
    }
    this.cornTimer -= dt;
    if (this.cornTimer <= 0) {
      this.spawnCornArc();
      this.cornTimer = 1.4 + this.random() * 1.6;
    }

    this.moveObstacles(dt);
    this.moveCorns(dt);
    this.checkCollisions();

    if (this.distanceM >= GOAL_DISTANCE_M) this.winRun('escaped');
  }

  flap() {
    const p = this.player;
    if (p.flapCooldown > 0) return;
    p.flapCooldown = FLAP_COOLDOWN;
    p.vy = FLAP_VY;
    p.flapAnim = 0.28;
    this.events.push(EVENT_FLAP);
    this.burst(p.x - 10, p.y + 14, '#e8dcc0', 6, 120);
  }

  spawnObstacle() {
    const roll = this.random();
    const x = VIEW_WIDTH + 80;
    if (roll < 0.34) {
      // The oven: a big hot box squatting on the ground.
      this.obstacles.push({ kind: 'oven', x, y: GROUND_Y - 118, w: 96, h: 118, spin: 0, scored: false });
    } else if (roll < 0.68) {
      // The carving knife: spins across the air at turkey height.
      const y = 180 + this.random() * 360;
      this.obstacles.push({
        kind: 'knife', x, y, w: 96, h: 26, spin: this.random() * Math.PI * 2, scored: false,
      });
    } else {
      // Hay bale: low, jumpable by flying over it.
      this.obstacles.push({ kind: 'hay', x, y: GROUND_Y - 78, w: 92, h: 78, spin: 0, scored: false });
    }
  }

  spawnCornArc() {
    const baseY = 220 + this.random() * 300;
    const n = 3 + Math.floor(this.random() * 3);
    for (let i = 0; i < n; i += 1) {
      this.corns.push({
        x: VIEW_WIDTH + 60 + i * 52,
        y: baseY - Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 46,
        taken: false,
        bob: this.random() * Math.PI * 2,
      });
    }
  }

  moveObstacles(dt) {
    for (const o of this.obstacles) {
      o.x -= this.speed * dt * (o.kind === 'knife' ? 1.35 : 1);
      if (o.kind === 'knife') o.spin += dt * 9;
      if (!o.scored && o.x + o.w < this.player.x - TURKEY_RADIUS) {
        o.scored = true;
        this.dodged += 1;
      }
    }
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > -120);
  }

  moveCorns(dt) {
    for (const c of this.corns) {
      c.x -= this.speed * dt;
      c.bob += dt * 4;
    }
    this.corns = this.corns.filter((c) => !c.taken && c.x > -40);
  }

  checkCollisions() {
    const p = this.player;
    if (p.invulnerable > 0) return;
    for (const o of this.obstacles) {
      const r = o.kind === 'knife' ? 20 : TURKEY_RADIUS - 6;
      const ox = o.x + o.w / 2;
      const oy = o.y + o.h / 2;
      const hw = o.w / 2 - 6;
      const hh = o.h / 2 - 4;
      const dx = Math.max(Math.abs(p.x - ox) - hw, 0);
      const dy = Math.max(Math.abs(p.y - oy) - hh, 0);
      if (dx * dx + dy * dy < r * r) {
        this.hit(o);
        return;
      }
    }
    for (const c of this.corns) {
      const cy = c.y + Math.sin(c.bob) * 5;
      if (Math.hypot(p.x - c.x, p.y - cy) < TURKEY_RADIUS + 18) {
        c.taken = true;
        this.cornEaten += 1;
        this.events.push(EVENT_PICKUP);
        this.addFloater(c.x, cy - 24, `+${CORN_SCORE}`, '#ffd23f');
        this.burst(c.x, cy, '#ffd23f', 8, 140);
      }
    }
  }

  hit(obstacle) {
    const p = this.player;
    this.lives -= 1;
    this.danger = Math.min(100, this.danger + DANGER_PER_HIT);
    this.sinceHit = 0;
    p.invulnerable = 1.6;
    this.flash = 0.7;
    this.shake = 14;
    this.events.push(EVENT_PLAYER_HIT);
    const label = obstacle.kind === 'oven' ? 'TOO HOT!' : obstacle.kind === 'knife' ? 'THE KNIFE!' : 'HAY!';
    this.addFloater(p.x + 30, p.y - 56, label, '#ff6b5e');
    this.burst(p.x, p.y, '#c98a4b', 22, 260); // feathers everywhere
    this.burst(p.x, p.y, '#fff6e0', 10, 180);
    if (this.lives <= 0 || this.danger >= 100) {
      this.endRun('caught');
    }
  }

  endRun(reason) {
    this.screen = 'over';
    this.overReason = reason;
    this.endT = 0;
    this.events.push(EVENT_OVER);
    if (this.score > this.best) this.best = this.score;
  }

  winRun(reason) {
    this.screen = 'win';
    this.overReason = reason;
    this.endT = 0;
    this.events.push(EVENT_WIN);
    if (this.score > this.best) this.best = this.score;
    this.burst(640, 300, '#ffd23f', 60, 420);
    this.burst(400, 220, '#ff8a5c', 40, 340);
    this.burst(880, 220, '#57c84d', 40, 340);
  }

  // --- helpers the renderer and the tests use ------------------------------

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, life: 1.1, color });
  }

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = this.random() * Math.PI * 2;
      const v = speed * (0.3 + this.random() * 0.7);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
        life: 0.5 + this.random() * 0.5, maxLife: 1,
        color, size: 3 + this.random() * 5, grav: 320,
      });
    }
  }

  updateParticles(dt) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.grav * dt;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  updateFloaters(dt) {
    for (const f of this.floaters) {
      f.y -= 34 * dt;
      f.life -= dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  /** Deterministic snapshot for the screenshot staging (plain data only). */
  snapshot() {
    const { random, events, ...rest } = this;
    return JSON.stringify(rest);
  }

  restore(snap) {
    const data = JSON.parse(snap);
    for (const key of Object.keys(data)) this[key] = data[key];
  }

  debugDamage(amount) {
    if (this.screen !== 'play') return;
    this.lives -= amount;
    if (this.lives <= 0) this.endRun('caught');
  }

  debugWin() {
    if (this.screen !== 'play') return;
    this.distanceM = GOAL_DISTANCE_M;
    this.winRun('escaped');
  }
}

// Counters kept off the snapshot path (plain numbers, restored via JSON too).
Object.defineProperty(World.prototype, 'cornEaten', {
  get() { return this._cornEaten || 0; },
  set(v) { this._cornEaten = v; },
});
Object.defineProperty(World.prototype, 'dodged', {
  get() { return this._dodged || 0; },
  set(v) { this._dodged = v; },
});
