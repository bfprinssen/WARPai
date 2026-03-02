import { ITEM_DEFS } from '../engine/items';
import type { ItemType } from '../engine/items';

interface InventoryProps {
  inventory: Map<ItemType, number>;
  equipped: ItemType | null;
  onEquip: (item: ItemType | null) => void;
  onEat: () => void;
}

export function Inventory({ inventory, equipped, onEquip, onEat }: InventoryProps) {
  const items = Array.from(inventory.entries());

  return (
    <div className="inventory">
      {items.map(([type, count]) => {
        const def = ITEM_DEFS[type];
        const isEquipped = equipped === type;
        return (
          <div
            key={type}
            className={`inventory-slot ${isEquipped ? 'equipped' : ''}`}
            onClick={() => {
              if (type === 'food') {
                onEat();
              } else if (def.damage > 0 || def.category === 'tool') {
                onEquip(isEquipped ? null : type);
              }
            }}
            title={`${def.label}${def.damage > 0 ? ` (DMG: ${def.damage})` : ''}\n${type === 'food' ? 'Click to eat' : def.category === 'tool' ? 'Click to equip' : ''}`}
          >
            <span className="item-icon">{def.icon}</span>
            <span className="item-count">{count}</span>
          </div>
        );
      })}
      {items.length === 0 && (
        <div className="inventory-empty">Inventory empty — press E to harvest</div>
      )}
    </div>
  );
}
