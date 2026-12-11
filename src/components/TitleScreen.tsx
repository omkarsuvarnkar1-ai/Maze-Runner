import React from 'react';
import { Difficulty, DIFFICULTY_PRESETS } from '../game/types';
import { Play, HelpCircle, Volume2, VolumeX, Sparkles, Compass, Zap, Ghost } from 'lucide-react';
import { soundManager } from '../game/audio';

interface TitleScreenProps {
  onPlay: () => void;
  onHowToPlay: () => void;
  difficulty: Difficulty;
  onSelectDifficulty: (diff: Difficulty) => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onPlay,
  onHowToPlay,
  difficulty,
  onSelectDifficulty,
  isMuted,
  onToggleMute,
}) => {
  const difficulties: Difficulty[] = ['easy', 'normal', 'hard', 'nightmare'];

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between p-3 sm:p-6 md:p-8 select-none pointer-events-none overflow-y-auto overflow-x-hidden">
      {/* Top Header Row */}
      <div className="flex justify-between items-center pointer-events-auto">
        <div className="flex items-center gap-1.5 sm:gap-2 bg-amber-400 text-amber-950 border-3 border-amber-600 rounded-2xl px-3 sm:px-4 py-1 sm:py-1.5 shadow-[0_4px_0_#b45309]">
          <Compass className="w-4 h-4 sm:w-5 sm:h-5 text-amber-950 animate-spin" style={{ animationDuration: '10s' }} />
          <span className="font-display font-black text-[11px] sm:text-xs md:text-sm tracking-wider uppercase">
            CARTOON MAZE RUNNER
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Audio toggle button */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onToggleMute();
            }}
            className="p-2.5 sm:p-3 bg-white/95 hover:bg-amber-50 border-3 border-amber-400 rounded-2xl text-slate-800 shadow-[0_4px_0_#d97706] active:translate-y-1 active:shadow-none transition-all cursor-pointer"
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            aria-label="Toggle Sound"
          >
            {isMuted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-rose-500" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" />}
          </button>

          {/* How to play button */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onHowToPlay();
            }}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-2 sm:py-2.5 bg-white/95 hover:bg-amber-50 border-3 border-amber-400 rounded-2xl text-amber-950 shadow-[0_4px_0_#d97706] active:translate-y-1 active:shadow-none transition-all font-display font-black text-xs sm:text-sm cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600" />
            <span>HOW TO PLAY</span>
          </button>
        </div>
      </div>

      {/* Center Hero Title & Character Lockup */}
      <div className="my-auto flex flex-col items-center text-center pointer-events-auto max-w-xl mx-auto w-full py-1 sm:py-2">
        {/* Animated Title Badge */}
        <div className="relative mb-2 sm:mb-3 flex flex-col items-center w-full px-2">
          <div className="flex items-center gap-2 bg-sky-500 text-white font-display font-black text-xs sm:text-sm px-3.5 sm:px-4 py-0.5 sm:py-1 rounded-full border-2 border-white shadow-md mb-1.5 sm:mb-2 uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-yellow-300" />
            <span>Dash & Grumble</span>
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-yellow-300" />
          </div>

          {/* Mobile / Narrow 2-line title wrap: prevents letter cut-off, perfectly centered */}
          <div className="block sm:hidden w-full max-w-[280px] xs:max-w-[320px] mx-auto">
            <svg
              className="w-full h-auto max-h-24 mx-auto overflow-visible filter drop-shadow-[0_6px_14px_rgba(245,158,11,0.45)]"
              viewBox="0 0 340 106"
              fill="none"
              aria-label="Maze Dash 3D"
            >
              <defs>
                <linearGradient id="cartoonTitleGradMobile" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="45%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>
              </defs>
              {/* Line 1 Under-Shadow */}
              <text
                x="170"
                y="44"
                textAnchor="middle"
                fontSize="38"
                className="font-display font-black fill-amber-950"
                style={{ fontWeight: 900, letterSpacing: '0.04em' }}
              >
                MAZE DASH
              </text>
              {/* Line 2 Under-Shadow */}
              <text
                x="170"
                y="88"
                textAnchor="middle"
                fontSize="36"
                className="font-display font-black fill-amber-950"
                style={{ fontWeight: 900, letterSpacing: '0.06em' }}
              >
                3D
              </text>
              {/* Line 1 Foreground */}
              <text
                x="170"
                y="40"
                textAnchor="middle"
                fontSize="38"
                className="font-display font-black"
                style={{
                  fontWeight: 900,
                  letterSpacing: '0.04em',
                  fill: 'url(#cartoonTitleGradMobile)',
                  stroke: '#ffffff',
                  strokeWidth: '4px',
                  paintOrder: 'stroke fill',
                }}
              >
                MAZE DASH
              </text>
              {/* Line 2 Foreground */}
              <text
                x="170"
                y="84"
                textAnchor="middle"
                fontSize="36"
                className="font-display font-black"
                style={{
                  fontWeight: 900,
                  letterSpacing: '0.06em',
                  fill: 'url(#cartoonTitleGradMobile)',
                  stroke: '#ffffff',
                  strokeWidth: '4px',
                  paintOrder: 'stroke fill',
                }}
              >
                3D
              </text>
            </svg>
          </div>

          {/* Desktop & Landscape 1-line title: generous viewBox width prevents any letter clipping */}
          <div className="hidden sm:block w-full max-w-[480px] md:max-w-[540px] mx-auto">
            <svg
              className="w-full h-auto max-h-20 sm:max-h-24 mx-auto overflow-visible filter drop-shadow-[0_8px_16px_rgba(245,158,11,0.45)]"
              viewBox="0 0 520 80"
              fill="none"
              aria-label="Maze Dash 3D"
            >
              <defs>
                <linearGradient id="cartoonTitleGradDesktop" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="45%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>
              </defs>
              {/* 3D Under-Shadow */}
              <text
                x="260"
                y="56"
                textAnchor="middle"
                fontSize="44"
                className="font-display font-black fill-amber-950"
                style={{ fontWeight: 900, letterSpacing: '0.04em' }}
              >
                MAZE DASH 3D
              </text>
              {/* Vibrant Cartoon Foreground */}
              <text
                x="260"
                y="50"
                textAnchor="middle"
                fontSize="44"
                className="font-display font-black"
                style={{
                  fontWeight: 900,
                  letterSpacing: '0.04em',
                  fill: 'url(#cartoonTitleGradDesktop)',
                  stroke: '#ffffff',
                  strokeWidth: '4px',
                  paintOrder: 'stroke fill',
                }}
              >
                MAZE DASH 3D
              </text>
            </svg>
          </div>

          {/* Character Tagline - Flex wrap prevents overflow on small screens */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-3 text-[11px] sm:text-xs font-black text-slate-800 bg-white/95 border-2 border-amber-300 rounded-full px-3 sm:px-4 py-1 shadow-sm mt-1 sm:mt-1.5 max-w-full">
            <span>🏃 Help Hero Dash</span>
            <span className="text-amber-500 hidden xs:inline">✦</span>
            <span>👾 Outsmart Grumble</span>
            <span className="text-amber-500 hidden xs:inline">✦</span>
            <span>⭐ Grab Star Power</span>
          </div>
        </div>

        {/* Difficulty Selection Card */}
        <div className="bg-white/95 border-3 sm:border-4 border-amber-400 rounded-2xl sm:rounded-3xl p-2.5 sm:p-3.5 mb-3 sm:mb-4 shadow-[0_6px_0_#d97706] sm:shadow-[0_8px_0_#d97706] flex flex-col gap-2 sm:gap-2.5 w-full max-w-md">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-amber-900 font-display">
              CHOOSE DIFFICULTY
            </span>
            <span className="text-[10px] sm:text-[11px] font-bold text-amber-700">
              {DIFFICULTY_PRESETS[difficulty].description}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
            {difficulties.map((diff) => {
              const cfg = DIFFICULTY_PRESETS[diff];
              const isSelected = difficulty === diff;
              const emoji = diff === 'easy' ? '🌱' : diff === 'normal' ? '🍊' : diff === 'hard' ? '⚡' : '🔥';
              return (
                <button
                  key={diff}
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onSelectDifficulty(diff);
                  }}
                  className={`py-1.5 sm:py-2 px-1 rounded-xl sm:rounded-2xl text-[11px] sm:text-xs md:text-sm font-black font-display transition-all flex flex-col items-center gap-0.5 cursor-pointer ${
                    isSelected
                      ? 'bg-amber-400 text-amber-950 border-3 border-amber-600 shadow-[0_3px_0_#b45309] sm:shadow-[0_4px_0_#b45309] -translate-y-0.5 scale-102'
                      : 'bg-amber-50 text-amber-800 border-2 border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  <span className="text-sm sm:text-base">{emoji}</span>
                  <span>{cfg.name}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Power-Up Legend */}
          <div className="grid grid-cols-2 gap-1.5 sm:gap-2 pt-1 border-t border-amber-100 text-[10px] sm:text-[11px] font-bold text-amber-900">
            <div className="flex items-center gap-1.5 bg-yellow-100/80 px-2 py-0.5 sm:py-1 rounded-xl">
              <Zap className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="truncate">⭐ Star: Stuns Rival</span>
            </div>
            <div className="flex items-center gap-1.5 bg-sky-100/80 px-2 py-0.5 sm:py-1 rounded-xl">
              <Ghost className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span className="truncate">👻 Berry: Frightens</span>
            </div>
          </div>
        </div>

        {/* Primary Start CTA 3D Bouncy Button */}
        <button
          type="button"
          onClick={() => {
            soundManager.resumeAudioContext();
            soundManager.playClick();
            onPlay();
          }}
          className="group relative px-8 sm:px-10 py-3 sm:py-3.5 bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 text-white rounded-2xl sm:rounded-3xl font-display font-black text-xl sm:text-2xl md:text-3xl tracking-wide shadow-[0_6px_0_#047857] sm:shadow-[0_8px_0_#047857] active:translate-y-1.5 active:shadow-[0_2px_0_#047857] transition-all flex items-center gap-2.5 sm:gap-3 border-3 border-emerald-200 cursor-pointer"
        >
          <Play className="w-6 h-6 sm:w-8 sm:h-8 fill-white group-hover:scale-115 transition-transform" />
          <span>PLAY NOW!</span>
        </button>

        <span className="text-[11px] sm:text-[12px] text-amber-950 font-bold mt-1.5 sm:mt-2 drop-shadow-sm">
          Press <kbd className="px-1.5 py-0.5 bg-white/90 rounded-md sm:rounded-lg border border-amber-300 font-bold text-amber-900">Space</kbd> or <kbd className="px-1.5 py-0.5 bg-white/90 rounded-md sm:rounded-lg border border-amber-300 font-bold text-amber-900">Enter</kbd> to Start
        </span>
      </div>

      {/* Control-Hint Footer Line */}
      <div className="flex justify-center pointer-events-auto">
        <div className="bg-white/90 border-2 border-amber-300 rounded-full px-5 py-1.5 text-xs font-bold text-amber-950 shadow-md">
          <span>Controls: </span>
          <span className="text-sky-700">WASD / Arrow Keys</span> ·{' '}
          <span className="text-amber-700">Space for Hint</span> ·{' '}
          <span className="text-rose-700">Esc to Pause</span>
        </div>
      </div>
    </div>
  );
};
