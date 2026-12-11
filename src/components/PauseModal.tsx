import React from 'react';
import { Play, RotateCcw, Home, Volume2, VolumeX } from 'lucide-react';
import { soundManager } from '../game/audio';

interface PauseModalProps {
  isOpen: boolean;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  isOpen,
  onResume,
  onRestart,
  onHome,
  isMuted,
  onToggleMute,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-amber-950/60 backdrop-blur-sm select-none">
      <div className="bg-white border-4 border-amber-400 rounded-3xl max-w-sm w-full p-6 shadow-[0_10px_0_#b45309] text-center text-slate-800 animate-in fade-in zoom-in-95 duration-150">
        <h2 className="font-display font-black text-3xl sm:text-4xl mb-1 text-amber-950">
          GAME PAUSED
        </h2>
        <p className="text-xs font-bold text-amber-700 mb-6">
          Take a breather! Dash and Grumble are frozen in place.
        </p>

        <div className="flex flex-col gap-3">
          {/* Resume */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onResume();
            }}
            className="w-full py-3.5 px-4 bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 text-white font-display font-black text-xl rounded-2xl shadow-[0_5px_0_#065f46] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 border-2 border-emerald-200 cursor-pointer"
          >
            <Play className="w-6 h-6 fill-white" />
            <span>RESUME RUN</span>
          </button>

          {/* Restart */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onRestart();
            }}
            className="w-full py-3 px-4 bg-amber-100 hover:bg-amber-200 text-amber-950 font-display font-black text-base rounded-2xl border-2 border-amber-300 shadow-[0_3px_0_#d97706] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-5 h-5 text-amber-700" />
            <span>RESTART MAZE</span>
          </button>

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onToggleMute();
            }}
            className="w-full py-3 px-4 bg-sky-50 hover:bg-sky-100 text-sky-950 font-display font-black text-base rounded-2xl border-2 border-sky-300 shadow-[0_3px_0_#0284c7] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-5 h-5 text-rose-500" /> : <Volume2 className="w-5 h-5 text-emerald-600" />}
            <span>{isMuted ? 'UNMUTE AUDIO' : 'MUTE AUDIO'}</span>
          </button>

          {/* Home / Main Menu */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onHome();
            }}
            className="w-full py-2.5 px-4 text-slate-500 hover:text-slate-800 font-display font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>QUIT TO MAIN MENU</span>
          </button>
        </div>
      </div>
    </div>
  );
};
