import React from 'react';
import { X, Navigation, Lightbulb, ShieldAlert, Zap, Compass, CheckCircle } from 'lucide-react';
import { soundManager } from '../game/audio';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-amber-950/60 backdrop-blur-sm select-none">
      <div className="bg-white border-4 border-amber-400 rounded-3xl max-w-lg w-full p-6 shadow-[0_10px_0_#b45309] relative text-slate-800 animate-in fade-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 p-2 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-950 border-2 border-amber-300 transition-all active:scale-95 cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-4">
          <Compass className="w-7 h-7 text-amber-500 animate-spin" style={{ animationDuration: '8s' }} />
          <h2 className="font-display font-black text-2xl sm:text-3xl text-amber-950">
            HOW TO PLAY
          </h2>
        </div>

        <div className="space-y-3.5 text-sm text-slate-700 leading-relaxed overflow-y-auto max-h-[65vh] pr-1">
          {/* Objective */}
          <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-3.5 shadow-sm">
            <h3 className="font-display font-black text-amber-950 text-base flex items-center gap-2 mb-1">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              Primary Mission
            </h3>
            <p className="text-xs sm:text-sm">
              Guide hero <strong className="text-sky-700">Dash</strong> to the spinning golden <strong className="text-amber-700">Power Star Portal</strong> before playful rival <strong className="text-purple-700">Grumble</strong> catches you!
            </p>
          </div>

          {/* Controls */}
          <div className="bg-sky-50 border-2 border-sky-200 rounded-2xl p-3.5 shadow-sm">
            <h3 className="font-display font-black text-sky-950 text-base flex items-center gap-2 mb-1.5">
              <Navigation className="w-4 h-4 text-sky-600" />
              Controls
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="bg-white p-2.5 rounded-xl border border-sky-200">
                <span className="font-black text-sky-800 block mb-1">Desktop:</span>
                <p>• <kbd className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-900 font-bold border">WASD</kbd> / <kbd className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-900 font-bold border">Arrows</kbd> to Run</p>
                <p>• <kbd className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-900 font-bold border">Space</kbd> / <kbd className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-900 font-bold border">H</kbd> for BFS Hint</p>
                <p>• <kbd className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-900 font-bold border">Esc</kbd> / <kbd className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-900 font-bold border">P</kbd> to Pause</p>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-sky-200">
                <span className="font-black text-sky-800 block mb-1">Mobile / Touch:</span>
                <p>• 4-Way Thumb D-Pad (left)</p>
                <p>• Floating Hint button (right)</p>
                <p>• Top bar Sound & Pause controls</p>
              </div>
            </div>
          </div>

          {/* Gameplay Mechanics */}
          <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-3.5 space-y-2.5 shadow-sm">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-black text-purple-900 block">Rival A* Pathfinding:</span>
                <p className="text-xs text-slate-700">
                  Grumble has a sleepy head start. When he awakens, he hunts using A* search with Manhattan distance. You run slightly faster, so use loops and corners to shake him!
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 pt-1">
              <Lightbulb className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-black text-amber-900 block">BFS Shortest Path Hint:</span>
                <p className="text-xs text-slate-700">
                  Lost in the maze? Tap the Hint button to show glowing emerald gem markers along the guaranteed shortest path to freedom!
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 pt-1 border-t border-amber-200">
              <span className="text-xl shrink-0">⭐</span>
              <div>
                <span className="font-black text-amber-950 block">Fruit Power-Ups:</span>
                <p className="text-xs text-slate-700">
                  • <strong className="text-yellow-700">Super Star:</strong> Freezes Grumble with orbiting dizzy stars!
                  <br />
                  • <strong className="text-sky-700">Ghost Berry:</strong> Frightens Grumble! Run into him to banish him back to his lair for big bonus points!
                  <br />
                  • <strong className="text-rose-700">Cherries & Oranges:</strong> Delicious cartoon treats that fill your collector counter!
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Got It Button */}
        <div className="mt-4">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="w-full py-3.5 bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-amber-950 font-display font-black text-lg sm:text-xl rounded-2xl shadow-[0_4px_0_#b45309] active:translate-y-1 active:shadow-none transition-all cursor-pointer border-2 border-amber-300"
          >
            LET'S RUN!
          </button>
        </div>
      </div>
    </div>
  );
};
