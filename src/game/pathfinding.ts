import { Point } from './types';

/**
 * Breadth-First Search (BFS) to find shortest path on a 2D grid
 * Returns array of Points from start to end (inclusive), or empty array if unreachable.
 */
export function findShortestPathBFS(
  grid: number[][],
  start: Point,
  end: Point
): Point[] {
  const height = grid.length;
  const width = grid[0].length;

  if (
    start.x < 0 || start.x >= width || start.z < 0 || start.z >= height ||
    end.x < 0 || end.x >= width || end.z < 0 || end.z >= height ||
    grid[start.z][start.x] === 0 || grid[end.z][end.x] === 0
  ) {
    return [];
  }

  if (start.x === end.x && start.z === end.z) {
    return [{ ...start }];
  }

  const queue: Point[] = [start];
  const visited = Array.from({ length: height }, () => Array(width).fill(false));
  const parentMap = new Map<string, Point | null>();

  visited[start.z][start.x] = true;
  parentMap.set(`${start.x},${start.z}`, null);

  const directions: [number, number][] = [
    [0, -1], // up
    [0, 1],  // down
    [-1, 0], // left
    [1, 0],  // right
  ];

  let reached = false;

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.x === end.x && current.z === end.z) {
      reached = true;
      break;
    }

    for (const [dx, dz] of directions) {
      const nx = current.x + dx;
      const nz = current.z + dz;

      if (
        nx >= 0 && nx < width &&
        nz >= 0 && nz < height &&
        grid[nz][nx] === 1 &&
        !visited[nz][nx]
      ) {
        visited[nz][nx] = true;
        parentMap.set(`${nx},${nz}`, current);
        queue.push({ x: nx, z: nz });
      }
    }
  }

  if (!reached) {
    return [];
  }

  // Backtrack path from end to start
  const path: Point[] = [];
  let currKey: string | null = `${end.x},${end.z}`;

  while (currKey) {
    const [xStr, zStr] = currKey.split(',');
    const pt: Point = { x: parseInt(xStr, 10), z: parseInt(zStr, 10) };
    path.unshift(pt);

    const parent = parentMap.get(currKey);
    if (!parent) break;
    currKey = `${parent.x},${parent.z}`;
  }

  return path;
}

/**
 * A* Search algorithm with Manhattan Distance heuristic for enemy pathfinding
 * Returns array of Points representing the optimal path from enemy to target.
 */
interface AStarNode {
  x: number;
  z: number;
  g: number; // cost from start
  h: number; // heuristic to end
  f: number; // g + h
  parent: AStarNode | null;
}

export function findPathAStar(
  grid: number[][],
  start: Point,
  end: Point
): Point[] {
  const height = grid.length;
  const width = grid[0].length;

  if (
    start.x < 0 || start.x >= width || start.z < 0 || start.z >= height ||
    end.x < 0 || end.x >= width || end.z < 0 || end.z >= height ||
    grid[start.z][start.x] === 0 || grid[end.z][end.x] === 0
  ) {
    return [];
  }

  if (start.x === end.x && start.z === end.z) {
    return [{ ...start }];
  }

  const manhattanDistance = (x1: number, z1: number, x2: number, z2: number): number => {
    return Math.abs(x1 - x2) + Math.abs(z1 - z2);
  };

  const startNode: AStarNode = {
    x: start.x,
    z: start.z,
    g: 0,
    h: manhattanDistance(start.x, start.z, end.x, end.z),
    f: manhattanDistance(start.x, start.z, end.x, end.z),
    parent: null,
  };

  const openList: AStarNode[] = [startNode];
  const closedSet = new Set<string>();
  const gScores = new Map<string, number>();
  gScores.set(`${start.x},${start.z}`, 0);

  const directions: [number, number][] = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  while (openList.length > 0) {
    // Find node with lowest f score (or lowest h on tie)
    let lowestIdx = 0;
    for (let i = 1; i < openList.length; i++) {
      if (
        openList[i].f < openList[lowestIdx].f ||
        (openList[i].f === openList[lowestIdx].f && openList[i].h < openList[lowestIdx].h)
      ) {
        lowestIdx = i;
      }
    }

    const current = openList.splice(lowestIdx, 1)[0];
    const currentKey = `${current.x},${current.z}`;

    if (current.x === end.x && current.z === end.z) {
      // Reconstruct path
      const path: Point[] = [];
      let temp: AStarNode | null = current;
      while (temp) {
        path.unshift({ x: temp.x, z: temp.z });
        temp = temp.parent;
      }
      return path;
    }

    closedSet.add(currentKey);

    for (const [dx, dz] of directions) {
      const nx = current.x + dx;
      const nz = current.z + dz;

      if (
        nx < 0 || nx >= width ||
        nz < 0 || nz >= height ||
        grid[nz][nx] === 0
      ) {
        continue;
      }

      const neighborKey = `${nx},${nz}`;
      if (closedSet.has(neighborKey)) continue;

      const tentativeG = current.g + 1;
      const existingG = gScores.get(neighborKey);

      if (existingG === undefined || tentativeG < existingG) {
        gScores.set(neighborKey, tentativeG);
        const h = manhattanDistance(nx, nz, end.x, end.z);
        const neighborNode: AStarNode = {
          x: nx,
          z: nz,
          g: tentativeG,
          h,
          f: tentativeG + h,
          parent: current,
        };

        const existingOpenIdx = openList.findIndex((n) => n.x === nx && n.z === nz);
        if (existingOpenIdx >= 0) {
          openList[existingOpenIdx] = neighborNode;
        } else {
          openList.push(neighborNode);
        }
      }
    }
  }

  // Fallback to BFS if heuristic fails
  return findShortestPathBFS(grid, start, end);
}
