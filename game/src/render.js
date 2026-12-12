// Canvas rendering: bright glasshouse mazes, a sweeping sunbeam, magenta
// bloom-gates, a keeper with a red cap, and a map that blooms as you explore.
import { LEVELS, TUNING, VIEW } from './config.js';
import { exploredPct, exitUnlocked, fmtTime, gateOpen, gateSwingIn, seedsTaken, starRating, sunbeamAt } from './state.js';

export function cellSize(game) {
  const m = game.maze;
  return Math.min(VIEW.mazeW / m.cols, VIEW.mazeH / m.rows);
}
export function mazeOrigin(game) {
  const cs = cellSize(game), m = game.maze;
  return { x: VIEW.mazeX + (VIEW.mazeW - cs * m.cols) / 2, y: VIEW.mazeY + (VIEW.mazeH - cs * m.rows) / 2, cs };
}
// Sunbeam position lives in state.js (it speeds the keeper up).

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, s, x, y, size, color, align = 'left', weight = 800) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function drawGame(ctx, game, now) {
  const level = LEVELS[game.levelIndex], pal = level.palette;
  ctx.fillStyle = pal.sky; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Glasshouse roof arcs.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 10;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.arc(150 + i * 250, -260, 330, 0.25, Math.PI - 0.25); ctx.stroke();
  }
  if (!game.maze) { drawTitle(ctx, game, now); return; }
  drawHud(ctx, game, level, pal);
  const shakeX = game.shake > 0 ? Math.sin(now * 70) * 5 * game.shake : 0;
  ctx.save(); ctx.translate(shakeX, 0);
  drawMaze(ctx, game, level, pal, now);
  ctx.restore();
  drawPanel(ctx, game, level, pal, now);
  if (game.screen === 'title') drawTitle(ctx, game, now);
  if (game.screen === 'pause') drawOverlay(ctx, game, 'PAUSED', 'Press P or Esc to keep exploring');
  if (game.screen === 'levelclear') drawLevelClear(ctx, game, level, pal);
  if (game.screen === 'win') drawWin(ctx, game, pal);
}

function drawHud(ctx, game, level, pal) {
  ctx.fillStyle = pal.wallDark; ctx.fillRect(0, 0, VIEW.w, VIEW.hudH);
  text(ctx, '☀ SUNSPILL ATRIUM', 20, 34, 27, '#fff7dd');
  const m = game.maze;
  const items = [
    [`GARDEN ${game.levelIndex + 1}/3`, level.short],
    [`⏱ ${fmtTime(game.time)}`, `par ${fmtTime(level.par)}`],
    [`${game.steps} steps`, 'counted run'],
    [`🌸 ${exploredPct(game)}% bloomed`, 'map filling'],
  ];
  let x = 400;
  for (const [big, small] of items) {
    text(ctx, big, x, 24, 24, '#ffffff');
    text(ctx, small, x, 50, 14, '#ffe9a8', 'left', 700);
    x += 218;
  }
  void m;
}

function drawMaze(ctx, game, level, pal, now) {
  const m = game.maze, { x: ox, y: oy, cs } = mazeOrigin(game);
  // Stone terrace under the maze.
  ctx.fillStyle = 'rgba(0,0,0,0.16)'; rr(ctx, ox - 8, oy - 6, cs * m.cols + 16, cs * m.rows + 18, 14); ctx.fill();
  ctx.fillStyle = pal.floor; rr(ctx, ox - 8, oy - 10, cs * m.cols + 16, cs * m.rows + 16, 14); ctx.fill();
  for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
    const px = ox + x * cs, py = oy + y * cs;
    const seen = game.explored.has(y * m.cols + x);
    if (m.grid[y * m.cols + x] === 1) {
      // Hedge wall: deep green block with a sunlit top and leaf speckles.
      ctx.fillStyle = seen ? pal.wall : '#9db8a4';
      ctx.fillRect(px, py, cs + 0.5, cs + 0.5);
      ctx.fillStyle = seen ? pal.wallTop : '#b7cbb9';
      ctx.fillRect(px, py, cs + 0.5, cs * 0.34);
      if (seen && cs > 20) {
        ctx.fillStyle = 'rgba(255,255,255,0.20)';
        const s = ((x * 31 + y * 17) % 7) / 7;
        ctx.beginPath(); ctx.arc(px + cs * (0.25 + s * 0.5), py + cs * 0.55, cs * 0.09, 0, 7); ctx.fill();
      }
    } else {
      ctx.fillStyle = (x + y) % 2 ? pal.floor : pal.floorAlt;
      ctx.fillRect(px, py, cs + 0.5, cs + 0.5);
      if (seen) { // explored path blooms with tiny flowers
        ctx.fillStyle = 'rgba(236,72,153,0.5)';
        const s = ((x * 13 + y * 29) % 5) / 5;
        ctx.beginPath(); ctx.arc(px + cs * (0.3 + s * 0.4), py + cs * 0.72, Math.max(2, cs * 0.07), 0, 7); ctx.fill();
      }
    }
  }
  // Sunbeam band (bright addition only, never a dark fog).
  ctx.save();
  ctx.beginPath(); ctx.rect(ox, oy, cs * m.cols, cs * m.rows); ctx.clip();
  ctx.fillStyle = 'rgba(250,204,21,0.40)';
  for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
    if (sunbeamAt(game, x, y)) ctx.fillRect(ox + x * cs, oy + y * cs, cs + 0.5, cs + 0.5);
  }
  ctx.strokeStyle = 'rgba(217,119,6,0.85)'; ctx.lineWidth = 4;
  for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
    if (sunbeamAt(game, x, y) && !sunbeamAt(game, x - 1, y)) {
      ctx.beginPath(); ctx.moveTo(ox + x * cs, oy + y * cs); ctx.lineTo(ox + x * cs, oy + (y + 1) * cs); ctx.stroke();
    }
    if (sunbeamAt(game, x, y) && !sunbeamAt(game, x + 1, y)) {
      ctx.beginPath(); ctx.moveTo(ox + (x + 1) * cs, oy + y * cs); ctx.lineTo(ox + (x + 1) * cs, oy + (y + 1) * cs); ctx.stroke();
    }
  }
  ctx.restore();
  // Compass hint trail: gold dots.
  if (game.hintPath.length && game.time < game.hintUntil) {
    ctx.fillStyle = '#f59e0b';
    for (const c of game.hintPath) {
      ctx.beginPath(); ctx.arc(ox + (c.x + 0.5) * cs, oy + (c.y + 0.5) * cs, cs * 0.16, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  // Click-to-move dashed route with a step-count badge.
  if (game.clickPath.length > 1) {
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 4; ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo(ox + game.player.x * cs, oy + game.player.y * cs);
    for (const c of game.clickPath) ctx.lineTo(ox + (c.x + 0.5) * cs, oy + (c.y + 0.5) * cs);
    ctx.stroke(); ctx.setLineDash([]);
    const end = game.clickPath[game.clickPath.length - 1];
    ctx.fillStyle = '#92400e'; rr(ctx, ox + end.x * cs - 6, oy + end.y * cs - cs * 0.95, 74, 30, 8); ctx.fill();
    text(ctx, `${game.clickPath.length} steps`, ox + end.x * cs + 31, oy + end.y * cs - cs * 0.95 + 16, 17, '#fff', 'center');
  }
  // Chalk signposts: magenta numbered flags.
  game.chalk.forEach((c, i) => {
    const px = ox + (c.x + 0.5) * cs, py = oy + (c.y + 0.5) * cs;
    ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px, py + cs * 0.32); ctx.lineTo(px, py - cs * 0.34); ctx.stroke();
    ctx.fillStyle = '#db2777';
    ctx.beginPath(); ctx.moveTo(px, py - cs * 0.38); ctx.lineTo(px + cs * 0.52, py - cs * 0.2); ctx.lineTo(px, py - cs * 0.02); ctx.closePath(); ctx.fill();
    text(ctx, String(i + 1), px + cs * 0.16, py - cs * 0.2, Math.max(12, cs * 0.34), '#fff', 'center', 900);
  });
  // Bloom-gates: magenta flower doors with a swing countdown badge.
  for (const g of m.gates) {
    const px = ox + g.x * cs, py = oy + g.y * cs;
    const open = gateOpen(game, g);
    const swing = gateSwingIn(game);
    if (open) {
      ctx.fillStyle = 'rgba(219,39,119,0.20)'; ctx.fillRect(px + 2, py + 2, cs - 4, cs - 4);
      ctx.strokeStyle = '#db2777'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
      ctx.strokeRect(px + 3, py + 3, cs - 6, cs - 6); ctx.setLineDash([]);
    } else {
      ctx.fillStyle = '#be185d'; ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
      ctx.fillStyle = '#f472b6';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.arc(px + cs * (0.28 + (i % 2) * 0.44), py + cs * (0.28 + ((i / 2) | 0) * 0.44), cs * 0.17, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(px + cs / 2, py + cs / 2, cs * 0.13, 0, 7); ctx.fill();
    }
    // Countdown badge so the timing reads in a still screenshot.
    const warn = swing <= TUNING.gateWarn;
    ctx.fillStyle = warn ? '#dc2626' : '#831843';
    rr(ctx, px + cs / 2 - 21, py - 15, 42, 24, 7); ctx.fill();
    text(ctx, `${open ? 'shut' : 'open'} ${Math.ceil(swing)}s`, px + cs / 2, py - 2, 14, '#fff', 'center', 900);
  }
  // Sun-seeds: buds outside the sunbeam, open blooms inside it.
  for (const s of m.seeds) {
    if (s.taken) continue;
    const px = ox + (s.x + 0.5) * cs, py = oy + (s.y + 0.5) * cs;
    const blooming = sunbeamAt(game, s.x, s.y);
    const pulse = 1 + Math.sin(now * 4 + s.x) * 0.1;
    ctx.fillStyle = 'rgba(245,158,11,0.30)';
    ctx.beginPath(); ctx.arc(px, py, cs * 0.52 * pulse, 0, 7); ctx.fill();
    if (blooming) {
      ctx.fillStyle = '#f59e0b';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + now * 0.6;
        ctx.beginPath();
        ctx.ellipse(px + Math.cos(a) * cs * 0.24, py + Math.sin(a) * cs * 0.24, cs * 0.17, cs * 0.1, a, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = '#fff7dd'; ctx.beginPath(); ctx.arc(px, py, cs * 0.17, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = '#b45309';
      ctx.beginPath(); ctx.ellipse(px, py, cs * 0.2, cs * 0.3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.ellipse(px, py - cs * 0.1, cs * 0.11, cs * 0.17, 0, 0, 7); ctx.fill();
    }
    text(ctx, 'SEED', px, py + cs * 0.62, Math.max(11, cs * 0.3), '#92400e', 'center', 900);
  }
  drawExit(ctx, game, pal, ox, oy, cs, now);
  // Start marker.
  text(ctx, 'START', ox + (m.start.x + 0.5) * cs, oy + (m.start.y + 0.5) * cs, Math.max(11, cs * 0.32), pal.wallDark, 'center', 900);
  // Bees with pollen trails.
  for (const bee of m.bees) drawBee(ctx, ox + bee.x * cs, oy + bee.y * cs, cs, now);
  drawKeeper(ctx, game, ox + game.player.x * cs, oy + game.player.y * cs, cs, now);
  // Particles.
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / 0.7);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(ox + p.x * cs, oy + p.y * cs, 5, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Message toast.
  if (game.message && game.time < game.messageUntil) {
    ctx.font = '800 24px "Trebuchet MS", Verdana, sans-serif';
    const w = ctx.measureText(game.message).width + 44;
    ctx.fillStyle = 'rgba(20,40,24,0.92)'; rr(ctx, ox + (cs * m.cols - w) / 2, oy + cs * m.rows - 58, w, 44, 12); ctx.fill();
    text(ctx, game.message, ox + cs * m.cols / 2, oy + cs * m.rows - 35, 24, '#fff7dd', 'center');
  }
  if (game.heroText && game.time < game.heroUntil) {
    ctx.strokeStyle = game.heroColor; ctx.lineWidth = 10;
    ctx.strokeRect(ox + 4, oy + 4, cs * m.cols - 8, cs * m.rows - 8);
    ctx.font = '900 92px "Trebuchet MS", Verdana, sans-serif';
    const hw = ctx.measureText(game.heroText).width + 56;
    ctx.fillStyle = 'rgba(255,248,230,0.94)'; rr(ctx, ox + (cs * m.cols - hw) / 2, oy + 26, hw, 118, 20); ctx.fill();
    ctx.strokeStyle = game.heroColor; ctx.lineWidth = 6; rr(ctx, ox + (cs * m.cols - hw) / 2, oy + 26, hw, 118, 20); ctx.stroke();
    text(ctx, game.heroText, ox + cs * m.cols / 2, oy + 87, 92, game.heroColor, 'center', 900);
  }
}

function drawExit(ctx, game, pal, ox, oy, cs, now) {
  const m = game.maze, e = m.exit;
  const px = ox + e.x * cs, py = oy + e.y * cs;
  const unlocked = exitUnlocked(game);
  const glow = 0.35 + Math.sin(now * 3.2) * 0.14;
  ctx.fillStyle = unlocked ? `rgba(245,158,11,${glow + 0.25})` : 'rgba(120,113,108,0.35)';
  ctx.beginPath(); ctx.arc(px + cs / 2, py + cs / 2, cs * 0.85, 0, 7); ctx.fill();
  // Golden arch doorway.
  ctx.fillStyle = unlocked ? '#fde68a' : '#fef3c7';
  ctx.beginPath(); ctx.arc(px + cs / 2, py + cs * 0.95, cs * 0.42, Math.PI, 0); ctx.lineTo(px + cs * 0.92, py + cs); ctx.lineTo(px + cs * 0.08, py + cs); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d97706'; ctx.lineWidth = Math.max(6, cs * 0.2);
  ctx.beginPath(); ctx.arc(px + cs / 2, py + cs * 0.95, cs * 0.46, Math.PI, 0); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(px + cs * 0.04, py + cs); ctx.lineTo(px + cs * 0.04, py + cs * 0.5);
  ctx.moveTo(px + cs * 0.96, py + cs); ctx.lineTo(px + cs * 0.96, py + cs * 0.5);
  ctx.stroke();
  // Seed slots above the arch: filled = gathered.
  m.seeds.forEach((s, i) => {
    const sx = px + cs / 2 + (i - (m.seeds.length - 1) / 2) * cs * 0.42;
    ctx.fillStyle = s.taken ? '#f59e0b' : 'rgba(255,255,255,0.85)';
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, py - cs * 0.34, cs * 0.16, 0, 7); ctx.fill(); ctx.stroke();
  });
  const label = unlocked ? 'EXIT →' : `EXIT 🔒 ${seedsTaken(game)}/${m.seeds.length}`;
  ctx.font = '900 22px "Trebuchet MS", Verdana, sans-serif';
  const w = ctx.measureText(label).width + 26;
  ctx.fillStyle = unlocked ? '#d97706' : '#44403c';
  const lx = Math.max(70, Math.min(810, px + cs / 2));
  rr(ctx, lx - w / 2, py - cs * 0.34 - 42, w, 34, 9); ctx.fill();
  text(ctx, label, lx, py - cs * 0.34 - 24, 22, '#fff', 'center', 900);
  void pal;
}

function drawBee(ctx, px, py, cs, now) {
  const r = cs * 0.34;
  ctx.fillStyle = 'rgba(253,224,71,0.55)';
  for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(px - i * r * 0.8, py + Math.sin(now * 9 + i) * 3, r * 0.22, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#facc15';
  ctx.beginPath(); ctx.ellipse(px, py, r, r * 0.82, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(px - r * 0.35, py - r * 0.78, r * 0.34, r * 1.56);
  ctx.fillRect(px + r * 0.3, py - r * 0.7, r * 0.3, r * 1.4);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const flap = Math.sin(now * 34) * r * 0.25;
  ctx.beginPath(); ctx.ellipse(px - r * 0.2, py - r * 0.95 - flap, r * 0.55, r * 0.3, -0.5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(px + r * 0.45, py - r * 0.95 + flap, r * 0.55, r * 0.3, 0.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#1c1917';
  ctx.beginPath(); ctx.arc(px + r * 0.72, py - r * 0.15, r * 0.13, 0, 7); ctx.fill();
}

function drawKeeper(ctx, game, px, py, cs, now) {
  const p = game.player;
  if (p.invuln > 0 && Math.floor(now * 10) % 2 === 0) ctx.globalAlpha = 0.45;
  const bob = p.moving ? Math.abs(Math.sin(now * 11)) * cs * 0.07 : Math.sin(now * 2.4) * cs * 0.02;
  const r = cs * 0.78;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(px, py + r * 0.95, r * 0.8, r * 0.26, 0, 0, 7); ctx.fill();
  // Teal coat body.
  ctx.fillStyle = '#0f766e';
  rr(ctx, px - r * 0.72, py - r * 0.25 - bob, r * 1.44, r * 1.25, r * 0.45); ctx.fill();
  ctx.fillStyle = '#fbbf24'; ctx.fillRect(px - r * 0.72, py + r * 0.42 - bob, r * 1.44, r * 0.18);
  // Head + red cap (the colour block you track at thumbnail size).
  ctx.fillStyle = '#fcd9b8';
  ctx.beginPath(); ctx.arc(px, py - r * 0.62 - bob, r * 0.58, 0, 7); ctx.fill();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath(); ctx.arc(px, py - r * 0.78 - bob, r * 0.62, Math.PI, 0); ctx.fill();
  ctx.fillRect(px + (p.face > 0 ? r * 0.25 : -r * 1.05), py - r * 0.86 - bob, r * 0.8, r * 0.18);
  ctx.fillStyle = '#1c1917';
  ctx.beginPath(); ctx.arc(px + p.face * r * 0.22, py - r * 0.58 - bob, r * 0.1, 0, 7); ctx.fill();
  // Watering can.
  ctx.fillStyle = '#38bdf8';
  rr(ctx, px + p.face * r * 0.78 - r * 0.28, py + r * 0.18 - bob, r * 0.56, r * 0.5, 4); ctx.fill();
  ctx.globalAlpha = 1;
  // Name tag so the hero reads instantly.
  ctx.fillStyle = 'rgba(20,40,24,0.9)'; rr(ctx, px - 34, py - r * 2.15 - bob, 68, 24, 7); ctx.fill();
  text(ctx, 'YOU ▼', px, py - r * 2.15 - bob + 13, 16, '#fff', 'center', 900);
}

function drawPanel(ctx, game, level, pal, now) {
  const x = VIEW.panelX, w = VIEW.panelW;
  ctx.fillStyle = pal.panel; rr(ctx, x, VIEW.mazeY - 10, w, VIEW.mazeH + 16, 16); ctx.fill();
  ctx.strokeStyle = pal.wall; ctx.lineWidth = 3; rr(ctx, x, VIEW.mazeY - 10, w, VIEW.mazeH + 16, 16); ctx.stroke();
  text(ctx, level.name, x + 20, VIEW.mazeY + 22, 25, pal.ink);
  text(ctx, `${game.maze.cols}×${game.maze.rows} hedge maze · garden ${game.levelIndex + 1} of 3`, x + 20, VIEW.mazeY + 52, 16, pal.wallDark, 'left', 700);
  // Big seed counter with slots.
  const m = game.maze;
  text(ctx, `☀ SEEDS ${seedsTaken(game)}/${m.seeds.length}`, x + 20, VIEW.mazeY + 92, 34, '#b45309', 'left', 900);
  m.seeds.forEach((s, i) => {
    ctx.fillStyle = s.taken ? '#f59e0b' : '#e7e5e4';
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x + 252 + i * 38, VIEW.mazeY + 92, 16, 0, 7); ctx.fill(); ctx.stroke();
    if (s.taken) text(ctx, '✓', x + 252 + i * 38, VIEW.mazeY + 93, 20, '#fff', 'center', 900);
  });
  text(ctx, exitUnlocked(game) ? 'EXIT ARCH OPEN →' : 'EXIT sealed until seeds bloom', x + 20, VIEW.mazeY + 128, 19, exitUnlocked(game) ? '#15803d' : '#78716c', 'left', 900);
  drawMinimap(ctx, game, level, pal, x + 20, VIEW.mazeY + 162, w - 40, 252);
  // Tools row.
  const ty = VIEW.mazeY + 428;
  text(ctx, `🧭 Compass ×${game.hintCharges}  (H, +${TUNING.hintPenalty}s)`, x + 20, ty, 21, pal.ink);
  text(ctx, `🚩 Signposts ×${game.chalkLeft}  (C)`, x + 20, ty + 34, 21, pal.ink);
  const swing = Math.ceil(gateSwingIn(game));
  text(ctx, `🌺 Bloom-gates swing in ${swing}s`, x + 20, ty + 68, 21, swing <= TUNING.gateWarn ? '#dc2626' : '#be185d', 'left', 900);
  const inBeam = sunbeamAt(game, Math.floor(game.player.x), Math.floor(game.player.y));
  text(ctx, inBeam ? '☀ IN THE SUNBEAM — faster!' : '☀ Sunbeam sweeping…', x + 20, ty + 102, 21, '#b45309', 'left', 900);
  text(ctx, 'WASD / arrows · click a bloomed path to walk it', x + 20, ty + 140, 17, pal.wallDark, 'left', 700);
  text(ctx, 'Shift sprint · P pause · R restart · M mute', x + 20, ty + 166, 17, pal.wallDark, 'left', 700);
  if (game.best) text(ctx, `Best full run ${fmtTime(game.best.time)} · ${game.best.steps} steps`, x + 20, ty + 196, 17, pal.wallDark, 'left', 700);
  void now;
}

function drawMinimap(ctx, game, level, pal, x, y, w, h) {
  const m = game.maze;
  text(ctx, `KEEPER'S MAP — ${exploredPct(game)}% BLOOMED`, x, y - 2, 19, pal.ink, 'left', 900);
  const cs = Math.min(w / m.cols, (h - 24) / m.rows);
  const ox = x + (w - cs * m.cols) / 2, oy = y + 16;
  ctx.fillStyle = '#e7e5e4'; rr(ctx, ox - 5, oy - 5, cs * m.cols + 10, cs * m.rows + 10, 8); ctx.fill();
  for (let cy = 0; cy < m.rows; cy++) for (let cx = 0; cx < m.cols; cx++) {
    const seen = game.explored.has(cy * m.cols + cx);
    const wall = m.grid[cy * m.cols + cx] === 1;
    ctx.fillStyle = !seen ? '#d6d3d1' : wall ? pal.wall : '#fef3c7';
    ctx.fillRect(ox + cx * cs, oy + cy * cs, cs - 0.6, cs - 0.6);
    if (seen && !wall) { ctx.fillStyle = 'rgba(236,72,153,0.65)'; ctx.fillRect(ox + cx * cs + cs * 0.3, oy + cy * cs + cs * 0.3, cs * 0.4, cs * 0.4); }
  }
  for (const g of m.gates) { ctx.fillStyle = gateOpen(game, g) ? '#f9a8d4' : '#be185d'; ctx.fillRect(ox + g.x * cs - 1, oy + g.y * cs - 1, cs + 2, cs + 2); }
  for (const s of m.seeds) if (!s.taken) { ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(ox + (s.x + 0.5) * cs, oy + (s.y + 0.5) * cs, cs * 0.55, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#d97706'; ctx.fillRect(ox + m.exit.x * cs - 2, oy + m.exit.y * cs - 2, cs + 4, cs + 4);
  text(ctx, 'EXIT', ox + (m.exit.x + 0.5) * cs, oy + m.exit.y * cs - 12, 15, '#92400e', 'center', 900);
  ctx.fillStyle = '#dc2626';
  ctx.beginPath(); ctx.arc(ox + game.player.x * cs, oy + game.player.y * cs, Math.max(5, cs * 0.6), 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
  void level;
}

function drawTitle(ctx, game, now) {
  ctx.fillStyle = 'rgba(20,50,30,0.72)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#fff8e6'; rr(ctx, 240, 86, 800, 548, 24); ctx.fill();
  ctx.strokeStyle = '#1e7a46'; ctx.lineWidth = 5; rr(ctx, 240, 86, 800, 548, 24); ctx.stroke();
  text(ctx, '☀ SUNSPILL ATRIUM', 640, 168, 58, '#14532d', 'center', 900);
  text(ctx, '3 gardens · 10 sun-seeds · 12 bloom-gates · 1 sweeping sunbeam', 640, 222, 27, '#b45309', 'center', 900);
  const lines = [
    'Three glasshouse hedge mazes that turn while you run them.',
    'Gather every sun-seed to unseal the golden EXIT arch.',
    '🌺 Magenta bloom-gates swing open and shut on a countdown —',
    '     a shortcut now is a wall in 8 seconds. Plan the route!',
    '🐝 Bees patrol the hedges: a sting adds +5s to your run.',
    '☀ Ride the sweeping sunbeam to run faster and bloom seeds.',
    '🧭 Compass (H) lights a gold trail for +3s · 🚩 signposts (C) mark dead ends.',
    'WASD / arrows or click a path · Shift sprint · timed & counted run.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 278 + i * 36, 23, '#1c2b1a', 'center', 700));
  const pulse = 1 + Math.sin(now * 4) * 0.03;
  ctx.save(); ctx.translate(640, 590); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#15803d'; rr(ctx, -190, -32, 380, 64, 16); ctx.fill();
  text(ctx, '▶  START THE RUN', 0, 2, 30, '#fff', 'center', 900);
  ctx.restore();
  if (game.best) text(ctx, `Best full run ${fmtTime(game.best.time)} · ${game.best.steps} steps`, 640, 618, 18, '#78716c', 'center', 700);
}

function drawOverlay(ctx, game, title, sub) {
  ctx.fillStyle = 'rgba(20,40,24,0.66)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, title, 640, 330, 64, '#fff7dd', 'center', 900);
  text(ctx, sub, 640, 392, 26, '#fff', 'center', 700);
  void game;
}
function drawLevelClear(ctx, game, level, pal) {
  ctx.fillStyle = 'rgba(20,40,24,0.55)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = pal.panel; rr(ctx, 340, 190, 600, 330, 22); ctx.fill();
  ctx.strokeStyle = pal.wall; ctx.lineWidth = 5; rr(ctx, 340, 190, 600, 330, 22); ctx.stroke();
  text(ctx, '🌸 GARDEN CLEARED!', 640, 262, 44, pal.wallDark, 'center', 900);
  text(ctx, `${level.name} in ${fmtTime(game.time)} (par ${fmtTime(level.par)})`, 640, 322, 27, pal.ink, 'center');
  text(ctx, `${game.steps} steps · ${exploredPct(game)}% bloomed · ${game.stings} sting(s) so far`, 640, 366, 24, pal.ink, 'center', 700);
  text(ctx, `Next: ${LEVELS[game.levelIndex + 1].name} — bigger, more bees, faster gates`, 640, 418, 22, '#b45309', 'center', 800);
  ctx.fillStyle = '#15803d'; rr(ctx, 470, 446, 340, 56, 14); ctx.fill();
  text(ctx, '▶  NEXT GARDEN', 640, 475, 26, '#fff', 'center', 900);
}
function drawWin(ctx, game, pal) {
  ctx.fillStyle = 'rgba(20,40,24,0.55)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#fff8e6'; rr(ctx, 170, 104, 640, 512, 24); ctx.fill();
  ctx.strokeStyle = '#d97706'; ctx.lineWidth = 6; rr(ctx, 170, 104, 640, 512, 24); ctx.stroke();
  text(ctx, '🏆 ALL 3 GARDENS BLOOMED!', 490, 192, 42, '#92400e', 'center', 900);
  const stars = starRating(game);
  text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), 490, 258, 72, '#f59e0b', 'center', 900);
  const parTotal = LEVELS.reduce((s, l) => s + l.par, 0);
  const rows = [
    `Total time  ${fmtTime(game.totalTime)}   (par ${fmtTime(parTotal)})`,
    `Total steps  ${game.totalSteps}   ·   bee stings ${game.stings} (+${game.stings * TUNING.stingPenalty}s)`,
    `Compass hints  ${game.hintsUsed} (+${game.hintsUsed * TUNING.hintPenalty}s)`,
    ...LEVELS.map((l, i) => `${l.short}: ${fmtTime(game.levelTimes[i] || 0)} / par ${fmtTime(l.par)}`),
    game.best ? `Best full run ${fmtTime(game.best.time)} · ${game.best.steps} steps` : '',
  ];
  rows.forEach((r, i) => { if (r) text(ctx, r, 490, 314 + i * 34, 25, pal.ink, 'center', 800); });
  ctx.fillStyle = '#15803d'; rr(ctx, 320, 540, 340, 56, 14); ctx.fill();
  text(ctx, '↻  RUN IT AGAIN', 490, 569, 26, '#fff', 'center', 900);
}
