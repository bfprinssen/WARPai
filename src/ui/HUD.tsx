interface HUDProps {
  seed: string;
  worldX: number;
  worldY: number;
  biome: string;
  chunkCount: number;
  zoom: number;
  time?: string;
  phase?: string;
}

export function HUD({ seed, worldX, worldY, biome, chunkCount, zoom, time, phase }: HUDProps) {
  return (
    <div className="hud">
      {time && (
        <div className="hud-row">
          <span className="hud-label">Time:</span>
          <span className="hud-value">{time} ({phase})</span>
        </div>
      )}
      <div className="hud-row">
        <span className="hud-label">Seed:</span>
        <span className="hud-value">{seed}</span>
      </div>
      <div className="hud-row">
        <span className="hud-label">Pos:</span>
        <span className="hud-value">
          {worldX}, {worldY}
        </span>
      </div>
      <div className="hud-row">
        <span className="hud-label">Biome:</span>
        <span className="hud-value">{biome}</span>
      </div>
      <div className="hud-row">
        <span className="hud-label">Zoom:</span>
        <span className="hud-value">{zoom.toFixed(1)}x</span>
      </div>
      <div className="hud-row">
        <span className="hud-label">Chunks:</span>
        <span className="hud-value">{chunkCount}</span>
      </div>
    </div>
  );
}
