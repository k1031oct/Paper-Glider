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

const resultShown = () => page.evaluate(() => document.getElementById('result').classList.contains('show'));
const waitResult = () =>
  page.waitForFunction(() => document.getElementById('result').classList.contains('show'), null, { timeout: 90000 }).then(() => true, () => false);
const throwByDrag = async () => {
  // pull back (drag down) and release to throw
  await page.mouse.move(640, 380);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) { await page.mouse.move(640, 380 + i * 18); await page.waitForTimeout(25); }
  await page.mouse.up();
};
const fail = (msg) => { problems.push(msg); };
const problems = [];

// 1st throw -> result card
await throwByDrag();
if (!(await waitResult())) fail('1st throw: result card did not appear');
const score = await page.textContent('#rScore');
const dist = await page.textContent('#rDist');
await page.screenshot({ path: path.join(rootDir, 'dist', 'smoke.png') });

// "again" button -> back to aiming, card hidden
await page.click('#again');
await page.waitForTimeout(400);
if (await resultShown()) fail('again button: result card still shown');
if (await page.evaluate(() => document.getElementById('dock').classList.contains('hidden'))) fail('again button: not back to aiming');

// 2nd throw -> result again
await throwByDrag();
if (!(await waitResult())) fail('2nd throw: result card did not appear');

// Space retry must not throw by itself even if Space is held a moment
await page.keyboard.down(' ');
await page.waitForTimeout(700);
await page.keyboard.up(' ');
await page.waitForTimeout(500);
if (await resultShown()) fail('space retry: result card still shown');
const d3 = await page.textContent('#dist');
if (!d3.startsWith('0.0')) fail(`space retry: plane was thrown by itself (dist ${d3})`);

await browser.close();

if (errors.length) { console.error('Console errors:\n' + errors.join('\n')); process.exit(1); }
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`SMOKE OK: score ${score}, distance ${dist}`);
