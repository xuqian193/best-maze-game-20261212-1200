// Game state: a timed, counted run through three turning mazes.
import { LEVELS, TUNING } from './config.js';
import { generateMaze } from './maze-gen.js';
import { findPath } from './pathfind.js';

export function createGame(seedBase = 20261212) {
  return {
    screen: 'title', // title | play | pause | levelclear | win
    levelIndex: 0, seedBase, maze: null,
    player: { x: 1.5, y: 1.5, face: 1, moving: false, invuln: 0 },
    keys: new Set(), clickPath: [], clickTarget: null, replanAt: 0, explored: new Set(),
    time: 0, totalTime: 0, steps: 0, totalSteps: 0, stings: 0, hintsUsed: 0,
    hintCharges: TUNING.hintCharges, hintPath: [], hintUntil: 0,
    chalk: [], chalkLeft: TUNING.chalkMarks,
    gateClock: 0, message: '', messageUntil: 0, heroText: '', heroUntil: 0, heroColor: '#dc2626', gateWarned: false, shake: 0, particles: [],
    lastCell: '', startedAt: 0, levelTimes: [], muted: false,
    best: loadBest(),
  };
}
function loadBest() {
  try {
    const b = JSON.parse(localStorage.getItem('sunspill-best') || 'null');
    return b && Number.isFinite(b.time) && Number.isFinite(b.steps) ? b : null;
  } catch { return null; }
}
export function saveBest(game) {
  try {
    if (!game.best || game.totalTime < game.best.time) {
      game.best = { time: Math.round(game.totalTime), steps: game.totalSteps };
      localStorage.setItem('sunspill-best', JSON.stringify(game.best));
    }
  } catch { /* storage unavailable: best time simply does not persist */ }
}

export function startRun(game) {
  game.levelIndex = 0; game.totalTime = 0; game.totalSteps = 0;
  game.stings = 0; game.hintsUsed = 0; game.levelTimes = [];
  startLevel(game, 0);
}
export function startLevel(game, index) {
  game.levelIndex = index;
  game.maze = generateMaze(LEVELS[index], game.seedBase + index * 7919);
  game.player.x = game.maze.start.x + 0.5; game.player.y = game.maze.start.y + 0.5;
  game.player.invuln = 0; game.clickPath = []; game.explored = new Set();
  game.time = 0; game.steps = 0; game.gateClock = 0;
  game.hintCharges = TUNING.hintCharges; game.hintPath = [];
  game.chalk = []; game.chalkLeft = TUNING.chalkMarks;
  game.lastCell = `${game.maze.start.x},${game.maze.start.y}`;
  game.clickTarget = null; game.replanAt = 0; game.lockedMsgAt = 0;
  game.particles = []; game.shake = 0; game.keys.clear();
  game.heroText = ''; game.heroUntil = 0; game.gateWarned = false; game.stuckAt = 0;
  game.screen = 'play';
  say(game, `Collect ${game.maze.seeds.length} sun-seeds, then reach the EXIT arch!`, 4.5);
  revealAround(game);
}
export function say(game, text, seconds = 3) {
  game.message = text; game.messageUntil = game.time + seconds;
}
export function sunbeamAt(game, cx, cy) {
  const period = 26;
  const t = (game.gateClock % period) / period;
  const centre = -0.25 + t * 1.5;
  const pos = (cx / game.maze.cols) * 0.82 + (cy / game.maze.rows) * 0.18;
  return Math.abs(pos - centre) < 0.11;
}
export function gateOpen(game, gate) {
  const period = LEVELS[game.levelIndex].gatePeriod;
  const phase = ((game.gateClock / period) + gate.phase * 0.5) % 1;
  return phase < 0.5;
}
export function gateSwingIn(game) {
  const period = LEVELS[game.levelIndex].gatePeriod;
  const phase = (game.gateClock / period) % 1;
  return (phase < 0.5 ? 0.5 - phase : 1 - phase) * period;
}
export function passableCell(game, x, y) {
  const m = game.maze;
  if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) return false;
  if (m.grid[y * m.cols + x] !== 0) return false;
  const gate = m.gates.find((g) => g.x === x && g.y === y);
  if (gate && !gateOpen(game, gate)) {
    // A gate never crushes the keeper standing in or half-out of it.
    if (Math.abs(game.player.x - (x + 0.5)) < 0.85 && Math.abs(game.player.y - (y + 0.5)) < 0.85) return true;
    return false;
  }
  return true;
}
function revealAround(game) {
  const m = game.maze, r = TUNING.revealRadius;
  const cx = Math.floor(game.player.x), cy = Math.floor(game.player.y);
  for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 3; x <= cx + 3; x++) {
    if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) continue;
    if (Math.hypot(x + 0.5 - game.player.x, y + 0.5 - game.player.y) <= r) game.explored.add(y * m.cols + x);
  }
}
export function exploredPct(game) {
  const m = game.maze;
  let seen = 0;
  for (const i of game.explored) if (m.grid[i] === 0) seen++;
  return Math.min(100, Math.round((seen / m.floorCount) * 100));
}
export function seedsTaken(game) { return game.maze.seeds.filter((s) => s.taken).length; }
export function exitUnlocked(game) { return seedsTaken(game) >= game.maze.seeds.length; }

export function useHint(game) {
  if (game.hintCharges <= 0) { say(game, 'No compass charges left this maze.', 2.5); return false; }
  const m = game.maze;
  const from = { x: Math.floor(game.player.x), y: Math.floor(game.player.y) };
  const targets = m.seeds.filter((s) => !s.taken);
  let goal = m.exit, bestLen = Infinity;
  for (const t of targets) {
    const p = findPath(m.grid, m.cols, m.rows, from, t, () => true);
    if (p && p.length < bestLen) { bestLen = p.length; goal = t; }
  }
  let path = findPath(m.grid, m.cols, m.rows, from, goal, (x, y) => passableCell(game, x, y));
  if (!path) path = findPath(m.grid, m.cols, m.rows, from, goal, () => true);
  if (!path) return false;
  game.hintCharges--; game.hintsUsed++; game.time += TUNING.hintPenalty;
  game.hintPath = path; game.hintUntil = game.time + 4;
  for (const c of path) game.explored.add(c.y * m.cols + c.x);
  say(game, `Compass trail lit (+${TUNING.hintPenalty}s). Follow the gold dots!`, 3);
  return true;
}
export function dropChalk(game) {
  const cx = Math.floor(game.player.x), cy = Math.floor(game.player.y);
  const existing = game.chalk.findIndex((c) => c.x === cx && c.y === cy);
  if (existing >= 0) { game.chalk.splice(existing, 1); game.chalkLeft++; return true; }
  if (game.chalkLeft <= 0) { say(game, 'Out of chalk — pick a mark back up with C.', 2.5); return false; }
  game.chalk.push({ x: cx, y: cy }); game.chalkLeft--;
  return true;
}
export function clickToMove(game, cell) {
  const m = game.maze;
  if (cell.x < 0 || cell.y < 0 || cell.x >= m.cols || cell.y >= m.rows) return false;
  if (m.grid[cell.y * m.cols + cell.x] !== 0) return false;
  if (!game.explored.has(cell.y * m.cols + cell.x)) {
    say(game, 'You can only click paths you have bloomed — explore first!', 2.5);
    return false;
  }
  const from = { x: Math.floor(game.player.x), y: Math.floor(game.player.y) };
  // Route around shut bloom-gates when possible; if every route is gated,
  // walk the direct route and wait/replan at the gate as it swings.
  let path = findPath(m.grid, m.cols, m.rows, from, cell, (x, y) => passableCell(game, x, y));
  if (!path) path = findPath(m.grid, m.cols, m.rows, from, cell, () => true);
  if (!path || path.length < 2) return false;
  game.clickPath = path.slice(1);
  game.clickTarget = { x: cell.x, y: cell.y };
  return true;
}

function collides(game, x, y) {
  const r = TUNING.playerRadius;
  for (const [cx, cy] of [[x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r]]) {
    if (!passableCell(game, Math.floor(cx), Math.floor(cy))) return true;
  }
  return false;
}
export function burst(game, x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    game.particles.push({ x, y, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6 - 0.6, life: 0.7, color });
  }
}

export function updateGame(game, dt, audio) {
  if (game.screen !== 'play') return;
  game.time += dt; game.gateClock += dt;
  if (gateSwingIn(game) <= TUNING.gateWarn && !game.gateWarned) {
    game.gateWarned = true;
    game.heroText = 'GATES SWING!'; game.heroUntil = game.time + 1.6; game.heroColor = '#be185d';
  } else if (gateSwingIn(game) > TUNING.gateWarn + 1) game.gateWarned = false;
  game.shake = Math.max(0, game.shake - dt * 2.2);
  game.player.invuln = Math.max(0, game.player.invuln - dt);
  // Movement: keyboard vector wins; otherwise follow the click path.
  let vx = 0, vy = 0;
  if (game.keys.has('left')) vx -= 1;
  if (game.keys.has('right')) vx += 1;
  if (game.keys.has('up')) vy -= 1;
  if (game.keys.has('down')) vy += 1;
  if (vx || vy) { game.clickPath = []; game.clickTarget = null; }
  else if (game.clickPath.length) {
    const target = game.clickPath[0];
    const dx = target.x + 0.5 - game.player.x, dy = target.y + 0.5 - game.player.y;
    if (Math.hypot(dx, dy) < 0.09) game.clickPath.shift();
    else { vx = dx; vy = dy; }
  }
  const len = Math.hypot(vx, vy);
  game.player.moving = len > 0;
  if (len > 0) {
    const inBeam = sunbeamAt(game, Math.floor(game.player.x), Math.floor(game.player.y));
    const speed = (game.keys.has('sprint') ? TUNING.sprintSpeed : TUNING.playerSpeed) * (inBeam ? 1.35 : 1);
    const step = (speed * dt) / len;
    const nx = game.player.x + vx * step, ny = game.player.y + vy * step;
    if (!collides(game, nx, game.player.y)) game.player.x = nx;
    if (!collides(game, game.player.x, ny)) game.player.y = ny;
    if (vx) game.player.face = vx > 0 ? 1 : -1;
  }
  if (!game.clickPath.length && game.clickTarget && game.time >= game.replanAt) {
    const t = game.clickTarget;
    if (Math.floor(game.player.x) === t.x && Math.floor(game.player.y) === t.y) game.clickTarget = null;
    else { game.replanAt = game.time + 0.6; clickToMove(game, t); }
  }
  if (game.clickPath.length && !game.player.moving) game.stuckAt = 0;
  if (game.clickPath.length && game.player.moving) {
    const moved = Math.hypot(game.player.x - (game.lastX ?? game.player.x), game.player.y - (game.lastY ?? game.player.y));
    if (moved < 0.001) {
      if (!game.stuckAt) game.stuckAt = game.time;
      else if (game.time - game.stuckAt > 0.6) {
        say(game, 'Waiting for the bloom-gate to swing open…', 2.5);
        game.stuckAt = game.time + 2;
        if (game.clickTarget) clickToMove(game, game.clickTarget);
      }
    } else game.stuckAt = 0;
  }
  game.lastX = game.player.x; game.lastY = game.player.y;
  const cellKey = `${Math.floor(game.player.x)},${Math.floor(game.player.y)}`;
  if (cellKey !== game.lastCell) { game.steps++; game.lastCell = cellKey; }
  revealAround(game);
  const m = game.maze;
  // Sun-seeds.
  for (const s of m.seeds) {
    if (!s.taken && Math.floor(game.player.x) === s.x && Math.floor(game.player.y) === s.y) {
      s.taken = true;
      burst(game, s.x + 0.5, s.y + 0.5, '#fbbf24', 20);
      audio.seed();
      say(game, exitUnlocked(game) ? 'All sun-seeds gathered — the EXIT arch is open!' : `Sun-seed ${seedsTaken(game)} of ${m.seeds.length}.`, 3);
    }
  }
  // Bees patrol; a sting costs time and knocks the keeper back.
  for (const bee of m.bees) {
    bee.stingCd = Math.max(0, bee.stingCd - dt);
    const a = bee.route[bee.seg], b = bee.route[bee.seg + bee.dir] || a;
    bee.t += (TUNING.beeSpeed * dt);
    while (bee.t >= 1) {
      bee.t -= 1; bee.seg += bee.dir;
      if (bee.seg >= bee.route.length - 1) { bee.seg = bee.route.length - 1; bee.dir = -1; }
      if (bee.seg <= 0) { bee.seg = 0; bee.dir = 1; }
    }
    const na = bee.route[bee.seg], nb = bee.route[bee.seg + bee.dir] || na;
    bee.x = na.x + 0.5 + (nb.x - na.x) * bee.t;
    bee.y = na.y + 0.5 + (nb.y - na.y) * bee.t;
    if (game.player.invuln <= 0 && bee.stingCd <= 0
      && Math.hypot(bee.x - game.player.x, bee.y - game.player.y) < 0.55) {
      game.stings++; game.time += TUNING.stingPenalty;
      game.heroText = `+${TUNING.stingPenalty}s STUNG!`; game.heroUntil = game.time + 1.8; game.heroColor = '#dc2626';
      game.player.invuln = 1.6; bee.stingCd = 2.5; game.shake = 1;
      burst(game, game.player.x, game.player.y, '#ef4444', 14);
      audio.sting();
      say(game, `Bee sting! +${TUNING.stingPenalty}s. Wrong turns cost time here.`, 3);
    }
  }
  // Particles.
  for (const p of game.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 2.4 * dt; p.life -= dt; }
  game.particles = game.particles.filter((p) => p.life > 0);
  // Exit.
  if (Math.floor(game.player.x) === m.exit.x && Math.floor(game.player.y) === m.exit.y) {
    if (exitUnlocked(game)) {
      game.levelTimes.push(game.time);
      game.totalTime += game.time; game.totalSteps += game.steps;
      burst(game, m.exit.x + 0.5, m.exit.y + 0.5, '#f59e0b', 42);
      audio.win();
      if (game.levelIndex >= LEVELS.length - 1) { game.screen = 'win'; saveBest(game); }
      else game.screen = 'levelclear';
    } else if (game.time > (game.lockedMsgAt || 0) + 3) {
      game.lockedMsgAt = game.time;
      audio.locked();
      say(game, `The EXIT arch is sealed — ${m.seeds.length - seedsTaken(game)} sun-seed(s) still hidden.`, 3);
    }
  }
}
export function starRating(game) {
  const parTotal = LEVELS.reduce((s, l) => s + l.par, 0);
  if (game.totalTime <= parTotal * 0.85) return 3;
  if (game.totalTime <= parTotal * 1.25) return 2;
  return 1;
}
export function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
