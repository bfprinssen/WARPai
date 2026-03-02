/**
 * World: manages the infinite grid of chunks.
 * Chunks are generated on-demand and cached.
 */

import { Chunk, CHUNK_SIZE, chunkKey } from './chunk';
import { TerrainGenerator } from './terrain';
import { hashSeed } from './seed';
import { TileType } from './tiles';
import { BiomeType } from './biome';

export class World {
  readonly seedString: string;
  readonly seedNum: number;
  private terrain: TerrainGenerator;
  private chunks: Map<string, Chunk> = new Map();

  constructor(seed: string) {
    this.seedString = seed;
    this.seedNum = hashSeed(seed);
    this.terrain = new TerrainGenerator(this.seedNum);
  }

  /** Get or generate the chunk at chunk coordinates (cx, cy). */
  getChunk(cx: number, cy: number): Chunk {
    const key = chunkKey(cx, cy);
    let chunk = this.chunks.get(key);
    if (!chunk) {
      chunk = new Chunk(cx, cy, this.terrain);
      this.chunks.set(key, chunk);
    }
    return chunk;
  }

  /** Get tile at world coordinates. */
  getTile(wx: number, wy: number): TileType {
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cy = Math.floor(wy / CHUNK_SIZE);
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = ((wy % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return this.getChunk(cx, cy).getTile(lx, ly);
  }

  /** Get biome at world coordinates. */
  getBiome(wx: number, wy: number): BiomeType {
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cy = Math.floor(wy / CHUNK_SIZE);
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = ((wy % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return this.getChunk(cx, cy).getBiome(lx, ly);
  }

  /**
   * Ensure all chunks visible in a viewport are generated.
   * Returns the list of chunks that cover the given world-coordinate rectangle.
   */
  getVisibleChunks(wxMin: number, wyMin: number, wxMax: number, wyMax: number): Chunk[] {
    const cxMin = Math.floor(wxMin / CHUNK_SIZE);
    const cyMin = Math.floor(wyMin / CHUNK_SIZE);
    const cxMax = Math.floor(wxMax / CHUNK_SIZE);
    const cyMax = Math.floor(wyMax / CHUNK_SIZE);

    const visible: Chunk[] = [];
    for (let cy = cyMin; cy <= cyMax; cy++) {
      for (let cx = cxMin; cx <= cxMax; cx++) {
        visible.push(this.getChunk(cx, cy));
      }
    }
    return visible;
  }

  /** Total number of cached chunks (for debugging). */
  get chunkCount(): number {
    return this.chunks.size;
  }

  /** Clear all cached chunks (e.g. when regenerating with a new seed). */
  clear(): void {
    this.chunks.clear();
  }
}
