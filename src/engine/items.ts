/**
 * Item types, definitions, and tile-to-resource mapping.
 */

import { TileType } from './tiles';

export const ItemCategory = {
  RESOURCE: 'resource',
  TOOL: 'tool',
  PLACEABLE: 'placeable',
  FOOD: 'food',
} as const;

export type ItemCategory = (typeof ItemCategory)[keyof typeof ItemCategory];

export const ItemType = {
  WOOD: 'wood',
  STONE: 'stone',
  IRON: 'iron',
  FOOD: 'food',
  AXE: 'axe',
  SWORD: 'sword',
  CAMPFIRE: 'campfire',
} as const;

export type ItemType = (typeof ItemType)[keyof typeof ItemType];

export interface ItemDef {
  type: ItemType;
  label: string;
  category: ItemCategory;
  maxStack: number;
  /** Emoji/symbol for display */
  icon: string;
  /** Damage dealt when used as weapon (0 = not a weapon) */
  damage: number;
  /** Attack range in tiles (0 = not a weapon) */
  attackRange: number;
}

export const ITEM_DEFS: Record<ItemType, ItemDef> = {
  [ItemType.WOOD]:     { type: ItemType.WOOD,     label: 'Wood',     category: ItemCategory.RESOURCE,  maxStack: 99, icon: '🪵', damage: 0,  attackRange: 0 },
  [ItemType.STONE]:    { type: ItemType.STONE,    label: 'Stone',    category: ItemCategory.RESOURCE,  maxStack: 99, icon: '🪨', damage: 0,  attackRange: 0 },
  [ItemType.IRON]:     { type: ItemType.IRON,     label: 'Iron',     category: ItemCategory.RESOURCE,  maxStack: 99, icon: '⛏️', damage: 0,  attackRange: 0 },
  [ItemType.FOOD]:     { type: ItemType.FOOD,     label: 'Food',     category: ItemCategory.FOOD,      maxStack: 20, icon: '🍖', damage: 0,  attackRange: 0 },
  [ItemType.AXE]:      { type: ItemType.AXE,      label: 'Axe',      category: ItemCategory.TOOL,      maxStack: 1,  icon: '🪓', damage: 10, attackRange: 1.5 },
  [ItemType.SWORD]:    { type: ItemType.SWORD,    label: 'Sword',    category: ItemCategory.TOOL,      maxStack: 1,  icon: '⚔️', damage: 20, attackRange: 2 },
  [ItemType.CAMPFIRE]: { type: ItemType.CAMPFIRE,  label: 'Campfire', category: ItemCategory.PLACEABLE, maxStack: 5,  icon: '🔥', damage: 0,  attackRange: 0 },
};

/** What resources a tile yields when harvested. */
export interface HarvestResult {
  items: { type: ItemType; count: number }[];
  staminaCost: number;
}

/** Map tile types to their harvest results. Not all tiles are harvestable. */
export const TILE_HARVEST: Partial<Record<string, HarvestResult>> = {
  [TileType.FOREST]:  { items: [{ type: ItemType.WOOD, count: 2 }], staminaCost: 10 },
  [TileType.JUNGLE]:  { items: [{ type: ItemType.WOOD, count: 1 }, { type: ItemType.FOOD, count: 1 }], staminaCost: 12 },
  [TileType.STONE]:   { items: [{ type: ItemType.STONE, count: 2 }], staminaCost: 15 },
  [TileType.GRASS]:   { items: [{ type: ItemType.FOOD, count: 1 }], staminaCost: 5 },
  [TileType.SAND]:    { items: [{ type: ItemType.STONE, count: 1 }], staminaCost: 8 },
};
