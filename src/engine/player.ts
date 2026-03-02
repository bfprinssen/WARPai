/**
 * Player entity: position, movement, collision, facing direction, inventory.
 */

import type { World } from './world';
import { TILE_DEFS } from './tiles';
import type { TileType } from './tiles';
import type { ItemType } from './items';

export const Direction = {
  UP: 'up',
  DOWN: 'down',
  LEFT: 'left',
  RIGHT: 'right',
} as const;

export type Direction = (typeof Direction)[keyof typeof Direction];

export class Player {
  x: number = 0;
  y: number = 0;
  facing: Direction = Direction.DOWN;
  speed: number = 5; // tiles per second
  sprintMultiplier: number = 1.8;
  isSprinting: boolean = false;

  /** Inventory: item type → count */
  inventory: Map<ItemType, number> = new Map();

  /** Currently equipped tool (or null for bare hands) */
  equipped: ItemType | null = null;

  /** Whether player is alive */
  alive: boolean = true;

  /** Keys currently held */
  private keys: Set<string> = new Set();

  /** Action flags set by key presses, consumed by game engine */
  wantsHarvest: boolean = false;
  wantsAttack: boolean = false;
  wantsCraft: boolean = false;

  /** Harvesting state */
  isHarvesting: boolean = false;
  harvestTimer: number = 0;
  harvestDuration: number = 0.8; // seconds to harvest

  constructor() {
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  attach(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  detach(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
  }

  /** Find a walkable spawn point near world origin. */
  spawn(world: World): void {
    // Spiral outward from (0,0) to find a walkable tile
    for (let radius = 0; radius < 100; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;
          const tile = world.getTile(dx, dy);
          if (TILE_DEFS[tile].walkable) {
            this.x = dx + 0.5;
            this.y = dy + 0.5;
            this.alive = true;
            return;
          }
        }
      }
    }
    // Fallback
    this.x = 0.5;
    this.y = 0.5;
  }

  /** Update player movement and actions. Called every frame with deltaTime. */
  update(dt: number, world: World): void {
    if (!this.alive) return;

    // Handle harvesting animation
    if (this.isHarvesting) {
      this.harvestTimer -= dt;
      if (this.harvestTimer <= 0) {
        this.isHarvesting = false;
      }
      return; // Can't move while harvesting
    }

    // Movement
    let dx = 0;
    let dy = 0;
    if (this.keys.has('w') || this.keys.has('arrowup'))    dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown'))  dy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft'))  dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;

    // Normalize diagonal movement
    if (dx !== 0 && dy !== 0) {
      const len = Math.sqrt(dx * dx + dy * dy);
      dx /= len;
      dy /= len;
    }

    // Update facing direction
    if (dx !== 0 || dy !== 0) {
      if (Math.abs(dx) > Math.abs(dy)) {
        this.facing = dx > 0 ? Direction.RIGHT : Direction.LEFT;
      } else {
        this.facing = dy > 0 ? Direction.DOWN : Direction.UP;
      }
    }

    // Sprint
    this.isSprinting = this.keys.has('shift');
    const speed = this.speed * (this.isSprinting ? this.sprintMultiplier : 1);

    // Apply movement with collision
    const newX = this.x + dx * speed * dt;
    const newY = this.y + dy * speed * dt;

    // Check collision separately for X and Y (allows sliding along walls)
    if (this.canMoveTo(newX, this.y, world)) {
      this.x = newX;
    }
    if (this.canMoveTo(this.x, newY, world)) {
      this.y = newY;
    }
  }

  /** Check if position is walkable (checks all 4 corners of player hitbox). */
  private canMoveTo(px: number, py: number, world: World): boolean {
    const r = 0.3; // Player radius in tiles
    const corners = [
      [px - r, py - r],
      [px + r, py - r],
      [px - r, py + r],
      [px + r, py + r],
    ];
    for (const [cx, cy] of corners) {
      const tile = world.getTile(Math.floor(cx), Math.floor(cy));
      if (!TILE_DEFS[tile].walkable) return false;
    }
    return true;
  }

  /** Get the tile the player is standing on. */
  getCurrentTile(world: World): TileType {
    return world.getTile(Math.floor(this.x), Math.floor(this.y));
  }

  /** Get the tile the player is facing (for harvesting). */
  getFacingTile(): { x: number; y: number } {
    const tx = Math.floor(this.x);
    const ty = Math.floor(this.y);
    switch (this.facing) {
      case Direction.UP:    return { x: tx, y: ty - 1 };
      case Direction.DOWN:  return { x: tx, y: ty + 1 };
      case Direction.LEFT:  return { x: tx - 1, y: ty };
      case Direction.RIGHT: return { x: tx + 1, y: ty };
    }
  }

  /** Add items to inventory. */
  addItem(item: ItemType, count: number = 1): void {
    this.inventory.set(item, (this.inventory.get(item) ?? 0) + count);
  }

  /** Remove items from inventory. Returns false if not enough. */
  removeItem(item: ItemType, count: number = 1): boolean {
    const current = this.inventory.get(item) ?? 0;
    if (current < count) return false;
    const remaining = current - count;
    if (remaining === 0) {
      this.inventory.delete(item);
    } else {
      this.inventory.set(item, remaining);
    }
    return true;
  }

  /** Check if player has at least `count` of an item. */
  hasItem(item: ItemType, count: number = 1): boolean {
    return (this.inventory.get(item) ?? 0) >= count;
  }

  /** Start harvesting action. */
  startHarvest(): void {
    this.isHarvesting = true;
    this.harvestTimer = this.harvestDuration;
  }

  /** Reset player state (on death/respawn). */
  reset(world: World): void {
    this.inventory.clear();
    this.equipped = null;
    this.isHarvesting = false;
    this.harvestTimer = 0;
    this.spawn(world);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const key = e.key.toLowerCase();
    this.keys.add(key);

    if (key === 'e') this.wantsHarvest = true;
    if (key === ' ') { this.wantsAttack = true; e.preventDefault(); }
    if (key === 'c') this.wantsCraft = true;

    // Number keys for equipping (1-9)
    if (key >= '1' && key <= '9') {
      // Will be handled by game engine
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.key.toLowerCase());
  }
}
