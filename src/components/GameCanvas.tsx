import React, { useEffect, useRef } from 'react';
import { GameEngine } from '../game/engine';
import { GameRenderer } from '../game/renderer';

interface Props {
  engine: GameEngine;
}

export const GameCanvas: React.FC<Props> = ({ engine }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<GameRenderer | null>(null);
  const lastTimeRef = useRef<number>(performance.now());
  const reqIdRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    rendererRef.current = new GameRenderer(ctx);

    let lastQuality = engine.settings.quality;

    // Resize handling with ResizeObserver (uses setTransform so DPR never accumulates)
    const handleResize = () => {
      if (!container || !canvas) return;
      const width = container.clientWidth;
      const height = container.clientHeight;
      const dpr = engine.settings.quality === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      engine.viewportWidth = width;
      engine.viewportHeight = height;
      lastQuality = engine.settings.quality;
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(container);
    handleResize();

    // Keyboard handlers
    const handleKeyDown = (e: KeyboardEvent) => {
      engine.keys[e.key] = true;
      engine.handleKeyDown(e.code, e.repeat);

      // Prevent scrolling with arrows/space
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      engine.keys[e.code] = false;
      engine.keys[e.key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // Main animation loop
    const loop = (currentTime: number) => {
      const dt = Math.min((currentTime - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = currentTime;

      if (engine.settings.quality !== lastQuality) {
        handleResize();
      }

      // Update engine
      engine.update(dt);

      // Render world
      if (rendererRef.current && canvas) {
        rendererRef.current.renderWorld(
          engine.cameraX,
          engine.cameraY,
          engine.viewportWidth,
          engine.viewportHeight,
          engine.platforms,
          engine.springs,
          engine.hazards,
          engine.zones,
          engine.portal,
          engine.survivors,
          engine.zombie,
          engine.projectiles,
          engine.areaEffects,
          engine.particles,
          engine.popups,
          currentTime / 1000,
          engine.settings.mapId,
          engine.settings.quality,
          engine.screenShake
        );
      }

      reqIdRef.current = requestAnimationFrame(loop);
    };

    lastTimeRef.current = performance.now();
    reqIdRef.current = requestAnimationFrame(loop);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (reqIdRef.current) {
        cancelAnimationFrame(reqIdRef.current);
      }
    };
  }, [engine]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (engine.phase !== 'playing' || engine.gameMode !== 'enemy') return;
    if (e.button === 0 || e.button === 2) {
      engine.performEnemyBasicAttack(engine.zombie);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-slate-950"
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full cursor-crosshair"
        onMouseDown={handleMouseDown}
      />
    </div>
  );
};

