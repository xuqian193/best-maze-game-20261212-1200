// Screenshot staging (?shot=cover|gates|danger|win): puts the real game into
// a mid-run state — explored map, gathered seeds, live gates and bees — so
// screenshots are honest renders of the game's own code at its best.
import { startLevel } from './state.js';
import { findPath } from './pathfind.js';

function exploreAlong(game, cells, radius) {
  const m = game.maze;
  for (const c of cells) {
    for (let y = c.y - radius; y <= c.y + radius; y++) for (let x = c.x - radius; x <= c.x + radius; x++) {
      if (x >= 0 && y >= 0 && x < m.cols && y < m.rows) game.explored.add(y * m.cols + x);
    }
  }
}
function walkSolution(game, fraction) {
  const m = game.maze;
  const upto = Math.max(2, Math.floor(m.solution.length * fraction));
  const walked = m.solution.slice(0, upto);
  exploreAlong(game, walked, 3);
  // Also reveal the seed detours so the map looks genuinely explored.
  for (const s of m.seeds) {
    const detour = findPath(m.grid, m.cols, m.rows, m.start, s, () => true) || [];
    exploreAlong(game, detour.slice(0, Math.floor(detour.length * 0.8)), 1);
  }
  let here = walked[walked.length - 1];
  for (let i = walked.length - 1; i > walked.length * 0.5; i--) {
    if (walked[i].y > m.rows * 0.3 && walked[i].y < m.rows * 0.72) { here = walked[i]; break; }
  }
  game.player.x = here.x + 0.5; game.player.y = here.y + 0.5;
  game.steps = Math.round(upto * 1.45);
  return here;
}

export function stageShot(game, name) {
  if (name === 'cover') {
    // Garden 2 mid-run: 2 of 3 seeds, map half bloomed, gates swinging.
    startLevel(game, 1);
    game.maze.seeds[0].taken = true; game.maze.seeds[1].taken = true;
    walkSolution(game, 0.46);
    game.time = 71; game.gateClock = 11.5;
    game.chalk = [{ x: game.maze.solution[6].x, y: game.maze.solution[6].y }];
    game.chalkLeft = 11;
    game.message = 'Sun-seed 2 of 3 — one more blooms in the sunbeam!';
    game.messageUntil = game.time + 99;
  } else if (name === 'gates') {
    // Garden 1: compass trail lit, click route dashed, gate about to swing.
    startLevel(game, 1);
    game.maze.seeds[0].taken = true; game.maze.seeds[1].taken = true;
    const here = walkSolution(game, 0.62);
    game.time = 97; game.gateClock = 5.1; // swing in ~1.9s: red warning badges
    game.heroText = 'GATES SWING!'; game.heroUntil = game.time + 99; game.heroColor = '#be185d';
    const target = game.maze.seeds.find((s) => !s.taken);
    game.hintPath = findPath(game.maze.grid, game.maze.cols, game.maze.rows, here, target, () => true) || [];
    game.hintUntil = game.time + 99; game.hintCharges = 2; game.hintsUsed = 1;
    const ahead = game.maze.solution.slice(Math.floor(game.maze.solution.length * 0.38) + 1, Math.floor(game.maze.solution.length * 0.38) + 13);
    game.clickPath = ahead;
    game.chalk = [game.maze.solution[4], game.maze.solution[11]].map((c) => ({ x: c.x, y: c.y }));
    game.chalkLeft = 10;
    game.message = 'Bloom-gates swing in 2s — the shortcut is about to shut!';
    game.messageUntil = game.time + 99;
  } else if (name === 'danger') {
    // Garden 3 dusk: all seeds but one, bee close, sting just landed.
    startLevel(game, 2);
    game.maze.seeds.forEach((s, i) => { s.taken = i < 3; });
    walkSolution(game, 0.72);
    game.time = 118; game.gateClock = 9.4; game.stings = 1;
    const bee = game.maze.bees[0];
    bee.x = game.player.x + 1.6; bee.y = game.player.y - 0.4;
    game.heroText = '+5s STUNG!'; game.heroUntil = game.time + 99; game.heroColor = '#dc2626';
    game.message = 'Bee sting! +5s. Wrong turns cost time here.';
    game.messageUntil = game.time + 99;
  } else if (name === 'win') {
    startLevel(game, 2);
    game.maze.seeds.forEach((s) => { s.taken = true; });
    walkSolution(game, 0.97);
    game.levelTimes = [58, 74, 104];
    game.totalTime = 236; game.totalSteps = 412; game.stings = 2; game.hintsUsed = 2;
    game.time = 104; game.gateClock = 3;
    game.best = { time: 221, steps: 398 };
    game.screen = 'win';
  } else if (name === 'title') {
    startLevel(game, 0);
    walkSolution(game, 0.3);
    game.time = 0; game.screen = 'title';
  }
  window.__shotReady = true;
}
