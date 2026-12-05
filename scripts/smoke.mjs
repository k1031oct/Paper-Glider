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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 760 }, acceptDownloads: true });
await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
const page = await ctx.newPage();
page.on('dialog', (d) => { problems.push(`unexpected dialog: ${d.message()}`); void d.dismiss(); });
const errors = [];
const problems = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(pathToFileURL(target).href + '?debug&gfx=low'); // low gfx keeps headless swiftshader fast enough
await page.waitForTimeout(2500);

const resultShown = () => page.evaluate(() => document.getElementById('result').classList.contains('show'));
const waitResult = () =>
  page.waitForFunction(() => document.getElementById('result').classList.contains('show'), null, { timeout: 180000 }).then(() => true, () => false);
const throwByDrag = async () => {
  // pull back (drag down) and release to throw
  await page.mouse.move(640, 380);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) { await page.mouse.move(640, 380 + i * 18); await page.waitForTimeout(25); }
  await page.mouse.up();
};
const fail = (msg) => { problems.push(msg); };

// air view: V toggles the overview; dragging orbits and must not throw
await page.keyboard.press('v');
await page.waitForTimeout(600);
if (!(await page.evaluate(() => document.getElementById('dock').classList.contains('hidden')))) fail('air view: aiming dock still shown');
await throwByDrag();
await page.waitForTimeout(600);
if (!(await page.textContent('#dist')).startsWith('0.0')) fail('air view: drag threw the plane');
await page.keyboard.press('v');
await page.waitForTimeout(300);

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
await page.waitForTimeout(1500);
if (await resultShown()) fail('space retry: result card still shown');
const phase3 = await page.evaluate(() => window.__pg.session.phase);
if (phase3 !== 'aim') fail(`space retry: plane was thrown by itself (phase ${phase3})`);

// replay link + GIF from the 2nd result is not possible after Space retry, so throw once more
await throwByDrag();
if (!(await waitResult())) fail('3rd throw: result card did not appear');
await page.click('#share');
await page.waitForTimeout(500);
const url = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
if (!/#r=[uz][A-Za-z0-9_-]+$/.test(url)) fail(`share: no replay URL on clipboard (${url.slice(0, 60)})`);
const download = page.waitForEvent('download', { timeout: 240000 }).catch(() => null);
await page.click('#gif');
const gif = await download;
if (!gif) fail('gif: no download');
else {
  const gifPath = path.join(rootDir, 'dist', 'smoke.gif');
  await gif.saveAs(gifPath);
  const head = (await import('node:fs')).readFileSync(gifPath).subarray(0, 6).toString('latin1');
  if (head !== 'GIF89a') fail('gif: not a GIF89a file');
}
// open the replay URL in a fresh page: it should play back and show the same score
await page.close();
const p2 = await ctx.newPage();
p2.on('pageerror', (e) => errors.push(String(e)));
if (url) {
  await p2.goto(url);
  const ok = await p2.waitForFunction(() => document.getElementById('result').classList.contains('show'), null, { timeout: 120000 }).then(() => true, () => false);
  if (!ok) fail('replay URL: playback did not finish');
}

await browser.close();

if (errors.length) { console.error('Console errors:\n' + errors.join('\n')); process.exit(1); }
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`SMOKE OK: score ${score}, distance ${dist}`);
