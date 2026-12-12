// Maze generation: recursive backtracker + braiding (loops), farthest-point
// placement of sun-seeds, vine gates on corridor chokepoints, bee patrol routes.
import { makeRng, shuffle } from './random.js';
import { bfsDistances, findPath } from './pathfind.js';

export const WALL = 1, FLOOR = 0;

export function generateMaze(level, seed) {
  const rng = makeRng(seed);
  const { cols, rows } = level;
  const grid = new Uint8Array(cols * rows).fill(WALL);
  const idx = (x, y) => y * cols + x;
  // Carve with a recursive backtracker over odd cells.
  const stack = [[1, 1]];
  grid[idx(1, 1)] = FLOOR;
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = dirs
      .map(([dx, dy]) => [cx + dx, cy + dy, cx + dx / 2, cy + dy / 2])
      .filter(([nx, ny]) => nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && grid[idx(nx, ny)] === WALL);
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny, wx, wy] = options[Math.floor(rng() * options.length)];
    grid[idx(wx, wy)] = FLOOR; grid[idx(nx, ny)] = FLOOR;
    stack.push([nx, ny]);
  }
  // Braid: knock through some dead-end walls so routes loop and shortcuts exist.
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    if (grid[idx(x, y)] !== WALL) continue;
    const horiz = grid[idx(x - 1, y)] === FLOOR && grid[idx(x + 1, y)] === FLOOR;
    const vert = grid[idx(x, y - 1)] === FLOOR && grid[idx(x, y + 1)] === FLOOR;
    if ((horiz ^ vert) && rng() < level.braid) grid[idx(x, y)] = FLOOR;
  }
  const start = { x: 1, y: 1 };
  const dist = bfsDistances(grid, cols, rows, start, () => true);
  // Exit: the farthest reachable cell from the start.
  let exit = start, best = -1;
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    const d = dist[idx(x, y)];
    if (d > best) { best = d; exit = { x, y }; }
  }
  const solution = findPath(grid, cols, rows, start, exit, () => true) || [];
  // Sun-seeds: far from start, far from each other, off the direct solution when possible.
  const onSolution = new Set(solution.map((c) => idx(c.x, c.y)));
  const candidates = [];
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    if (grid[idx(x, y)] !== FLOOR) continue;
    const d = dist[idx(x, y)];
    if (d < best * 0.35) continue;
    if (x === exit.x && y === exit.y) continue;
    candidates.push({ x, y, d, off: onSolution.has(idx(x, y)) ? 0 : 1 });
  }
  shuffle(rng, candidates);
  candidates.sort((a, b) => b.off - a.off);
  const seeds = [];
  for (const c of candidates) {
    if (seeds.length >= level.seeds) break;
    if (seeds.every((s) => Math.abs(s.x - c.x) + Math.abs(s.y - c.y) >= Math.floor(cols / 3))) seeds.push({ x: c.x, y: c.y, taken: false });
  }
  while (seeds.length < level.seeds && candidates.length) {
    const c = candidates.pop();
    if (!seeds.some((s) => s.x === c.x && s.y === c.y)) seeds.push({ x: c.x, y: c.y, taken: false });
  }
  // Vine gates: corridor cells on/near the solution that swing open and shut.
  const gatePool = solution.filter((c, i) => i > 4 && i < solution.length - 4
    && !seeds.some((s) => s.x === c.x && s.y === c.y));
  shuffle(rng, gatePool);
  const gates = [];
  for (const c of gatePool) {
    if (gates.length >= level.gates) break;
    if (gates.every((g) => Math.abs(g.x - c.x) + Math.abs(g.y - c.y) >= 6)) {
      gates.push({ x: c.x, y: c.y, phase: gates.length % 2 }); // alternate open/closed halves
    }
  }
  for (const c of gatePool) {
    if (gates.length >= level.gates) break;
    if (!gates.some((gt) => gt.x === c.x && gt.y === c.y)) gates.push({ x: c.x, y: c.y, phase: gates.length % 2 });
  }
  // Bees patrol between two far-apart floor cells on a BFS route.
  const bees = [];
  const floorCells = candidates.filter((c) => c.d > best * 0.3);
  for (let i = 0; i < level.bees && floorCells.length > 4; i++) {
    const a = floorCells[Math.floor(rng() * floorCells.length)];
    let b = floorCells[0], bd = -1;
    for (const c of floorCells) {
      const d = Math.abs(c.x - a.x) + Math.abs(c.y - a.y);
      if (d > bd) { bd = d; b = c; }
    }
    const route = findPath(grid, cols, rows, a, b, () => true) || [a, b];
    bees.push({ route, seg: Math.floor(rng() * Math.max(1, route.length - 1)), t: rng(), dir: 1, x: a.x + 0.5, y: a.y + 0.5, stingCd: 0 });
  }
  let floorCount = 0;
  for (const v of grid) if (v === FLOOR) floorCount++;
  return { grid, cols, rows, start, exit, seeds, gates, bees, solution, floorCount, solutionLen: solution.length };
}
