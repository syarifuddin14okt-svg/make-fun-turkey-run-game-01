// LUMEN DRIFT — seeded random numbers.
// One clear job: a tiny deterministic generator so screenshot scenes and the
// autopilot replay exactly the same frame from the same seed.

/** Mulberry32: a small, fast, seedable PRNG with a good spread. */
export function makeRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max). */
export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

/** An integer in [min, max] inclusive. */
export function randomInt(random, min, max) {
  return Math.floor(randomRange(random, min, max + 1));
}

/** One element of `items`, uniformly. */
export function randomPick(random, items) {
  return items[Math.floor(random() * items.length)];
}

/** True with probability `p` (0..1). */
export function randomChance(random, p) {
  return random() < p;
}

/** An angle in radians, uniformly around the circle. */
export function randomAngle(random) {
  return random() * Math.PI * 2;
}
