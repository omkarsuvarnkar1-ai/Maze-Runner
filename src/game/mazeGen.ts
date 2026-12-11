import { Difficulty, DIFFICULTY_PRESETS, FruitItem, MazeData, Point } from './types';
import { findShortestPathBFS } from './pathfinding';

/**
 * Procedural maze generator using Depth-First Search with backtracking.
 * Generates an odd-dimension grid where 0 = wall, 1 = pathway.
 * Includes BFS verification for guaranteed solvability.
 */
export function generateMaze(difficulty: Difficulty): MazeData {
  const config = DIFFICULTY_PRESETS[difficulty];
  const size = config.gridSize; // Always an odd integer
  const width = size;
  const height = size;

  let attempts = 0;
  while (attempts < 20) {
    attempts++;

    // 1. Initialize grid with all walls (0)
    const grid: number[][] = Array.from({ length: height }, () => Array(width).fill(0));

    // 2. DFS backtracking carved passages
    // Passages are located at odd indices (1, 3, 5, ..., size - 2)
    const stack: Point[] = [];
    const startX = 1;
    const startZ = 1;

    grid[startZ][startX] = 1;
    stack.push({ x: startX, z: startZ });

    const dirs: [number, number][] = [
      [0, -2], // North
      [0, 2],  // South
      [-2, 0], // West
      [2, 0],  // East
    ];

    while (stack.length > 0) {
      const current = stack[stack.length - 1];

      // Shuffle directions for organic maze shapes
      const shuffledDirs = [...dirs].sort(() => Math.random() - 0.5);
      let carved = false;

      for (const [dx, dz] of shuffledDirs) {
        const nx = current.x + dx;
        const nz = current.z + dz;

        // Check within maze interior bounds
        if (nx > 0 && nx < width - 1 && nz > 0 && nz < height - 1) {
          if (grid[nz][nx] === 0) {
            // Carve intermediate wall and target cell
            grid[current.z + dz / 2][current.x + dx / 2] = 1;
            grid[nz][nx] = 1;
            stack.push({ x: nx, z: nz });
            carved = true;
            break;
          }
        }
      }

      if (!carved) {
        stack.pop();
      }
    }

    // 3. Remove a fraction of interior walls to create loops and alternate routes
    // This makes the chase tactical and lets players double back or flank!
    const wallsToRemove = Math.floor(width * height * config.loopsFraction * 0.2);
    let removed = 0;
    for (let i = 0; i < wallsToRemove * 3 && removed < wallsToRemove; i++) {
      const rx = 1 + Math.floor(Math.random() * (width - 2));
      const rz = 1 + Math.floor(Math.random() * (height - 2));

      if (grid[rz][rx] === 0) {
        // Only remove if it connects two corridors (horizontal or vertical)
        const connectsHorizontal = rx > 0 && rx < width - 1 && grid[rz][rx - 1] === 1 && grid[rz][rx + 1] === 1;
        const connectsVertical = rz > 0 && rz < height - 1 && grid[rz - 1][rx] === 1 && grid[rz + 1][rx] === 1;

        if (connectsHorizontal || connectsVertical) {
          grid[rz][rx] = 1;
          removed++;
        }
      }
    }

    const start: Point = { x: 1, z: 1 };
    const exit: Point = { x: width - 2, z: height - 2 };
    grid[start.z][start.x] = 1;
    grid[exit.z][exit.x] = 1;

    // 4. Verify solvability using BFS
    const shortestPath = findShortestPathBFS(grid, start, exit);
    if (shortestPath.length === 0) {
      // Maze somehow not solvable, retry
      continue;
    }

    // 5. Pick an enemy start position that is far from player (fair head start distance)
    // Gather all walkable points and pick one with high Manhattan distance from start
    const walkableCells: Point[] = [];
    for (let z = 1; z < height - 1; z++) {
      for (let x = 1; x < width - 1; x++) {
        if (grid[z][x] === 1) {
          walkableCells.push({ x, z });
        }
      }
    }

    const minAllowedDist = Math.floor((width + height) * 0.45);
    const candidateEnemySpawns = walkableCells.filter((p) => {
      const distFromStart = Math.abs(p.x - start.x) + Math.abs(p.z - start.z);
      const distFromExit = Math.abs(p.x - exit.x) + Math.abs(p.z - exit.z);
      // Spawn away from player and not directly blocking the exit
      return distFromStart >= minAllowedDist && distFromExit >= 3;
    });

    let enemyStart: Point;
    if (candidateEnemySpawns.length > 0) {
      // Prefer spawning in the lower-left or upper-right quadrant
      enemyStart = candidateEnemySpawns[Math.floor(Math.random() * candidateEnemySpawns.length)];
    } else {
      // Fallback
      enemyStart = { x: width - 2, z: 1 };
      grid[enemyStart.z][enemyStart.x] = 1;
    }

    // 6. Generate Fruit Collectibles and Special Power-Ups
    // Total count scales with difficulty/maze size
    let fruitCount = 6;
    if (difficulty === 'easy') fruitCount = 5;
    else if (difficulty === 'normal') fruitCount = 7;
    else if (difficulty === 'hard') fruitCount = 9;
    else if (difficulty === 'nightmare') fruitCount = 11;

    // Filter valid candidate cells for fruit:
    // Walkable, not start, not exit, not enemy spawn
    const candidateFruitCells = walkableCells.filter((p) => {
      const isStart = p.x === start.x && p.z === start.z;
      const isExit = p.x === exit.x && p.z === exit.z;
      const isEnemy = p.x === enemyStart.x && p.z === enemyStart.z;
      return !isStart && !isExit && !isEnemy;
    });

    // Shuffle candidates
    const shuffledCells = [...candidateFruitCells].sort(() => Math.random() - 0.5);

    const fruits: FruitItem[] = [];
    const usedPositions = new Set<string>();

    // Determine power-up quota: at least 1 Stun Star and 1 Frighten Berry
    const numStun = difficulty === 'easy' ? 1 : Math.min(2, Math.floor(fruitCount * 0.25));
    const numFrighten = difficulty === 'easy' ? 1 : Math.min(2, Math.floor(fruitCount * 0.25));
    let placedStun = 0;
    let placedFrighten = 0;

    for (const cell of shuffledCells) {
      if (fruits.length >= fruitCount) break;

      const key = `${cell.x},${cell.z}`;
      if (usedPositions.has(key)) continue;

      // Keep some distance between fruit placements
      let tooClose = false;
      for (const f of fruits) {
        if (Math.abs(f.x - cell.x) + Math.abs(f.z - cell.z) < 2) {
          tooClose = true;
          break;
        }
      }
      if (tooClose && fruits.length < fruitCount && shuffledCells.length > fruits.length * 2) {
        continue;
      }

      usedPositions.add(key);

      let type: 'cherry' | 'orange' | 'stun_star' | 'frighten_berry';
      let isPowerUp = false;
      let name = 'Cherry';
      let score = 100;

      if (placedStun < numStun) {
        type = 'stun_star';
        isPowerUp = true;
        name = 'Stun Star';
        score = 300;
        placedStun++;
      } else if (placedFrighten < numFrighten) {
        type = 'frighten_berry';
        isPowerUp = true;
        name = 'Ghost Berry';
        score = 300;
        placedFrighten++;
      } else {
        const isOrange = Math.random() > 0.5;
        type = isOrange ? 'orange' : 'cherry';
        name = isOrange ? 'Orange' : 'Cherry';
        score = isOrange ? 150 : 100;
      }

      fruits.push({
        id: `fruit_${fruits.length}_${cell.x}_${cell.z}`,
        type,
        x: cell.x,
        z: cell.z,
        collected: false,
        isPowerUp,
        name,
        score,
      });
    }

    return {
      width,
      height,
      grid,
      start,
      exit,
      enemyStart,
      shortestPath,
      fruits,
    };
  }

  throw new Error('Failed to generate solvable maze after multiple attempts');
}
