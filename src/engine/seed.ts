/**
 * Seed utilities: convert any string seed into a deterministic numeric hash,
 * and provide a seeded pseudo-random number generator (PRNG).
 */

/** Hash a string seed into a 32-bit integer using a simple FNV-1a variant. */
export function hashSeed(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = (hash * 0x01000193) >>> 0;
  }
  return hash;
}

/**
 * Seeded PRNG using a Mulberry32 algorithm.
 * Returns a function that produces deterministic floats in [0, 1).
 */
export function createRNG(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

/** Convenience: create a PRNG from a string seed. */
export function createRNGFromString(seed: string): () => number {
  return createRNG(hashSeed(seed));
}
