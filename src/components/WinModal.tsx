import React from 'react';
import { Trophy, RotateCcw, Home, Sparkles, Clock, Compass } from 'lucide-react';
import { Difficulty, DIFFICULTY_PRESETS } from '../game/types';
import { soundManager } from '../game/audio';

interface WinModalProps {
  isOpen: boolean;
  completionTime: number;
  difficulty: Difficulty;
  fruitsCollected?: number;
  totalFruits?: number;
  onPlayAgain: () => void;
  onHome: () => void;
}

export const WinModal: React.FC<WinModalProps> = ({
  isOpen,
  completionTime,
  difficulty,
  fruitsCollected = 0,
  totalFruits = 0,
  onPlayAgain,
  onHome,
}) => {
  if (!isOpen) return null;

  const config = DIFFICULTY_PRESETS[difficulty];

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 10);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms}s`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-amber-950/60 backdrop-blur-sm select-none">
      <div className="bg-white border-4 border-amber-400 rounded-3xl max-w-sm w-full p-6 shadow-[0_12px_0_#b45309] text-center text-slate-800 animate-in fade-in zoom-in-95 duration-200">
        {/* Golden Trophy Badge */}
        <div className="w-20 h-20 mx-auto -mt-14 bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-500 rounded-3xl shadow-[0_6px_0_#b45309] border-4 border-white flex items-center justify-center mb-3 animate-bounce" style={{ animationDuration: '2.5s' }}>
          <Trophy className="w-12 h-12 text-amber-950" />
        </div>

        <div className="flex items-center justify-center gap-1.5 text-amber-600 font-display font-black uppercase tracking-wider text-xs mb-1">
          <Sparkles className="w-4 h-4 text-yellow-500" />
          <span>MAGICAL PORTAL REACHED!</span>
          <Sparkles className="w-4 h-4 text-yellow-500" />
        </div>

        <h2 className="font-display font-black text-4xl sm:text-5xl text-amber-950 mb-1 tracking-tight">
          VICTORY!
        </h2>

        <p className="text-xs font-bold text-amber-800 mb-5">
          Dash escaped the labyrinth! Grumble is waving goodbye!
        </p>

        {/* Stats card */}
        <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-4 mb-5 space-y-2.5 shadow-inner">
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-600 flex items-center gap-1.5 font-bold">
              <Clock className="w-4 h-4 text-sky-600" />
              Completion Time:
            </span>
            <span className="font-mono font-black text-amber-950 tabular-nums text-base">
              {formatTime(completionTime)}
            </span>
          </div>

          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-600 flex items-center gap-1.5 font-bold">
              <Compass className="w-4 h-4 text-purple-600" />
              Difficulty:
            </span>
            <span
              className="text-xs font-black px-3 py-1 rounded-xl text-slate-950 font-display shadow-sm"
              style={{ backgroundColor: config.color }}
            >
              {config.name}
            </span>
          </div>

          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-600 flex items-center gap-1.5 font-bold">
              <span>🍎</span>
              Fruits Collected:
            </span>
            <span className="font-mono font-black text-amber-900 tabular-nums text-base">
              {fruitsCollected} / {totalFruits}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              soundManager.resumeAudioContext();
              soundManager.playClick();
              onPlayAgain();
            }}
            className="w-full py-4 bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 text-white font-display font-black text-xl rounded-2xl shadow-[0_6px_0_#065f46] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 border-2 border-emerald-200 cursor-pointer"
          >
            <RotateCcw className="w-6 h-6 stroke-[3]" />
            <span>PLAY AGAIN!</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onHome();
            }}
            className="w-full py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 font-display font-black text-sm rounded-xl border border-amber-300 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>MAIN MENU</span>
          </button>
        </div>
      </div>
    </div>
  );
};
