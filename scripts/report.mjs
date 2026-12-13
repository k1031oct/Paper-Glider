// レポート生成スクリプト:
// smoke テスト・専用物理測定（距離/滞空/安定性/速度変化）・画面撮影＆描画速度計測・ビルドサイズ計測を実行し、
// 結果をそのまま reports/YYYY-MM-DD-<shortHash>.md（同日同ハッシュ既存時は連番）と
// reports/latest.md に書き出す。前回レポートとの数値差分も評価なしで出力する。
// 良し悪しの判定・評価・感想は一切記載しない。
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const reportsDir = path.join(rootDir, 'reports');
const assetsRootDir = path.join(reportsDir, 'assets');
fs.mkdirSync(reportsDir, { recursive: true });
fs.mkdirSync(assetsRootDir, { recursive: true });

function gitOutput(args) {
  try {
    return execFileSync('git', args, { cwd: rootDir, encoding: 'utf8' }).trim();
  } catch (err) {
    return `(git error: ${err instanceof Error ? err.message : String(err)})`;
  }
}

function nowJstParts(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  const dateStr = `${parts.year}-${parts.month}-${parts.day}`;
  const timeStr = `${parts.hour}:${parts.minute}:${parts.second}`;
  return { dateStr, timestampJst: `${dateStr} ${timeStr} JST` };
}

function nextReportBase(dateStr, shortHash) {
  const safeHash = shortHash.replace(/[^0-9a-fA-F_-]/g, '') || 'unknown';
  const base = `${dateStr}-${safeHash}`;
  if (!fs.existsSync(path.join(reportsDir, `${base}.md`))) return base;
  let seq = 2;
  while (true) {
    const candidate = `${base}-${seq}`;
    if (!fs.existsSync(path.join(reportsDir, `${candidate}.md`))) return candidate;
    seq += 1;
  }
}

function findPreviousBaseline(currentBase) {
  const entries = fs
    .readdirSync(reportsDir)
    .filter((f) => /^\d{4}-\d{2}-\d{2}-.+\.md$/.test(f))
    .map((f) => {
      const base = f.replace(/\.md$/, '');
      const fullPath = path.join(reportsDir, f);
      const stat = fs.statSync(fullPath);
      return { base, file: f, fullPath, mtimeMs: stat.mtimeMs };
    })
    .filter((e) => e.base !== currentBase)
    .sort((a, b) => b.mtimeMs - a.mtimeMs || b.base.localeCompare(a.base));

  if (entries.length === 0) return null;
  const prev = entries[0];
  const jsonPath = path.join(assetsRootDir, prev.base, 'data.json');
  if (fs.existsSync(jsonPath)) {
    try {
      const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      return { report_file: prev.file, base: prev.base, source: 'json', data };
    } catch {
      // フォールバックへ
    }
  }

  // 過去の Markdown レポートから飛行測定テーブルをパースして復元
  try {
    const text = fs.readFileSync(prev.fullPath, 'utf8');
    const runs = [];
    const lines = text.split(/\r?\n/);
    let inTable = false;
    let headers = [];
    for (const line of lines) {
      if (line.startsWith('### ステージ × 機体 飛行測定結果')) {
        inTable = true;
        headers = [];
        continue;
      }
      if (inTable) {
        if (!line.startsWith('|')) {
          if (headers.length > 0) inTable = false;
          continue;
        }
        const cells = line
          .split('|')
          .slice(1, -1)
          .map((c) => c.trim());
        if (headers.length === 0) {
          headers = cells;
          continue;
        }
        if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
        const row = {};
        for (let i = 0; i < headers.length; i += 1) {
          const k = headers[i];
          const v = cells[i];
          if (k === 'stage' || k === 'preset' || k === 'end_reason') {
            row[k] = v;
          } else if (v === 'null' || v === '' || v === undefined) {
            row[k] = null;
          } else {
            const num = Number(v);
            row[k] = Number.isFinite(num) ? num : v;
          }
        }
        if (row.stage && row.preset) runs.push(row);
      }
    }
    return {
      report_file: prev.file,
      base: prev.base,
      source: 'markdown',
      data: {
        meta: { report_file: prev.file },
        measure: { runs },
      },
    };
  } catch {
    return null;
  }
}

function collectBuildSizes() {
  const targets = [];
  const addFile = (relPath) => {
    const abs = path.join(rootDir, relPath);
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) return;
    const buf = fs.readFileSync(abs);
    const gz = zlib.gzipSync(buf, { level: 9 });
    targets.push({
      file: relPath.replace(/\\/g, '/'),
      raw_bytes: buf.length,
      raw_kb: Number((buf.length / 1024).toFixed(2)),
      gzip_bytes: gz.length,
      gzip_kb: Number((gz.length / 1024).toFixed(2)),
    });
  };

  addFile('dist/web/index.html');
  const webAssetsDir = path.join(rootDir, 'dist', 'web', 'assets');
  if (fs.existsSync(webAssetsDir)) {
    const assetFiles = fs.readdirSync(webAssetsDir).sort();
    for (const f of assetFiles) {
      addFile(path.join('dist', 'web', 'assets', f));
    }
  }
  addFile('desktop/bundle.html');
  addFile('dist/win-64/PaperGlider.exe');
  return targets;
}

function runStep(name, command, args) {
  const startedAt = nowJstParts().timestampJst;
  const t0 = performance.now();
  const isWin = process.platform === 'win32';
  const res = spawnSync(command, args, {
    cwd: rootDir,
    encoding: 'utf8',
    shell: isWin,
    maxBuffer: 20 * 1024 * 1024,
  });
  const durationMs = performance.now() - t0;
  const finishedAt = nowJstParts().timestampJst;
  const exitCode = res.status ?? (res.error ? 1 : 0);
  const spawnError = res.error ? String(res.error) : '';
  return {
    name,
    commandLine: `${command} ${args.join(' ')}`,
    startedAt,
    finishedAt,
    durationMs,
    exitCode,
    signal: res.signal ?? null,
    stdout: (res.stdout ?? '').replace(/\r\n/g, '\n').trimEnd(),
    stderr: [spawnError, (res.stderr ?? '').replace(/\r\n/g, '\n').trimEnd()].filter(Boolean).join('\n'),
  };
}

function fmtSigned(curr, prev, digits = 2) {
  if (typeof curr !== 'number' || typeof prev !== 'number' || !Number.isFinite(curr) || !Number.isFinite(prev)) {
    return 'n/a';
  }
  const d = curr - prev;
  const fixed = Math.abs(d) < 0.5 * Math.pow(10, -digits) ? (0).toFixed(digits) : d.toFixed(digits);
  return `${d >= 0 || Number(fixed) === 0 ? '+' : ''}${fixed}`;
}

const { dateStr, timestampJst } = nowJstParts();
const shortHash = gitOutput(['rev-parse', '--short', 'HEAD']);
const fullHash = gitOutput(['rev-parse', 'HEAD']);
const branch = gitOutput(['rev-parse', '--abbrev-ref', 'HEAD']);
const commitSubject = gitOutput(['log', '-1', '--pretty=%s']);
const workingTreeStatus = gitOutput(['status', '--short']);

const recordBase = nextReportBase(dateStr, shortHash);
const recordPath = path.join(reportsDir, `${recordBase}.md`);
const latestPath = path.join(reportsDir, 'latest.md');
const runAssetsDir = path.join(assetsRootDir, recordBase);
fs.mkdirSync(runAssetsDir, { recursive: true });

const prevBaseline = findPreviousBaseline(recordBase);

const smokeJsonPath = path.join(runAssetsDir, '_smoke.json');
const measureJsonPath = path.join(runAssetsDir, '_measure.json');
const visualJsonPath = path.join(runAssetsDir, '_visual.json');

const smokeBuildStep = runStep('smoke_build', 'node', ['scripts/build-win.mjs', '--bundle-only']);
const smokeRunStep =
  smokeBuildStep.exitCode === 0
    ? runStep('smoke_run', 'node', ['scripts/smoke.mjs', '--timing-out', path.relative(rootDir, smokeJsonPath)])
    : {
        name: 'smoke_run',
        commandLine: `node scripts/smoke.mjs --timing-out ${path.relative(rootDir, smokeJsonPath)}`,
        startedAt: smokeBuildStep.finishedAt,
        finishedAt: smokeBuildStep.finishedAt,
        durationMs: 0,
        exitCode: smokeBuildStep.exitCode,
        signal: null,
        stdout: '(skipped because build failed)',
        stderr: '',
      };

const smokeStep = {
  name: 'smoke',
  commandLine: `${smokeBuildStep.commandLine} && ${smokeRunStep.commandLine}`,
  startedAt: smokeBuildStep.startedAt,
  finishedAt: smokeRunStep.finishedAt,
  durationMs: smokeBuildStep.durationMs + smokeRunStep.durationMs,
  exitCode: smokeBuildStep.exitCode !== 0 ? smokeBuildStep.exitCode : smokeRunStep.exitCode,
  signal: smokeRunStep.signal ?? smokeBuildStep.signal,
  stdout: [smokeBuildStep.stdout, smokeRunStep.stdout].filter(Boolean).join('\n'),
  stderr: [smokeBuildStep.stderr, smokeRunStep.stderr].filter(Boolean).join('\n'),
};

const steps = [
  smokeStep,
  runStep('measure', 'node', ['scripts/measure.mjs', '--json-out', path.relative(rootDir, measureJsonPath)]),
  runStep('visual', 'node', [
    'scripts/visual.mjs',
    '--out-dir',
    path.relative(rootDir, runAssetsDir),
    '--json-out',
    path.relative(rootDir, visualJsonPath),
  ]),
];

const buildSizes = collectBuildSizes();

let smokeTimingData = null;
if (fs.existsSync(smokeJsonPath)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(smokeJsonPath, 'utf8'));
    smokeTimingData = {
      ...parsed,
      build_bundle_ms: Number(smokeBuildStep.durationMs.toFixed(1)),
      total_with_build_ms: Number(smokeStep.durationMs.toFixed(1)),
    };
  } catch {
    smokeTimingData = null;
  }
  fs.rmSync(smokeJsonPath, { force: true });
}

let measureData = null;
if (fs.existsSync(measureJsonPath)) {
  try {
    measureData = JSON.parse(fs.readFileSync(measureJsonPath, 'utf8'));
  } catch {
    measureData = null;
  }
  fs.rmSync(measureJsonPath, { force: true });
}

let visualData = null;
if (fs.existsSync(visualJsonPath)) {
  try {
    visualData = JSON.parse(fs.readFileSync(visualJsonPath, 'utf8'));
  } catch {
    visualData = null;
  }
  fs.rmSync(visualJsonPath, { force: true });
}

const failedSteps = steps.filter((s) => s.exitCode !== 0);
const overallStatus = failedSteps.length === 0 ? 'EXIT_0' : 'FAILED';

// 構造化データを保存（次回以降の差分計算用）
const structuredData = {
  meta: {
    report_file: `${recordBase}.md`,
    executed_at: timestampJst,
    branch,
    commit: fullHash,
    short_hash: shortHash,
    commit_subject: commitSubject,
    working_tree_dirty: workingTreeStatus.length > 0,
    overall_status: overallStatus,
  },
  steps: steps.map((s) => ({
    name: s.name,
    command: s.commandLine,
    exit_code: s.exitCode,
    duration_ms: Number(s.durationMs.toFixed(1)),
  })),
  build_sizes: buildSizes,
  smoke_timing: smokeTimingData,
  render_perf: visualData?.render_perf ?? null,
  visual_meta: visualData?.meta ?? null,
  measure: measureData,
};
fs.writeFileSync(path.join(runAssetsDir, 'data.json'), JSON.stringify(structuredData, null, 2), 'utf8');

const md = [];
md.push(`# Measurement Report (${dateStr} / ${shortHash})`);
md.push('');
md.push('## メタ情報');
md.push(`- executed_at: ${timestampJst}`);
md.push(`- branch: ${branch}`);
md.push(`- commit: ${fullHash} (${shortHash})`);
md.push(`- commit_subject: ${commitSubject}`);
md.push(`- working_tree_dirty: ${workingTreeStatus.length > 0 ? 'true' : 'false'}`);
md.push(`- overall_status: ${overallStatus}`);
md.push(`- previous_report: ${prevBaseline ? prevBaseline.report_file : '(none)'}`);
md.push('');

md.push('## 物理モデル実装仕様（剛性・形状ごとの空力特性）');
md.push('- 翼剛性・弾塑性たわみ（コミット `b4f0e35` 以降）:');
md.push('  - `src/sim/GliderModel.ts`: 各機体の形状（`halfSpan`, `rootChord`, `rootWingPly`, `meanWingPly`, `keelDepth`, `wingletHeight`）から片持ち梁ベースで `bendingStiffness`, `torsionalStiffness`, `yieldAngleRad`, `naturalFreq` を算出。');
md.push('  - `src/sim/GliderBody.ts`: 投擲パルスの慣性・座屈曲げモーメントと飛行中の空力曲げモーメントから、弾塑性たわみ（`wingFlex`, `wingPlasticFlex`）および翼端ねじり（`wingTwist`）を更新し、パネルの法線・位置・追加抗力（`flexDrag`）へ反映。');
md.push('- 形状由来の空力メカニズム:');
md.push('  - `src/sim/GliderModel.ts`: ウイングレットのエンドプレート効果による有効アスペクト比（`effectiveAspectRatio`）と横流れ遮断率（`wingletFactor`）、前縁後退角（`sweepRad`）・テーパー比（`taperRatio`）・実効摩擦抗力係数（`skinFriction`）、翼根折り重なり厚み（`rootWingPly`）に基づく失速開始角（`stallStart`）・剥離遷移幅（`stallWidth`）を形状から自動算出。');
md.push('  - `src/sim/GliderBody.ts`: 有限翼の有効アスペクト比による誘導抗力低減（前縁吸引）、高速域の強後退デルタ翼の前縁渦揚力・渦吸引、横滑り時の翼端クロスフロー損失（ウイングレットによる遮断）をパネル空力へ反映。');
md.push('  - `src/sim/Stage.ts`: 既存3ステージの風特性を調整（`schoolyard`: `[0.55, 0, 0.1]`, `yard`: `[1.1, 0, -0.5]`, `gym`: `[0.9, 0, 1.8]`）。');
md.push('');

md.push('## 実行サマリ');
md.push('| step | command | exit_code | duration_ms |');
md.push('| --- | --- | ---: | ---: |');
for (const s of steps) {
  md.push(`| ${s.name} | \`${s.commandLine}\` | ${s.exitCode} | ${s.durationMs.toFixed(1)} |`);
}
md.push('');

if (failedSteps.length > 0) {
  md.push('## 失敗記録');
  for (const s of failedSteps) {
    md.push(`- step: ${s.name}`);
    md.push(`  - command: \`${s.commandLine}\``);
    md.push(`  - exit_code: ${s.exitCode}`);
    if (s.signal) md.push(`  - signal: ${s.signal}`);
    const reason = s.stderr || s.stdout || '(no output)';
    md.push('  - output:');
    md.push('```text');
    md.push(reason);
    md.push('```');
  }
  md.push('');
}

md.push('## smoke 時間内訳と高速化前後比較');
const smokeBaselineBeforePath = path.join(assetsRootDir, 'smoke-baseline-before.json');
let smokeBefore = null;
if (fs.existsSync(smokeBaselineBeforePath)) {
  try {
    smokeBefore = JSON.parse(fs.readFileSync(smokeBaselineBeforePath, 'utf8'));
  } catch {
    smokeBefore = null;
  }
}

if (!smokeTimingData) {
  md.push('- (smoke timing data not produced)');
} else {
  md.push(`- mode: ${smokeTimingData.mode}`);
  md.push(`- gl_backend: ${smokeTimingData.gl_backend}`);
  md.push(`- score: ${smokeTimingData.score} / distance: ${smokeTimingData.distance} / replay_score: ${smokeTimingData.replay_score}`);
  if (smokeBefore?.prev_report_file && typeof smokeBefore?.prev_report_total_ms === 'number') {
    md.push(`- reference_before_report: ${smokeBefore.prev_report_file} (${smokeBefore.prev_report_total_ms.toFixed(1)} ms)`);
  }
  md.push('');
  md.push('| phase | before_ms (realtime) | after_ms (current) | Δms |');
  md.push('| --- | ---: | ---: | ---: |');
  const beforePhases = smokeBefore?.phases_ms ?? {};
  const afterPhases = smokeTimingData.phases_ms ?? {};
  const phaseKeys = [
    ['build_bundle_ms', smokeBefore?.build_bundle_ms, smokeTimingData.build_bundle_ms],
    ...Array.from(new Set([...Object.keys(beforePhases), ...Object.keys(afterPhases)])).map((k) => [
      k,
      beforePhases[k],
      afterPhases[k],
    ]),
    ['total_smoke_script_ms', smokeBefore?.total_smoke_script_ms, smokeTimingData.total_smoke_script_ms],
    ['total_with_build_ms', smokeBefore?.total_with_build_ms, smokeTimingData.total_with_build_ms],
  ];
  for (const [k, bVal, aVal] of phaseKeys) {
    const bStr = typeof bVal === 'number' ? bVal.toFixed(1) : 'n/a';
    const aStr = typeof aVal === 'number' ? aVal.toFixed(1) : 'n/a';
    md.push(`| ${k} | ${bStr} | ${aStr} | ${fmtSigned(aVal, bVal, 1)} |`);
  }
}
md.push('');

md.push('## ビルドサイズ');
if (buildSizes.length === 0) {
  md.push('- (build artifacts not found)');
} else {
  md.push('| file | raw_kb | gzip_kb | raw_bytes | gzip_bytes |');
  md.push('| --- | ---: | ---: | ---: | ---: |');
  for (const b of buildSizes) {
    md.push(`| ${b.file} | ${b.raw_kb.toFixed(2)} | ${b.gzip_kb.toFixed(2)} | ${b.raw_bytes} | ${b.gzip_bytes} |`);
  }
}
md.push('');

md.push('## 描画速度');
if (!visualData) {
  md.push('- (visual measurement did not produce data)');
} else {
  const vm = visualData.meta;
  const rp = visualData.render_perf;
  md.push(`- viewport: ${vm.viewport}`);
  md.push(`- gfx: ${vm.gfx}`);
  md.push(`- stage: ${vm.stage}`);
  md.push(`- gl_backend: ${vm.gl_backend}`);
  md.push(`- webgl_renderer: ${vm.webgl_renderer}`);
  md.push('');
  md.push('| phase | samples | avg_fps | avg_ms | p50_ms | p95_ms | max_ms |');
  md.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const [phase, stat] of [
    ['aim', rp.aim],
    ['flight', rp.flight],
  ]) {
    md.push(
      `| ${phase} | ${stat.samples} | ${stat.avg_fps.toFixed(2)} | ${stat.avg_ms.toFixed(2)} | ${stat.p50_ms.toFixed(2)} | ${stat.p95_ms.toFixed(2)} | ${stat.max_ms.toFixed(2)} |`,
    );
  }
}
md.push('');

md.push('## 前回との差分');
if (!prevBaseline) {
  md.push('- 比較対象の前回レポートなし');
} else {
  md.push(`- baseline: ${prevBaseline.report_file} (source: ${prevBaseline.source})`);
  md.push('');

  // ビルドサイズ差分
  const prevBuild = prevBaseline.data?.build_sizes;
  if (Array.isArray(prevBuild) && prevBuild.length > 0 && buildSizes.length > 0) {
    const prevByKey = new Map(
      prevBuild.map((b) => [b.file.replace(/\/index-[A-Za-z0-9_-]+\.js$/, '/index-*.js'), b]),
    );
    md.push('### ビルドサイズ差分');
    md.push('| file | Δraw_kb | Δgzip_kb | Δraw_bytes |');
    md.push('| --- | ---: | ---: | ---: |');
    for (const b of buildSizes) {
      const key = b.file.replace(/\/index-[A-Za-z0-9_-]+\.js$/, '/index-*.js');
      const pb = prevByKey.get(key);
      md.push(
        `| ${b.file} | ${fmtSigned(b.raw_kb, pb?.raw_kb, 2)} | ${fmtSigned(b.gzip_kb, pb?.gzip_kb, 2)} | ${fmtSigned(b.raw_bytes, pb?.raw_bytes, 0)} |`,
      );
    }
    md.push('');
  }

  // 描画速度差分
  const prevPerf = prevBaseline.data?.render_perf;
  if (prevPerf && visualData?.render_perf) {
    md.push('### 描画速度差分');
    md.push('| phase | Δavg_fps | Δavg_ms | Δp95_ms |');
    md.push('| --- | ---: | ---: | ---: |');
    for (const phase of ['aim', 'flight']) {
      const curr = visualData.render_perf[phase];
      const prev = prevPerf[phase];
      md.push(
        `| ${phase} | ${fmtSigned(curr?.avg_fps, prev?.avg_fps, 2)} | ${fmtSigned(curr?.avg_ms, prev?.avg_ms, 2)} | ${fmtSigned(curr?.p95_ms, prev?.p95_ms, 2)} |`,
      );
    }
    md.push('');
  }

  // 飛行測定差分
  const prevRuns = prevBaseline.data?.measure?.runs;
  const currRuns = measureData?.runs;
  if (Array.isArray(prevRuns) && Array.isArray(currRuns) && prevRuns.length > 0 && currRuns.length > 0) {
    const prevMap = new Map(prevRuns.map((r) => [`${r.stage}::${r.preset}`, r]));
    md.push('### ステージ × 機体 飛行測定差分');
    md.push(
      '| stage | preset | Δdistance_m | Δflight_time_s | Δmax_alt_m | Δscore | Δpitch_std_deg | Δroll_std_deg | Δmax_lat_m | Δv_avg_ms |',
    );
    md.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
    for (const r of currRuns) {
      const pr = prevMap.get(`${r.stage}::${r.preset}`);
      md.push(
        `| ${r.stage} | ${r.preset} | ${fmtSigned(r.distance_m, pr?.distance_m, 2)} | ${fmtSigned(r.flight_time_s, pr?.flight_time_s, 2)} | ${fmtSigned(r.max_alt_m, pr?.max_alt_m, 2)} | ${fmtSigned(r.score, pr?.score, 0)} | ${fmtSigned(r.pitch_std_deg, pr?.pitch_std_deg, 2)} | ${fmtSigned(r.roll_std_deg, pr?.roll_std_deg, 2)} | ${fmtSigned(r.max_lat_m, pr?.max_lat_m, 2)} | ${fmtSigned(r.v_avg_ms, pr?.v_avg_ms, 2)} |`,
      );
    }
    md.push('');
  }
  // スイープ1位回数差分（前回レポートに sweep.first_counts がある場合）
  const prevFirstCounts = prevBaseline.data?.measure?.sweep?.first_counts;
  const currFirstCounts = measureData?.sweep?.first_counts;
  if (Array.isArray(prevFirstCounts) && Array.isArray(currFirstCounts) && prevFirstCounts.length > 0) {
    const prevFcMap = new Map(prevFirstCounts.map((c) => [c.preset, c]));
    md.push('### 投擲条件スイープ 1位回数差分（全75組合せ）');
    md.push('| preset | prev_dist_1st | curr_dist_1st | Δdist_1st | prev_score_1st | curr_score_1st | Δscore_1st | prev_time_1st | curr_time_1st | Δtime_1st |');
    md.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
    for (const c of currFirstCounts) {
      const p = prevFcMap.get(c.preset);
      md.push(
        `| ${c.preset} | ${p?.distance_1st_total ?? 'n/a'} | ${c.distance_1st_total} | ${fmtSigned(c.distance_1st_total, p?.distance_1st_total, 0)} | ${p?.score_1st_total ?? 'n/a'} | ${c.score_1st_total} | ${fmtSigned(c.score_1st_total, p?.score_1st_total, 0)} | ${p?.flight_time_1st_total ?? 'n/a'} | ${c.flight_time_1st_total ?? 'n/a'} | ${fmtSigned(c.flight_time_1st_total, p?.flight_time_1st_total, 0)} |`,
      );
    }
    md.push('');
  }
}

md.push('## 画面スクリーンショット');
if (!visualData || !Array.isArray(visualData.captures) || visualData.captures.length === 0) {
  md.push('- (screenshots not captured)');
} else {
  const relAssets = `./assets/${recordBase}`;
  md.push(`- stage: ${visualData.meta.stage} / viewport: ${visualData.meta.viewport} / gfx: ${visualData.meta.gfx}`);
  md.push('');
  if (Array.isArray(visualData.origami_captures) && visualData.origami_captures.length > 0) {
    md.push('### 折り紙フェーズ');
    md.push('| label | recipe | 画面 |');
    md.push('| --- | --- | --- |');
    for (const oc of visualData.origami_captures) {
      md.push(`| ${oc.label} | ${oc.recipe} | ![${oc.label}](${relAssets}/${oc.image}) |`);
    }
    md.push('');
  }
  md.push('| preset | 見た目（構え） | 飛行中（schoolyard） | 飛行スナップショット |');
  md.push('| --- | --- | --- | --- |');
  for (const c of visualData.captures) {
    const fsInfo = c.flight_snapshot;
    const snapText = `t=${fsInfo.flight_time_s}s / alt=${fsInfo.alt_m}m / v=${fsInfo.speed_ms}m/s`;
    md.push(
      `| ${c.preset} | ![${c.preset} aim](${relAssets}/${c.aim_image}) | ![${c.preset} flight](${relAssets}/${c.flight_image}) | ${snapText} |`,
    );
  }
}
md.push('');

for (const s of steps) {
  md.push(`## ${s.name}`);
  md.push(`- command: \`${s.commandLine}\``);
  md.push(`- started_at: ${s.startedAt}`);
  md.push(`- finished_at: ${s.finishedAt}`);
  md.push(`- duration_ms: ${s.durationMs.toFixed(1)}`);
  md.push(`- exit_code: ${s.exitCode}`);
  if (s.signal) md.push(`- signal: ${s.signal}`);
  md.push('');

  if (s.name === 'measure' && s.exitCode === 0 && s.stdout) {
    md.push(s.stdout);
    md.push('');
  } else {
    md.push('### stdout');
    md.push('```text');
    md.push(s.stdout || '(empty)');
    md.push('```');
    md.push('');
  }

  if (s.stderr) {
    md.push('### stderr');
    md.push('```text');
    md.push(s.stderr);
    md.push('```');
    md.push('');
  }
}

const content = md.join('\n');
fs.writeFileSync(recordPath, content, 'utf8');
fs.writeFileSync(latestPath, content, 'utf8');

console.log(`Report written: ${path.relative(rootDir, recordPath)}`);
console.log(`Latest updated: ${path.relative(rootDir, latestPath)}`);

if (failedSteps.length > 0) {
  console.error(`Failed steps: ${failedSteps.map((s) => `${s.name}(exit=${s.exitCode})`).join(', ')}`);
  process.exit(1);
}
