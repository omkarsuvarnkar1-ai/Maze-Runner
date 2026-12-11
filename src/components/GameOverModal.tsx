import React from 'react';
import { RotateCcw, Home, Clock, Footprints } from 'lucide-react';
import { soundManager } from '../game/audio';

interface GameOverModalProps {
  isOpen: boolean;
  timeSurvived: number;
  distanceToExit: number;
  onTryAgain: () => void;
  onHome: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isOpen,
  timeSurvived,
  distanceToExit,
  onTryAgain,
  onHome,
}) => {
  if (!isOpen) return null;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 10);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms}s`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-purple-950/60 backdrop-blur-sm select-none">
      <div className="bg-white border-4 border-purple-400 rounded-3xl max-w-sm w-full p-6 shadow-[0_12px_0_#7e22ce] text-center text-slate-800 animate-in fade-in zoom-in-95 duration-200">
        {/* Friendly Goofy Monster Icon */}
        <div className="w-20 h-20 mx-auto -mt-14 bg-gradient-to-tr from-purple-500 via-pink-400 to-purple-600 rounded-3xl shadow-[0_6px_0_#6b21a8] border-4 border-white flex items-center justify-center mb-3">
          <span className="text-4xl">👾</span>
        </div>

        <h2 className="font-display font-black text-4xl text-purple-950 mb-1 tracking-tight">
          CAUGHT!
        </h2>

        <p className="text-xs font-bold text-purple-800 mb-5">
          Grumble tagged you with a big silly grin! Don't worry, you can outsmart him next round!
        </p>

        {/* Stats card */}
        <div className="bg-purple-50 border-2 border-purple-200 rounded-2xl p-4 mb-5 space-y-2.5 shadow-inner">
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-600 flex items-center gap-1.5 font-bold">
              <Clock className="w-4 h-4 text-sky-600" />
              Time Survived:
            </span>
            <span className="font-mono font-black text-purple-950 tabular-nums text-base">
              {formatTime(timeSurvived)}
            </span>
          </div>

          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-600 flex items-center gap-1.5 font-bold">
              <Footprints className="w-4 h-4 text-rose-500" />
              Distance to Exit:
            </span>
            <span className="font-mono font-black text-rose-700 tabular-nums text-base">
              {distanceToExit}m away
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
              onTryAgain();
            }}
            className="w-full py-4 bg-gradient-to-b from-purple-500 to-purple-700 hover:from-purple-400 hover:to-purple-600 text-white font-display font-black text-xl rounded-2xl shadow-[0_6px_0_#581c87] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 border-2 border-purple-300 cursor-pointer"
          >
            <RotateCcw className="w-6 h-6 stroke-[3]" />
            <span>TRY AGAIN!</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onHome();
            }}
            className="w-full py-2.5 bg-purple-50 hover:bg-purple-100 text-purple-900 font-display font-black text-sm rounded-xl border border-purple-200 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>MAIN MENU</span>
          </button>
        </div>
      </div>
    </div>
  );
};
