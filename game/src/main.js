// Sunspill Atrium entry point: canvas setup, fixed-step loop, shot staging.
import { createGame, startLevel, updateGame } from './state.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261212;
const game = createGame(seed);
const audio = createAudio(game);
attachInput(canvas, game, audio);

const shot = params.get('shot');
if (shot) stageShot(game, shot);
else { startLevel(game, 0); game.screen = 'title'; }

let last = performance.now(), acc = 0;
function frame(nowMs) {
  const dt = Math.min(0.1, (nowMs - last) / 1000);
  last = nowMs;
  if (!shot) {
    acc += dt;
    while (acc >= 1 / 120) { updateGame(game, 1 / 120, audio); acc -= 1 / 120; }
  }
  drawGame(ctx, game, nowMs / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// Exposed for play-testing and screenshot tooling.
window.__sunspill = game;
