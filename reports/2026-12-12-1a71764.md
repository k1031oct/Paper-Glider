# Measurement Report (2026-12-12 / 1a71764)

## メタ情報
- executed_at: 2026-12-12 20:48:08 JST
- branch: main
- commit: 1a7176425fb0018dd1e1025fb696591a8b25a32b (1a71764)
- commit_subject: レポート拡張: 安定性・速度変化・描画速度・ビルドサイズ・スクショ・前回差分を追加
- working_tree_dirty: false
- overall_status: EXIT_0
- previous_report: 2026-12-12-43e2e7f.md

## 実行サマリ
| step | command | exit_code | duration_ms |
| --- | --- | ---: | ---: |
| smoke | `npm run smoke` | 0 | 287210.2 |
| measure | `node scripts/measure.mjs --json-out reports\assets\2026-12-12-1a71764\_measure.json` | 0 | 62036.7 |
| visual | `node scripts/visual.mjs --out-dir reports\assets\2026-12-12-1a71764 --json-out reports\assets\2026-12-12-1a71764\_visual.json` | 0 | 28804.9 |

## ビルドサイズ
| file | raw_kb | gzip_kb | raw_bytes | gzip_bytes |
| --- | ---: | ---: | ---: | ---: |
| dist/web/index.html | 12.29 | 3.46 | 12583 | 3540 |
| dist/web/assets/index-CiQ9BtLz.js | 650.15 | 170.79 | 665752 | 174887 |
| desktop/bundle.html | 662.39 | 174.40 | 678292 | 178582 |
| dist/win-64/PaperGlider.exe | 50973.31 | 45637.44 | 52196671 | 46732740 |

## 描画速度
- viewport: 960x540
- gfx: low
- stage: schoolyard
- gl_backend: swiftshader
- webgl_renderer: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)

| phase | samples | avg_fps | avg_ms | p50_ms | p95_ms | max_ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| aim | 45 | 11.02 | 90.74 | 83.40 | 100.10 | 100.10 |
| flight | 45 | 12.62 | 79.26 | 83.30 | 83.40 | 100.00 |

## 前回との差分
- baseline: 2026-12-12-43e2e7f.md (source: markdown)

### ステージ × 機体 飛行測定差分
| stage | preset | Δdistance_m | Δflight_time_s | Δmax_alt_m | Δscore | Δpitch_std_deg | Δroll_std_deg | Δmax_lat_m | Δv_avg_ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| schoolyard | dart | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| schoolyard | glide | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| schoolyard | jet | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| schoolyard | lock | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| schoolyard | squid | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| schoolyard | hawk | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| schoolyard | bat | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| yard | dart | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| yard | glide | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| yard | jet | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| yard | lock | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| yard | squid | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| yard | hawk | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| yard | bat | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| gym | dart | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| gym | glide | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| gym | jet | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| gym | lock | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| gym | squid | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| gym | hawk | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |
| gym | bat | +0.00 | +0.00 | +0.00 | +0 | n/a | n/a | n/a | n/a |

## 画面スクリーンショット
- stage: schoolyard / viewport: 960x540 / gfx: low

| preset | 見た目（構え） | 飛行中（schoolyard） | 飛行スナップショット |
| --- | --- | --- | --- |
| dart | ![dart aim](./assets/2026-12-12-1a71764/aim-dart.jpg) | ![dart flight](./assets/2026-12-12-1a71764/flight-dart.jpg) | t=2.1s / alt=8.76m / v=5.53m/s |
| glide | ![glide aim](./assets/2026-12-12-1a71764/aim-glide.jpg) | ![glide flight](./assets/2026-12-12-1a71764/flight-glide.jpg) | t=2.1s / alt=8.06m / v=6.5m/s |
| jet | ![jet aim](./assets/2026-12-12-1a71764/aim-jet.jpg) | ![jet flight](./assets/2026-12-12-1a71764/flight-jet.jpg) | t=2.1s / alt=8.29m / v=6.13m/s |
| lock | ![lock aim](./assets/2026-12-12-1a71764/aim-lock.jpg) | ![lock flight](./assets/2026-12-12-1a71764/flight-lock.jpg) | t=2.1s / alt=8.09m / v=6.13m/s |
| squid | ![squid aim](./assets/2026-12-12-1a71764/aim-squid.jpg) | ![squid flight](./assets/2026-12-12-1a71764/flight-squid.jpg) | t=2.1s / alt=8.22m / v=5.82m/s |
| hawk | ![hawk aim](./assets/2026-12-12-1a71764/aim-hawk.jpg) | ![hawk flight](./assets/2026-12-12-1a71764/flight-hawk.jpg) | t=2.1s / alt=7.65m / v=6.54m/s |
| bat | ![bat aim](./assets/2026-12-12-1a71764/aim-bat.jpg) | ![bat flight](./assets/2026-12-12-1a71764/flight-bat.jpg) | t=2.1s / alt=7.81m / v=6.39m/s |

## smoke
- command: `npm run smoke`
- started_at: 2026-12-12 20:48:08 JST
- finished_at: 2026-12-12 20:52:56 JST
- duration_ms: 287210.2
- exit_code: 0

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
[32m✓ built in 1.41s[39m
[2/4] Generating inline bundle.html & procedural app.ico...
 -> C:\Engineering\ShortGames\PAPER GLIDER\desktop\bundle.html (bundle-only mode, skipping dotnet)
SMOKE OK: score 617, distance 55.7m
```

## measure
- command: `node scripts/measure.mjs --json-out reports\assets\2026-12-12-1a71764\_measure.json`
- started_at: 2026-12-12 20:52:56 JST
- finished_at: 2026-12-12 20:53:58 JST
- duration_ms: 62036.7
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

### ステージ × 機体 飛行測定結果（基本）
| stage | preset | distance_m | max_alt_m | flight_time_s | thermal_combo | score | end_reason | end_x_m | end_y_m | end_z_m | sim_wall_ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| schoolyard | dart | 54.29 | 10.73 | 11.90 | 0 | 597 | ground | 53.80 | 0.02 | -10.82 | 3178.3 |
| schoolyard | glide | 65.68 | 10.91 | 13.53 | 0 | 711 | ground | 66.10 | 0.02 | -4.85 | 3047.7 |
| schoolyard | jet | 45.65 | 10.57 | 7.99 | 0 | 509 | ground | 46.21 | 0.03 | -1.98 | 2681.5 |
| schoolyard | lock | 49.97 | 10.73 | 9.97 | 0 | 553 | ground | 50.37 | 0.02 | -4.53 | 2767.6 |
| schoolyard | squid | 52.06 | 10.84 | 11.47 | 0 | 575 | ground | 52.65 | 0.03 | -0.79 | 2866.2 |
| schoolyard | hawk | 44.37 | 10.67 | 8.31 | 0 | 497 | ground | 44.94 | 0.03 | -1.60 | 2644.7 |
| schoolyard | bat | 42.90 | 10.64 | 8.12 | 0 | 482 | ground | 42.79 | 0.02 | -7.79 | 2818.7 |
| yard | dart | 30.27 | 4.16 | 8.48 | 0 | 323 | ground | 43.32 | 0.02 | -15.49 | 2640.1 |
| yard | glide | 140.71 | 11.51 | 27.05 | 2 | 1765 | ground | 133.77 | 0.02 | -81.64 | 4118.6 |
| yard | jet | 20.16 | 3.74 | 3.35 | 0 | 220 | ground | 46.81 | 0.05 | 6.27 | 2251.7 |
| yard | lock | 30.60 | 3.74 | 6.98 | 0 | 325 | ground | 50.29 | 0.02 | -9.85 | 2554.2 |
| yard | squid | 103.14 | 9.13 | 23.68 | 2 | 1377 | ground | 88.84 | 0.03 | -72.54 | 3952.1 |
| yard | hawk | 26.22 | 3.61 | 4.97 | 0 | 280 | ground | 51.90 | 0.03 | 1.79 | 2382.2 |
| yard | bat | 23.43 | 3.63 | 4.77 | 0 | 252 | ground | 48.08 | 0.05 | -0.24 | 2378.8 |
| gym | dart | 73.51 | 14.05 | 14.69 | 0 | 805 | ground | 242.47 | 0.02 | -8.03 | 3085.3 |
| gym | glide | 84.07 | 14.19 | 16.22 | 0 | 912 | ground | 253.40 | 0.02 | -3.29 | 3218.1 |
| gym | jet | 60.14 | 13.88 | 10.02 | 0 | 671 | ground | 229.33 | 0.01 | -4.94 | 2739.7 |
| gym | lock | 66.80 | 14.03 | 12.53 | 0 | 738 | ground | 236.06 | 0.02 | -4.29 | 2988.5 |
| gym | squid | 69.80 | 14.14 | 14.55 | 0 | 769 | ground | 239.17 | 0.03 | -2.03 | 3095.2 |
| gym | hawk | 60.25 | 13.97 | 10.76 | 0 | 672 | ground | 229.57 | 0.02 | -3.13 | 2794.4 |
| gym | bat | 53.43 | 13.94 | 10.12 | 0 | 604 | ground | 218.80 | 0.02 | -20.34 | 2769.4 |

### ステージ × 機体 安定性・速度変化
| stage | preset | pitch_std_deg | roll_std_deg | max_abs_roll_deg | max_lat_m | v_start_ms | v_q25_ms | v_q50_ms | v_q75_ms | v_end_ms | v_min_ms | v_max_ms | v_avg_ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| schoolyard | dart | 8.52 | 2.13 | 5.70 | 10.18 | 6.42 | 5.74 | 5.32 | 4.87 | 4.47 | 3.09 | 6.42 | 4.80 |
| schoolyard | glide | 10.34 | 1.41 | 3.98 | 4.56 | 6.42 | 4.50 | 5.05 | 4.98 | 4.45 | 3.04 | 6.55 | 4.97 |
| schoolyard | jet | 9.28 | 1.07 | 3.00 | 1.75 | 6.44 | 6.00 | 7.00 | 5.69 | 5.20 | 3.42 | 7.08 | 5.82 |
| schoolyard | lock | 8.90 | 1.51 | 3.79 | 4.15 | 6.41 | 6.09 | 5.58 | 5.14 | 4.78 | 3.42 | 6.41 | 5.13 |
| schoolyard | squid | 9.91 | 1.19 | 2.85 | 1.31 | 6.39 | 4.78 | 4.75 | 4.54 | 4.25 | 2.83 | 6.39 | 4.63 |
| schoolyard | hawk | 10.01 | 1.04 | 2.68 | 1.39 | 6.42 | 6.53 | 5.32 | 5.48 | 5.07 | 3.42 | 6.69 | 5.46 |
| schoolyard | bat | 9.58 | 1.66 | 5.32 | 7.24 | 6.42 | 6.35 | 5.68 | 5.51 | 5.02 | 3.42 | 6.61 | 5.46 |
| yard | dart | 9.03 | 5.53 | 18.33 | 24.80 | 6.44 | 5.87 | 5.31 | 4.52 | 4.37 | 3.43 | 6.44 | 4.95 |
| yard | glide | 5.60 | 2.69 | 11.12 | 90.89 | 6.44 | 5.52 | 5.62 | 5.34 | 4.52 | 3.43 | 6.48 | 5.45 |
| yard | jet | 13.38 | 4.87 | 13.43 | 3.12 | 6.45 | 4.48 | 5.63 | 6.92 | 7.47 | 3.43 | 7.47 | 5.91 |
| yard | lock | 8.39 | 4.62 | 15.95 | 18.91 | 6.43 | 5.84 | 5.14 | 5.16 | 4.69 | 3.43 | 6.43 | 5.18 |
| yard | squid | 5.62 | 3.58 | 12.79 | 81.69 | 6.41 | 5.03 | 4.80 | 4.63 | 4.26 | 3.43 | 6.41 | 4.89 |
| yard | hawk | 9.75 | 3.84 | 11.60 | 7.43 | 6.43 | 5.06 | 6.25 | 5.04 | 5.15 | 3.43 | 6.43 | 5.41 |
| yard | bat | 9.42 | 10.78 | 28.10 | 9.22 | 6.43 | 4.89 | 6.30 | 5.64 | 5.33 | 3.43 | 6.43 | 5.55 |
| gym | dart | 7.60 | 0.98 | 2.56 | 7.69 | 6.43 | 5.04 | 5.10 | 5.03 | 4.45 | 3.42 | 6.52 | 5.13 |
| gym | glide | 9.29 | 1.83 | 4.83 | 5.07 | 6.43 | 4.92 | 5.49 | 5.38 | 4.45 | 3.42 | 7.03 | 5.34 |
| gym | jet | 8.41 | 1.13 | 3.03 | 4.58 | 6.44 | 7.30 | 7.10 | 5.32 | 5.14 | 3.43 | 7.62 | 6.15 |
| gym | lock | 7.79 | 1.07 | 2.41 | 4.00 | 6.42 | 5.72 | 5.54 | 5.31 | 4.76 | 3.42 | 6.66 | 5.45 |
| gym | squid | 8.51 | 2.25 | 5.81 | 5.18 | 6.40 | 4.61 | 5.29 | 4.89 | 4.24 | 3.27 | 6.40 | 4.98 |
| gym | hawk | 8.58 | 1.22 | 2.73 | 2.80 | 6.42 | 7.08 | 6.00 | 5.57 | 5.04 | 3.42 | 7.14 | 5.75 |
| gym | bat | 8.39 | 0.81 | 5.32 | 19.61 | 6.42 | 6.89 | 5.28 | 5.20 | 5.04 | 3.42 | 6.89 | 5.55 |

## visual
- command: `node scripts/visual.mjs --out-dir reports\assets\2026-12-12-1a71764 --json-out reports\assets\2026-12-12-1a71764\_visual.json`
- started_at: 2026-12-12 20:53:58 JST
- finished_at: 2026-12-12 20:54:27 JST
- duration_ms: 28804.9
- exit_code: 0

### stdout
```text
VISUAL OK: 7 presets captured, aim=11.02fps (90.74ms), flight=12.62fps (79.26ms)
```
