/**
 * Chunk: a CHUNK_SIZE × CHUNK_SIZE grid of tiles.
 * Chunks are identified by their chunk coordinates (cx, cy).
 * World coordinates = chunk coords * CHUNK_SIZE + local offset.
 */

import type { TileType } from './tiles';
import { TerrainGenerator } from './terrain';
import type { TerrainSample } from './terrain';
import type { BiomeType } from './biome';

export const CHUNK_SIZE = 16;

export class Chunk {
  readonly cx: number;
  readonly cy: number;
  readonly tiles: TileType[][];
  readonly biomes: BiomeType[][];
  readonly elevations: number[][];

  constructor(cx: number, cy: number, terrain: TerrainGenerator) {
    this.cx = cx;
    this.cy = cy;
    this.tiles = [];
    this.biomes = [];
    this.elevations = [];

    // Generate all tiles in this chunk
    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      const tileRow: TileType[] = [];
      const biomeRow: BiomeType[] = [];
      const elevRow: number[] = [];
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = cx * CHUNK_SIZE + lx;
        const wy = cy * CHUNK_SIZE + ly;
        const sample: TerrainSample = terrain.sample(wx, wy);
        tileRow.push(sample.tile);
        biomeRow.push(sample.biome.biome);
        elevRow.push(sample.elevation);
      }
      this.tiles.push(tileRow);
      this.biomes.push(biomeRow);
      this.elevations.push(elevRow);
    }
  }

  /** Get tile at local coordinates within this chunk. */
  getTile(lx: number, ly: number): TileType {
    return this.tiles[ly][lx];
  }

  /** Get biome at local coordinates within this chunk. */
  getBiome(lx: number, ly: number): BiomeType {
    return this.biomes[ly][lx];
  }
}

/** Generate a unique string key for a chunk coordinate pair. */
export function chunkKey(cx: number, cy: number): string {
  return `${cx},${cy}`;
}
