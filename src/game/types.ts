export type GameState = 'TITLE' | 'PLAYING' | 'PAUSED' | 'WIN' | 'GAMEOVER' | 'HOW_TO_PLAY';

export type Difficulty = 'easy' | 'normal' | 'hard' | 'nightmare';

export interface DifficultyConfig {
  name: string;
  gridSize: number; // Maze dimensions (odd number e.g. 13, 17, 21, 27)
  playerSpeed: number; // Tiles per second
  enemySpeedRatio: number; // Enemy speed as ratio of player
  headStartSeconds: number; // Seconds enemy sleeps at start
  loopsFraction: number; // Fraction of extra walls removed for fun loops
  hintDuration: number; // Seconds hint is visible
  description: string;
  color: string;
}

export const DIFFICULTY_PRESETS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    name: 'Easy',
    gridSize: 13,
    playerSpeed: 5.6,
    enemySpeedRatio: 0.62,
    headStartSeconds: 4.0,
    loopsFraction: 0.12,
    hintDuration: 5.0,
    description: 'Cozy maze, slower monster, generous head start.',
    color: '#10b981', // emerald
  },
  normal: {
    name: 'Normal',
    gridSize: 17,
    playerSpeed: 5.8,
    enemySpeedRatio: 0.74,
    headStartSeconds: 3.0,
    loopsFraction: 0.10,
    hintDuration: 4.0,
    description: 'Balanced challenge with thrilling monster chases.',
    color: '#3b82f6', // blue
  },
  hard: {
    name: 'Hard',
    gridSize: 21,
    playerSpeed: 6.0,
    enemySpeedRatio: 0.84,
    headStartSeconds: 2.0,
    loopsFraction: 0.08,
    hintDuration: 3.5,
    description: 'Larger maze and a relentless, faster monster.',
    color: '#f59e0b', // amber
  },
  nightmare: {
    name: 'Nightmare',
    gridSize: 25,
    playerSpeed: 6.2,
    enemySpeedRatio: 0.92,
    headStartSeconds: 1.5,
    loopsFraction: 0.06,
    hintDuration: 3.0,
    description: 'Massive labyrinth. Monster is hot on your heels!',
    color: '#ef4444', // red
  },
};

export interface Point {
  x: number;
  z: number;
}

export type FruitType = 'cherry' | 'orange' | 'stun_star' | 'frighten_berry';

export interface FruitItem {
  id: string;
  type: FruitType;
  x: number;
  z: number;
  collected: boolean;
  isPowerUp: boolean;
  name: string;
  score: number;
}

export type PowerUpType = 'NONE' | 'STUN' | 'FRIGHTEN';

export interface PowerUpState {
  type: PowerUpType;
  remaining: number;
  maxDuration: number;
}

export interface MazeData {
  width: number;
  height: number;
  grid: number[][]; // 0 = wall, 1 = pathway
  start: Point;
  exit: Point;
  enemyStart: Point;
  shortestPath: Point[]; // BFS path from start to exit
  fruits: FruitItem[];
}

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'NONE';

export interface GameStats {
  timeElapsed: number;
  hintsUsed: number;
  level: number;
  distanceToExit: number;
  totalDistance: number;
  fruitsCollected: number;
  totalFruits: number;
}
