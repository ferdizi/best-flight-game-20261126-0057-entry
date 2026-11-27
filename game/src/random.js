// Canyon Courier — a tiny seeded random generator, so the canyon, the rings
// and the clouds are the same every run of a leg (and every screenshot of it).

// Mulberry32: small, fast, deterministic from one integer seed.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A float in [min, max).
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// An integer in [min, max].
export function intIn(rng, min, max) {
  return Math.floor(range(rng, min, max + 1));
}

// Pick one item from an array.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

// Smooth interpolation between two values.
export function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// A wobbly value from layered sines, seeded: the canyon's ridges and the
// wind gusts are all sums like this, so they stay smooth and repeatable.
export function layeredSines(phases, x) {
  let v = 0;
  for (const [amp, freq, phase] of phases) v += amp * Math.sin(x * freq + phase);
  return v;
}
