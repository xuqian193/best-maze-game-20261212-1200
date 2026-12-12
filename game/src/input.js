// Keyboard + mouse input: WASD/arrows, click-to-walk, tools, pause/restart.
import { clickToMove, dropChalk, startLevel, startRun, useHint } from './state.js';
import { mazeOrigin } from './render.js';

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
};
export function attachInput(canvas, game, audio) {
  window.addEventListener('blur', () => game.keys.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden) game.keys.clear(); });
  window.addEventListener('keydown', (e) => {
    if (e.repeat && !KEYMAP[e.code]) return;
    audio.unlock(); audio.startMusic();
    if (KEYMAP[e.code]) { game.keys.add(KEYMAP[e.code]); e.preventDefault(); return; }
    if (e.code === 'Enter' || e.code === 'Space') { advance(game, audio); e.preventDefault(); return; }
    if (game.screen !== 'play' && e.code !== 'KeyP' && e.code !== 'Escape') return;
    if (e.code === 'KeyH') { if (useHint(game)) audio.click(); }
    if (e.code === 'KeyC') { if (dropChalk(game)) audio.click(); }
    if (e.code === 'KeyM') game.muted = !game.muted;
    if (e.code === 'KeyR' && game.screen === 'play') startLevel(game, game.levelIndex);
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (game.screen === 'play') game.screen = 'pause';
      else if (game.screen === 'pause') game.screen = 'play';
    }
  });
  window.addEventListener('keyup', (e) => { if (KEYMAP[e.code]) game.keys.delete(KEYMAP[e.code]); });
  canvas.addEventListener('pointerdown', (e) => {
    audio.unlock(); audio.startMusic();
    const rect = canvas.getBoundingClientRect();
    const px = (e.clientX - rect.left) * (canvas.width / rect.width);
    const py = (e.clientY - rect.top) * (canvas.height / rect.height);
    if (game.screen !== 'play') { advance(game, audio); return; }
    const { x: ox, y: oy, cs } = mazeOrigin(game);
    const cell = { x: Math.floor((px - ox) / cs), y: Math.floor((py - oy) / cs) };
    if (e.button === 2) { if (dropChalk(game)) audio.click(); return; }
    if (clickToMove(game, cell)) audio.click();
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}
export function advance(game, audio) {
  if (game.screen === 'title' || game.screen === 'win') { startRun(game); audio.click(); }
  else if (game.screen === 'levelclear') { startLevel(game, game.levelIndex + 1); audio.click(); }
  else if (game.screen === 'pause') game.screen = 'play';
}
