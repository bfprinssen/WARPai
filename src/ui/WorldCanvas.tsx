import { useRef, useEffect, useCallback } from 'react';
import { Camera } from '../renderer/camera';
import { CanvasRenderer } from '../renderer/canvas-renderer';
import type { GameEngine } from '../engine/game-engine';

interface WorldCanvasProps {
  engine: GameEngine;
  camera: Camera;
}

export function WorldCanvas({ engine, camera }: WorldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  // Resize canvas to fill its container
  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.parentElement?.getBoundingClientRect();
    if (rect) {
      canvas.width = rect.width;
      canvas.height = rect.height;
    }
  }, []);

  // Initialize renderer and start game loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    rendererRef.current = new CanvasRenderer(canvas, camera);
    rendererRef.current.setGameState(engine.state);
    camera.attachWheel(canvas);

    // Attach player input
    engine.state.player.attach();

    lastTimeRef.current = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = now;

      // Update game logic
      engine.update(dt);

      // Camera follows player
      camera.followTarget(engine.state.player.x, engine.state.player.y);

      // Update renderer state reference
      rendererRef.current?.setGameState(engine.state);

      // Render
      rendererRef.current?.render();
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafRef.current);
      engine.state.player.detach();
      camera.detachWheel(canvas);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [engine, camera, resizeCanvas]);

  return (
    <canvas
      ref={canvasRef}
      className="world-canvas"
    />
  );
}
