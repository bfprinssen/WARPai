# AGENTS.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

A 2D pixel-art procedural world generator. Users enter a seed string and get a unique, deterministic, infinite world rendered on an HTML5 Canvas. Same seed always produces the same world.

## Tech Stack

- **Vite** + **React 18** + **TypeScript** (strict mode with `erasableSyntaxOnly` and `verbatimModuleSyntax`)
- **HTML5 Canvas** for 2D tile rendering
- **SCSS** for styling
- No backend — all generation is client-side

## Build & Dev Commands

```
npm run dev          # Start Vite dev server (http://localhost:5173)
npm run build        # Production build to dist/
npm run preview      # Preview production build
npx tsc --noEmit     # Type-check without emitting
```

## TypeScript Constraints

The tsconfig uses strict settings that affect how you write code:

- **No `enum` keyword** (`erasableSyntaxOnly: true`). Use `const` objects + type extraction instead:
  ```ts
  export const MyType = { FOO: 'foo', BAR: 'bar' } as const;
  export type MyType = (typeof MyType)[keyof typeof MyType];
  ```
- **Type-only imports required** (`verbatimModuleSyntax: true`). Always use `import type { X }` for types/interfaces.

## Architecture

### Engine (`src/engine/`)

Pure TypeScript classes with no React or DOM dependencies. This is the core procedural generation system.

**Data flow:** `seed string` → `hashSeed()` → `PerlinNoise` → `TerrainGenerator` → `Chunk` → `World`

- **seed.ts** — FNV-1a hash + Mulberry32 seeded PRNG. All randomness flows from here.
- **noise.ts** — `PerlinNoise` class with `noise2D()` and `fbm()` (fractal brownian motion, multi-octave).
- **tiles.ts** — `TileType` const-enum and `TILE_DEFS` lookup (color, walkability, label per tile).
- **biome.ts** — `getBiome(elevation, temperature, moisture)` → maps three [0,1] values to a `BiomeType` + `TileType`. Thresholds determine ocean/beach/desert/plains/forest/jungle/mountain/snow/tundra.
- **terrain.ts** — `TerrainGenerator` uses three independent `PerlinNoise` layers (elevation, temperature, moisture) at different scales. Each layer uses a different seed derived from the base seed.
- **chunk.ts** — `Chunk` is a 16×16 tile grid. Generated eagerly in constructor by sampling `TerrainGenerator` at each world coordinate.
- **world.ts** — `World` owns a `Map<string, Chunk>` cache. Chunks are created on-demand via `getChunk(cx, cy)`. `getVisibleChunks()` returns all chunks overlapping a viewport rectangle.

### Renderer (`src/renderer/`)

- **camera.ts** — Viewport position (world coords), zoom (`tileSize` pixels/tile), WASD/arrow pan, scroll zoom. `worldToScreen()` / `screenToWorld()` coordinate conversion.
- **canvas-renderer.ts** — Each frame: clears canvas, gets visible chunks from World, draws each tile as a filled rect using `TILE_DEFS[tile].color`. Subtle chunk grid overlay when zoomed in.

### UI (`src/ui/`)

- **SeedInput.tsx** — Text input + Generate/Random buttons → calls `onGenerate(seed)`.
- **WorldCanvas.tsx** — Manages `<canvas>`, creates `CanvasRenderer`, runs `requestAnimationFrame` loop, reports mouse hover position.
- **HUD.tsx** — Bottom-left overlay showing seed, cursor world coordinates, biome name, zoom level, chunk count.

### Wiring (`src/App.tsx`)

- `World` is recreated via `useMemo` when seed changes.
- `Camera` is a stable `useRef` instance (survives re-renders).
- Seed input triggers new `World`; camera resets to origin.

## Key Design Decisions

- **Coordinate systems**: World coords are tile integers. Chunk coords = `floor(worldCoord / 16)`. Local coords = `worldCoord % 16`. Negative coords work correctly.
- **Noise scales**: Elevation uses scale 0.008 (large features), temperature 0.004 (very large), moisture 0.006. Adjusting these changes terrain character significantly.
- **Biome thresholds**: Defined in `biome.ts` `getBiome()`. Elevation < 0.3 = water, < 0.35 = beach, > 0.65 = mountain/snow. Mid-range uses temperature + moisture for desert/jungle/forest/plains.
- **Performance**: Only visible chunks are generated/rendered. Chunk cache grows as the user pans. No chunk eviction yet.
