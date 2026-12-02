// Nova Harvest — take the 4 real screenshots for the bounty dossier.
// Usage: node take-screenshots.mjs
// Serves game/ from disk via request interception.
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GAME_DIR = join(ROOT, 'game');
const OUT_DIR = join(ROOT, 'screenshots');
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };

const SHOTS = [
  { name: '1-action', preset: 'action', caption: 'Wave 3 — chain x4, gold star falling, score on top' },
  { name: '2-title', preset: 'title', caption: 'Title screen with the rules and controls' },
  { name: '3-gameover', preset: 'gameover', caption: 'Game over — final score 24860 after wave 6' },
  { name: '4-wave', preset: 'wave', caption: 'Wave 5 — dense field, chain x6, splitter shards' },
];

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

for (const shot of SHOTS) {
  await page.goto(`http://novaharvest.test/index.html?shot=${shot.preset}&seed=20261202&frozen=1`);
  await page.waitForTimeout(2500); // let the scene settle (particles, twinkle)
  const path = join(OUT_DIR, `${shot.name}.jpg`);
  await page.screenshot({ path, type: 'jpeg', quality: 85 });
  const { size } = await stat(path);
  const st = await page.evaluate(() => {
    const w = window.__novaharvest.world;
    return { mode: w.mode, score: w.score, wave: w.wave, lives: w.lives, chain: w.chain, shards: w.shards.length };
  });
  console.log(`${shot.name}.jpg  ${(size / 1024).toFixed(1)} KiB  ${JSON.stringify(st)}  — ${shot.caption}`);
  if (size > 256 * 1024) console.log('  !! OVER 256 KiB LIMIT');
}
console.log('JS errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length ? 1 : 0);
