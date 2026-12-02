// Nova Harvest — every pixel the player sees: background, shards, dish, HUD, screens.
import { CONFIG } from './config.js';

let stars = null;
function starfield(rng) {
  if (stars) return stars;
  stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: rng() * CONFIG.width,
      y: rng() * CONFIG.height,
      r: rng() * 1.6 + 0.4,
      layer: 1 + Math.floor(rng() * 3),
      tw: rng() * Math.PI * 2,
    });
  }
  return stars;
}

function drawBackground(ctx, world, rng, time) {
  const w = CONFIG.width;
  const h = CONFIG.height;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0a0624');
  sky.addColorStop(0.55, '#120a33');
  sky.addColorStop(1, '#05030f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Two slow nebulae for a signature look.
  const neb1 = ctx.createRadialGradient(180, 130, 10, 180, 130, 260);
  neb1.addColorStop(0, 'rgba(120, 60, 220, 0.28)');
  neb1.addColorStop(1, 'rgba(120, 60, 220, 0)');
  ctx.fillStyle = neb1;
  ctx.fillRect(0, 0, w, h);
  const neb2 = ctx.createRadialGradient(800, 420, 10, 800, 420, 300);
  neb2.addColorStop(0, 'rgba(20, 160, 200, 0.20)');
  neb2.addColorStop(1, 'rgba(20, 160, 200, 0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, w, h);

  // Ringed planet, top right, far away and still.
  ctx.save();
  ctx.translate(838, 96);
  ctx.fillStyle = '#3a2a6e';
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#57419e';
  ctx.beginPath();
  ctx.arc(-10, -10, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(190, 160, 255, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 4, 58, 12, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Parallax stars, twinkling.
  for (const s of starfield(rng)) {
    const drift = (time * 6 * s.layer) % h;
    const y = (s.y + drift) % h;
    const a = 0.35 + 0.4 * Math.abs(Math.sin(time * 1.4 + s.tw));
    ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShape(ctx, shard) {
  const c = CONFIG.colors[shard.color] || '#ffffff';
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.angle);
  ctx.shadowColor = c;
  ctx.shadowBlur = 16;
  ctx.fillStyle = c;
  ctx.strokeStyle = c;
  ctx.lineWidth = 2;
  const r = shard.r;
  if (shard.kind === 'void') {
    ctx.fillStyle = '#17171f';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff2d55';
    ctx.shadowColor = '#ff2d55';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ff2d55';
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.25, r * 0.18, 0, Math.PI * 2);
    ctx.arc(r * 0.3, -r * 0.25, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (shard.kind === 'gold') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? r + 4 : r * 0.45;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  } else if (shard.color === 'cyan' || shard.kind === 'splitter' || shard.kind === 'mini') {
    // Squares and hexagons: cyan squares, magenta splitter hexagons, mini squares.
    if (shard.kind === 'splitter') {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
    }
  } else if (shard.color === 'violet') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.95, r * 0.75);
    ctx.lineTo(-r * 0.95, r * 0.75);
    ctx.closePath();
    ctx.fill();
  } else {
    // Amber circles.
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.35, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDish(ctx, world) {
  const dish = world.dish;
  const y = CONFIG.height - CONFIG.dish.yOffset;
  const half = CONFIG.dish.width / 2;
  // Motion trail.
  for (const t of dish.trail) {
    ctx.fillStyle = `rgba(125, 255, 206, ${(t.life * 0.9).toFixed(3)})`;
    ctx.fillRect(t.x - half, y - 2, CONFIG.dish.width, 5);
  }
  ctx.save();
  ctx.shadowColor = CONFIG.colors.dish;
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#0d2b22';
  ctx.strokeStyle = CONFIG.colors.dish;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(dish.x - half, y - 8);
  ctx.lineTo(dish.x - half + 10, y + 8);
  ctx.lineTo(dish.x + half - 10, y + 8);
  ctx.lineTo(dish.x + half, y - 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Energy rim: the bright lip the shards land on.
  ctx.strokeStyle = '#eafff6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(dish.x - half + 4, y - 8);
  ctx.lineTo(dish.x + half - 4, y - 8);
  ctx.stroke();
  ctx.restore();
}

// HUD: score at the top, lives in a corner, wave number — all on one screen.
function drawHud(ctx, world) {
  const w = CONFIG.width;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '700 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), w / 2, 42);
  ctx.font = '700 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('SCORE', w / 2, 18);

  // Lives, top left, as little dishes.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('LIVES', 18, 18);
  for (let i = 0; i < world.lives; i++) {
    ctx.fillStyle = CONFIG.colors.dish;
    ctx.beginPath();
    ctx.moveTo(22 + i * 26, 30);
    ctx.lineTo(30 + i * 26, 40);
    ctx.lineTo(44 + i * 26, 40);
    ctx.lineTo(52 + i * 26, 30);
    ctx.closePath();
    ctx.fill();
  }

  // Wave number, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WAVE', w - 18, 18);
  ctx.fillStyle = '#ffe14d';
  ctx.font = '700 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.wave), w - 18, 44);

  // Chain meter under the score: the risk-reward heart of the game.
  if (world.chain > 1) {
    const label = `CHAIN x${world.chain}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.colors[world.chainColor] || '#ffffff';
    ctx.font = '700 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(label, w / 2, 68);
    const barW = 120;
    const frac = world.chain / CONFIG.chainMax;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(w / 2 - barW / 2, 76, barW, 6);
    ctx.fillStyle = CONFIG.colors[world.chainColor] || '#ffffff';
    ctx.fillRect(w / 2 - barW / 2, 76, barW * frac, 6);
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 4, 20, 0.78)';
  ctx.strokeStyle = 'rgba(125, 255, 206, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTitle(ctx, world) {
  const w = CONFIG.width;
  panel(ctx, w / 2 - 300, 128, 600, 330);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7dffce';
  ctx.font = '700 58px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('NOVA HARVEST', w / 2, 196);
  ctx.fillStyle = '#ffe14d';
  ctx.font = '700 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('catch the falling nova shards', w / 2, 228);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Chain one colour in a row to grow your multiplier — up to x8.', w / 2, 272);
  ctx.fillText('Gold stars are worth 50 x chain. Void shards cost a life.', w / 2, 298);
  ctx.fillText('A missed shard breaks your chain. Every 15 catches, a new wave.', w / 2, 324);
  ctx.fillStyle = '#2ee6ff';
  ctx.font = '700 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('MOUSE or ARROW KEYS to move  •  P pause  •  M mute  •  R restart', w / 2, 366);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(world.time % 1.2 < 0.7 ? 'CLICK OR PRESS ENTER TO PLAY' : '', w / 2, 420);
  if (world.best > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST  ${world.best}`, w / 2, 444);
  }
  ctx.restore();
}

function drawPaused(ctx) {
  const w = CONFIG.width;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 2, 12, 0.6)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PAUSED', w / 2, 310);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press P to keep playing', w / 2, 348);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  const w = CONFIG.width;
  panel(ctx, w / 2 - 280, 130, 560, 320);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d7a';
  ctx.font = '700 50px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('GAME OVER', w / 2, 198);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', w / 2, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 56px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.score), w / 2, 302);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Reached wave ${world.wave}  •  Caught ${world.stats.caught} shards  •  Best ${world.best}`, w / 2, 342);
  ctx.fillStyle = '#7dffce';
  ctx.font = '700 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(world.time % 1.2 < 0.7 ? 'PRESS R OR CLICK TO PLAY AGAIN' : '', w / 2, 404);
  ctx.restore();
}

export function drawGame(ctx, world, rng) {
  const time = world.time;
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world, rng, time);
  for (const shard of world.shards) drawShape(ctx, shard);
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (world.mode !== 'title') drawDish(ctx, world);
  for (const p of world.popups) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.font = '700 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  if (world.mode !== 'title') drawHud(ctx, world);
  if (world.mode === 'title') drawTitle(ctx, world);
  if (world.mode === 'paused') drawPaused(ctx);
  if (world.mode === 'gameover') drawGameOver(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 45, 85, ${(world.flash * 0.5).toFixed(3)})`;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  }
  ctx.restore();
}
