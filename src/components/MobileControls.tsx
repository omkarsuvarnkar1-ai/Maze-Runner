import React, { useCallback } from 'react';
import { Direction } from '../game/types';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Lightbulb } from 'lucide-react';
import { soundManager } from '../game/audio';

interface MobileControlsProps {
  onDirectionChange: (dir: Direction) => void;
  onHintClick: () => void;
  hintCooldown: number;
  hintActive: boolean;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  onDirectionChange,
  onHintClick,
  hintCooldown,
  hintActive,
}) => {
  const handleTouchStart = useCallback(
    (dir: Direction, e: React.TouchEvent | React.MouseEvent) => {
      e.preventDefault();
      soundManager.playMovementTap();
      onDirectionChange(dir);
    },
    [onDirectionChange]
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent | React.MouseEvent) => {
      e.preventDefault();
      onDirectionChange('NONE');
    },
    [onDirectionChange]
  );

  return (
    <div className="md:hidden fixed inset-x-0 bottom-4 px-4 flex items-end justify-between pointer-events-none select-none z-20">
      {/* 4-Way D-Pad on Left Thumb */}
      <div className="relative w-40 h-40 pointer-events-auto touch-none">
        {/* Up Button */}
        <button
          type="button"
          onTouchStart={(e) => handleTouchStart('UP', e)}
          onTouchEnd={handleTouchEnd}
          onMouseDown={(e) => handleTouchStart('UP', e)}
          onMouseUp={handleTouchEnd}
          className="absolute top-0 left-13 w-14 h-14 bg-gradient-to-b from-sky-400 to-sky-600 active:from-sky-500 active:to-sky-700 border-3 border-white rounded-2xl flex items-center justify-center text-white shadow-[0_4px_0_#0369a1] active:translate-y-1 active:shadow-none transition-all cursor-pointer"
          aria-label="Move Up"
        >
          <ArrowUp className="w-8 h-8 stroke-[3]" />
        </button>

        {/* Down Button */}
        <button
          type="button"
          onTouchStart={(e) => handleTouchStart('DOWN', e)}
          onTouchEnd={handleTouchEnd}
          onMouseDown={(e) => handleTouchStart('DOWN', e)}
          onMouseUp={handleTouchEnd}
          className="absolute bottom-0 left-13 w-14 h-14 bg-gradient-to-b from-sky-400 to-sky-600 active:from-sky-500 active:to-sky-700 border-3 border-white rounded-2xl flex items-center justify-center text-white shadow-[0_4px_0_#0369a1] active:translate-y-1 active:shadow-none transition-all cursor-pointer"
          aria-label="Move Down"
        >
          <ArrowDown className="w-8 h-8 stroke-[3]" />
        </button>

        {/* Left Button */}
        <button
          type="button"
          onTouchStart={(e) => handleTouchStart('LEFT', e)}
          onTouchEnd={handleTouchEnd}
          onMouseDown={(e) => handleTouchStart('LEFT', e)}
          onMouseUp={handleTouchEnd}
          className="absolute top-13 left-0 w-14 h-14 bg-gradient-to-b from-sky-400 to-sky-600 active:from-sky-500 active:to-sky-700 border-3 border-white rounded-2xl flex items-center justify-center text-white shadow-[0_4px_0_#0369a1] active:translate-y-1 active:shadow-none transition-all cursor-pointer"
          aria-label="Move Left"
        >
          <ArrowLeft className="w-8 h-8 stroke-[3]" />
        </button>

        {/* Right Button */}
        <button
          type="button"
          onTouchStart={(e) => handleTouchStart('RIGHT', e)}
          onTouchEnd={handleTouchEnd}
          onMouseDown={(e) => handleTouchStart('RIGHT', e)}
          onMouseUp={handleTouchEnd}
          className="absolute top-13 right-0 w-14 h-14 bg-gradient-to-b from-sky-400 to-sky-600 active:from-sky-500 active:to-sky-700 border-3 border-white rounded-2xl flex items-center justify-center text-white shadow-[0_4px_0_#0369a1] active:translate-y-1 active:shadow-none transition-all cursor-pointer"
          aria-label="Move Right"
        >
          <ArrowRight className="w-8 h-8 stroke-[3]" />
        </button>

        {/* Center Pivot */}
        <div className="absolute top-13 left-13 w-14 h-14 bg-white/70 rounded-2xl border-2 border-sky-300 pointer-events-none flex items-center justify-center shadow-inner">
          <div className="w-4 h-4 rounded-full bg-sky-400/80" />
        </div>
      </div>

      {/* Action Buttons on Right Thumb */}
      <div className="flex flex-col items-end gap-3 pointer-events-auto touch-none mb-1">
        {/* Mobile Hint Button */}
        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            onHintClick();
          }}
          disabled={hintActive || hintCooldown > 0}
          className={`w-18 h-18 rounded-3xl border-3 border-white flex flex-col items-center justify-center shadow-[0_6px_0_#065f46] active:translate-y-1 active:shadow-[0_1px_0_#065f46] transition-all cursor-pointer ${
            hintActive
              ? 'bg-emerald-400 text-emerald-950 shadow-[0_6px_0_#047857]'
              : hintCooldown > 0
              ? 'bg-slate-300 border-slate-200 text-slate-400 cursor-not-allowed shadow-none'
              : 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-white'
          }`}
          aria-label="Hint"
        >
          <Lightbulb className="w-8 h-8 text-yellow-200 fill-yellow-300" />
          <span className="text-[11px] font-display font-black tracking-wide mt-0.5">
            {hintActive ? 'ACTIVE' : hintCooldown > 0 ? `${Math.ceil(hintCooldown)}s` : 'HINT'}
          </span>
        </button>
      </div>
    </div>
  );
};
