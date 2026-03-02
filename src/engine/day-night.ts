/**
 * Day/Night cycle.
 * timeOfDay: 0 = midnight, 0.25 = dawn, 0.5 = noon, 0.75 = dusk
 */

export class DayNightCycle {
  /** Current time of day [0, 1). */
  timeOfDay: number = 0.35; // Start at morning

  /** Current day number (starts at 1). */
  day: number = 1;

  /** Duration of one full day in real seconds. */
  cycleDuration: number = 300; // 5 minutes

  update(dt: number): void {
    this.timeOfDay += dt / this.cycleDuration;
    if (this.timeOfDay >= 1) {
      this.timeOfDay -= 1;
      this.day++;
    }
  }

  /** Is it currently night? (roughly 8pm to 6am) */
  get isNight(): boolean {
    return this.timeOfDay < 0.25 || this.timeOfDay > 0.8;
  }

  /** Light level: 1 = full daylight, 0.15 = darkest night. */
  get lightLevel(): number {
    // Smooth transition between day and night
    if (this.timeOfDay >= 0.3 && this.timeOfDay <= 0.7) {
      return 1; // Full daylight
    }
    if (this.timeOfDay >= 0.85 || this.timeOfDay <= 0.15) {
      return 0.15; // Deep night
    }
    // Dawn transition (0.15 → 0.3)
    if (this.timeOfDay > 0.15 && this.timeOfDay < 0.3) {
      return 0.15 + (this.timeOfDay - 0.15) / 0.15 * 0.85;
    }
    // Dusk transition (0.7 → 0.85)
    return 1 - (this.timeOfDay - 0.7) / 0.15 * 0.85;
  }

  /** Human-readable time string. */
  get timeString(): string {
    const hours = Math.floor(this.timeOfDay * 24);
    const minutes = Math.floor((this.timeOfDay * 24 - hours) * 60);
    const hh = hours.toString().padStart(2, '0');
    const mm = minutes.toString().padStart(2, '0');
    return `Day ${this.day}, ${hh}:${mm}`;
  }

  /** Phase label for HUD. */
  get phase(): string {
    if (this.timeOfDay >= 0.25 && this.timeOfDay < 0.4) return 'Morning';
    if (this.timeOfDay >= 0.4 && this.timeOfDay < 0.6) return 'Noon';
    if (this.timeOfDay >= 0.6 && this.timeOfDay < 0.75) return 'Afternoon';
    if (this.timeOfDay >= 0.75 && this.timeOfDay < 0.85) return 'Dusk';
    if (this.timeOfDay >= 0.85 || this.timeOfDay < 0.15) return 'Night';
    return 'Dawn';
  }

  reset(): void {
    this.timeOfDay = 0.35;
    this.day = 1;
  }
}
