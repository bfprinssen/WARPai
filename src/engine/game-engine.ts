/**
 * GameEngine: central coordinator for the survival game.
 * Owns all game state and runs the update loop.
 * The render loop is separate (driven by WorldCanvas via requestAnimationFrame).
 */

import { World } from './world';
import { Player } from './player';
import { PlayerStats } from './stats';
import { DayNightCycle } from './day-night';
import { EnemyManager, EnemyState } from './enemy';
import { TILE_HARVEST, ItemType, ITEM_DEFS } from './items';
import { craft, RECIPES } from './crafting';
import type { Recipe } from './crafting';

export interface GameState {
  player: Player;
  stats: PlayerStats;
  world: World;
  dayNight: DayNightCycle;
  enemies: EnemyManager;
  craftingOpen: boolean;
  /** Message to display briefly on screen. */
  message: string;
  messageTimer: number;
}

export class GameEngine {
  state: GameState;
  private lastTime: number = 0;

  constructor(seed: string) {
    const world = new World(seed);
    const player = new Player();
    player.spawn(world);

    this.state = {
      player,
      stats: new PlayerStats(),
      world,
      dayNight: new DayNightCycle(),
      enemies: new EnemyManager(),
      craftingOpen: false,
      message: '',
      messageTimer: 0,
    };
  }

  /** Change to a new world seed. Resets all game state. */
  setSeed(seed: string): void {
    this.state.world = new World(seed);
    this.state.player.reset(this.state.world);
    this.state.stats.reset();
    this.state.dayNight.reset();
    this.state.enemies.clear();
    this.state.craftingOpen = false;
    this.state.message = '';
    this.state.messageTimer = 0;
  }

  /** Called every frame. dt = seconds since last frame. */
  update(dt: number): void {
    // Cap dt to prevent huge jumps (e.g. tab away and back)
    dt = Math.min(dt, 0.1);

    const { player, stats, world, dayNight, enemies } = this.state;

    // --- Message timer ---
    if (this.state.messageTimer > 0) {
      this.state.messageTimer -= dt;
      if (this.state.messageTimer <= 0) {
        this.state.message = '';
      }
    }

    // --- Death check ---
    if (stats.isDead && player.alive) {
      player.alive = false;
      this.showMessage('You died! Press R to respawn.');
    }

    // --- Respawn ---
    if (!player.alive) {
      // Check for R key press is handled externally
      return;
    }

    // --- Toggle crafting ---
    if (player.wantsCraft) {
      player.wantsCraft = false;
      this.state.craftingOpen = !this.state.craftingOpen;
    }

    // Don't update game while crafting menu is open
    if (this.state.craftingOpen) {
      player.wantsHarvest = false;
      player.wantsAttack = false;
      return;
    }

    // --- Player movement ---
    player.update(dt, world);

    // --- Stats ---
    const currentBiome = world.getBiome(Math.floor(player.x), Math.floor(player.y));
    stats.update(dt, currentBiome, player.isSprinting, true);

    // Can't sprint without stamina
    if (stats.stamina <= 0) {
      player.isSprinting = false;
    }

    // --- Day/Night ---
    dayNight.update(dt);

    // --- Harvesting ---
    if (player.wantsHarvest) {
      player.wantsHarvest = false;
      this.tryHarvest();
    }

    // --- Eating (F key implicit: auto-eat when hunger < 50 and has food, or manual) ---
    // For simplicity: press E on food in inventory via crafting, but also auto-eat:
    // We'll just let players eat by having food and pressing F
    // Actually, keep it simple: eat food from the quick check

    // --- Combat: player attack ---
    if (player.wantsAttack) {
      player.wantsAttack = false;
      this.tryAttack();
    }

    // --- Enemy updates ---
    enemies.update(dt, player, world, dayNight);

    // --- Enemy damage to player ---
    const attackers = enemies.getAttackingEnemies(player);
    for (const enemy of attackers) {
      if (enemy.state === EnemyState.ATTACK) {
        // Damage is applied per attack cooldown inside enemy.update
        // Here we check if enemy just attacked (timer just reset)
        // Simplified: apply steady damage from nearby attacking enemies
      }
    }
    // Apply enemy damage (steady drain while enemies are in ATTACK state nearby)
    const nearbyAttackers = enemies.enemies.filter(
      (e) => e.alive && e.state === EnemyState.ATTACK && e.distanceTo(player.x, player.y) <= e.attackRange
    );
    if (nearbyAttackers.length > 0) {
      // Each attacker deals damage based on their cooldown rate
      for (const e of nearbyAttackers) {
        stats.takeDamage(e.damage * dt / e.attackCooldown);
      }
    }
  }

  private tryHarvest(): void {
    const { player, stats, world } = this.state;
    if (player.isHarvesting) return;

    const facing = player.getFacingTile();
    const tile = world.getTile(facing.x, facing.y);
    const harvest = TILE_HARVEST[tile];

    if (!harvest) {
      this.showMessage('Nothing to harvest here.');
      return;
    }

    if (!stats.drainStamina(harvest.staminaCost)) {
      this.showMessage('Not enough stamina!');
      return;
    }

    player.startHarvest();

    // Add resources after harvest completes (we do it immediately for simplicity)
    for (const item of harvest.items) {
      player.addItem(item.type, item.count);
    }

    const names = harvest.items.map((i) => `${i.count}x ${ITEM_DEFS[i.type].label}`).join(', ');
    this.showMessage(`Harvested: ${names}`);
  }

  private tryAttack(): void {
    const { player, stats, enemies } = this.state;
    if (player.isHarvesting) return;

    // Determine weapon stats
    const equipped = player.equipped;
    let damage = 5; // bare hand
    let range = 1;

    if (equipped) {
      const def = ITEM_DEFS[equipped];
      if (def.damage > 0) {
        damage = def.damage;
        range = def.attackRange;
      }
    }

    // Stamina cost for attacking
    if (!stats.drainStamina(5)) {
      this.showMessage('Too tired to attack!');
      return;
    }

    // Find enemies in range
    const targets = enemies.getEnemiesInRange(player.x, player.y, range);
    if (targets.length === 0) {
      this.showMessage('No enemies in range.');
      return;
    }

    // Hit closest enemy
    targets.sort((a, b) => a.distanceTo(player.x, player.y) - b.distanceTo(player.x, player.y));
    const target = targets[0];
    target.takeDamage(damage);

    if (!target.alive) {
      // Drop food on death
      player.addItem(ItemType.FOOD, 1);
      this.showMessage(`Enemy defeated! (+1 Food)`);
    } else {
      this.showMessage(`Hit! (${target.health}/${target.maxHealth} HP)`);
    }
  }

  /** Try to craft a recipe. */
  tryCraft(recipe: Recipe): void {
    if (craft(recipe, this.state.player)) {
      this.showMessage(`Crafted: ${ITEM_DEFS[recipe.result].label}`);
    } else {
      this.showMessage('Not enough resources!');
    }
  }

  /** Equip an item type (tool). */
  equip(item: ItemType | null): void {
    this.state.player.equipped = item;
    if (item) {
      this.showMessage(`Equipped: ${ITEM_DEFS[item].label}`);
    } else {
      this.showMessage('Unequipped');
    }
  }

  /** Eat food manually. */
  eatFood(): void {
    const { player, stats } = this.state;
    if (player.hasItem(ItemType.FOOD)) {
      player.removeItem(ItemType.FOOD, 1);
      stats.eat(25);
      this.showMessage('Ate food (+25 hunger)');
    } else {
      this.showMessage('No food!');
    }
  }

  /** Respawn after death. */
  respawn(): void {
    this.state.stats.reset();
    this.state.player.reset(this.state.world);
    this.state.enemies.clear();
    this.showMessage('Respawned!');
  }

  private showMessage(msg: string): void {
    this.state.message = msg;
    this.state.messageTimer = 2.5;
  }
}
