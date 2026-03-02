/**
 * 2D Perlin Noise implementation.
 * Deterministic given the same permutation table (derived from seed).
 */

import { createRNG } from './seed';

/** Permutation table generated from a numeric seed. */
function buildPermutation(seed: number): Uint8Array {
  const rng = createRNG(seed);
  const perm = new Uint8Array(512);
  const base = new Uint8Array(256);
  for (let i = 0; i < 256; i++) base[i] = i;
  // Fisher-Yates shuffle
  for (let i = 255; i > 0; i--) {
    const j = (rng() * (i + 1)) | 0;
    [base[i], base[j]] = [base[j], base[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = base[i & 255];
  return perm;
}

const GRAD2 = [
  [1, 1], [-1, 1], [1, -1], [-1, -1],
  [1, 0], [-1, 0], [0, 1], [0, -1],
];

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + t * (b - a);
}

function dot2(g: number[], x: number, y: number): number {
  return g[0] * x + g[1] * y;
}

export class PerlinNoise {
  private perm: Uint8Array;

  constructor(seed: number) {
    this.perm = buildPermutation(seed);
  }

  /** Sample 2D Perlin noise at (x, y). Returns value roughly in [-1, 1]. */
  noise2D(x: number, y: number): number {
    const xi = Math.floor(x) & 255;
    const yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);

    const u = fade(xf);
    const v = fade(yf);

    const p = this.perm;
    const aa = p[p[xi] + yi];
    const ab = p[p[xi] + yi + 1];
    const ba = p[p[xi + 1] + yi];
    const bb = p[p[xi + 1] + yi + 1];

    const g = GRAD2;
    return lerp(
      lerp(dot2(g[aa & 7], xf, yf), dot2(g[ba & 7], xf - 1, yf), u),
      lerp(dot2(g[ab & 7], xf, yf - 1), dot2(g[bb & 7], xf - 1, yf - 1), u),
      v
    );
  }

  /**
   * Fractal Brownian Motion: layer multiple octaves of noise
   * for more natural-looking terrain.
   */
  fbm(x: number, y: number, octaves: number = 6, lacunarity: number = 2, gain: number = 0.5): number {
    let value = 0;
    let amplitude = 1;
    let frequency = 1;
    let maxAmplitude = 0;

    for (let i = 0; i < octaves; i++) {
      value += amplitude * this.noise2D(x * frequency, y * frequency);
      maxAmplitude += amplitude;
      amplitude *= gain;
      frequency *= lacunarity;
    }

    return value / maxAmplitude; // Normalize to roughly [-1, 1]
  }
}
