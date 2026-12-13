// 画面撮影・描画速度計測スクリプト:
// 1. 全7機体の構え画面（見た目）と飛行中の様子をスクリーンショット撮影
// 2. 構え状態・飛行状態それぞれの requestAnimationFrame 間隔から描画速度（FPS / フレーム時間）を計測
// 評価・良し悪しの判定は一切記載しない。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchHeadlessBrowser } from './browser-launch.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRESETS = ['dart', 'glide', 'jet', 'lock', 'squid', 'hawk', 'bat'];

const args = process.argv.slice(2);
let outDir = path.join(rootDir, 'dist', 'visual');
let jsonOutPath = null;
let target = path.join(rootDir, 'desktop', 'bundle.html');
let gfx = 'low';

for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--out-dir' && args[i + 1]) {
    outDir = path.resolve(rootDir, args[i + 1]);
    i += 1;
  } else if (args[i] === '--json-out' && args[i + 1]) {
    jsonOutPath = path.resolve(rootDir, args[i + 1]);
    i += 1;
  } else if (args[i] === '--target' && args[i + 1]) {
    target = path.resolve(rootDir, args[i + 1]);
    i += 1;
  } else if (args[i] === '--gfx' && args[i + 1]) {
    gfx = args[i + 1];
    i += 1;
  }
}

fs.mkdirSync(outDir, { recursive: true });

function summarizeFrameDeltas(deltas) {
  if (!deltas.length) {
    return { samples: 0, avg_ms: 0, p50_ms: 0, p95_ms: 0, max_ms: 0, avg_fps: 0 };
  }
  const sorted = [...deltas].sort((a, b) => a - b);
  const sum = deltas.reduce((a, b) => a + b, 0);
  const avgMs = sum / deltas.length;
  const pct = (p) => sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p))];
  return {
    samples: deltas.length,
    avg_ms: Number(avgMs.toFixed(2)),
    p50_ms: Number(pct(0.5).toFixed(2)),
    p95_ms: Number(pct(0.95).toFixed(2)),
    max_ms: Number(sorted[sorted.length - 1].toFixed(2)),
    avg_fps: avgMs > 0 ? Number((1000 / avgMs).toFixed(2)) : 0,
  };
}

async function waitRaf(page, count = 4) {
  await page.evaluate(
    (n) =>
      new Promise((resolve) => {
        let i = 0;
        const step = () => {
          i += 1;
          if (i >= n) resolve();
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }),
    count,
  );
}

async function measureRaf(page, targetFrames = 45, maxMs = 4000) {
  const deltas = await page.evaluate(
    ({ n, limit }) =>
      new Promise((resolve) => {
        const out = [];
        let last = performance.now();
        const t0 = last;
        const step = (now) => {
          out.push(now - last);
          last = now;
          if (out.length >= n || now - t0 >= limit) resolve(out);
          else requestAnimationFrame(step);
        };
        requestAnimationFrame((now) => {
          last = now;
          requestAnimationFrame(step);
        });
      }),
    { n: targetFrames, limit: maxMs },
  );
  return summarizeFrameDeltas(deltas);
}

const { browser, executablePath, glBackend } = await launchHeadlessBrowser();

try {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));

  await page.goto(`${pathToFileURL(target).href}?debug&gfx=${encodeURIComponent(gfx)}&stage=1`);
  await page.waitForFunction(() => Boolean(window.__pg && document.getElementById('origamiPanel') && document.getElementById('pick-dart')), null, {
    timeout: 30000,
  });
  await waitRaf(page, 6);

  // 折り紙フェーズのスクリーンショット撮影（初期状態＋カスタム折り状態）
  const origamiCaptures = [];
  const origamiDartFile = 'origami-dart.jpg';
  await page.screenshot({
    path: path.join(outDir, origamiDartFile),
    type: 'jpeg',
    quality: 82,
  });
  origamiCaptures.push({ label: 'origami-dart', recipe: 'point-2-narrow-dihedral', image: origamiDartFile });

  await page.evaluate(() => {
    window.__pg.selectFold({ nose: 'flat', folds: 3, wing: 'medium', tip: 'winglet' });
  });
  await waitRaf(page, 5);
  const origamiCustomFile = 'origami-custom.jpg';
  await page.screenshot({
    path: path.join(outDir, origamiCustomFile),
    type: 'jpeg',
    quality: 82,
  });
  origamiCaptures.push({ label: 'origami-custom', recipe: 'flat-3-medium-winglet', image: origamiCustomFile });

  // 飛ばす画面へ遷移して従来の構え・飛行撮影と描画速度計測を行う
  await page.evaluate(() => {
    window.__pg.setOrigamiMode(false);
    window.__pg.session.selectPreset('dart');
  });
  await waitRaf(page, 6);

  const rendererInfo = await page.evaluate(() => {
    const canvas = document.getElementById('world');
    if (!(canvas instanceof HTMLCanvasElement)) return 'unknown';
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return 'no-webgl';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return String(gl.getParameter(gl.RENDERER) || 'unknown');
    return String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || gl.getParameter(gl.RENDERER) || 'unknown');
  });

  // 構え状態の描画速度計測
  const aimPerf = await measureRaf(page, 45, 4000);

  const captures = [];
  let flightPerf = null;

  for (const preset of PRESETS) {
    // 機体選択（見た目 / 構え画面）
    await page.evaluate((id) => {
      const { session } = window.__pg;
      session.resetAim();
      session.selectPreset(id);
      session.setAim(0, 0.15, 0);
      const btn = document.getElementById(`pick-${id}`);
      if (btn) btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    }, preset);
    await waitRaf(page, 5);

    const aimFile = `aim-${preset}.jpg`;
    await page.screenshot({
      path: path.join(outDir, aimFile),
      type: 'jpeg',
      quality: 82,
    });

    // 同じ投擲条件（charge=0.6, elevation=0.15, yaw=0）で発射して飛行中を撮影
    await page.evaluate((id) => {
      const { session } = window.__pg;
      session.resetAim();
      session.selectPreset(id);
      session.setAim(0.6, 0.15, 0);
      session.release();
      // 飛行中盤の見やすい位置まで物理を前進（約 1.8 秒）
      for (let i = 0; i < 54 && !session.result; i += 1) {
        session.update(1 / 30);
      }
    }, preset);
    await waitRaf(page, 5);

    const flightState = await page.evaluate(() => {
      const { session } = window.__pg;
      const v = Math.hypot(session.body.vel[0], session.body.vel[1], session.body.vel[2]);
      return {
        flight_time_s: Number(session.flightTime.toFixed(2)),
        alt_m: Number(session.body.pos[1].toFixed(2)),
        speed_ms: Number(v.toFixed(2)),
        phase: session.phase,
      };
    });

    // 代表機体（dart）の飛行中に描画速度を計測
    if (preset === 'dart') {
      flightPerf = await measureRaf(page, 45, 4000);
    }

    const flightFile = `flight-${preset}.jpg`;
    await page.screenshot({
      path: path.join(outDir, flightFile),
      type: 'jpeg',
      quality: 82,
    });

    captures.push({
      preset,
      aim_image: aimFile,
      flight_image: flightFile,
      flight_snapshot: flightState,
    });
  }

  const payload = {
    meta: {
      viewport: '960x540',
      gfx,
      stage: 'schoolyard',
      gl_backend: glBackend,
      webgl_renderer: rendererInfo,
      browser_executable: executablePath,
      page_errors: pageErrors,
    },
    render_perf: {
      aim: aimPerf,
      flight: flightPerf ?? { samples: 0, avg_ms: 0, p50_ms: 0, p95_ms: 0, max_ms: 0, avg_fps: 0 },
    },
    origami_captures: origamiCaptures,
    captures,
  };

  if (jsonOutPath) {
    fs.mkdirSync(path.dirname(jsonOutPath), { recursive: true });
    fs.writeFileSync(jsonOutPath, JSON.stringify(payload, null, 2), 'utf8');
  }

  console.log(
    `VISUAL OK: ${captures.length} presets captured, aim=${aimPerf.avg_fps}fps (${aimPerf.avg_ms}ms), flight=${payload.render_perf.flight.avg_fps}fps (${payload.render_perf.flight.avg_ms}ms)`,
  );
  if (pageErrors.length > 0) {
    console.error('Page errors:\n' + pageErrors.join('\n'));
    process.exit(1);
  }
} finally {
  await browser.close();
}
