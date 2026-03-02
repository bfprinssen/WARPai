/**
 * Tile types and their visual properties.
 * Each tile is a single colored square in the world.
 */

export const TileType = {
  DEEP_WATER: 'deep_water',
  WATER: 'water',
  SAND: 'sand',
  GRASS: 'grass',
  FOREST: 'forest',
  STONE: 'stone',
  SNOW: 'snow',
  ICE: 'ice',
  JUNGLE: 'jungle',
  DESERT: 'desert',
} as const;

export type TileType = (typeof TileType)[keyof typeof TileType];

export interface TileDefinition {
  type: TileType;
  color: string;
  walkable: boolean;
  label: string;
}

/** Color palette — pixel art friendly flat colors. */
export const TILE_DEFS: Record<TileType, TileDefinition> = {
  [TileType.DEEP_WATER]: { type: TileType.DEEP_WATER, color: '#1a3c6e', walkable: false, label: 'Deep Water' },
  [TileType.WATER]:      { type: TileType.WATER,      color: '#2e6db4', walkable: false, label: 'Water' },
  [TileType.SAND]:       { type: TileType.SAND,       color: '#d4c470', walkable: true,  label: 'Sand' },
  [TileType.GRASS]:      { type: TileType.GRASS,      color: '#4a8c3f', walkable: true,  label: 'Grass' },
  [TileType.FOREST]:     { type: TileType.FOREST,     color: '#2d6b30', walkable: true,  label: 'Forest' },
  [TileType.STONE]:      { type: TileType.STONE,      color: '#7a7a7a', walkable: true,  label: 'Stone' },
  [TileType.SNOW]:       { type: TileType.SNOW,       color: '#e8e8f0', walkable: true,  label: 'Snow' },
  [TileType.ICE]:        { type: TileType.ICE,        color: '#a8d8ea', walkable: true,  label: 'Ice' },
  [TileType.JUNGLE]:     { type: TileType.JUNGLE,     color: '#1e5e1e', walkable: true,  label: 'Jungle' },
  [TileType.DESERT]:     { type: TileType.DESERT,     color: '#c4a44a', walkable: true,  label: 'Desert' },
};
