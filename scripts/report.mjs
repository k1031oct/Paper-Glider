// レポート生成スクリプト: smoke テストおよび専用測定スクリプトを実行し、
// 結果をそのまま reports/YYYY-MM-DD-<shortHash>.md（同日同ハッシュ既存時は連番）と
// reports/latest.md に書き出す。良し悪しの評価は一切記載しない。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const reportsDir = path.join(rootDir, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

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

function nextReportPath(dateStr, shortHash) {
  const safeHash = shortHash.replace(/[^0-9a-fA-F_-]/g, '') || 'unknown';
  const base = `${dateStr}-${safeHash}`;
  let candidate = path.join(reportsDir, `${base}.md`);
  if (!fs.existsSync(candidate)) return candidate;
  let seq = 2;
  while (true) {
    candidate = path.join(reportsDir, `${base}-${seq}.md`);
    if (!fs.existsSync(candidate)) return candidate;
    seq += 1;
  }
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

const { dateStr, timestampJst } = nowJstParts();
const shortHash = gitOutput(['rev-parse', '--short', 'HEAD']);
const fullHash = gitOutput(['rev-parse', 'HEAD']);
const branch = gitOutput(['rev-parse', '--abbrev-ref', 'HEAD']);
const commitSubject = gitOutput(['log', '-1', '--pretty=%s']);
const workingTreeStatus = gitOutput(['status', '--short']);

const steps = [
  runStep('smoke', 'npm', ['run', 'smoke']),
  runStep('measure', 'node', ['scripts/measure.mjs']),
];

const failedSteps = steps.filter((s) => s.exitCode !== 0);
const overallStatus = failedSteps.length === 0 ? 'EXIT_0' : 'FAILED';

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
const recordPath = nextReportPath(dateStr, shortHash);
const latestPath = path.join(reportsDir, 'latest.md');

fs.writeFileSync(recordPath, content, 'utf8');
fs.writeFileSync(latestPath, content, 'utf8');

console.log(`Report written: ${path.relative(rootDir, recordPath)}`);
console.log(`Latest updated: ${path.relative(rootDir, latestPath)}`);

if (failedSteps.length > 0) {
  console.error(`Failed steps: ${failedSteps.map((s) => `${s.name}(exit=${s.exitCode})`).join(', ')}`);
  process.exit(1);
}
