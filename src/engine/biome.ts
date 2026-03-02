/**
 * Biome system: determines tile type from elevation, temperature, and moisture.
 * All input values are normalized to [0, 1].
 */

import { TileType } from './tiles';

export const BiomeType = {
  OCEAN: 'Ocean',
  BEACH: 'Beach',
  DESERT: 'Desert',
  PLAINS: 'Plains',
  FOREST: 'Forest',
  JUNGLE: 'Jungle',
  MOUNTAIN: 'Mountain',
  SNOW: 'Snow',
  TUNDRA: 'Tundra',
} as const;

export type BiomeType = (typeof BiomeType)[keyof typeof BiomeType];

export interface BiomeResult {
  biome: BiomeType;
  tile: TileType;
}

/**
 * Determine biome and tile type based on terrain parameters.
 * @param elevation  0 = deep ocean, 1 = mountain peak
 * @param temperature 0 = freezing, 1 = scorching
 * @param moisture   0 = arid, 1 = wet
 */
export function getBiome(elevation: number, temperature: number, moisture: number): BiomeResult {
  // Water levels
  if (elevation < 0.3) {
    if (temperature < 0.2) return { biome: BiomeType.OCEAN, tile: TileType.ICE };
    if (elevation < 0.2) return { biome: BiomeType.OCEAN, tile: TileType.DEEP_WATER };
    return { biome: BiomeType.OCEAN, tile: TileType.WATER };
  }

  // Beach
  if (elevation < 0.35) {
    return { biome: BiomeType.BEACH, tile: TileType.SAND };
  }

  // High altitude
  if (elevation > 0.8) {
    if (temperature < 0.3) return { biome: BiomeType.SNOW, tile: TileType.SNOW };
    return { biome: BiomeType.MOUNTAIN, tile: TileType.STONE };
  }

  if (elevation > 0.65) {
    if (temperature < 0.25) return { biome: BiomeType.SNOW, tile: TileType.SNOW };
    return { biome: BiomeType.MOUNTAIN, tile: TileType.STONE };
  }

  // Mid-elevation biomes based on temperature and moisture
  if (temperature < 0.25) {
    return { biome: BiomeType.TUNDRA, tile: TileType.SNOW };
  }

  if (temperature > 0.7 && moisture < 0.3) {
    return { biome: BiomeType.DESERT, tile: TileType.DESERT };
  }

  if (temperature > 0.6 && moisture > 0.6) {
    return { biome: BiomeType.JUNGLE, tile: TileType.JUNGLE };
  }

  if (moisture > 0.5) {
    return { biome: BiomeType.FOREST, tile: TileType.FOREST };
  }

  return { biome: BiomeType.PLAINS, tile: TileType.GRASS };
}
