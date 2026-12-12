// Node tests for Sunspill Atrium maze generation, gates, tools and scoring.
import assert from 'node:assert';
import { LEVELS, TUNING } from '../game/src/config.js';
import { generateMaze } from '../game/src/maze-gen.js';
import { findPath, bfsDistances } from '../game/src/pathfind.js';
import { createGame, startLevel, startRun, updateGame, useHint, dropChalk, clickToMove, gateOpen, exitUnlocked, exploredPct, fmtTime, starRating } from '../game/src/state.js';

let passed = 0;
function check(name, fn) { fn(); passed++; console.log('ok -', name); }
const silentAudio = { seed() {}, sting() {}, locked() {}, win() {}, click() {}, gate() {} };

check('every level generates a solvable maze with seeds, gates and bees', () => {
  LEVELS.forEach((level, i) => {
    const m = generateMaze(level, 20261212 + i * 7919);
    assert.equal(m.cols, level.cols); assert.equal(m.rows, level.rows);
    assert.equal(m.seeds.length, level.seeds);
    assert.equal(m.gates.length, level.gates, 'all bloom-gates placed');
    assert.equal(m.bees.length, level.bees);
    const path = findPath(m.grid, m.cols, m.rows, m.start, m.exit, () => true);
    assert.ok(path && path.length > 20, 'exit reachable');
    for (const s of m.seeds) assert.ok(findPath(m.grid, m.cols, m.rows, m.start, s, () => true), 'seed reachable');
    const dist = bfsDistances(m.grid, m.cols, m.rows, m.start, () => true);
    let unreachable = 0;
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
      if (m.grid[y * m.cols + x] === 0 && dist[y * m.cols + x] < 0) unreachable++;
    }
    assert.equal(unreachable, 0, 'no unreachable floor');
  });
});
check('generation is deterministic per seed', () => {
  const a = generateMaze(LEVELS[1], 42), b = generateMaze(LEVELS[1], 42);
  assert.deepEqual([...a.grid], [...b.grid]);
  assert.deepEqual(a.exit, b.exit);
});
check('many seeds stay solvable', () => {
  for (let s = 0; s < 40; s++) {
    const m = generateMaze(LEVELS[s % 3], 1000 + s * 37);
    assert.ok(findPath(m.grid, m.cols, m.rows, m.start, m.exit, () => true), `seed ${s}`);
  }
});
check('bloom-gates alternate and swing on the level period', () => {
  const game = createGame(7); startLevel(game, 0);
  const g0 = game.maze.gates[0];
  const open0 = gateOpen(game, g0);
  game.gateClock += LEVELS[0].gatePeriod / 2;
  assert.notEqual(gateOpen(game, g0), open0);
});
check('hint costs time and charges, chalk toggles', () => {
  const game = createGame(7); startLevel(game, 0);
  const t0 = game.time;
  assert.ok(useHint(game));
  assert.equal(game.hintCharges, TUNING.hintCharges - 1);
  assert.ok(game.time >= t0 + TUNING.hintPenalty);
  assert.ok(game.hintPath.length > 3);
  assert.ok(dropChalk(game)); assert.equal(game.chalk.length, 1);
  assert.ok(dropChalk(game)); assert.equal(game.chalk.length, 0);
});
check('click-to-move finds a route and the keeper walks it', () => {
  const game = createGame(7); startLevel(game, 0);
  const target = game.maze.solution[12];
  assert.equal(clickToMove(game, target), false, 'unexplored cells are not clickable');
  for (const c of game.maze.solution.slice(0, 13)) game.explored.add(c.y * game.maze.cols + c.x);
  assert.ok(clickToMove(game, target));
  for (let i = 0; i < 60 * 12 && game.clickPath.length; i++) updateGame(game, 1 / 60, silentAudio);
  assert.ok(Math.hypot(game.player.x - (target.x + 0.5), game.player.y - (target.y + 0.5)) < 1.2);
  assert.ok(game.steps > 5, 'steps counted');
  assert.ok(exploredPct(game) > 5, 'map fills');
});
check('exit stays sealed until every seed is gathered', () => {
  const game = createGame(7); startLevel(game, 0);
  assert.equal(exitUnlocked(game), false);
  game.maze.seeds.forEach((s) => { s.taken = true; });
  assert.equal(exitUnlocked(game), true);
  game.player.x = game.maze.exit.x + 0.5; game.player.y = game.maze.exit.y + 0.5;
  updateGame(game, 1 / 60, silentAudio);
  assert.equal(game.screen, 'levelclear');
});
check('a full three-garden run reaches the win screen', () => {
  const game = createGame(11); startRun(game);
  for (let level = 0; level < 3; level++) {
    game.maze.seeds.forEach((s) => { s.taken = true; });
    game.player.x = game.maze.exit.x + 0.5; game.player.y = game.maze.exit.y + 0.5;
    game.time = 60 + level * 10;
    updateGame(game, 1 / 60, silentAudio);
    if (level < 2) { assert.equal(game.screen, 'levelclear'); startLevel(game, level + 1); }
  }
  assert.equal(game.screen, 'win');
  assert.equal(game.levelTimes.length, 3);
  assert.ok(starRating(game) >= 1 && starRating(game) <= 3);
});
check('bee sting adds the penalty once per cooldown', () => {
  const game = createGame(7); startLevel(game, 0);
  const bee = game.maze.bees[0];
  bee.x = game.player.x; bee.y = game.player.y; bee.route = [{ x: Math.floor(bee.x), y: Math.floor(bee.y) }];
  bee.seg = 0; bee.dir = 1;
  const t0 = game.time;
  updateGame(game, 0.01, silentAudio);
  assert.equal(game.stings, 1);
  assert.ok(game.time >= t0 + TUNING.stingPenalty);
});
check('time formatting', () => {
  assert.equal(fmtTime(0), '00:00'); assert.equal(fmtTime(75), '01:15'); assert.equal(fmtTime(400), '06:40');
});
console.log(`\n${passed} tests passed`);
