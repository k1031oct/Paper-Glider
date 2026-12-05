// Smoke test: open the single-file desktop/bundle.html in headless Chromium,
// throw a plane by dragging, and wait for the result card. Exits non-zero on failure.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = process.argv[2] ?? path.join(rootDir, 'desktop', 'bundle.html');

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(pathToFileURL(target).href);
await page.waitForTimeout(2500);

// pull back (drag down) and release to throw
await page.mouse.move(640, 380);
await page.mouse.down();
for (let i = 1; i <= 12; i++) { await page.mouse.move(640, 380 + i * 18); await page.waitForTimeout(25); }
await page.mouse.up();

const shown = await page
  .waitForFunction(() => getComputedStyle(document.getElementById('result')).opacity !== '0' &&
    getComputedStyle(document.getElementById('result')).display !== 'none' &&
    document.getElementById('rScore').textContent !== '0', null, { timeout: 60000 })
  .then(() => true, () => false);
const score = await page.textContent('#rScore');
const dist = await page.textContent('#rDist');
await page.screenshot({ path: path.join(rootDir, 'dist', 'smoke.png') });
await browser.close();

if (errors.length) { console.error('Console errors:\n' + errors.join('\n')); process.exit(1); }
if (!shown) { console.error('Result card did not appear within 60 s'); process.exit(1); }
console.log(`SMOKE OK: score ${score}, distance ${dist}`);
