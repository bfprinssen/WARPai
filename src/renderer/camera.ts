/**
 * Camera: controls viewport position and zoom level.
 * The camera position is in world-tile coordinates.
 */

export class Camera {
  /** Center of the viewport in world coordinates. */
  x: number = 0;
  y: number = 0;

  /** Pixels per tile. Controls zoom level. */
  tileSize: number = 16;

  /** Zoom limits. */
  private minTileSize = 4;
  private maxTileSize = 64;

  /** Smoothing factor for camera follow (0 = instant, higher = smoother). */
  private smoothing = 0.15;

  constructor() {
    this.handleWheel = this.handleWheel.bind(this);
  }

  /** Attach wheel listener to a specific element (the canvas). */
  attachWheel(el: HTMLElement): void {
    el.addEventListener("wheel", this.handleWheel, { passive: false });
  }

  detachWheel(el: HTMLElement): void {
    el.removeEventListener("wheel", this.handleWheel);
  }

  /** Smoothly follow a target position (e.g. player). */
  followTarget(targetX: number, targetY: number): void {
    this.x += (targetX - this.x) * this.smoothing;
    this.y += (targetY - this.y) * this.smoothing;
  }

  /** Instantly move camera to a position. */
  setPosition(wx: number, wy: number): void {
    this.x = wx;
    this.y = wy;
  }

  /** Get the visible world bounds for a given canvas size. */
  getViewport(canvasWidth: number, canvasHeight: number) {
    const tilesX = canvasWidth / this.tileSize;
    const tilesY = canvasHeight / this.tileSize;

    return {
      wxMin: Math.floor(this.x - tilesX / 2),
      wyMin: Math.floor(this.y - tilesY / 2),
      wxMax: Math.ceil(this.x + tilesX / 2),
      wyMax: Math.ceil(this.y + tilesY / 2),
      tilesX,
      tilesY,
    };
  }

  /** Convert world coordinates to screen pixels. */
  worldToScreen(
    wx: number,
    wy: number,
    canvasWidth: number,
    canvasHeight: number
  ) {
    return {
      sx: (wx - this.x) * this.tileSize + canvasWidth / 2,
      sy: (wy - this.y) * this.tileSize + canvasHeight / 2,
    };
  }

  /** Convert screen pixels to world tile coordinates. */
  screenToWorld(
    sx: number,
    sy: number,
    canvasWidth: number,
    canvasHeight: number
  ) {
    return {
      wx: (sx - canvasWidth / 2) / this.tileSize + this.x,
      wy: (sy - canvasHeight / 2) / this.tileSize + this.y,
    };
  }

  /** Handle mouse wheel zoom (zoom centered on mouse). */
  private handleWheel(e: WheelEvent): void {
    e.preventDefault();

    const canvas = e.currentTarget as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();

    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const zoomFactor = 1.1;

    const oldTileSize = this.tileSize;

    if (e.deltaY < 0) {
      this.tileSize = Math.min(this.maxTileSize, this.tileSize * zoomFactor);
    } else {
      this.tileSize = Math.max(this.minTileSize, this.tileSize / zoomFactor);
    }

    const scale = this.tileSize / oldTileSize;

    // Adjust camera so zoom centers around mouse
    this.x += (mouseX - canvas.width / 2) / oldTileSize * (1 - 1 / scale);
    this.y += (mouseY - canvas.height / 2) / oldTileSize * (1 - 1 / scale);
  }
}