import {
  Difficulty,
  DIFFICULTY_PRESETS,
  Direction,
  GameState,
  MazeData,
  Point,
  PowerUpState,
} from './types';
import { generateMaze } from './mazeGen';
import { findPathAStar, findShortestPathBFS } from './pathfinding';
import { MazeThreeScene } from './threeScene';
import { soundManager } from './audio';
import confetti from 'canvas-confetti';

export interface GameEngineCallbacks {
  onStateChange: (state: GameState) => void;
  onTimeUpdate: (time: number) => void;
  onHeadStartUpdate: (remaining: number) => void;
  onHintUpdate: (active: boolean, cooldownRemaining: number) => void;
  onStatsUpdate: (distToExit: number, totalDist: number, fruitsCollected: number, totalFruits: number) => void;
  onPowerUpUpdate: (powerUp: PowerUpState, toastMessage?: string) => void;
  onScreenFlash?: (screenOrigin: { x: number; y: number }) => void;
  onLevelWinSequence?: (screenOrigin: { x: number; y: number }) => void;
}

export class GameEngine {
  public threeScene: MazeThreeScene;
  public difficulty: Difficulty = 'normal';
  public gameState: GameState = 'TITLE';
  public mazeData: MazeData | null = null;
  private isWinTriggered: boolean = false;

  // Player state
  public player = {
    x: 1.5,
    z: 1.5,
    rotation: 0,
    targetRotation: 0,
    isMoving: false,
    currentDir: 'NONE' as Direction,
    bufferedDir: 'NONE' as Direction,
  };

  // Enemy state
  public enemy = {
    x: 1.5,
    z: 1.5,
    rotation: 0,
    targetRotation: 0,
    isMoving: false,
    isSleeping: true,
    path: [] as Point[],
    pathIndex: 0,
    recalcTimer: 0,
  };

  // Head start & Timers
  public headStartTimer: number = 0;
  public gameTimer: number = 0;

  // Hint state
  public hintActive: boolean = false;
  public hintTimer: number = 0;
  public hintCooldownTimer: number = 0;
  public currentBFSPath: Point[] = [];

  // Route display toggle
  public showEnemyRoute: boolean = true;

  // Fruit & Power-up state
  public fruitsCollected: number = 0;
  public totalFruits: number = 0;
  public powerUpState: PowerUpState = {
    type: 'NONE',
    remaining: 0,
    maxDuration: 0,
  };

  // Input state
  private keyStack: string[] = [];

  // Monster proximity roar & alert tracking
  private monsterRoarCooldown: number = 0;
  private monsterInProximityZone: boolean = false;
  private readonly PROXIMITY_ROAR_DISTANCE: number = 4.2;
  private readonly PROXIMITY_RESET_DISTANCE: number = 5.6;

  // Screen shake & collision cooldowns
  private wallCollisionCooldown: number = 0;
  private wasMovingLastFrame: boolean = false;

  // Animation frame loop
  private animFrameId: number | null = null;
  private lastTimestamp: number = 0;

  // Callbacks
  private callbacks: GameEngineCallbacks;

  constructor(container: HTMLElement, callbacks: GameEngineCallbacks) {
    this.callbacks = callbacks;
    this.threeScene = new MazeThreeScene(container);

    // Initial setup with normal difficulty for Title background
    this.initMaze('normal');
    this.startLoop();

    this.bindEvents();
  }

  public setDifficulty(diff: Difficulty) {
    this.difficulty = diff;
    if (this.gameState === 'TITLE') {
      this.initMaze(diff);
    }
  }

  public initMaze(difficulty: Difficulty) {
    this.difficulty = difficulty;
    this.mazeData = generateMaze(difficulty);
    this.threeScene.buildMaze(this.mazeData);

    const config = DIFFICULTY_PRESETS[difficulty];

    // Reset player
    this.player.x = this.mazeData.start.x + 0.5;
    this.player.z = this.mazeData.start.z + 0.5;
    this.player.rotation = 0;
    this.player.targetRotation = 0;
    this.player.isMoving = false;
    this.player.currentDir = 'NONE';
    this.player.bufferedDir = 'NONE';
    this.keyStack = [];

    // Reset enemy
    this.enemy.x = this.mazeData.enemyStart.x + 0.5;
    this.enemy.z = this.mazeData.enemyStart.z + 0.5;
    this.enemy.rotation = Math.PI;
    this.enemy.targetRotation = Math.PI;
    this.enemy.isMoving = false;
    this.enemy.isSleeping = true;
    this.enemy.path = [];
    this.enemy.pathIndex = 0;
    this.enemy.recalcTimer = 0;

    // Reset timers
    this.headStartTimer = config.headStartSeconds;
    this.gameTimer = 0;
    this.hintActive = false;
    this.hintTimer = 0;
    this.hintCooldownTimer = 0;

    // Reset monster proximity roar state
    this.monsterRoarCooldown = 0;
    this.monsterInProximityZone = false;

    // Recalculate BFS path
    this.recalculateBFSPath();
    this.threeScene.updateHintPath(this.currentBFSPath, false);
    this.threeScene.updateEnemyPath([], false);

    // Reset fruits, power-ups, and win state
    this.isWinTriggered = false;
    this.fruitsCollected = 0;
    this.totalFruits = this.mazeData.fruits.length;
    this.powerUpState = { type: 'NONE', remaining: 0, maxDuration: 0 };

    this.callbacks.onTimeUpdate(0);
    this.callbacks.onHeadStartUpdate(this.headStartTimer);
    this.callbacks.onHintUpdate(false, 0);
    this.callbacks.onPowerUpUpdate(this.powerUpState);
    this.updateStats();
  }

  public startGame() {
    soundManager.resumeAudioContext();
    this.initMaze(this.difficulty);
    this.setGameState('PLAYING');
    soundManager.startBGM();
    soundManager.playClick();
  }

  public restartGame() {
    soundManager.resumeAudioContext();
    this.initMaze(this.difficulty);
    this.setGameState('PLAYING');
    soundManager.startBGM();
  }

  public pauseGame() {
    if (this.gameState === 'PLAYING') {
      this.setGameState('PAUSED');
      soundManager.playClick();
    }
  }

  public resumeGame() {
    if (this.gameState === 'PAUSED') {
      soundManager.resumeAudioContext();
      this.setGameState('PLAYING');
      this.lastTimestamp = performance.now();
      soundManager.playClick();
    }
  }

  public goToTitle() {
    this.setGameState('TITLE');
    this.initMaze(this.difficulty);
    soundManager.stopBGM();
    soundManager.playClick();
  }

  public setGameState(state: GameState) {
    this.gameState = state;
    this.callbacks.onStateChange(state);
  }

  public setShowEnemyRoute(show: boolean) {
    this.showEnemyRoute = show;
    if (!show) {
      this.threeScene.updateEnemyPath([], false);
    } else if (this.enemy.path.length > 0) {
      this.threeScene.updateEnemyPath(this.enemy.path.slice(this.enemy.pathIndex), true);
    }
  }

  public triggerHint() {
    if (this.hintActive || this.hintCooldownTimer > 0 || this.gameState !== 'PLAYING') {
      return;
    }

    const config = DIFFICULTY_PRESETS[this.difficulty];
    this.hintActive = true;
    this.hintTimer = config.hintDuration;
    this.hintCooldownTimer = config.hintDuration + 7; // Cooldown buffer

    this.recalculateBFSPath();
    this.threeScene.updateHintPath(this.currentBFSPath, true);
    soundManager.playHint();
    this.callbacks.onHintUpdate(true, this.hintCooldownTimer);
  }

  // --- INPUT HANDLING ---

  public setDirectionInput(dir: Direction) {
    this.player.bufferedDir = dir;
  }

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    // Prevent default scroll keys
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault();
    }

    if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
      if (this.gameState === 'PLAYING') {
        this.pauseGame();
      } else if (this.gameState === 'PAUSED') {
        this.resumeGame();
      }
      return;
    }

    if (e.key === ' ' || e.key.toLowerCase() === 'h') {
      if (this.gameState === 'PLAYING') {
        this.triggerHint();
      } else if (this.gameState === 'TITLE') {
        this.startGame();
      }
      return;
    }

    if (e.key === 'Enter') {
      if (this.gameState === 'TITLE') {
        this.startGame();
      } else if (this.gameState === 'WIN' || this.gameState === 'GAMEOVER') {
        this.restartGame();
      }
      return;
    }

    const code = e.code;
    const isDirKey = [
      'KeyW', 'ArrowUp',
      'KeyS', 'ArrowDown',
      'KeyA', 'ArrowLeft',
      'KeyD', 'ArrowRight'
    ].includes(code);

    if (isDirKey) {
      const idx = this.keyStack.indexOf(code);
      if (idx !== -1) {
        this.keyStack.splice(idx, 1);
      }
      this.keyStack.push(code);
      this.updateDirectionFromKeyStack();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const idx = this.keyStack.indexOf(e.code);
    if (idx !== -1) {
      this.keyStack.splice(idx, 1);
      this.updateDirectionFromKeyStack();
    }
  };

  private onBlur = () => {
    this.keyStack = [];
    this.player.bufferedDir = 'NONE';
  };

  private updateDirectionFromKeyStack() {
    if (this.keyStack.length === 0) {
      this.player.bufferedDir = 'NONE';
      return;
    }
    const latest = this.keyStack[this.keyStack.length - 1];
    if (latest === 'KeyW' || latest === 'ArrowUp') {
      this.player.bufferedDir = 'UP';
    } else if (latest === 'KeyS' || latest === 'ArrowDown') {
      this.player.bufferedDir = 'DOWN';
    } else if (latest === 'KeyA' || latest === 'ArrowLeft') {
      this.player.bufferedDir = 'LEFT';
    } else if (latest === 'KeyD' || latest === 'ArrowRight') {
      this.player.bufferedDir = 'RIGHT';
    } else {
      this.player.bufferedDir = 'NONE';
    }
  }

  // --- GAME LOOP ---

  private startLoop() {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(rawDt, 0.05); // Clamp dt to prevent tunneling

      this.update(dt);

      this.animFrameId = requestAnimationFrame(tick);
    };
    this.animFrameId = requestAnimationFrame(tick);
  }

  private update(dt: number) {
    if (!this.mazeData) return;

    if (this.gameState === 'PLAYING') {
      this.gameTimer += dt;
      this.callbacks.onTimeUpdate(this.gameTimer);

      // 1. Head start countdown
      if (this.headStartTimer > 0) {
        this.headStartTimer -= dt;
        if (this.headStartTimer <= 0) {
          this.headStartTimer = 0;
          this.enemy.isSleeping = false;
          soundManager.playMonsterAlert();
          this.threeScene.triggerCameraShake(0.3);
        }
        this.callbacks.onHeadStartUpdate(this.headStartTimer);
      }

      // 2. Power-up timers
      if (this.powerUpState.remaining > 0) {
        this.powerUpState.remaining -= dt;
        if (this.powerUpState.remaining <= 0) {
          this.powerUpState.type = 'NONE';
          this.powerUpState.remaining = 0;
          this.callbacks.onPowerUpUpdate(this.powerUpState, 'Power-up wore off!');
        } else {
          this.callbacks.onPowerUpUpdate(this.powerUpState);
        }
      }

      // 3. Hint timers
      if (this.hintActive) {
        this.hintTimer -= dt;
        if (this.hintTimer <= 0) {
          this.hintActive = false;
          this.threeScene.updateHintPath([], false);
        }
      }

      if (this.hintCooldownTimer > 0) {
        this.hintCooldownTimer -= dt;
        if (this.hintCooldownTimer <= 0) {
          this.hintCooldownTimer = 0;
        }
        this.callbacks.onHintUpdate(this.hintActive, this.hintCooldownTimer);
      }

      // 4. Player Movement & Corridor Steering
      this.updatePlayerMovement(dt);

      // 5. Fruit Collection Detection
      for (const fruit of this.mazeData.fruits) {
        if (!fruit.collected) {
          const fDist = Math.hypot(this.player.x - (fruit.x + 0.5), this.player.z - (fruit.z + 0.5));
          if (fDist < 0.56) {
            fruit.collected = true;
            this.fruitsCollected++;
            this.threeScene.collectFruit(fruit.id);

            if (fruit.isPowerUp) {
              if (fruit.type === 'stun_star') {
                soundManager.playPowerUpStun();
                const duration = this.difficulty === 'nightmare' ? 4.5 : 6.0;
                this.powerUpState = {
                  type: 'STUN',
                  remaining: duration,
                  maxDuration: duration,
                };
                this.callbacks.onPowerUpUpdate(this.powerUpState, '⚡ Monster Stunned!');
              } else if (fruit.type === 'frighten_berry') {
                soundManager.playPowerUpFrighten();
                const duration = this.difficulty === 'nightmare' ? 5.5 : 7.5;
                this.powerUpState = {
                  type: 'FRIGHTEN',
                  remaining: duration,
                  maxDuration: duration,
                };
                this.callbacks.onPowerUpUpdate(this.powerUpState, '👻 Monster Frightened! Touch to Banish!');
              }
            } else {
              soundManager.playFruitCollect();
            }

            this.updateStats();
          }
        }
      }

      // 6. Enemy Movement & Power-up reaction
      const distToMonster = Math.hypot(this.player.x - this.enemy.x, this.player.z - this.enemy.z);

      if (!this.enemy.isSleeping) {
        if (this.powerUpState.type === 'STUN') {
          // Monster is frozen completely in place!
          this.enemy.isMoving = false;
        } else if (this.powerUpState.type === 'FRIGHTEN') {
          // Monster flees away from player!
          this.updateEnemyFrightenedMovement(dt);

          // If player touches frightened monster: Banish!
          if (distToMonster < 0.74) {
            soundManager.playMonsterBanish();
            try {
              confetti({ particleCount: 50, spread: 70, origin: { y: 0.5 } });
            } catch {
              // Confetti fallback
            }
            // Send monster back to start and put to sleep to recover
            this.enemy.x = this.mazeData.enemyStart.x + 0.5;
            this.enemy.z = this.mazeData.enemyStart.z + 0.5;
            this.enemy.path = [];
            this.enemy.isSleeping = true;
            this.headStartTimer = 3.5;
            this.powerUpState = { type: 'NONE', remaining: 0, maxDuration: 0 };
            this.callbacks.onPowerUpUpdate(this.powerUpState, '💥 Monster Banished to Lair! +500 PTS');
            this.threeScene.triggerCameraShake(0.35);
          }
        } else {
          // Normal A* chase
          this.updateEnemyMovement(dt);
        }
      }

      // Monster roar cooldown countdown
      if (this.monsterRoarCooldown > 0) {
        this.monsterRoarCooldown -= dt;
      }

      // 7. Sound tension, Alert & Proximity Roar check
      const isMonsterHunting = !this.enemy.isSleeping && this.powerUpState.type === 'NONE';
      soundManager.setTension(isMonsterHunting && distToMonster < 4.8);

      if (isMonsterHunting) {
        // Deep heartbeat thuds when inside close danger zone
        if (distToMonster < 3.2 && Math.random() < dt * 2.2) {
          soundManager.playMonsterClose();
        }

        // Proximity Roar Trigger: fires when monster approaches within reachable coordinate distance
        if (distToMonster <= this.PROXIMITY_ROAR_DISTANCE) {
          if (!this.monsterInProximityZone) {
            // Monster has crossed into close proximity!
            this.monsterInProximityZone = true;
            if (this.monsterRoarCooldown <= 0) {
              soundManager.playMonsterRoar();
              this.monsterRoarCooldown = 4.5; // Brief cooldown so sound does not repeat constantly
              this.threeScene.triggerCameraShake(0.22, {
                x: this.enemy.x,
                y: 0.5,
                z: this.enemy.z,
              });
            }
          } else {
            // Monster stays continuously close to player: re-trigger after cooldown expires
            if (this.monsterRoarCooldown <= 0) {
              soundManager.playMonsterRoar();
              this.monsterRoarCooldown = 5.0;
            }
          }
        } else if (distToMonster >= this.PROXIMITY_RESET_DISTANCE) {
          // Monster left the proximity zone: reset so re-approaching triggers immediately!
          this.monsterInProximityZone = false;
        }
      } else {
        this.monsterInProximityZone = false;
      }

      // 8. Check Win Condition
      const distToExit = Math.hypot(
        this.player.x - (this.mazeData.exit.x + 0.5),
        this.player.z - (this.mazeData.exit.z + 0.5)
      );

      if (distToExit < 0.65) {
        this.handleWin();
      }

      // 9. Check Caught / Loss Condition (Prevent monster from catching player while stunned or frightened!)
      if (
        this.powerUpState.type === 'NONE' &&
        !this.enemy.isSleeping &&
        distToMonster < 0.68
      ) {
        this.handleCaught();
      }

      this.updateStats();
    }

    // Smooth rotation dampening for runner
    this.player.rotation = this.dampAngle(this.player.rotation, this.player.targetRotation, 14, dt);
    this.enemy.rotation = this.dampAngle(this.enemy.rotation, this.enemy.targetRotation, 10, dt);

    // 10. Render Three.js scene with active power-up visual state
    this.threeScene.render(
      dt,
      {
        x: this.player.x,
        z: this.player.z,
        rotation: this.player.rotation,
        isMoving: this.player.isMoving,
      },
      {
        x: this.enemy.x,
        z: this.enemy.z,
        rotation: this.enemy.rotation,
        isMoving: this.enemy.isMoving,
        isSleeping: this.enemy.isSleeping,
      },
      this.gameState,
      this.powerUpState.type
    );
  }

  // --- PLAYER GRID-AWARE CORRIDOR MOVEMENT ---

  private isWalkable(x: number, z: number): boolean {
    if (!this.mazeData) return false;
    const { grid, width, height } = this.mazeData;
    if (x < 0 || x >= width || z < 0 || z >= height) return false;
    return grid[z][x] === 1;
  }

  private isOppositeDirection(d1: Direction, d2: Direction): boolean {
    return (
      (d1 === 'UP' && d2 === 'DOWN') ||
      (d1 === 'DOWN' && d2 === 'UP') ||
      (d1 === 'LEFT' && d2 === 'RIGHT') ||
      (d1 === 'RIGHT' && d2 === 'LEFT')
    );
  }

  private getDirectionRotation(dir: Direction): number {
    switch (dir) {
      case 'UP':
        return Math.PI;
      case 'DOWN':
        return 0;
      case 'LEFT':
        return -Math.PI / 2;
      case 'RIGHT':
        return Math.PI / 2;
      default:
        return 0;
    }
  }

  private updatePlayerMovement(dt: number) {
    if (!this.mazeData) return;

    if (this.wallCollisionCooldown > 0) {
      this.wallCollisionCooldown -= dt;
    }

    const config = DIFFICULTY_PRESETS[this.difficulty];
    const speed = config.playerSpeed;
    const step = speed * dt;

    let { currentDir, bufferedDir } = this.player;

    // Current integer grid cell and exact corridor centers
    const curCellX = Math.floor(this.player.x);
    const curCellZ = Math.floor(this.player.z);
    const curCenterX = curCellX + 0.5;
    const curCenterZ = curCellZ + 0.5;

    // 1. Instant 180-degree reversal if requested (smooth turnaround within same corridor)
    if (
      bufferedDir !== 'NONE' &&
      currentDir !== 'NONE' &&
      this.isOppositeDirection(bufferedDir, currentDir)
    ) {
      this.player.currentDir = bufferedDir;
      currentDir = bufferedDir;
      this.player.targetRotation = this.getDirectionRotation(currentDir);
    }

    // 2. If stopped, start moving if bufferedDir leads to a walkable cell
    if (currentDir === 'NONE') {
      // Ensure player is cleanly centered on both axes when stationary
      this.player.x = curCenterX;
      this.player.z = curCenterZ;

      if (bufferedDir !== 'NONE') {
        const nextX =
          curCellX + (bufferedDir === 'RIGHT' ? 1 : bufferedDir === 'LEFT' ? -1 : 0);
        const nextZ =
          curCellZ + (bufferedDir === 'DOWN' ? 1 : bufferedDir === 'UP' ? -1 : 0);

        if (this.isWalkable(nextX, nextZ)) {
          this.player.currentDir = bufferedDir;
          currentDir = bufferedDir;
          this.player.targetRotation = this.getDirectionRotation(currentDir);
          this.player.isMoving = true;
        } else {
          this.player.isMoving = false;
          return;
        }
      } else {
        this.player.isMoving = false;
        return;
      }
    }

    // 3. Movement along active axis (Horizontal: LEFT / RIGHT; Vertical: UP / DOWN)
    const isHorizontal = currentDir === 'LEFT' || currentDir === 'RIGHT';

    if (isHorizontal) {
      // Lock orthogonal axis strictly to corridor center: zero drift, cannot enter side walls!
      this.player.z = curCenterZ;

      const sign = currentDir === 'RIGHT' ? 1 : -1;
      const turnRequested = bufferedDir === 'UP' || bufferedDir === 'DOWN';

      // Check if player can turn at current cell or upcoming cell
      if (turnRequested) {
        const turnSign = bufferedDir === 'DOWN' ? 1 : -1;
        const canTurnCur = this.isWalkable(curCellX, curCellZ + turnSign);
        const canTurnNext = this.isWalkable(curCellX + sign, curCellZ + turnSign);

        const distToCurCenter = (curCenterX - this.player.x) * sign;

        if (distToCurCenter > 0) {
          // Approaching current cell center
          if (canTurnCur) {
            if (step >= distToCurCenter) {
              // Reached junction center this frame! Transition cleanly to vertical corridor
              this.player.x = curCenterX;
              const remaining = step - distToCurCenter;
              this.player.currentDir = bufferedDir;
              this.player.targetRotation = this.getDirectionRotation(bufferedDir);
              this.player.z += turnSign * remaining;
              this.player.isMoving = true;
              this.onPlayerStep(dt);
              return;
            } else {
              this.player.x += sign * step;
              this.player.isMoving = true;
              this.onPlayerStep(dt);
              return;
            }
          } else {
            // Cannot turn at current cell. Check if wall ahead
            const wallAhead = !this.isWalkable(curCellX + sign, curCellZ);
            if (wallAhead) {
              if (step >= distToCurCenter) {
                this.player.x = curCenterX;
                this.player.currentDir = 'NONE';
                this.player.isMoving = false;
              } else {
                this.player.x += sign * step;
                this.player.isMoving = true;
                this.onPlayerStep(dt);
              }
              return;
            }
          }
        } else {
          // At or past current cell center, moving towards next cell
          if (canTurnCur && Math.abs(this.player.x - curCenterX) < 0.22) {
            this.player.x = curCenterX;
            this.player.currentDir = bufferedDir;
            this.player.targetRotation = this.getDirectionRotation(bufferedDir);
            this.player.z += turnSign * step;
            this.player.isMoving = true;
            this.onPlayerStep(dt);
            return;
          }

          if (canTurnNext) {
            const nextCenterX = curCenterX + sign * 1.0;
            const distToNext = (nextCenterX - this.player.x) * sign;
            if (distToNext > 0) {
              if (step >= distToNext) {
                this.player.x = nextCenterX;
                const remaining = step - distToNext;
                this.player.currentDir = bufferedDir;
                this.player.targetRotation = this.getDirectionRotation(bufferedDir);
                this.player.z += turnSign * remaining;
                this.player.isMoving = true;
                this.onPlayerStep(dt);
                return;
              } else {
                this.player.x += sign * step;
                this.player.isMoving = true;
                this.onPlayerStep(dt);
                return;
              }
            }
          }
        }
      }

      // No turn executed; continue in currentDir
      const wallAhead = !this.isWalkable(curCellX + sign, curCellZ);

      if (!wallAhead) {
        if (bufferedDir === 'NONE') {
          // Input released: complete smoothly to next cell center!
          let targetCenter = curCenterX;
          if ((this.player.x - curCenterX) * sign > 0.05) {
            targetCenter = curCenterX + sign * 1.0;
          }
          const distToStop = (targetCenter - this.player.x) * sign;
          if (distToStop <= 0 || step >= distToStop) {
            this.player.x = targetCenter;
            this.player.currentDir = 'NONE';
            this.player.isMoving = false;
          } else {
            this.player.x += sign * step;
            this.player.isMoving = true;
            this.onPlayerStep(dt);
          }
        } else {
          // User holding direction: run forward continuously
          this.player.x += sign * step;
          this.player.isMoving = true;
          this.onPlayerStep(dt);
        }
      } else {
        // Wall directly ahead! Stop cleanly at curCenterX corridor boundary
        const distToBoundary = (curCenterX - this.player.x) * sign;
        if (distToBoundary <= 0 || step >= distToBoundary) {
          this.player.x = curCenterX;
          this.player.currentDir = 'NONE';
          this.player.isMoving = false;
        } else {
          this.player.x += sign * step;
          this.player.isMoving = true;
          this.onPlayerStep(dt);
        }
      }
    } else {
      // Vertical movement (UP / DOWN)
      // Lock orthogonal axis strictly to corridor center: zero drift, cannot enter side walls!
      this.player.x = curCenterX;

      const sign = currentDir === 'DOWN' ? 1 : -1;
      const turnRequested = bufferedDir === 'LEFT' || bufferedDir === 'RIGHT';

      // Check if player can turn at current cell or upcoming cell
      if (turnRequested) {
        const turnSign = bufferedDir === 'RIGHT' ? 1 : -1;
        const canTurnCur = this.isWalkable(curCellX + turnSign, curCellZ);
        const canTurnNext = this.isWalkable(curCellX + turnSign, curCellZ + sign);

        const distToCurCenter = (curCenterZ - this.player.z) * sign;

        if (distToCurCenter > 0) {
          // Approaching current cell center
          if (canTurnCur) {
            if (step >= distToCurCenter) {
              // Reached junction center this frame! Transition to horizontal corridor
              this.player.z = curCenterZ;
              const remaining = step - distToCurCenter;
              this.player.currentDir = bufferedDir;
              this.player.targetRotation = this.getDirectionRotation(bufferedDir);
              this.player.x += turnSign * remaining;
              this.player.isMoving = true;
              this.onPlayerStep(dt);
              return;
            } else {
              this.player.z += sign * step;
              this.player.isMoving = true;
              this.onPlayerStep(dt);
              return;
            }
          } else {
            // Cannot turn at current cell. Check if wall ahead
            const wallAhead = !this.isWalkable(curCellX, curCellZ + sign);
            if (wallAhead) {
              if (step >= distToCurCenter) {
                this.player.z = curCenterZ;
                this.player.currentDir = 'NONE';
                this.player.isMoving = false;
              } else {
                this.player.z += sign * step;
                this.player.isMoving = true;
                this.onPlayerStep(dt);
              }
              return;
            }
          }
        } else {
          // At or past current cell center, moving towards next cell
          if (canTurnCur && Math.abs(this.player.z - curCenterZ) < 0.22) {
            this.player.z = curCenterZ;
            this.player.currentDir = bufferedDir;
            this.player.targetRotation = this.getDirectionRotation(bufferedDir);
            this.player.x += turnSign * step;
            this.player.isMoving = true;
            this.onPlayerStep(dt);
            return;
          }

          if (canTurnNext) {
            const nextCenterZ = curCenterZ + sign * 1.0;
            const distToNext = (nextCenterZ - this.player.z) * sign;
            if (distToNext > 0) {
              if (step >= distToNext) {
                this.player.z = nextCenterZ;
                const remaining = step - distToNext;
                this.player.currentDir = bufferedDir;
                this.player.targetRotation = this.getDirectionRotation(bufferedDir);
                this.player.x += turnSign * remaining;
                this.player.isMoving = true;
                this.onPlayerStep(dt);
                return;
              } else {
                this.player.z += sign * step;
                this.player.isMoving = true;
                this.onPlayerStep(dt);
                return;
              }
            }
          }
        }
      }

      // No turn executed; continue in currentDir
      const wallAhead = !this.isWalkable(curCellX, curCellZ + sign);

      if (!wallAhead) {
        if (bufferedDir === 'NONE') {
          // Input released: complete smoothly to next cell center!
          let targetCenter = curCenterZ;
          if ((this.player.z - curCenterZ) * sign > 0.05) {
            targetCenter = curCenterZ + sign * 1.0;
          }
          const distToStop = (targetCenter - this.player.z) * sign;
          if (distToStop <= 0 || step >= distToStop) {
            this.player.z = targetCenter;
            this.player.currentDir = 'NONE';
            this.player.isMoving = false;
          } else {
            this.player.z += sign * step;
            this.player.isMoving = true;
            this.onPlayerStep(dt);
          }
        } else {
          // User holding direction: run forward continuously
          this.player.z += sign * step;
          this.player.isMoving = true;
          this.onPlayerStep(dt);
        }
      } else {
        // Wall directly ahead! Stop cleanly at curCenterZ corridor boundary
        const distToBoundary = (curCenterZ - this.player.z) * sign;
        if (distToBoundary <= 0 || step >= distToBoundary) {
          this.player.z = curCenterZ;
          this.player.currentDir = 'NONE';
          this.player.isMoving = false;
        } else {
          this.player.z += sign * step;
          this.player.isMoving = true;
          this.onPlayerStep(dt);
        }
      }
    }
  }

  private onPlayerStep(dt: number) {
    // Footstep sound periodically
    if (Math.random() < dt * 6.5) {
      soundManager.playStep();
    }

    // If hint is active, update path to match current tile
    if (this.hintActive && Math.random() < dt * 4) {
      this.recalculateBFSPath();
      this.threeScene.updateHintPath(this.currentBFSPath, true);
    }
  }

  private checkWallCollision(x: number, z: number, radius: number): boolean {
    if (!this.mazeData) return true;
    const { grid, width, height } = this.mazeData;

    // Check surrounding tile bounds
    const minTileX = Math.max(0, Math.floor(x - radius));
    const maxTileX = Math.min(width - 1, Math.floor(x + radius));
    const minTileZ = Math.max(0, Math.floor(z - radius));
    const maxTileZ = Math.min(height - 1, Math.floor(z + radius));

    for (let tz = minTileZ; tz <= maxTileZ; tz++) {
      for (let tx = minTileX; tx <= maxTileX; tx++) {
        if (grid[tz][tx] === 0) {
          // Wall is an AABB from tx to tx + 1 and tz to tz + 1
          const closestX = Math.max(tx, Math.min(x, tx + 1));
          const closestZ = Math.max(tz, Math.min(z, tz + 1));
          const distSq = (x - closestX) ** 2 + (z - closestZ) ** 2;
          if (distSq < radius * radius) {
            return true;
          }
        }
      }
    }
    return false;
  }

  // --- ENEMY A* MOVEMENT ---

  private updateEnemyMovement(dt: number) {
    if (!this.mazeData) return;

    const config = DIFFICULTY_PRESETS[this.difficulty];
    const enemySpeed = config.playerSpeed * config.enemySpeedRatio;

    // Periodically recalculate A* path to player
    this.enemy.recalcTimer -= dt;
    const playerTile: Point = {
      x: Math.floor(this.player.x),
      z: Math.floor(this.player.z),
    };
    const enemyTile: Point = {
      x: Math.floor(this.enemy.x),
      z: Math.floor(this.enemy.z),
    };

    if (this.enemy.recalcTimer <= 0 || this.enemy.path.length === 0) {
      this.enemy.recalcTimer = 0.35; // Recalculate 3 times per sec
      const path = findPathAStar(this.mazeData.grid, enemyTile, playerTile);
      if (path.length > 0) {
        this.enemy.path = path;
        this.enemy.pathIndex = 0;

        // Skip the current tile if enemy is already centered or moving past it
        if (path.length > 1 && path[0].x === enemyTile.x && path[0].z === enemyTile.z) {
          this.enemy.pathIndex = 1;
        }

        if (this.showEnemyRoute) {
          this.threeScene.updateEnemyPath(this.enemy.path.slice(this.enemy.pathIndex), true);
        }
      }
    }

    // Follow path nodes
    if (this.enemy.pathIndex < this.enemy.path.length) {
      const targetNode = this.enemy.path[this.enemy.pathIndex];
      const targetX = targetNode.x + 0.5;
      const targetZ = targetNode.z + 0.5;

      const dx = targetX - this.enemy.x;
      const dz = targetZ - this.enemy.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.08) {
        // Reached waypoint, advance to next
        this.enemy.pathIndex++;
        if (this.showEnemyRoute && this.enemy.path.length > this.enemy.pathIndex) {
          this.threeScene.updateEnemyPath(this.enemy.path.slice(this.enemy.pathIndex), true);
        }
      } else {
        const step = Math.min(dist, enemySpeed * dt);
        this.enemy.x += (dx / dist) * step;
        this.enemy.z += (dz / dist) * step;
        this.enemy.isMoving = true;

        // Orient enemy in movement direction
        if (Math.abs(dx) > Math.abs(dz)) {
          this.enemy.targetRotation = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          this.enemy.targetRotation = dz > 0 ? 0 : Math.PI;
        }
      }
    } else {
      this.enemy.isMoving = false;
    }
  }

  private updateEnemyFrightenedMovement(dt: number) {
    if (!this.mazeData) return;
    const config = DIFFICULTY_PRESETS[this.difficulty];
    const fleeSpeed = config.playerSpeed * 0.42;

    // Flee away from player position
    const dx = this.enemy.x - this.player.x;
    const dz = this.enemy.z - this.player.z;
    const len = Math.hypot(dx, dz) || 1;

    const stepX = (dx / len) * fleeSpeed * dt;
    const stepZ = (dz / len) * fleeSpeed * dt;

    if (!this.checkWallCollision(this.enemy.x + stepX, this.enemy.z + stepZ, 0.32)) {
      this.enemy.x += stepX;
      this.enemy.z += stepZ;
      this.enemy.isMoving = true;
      this.enemy.targetRotation = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? Math.PI / 2 : -Math.PI / 2) : (dz > 0 ? 0 : Math.PI);
    } else if (!this.checkWallCollision(this.enemy.x + stepX, this.enemy.z, 0.32)) {
      this.enemy.x += stepX;
      this.enemy.isMoving = true;
      this.enemy.targetRotation = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
    } else if (!this.checkWallCollision(this.enemy.x, this.enemy.z + stepZ, 0.32)) {
      this.enemy.z += stepZ;
      this.enemy.isMoving = true;
      this.enemy.targetRotation = dz > 0 ? 0 : Math.PI;
    } else {
      this.enemy.isMoving = false;
    }
  }

  // --- BFS PATH & STATS ---

  private recalculateBFSPath() {
    if (!this.mazeData) return;
    const playerTile: Point = {
      x: Math.max(0, Math.min(this.mazeData.width - 1, Math.floor(this.player.x))),
      z: Math.max(0, Math.min(this.mazeData.height - 1, Math.floor(this.player.z))),
    };

    this.currentBFSPath = findShortestPathBFS(this.mazeData.grid, playerTile, this.mazeData.exit);
  }

  private updateStats() {
    if (!this.mazeData) return;
    const distToExit = Math.hypot(
      this.player.x - (this.mazeData.exit.x + 0.5),
      this.player.z - (this.mazeData.exit.z + 0.5)
    );
    const totalDist = Math.hypot(
      (this.mazeData.exit.x - this.mazeData.start.x),
      (this.mazeData.exit.z - this.mazeData.start.z)
    );
    this.callbacks.onStatsUpdate(
      Math.round(distToExit * 10) / 10,
      Math.round(totalDist * 10) / 10,
      this.fruitsCollected,
      this.totalFruits
    );
  }

  private handleWin() {
    if (this.isWinTriggered || this.gameState === 'WIN') return;
    this.isWinTriggered = true;

    soundManager.stopBGM();
    soundManager.playWin();

    if (!this.mazeData) return;
    const exitX = this.mazeData.exit.x + 0.5;
    const exitZ = this.mazeData.exit.z + 0.5;

    // Center runner cleanly on the exit portal
    this.player.x = exitX;
    this.player.z = exitZ;
    this.player.currentDir = 'NONE';
    this.player.bufferedDir = 'NONE';
    this.player.isMoving = false;

    // 1. Trigger Three.js localized 3D confetti burst & WebGL exposure bloom
    this.threeScene.triggerPortalWinEffect(exitX, exitZ);

    // 2. Project exit portal coordinates into screen-space [0, 1] percentages
    const screenOrigin = this.threeScene.getScreenCoordinates(exitX, 1.15, exitZ);

    // 3. Trigger Screen-Flash effect via callback
    this.callbacks.onScreenFlash?.(screenOrigin);
    this.callbacks.onLevelWinSequence?.(screenOrigin);

    // 4. Trigger localized canvas-confetti bursts centered directly on the exit portal
    try {
      // Wave 1: Immediate high-velocity 360 fountain erupting from the portal
      confetti({
        particleCount: 110,
        spread: 110,
        startVelocity: 48,
        origin: { x: screenOrigin.x, y: screenOrigin.y },
        colors: ['#facc15', '#f43f5e', '#06b6d4', '#10b981', '#a855f7', '#f97316', '#ffffff'],
        disableForReducedMotion: false,
      });

      // Wave 2: Sparkling golden stars and rings expanding from the portal
      setTimeout(() => {
        confetti({
          particleCount: 75,
          spread: 95,
          startVelocity: 52,
          origin: { x: screenOrigin.x, y: screenOrigin.y },
          shapes: ['circle', 'square'],
          colors: ['#ffd700', '#ff007f', '#00e5ff', '#76ff03', '#ffffff', '#fbbf24'],
        });
      }, 190);

      // Wave 3: Twin celebratory cascading fountains flaring out from the portal
      setTimeout(() => {
        confetti({
          particleCount: 50,
          angle: 60,
          spread: 55,
          startVelocity: 44,
          origin: { x: screenOrigin.x, y: screenOrigin.y },
        });
        confetti({
          particleCount: 50,
          angle: 120,
          spread: 55,
          startVelocity: 44,
          origin: { x: screenOrigin.x, y: screenOrigin.y },
        });
      }, 400);
    } catch {
      // Confetti fallback
    }

    // 5. Transition game state to WIN for victory celebration and camera orbit
    this.setGameState('WIN');
  }

  private handleCaught() {
    this.setGameState('GAMEOVER');
    soundManager.stopBGM();
    soundManager.playCaught();
    // Arcade screen shake at impact location, using camera position for intensity calculation
    this.threeScene.triggerCameraShake(0.72, {
      x: this.player.x,
      y: 0.5,
      z: this.player.z,
    });
  }

  private dampAngle(current: number, target: number, lambda: number, dt: number): number {
    let diff = (target - current) % (Math.PI * 2);
    if (diff < -Math.PI) diff += Math.PI * 2;
    if (diff > Math.PI) diff -= Math.PI * 2;
    return current + diff * (1 - Math.exp(-lambda * dt));
  }

  public dispose() {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    soundManager.stopBGM();
    this.threeScene.dispose();
  }
}
