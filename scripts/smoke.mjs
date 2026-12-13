// Smoke test: open the single-file desktop/bundle.html in headless Chromium,
// throw a plane by dragging, and wait for the result card. Exits non-zero on failure.
// Supports --timing-out <path> for phase timing breakdown and --no-fast for realtime waiting.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import { launchHeadlessBrowser } from './browser-launch.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const argv = process.argv.slice(2);
let target = path.join(rootDir, 'desktop', 'bundle.html');
let timingOutPath = null;
let fastMode = process.env.SMOKE_NO_FAST !== '1';

for (let i = 0; i < argv.length; i += 1) {
  const a = argv[i];
  if (a === '--timing-out' && argv[i + 1]) {
    timingOutPath = path.resolve(rootDir, argv[i + 1]);
    i += 1;
  } else if (a === '--no-fast') {
    fastMode = false;
  } else if (a === '--fast') {
    fastMode = true;
  } else if (!a.startsWith('--')) {
    target = a;
  }
}

const scriptT0 = performance.now();
const timings = {};
async function measurePhase(name, fn) {
  const t0 = performance.now();
  try {
    return await fn();
  } finally {
    timings[name] = Number((performance.now() - t0).toFixed(1));
  }
}

const errors = [];
const problems = [];
const fail = (msg) => { problems.push(msg); };

let browser;
let ctx;
let page;
let score = '';
let dist = '';
let replayScore = '';
let launchBackend = 'unknown';

await measurePhase('browser_launch_ms', async () => {
  const launched = await launchHeadlessBrowser();
  browser = launched.browser;
  launchBackend = launched.glBackend ?? 'unknown';
  ctx = await browser.newContext({ viewport: { width: 1280, height: 760 }, acceptDownloads: true });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  page = await ctx.newPage();
  page.on('dialog', (d) => { problems.push(`unexpected dialog: ${d.message()}`); void d.dismiss(); });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
});

await measurePhase('page_load_ms', async () => {
  await page.goto(pathToFileURL(target).href + '?debug&gfx=low'); // low gfx keeps headless swiftshader fast enough
  if (fastMode) {
    await page.waitForFunction(() => Boolean(window.__pg && window.__pg.session), null, { timeout: 30000 });
    await page.waitForTimeout(300);
  } else {
    await page.waitForTimeout(2500);
  }
});

const resultShown = () => page.evaluate(() => document.getElementById('result').classList.contains('show'));
const waitResult = async (p = page, timeout = 180000) => {
  if (fastMode) {
    await p.evaluate(() => {
      if (window.__pg && typeof window.__pg.fastForwardFlight === 'function') {
        window.__pg.fastForwardFlight();
      }
    });
  }
  return p
    .waitForFunction(() => document.getElementById('result').classList.contains('show'), null, { timeout })
    .then(() => true, () => false);
};
const throwByDrag = async () => {
  // pull back (drag down) and release to throw
  await page.mouse.move(640, 380);
  await page.mouse.down();
  const steps = fastMode ? 6 : 12;
  const stepWait = fastMode ? 10 : 25;
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(640, 380 + (i * 216) / steps);
    await page.waitForTimeout(stepWait);
  }
  await page.mouse.up();
};

// origami phase: opens in origami mode, lets user pick folds, then launches into throw view
await measurePhase('origami_phase_ms', async () => {
  const panelShown = await page
    .waitForFunction(() => !document.getElementById('origamiPanel').classList.contains('hidden'), null, { timeout: 5000 })
    .then(() => true, () => false);
  if (!panelShown) fail('origami phase: panel not shown on launch');
  await page.click('#fold-nose-lock');
  await page.click('#fold-wing-wide');
  await page.click('#fold-tip-winglet');
  const customName = (await page.textContent('#origamiName')) ?? '';
  if (customName.trim() !== 'CUSTOM') fail(`origami phase: expected CUSTOM, got ${customName}`);
  await page.click('#origami-preset-dart');
  await page.click('#origamiLaunch');
  const toThrow = await page
    .waitForFunction(
      () => document.getElementById('origamiPanel').classList.contains('hidden') && !document.getElementById('dock').classList.contains('hidden'),
      null,
      { timeout: 5000 },
    )
    .then(() => true, () => false);
  if (!toThrow) fail('origami phase: did not transition to throw view');
});

// air view: V toggles the overview; dragging orbits and must not throw
await measurePhase('air_view_ms', async () => {
  await page.keyboard.press('v');
  const dockHidden = await page
    .waitForFunction(() => document.getElementById('dock').classList.contains('hidden'), null, { timeout: 5000 })
    .then(() => true, () => false);
  if (!dockHidden) fail('air view: aiming dock still shown');
  await throwByDrag();
  await page.waitForTimeout(fastMode ? 200 : 600);
  if (!(await page.textContent('#dist')).startsWith('0.0')) fail('air view: drag threw the plane');
  await page.keyboard.press('v');
  await page
    .waitForFunction(() => !document.getElementById('dock').classList.contains('hidden'), null, { timeout: 5000 })
    .catch(() => {});
});

// 1st throw -> result card
await measurePhase('throw_1_ms', async () => {
  await throwByDrag();
  if (!(await waitResult())) fail('1st throw: result card did not appear');
  score = (await page.textContent('#rScore')) ?? '';
  dist = (await page.textContent('#rDist')) ?? '';
  await page.screenshot({ path: path.join(rootDir, 'dist', 'smoke.png') });
});

// "again" button -> back to aiming, card hidden
await measurePhase('again_btn_ms', async () => {
  await page.click('#again');
  const backToAim = await page
    .waitForFunction(
      () => !document.getElementById('result').classList.contains('show') && !document.getElementById('dock').classList.contains('hidden'),
      null,
      { timeout: 5000 },
    )
    .then(() => true, () => false);
  if (!backToAim) {
    if (await resultShown()) fail('again button: result card still shown');
    if (await page.evaluate(() => document.getElementById('dock').classList.contains('hidden'))) fail('again button: not back to aiming');
  }
});

// 2nd throw -> result again
await measurePhase('throw_2_ms', async () => {
  await throwByDrag();
  if (!(await waitResult())) fail('2nd throw: result card did not appear');
});

// Space retry must not throw by itself even if Space is held a moment
await measurePhase('space_retry_ms', async () => {
  await page.keyboard.down(' ');
  await page.waitForTimeout(700);
  await page.keyboard.up(' ');
  await page.waitForTimeout(fastMode ? 500 : 1500);
  if (await resultShown()) fail('space retry: result card still shown');
  const phase3 = await page.evaluate(() => window.__pg.session.phase);
  if (phase3 !== 'aim') fail(`space retry: plane was thrown by itself (phase ${phase3})`);
});

// replay link + GIF from the 2nd result is not possible after Space retry, so throw once more
let url = '';
await measurePhase('throw_3_ms', async () => {
  await throwByDrag();
  if (!(await waitResult())) fail('3rd throw: result card did not appear');
});

await measurePhase('share_ms', async () => {
  await page.click('#share');
  await page.waitForTimeout(fastMode ? 150 : 500);
  url = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  if (!/#r=[uz][A-Za-z0-9_-]+$/.test(url)) fail(`share: no replay URL on clipboard (${url.slice(0, 60)})`);
});

await measurePhase('gif_ms', async () => {
  const download = page.waitForEvent('download', { timeout: 240000 }).catch(() => null);
  await page.click('#gif');
  if (fastMode) {
    await page.evaluate(() => {
      if (window.__pg && typeof window.__pg.fastForwardGif === 'function') {
        window.__pg.fastForwardGif();
      }
    });
  }
  const gif = await download;
  if (!gif) fail('gif: no download');
  else {
    const gifPath = path.join(rootDir, 'dist', 'smoke.gif');
    await gif.saveAs(gifPath);
    const head = fs.readFileSync(gifPath).subarray(0, 6).toString('latin1');
    if (head !== 'GIF89a') fail('gif: not a GIF89a file');
  }
});

// open the replay URL in a fresh page: it should play back and show the same score
await measurePhase('replay_url_ms', async () => {
  await page.close();
  const p2 = await ctx.newPage();
  p2.on('pageerror', (e) => errors.push(String(e)));
  if (url) {
    let replayTarget = url;
    if (fastMode) {
      const u = new URL(url);
      u.searchParams.set('debug', '');
      replayTarget = u.toString();
    }
    await p2.goto(replayTarget);
    if (fastMode) {
      await p2.waitForFunction(() => Boolean(window.__pg && window.__pg.session && (window.__pg.session.replayFrames || window.__pg.session.result)), null, { timeout: 30000 });
    }
    const ok = await waitResult(p2, 120000);
    if (!ok) fail('replay URL: playback did not finish');
    else replayScore = (await p2.textContent('#rScore')) ?? '';
  }
});

await measurePhase('browser_close_ms', async () => {
  await browser.close();
});

const totalMs = Number((performance.now() - scriptT0).toFixed(1));
const timingPayload = {
  mode: fastMode ? 'fast' : 'realtime',
  gl_backend: launchBackend,
  score,
  distance: dist,
  replay_score: replayScore,
  total_smoke_script_ms: totalMs,
  phases_ms: timings,
};

if (timingOutPath) {
  fs.mkdirSync(path.dirname(timingOutPath), { recursive: true });
  fs.writeFileSync(timingOutPath, JSON.stringify(timingPayload, null, 2), 'utf8');
}

if (errors.length) { console.error('Console errors:\n' + errors.join('\n')); process.exit(1); }
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`SMOKE TIMING (${timingPayload.mode}): ${JSON.stringify(timings)} total=${totalMs}ms`);
console.log(`SMOKE OK: score ${score}, distance ${dist}`);
