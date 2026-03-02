import type { PlayerStats } from '../engine/stats';

interface StatsBarProps {
  stats: PlayerStats;
}

function Bar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="stat-bar">
      <span className="stat-label">{label}</span>
      <div className="stat-track">
        <div className="stat-fill" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="stat-value">{Math.ceil(value)}</span>
    </div>
  );
}

function tempColor(temp: number): string {
  if (temp < 25) return '#66bbff'; // cold
  if (temp > 75) return '#ff6644'; // hot
  return '#66dd66'; // comfortable
}

export function StatsBar({ stats }: StatsBarProps) {
  return (
    <div className="stats-bar">
      <Bar label="HP" value={stats.health} max={stats.maxHealth} color="#e04040" />
      <Bar label="Food" value={stats.hunger} max={stats.maxHunger} color="#cc8833" />
      <Bar label="Stam" value={stats.stamina} max={stats.maxStamina} color="#44aa44" />
      <Bar label="Temp" value={stats.temperature} max={100} color={tempColor(stats.temperature)} />
    </div>
  );
}
