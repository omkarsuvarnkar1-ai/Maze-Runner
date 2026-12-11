import React, { useEffect, useRef } from 'react';
import { GameEngine } from '../game/gameEngine';

interface MinimapProps {
  engine: GameEngine | null;
}

export const Minimap: React.FC<MinimapProps> = ({ engine }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let animId: number;

    const renderMinimap = () => {
      const canvas = canvasRef.current;
      if (!canvas || !engine || !engine.mazeData) {
        animId = requestAnimationFrame(renderMinimap);
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const maze = engine.mazeData;
      const width = canvas.width;
      const height = canvas.height;
      const cellW = width / maze.width;
      const cellH = height / maze.height;

      // Cartoon Lush Meadow Background
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(0, 0, width, height);

      // Maze walls and passages
      for (let z = 0; z < maze.height; z++) {
        for (let x = 0; x < maze.width; x++) {
          if (maze.grid[z][x] === 0) {
            ctx.fillStyle = '#b45309'; // Warm Honey Wall
            ctx.fillRect(x * cellW, z * cellH, cellW, cellH);
          } else {
            ctx.fillStyle = '#fef3c7'; // Soft paver pathway
            ctx.fillRect(x * cellW, z * cellH, cellW, cellH);
          }
        }
      }

      // Exit Star Beacon
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(
        (maze.exit.x + 0.5) * cellW,
        (maze.exit.z + 0.5) * cellH,
        cellW * 0.75,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Collectible Fruits & Super Power-Ups on minimap
      if (maze.fruits) {
        for (const fruit of maze.fruits) {
          if (!fruit.collected) {
            ctx.fillStyle = fruit.isPowerUp
              ? fruit.type === 'stun_star'
                ? '#facc15'
                : '#0284c7'
              : '#ef4444';
            ctx.beginPath();
            ctx.arc(
              (fruit.x + 0.5) * cellW,
              (fruit.z + 0.5) * cellH,
              fruit.isPowerUp ? cellW * 0.48 : cellW * 0.35,
              0,
              Math.PI * 2
            );
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      // Enemy A* route (if enabled)
      if (engine.showEnemyRoute && engine.enemy.path.length > 0) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
        ctx.lineWidth = Math.max(1.8, cellW * 0.4);
        ctx.beginPath();
        for (let i = engine.enemy.pathIndex; i < engine.enemy.path.length; i++) {
          const pt = engine.enemy.path[i];
          const px = (pt.x + 0.5) * cellW;
          const pz = (pt.z + 0.5) * cellH;
          if (i === engine.enemy.pathIndex) {
            ctx.moveTo(px, pz);
          } else {
            ctx.lineTo(px, pz);
          }
        }
        ctx.stroke();
      }

      // BFS Hint shortest path (if hint active)
      if (engine.hintActive && engine.currentBFSPath.length > 0) {
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = Math.max(2.5, cellW * 0.55);
        ctx.beginPath();
        engine.currentBFSPath.forEach((pt, idx) => {
          const px = (pt.x + 0.5) * cellW;
          const pz = (pt.z + 0.5) * cellH;
          if (idx === 0) ctx.moveTo(px, pz);
          else ctx.lineTo(px, pz);
        });
        ctx.stroke();
      }

      // Monster blip (Grumble in royal purple)
      ctx.fillStyle = engine.enemy.isSleeping ? '#c084fc' : '#9333ea';
      ctx.beginPath();
      ctx.arc(
        engine.enemy.x * cellW,
        engine.enemy.z * cellH,
        cellW * 0.7,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Player blip (Dash in bright electric cyan)
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.arc(
        engine.player.x * cellW,
        engine.player.z * cellH,
        cellW * 0.7,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      animId = requestAnimationFrame(renderMinimap);
    };

    animId = requestAnimationFrame(renderMinimap);
    return () => cancelAnimationFrame(animId);
  }, [engine]);

  return (
    <div className="relative rounded-2xl overflow-hidden border-3 border-amber-400 bg-white/95 shadow-[0_4px_0_#d97706] p-1.5 pointer-events-auto">
      <div className="text-[10px] uppercase font-black tracking-wider text-amber-900 px-1 pb-1 flex justify-between items-center font-display">
        <span>Map</span>
        <span className="flex items-center gap-1.5 font-bold">
          <span className="w-2 h-2 rounded-full bg-cyan-500 inline-block"></span>
          <span className="text-[10px] text-slate-800">Dash</span>
          <span className="w-2 h-2 rounded-full bg-purple-600 inline-block ml-1"></span>
          <span className="text-[10px] text-slate-800">Grumble</span>
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={130}
        height={130}
        className="block rounded-xl border border-amber-300"
      />
    </div>
  );
};
