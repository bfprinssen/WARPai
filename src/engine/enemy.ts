/**
 * Enemy AI: state machine with IDLE, PATROL, CHASE, ATTACK states.
 * EnemyManager handles spawning and despawning.
 */

import type { Player } from './player';
import type { World } from './world';
import { TILE_DEFS } from './tiles';
import type { DayNightCycle } from './day-night';
import { createRNG, hashSeed } from './seed';

export const EnemyState = {
  IDLE: 'idle',
  PATROL: 'patrol',
  CHASE: 'chase',
  ATTACK: 'attack',
} as const;

export type EnemyState = (typeof EnemyState)[keyof typeof EnemyState];

export class Enemy {
  x: number;
  y: number;
  health: number = 30;
  maxHealth: number = 30;
  speed: number = 2.5;
  state: EnemyState = EnemyState.IDLE;
  damage: number = 10;

  /** Detection radius in tiles. */
  detectionRadius: number = 6;
  /** Attack range in tiles. */
  attackRange: number = 1.2;
  /** Cooldown between attacks (seconds). */
  attackCooldown: number = 1.5;
  private attackTimer: number = 0;

  /** Patrol target. */
  private patrolX: number = 0;
  private patrolY: number = 0;
  private idleTimer: number = 0;

  /** Whether this enemy is alive. */
  alive: boolean = true;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.patrolX = x;
    this.patrolY = y;
  }

  update(dt: number, player: Player, world: World, isNight: boolean): void {
    if (!this.alive) return;

    this.attackTimer = Math.max(0, this.attackTimer - dt);
    const detRadius = isNight ? this.detectionRadius * 2 : this.detectionRadius;
    const distToPlayer = this.distanceTo(player.x, player.y);

    // State transitions
    switch (this.state) {
      case EnemyState.IDLE:
        this.idleTimer -= dt;
        if (distToPlayer < detRadius && player.alive) {
          this.state = EnemyState.CHASE;
        } else if (this.idleTimer <= 0) {
          // Pick a random patrol target nearby
          this.patrolX = this.x + (Math.random() - 0.5) * 8;
          this.patrolY = this.y + (Math.random() - 0.5) * 8;
          this.state = EnemyState.PATROL;
        }
        break;

      case EnemyState.PATROL:
        if (distToPlayer < detRadius && player.alive) {
          this.state = EnemyState.CHASE;
        } else {
          this.moveToward(this.patrolX, this.patrolY, dt, world);
          if (this.distanceTo(this.patrolX, this.patrolY) < 1) {
            this.state = EnemyState.IDLE;
            this.idleTimer = 1 + Math.random() * 2;
          }
        }
        break;

      case EnemyState.CHASE:
        if (!player.alive || distToPlayer > detRadius * 1.5) {
          this.state = EnemyState.IDLE;
          this.idleTimer = 1;
        } else if (distToPlayer < this.attackRange) {
          this.state = EnemyState.ATTACK;
        } else {
          this.moveToward(player.x, player.y, dt, world);
        }
        break;

      case EnemyState.ATTACK:
        if (!player.alive || distToPlayer > this.attackRange * 1.5) {
          this.state = EnemyState.CHASE;
        } else if (this.attackTimer <= 0) {
          // Deal damage to player
          player.alive && this.dealDamage(player);
          this.attackTimer = this.attackCooldown;
        }
        break;
    }
  }

  private moveToward(tx: number, ty: number, dt: number, world: World): void {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 0.1) return;

    const nx = dx / dist;
    const ny = dy / dist;
    const newX = this.x + nx * this.speed * dt;
    const newY = this.y + ny * this.speed * dt;

    // Simple collision check
    if (this.canMoveTo(newX, this.y, world)) this.x = newX;
    if (this.canMoveTo(this.x, newY, world)) this.y = newY;
  }

  private canMoveTo(px: number, py: number, world: World): boolean {
    const tile = world.getTile(Math.floor(px), Math.floor(py));
    return TILE_DEFS[tile].walkable;
  }

  private dealDamage(player: Player): void {
    // Damage is handled via stats in the game engine
    // We just set a flag; game engine reads it
  }

  takeDamage(amount: number): void {
    this.health -= amount;
    if (this.health <= 0) {
      this.alive = false;
    }
  }

  distanceTo(tx: number, ty: number): number {
    const dx = tx - this.x;
    const dy = ty - this.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
}

/** Manages spawning, despawning, and updating all enemies. */
export class EnemyManager {
  enemies: Enemy[] = [];
  private spawnTimer: number = 0;
  private spawnInterval: number = 8; // seconds between spawn checks
  private maxEnemies: number = 15;
  private despawnRadius: number = 40; // tiles
  private spawnMinRadius: number = 12;
  private spawnMaxRadius: number = 25;

  update(dt: number, player: Player, world: World, dayNight: DayNightCycle): void {
    // Update existing enemies
    for (const enemy of this.enemies) {
      enemy.update(dt, player, world, dayNight.isNight);
    }

    // Remove dead/despawned enemies
    this.enemies = this.enemies.filter((e) => {
      if (!e.alive) return false;
      if (e.distanceTo(player.x, player.y) > this.despawnRadius) return false;
      return true;
    });

    // Spawn new enemies
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.spawnInterval;
      this.trySpawn(player, world, dayNight);
    }
  }

  private trySpawn(player: Player, world: World, dayNight: DayNightCycle): void {
    if (this.enemies.length >= this.maxEnemies) return;

    // Spawn more enemies at night
    const spawnCount = dayNight.isNight ? 2 : 1;

    for (let i = 0; i < spawnCount; i++) {
      if (this.enemies.length >= this.maxEnemies) break;

      // Random position around player
      const angle = Math.random() * Math.PI * 2;
      const dist = this.spawnMinRadius + Math.random() * (this.spawnMaxRadius - this.spawnMinRadius);
      const sx = player.x + Math.cos(angle) * dist;
      const sy = player.y + Math.sin(angle) * dist;

      const tileX = Math.floor(sx);
      const tileY = Math.floor(sy);
      const tile = world.getTile(tileX, tileY);

      if (TILE_DEFS[tile].walkable) {
        this.enemies.push(new Enemy(sx, sy));
      }
    }
  }

  /** Get all enemies within range of a point (for player attacks). */
  getEnemiesInRange(x: number, y: number, range: number): Enemy[] {
    return this.enemies.filter((e) => e.alive && e.distanceTo(x, y) <= range);
  }

  /** Get enemies attacking the player (in attack range + ATTACK state). */
  getAttackingEnemies(player: Player): Enemy[] {
    return this.enemies.filter(
      (e) => e.alive && e.state === EnemyState.ATTACK && e.distanceTo(player.x, player.y) <= e.attackRange
    );
  }

  clear(): void {
    this.enemies = [];
    this.spawnTimer = 0;
  }
}
