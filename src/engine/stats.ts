/**
 * Player stats: health, hunger, stamina, temperature.
 * All values are 0–100 unless otherwise noted.
 */

import { BiomeType } from './biome';

/** Temperature comfort range — outside this range, health drains. */
const TEMP_COMFORTABLE_MIN = 25;
const TEMP_COMFORTABLE_MAX = 75;

/** Biome base temperatures (0–100 scale). */
const BIOME_TEMPS: Record<string, number> = {
  [BiomeType.OCEAN]:    40,
  [BiomeType.BEACH]:    55,
  [BiomeType.DESERT]:   90,
  [BiomeType.PLAINS]:   50,
  [BiomeType.FOREST]:   45,
  [BiomeType.JUNGLE]:   70,
  [BiomeType.MOUNTAIN]: 25,
  [BiomeType.SNOW]:     10,
  [BiomeType.TUNDRA]:   5,
};

export class PlayerStats {
  health: number = 100;
  maxHealth: number = 100;
  hunger: number = 100;
  maxHunger: number = 100;
  stamina: number = 100;
  maxStamina: number = 100;
  temperature: number = 50; // 0 = freezing, 100 = overheating

  /** Rates (per second) */
  private hungerDrainRate = 100 / 120; // Hunger goes from 100→0 in 120 seconds
  private starvationDamageRate = 100 / 30; // Health drain when hunger=0 (die in 30s)
  private staminaRegenRate = 15; // per second when idle
  private staminaSprintDrain = 20; // per second while sprinting
  private tempDamageRate = 5; // health per second in extreme temps
  private tempLerpSpeed = 0.5; // How fast body temp adjusts to biome

  /** Whether player has a campfire nearby (warms them up). */
  nearCampfire: boolean = false;

  update(dt: number, biome: string, isSprinting: boolean, isMoving: boolean): void {
    // --- Hunger ---
    this.hunger = Math.max(0, this.hunger - this.hungerDrainRate * dt);

    // Starvation damage
    if (this.hunger <= 0) {
      this.health = Math.max(0, this.health - this.starvationDamageRate * dt);
    }

    // --- Stamina ---
    if (isSprinting && isMoving) {
      this.stamina = Math.max(0, this.stamina - this.staminaSprintDrain * dt);
    } else if (this.hunger > 20) {
      // Regen stamina only if not starving
      this.stamina = Math.min(this.maxStamina, this.stamina + this.staminaRegenRate * dt);
    }

    // --- Temperature ---
    let targetTemp = BIOME_TEMPS[biome] ?? 50;
    if (this.nearCampfire) {
      targetTemp = Math.max(targetTemp, 50); // Campfire warms to at least 50
    }
    this.temperature += (targetTemp - this.temperature) * this.tempLerpSpeed * dt;
    this.temperature = Math.max(0, Math.min(100, this.temperature));

    // Temperature damage
    if (this.temperature < TEMP_COMFORTABLE_MIN || this.temperature > TEMP_COMFORTABLE_MAX) {
      this.health = Math.max(0, this.health - this.tempDamageRate * dt);
    }
  }

  /** Drain stamina for an action. Returns false if not enough. */
  drainStamina(amount: number): boolean {
    if (this.stamina < amount) return false;
    this.stamina -= amount;
    return true;
  }

  /** Eat food: restore hunger. */
  eat(amount: number = 25): void {
    this.hunger = Math.min(this.maxHunger, this.hunger + amount);
  }

  /** Take damage. */
  takeDamage(amount: number): void {
    this.health = Math.max(0, this.health - amount);
  }

  /** Heal. */
  heal(amount: number): void {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  /** Is the player dead? */
  get isDead(): boolean {
    return this.health <= 0;
  }

  /** Reset to full stats. */
  reset(): void {
    this.health = this.maxHealth;
    this.hunger = this.maxHunger;
    this.stamina = this.maxStamina;
    this.temperature = 50;
    this.nearCampfire = false;
  }
}
