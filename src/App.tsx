import { useState, useCallback, useRef, useEffect } from 'react';
import { GameEngine } from './engine/game-engine';
import { Camera } from './renderer/camera';
import { SeedInput } from './ui/SeedInput';
import { WorldCanvas } from './ui/WorldCanvas';
import { HUD } from './ui/HUD';
import { StatsBar } from './ui/StatsBar';
import { Inventory } from './ui/Inventory';
import { CraftingMenu } from './ui/CraftingMenu';
import type { Recipe } from './engine/crafting';
import type { ItemType } from './engine/items';
import './styles/global.scss';

const DEFAULT_SEED = 'rotterdam2026';

function App() {
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [, forceUpdate] = useState(0);

  const cameraRef = useRef(new Camera());
  const camera = cameraRef.current;

  const engineRef = useRef(new GameEngine(DEFAULT_SEED));
  const engine = engineRef.current;

  // Force re-render periodically to update React UI from game state
  useEffect(() => {
    const interval = setInterval(() => forceUpdate((n) => n + 1), 100);

    // Listen for R key (respawn) and F key (eat)
    const handleKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'r' && !engine.state.player.alive) {
        engine.respawn();
      }
      if (key === 'f') {
        engine.eatFood();
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      clearInterval(interval);
      window.removeEventListener('keydown', handleKey);
    };
  }, [engine]);

  const handleGenerate = useCallback((newSeed: string) => {
    setSeed(newSeed);
    engineRef.current.setSeed(newSeed);
    cameraRef.current.x = engineRef.current.state.player.x;
    cameraRef.current.y = engineRef.current.state.player.y;
  }, []);

  const handleCraft = useCallback((recipe: Recipe) => {
    engineRef.current.tryCraft(recipe);
  }, []);

  const handleEquip = useCallback((item: ItemType | null) => {
    engineRef.current.equip(item);
  }, []);

  const handleEat = useCallback(() => {
    engineRef.current.eatFood();
  }, []);

  const handleCloseCrafting = useCallback(() => {
    engineRef.current.state.craftingOpen = false;
  }, []);

  const { player, stats, dayNight, world } = engine.state;
  const playerBiome = world.getBiome(Math.floor(player.x), Math.floor(player.y));

  return (
    <div className="app">
      <div className="toolbar">
        <span className="app-title">Survival World</span>
        <SeedInput currentSeed={seed} onGenerate={handleGenerate} />
      </div>
      <div className="canvas-container">
        <WorldCanvas engine={engine} camera={camera} />
        <StatsBar stats={stats} />
        <HUD
          seed={seed}
          worldX={Math.floor(player.x)}
          worldY={Math.floor(player.y)}
          biome={playerBiome}
          chunkCount={world.chunkCount}
          zoom={camera.tileSize / 16}
          time={dayNight.timeString}
          phase={dayNight.phase}
        />
        <Inventory
          inventory={player.inventory}
          equipped={player.equipped}
          onEquip={handleEquip}
          onEat={handleEat}
        />
        <div className="controls-hint">
          WASD — Move &nbsp;|&nbsp; Shift — Sprint &nbsp;|&nbsp; E — Harvest<br />
          Space — Attack &nbsp;|&nbsp; C — Craft &nbsp;|&nbsp; F — Eat<br />
          Scroll — Zoom &nbsp;|&nbsp; R — Respawn
        </div>
        {engine.state.craftingOpen && (
          <CraftingMenu
            player={player}
            onCraft={handleCraft}
            onClose={handleCloseCrafting}
          />
        )}
      </div>
    </div>
  );
}

export default App;
