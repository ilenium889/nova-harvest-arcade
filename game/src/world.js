// Nova Harvest — game state, rules, waves and scoring. The whole game in one state.
import { CONFIG, SHARD_COLORS } from './config.js';
import { makeRng, pick, range } from './random.js';
import { makeShard, splitShard, burst, makePopup } from './entities.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    mode: 'title', // title | playing | paused | gameover
    time: 0,
    score: 0,
    best: 0,
    lives: CONFIG.lives,
    wave: 1,
    chain: 0,
    chainColor: null,
    catches: 0,
    catchesThisWave: 0,
    shards: [],
    particles: [],
    popups: [],
    spawnTimer: 0.6,
    shake: 0,
    flash: 0,
    dish: { x: CONFIG.width / 2, vx: 0, trail: [] },
    stats: { caught: 0, missed: 0, voidHits: 0, goldCaught: 0 },
  };
  try {
    world.best = Number(window.localStorage.getItem('nova-harvest-best') || 0) || 0;
  } catch {
    world.best = 0;
  }
  return { world, rng };
}

export function startGame(world, rng) {
  world.mode = 'playing';
  world.score = 0;
  world.lives = CONFIG.lives;
  world.wave = 1;
  world.chain = 0;
  world.chainColor = null;
  world.catches = 0;
  world.catchesThisWave = 0;
  world.shards = [];
  world.particles = [];
  world.popups = [];
  world.spawnTimer = 0.5;
  world.shake = 0;
  world.flash = 0;
  world.dish.x = CONFIG.width / 2;
  world.dish.vx = 0;
  world.dish.trail = [];
  world.stats = { caught: 0, missed: 0, voidHits: 0, goldCaught: 0 };
}

function saveBest(world) {
  if (world.score > world.best) {
    world.best = world.score;
    try {
      window.localStorage.setItem('nova-harvest-best', String(world.best));
    } catch {
      // Storage unavailable (private mode, file://): best lives for this session only.
    }
  }
}

function spawnInterval(wave) {
  return Math.max(CONFIG.shard.spawnMin, CONFIG.shard.spawnStart - wave * CONFIG.shard.spawnPerWave);
}

// Pick the next falling shard: mostly colours, sometimes gold, void or a splitter.
function pickShardKind(rng, wave) {
  const roll = rng();
  if (roll < 0.055) return 'gold';
  if (roll < 0.055 + Math.min(0.16, 0.05 + wave * 0.018)) return 'void';
  if (roll < 0.20 && wave >= 2) return 'splitter';
  return pick(rng, SHARD_COLORS);
}

function spawnShard(world, rng) {
  const kind = pickShardKind(rng, world.wave);
  const shard = makeShard(rng, world.wave, kind);
  if (kind !== 'gold' && kind !== 'void' && kind !== 'splitter') shard.color = kind;
  if (kind === 'splitter') shard.color = 'magenta';
  if (kind === 'gold') shard.color = 'gold';
  if (kind === 'void') shard.color = 'void';
  world.shards.push(shard);
}

function awardPoints(world, rng, shard, x, y) {
  const base = shard.kind === 'gold' ? CONFIG.points.gold : shard.kind === 'mini' ? CONFIG.points.mini : CONFIG.points.normal;
  const pts = base * Math.max(1, world.chain);
  world.score += pts;
  world.popups.push(makePopup(x, y - 18, `+${pts}`, CONFIG.colors[shard.color] || '#ffffff'));
  world.particles.push(...burst(rng, x, y, CONFIG.colors[shard.color] || '#ffffff', shard.kind === 'gold' ? 22 : 12));
}

// Catching the same colour twice in a row grows the chain; any other colour resets it.
function growChain(world, color) {
  if (world.chainColor === color) {
    world.chain = Math.min(CONFIG.chainMax, world.chain + 1);
  } else {
    world.chain = 1;
    world.chainColor = color;
  }
}

function breakChain(world) {
  world.chain = 0;
  world.chainColor = null;
}

function loseLife(world, rng, audio) {
  world.lives -= 1;
  world.stats.voidHits += 1;
  world.shake = 14;
  world.flash = 0.55;
  breakChain(world);
  audio.voidShard();
  if (world.lives <= 0) {
    world.mode = 'gameover';
    saveBest(world);
    audio.gameOver();
  }
}

function catchShard(world, rng, audio, shard) {
  world.catches += 1;
  world.catchesThisWave += 1;
  world.stats.caught += 1;
  if (shard.kind === 'void') {
    world.particles.push(...burst(rng, shard.x, shard.y, '#ff2d55', 26));
    loseLife(world, rng, audio);
    return;
  }
  if (shard.kind === 'gold') {
    world.stats.goldCaught += 1;
    growChain(world, 'gold');
    awardPoints(world, rng, shard, shard.x, shard.y);
    audio.goldShard();
  } else if (shard.kind === 'splitter') {
    growChain(world, 'magenta');
    awardPoints(world, rng, shard, shard.x, shard.y);
    audio.catchShard(world.chain);
    for (const mini of splitShard(rng, shard)) world.shards.push(mini);
  } else {
    growChain(world, shard.color);
    awardPoints(world, rng, shard, shard.x, shard.y);
    audio.catchShard(world.chain);
  }
  if (world.catchesThisWave >= CONFIG.waveCatchTarget) {
    world.wave += 1;
    world.catchesThisWave = 0;
    audio.waveUp();
    world.popups.push(makePopup(CONFIG.width / 2, 180, `WAVE ${world.wave}`, '#ffe14d'));
  }
}

function moveDish(world, input, dt) {
  const dish = world.dish;
  const half = CONFIG.dish.width / 2;
  if (input.mouseActive && input.mouseX !== null) {
    // Mouse answers in the same frame: the dish chases the pointer.
    const target = Math.max(half, Math.min(CONFIG.width - half, input.mouseX));
    const dx = target - dish.x;
    dish.vx = dx / Math.max(dt, 0.001);
    dish.x = target;
  } else {
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    dish.vx += dir * CONFIG.dish.accel * dt;
    dish.vx *= Math.pow(CONFIG.dish.friction, dt * 60);
    if (dir === 0 && Math.abs(dish.vx) < 12) dish.vx = 0;
    dish.x += dish.vx * dt;
    dish.x = Math.max(half, Math.min(CONFIG.width - half, dish.x));
    if (dish.x === half || dish.x === CONFIG.width - half) dish.vx = 0;
  }
  dish.trail.push({ x: dish.x, life: 0.25 });
  if (dish.trail.length > 14) dish.trail.shift();
}

export function updateWorld(world, rng, input, audio, dt) {
  // world.time advances once per frame in main.js, never here, so the clock never runs double.
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.8);
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const p of world.popups) {
    p.y -= 42 * dt;
    p.life -= dt;
  }
  world.popups = world.popups.filter((p) => p.life > 0);
  for (const t of world.dish.trail) t.life -= dt;
  world.dish.trail = world.dish.trail.filter((t) => t.life > 0);

  if (world.mode !== 'playing') return;

  moveDish(world, input, dt);

  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    spawnShard(world, rng);
    world.spawnTimer = spawnInterval(world.wave) * range(rng, 0.75, 1.25);
  }

  const dishY = CONFIG.height - CONFIG.dish.yOffset;
  const half = CONFIG.dish.width / 2;
  const kept = [];
  for (const shard of world.shards) {
    shard.angle += shard.spin * dt;
    shard.y += shard.vy * dt;
    shard.x += shard.vx * dt;
    if (shard.zigzag) shard.x += Math.sin(world.time * 3.2 + shard.phase) * CONFIG.shard.zigzagAmp * dt;
    if (shard.x < 16) shard.x = 16;
    if (shard.x > CONFIG.width - 16) shard.x = CONFIG.width - 16;

    // Caught: inside the dish's band and over the dish.
    if (shard.y > dishY - 14 && shard.y < dishY + 16 && Math.abs(shard.x - world.dish.x) < half + shard.r * 0.6) {
      catchShard(world, rng, audio, shard);
      if (world.mode !== 'playing') return;
      continue;
    }
    // Missed: a good shard slipping past breaks the chain; a void one is a relief.
    if (shard.y > CONFIG.height + 30) {
      if (shard.kind !== 'void' && shard.kind !== 'mini') {
        world.stats.missed += 1;
        breakChain(world);
      }
      continue;
    }
    kept.push(shard);
  }
  world.shards = kept;
}
