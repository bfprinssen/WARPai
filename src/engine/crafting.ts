/**
 * Crafting system: recipes, canCraft, and craft functions.
 */

import { ItemType } from './items';
import type { Player } from './player';

export interface Recipe {
  result: ItemType;
  resultCount: number;
  ingredients: { type: ItemType; count: number }[];
  label: string;
}

export const RECIPES: Recipe[] = [
  {
    result: ItemType.AXE,
    resultCount: 1,
    ingredients: [
      { type: ItemType.WOOD, count: 3 },
      { type: ItemType.STONE, count: 2 },
    ],
    label: 'Axe (3 Wood + 2 Stone)',
  },
  {
    result: ItemType.SWORD,
    resultCount: 1,
    ingredients: [
      { type: ItemType.WOOD, count: 2 },
      { type: ItemType.STONE, count: 3 },
    ],
    label: 'Sword (2 Wood + 3 Stone)',
  },
  {
    result: ItemType.CAMPFIRE,
    resultCount: 1,
    ingredients: [{ type: ItemType.WOOD, count: 5 }],
    label: 'Campfire (5 Wood)',
  },
];

/** Check if the player can afford a recipe. */
export function canCraft(recipe: Recipe, player: Player): boolean {
  return recipe.ingredients.every((ing) => player.hasItem(ing.type, ing.count));
}

/** Attempt to craft. Returns true if successful. */
export function craft(recipe: Recipe, player: Player): boolean {
  if (!canCraft(recipe, player)) return false;
  // Remove ingredients
  for (const ing of recipe.ingredients) {
    player.removeItem(ing.type, ing.count);
  }
  // Add result
  player.addItem(recipe.result, recipe.resultCount);
  return true;
}
