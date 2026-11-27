// The cornfield maze: a grid of wall cells (tall corn) and open cells (dirt
// paths), carved by a recursive backtracker so every open cell is reachable.
// Cols and rows are odd, so passages sit on odd coordinates and walls on even
// ones; the border is always corn.
import { MAZE } from './config.js';

const DIRS = [
  { col: 2, row: 0 },
  { col: -2, row: 0 },
  { col: 0, row: 2 },
  { col: 0, row: -2 },
];

/** Carve a maze with `random`; returns { grid, passages } where grid is 1 for corn. */
export function carveMaze(random) {
  const { cols, rows } = MAZE;
  const grid = [];
  for (let row = 0; row < rows; row += 1) grid.push(new Array(cols).fill(1));
  const stack = [{ col: 1, row: 1 }];
  grid[1][1] = 0;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = [];
    for (const dir of random.shuffle(DIRS)) {
      const nextCol = current.col + dir.col;
      const nextRow = current.row + dir.row;
      if (nextCol > 0 && nextCol < cols - 1 && nextRow > 0 && nextRow < rows - 1 && grid[nextRow][nextCol] === 1) {
        options.push({ col: nextCol, row: nextRow, between: { col: current.col + dir.col / 2, row: current.row + dir.row / 2 } });
      }
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const chosen = options[0];
    grid[chosen.between.row][chosen.between.col] = 0;
    grid[chosen.row][chosen.col] = 0;
    stack.push({ col: chosen.col, row: chosen.row });
  }
  const passages = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if (grid[row][col] === 0) passages.push({ col, row });
    }
  }
  return { grid, passages };
}

/** Pixel centre of a maze cell. */
export function cellCentre(cell) {
  return {
    x: MAZE.ox + (cell.col + 0.5) * MAZE.cell,
    y: MAZE.oy + (cell.row + 0.5) * MAZE.cell,
  };
}

/** Which cell a pixel point sits in (clamped to the maze). */
export function cellAt(x, y) {
  const col = Math.max(0, Math.min(MAZE.cols - 1, Math.floor((x - MAZE.ox) / MAZE.cell)));
  const row = Math.max(0, Math.min(MAZE.rows - 1, Math.floor((y - MAZE.oy) / MAZE.cell)));
  return { col, row };
}

export function isWallCell(grid, col, row) {
  if (col < 0 || col >= MAZE.cols || row < 0 || row >= MAZE.rows) return true;
  return grid[row][col] === 1;
}

/** True when the straight line between two points crosses no corn cell. */
export function hasLineOfSight(grid, from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(distance / 8));
  for (let index = 1; index < steps; index += 1) {
    const point = { x: from.x + (dx * index) / steps, y: from.y + (dy * index) / steps };
    const cell = cellAt(point.x, point.y);
    if (isWallCell(grid, cell.col, cell.row)) return false;
  }
  return true;
}

/**
 * Breadth-first path of cells from `start` to `goal` through open cells
 * (null when no path exists). Neighbours are tried in a fixed order so the
 * path is deterministic.
 */
export function findPath(grid, start, goal) {
  const key = (cell) => `${cell.col},${cell.row}`;
  const cameFrom = new Map();
  const seen = new Set([key(start)]);
  const queue = [start];
  const steps = [
    { col: 1, row: 0 },
    { col: 0, row: 1 },
    { col: -1, row: 0 },
    { col: 0, row: -1 },
  ];
  while (queue.length > 0) {
    const current = queue.shift();
    if (current.col === goal.col && current.row === goal.row) {
      const path = [current];
      let cursor = key(current);
      while (cameFrom.has(cursor)) {
        const previous = cameFrom.get(cursor);
        path.unshift(previous);
        cursor = key(previous);
      }
      return path;
    }
    for (const step of steps) {
      const next = { col: current.col + step.col, row: current.row + step.row };
      if (isWallCell(grid, next.col, next.row) || seen.has(key(next))) continue;
      seen.add(key(next));
      cameFrom.set(key(next), current);
      queue.push(next);
    }
  }
  return null;
}

/** BFS distance in cells between two open cells (Infinity when unreachable). */
export function cellDistance(grid, start, goal) {
  const path = findPath(grid, start, goal);
  return path === null ? Infinity : path.length - 1;
}
