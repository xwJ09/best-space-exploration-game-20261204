// MERIDIAN SALT — deterministic randomness.
// mulberry32: a tiny seeded PRNG. The same seed always builds the same salt
// flat, so screenshots and replays are reproducible.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick an integer in [min, max] from a random function.
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// Pick a float in [min, max) from a random function.
export function randFloat(rng, min, max) {
  return min + rng() * (max - min);
}
