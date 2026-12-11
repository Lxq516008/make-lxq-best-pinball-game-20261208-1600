// Entry point: sets up the 1280x800 cabinet canvas, wires input, sound and storage to the game,
// and runs the fixed-step loop. ?shot=<scene> freezes a deterministic scene for screenshots.
import { SCREEN } from './config.js';
import { createGame, nudge, setFlipper, setPlunger, startGame, updateGame } from './game.js';
import { lampStates } from './rules.js';
import { drawTable } from './render-table.js';
import { drawPanels } from './render-panels.js';
import { createParticles } from './particles.js';
import { playSound, toggleMute, unlockAudio } from './audio.js';
import { bindInput } from './input.js';
import { loadHighScore, saveHighScore } from './storage.js';
import { setupShot } from './shots.js';
import { createRng } from './rng.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let pixelScale = 1;
let view = { scale: 1 };

const particles = createParticles(createRng(seed + 11));
const game = createGame({
  seed,
  sound: (n) => { if (!shot) playSound(n); },
  fx: (e) => particles.emit(e),
});
game.highScore = shot ? 0 : loadHighScore();

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const s = Math.min(window.innerWidth / SCREEN.width, window.innerHeight / SCREEN.height);
  canvas.style.width = `${Math.floor(SCREEN.width * s)}px`;
  canvas.style.height = `${Math.floor(SCREEN.height * s)}px`;
  canvas.width = Math.floor(SCREEN.width * s * dpr);
  canvas.height = Math.floor(SCREEN.height * s * dpr);
  view = { scale: s * dpr };
  pixelScale = SCREEN.tableScale * view.scale;
}
window.addEventListener('resize', resize);
resize();

function render() {
  ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
  drawPanels(ctx, game);
  const shake = game.shake * 5;
  ctx.save();
  ctx.translate(SCREEN.tableX + Math.sin(game.time * 80) * shake, SCREEN.tableY + Math.cos(game.time * 70) * shake);
  ctx.scale(SCREEN.tableScale, SCREEN.tableScale);
  drawTable(ctx, game, lampStates(game.rules), particles, pixelScale);
  ctx.restore();
  if (game.state === 'attract' || game.state === 'over') {
    ctx.save();
    ctx.fillStyle = 'rgba(10,5,0,0.55)';
    ctx.fillRect(SCREEN.tableX + 40, 330, 360, 120);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffcf4a';
    ctx.font = '900 30px Verdana, sans-serif';
    ctx.fillText(game.state === 'over' ? 'GAME OVER' : 'HONEYWORKS', SCREEN.tableX + 220, 380);
    ctx.font = '700 15px Verdana, sans-serif';
    ctx.fillStyle = '#fff1c9';
    ctx.fillText(Math.sin(game.time * 4) > -0.3 ? 'PRESS ENTER OR CLICK TO PLAY' : '', SCREEN.tableX + 220, 420);
    ctx.restore();
  }
}

function start() {
  unlockAudio();
  particles.list.length = 0;
  startGame(game);
}

if (shot) {
  setupShot(game, shot);
  particles.update(1 / 60);
  render();
  document.body.dataset.ready = '1';
} else {
  bindInput(canvas, {
    any: () => unlockAudio(),
    isIdle: () => game.state === 'attract' || game.state === 'over',
    start,
    flipper: (side, down) => setFlipper(game, side, down),
    plunger: (down) => setPlunger(game, down),
    nudge: () => nudge(game),
    mute: () => toggleMute(),
    pause: () => {
      if (game.state === 'play') game.state = 'paused';
      else if (game.state === 'paused') game.state = 'play';
    },
  });
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  const frame = (now) => {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      const before = game.state;
      updateGame(game, STEP);
      particles.update(STEP);
      if (before !== 'over' && game.state === 'over') saveHighScore(game.highScore);
      acc -= STEP;
    }
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
