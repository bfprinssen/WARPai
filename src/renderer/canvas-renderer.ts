/**
 * CanvasRenderer: draws the visible world tiles to an HTML5 Canvas.
 * Uses the Camera to determine which tiles are visible and where to draw them.
 */

import { World } from '../engine/world';
import { CHUNK_SIZE } from '../engine/chunk';
import { TILE_DEFS } from '../engine/tiles';
import { Camera } from './camera';
import type { GameState } from '../engine/game-engine';
import { Direction } from '../engine/player';
import { EnemyState } from '../engine/enemy';

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private camera: Camera;
  private canvas: HTMLCanvasElement;
  private gameState: GameState | null = null;

  constructor(canvas: HTMLCanvasElement, camera: Camera) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2D rendering context');
    this.ctx = ctx;
    this.camera = camera;

    // Disable image smoothing for crisp pixel art look
    this.ctx.imageSmoothingEnabled = false;
  }

  /** Update the game state reference. */
  setGameState(state: GameState): void {
    this.gameState = state;
  }

  /** Render one frame. */
  render(): void {
    if (!this.gameState) return;
    const { width, height } = this.canvas;
    const ctx = this.ctx;
    const cam = this.camera;
    const tileSize = cam.tileSize;
    const world = this.gameState.world;

    // Clear canvas
    ctx.fillStyle = '#0a0a12';
    ctx.fillRect(0, 0, width, height);

    // Get visible bounds in world coordinates
    const vp = cam.getViewport(width, height);

    // Get all chunks that overlap the viewport
    const chunks = world.getVisibleChunks(vp.wxMin, vp.wyMin, vp.wxMax, vp.wyMax);

    // Draw each visible tile
    for (const chunk of chunks) {
      const baseWX = chunk.cx * CHUNK_SIZE;
      const baseWY = chunk.cy * CHUNK_SIZE;

      for (let ly = 0; ly < CHUNK_SIZE; ly++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const wx = baseWX + lx;
          const wy = baseWY + ly;

          // Skip tiles outside viewport
          if (wx < vp.wxMin - 1 || wx > vp.wxMax + 1 || wy < vp.wyMin - 1 || wy > vp.wyMax + 1) continue;

          const { sx, sy } = cam.worldToScreen(wx, wy, width, height);

          // Skip if fully off-screen
          if (sx + tileSize < 0 || sy + tileSize < 0 || sx > width || sy > height) continue;

          const tile = chunk.getTile(lx, ly);
          const def = TILE_DEFS[tile];

          ctx.fillStyle = def.color;
          ctx.fillRect(Math.floor(sx), Math.floor(sy), Math.ceil(tileSize), Math.ceil(tileSize));
        }
      }
    }

    // --- Draw enemies ---
    const { enemies } = this.gameState.enemies;
    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      const { sx, sy } = cam.worldToScreen(enemy.x - 0.5, enemy.y - 0.5, width, height);
      // Skip off-screen
      if (sx + tileSize < 0 || sy + tileSize < 0 || sx > width || sy > height) continue;

      // Enemy body
      const isAttacking = enemy.state === EnemyState.ATTACK || enemy.state === EnemyState.CHASE;
      ctx.fillStyle = isAttacking ? '#ff3333' : '#cc4444';
      ctx.fillRect(Math.floor(sx + tileSize * 0.1), Math.floor(sy + tileSize * 0.1),
        Math.ceil(tileSize * 0.8), Math.ceil(tileSize * 0.8));

      // Health bar above enemy
      if (enemy.health < enemy.maxHealth) {
        const barW = tileSize * 0.8;
        const barH = Math.max(2, tileSize * 0.12);
        const barX = sx + tileSize * 0.1;
        const barY = sy - barH - 2;
        ctx.fillStyle = '#333';
        ctx.fillRect(barX, barY, barW, barH);
        ctx.fillStyle = '#ff4444';
        ctx.fillRect(barX, barY, barW * (enemy.health / enemy.maxHealth), barH);
      }
    }

    // --- Draw player ---
    const { player } = this.gameState;
    if (player.alive) {
      const { sx, sy } = cam.worldToScreen(player.x - 0.5, player.y - 0.5, width, height);
      // Player body (blue square)
      ctx.fillStyle = player.isHarvesting ? '#88aaff' : '#4488ff';
      ctx.fillRect(Math.floor(sx + tileSize * 0.1), Math.floor(sy + tileSize * 0.1),
        Math.ceil(tileSize * 0.8), Math.ceil(tileSize * 0.8));

      // Direction indicator (small triangle)
      ctx.fillStyle = '#ffffff';
      const cx = sx + tileSize / 2;
      const cy = sy + tileSize / 2;
      const s = tileSize * 0.2;
      ctx.beginPath();
      switch (player.facing) {
        case Direction.UP:    ctx.moveTo(cx, cy - s * 1.5); ctx.lineTo(cx - s, cy - s * 0.3); ctx.lineTo(cx + s, cy - s * 0.3); break;
        case Direction.DOWN:  ctx.moveTo(cx, cy + s * 1.5); ctx.lineTo(cx - s, cy + s * 0.3); ctx.lineTo(cx + s, cy + s * 0.3); break;
        case Direction.LEFT:  ctx.moveTo(cx - s * 1.5, cy); ctx.lineTo(cx - s * 0.3, cy - s); ctx.lineTo(cx - s * 0.3, cy + s); break;
        case Direction.RIGHT: ctx.moveTo(cx + s * 1.5, cy); ctx.lineTo(cx + s * 0.3, cy - s); ctx.lineTo(cx + s * 0.3, cy + s); break;
      }
      ctx.closePath();
      ctx.fill();
    }

    // --- Day/Night overlay ---
    const lightLevel = this.gameState.dayNight.lightLevel;
    if (lightLevel < 1) {
      ctx.fillStyle = `rgba(0, 0, 20, ${1 - lightLevel})`;
      ctx.fillRect(0, 0, width, height);
    }

    // --- Game message ---
    if (this.gameState.message) {
      ctx.save();
      ctx.font = `${Math.max(14, tileSize)}px 'Courier New', monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      const textW = ctx.measureText(this.gameState.message).width + 20;
      ctx.fillRect(width / 2 - textW / 2, height / 2 - 20, textW, 36);
      ctx.fillStyle = '#ffdd44';
      ctx.fillText(this.gameState.message, width / 2, height / 2 + 4);
      ctx.restore();
    }
  }
}
