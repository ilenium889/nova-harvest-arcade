// Nova Harvest — game loop, state machine and screenshot presets.
import { CONFIG, SHARD_COLORS } from './config.js';
import { makeRng, pick, range } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { makeShard, burst } from './entities.js';
import { createWorld, startGame, updateWorld } from './world.js';
import { drawGame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 20261202);
const shot = params.get('shot') || '';

const rng = makeRng(seed);
const { world } = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();
// frozen=1: render a set-up scene without advancing it — for screenshots.
const frozen = params.get('frozen') === '1';

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = CONFIG.width * dpr;
  canvas.height = CONFIG.height * dpr;
  canvas.style.width = `${CONFIG.width}px`;
  canvas.style.height = `${CONFIG.height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const scale = Math.min(window.innerWidth / CONFIG.width, window.innerHeight / CONFIG.height, 1.4);
  canvas.style.transform = `scale(${scale})`;
  canvas.style.transformOrigin = 'center center';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// Screenshot presets: real renders of the game's own code in a set-up state.
function applyShot(name) {
  if (name === 'title') {
    world.mode = 'title';
    world.time = 0.1; // title prompt visible, not in its blink-off half
    return;
  }
  if (name === 'gameover') {
    startGame(world, rng);
    world.score = 24860;
    world.wave = 6;
    world.lives = 0;
    world.stats.caught = 187;
    world.mode = 'gameover';
    world.time = 0.1; // restart prompt visible
    if (world.score > world.best) world.best = world.score;
    return;
  }
  // 'action' and 'wave': a live game with a busy field, so the cover shows the game at its best.
  startGame(world, rng);
  const scene = makeRng(seed + 7);
  if (name === 'wave') {
    world.score = 31240;
    world.wave = 5;
    world.chain = 6;
    world.chainColor = 'cyan';
  } else {
    world.score = 12480;
    world.wave = 3;
    world.chain = 4;
    world.chainColor = 'amber';
  }
  world.lives = 3;
  world.catches = world.wave * 15 + 6;
  const kinds = [...SHARD_COLORS, ...SHARD_COLORS, 'gold', 'void', 'splitter', 'amber', 'cyan'];
  for (let i = 0; i < 15; i++) {
    const kind = kinds[i % kinds.length];
    const shard = makeShard(scene, world.wave, kind);
    shard.color = kind === 'gold' ? 'gold' : kind === 'void' ? 'void' : kind === 'splitter' ? 'magenta' : kind;
    shard.x = 60 + scene() * (CONFIG.width - 120);
    shard.y = 40 + scene() * 380;
    shard.vy = 90 + scene() * 60;
    world.shards.push(shard);
  }
  world.dish.x = CONFIG.width * 0.42;
  world.time = 1.0;
  world.particles.push(...burst(scene, world.dish.x + 40, 470, '#ffb02e', 10));
  world.popups.push({ x: world.dish.x + 40, y: 440, text: '+40', color: '#ffb02e', life: 0.9, maxLife: 0.9 });
}

if (shot) {
  applyShot(shot);
  // Let the preset scene settle for a frame before anyone screenshots it.
  updateWorld(world, rng, input, audio, 0.016);
  drawGame(ctx, world, rng);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (!frozen) {
    if (input.wasPressed('KeyM')) audio.toggleMute();
    if (world.mode === 'title') {
      if (input.wasPressed('Enter') || input.wasPressed('Space') || input.clicked) {
        audio.unlock();
        audio.start();
        startGame(world, rng);
      }
    } else if (world.mode === 'playing') {
      if (input.wasPressed('KeyP') || input.wasPressed('Escape')) world.mode = 'paused';
      else if (input.wasPressed('KeyR')) startGame(world, rng);
      updateWorld(world, rng, input, audio, dt);
    } else if (world.mode === 'paused') {
      if (input.wasPressed('KeyP') || input.wasPressed('Escape') || input.clicked) world.mode = 'playing';
      else if (input.wasPressed('KeyR')) startGame(world, rng);
    } else if (world.mode === 'gameover') {
      if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.clicked) {
        audio.start();
        startGame(world, rng);
      }
    }
    // The title screen twinkles even before play starts.
    world.time += dt;
  }
  drawGame(ctx, world, rng);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Exposed for play-testing and for the screenshot script to verify the state.
window.__novaharvest = { world, start: () => startGame(world, rng) };
requestAnimationFrame(frame);
