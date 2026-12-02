// Nova Harvest — headless play test: loads the game, plays it for real, reports errors.
// Usage: node test-game.mjs
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GAME_DIR = join(ROOT, 'game');
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };

const browser = await chromium.launch({ executablePath: '/opt/hatch/bin/hatch-chromium-sandbox' });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.route('**/*', async (route) => {
  const url = new URL(route.request().url());
  if (url.origin !== 'http://novaharvest.test') return route.continue();
  const file = join(GAME_DIR, url.pathname === '/' ? 'index.html' : url.pathname);
  if (!file.startsWith(GAME_DIR) || !existsSync(file)) return route.fulfill({ status: 404, body: 'nf' });
  return route.fulfill({ status: 200, contentType: MIME[extname(file)] || 'application/octet-stream', body: await readFile(file) });
});

const state = () => page.evaluate(() => {
  const w = window.__novaharvest.world;
  return { mode: w.mode, score: w.score, lives: w.lives, wave: w.wave, chain: w.chain, shards: w.shards.length, particles: w.particles.length };
});

// 1. Title screen loads, no errors.
await page.goto('http://novaharvest.test/index.html');
await page.waitForTimeout(800);
console.log('title:    ', JSON.stringify(await state()));

// 2. Enter starts the game; arrow keys move the dish.
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(500);
await page.keyboard.up('ArrowRight');
await page.keyboard.down('ArrowLeft');
await page.waitForTimeout(400);
await page.keyboard.up('ArrowLeft');
console.log('playing:  ', JSON.stringify(await state()));

// 3. Play with the mouse for 6 seconds: sweep the dish across the field.
const dish = await page.evaluate(() => ({ x: window.__novaharvest.world.dish.x, y: 640 - 54 }));
for (let i = 0; i < 12; i++) {
  const x = 100 + i * 70;
  await page.mouse.move(40 + x * 1.25, (640 - 54) * 1.25, { steps: 4 });
  await page.waitForTimeout(500);
}
const after = await state();
console.log('after play:', JSON.stringify(after));
if (after.score <= 0) console.log('  !! SCORE NEVER MOVED — catching may be broken');
if (after.shards === 0) console.log('  !! NO SHARDS ON SCREEN — spawning may be broken');

// 4. Pause and resume.
await page.keyboard.press('KeyP');
await page.waitForTimeout(200);
console.log('paused:   ', JSON.stringify(await state()));
await page.keyboard.press('KeyP');
await page.waitForTimeout(200);
console.log('resumed:  ', JSON.stringify(await state()));

// 5. Force game over (lives to 0 via the exposed state) and restart with R.
await page.evaluate(() => { const w = window.__novaharvest.world; w.lives = 1; });
await page.evaluate(() => {
  const w = window.__novaharvest.world;
  w.shards.push({ kind: 'void', color: 'void', x: w.dish.x, y: 640 - 54 - 10, vy: 50, vx: 0, r: 15, spin: 0, angle: 0, phase: 0, zigzag: false });
});
await page.waitForTimeout(600);
console.log('gameover: ', JSON.stringify(await state()));
await page.keyboard.press('KeyR');
await page.waitForTimeout(300);
console.log('restart:  ', JSON.stringify(await state()));

console.log('JS errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length ? 1 : 0);
