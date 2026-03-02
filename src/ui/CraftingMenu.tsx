import { RECIPES, canCraft } from '../engine/crafting';
import type { Recipe } from '../engine/crafting';
import { ITEM_DEFS } from '../engine/items';
import type { Player } from '../engine/player';

interface CraftingMenuProps {
  player: Player;
  onCraft: (recipe: Recipe) => void;
  onClose: () => void;
}

export function CraftingMenu({ player, onCraft, onClose }: CraftingMenuProps) {
  return (
    <div className="crafting-overlay" onClick={onClose}>
      <div className="crafting-menu" onClick={(e) => e.stopPropagation()}>
        <div className="crafting-header">
          <span>Crafting</span>
          <button onClick={onClose}>✕</button>
        </div>
        <div className="crafting-recipes">
          {RECIPES.map((recipe, i) => {
            const affordable = canCraft(recipe, player);
            return (
              <div
                key={i}
                className={`crafting-recipe ${affordable ? 'affordable' : 'locked'}`}
                onClick={() => affordable && onCraft(recipe)}
              >
                <span className="recipe-icon">{ITEM_DEFS[recipe.result].icon}</span>
                <div className="recipe-info">
                  <span className="recipe-name">{ITEM_DEFS[recipe.result].label}</span>
                  <span className="recipe-cost">
                    {recipe.ingredients.map((ing) => `${ing.count}× ${ITEM_DEFS[ing.type].icon}`).join(' + ')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
