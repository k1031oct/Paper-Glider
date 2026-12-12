# Measurement Report (2026-12-12 / 43e2e7f)

## メタ情報
- executed_at: 2026-12-12 20:26:19 JST
- branch: main
- commit: 43e2e7fa9d738d24752fd1e7dac9b17130badb63 (43e2e7f)
- commit_subject: ワークフロー整備: 共通ルール・専用測定・レポート生成スクリプトを追加
- working_tree_dirty: false
- overall_status: FAILED

## 実行サマリ
| step | command | exit_code | duration_ms |
| --- | --- | ---: | ---: |
| smoke | `npm run smoke` | 1 | 6525.6 |
| measure | `node scripts/measure.mjs` | 0 | 62232.6 |

## 失敗記録
- step: smoke
  - command: `npm run smoke`
  - exit_code: 1
  - output:
```text
node:internal/modules/cjs/loader:1401
  const err = new Error(message);
              ^

Error: Cannot find module 'playwright'
Require stack:
- C:\Engineering\ShortGames\PAPER GLIDER\scripts\smoke.mjs
    at Function._resolveFilename (node:internal/modules/cjs/loader:1401:15)
    at defaultResolveImpl (node:internal/modules/cjs/loader:1057:19)
    at resolveForCJSWithHooks (node:internal/modules/cjs/loader:1062:22)
    at Function._load (node:internal/modules/cjs/loader:1211:37)
    at TracingChannel.traceSync (node:diagnostics_channel:322:14)
    at wrapModuleLoad (node:internal/modules/cjs/loader:235:24)
    at Module.require (node:internal/modules/cjs/loader:1487:12)
    at require (node:internal/modules/helpers:135:16)
    at file:///C:/Engineering/ShortGames/PAPER%20GLIDER/scripts/smoke.mjs:8:22
    at ModuleJob.run (node:internal/modules/esm/module_job:274:25) {
  code: 'MODULE_NOT_FOUND',
  requireStack: [ 'C:\\Engineering\\ShortGames\\PAPER GLIDER\\scripts\\smoke.mjs' ]
}

Node.js v22.16.0
```

## smoke
- command: `npm run smoke`
- started_at: 2026-12-12 20:26:19 JST
- finished_at: 2026-12-12 20:26:26 JST
- duration_ms: 6525.6
- exit_code: 1

### stdout
```text

> paper-glider@0.1.0 smoke
> node scripts/build-win.mjs --bundle-only && node scripts/smoke.mjs

[1/4] Building web bundle (typecheck + vite)...

> paper-glider@0.1.0 build
> tsc --noEmit && vite build

[36mvite v5.4.21 [32mbuilding for production...[36m[39m
transforming...
[32m✓[39m 36 modules transformed.
rendering chunks...
computing gzip size...
[2mdist/web/[22m[32mindex.html                [39m[1m[2m 12.57 kB[22m[1m[22m[2m │ gzip:   3.56 kB[22m
[2mdist/web/[22m[36massets/index-CiQ9BtLz.js  [39m[1m[2m665.41 kB[22m[1m[22m[2m │ gzip: 175.38 kB[22m
[32m✓ built in 1.54s[39m
[2/4] Generating inline bundle.html & procedural app.ico...
 -> C:\Engineering\ShortGames\PAPER GLIDER\desktop\bundle.html (bundle-only mode, skipping dotnet)
```

### stderr
```text
node:internal/modules/cjs/loader:1401
  const err = new Error(message);
              ^

Error: Cannot find module 'playwright'
Require stack:
- C:\Engineering\ShortGames\PAPER GLIDER\scripts\smoke.mjs
    at Function._resolveFilename (node:internal/modules/cjs/loader:1401:15)
    at defaultResolveImpl (node:internal/modules/cjs/loader:1057:19)
    at resolveForCJSWithHooks (node:internal/modules/cjs/loader:1062:22)
    at Function._load (node:internal/modules/cjs/loader:1211:37)
    at TracingChannel.traceSync (node:diagnostics_channel:322:14)
    at wrapModuleLoad (node:internal/modules/cjs/loader:235:24)
    at Module.require (node:internal/modules/cjs/loader:1487:12)
    at require (node:internal/modules/helpers:135:16)
    at file:///C:/Engineering/ShortGames/PAPER%20GLIDER/scripts/smoke.mjs:8:22
    at ModuleJob.run (node:internal/modules/esm/module_job:274:25) {
  code: 'MODULE_NOT_FOUND',
  requireStack: [ 'C:\\Engineering\\ShortGames\\PAPER GLIDER\\scripts\\smoke.mjs' ]
}

Node.js v22.16.0
```

## measure
- command: `node scripts/measure.mjs`
- started_at: 2026-12-12 20:26:26 JST
- finished_at: 2026-12-12 20:27:28 JST
- duration_ms: 62232.6
- exit_code: 0

### 測定条件
- charge: 0.6
- elevation_rad: 0.15
- yaw_rad: 0
- step_dt_sec: 0.033333
- max_sim_time_sec: 150

### 機体プリセット諸元
| preset | mass_g | span_mm | length_mm | aspect_ratio | lift_slope | static_margin | elevator_trim_deg |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| dart | 3.992 | 170.0 | 280.0 | 0.937 | 2.005 | 0.0530 | 3.00 |
| glide | 3.992 | 250.0 | 230.0 | 2.058 | 3.186 | 0.0680 | 3.00 |
| jet | 3.992 | 150.0 | 280.0 | 0.981 | 2.068 | 0.0700 | 3.00 |
| lock | 3.992 | 210.0 | 230.0 | 1.263 | 2.432 | 0.0700 | 3.00 |
| squid | 3.992 | 240.0 | 250.0 | 1.275 | 2.446 | 0.0700 | 3.00 |
| hawk | 3.992 | 220.0 | 230.0 | 1.690 | 2.878 | 0.0700 | 3.00 |
| bat | 3.992 | 220.0 | 240.0 | 1.459 | 2.650 | 0.0700 | 3.00 |

### ステージ × 機体 飛行測定結果
| stage | preset | distance_m | max_alt_m | flight_time_s | thermal_combo | score | end_reason | end_x_m | end_y_m | end_z_m | sim_wall_ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| schoolyard | dart | 54.29 | 10.73 | 11.90 | 0 | 597 | ground | 53.80 | 0.02 | -10.82 | 3213.6 |
| schoolyard | glide | 65.68 | 10.91 | 13.53 | 0 | 711 | ground | 66.10 | 0.02 | -4.85 | 3115.2 |
| schoolyard | jet | 45.65 | 10.57 | 7.99 | 0 | 509 | ground | 46.21 | 0.03 | -1.98 | 2637.7 |
| schoolyard | lock | 49.97 | 10.73 | 9.97 | 0 | 553 | ground | 50.37 | 0.02 | -4.53 | 2802.2 |
| schoolyard | squid | 52.06 | 10.84 | 11.47 | 0 | 575 | ground | 52.65 | 0.03 | -0.79 | 2921.7 |
| schoolyard | hawk | 44.37 | 10.67 | 8.31 | 0 | 497 | ground | 44.94 | 0.03 | -1.60 | 2662.5 |
| schoolyard | bat | 42.90 | 10.64 | 8.12 | 0 | 482 | ground | 42.79 | 0.02 | -7.79 | 2646.9 |
| yard | dart | 30.27 | 4.16 | 8.48 | 0 | 323 | ground | 43.32 | 0.02 | -15.49 | 2682.5 |
| yard | glide | 140.71 | 11.51 | 27.05 | 2 | 1765 | ground | 133.77 | 0.02 | -81.64 | 4105.8 |
| yard | jet | 20.16 | 3.74 | 3.35 | 0 | 220 | ground | 46.81 | 0.05 | 6.27 | 2287.7 |
| yard | lock | 30.60 | 3.74 | 6.98 | 0 | 325 | ground | 50.29 | 0.02 | -9.85 | 2568.4 |
| yard | squid | 103.14 | 9.13 | 23.68 | 2 | 1377 | ground | 88.84 | 0.03 | -72.54 | 3848.0 |
| yard | hawk | 26.22 | 3.61 | 4.97 | 0 | 280 | ground | 51.90 | 0.03 | 1.79 | 2412.8 |
| yard | bat | 23.43 | 3.63 | 4.77 | 0 | 252 | ground | 48.08 | 0.05 | -0.24 | 2384.2 |
| gym | dart | 73.51 | 14.05 | 14.69 | 0 | 805 | ground | 242.47 | 0.02 | -8.03 | 3124.5 |
| gym | glide | 84.07 | 14.19 | 16.22 | 0 | 912 | ground | 253.40 | 0.02 | -3.29 | 3280.0 |
| gym | jet | 60.14 | 13.88 | 10.02 | 0 | 671 | ground | 229.33 | 0.01 | -4.94 | 2773.8 |
| gym | lock | 66.80 | 14.03 | 12.53 | 0 | 738 | ground | 236.06 | 0.02 | -4.29 | 2980.3 |
| gym | squid | 69.80 | 14.14 | 14.55 | 0 | 769 | ground | 239.17 | 0.03 | -2.03 | 3123.1 |
| gym | hawk | 60.25 | 13.97 | 10.76 | 0 | 672 | ground | 229.57 | 0.02 | -3.13 | 2846.8 |
| gym | bat | 53.43 | 13.94 | 10.12 | 0 | 604 | ground | 218.80 | 0.02 | -20.34 | 2815.1 |
