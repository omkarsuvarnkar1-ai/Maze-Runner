import React from 'react';
import { GameEngine } from '../game/gameEngine';
import { Minimap } from './Minimap';
import { DIFFICULTY_PRESETS, Difficulty, PowerUpState } from '../game/types';
import { soundManager } from '../game/audio';
import {
  Volume2,
  VolumeX,
  Pause,
  Lightbulb,
  Footprints,
  Eye,
  EyeOff,
  Flame,
  Clock,
  Zap,
  Ghost,
} from 'lucide-react';

interface HUDProps {
  engine: GameEngine | null;
  timeElapsed: number;
  headStartRemaining: number;
  hintActive: boolean;
  hintCooldown: number;
  distToExit: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onHint: () => void;
  showEnemyRoute: boolean;
  onToggleEnemyRoute: () => void;
  difficulty: Difficulty;
  fruitsCollected: number;
  totalFruits: number;
  powerUp: PowerUpState;
  toastMessage: string | null;
}

export const HUD: React.FC<HUDProps> = ({
  engine,
  timeElapsed,
  headStartRemaining,
  hintActive,
  hintCooldown,
  distToExit,
  isMuted,
  onToggleMute,
  onPause,
  onHint,
  showEnemyRoute,
  onToggleEnemyRoute,
  difficulty,
  fruitsCollected,
  totalFruits,
  powerUp,
  toastMessage,
}) => {
  const config = DIFFICULTY_PRESETS[difficulty];

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 10);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms}`;
  };

  return (
    <div className="fixed inset-0 pointer-events-none select-none z-10 flex flex-col justify-between p-2.5 sm:p-5">
      {/* Top Bar Cluster */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Left: Level / Difficulty & Stats */}
        <div className="flex flex-col gap-1.5 sm:gap-2 pointer-events-auto">
          <div className="flex items-center gap-1.5 sm:gap-2 bg-white/95 border-3 border-amber-400 rounded-2xl px-3 py-1.5 shadow-[0_4px_0_#d97706]">
            <span
              className="text-[11px] sm:text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded-lg text-slate-950 font-display shadow-sm"
              style={{ backgroundColor: config.color }}
            >
              {config.name}
            </span>
            <div className="flex items-center gap-1 text-slate-800 text-xs sm:text-sm font-bold pl-1">
              <Footprints className="w-4 h-4 text-sky-600" />
              <span className="hidden xs:inline">Goal:</span>
              <span className="tabular-nums font-black text-amber-950">{distToExit}m</span>
            </div>

            <div className="flex items-center gap-1 text-amber-900 text-xs sm:text-sm font-black pl-1.5 border-l-2 border-amber-200">
              <span className="text-sm">🍎</span>
              <span className="tabular-nums">{fruitsCollected}/{totalFruits}</span>
            </div>
          </div>

          {/* Head Start Status Pill */}
          {headStartRemaining > 0 ? (
            <div className="flex items-center gap-2 bg-amber-100 border-2 border-amber-400 rounded-xl px-2.5 py-1 text-amber-950 text-xs font-black shadow-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping"></span>
              <span>Rival Asleep:</span>
              <span className="tabular-nums font-mono text-amber-900">
                {headStartRemaining.toFixed(1)}s
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 bg-rose-100 border-2 border-rose-400 rounded-xl px-2.5 py-0.5 text-rose-900 text-[11px] font-black shadow-sm">
              <Flame className="w-3.5 h-3.5 text-rose-600" />
              <span>Grumble is Chasing!</span>
            </div>
          )}
        </div>

        {/* Center: Timer Readout & Active Power-Up Banner */}
        <div className="flex flex-col items-center pointer-events-auto">
          <div className="bg-white/95 border-3 border-amber-400 rounded-2xl px-3.5 py-1 shadow-[0_4px_0_#d97706] flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-sky-600" />
            <span className="tabular-nums font-mono text-base sm:text-lg font-black text-slate-900">
              {formatTime(timeElapsed)}
            </span>
          </div>

          {/* Active Power-Up Countdown Banner */}
          {powerUp.remaining > 0 && (
            <div className="mt-1 flex flex-col items-center animate-bounce" style={{ animationDuration: '2s' }}>
              {powerUp.type === 'STUN' ? (
                <div className="bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-amber-950 border-3 border-amber-600 px-3.5 py-1 rounded-2xl shadow-[0_4px_0_#b45309] flex items-center gap-1.5 text-xs sm:text-sm font-display font-black tracking-wide">
                  <Zap className="w-4 h-4 fill-amber-950" />
                  <span>RIVAL STUNNED!</span>
                  <span className="font-mono tabular-nums font-black">({powerUp.remaining.toFixed(1)}s)</span>
                </div>
              ) : (
                <div className="bg-gradient-to-r from-sky-400 via-cyan-300 to-sky-400 text-sky-950 border-3 border-sky-600 px-3.5 py-1 rounded-2xl shadow-[0_4px_0_#0284c7] flex items-center gap-1.5 text-xs sm:text-sm font-display font-black tracking-wide">
                  <Ghost className="w-4 h-4" />
                  <span>FRIGHTENED! BANISH!</span>
                  <span className="font-mono tabular-nums font-black">({powerUp.remaining.toFixed(1)}s)</span>
                </div>
              )}
              {/* Progress bar */}
              <div className="w-full bg-slate-200 rounded-full h-1.5 mt-1 overflow-hidden border border-amber-300">
                <div
                  className={`h-full transition-all duration-100 ${
                    powerUp.type === 'STUN' ? 'bg-amber-500' : 'bg-sky-500'
                  }`}
                  style={{
                    width: `${Math.max(0, Math.min(100, (powerUp.remaining / (powerUp.maxDuration || 1)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Right: Quick Action Buttons & Minimap */}
        <div className="flex flex-col items-end gap-2 pointer-events-auto">
          <div className="flex items-center gap-1.5 bg-white/95 border-3 border-amber-400 rounded-2xl p-1 shadow-[0_4px_0_#d97706]">
            {/* Sound Toggle */}
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onToggleMute();
              }}
              className="p-2 rounded-xl text-slate-700 hover:bg-amber-50 active:scale-95 transition-all cursor-pointer"
              title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
              aria-label="Sound Toggle"
            >
              {isMuted ? <VolumeX className="w-5 h-5 text-rose-500" /> : <Volume2 className="w-5 h-5 text-emerald-600" />}
            </button>

            {/* Toggle Enemy Route */}
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onToggleEnemyRoute();
              }}
              className={`p-2 rounded-xl active:scale-95 transition-all cursor-pointer ${
                showEnemyRoute
                  ? 'bg-rose-100 text-rose-700 border border-rose-300'
                  : 'text-slate-500 hover:bg-amber-50'
              }`}
              title="Toggle Enemy A* Path Display"
              aria-label="Toggle Enemy Route"
            >
              {showEnemyRoute ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
            </button>

            {/* Pause Button */}
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onPause();
              }}
              className="p-2 rounded-xl text-amber-800 hover:bg-amber-50 active:scale-95 transition-all cursor-pointer"
              title="Pause Game (Esc / P)"
              aria-label="Pause Game"
            >
              <Pause className="w-5 h-5 text-amber-600" />
            </button>
          </div>

          {/* Minimap Widget */}
          <div className="hidden sm:block">
            <Minimap engine={engine} />
          </div>
        </div>
      </div>

      {/* Bottom Desktop Dock */}
      <div className="hidden sm:flex justify-between items-end">
        {/* Left: Controls hint line */}
        <div className="bg-white/90 border-2 border-amber-300 rounded-2xl px-4 py-1.5 text-xs font-bold text-amber-950 shadow-md pointer-events-auto">
          <span className="text-sky-700">WASD / Arrow Keys</span> Move ·{' '}
          <span className="text-amber-700">Space</span> Hint ·{' '}
          <span className="text-rose-700">Esc</span> Pause
        </div>

        {/* Right: Desktop Hint Action Button */}
        <div className="pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onHint();
            }}
            disabled={hintActive || hintCooldown > 0}
            className={`px-5 py-3 rounded-2xl font-display font-black flex items-center gap-2 shadow-[0_4px_0_#065f46] active:translate-y-1 active:shadow-none transition-all border-3 border-emerald-300 cursor-pointer ${
              hintActive
                ? 'bg-emerald-400 text-emerald-950'
                : hintCooldown > 0
                ? 'bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed shadow-none'
                : 'bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-white'
            }`}
          >
            <Lightbulb className="w-5 h-5 text-yellow-200" />
            <span>
              {hintActive
                ? 'Hint Glowing!'
                : hintCooldown > 0
                ? `Hint Ready in ${Math.ceil(hintCooldown)}s`
                : 'Show BFS Path (Space)'}
            </span>
          </button>
        </div>
      </div>

      {/* Floating Center Toast Message */}
      {toastMessage && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-white border-4 border-amber-400 text-amber-950 font-display font-black text-sm sm:text-base px-6 py-2.5 rounded-3xl shadow-[0_8px_0_#b45309] pointer-events-none animate-bounce">
          {toastMessage}
        </div>
      )}
    </div>
  );
};
