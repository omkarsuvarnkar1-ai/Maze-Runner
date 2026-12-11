import { useEffect, useRef, useState, useCallback } from 'react';
import { GameEngine } from './game/gameEngine';
import { Difficulty, Direction, GameState, PowerUpState } from './game/types';
import { HUD } from './components/HUD';
import { TitleScreen } from './components/TitleScreen';
import { HowToPlayModal } from './components/HowToPlayModal';
import { PauseModal } from './components/PauseModal';
import { WinModal } from './components/WinModal';
import { GameOverModal } from './components/GameOverModal';
import { MobileControls } from './components/MobileControls';
import { soundManager } from './game/audio';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  // React UI state
  const [gameState, setGameState] = useState<GameState>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [timeElapsed, setTimeElapsed] = useState<number>(0);
  const [headStartRemaining, setHeadStartRemaining] = useState<number>(0);
  const [hintActive, setHintActive] = useState<boolean>(false);
  const [hintCooldown, setHintCooldown] = useState<number>(0);
  const [distToExit, setDistToExit] = useState<number>(0);
  const [, setTotalDist] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(() => soundManager.getMuted());
  const [showEnemyRoute, setShowEnemyRoute] = useState<boolean>(true);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState<boolean>(false);

  // Fruit & Power-up state
  const [fruitsCollected, setFruitsCollected] = useState<number>(0);
  const [totalFruits, setTotalFruits] = useState<number>(0);
  const [powerUp, setPowerUp] = useState<PowerUpState>({ type: 'NONE', remaining: 0, maxDuration: 0 });
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  // Dynamic Level Win Sequence & Screen-Flash Effect
  const [screenFlash, setScreenFlash] = useState<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 50,
    y: 50,
  });
  const [isWinModalOpen, setIsWinModalOpen] = useState<boolean>(false);

  // Initialize Three.js Game Engine once on mount
  useEffect(() => {
    if (!canvasMountRef.current) return;

    const engine = new GameEngine(canvasMountRef.current, {
      onStateChange: (state) => {
        setGameState(state);
      },
      onTimeUpdate: (t) => {
        setTimeElapsed(t);
      },
      onHeadStartUpdate: (rem) => {
        setHeadStartRemaining(rem);
      },
      onHintUpdate: (active, cooldown) => {
        setHintActive(active);
        setHintCooldown(cooldown);
      },
      onStatsUpdate: (dExit, tDist, fCol, fTot) => {
        setDistToExit(dExit);
        setTotalDist(tDist);
        setFruitsCollected(fCol);
        setTotalFruits(fTot);
      },
      onPowerUpUpdate: (pUp, toast) => {
        setPowerUp({ ...pUp });
        if (toast) {
          setToastMessage(toast);
          if (toastTimeoutRef.current !== null) {
            clearTimeout(toastTimeoutRef.current);
          }
          toastTimeoutRef.current = window.setTimeout(() => {
            setToastMessage(null);
          }, 2400);
        }
      },
      onScreenFlash: (origin) => {
        setScreenFlash({ active: true, x: origin.x * 100, y: origin.y * 100 });
        window.requestAnimationFrame(() => {
          window.setTimeout(() => {
            setScreenFlash((prev) => ({ ...prev, active: false }));
          }, 45);
        });
      },
    });

    engineRef.current = engine;

    return () => {
      if (toastTimeoutRef.current !== null) {
        clearTimeout(toastTimeoutRef.current);
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Guarantee AudioContext resumes on any user interaction (desktop clicks, mobile touches, keys)
  useEffect(() => {
    const unlockAudio = () => {
      soundManager.resumeAudioContext();
    };
    window.addEventListener('click', unlockAudio, { passive: true });
    window.addEventListener('touchstart', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio, { passive: true });
    return () => {
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  // Sync difficulty selection
  const handleSelectDifficulty = useCallback((diff: Difficulty) => {
    setDifficulty(diff);
    if (engineRef.current) {
      engineRef.current.setDifficulty(diff);
    }
  }, []);

  const handleStartGame = useCallback(() => {
    soundManager.resumeAudioContext();
    if (engineRef.current) {
      engineRef.current.startGame();
    }
  }, []);

  const handleRestart = useCallback(() => {
    soundManager.resumeAudioContext();
    if (engineRef.current) {
      engineRef.current.restartGame();
    }
  }, []);

  const handlePause = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.pauseGame();
    }
  }, []);

  const handleResume = useCallback(() => {
    soundManager.resumeAudioContext();
    if (engineRef.current) {
      engineRef.current.resumeGame();
    }
  }, []);

  const handleHome = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.goToTitle();
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundManager.toggleMute();
    setIsMuted(nextMuted);
  }, []);

  const handleToggleEnemyRoute = useCallback(() => {
    setShowEnemyRoute((prev) => {
      const next = !prev;
      if (engineRef.current) {
        engineRef.current.setShowEnemyRoute(next);
      }
      return next;
    });
  }, []);

  const handleHint = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.triggerHint();
    }
  }, []);

  const handleMobileDirection = useCallback((dir: Direction) => {
    if (engineRef.current) {
      engineRef.current.setDirectionInput(dir);
    }
  }, []);

  // Touch swipe gesture controls on mobile/touch screens
  useEffect(() => {
    let touchStartX = 0;
    let touchStartY = 0;
    let isSwiping = false;

    const handleTouchStart = (e: TouchEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('button, [role="button"]')) return;

      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        isSwiping = true;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isSwiping || e.touches.length !== 1 || gameState !== 'PLAYING') return;
      const dx = e.touches[0].clientX - touchStartX;
      const dy = e.touches[0].clientY - touchStartY;
      const threshold = 18;

      if (Math.hypot(dx, dy) >= threshold) {
        let dir: Direction = 'NONE';
        if (Math.abs(dx) > Math.abs(dy)) {
          dir = dx > 0 ? 'RIGHT' : 'LEFT';
        } else {
          dir = dy > 0 ? 'DOWN' : 'UP';
        }
        if (engineRef.current) {
          soundManager.playClick();
          engineRef.current.setDirectionInput(dir);
        }
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    };

    const handleTouchEnd = () => {
      isSwiping = false;
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [gameState]);

  // Delayed display of WinModal to allow the dynamic Level Win sequence (localized confetti & screen-flash)
  // to be fully visible and celebrated in the 3D scene before the modal backdrop dims the viewport
  useEffect(() => {
    if (gameState === 'WIN') {
      setIsWinModalOpen(false);
      const timer = window.setTimeout(() => {
        setIsWinModalOpen(true);
      }, 1400);
      return () => clearTimeout(timer);
    } else {
      setIsWinModalOpen(false);
    }
  }, [gameState]);

  return (
    <div className="relative w-full h-full overflow-hidden select-none touch-none bg-slate-950">
      {/* 1. Isolated WebGL 3D Canvas Container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full z-0 cursor-grab active:cursor-grabbing"
      />

      {/* 2. Title Screen */}
      {gameState === 'TITLE' && (
        <TitleScreen
          onPlay={handleStartGame}
          onHowToPlay={() => setIsHowToPlayOpen(true)}
          difficulty={difficulty}
          onSelectDifficulty={handleSelectDifficulty}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* 3. Gameplay Screen HUD */}
      {gameState === 'PLAYING' && (
        <>
          <HUD
            engine={engineRef.current}
            timeElapsed={timeElapsed}
            headStartRemaining={headStartRemaining}
            hintActive={hintActive}
            hintCooldown={hintCooldown}
            distToExit={distToExit}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onPause={handlePause}
            onHint={handleHint}
            showEnemyRoute={showEnemyRoute}
            onToggleEnemyRoute={handleToggleEnemyRoute}
            difficulty={difficulty}
            fruitsCollected={fruitsCollected}
            totalFruits={totalFruits}
            powerUp={powerUp}
            toastMessage={toastMessage}
          />

          {/* On-screen touch D-Pad and controls for mobile devices */}
          <MobileControls
            onDirectionChange={handleMobileDirection}
            onHintClick={handleHint}
            hintCooldown={hintCooldown}
            hintActive={hintActive}
          />
        </>
      )}

      {/* 4. Pause Screen Modal */}
      <PauseModal
        isOpen={gameState === 'PAUSED'}
        onResume={handleResume}
        onRestart={handleRestart}
        onHome={handleHome}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
      />

      {/* 5. Win Screen Modal */}
      <WinModal
        isOpen={gameState === 'WIN'}
        completionTime={timeElapsed}
        difficulty={difficulty}
        fruitsCollected={fruitsCollected}
        totalFruits={totalFruits}
        onPlayAgain={handleRestart}
        onHome={handleHome}
      />

      {/* 6. Game Over Screen Modal */}
      <GameOverModal
        isOpen={gameState === 'GAMEOVER'}
        timeSurvived={timeElapsed}
        distanceToExit={distToExit}
        onTryAgain={handleRestart}
        onHome={handleHome}
      />

      {/* 7. How to Play Modal */}
      <HowToPlayModal
        isOpen={isHowToPlayOpen}
        onClose={() => setIsHowToPlayOpen(false)}
      />
    </div>
  );
}
