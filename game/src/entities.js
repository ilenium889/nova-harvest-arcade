// Nova Harvest — shard, particle and popup factories. One shard, one job.
import { CONFIG, SHARD_COLORS } from './config.js';
import { pick, range } from './random.js';

// A falling shard. kind: a colour name, 'gold', 'void', 'splitter' or 'mini'.
export function makeShard(rng, wave, kind) {
  const base = CONFIG.shard.baseSpeed + wave * CONFIG.shard.speedPerWave;
  const shard = {
    kind,
    x: range(rng, 30, CONFIG.width - 30),
    y: -24,
    vy: base * range(rng, 0.85, 1.2),
    vx: 0,
    r: kind === 'mini' ? CONFIG.shard.miniRadius : CONFIG.shard.radius,
    spin: range(rng, -1.6, 1.6),
    angle: range(rng, 0, Math.PI * 2),
    phase: range(rng, 0, Math.PI * 2),
    zigzag: kind === 'gold' || rng() < 0.12 + wave * 0.02,
  };
  if (kind === 'gold') shard.vy = base * CONFIG.shard.goldSpeed;
  if (kind === 'void') shard.vy = base * 0.9;
  return shard;
}

// Two small shards burst out of a caught splitter, in the colour it splits into.
export function splitShard(rng, parent) {
  const color = pick(rng, SHARD_COLORS);
  return [
    { kind: 'mini', color, x: parent.x - 14, y: parent.y, vy: parent.vy * 1.25, vx: -70, r: CONFIG.shard.miniRadius, spin: 3, angle: 0, phase: 0, zigzag: false },
    { kind: 'mini', color, x: parent.x + 14, y: parent.y, vy: parent.vy * 1.25, vx: 70, r: CONFIG.shard.miniRadius, spin: -3, angle: 0, phase: 0, zigzag: false },
  ];
}

// A coloured spark from a catch or an explosion.
export function makeParticle(rng, x, y, color, speed) {
  const a = range(rng, 0, Math.PI * 2);
  const v = range(rng, speed * 0.3, speed);
  return {
    x, y,
    vx: Math.cos(a) * v,
    vy: Math.sin(a) * v - 40,
    life: range(rng, 0.35, 0.8),
    maxLife: 0.8,
    size: range(rng, 2, 5),
    color,
  };
}

export function burst(rng, x, y, color, count) {
  const out = [];
  for (let i = 0; i < count; i++) out.push(makeParticle(rng, x, y, color, 260));
  return out;
}

// Floating "+30" text that rises and fades above a catch.
export function makePopup(x, y, text, color) {
  return { x, y, text, color, life: 0.9, maxLife: 0.9 };
}
