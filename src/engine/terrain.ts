/**
 * Terrain generator: uses multiple noise layers to produce
 * elevation, temperature, and moisture values at any world coordinate.
 */

import { PerlinNoise } from './noise';
import { hashSeed } from './seed';
import { getBiome } from './biome';
import type { BiomeResult } from './biome';
import type { TileType } from './tiles';

export interface TerrainSample {
  elevation: number;   // [0, 1]
  temperature: number; // [0, 1]
  moisture: number;    // [0, 1]
  biome: BiomeResult;
  tile: TileType;
}

export class TerrainGenerator {
  private elevationNoise: PerlinNoise;
  private temperatureNoise: PerlinNoise;
  private moistureNoise: PerlinNoise;

  // Scale controls how zoomed-in the terrain looks.
  // Lower = more zoomed out (larger features), higher = more detail.
  private elevationScale = 0.008;
  private temperatureScale = 0.004;
  private moistureScale = 0.006;

  constructor(seed: number) {
    // Use different offsets so the three noise layers are independent.
    this.elevationNoise = new PerlinNoise(seed);
    this.temperatureNoise = new PerlinNoise(hashSeed(`temp_${seed}`));
    this.moistureNoise = new PerlinNoise(hashSeed(`moist_${seed}`));
  }

  /** Sample terrain at world coordinate (wx, wy). */
  sample(wx: number, wy: number): TerrainSample {
    // Normalize noise from [-1,1] to [0,1]
    const elevation = (this.elevationNoise.fbm(wx * this.elevationScale, wy * this.elevationScale, 6) + 1) / 2;
    const temperature = (this.temperatureNoise.fbm(wx * this.temperatureScale, wy * this.temperatureScale, 4) + 1) / 2;
    const moisture = (this.moistureNoise.fbm(wx * this.moistureScale, wy * this.moistureScale, 4) + 1) / 2;

    const biome = getBiome(elevation, temperature, moisture);
    return { elevation, temperature, moisture, biome, tile: biome.tile };
  }
}
