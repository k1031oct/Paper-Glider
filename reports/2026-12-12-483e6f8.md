# Measurement Report (2026-12-12 / 483e6f8)

## メタ情報
- executed_at: 2026-12-12 22:21:17 JST
- branch: main
- commit: 483e6f86f4fa6ec403be2cbdddd109a6989605a0 (483e6f8)
- commit_subject: 投擲条件スイープ測定の追加とsmokeテスト高速化・時間内訳計測
- working_tree_dirty: false
- overall_status: EXIT_0
- previous_report: 2026-12-12-1a71764.md

## 実行サマリ
| step | command | exit_code | duration_ms |
| --- | --- | ---: | ---: |
| smoke | `node scripts/build-win.mjs --bundle-only && node scripts/smoke.mjs --timing-out reports\assets\2026-12-12-483e6f8\_smoke.json` | 0 | 61870.7 |
| measure | `node scripts/measure.mjs --json-out reports\assets\2026-12-12-483e6f8\_measure.json` | 0 | 60998.7 |
| visual | `node scripts/visual.mjs --out-dir reports\assets\2026-12-12-483e6f8 --json-out reports\assets\2026-12-12-483e6f8\_visual.json` | 0 | 27390.9 |

## smoke 時間内訳と高速化前後比較
- mode: fast
- gl_backend: swiftshader
- score: 617 / distance: 55.7m / replay_score: 1013
- reference_before_report: 2026-12-12-1a71764.md (287210.2 ms)

| phase | before_ms (realtime) | after_ms (current) | Δms |
| --- | ---: | ---: | ---: |
| build_bundle_ms | 5214.1 | 5243.5 | +29.4 |
| browser_launch_ms | 560.8 | 670.7 | +109.9 |
| page_load_ms | 3401.3 | 1696.5 | -1704.8 |
| air_view_ms | 9907.5 | 6910.5 | -2997.0 |
| throw_1_ms | 43539.0 | 6805.2 | -36733.8 |
| again_btn_ms | 1967.1 | 1805.4 | -161.7 |
| throw_2_ms | 86644.2 | 4611.2 | -82033.0 |
| space_retry_ms | 2626.3 | 1594.9 | -1031.4 |
| throw_3_ms | 45758.0 | 5372.7 | -40385.3 |
| share_ms | 2582.2 | 2092.6 | -489.6 |
| gif_ms | 31168.5 | 16741.5 | -14427.0 |
| replay_url_ms | 48240.7 | 7681.2 | -40559.5 |
| browser_close_ms | 140.8 | 145.7 | +4.9 |
| total_smoke_script_ms | 276536.8 | 56128.5 | -220408.3 |
| total_with_build_ms | 281750.9 | 61870.7 | -219880.2 |

## ビルドサイズ
| file | raw_kb | gzip_kb | raw_bytes | gzip_bytes |
| --- | ---: | ---: | ---: | ---: |
| dist/web/index.html | 12.29 | 3.46 | 12583 | 3540 |
| dist/web/assets/index-pOP6608G.js | 650.94 | 171.03 | 666559 | 175138 |
| desktop/bundle.html | 663.18 | 174.65 | 679099 | 178837 |
| dist/win-64/PaperGlider.exe | 50973.31 | 45637.44 | 52196671 | 46732740 |

## 描画速度
- viewport: 960x540
- gfx: low
- stage: schoolyard
- gl_backend: swiftshader
- webgl_renderer: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)

| phase | samples | avg_fps | avg_ms | p50_ms | p95_ms | max_ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| aim | 45 | 11.54 | 86.66 | 83.40 | 100.00 | 100.10 |
| flight | 45 | 13.37 | 74.81 | 66.70 | 83.40 | 83.40 |

## 前回との差分
- baseline: 2026-12-12-1a71764.md (source: json)

### ビルドサイズ差分
| file | Δraw_kb | Δgzip_kb | Δraw_bytes |
| --- | ---: | ---: | ---: |
| dist/web/index.html | +0.00 | +0.00 | +0 |
| dist/web/assets/index-pOP6608G.js | +0.79 | +0.24 | +807 |
| desktop/bundle.html | +0.79 | +0.25 | +807 |
| dist/win-64/PaperGlider.exe | +0.00 | +0.00 | +0 |

### 描画速度差分
| phase | Δavg_fps | Δavg_ms | Δp95_ms |
| --- | ---: | ---: | ---: |
| aim | +0.52 | -4.08 | -0.10 |
| flight | +0.75 | -4.45 | +0.00 |

### ステージ × 機体 飛行測定差分
| stage | preset | Δdistance_m | Δflight_time_s | Δmax_alt_m | Δscore | Δpitch_std_deg | Δroll_std_deg | Δmax_lat_m | Δv_avg_ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| schoolyard | dart | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| schoolyard | glide | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| schoolyard | jet | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| schoolyard | lock | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| schoolyard | squid | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| schoolyard | hawk | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| schoolyard | bat | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| yard | dart | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| yard | glide | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| yard | jet | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| yard | lock | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| yard | squid | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| yard | hawk | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| yard | bat | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| gym | dart | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| gym | glide | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| gym | jet | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| gym | lock | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| gym | squid | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| gym | hawk | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| gym | bat | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |

## 画面スクリーンショット
- stage: schoolyard / viewport: 960x540 / gfx: low

| preset | 見た目（構え） | 飛行中（schoolyard） | 飛行スナップショット |
| --- | --- | --- | --- |
| dart | ![dart aim](./assets/2026-12-12-483e6f8/aim-dart.jpg) | ![dart flight](./assets/2026-12-12-483e6f8/flight-dart.jpg) | t=2.1s / alt=8.76m / v=5.53m/s |
| glide | ![glide aim](./assets/2026-12-12-483e6f8/aim-glide.jpg) | ![glide flight](./assets/2026-12-12-483e6f8/flight-glide.jpg) | t=2.1s / alt=8.06m / v=6.5m/s |
| jet | ![jet aim](./assets/2026-12-12-483e6f8/aim-jet.jpg) | ![jet flight](./assets/2026-12-12-483e6f8/flight-jet.jpg) | t=2.1s / alt=8.29m / v=6.13m/s |
| lock | ![lock aim](./assets/2026-12-12-483e6f8/aim-lock.jpg) | ![lock flight](./assets/2026-12-12-483e6f8/flight-lock.jpg) | t=2.1s / alt=8.09m / v=6.13m/s |
| squid | ![squid aim](./assets/2026-12-12-483e6f8/aim-squid.jpg) | ![squid flight](./assets/2026-12-12-483e6f8/flight-squid.jpg) | t=2.1s / alt=8.22m / v=5.82m/s |
| hawk | ![hawk aim](./assets/2026-12-12-483e6f8/aim-hawk.jpg) | ![hawk flight](./assets/2026-12-12-483e6f8/flight-hawk.jpg) | t=2.1s / alt=7.65m / v=6.54m/s |
| bat | ![bat aim](./assets/2026-12-12-483e6f8/aim-bat.jpg) | ![bat flight](./assets/2026-12-12-483e6f8/flight-bat.jpg) | t=2.1s / alt=7.81m / v=6.39m/s |

## smoke
- command: `node scripts/build-win.mjs --bundle-only && node scripts/smoke.mjs --timing-out reports\assets\2026-12-12-483e6f8\_smoke.json`
- started_at: 2026-12-12 22:21:17 JST
- finished_at: 2026-12-12 22:22:19 JST
- duration_ms: 61870.7
- exit_code: 0

### stdout
```text
[1/4] Building web bundle (typecheck + vite)...

> paper-glider@0.1.0 build
> tsc --noEmit && vite build

[36mvite v5.4.21 [32mbuilding for production...[36m[39m
transforming...
[32m✓[39m 36 modules transformed.
rendering chunks...
computing gzip size...
[2mdist/web/[22m[32mindex.html                [39m[1m[2m 12.57 kB[22m[1m[22m[2m │ gzip:   3.55 kB[22m
[2mdist/web/[22m[36massets/index-pOP6608G.js  [39m[1m[2m666.21 kB[22m[1m[22m[2m │ gzip: 175.63 kB[22m
[32m✓ built in 1.45s[39m
[2/4] Generating inline bundle.html & procedural app.ico...
 -> C:\Engineering\ShortGames\PAPER GLIDER\desktop\bundle.html (bundle-only mode, skipping dotnet)
SMOKE TIMING (fast): {"browser_launch_ms":670.7,"page_load_ms":1696.5,"air_view_ms":6910.5,"throw_1_ms":6805.2,"again_btn_ms":1805.4,"throw_2_ms":4611.2,"space_retry_ms":1594.9,"throw_3_ms":5372.7,"share_ms":2092.6,"gif_ms":16741.5,"replay_url_ms":7681.2,"browser_close_ms":145.7} total=56128.5ms
SMOKE OK: score 617, distance 55.7m
```

## measure
- command: `node scripts/measure.mjs --json-out reports\assets\2026-12-12-483e6f8\_measure.json`
- started_at: 2026-12-12 22:22:19 JST
- finished_at: 2026-12-12 22:23:20 JST
- duration_ms: 60998.7
- exit_code: 0

### 測定条件（標準条件）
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
| schoolyard | dart | 54.29 | 10.73 | 11.90 | 0 | 597 | ground | 53.80 | 0.02 | -10.82 | 18044.0 |
| schoolyard | glide | 65.68 | 10.91 | 13.53 | 0 | 711 | ground | 66.10 | 0.02 | -4.85 | 18313.7 |
| schoolyard | jet | 45.65 | 10.57 | 7.99 | 0 | 509 | ground | 46.21 | 0.03 | -1.98 | 15683.7 |
| schoolyard | lock | 49.97 | 10.73 | 9.97 | 0 | 553 | ground | 50.37 | 0.02 | -4.53 | 17309.0 |
| schoolyard | squid | 52.06 | 10.84 | 11.47 | 0 | 575 | ground | 52.65 | 0.03 | -0.79 | 17906.5 |
| schoolyard | hawk | 44.37 | 10.67 | 8.31 | 0 | 497 | ground | 44.94 | 0.03 | -1.60 | 16006.8 |
| schoolyard | bat | 42.90 | 10.64 | 8.12 | 0 | 482 | ground | 42.79 | 0.02 | -7.79 | 15829.7 |
| yard | dart | 30.27 | 4.16 | 8.48 | 0 | 323 | ground | 43.32 | 0.02 | -15.49 | 11495.5 |
| yard | glide | 140.71 | 11.51 | 27.05 | 2 | 1765 | ground | 133.77 | 0.02 | -81.64 | 16630.3 |
| yard | jet | 20.16 | 3.74 | 3.35 | 0 | 220 | ground | 46.81 | 0.05 | 6.27 | 8028.8 |
| yard | lock | 30.60 | 3.74 | 6.98 | 0 | 325 | ground | 50.29 | 0.02 | -9.85 | 10759.1 |
| yard | squid | 103.14 | 9.13 | 23.68 | 2 | 1377 | ground | 88.84 | 0.03 | -72.54 | 15915.6 |
| yard | hawk | 26.22 | 3.61 | 4.97 | 0 | 280 | ground | 51.90 | 0.03 | 1.79 | 9394.0 |
| yard | bat | 23.43 | 3.63 | 4.77 | 0 | 252 | ground | 48.08 | 0.05 | -0.24 | 9253.9 |
| gym | dart | 73.51 | 14.05 | 14.69 | 0 | 805 | ground | 242.47 | 0.02 | -8.03 | 23825.9 |
| gym | glide | 84.07 | 14.19 | 16.22 | 0 | 912 | ground | 253.40 | 0.02 | -3.29 | 24138.9 |
| gym | jet | 60.14 | 13.88 | 10.02 | 0 | 671 | ground | 229.33 | 0.01 | -4.94 | 20412.8 |
| gym | lock | 66.80 | 14.03 | 12.53 | 0 | 738 | ground | 236.06 | 0.02 | -4.29 | 22814.7 |
| gym | squid | 69.80 | 14.14 | 14.55 | 0 | 769 | ground | 239.17 | 0.03 | -2.03 | 23791.1 |
| gym | hawk | 60.25 | 13.97 | 10.76 | 0 | 672 | ground | 229.57 | 0.02 | -3.13 | 21248.3 |
| gym | bat | 53.43 | 13.94 | 10.12 | 0 | 604 | ground | 218.80 | 0.02 | -20.34 | 20529.4 |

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

### 投擲条件スイープ測定条件
- charges (powerLevel 1..5): 0.2, 0.4, 0.6, 0.8, 1 (speed_ms: 3.5, 5, 6.5, 8, 9.5)
- elevations: 0.0deg (0.0000 rad), 8.6deg (0.1500 rad), 20.0deg (0.3491 rad), 35.0deg (0.6109 rad), 55.0deg (0.9599 rad)
- yaw_rad: 0
- total_stage_conditions: 75 (3 stages × 25 conditions)
- total_flights: 525

### 機体ごとの1位回数（条件 × ステージ 全75組合せ）
| preset | dist_1st_total | dist_1st_schoolyard | dist_1st_yard | dist_1st_gym | score_1st_total | score_1st_schoolyard | score_1st_yard | score_1st_gym |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| dart | 1 | 0 | 1 | 0 | 1 | 0 | 1 | 0 |
| glide | 47 | 17 | 12 | 18 | 47 | 17 | 12 | 18 |
| jet | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| lock | 9 | 1 | 7 | 1 | 8 | 1 | 6 | 1 |
| squid | 18 | 7 | 5 | 6 | 18 | 7 | 5 | 6 |
| hawk | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| bat | 0 | 0 | 0 | 0 | 1 | 0 | 1 | 0 |

### 条件 × ステージ 1位・2位表
| stage | charge | elevation | dist_1st | dist_1st_m | dist_2nd | dist_2nd_m | score_1st | score_1st_val | score_2nd | score_2nd_val |
| --- | ---: | ---: | --- | ---: | --- | ---: | --- | ---: | --- | ---: |
| schoolyard | 0.2 | 0.0deg | glide | 56.32 | dart | 49.50 | glide | 614 | dart | 546 |
| schoolyard | 0.2 | 8.6deg | glide | 54.03 | dart | 48.22 | glide | 592 | dart | 533 |
| schoolyard | 0.2 | 20.0deg | glide | 46.74 | squid | 42.67 | glide | 519 | squid | 479 |
| schoolyard | 0.2 | 35.0deg | squid | 34.83 | lock | 27.73 | squid | 401 | lock | 330 |
| schoolyard | 0.2 | 55.0deg | squid | 9.72 | lock | 8.50 | squid | 151 | lock | 139 |
| schoolyard | 0.4 | 0.0deg | glide | 64.74 | dart | 53.30 | glide | 698 | dart | 584 |
| schoolyard | 0.4 | 8.6deg | glide | 62.69 | dart | 52.17 | glide | 679 | dart | 574 |
| schoolyard | 0.4 | 20.0deg | glide | 55.06 | dart | 48.29 | glide | 604 | dart | 536 |
| schoolyard | 0.4 | 35.0deg | squid | 36.31 | lock | 31.48 | squid | 418 | lock | 370 |
| schoolyard | 0.4 | 55.0deg | glide | 10.02 | squid | 8.97 | glide | 157 | squid | 146 |
| schoolyard | 0.6 | 0.0deg | glide | 70.53 | dart | 55.47 | glide | 758 | dart | 606 |
| schoolyard | 0.6 | 8.6deg | glide | 65.68 | dart | 54.29 | glide | 711 | dart | 597 |
| schoolyard | 0.6 | 20.0deg | glide | 51.53 | dart | 48.26 | glide | 572 | dart | 539 |
| schoolyard | 0.6 | 35.0deg | squid | 29.43 | lock | 29.32 | squid | 352 | lock | 351 |
| schoolyard | 0.6 | 55.0deg | glide | 24.58 | hawk | 8.12 | glide | 306 | hawk | 141 |
| schoolyard | 0.8 | 0.0deg | glide | 77.02 | dart | 57.18 | glide | 825 | dart | 624 |
| schoolyard | 0.8 | 8.6deg | glide | 68.99 | dart | 56.20 | glide | 747 | dart | 618 |
| schoolyard | 0.8 | 20.0deg | squid | 49.35 | dart | 49.11 | squid | 552 | dart | 550 |
| schoolyard | 0.8 | 35.0deg | squid | 25.04 | lock | 23.72 | squid | 311 | lock | 299 |
| schoolyard | 0.8 | 55.0deg | glide | 39.47 | hawk | 9.23 | glide | 459 | hawk | 156 |
| schoolyard | 1.0 | 0.0deg | glide | 87.36 | squid | 59.97 | glide | 930 | squid | 655 |
| schoolyard | 1.0 | 8.6deg | glide | 72.66 | squid | 58.91 | glide | 786 | squid | 647 |
| schoolyard | 1.0 | 20.0deg | lock | 50.62 | dart | 50.48 | lock | 567 | dart | 566 |
| schoolyard | 1.0 | 35.0deg | squid | 24.53 | lock | 22.12 | squid | 309 | lock | 286 |
| schoolyard | 1.0 | 55.0deg | glide | 58.24 | squid | 17.94 | glide | 650 | squid | 246 |
| yard | 0.2 | 0.0deg | dart | 17.17 | glide | 16.24 | dart | 186 | glide | 177 |
| yard | 0.2 | 8.6deg | squid | 15.82 | glide | 15.47 | squid | 173 | glide | 170 |
| yard | 0.2 | 20.0deg | squid | 13.95 | dart | 7.84 | squid | 155 | dart | 94 |
| yard | 0.2 | 35.0deg | lock | 5.42 | squid | 5.33 | lock | 71 | squid | 70 |
| yard | 0.2 | 55.0deg | lock | 1.95 | squid | 1.47 | lock | 37 | squid | 32 |
| yard | 0.4 | 0.0deg | glide | 40.26 | squid | 31.27 | glide | 417 | squid | 327 |
| yard | 0.4 | 8.6deg | glide | 40.01 | squid | 31.87 | glide | 416 | squid | 335 |
| yard | 0.4 | 20.0deg | squid | 27.18 | glide | 22.33 | squid | 290 | glide | 241 |
| yard | 0.4 | 35.0deg | lock | 8.69 | squid | 8.29 | lock | 106 | squid | 102 |
| yard | 0.4 | 55.0deg | lock | 3.01 | glide | 2.49 | lock | 50 | glide | 45 |
| yard | 0.6 | 0.0deg | glide | 137.27 | squid | 88.12 | glide | 1730 | squid | 1219 |
| yard | 0.6 | 8.6deg | glide | 140.71 | squid | 103.14 | glide | 1765 | squid | 1377 |
| yard | 0.6 | 20.0deg | squid | 53.29 | glide | 36.84 | squid | 554 | glide | 390 |
| yard | 0.6 | 35.0deg | lock | 11.18 | bat | 9.91 | lock | 134 | bat | 122 |
| yard | 0.6 | 55.0deg | glide | 3.93 | lock | 3.47 | glide | 63 | lock | 58 |
| yard | 0.8 | 0.0deg | glide | 152.68 | squid | 132.03 | glide | 1891 | squid | 1681 |
| yard | 0.8 | 8.6deg | glide | 153.55 | squid | 135.88 | glide | 1900 | squid | 1721 |
| yard | 0.8 | 20.0deg | squid | 130.66 | glide | 63.43 | squid | 1666 | glide | 660 |
| yard | 0.8 | 35.0deg | lock | 13.72 | bat | 12.57 | lock | 164 | bat | 152 |
| yard | 0.8 | 55.0deg | glide | 22.01 | hawk | 4.63 | glide | 248 | hawk | 74 |
| yard | 1.0 | 0.0deg | glide | 158.37 | squid | 136.88 | glide | 1950 | squid | 1732 |
| yard | 1.0 | 8.6deg | glide | 158.84 | squid | 140.12 | glide | 1955 | squid | 1766 |
| yard | 1.0 | 20.0deg | glide | 151.63 | squid | 139.36 | glide | 1878 | squid | 1757 |
| yard | 1.0 | 35.0deg | lock | 17.93 | bat | 16.58 | bat | 347 | jet | 322 |
| yard | 1.0 | 55.0deg | glide | 21.36 | hawk | 5.87 | glide | 246 | hawk | 90 |
| gym | 0.2 | 0.0deg | glide | 77.71 | dart | 69.52 | glide | 845 | dart | 763 |
| gym | 0.2 | 8.6deg | glide | 75.41 | dart | 67.37 | glide | 822 | dart | 741 |
| gym | 0.2 | 20.0deg | glide | 70.35 | squid | 62.33 | glide | 772 | squid | 692 |
| gym | 0.2 | 35.0deg | squid | 54.05 | glide | 44.72 | squid | 610 | glide | 517 |
| gym | 0.2 | 55.0deg | lock | 14.07 | dart | 7.79 | lock | 211 | dart | 148 |
| gym | 0.4 | 0.0deg | glide | 83.63 | dart | 73.56 | glide | 904 | dart | 803 |
| gym | 0.4 | 8.6deg | glide | 81.98 | dart | 71.72 | glide | 888 | dart | 786 |
| gym | 0.4 | 20.0deg | glide | 76.39 | dart | 66.02 | glide | 834 | dart | 730 |
| gym | 0.4 | 35.0deg | squid | 57.48 | glide | 50.48 | squid | 646 | glide | 577 |
| gym | 0.4 | 55.0deg | glide | 30.23 | squid | 28.33 | glide | 375 | squid | 356 |
| gym | 0.6 | 0.0deg | glide | 87.31 | dart | 76.13 | glide | 942 | dart | 829 |
| gym | 0.6 | 8.6deg | glide | 84.07 | dart | 73.51 | glide | 912 | dart | 805 |
| gym | 0.6 | 20.0deg | glide | 75.29 | squid | 67.10 | glide | 826 | squid | 744 |
| gym | 0.6 | 35.0deg | squid | 50.75 | lock | 47.06 | squid | 582 | lock | 545 |
| gym | 0.6 | 55.0deg | glide | 46.93 | hawk | 13.85 | glide | 696 | hawk | 365 |
| gym | 0.8 | 0.0deg | glide | 90.79 | dart | 79.54 | glide | 979 | dart | 864 |
| gym | 0.8 | 8.6deg | glide | 85.33 | dart | 75.67 | glide | 927 | dart | 829 |
| gym | 0.8 | 20.0deg | glide | 73.51 | squid | 68.00 | glide | 961 | squid | 755 |
| gym | 0.8 | 35.0deg | squid | 47.59 | lock | 45.43 | squid | 703 | lock | 682 |
| gym | 0.8 | 55.0deg | glide | 63.91 | hawk | 15.47 | glide | 869 | hawk | 385 |
| gym | 1.0 | 0.0deg | glide | 98.84 | dart | 84.24 | glide | 1061 | dart | 912 |
| gym | 1.0 | 8.6deg | glide | 87.91 | dart | 79.74 | glide | 1105 | dart | 871 |
| gym | 1.0 | 20.0deg | squid | 68.50 | glide | 66.08 | squid | 912 | glide | 890 |
| gym | 1.0 | 35.0deg | squid | 46.67 | lock | 44.24 | squid | 697 | lock | 673 |
| gym | 1.0 | 55.0deg | glide | 79.06 | squid | 35.73 | glide | 1025 | squid | 590 |

### スイープ詳細（schoolyard）
| charge | elevation | preset | distance_m | flight_time_s | score | thermal_combo | end_reason |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | --- |
| 0.2 | 0.0deg | dart | 49.50 | 10.56 | 546 | 0 | ground |
| 0.2 | 0.0deg | glide | 56.32 | 11.61 | 614 | 0 | ground |
| 0.2 | 0.0deg | jet | 27.18 | 4.35 | 323 | 0 | ground |
| 0.2 | 0.0deg | lock | 42.75 | 8.50 | 479 | 0 | ground |
| 0.2 | 0.0deg | squid | 45.05 | 9.92 | 502 | 0 | ground |
| 0.2 | 0.0deg | hawk | 35.51 | 6.61 | 406 | 0 | ground |
| 0.2 | 0.0deg | bat | 33.37 | 6.11 | 385 | 0 | ground |
| 0.2 | 8.6deg | dart | 48.22 | 10.34 | 533 | 0 | ground |
| 0.2 | 8.6deg | glide | 54.03 | 11.19 | 592 | 0 | ground |
| 0.2 | 8.6deg | jet | 23.42 | 3.83 | 285 | 0 | ground |
| 0.2 | 8.6deg | lock | 41.42 | 8.26 | 466 | 0 | ground |
| 0.2 | 8.6deg | squid | 44.49 | 9.87 | 496 | 0 | ground |
| 0.2 | 8.6deg | hawk | 31.59 | 5.84 | 367 | 0 | ground |
| 0.2 | 8.6deg | bat | 28.75 | 5.06 | 339 | 0 | ground |
| 0.2 | 20.0deg | dart | 42.48 | 9.02 | 477 | 0 | ground |
| 0.2 | 20.0deg | glide | 46.74 | 9.69 | 519 | 0 | ground |
| 0.2 | 20.0deg | jet | 18.38 | 3.23 | 236 | 0 | ground |
| 0.2 | 20.0deg | lock | 37.90 | 7.58 | 431 | 0 | ground |
| 0.2 | 20.0deg | squid | 42.67 | 9.59 | 479 | 0 | ground |
| 0.2 | 20.0deg | hawk | 22.33 | 3.95 | 275 | 0 | ground |
| 0.2 | 20.0deg | bat | 19.79 | 3.52 | 250 | 0 | ground |
| 0.2 | 35.0deg | dart | 16.63 | 3.15 | 219 | 0 | ground |
| 0.2 | 35.0deg | glide | 24.67 | 5.13 | 300 | 0 | ground |
| 0.2 | 35.0deg | jet | 11.51 | 2.45 | 168 | 0 | ground |
| 0.2 | 35.0deg | lock | 27.73 | 5.54 | 330 | 0 | ground |
| 0.2 | 35.0deg | squid | 34.83 | 7.94 | 401 | 0 | ground |
| 0.2 | 35.0deg | hawk | 12.80 | 2.72 | 181 | 0 | ground |
| 0.2 | 35.0deg | bat | 13.28 | 2.79 | 186 | 0 | ground |
| 0.2 | 55.0deg | dart | 4.86 | 2.25 | 102 | 0 | ground |
| 0.2 | 55.0deg | glide | 6.75 | 2.51 | 121 | 0 | ground |
| 0.2 | 55.0deg | jet | 3.51 | 2.16 | 89 | 0 | ground |
| 0.2 | 55.0deg | lock | 8.50 | 2.42 | 139 | 0 | ground |
| 0.2 | 55.0deg | squid | 9.72 | 2.76 | 151 | 0 | ground |
| 0.2 | 55.0deg | hawk | 5.15 | 2.36 | 105 | 0 | ground |
| 0.2 | 55.0deg | bat | 4.58 | 2.27 | 100 | 0 | ground |
| 0.4 | 0.0deg | dart | 53.30 | 11.49 | 584 | 0 | ground |
| 0.4 | 0.0deg | glide | 64.74 | 13.29 | 698 | 0 | ground |
| 0.4 | 0.0deg | jet | 48.20 | 8.80 | 533 | 0 | ground |
| 0.4 | 0.0deg | lock | 47.61 | 9.43 | 527 | 0 | ground |
| 0.4 | 0.0deg | squid | 49.54 | 10.83 | 546 | 0 | ground |
| 0.4 | 0.0deg | hawk | 43.75 | 8.25 | 489 | 0 | ground |
| 0.4 | 0.0deg | bat | 42.46 | 8.07 | 476 | 0 | ground |
| 0.4 | 8.6deg | dart | 52.17 | 11.29 | 574 | 0 | ground |
| 0.4 | 8.6deg | glide | 62.69 | 12.95 | 679 | 0 | ground |
| 0.4 | 8.6deg | jet | 40.97 | 7.10 | 461 | 0 | ground |
| 0.4 | 8.6deg | lock | 46.92 | 9.37 | 521 | 0 | ground |
| 0.4 | 8.6deg | squid | 48.87 | 10.77 | 541 | 0 | ground |
| 0.4 | 8.6deg | hawk | 41.28 | 7.77 | 465 | 0 | ground |
| 0.4 | 8.6deg | bat | 40.34 | 7.61 | 455 | 0 | ground |
| 0.4 | 20.0deg | dart | 48.29 | 10.36 | 536 | 0 | ground |
| 0.4 | 20.0deg | glide | 55.06 | 11.40 | 604 | 0 | ground |
| 0.4 | 20.0deg | jet | 24.45 | 4.09 | 298 | 0 | ground |
| 0.4 | 20.0deg | lock | 43.44 | 8.69 | 488 | 0 | ground |
| 0.4 | 20.0deg | squid | 46.67 | 10.43 | 520 | 0 | ground |
| 0.4 | 20.0deg | hawk | 32.97 | 6.12 | 383 | 0 | ground |
| 0.4 | 20.0deg | bat | 28.00 | 4.89 | 333 | 0 | ground |
| 0.4 | 35.0deg | dart | 18.78 | 3.53 | 243 | 0 | ground |
| 0.4 | 35.0deg | glide | 26.01 | 5.41 | 315 | 0 | ground |
| 0.4 | 35.0deg | jet | 14.22 | 2.84 | 197 | 0 | ground |
| 0.4 | 35.0deg | lock | 31.48 | 6.27 | 370 | 0 | ground |
| 0.4 | 35.0deg | squid | 36.31 | 8.25 | 418 | 0 | ground |
| 0.4 | 35.0deg | hawk | 16.55 | 3.27 | 221 | 0 | ground |
| 0.4 | 35.0deg | bat | 16.20 | 3.23 | 217 | 0 | ground |
| 0.4 | 55.0deg | dart | 4.68 | 2.45 | 103 | 0 | ground |
| 0.4 | 55.0deg | glide | 10.02 | 2.89 | 157 | 0 | ground |
| 0.4 | 55.0deg | jet | 3.89 | 2.37 | 95 | 0 | ground |
| 0.4 | 55.0deg | lock | 8.56 | 2.61 | 142 | 0 | ground |
| 0.4 | 55.0deg | squid | 8.97 | 2.89 | 146 | 0 | ground |
| 0.4 | 55.0deg | hawk | 6.25 | 2.58 | 119 | 0 | ground |
| 0.4 | 55.0deg | bat | 5.01 | 2.48 | 107 | 0 | ground |
| 0.6 | 0.0deg | dart | 55.47 | 12.20 | 606 | 0 | ground |
| 0.6 | 0.0deg | glide | 70.53 | 14.49 | 758 | 0 | ground |
| 0.6 | 0.0deg | jet | 52.35 | 9.65 | 575 | 0 | ground |
| 0.6 | 0.0deg | lock | 51.04 | 10.12 | 562 | 0 | ground |
| 0.6 | 0.0deg | squid | 53.02 | 11.57 | 583 | 0 | ground |
| 0.6 | 0.0deg | hawk | 47.47 | 8.91 | 526 | 0 | ground |
| 0.6 | 0.0deg | bat | 44.97 | 8.61 | 501 | 0 | ground |
| 0.6 | 8.6deg | dart | 54.29 | 11.90 | 597 | 0 | ground |
| 0.6 | 8.6deg | glide | 65.68 | 13.53 | 711 | 0 | ground |
| 0.6 | 8.6deg | jet | 45.65 | 7.99 | 509 | 0 | ground |
| 0.6 | 8.6deg | lock | 49.97 | 9.97 | 553 | 0 | ground |
| 0.6 | 8.6deg | squid | 52.06 | 11.47 | 575 | 0 | ground |
| 0.6 | 8.6deg | hawk | 44.37 | 8.31 | 497 | 0 | ground |
| 0.6 | 8.6deg | bat | 42.90 | 8.12 | 482 | 0 | ground |
| 0.6 | 20.0deg | dart | 48.26 | 10.17 | 539 | 0 | ground |
| 0.6 | 20.0deg | glide | 51.53 | 10.57 | 572 | 0 | ground |
| 0.6 | 20.0deg | jet | 26.86 | 4.46 | 324 | 0 | ground |
| 0.6 | 20.0deg | lock | 45.31 | 9.02 | 509 | 0 | ground |
| 0.6 | 20.0deg | squid | 48.02 | 10.72 | 536 | 0 | ground |
| 0.6 | 20.0deg | hawk | 34.16 | 6.29 | 397 | 0 | ground |
| 0.6 | 20.0deg | bat | 28.64 | 4.97 | 342 | 0 | ground |
| 0.6 | 35.0deg | dart | 15.72 | 3.21 | 215 | 0 | ground |
| 0.6 | 35.0deg | glide | 12.01 | 2.99 | 179 | 0 | ground |
| 0.6 | 35.0deg | jet | 14.60 | 2.98 | 204 | 0 | ground |
| 0.6 | 35.0deg | lock | 29.32 | 5.81 | 351 | 0 | ground |
| 0.6 | 35.0deg | squid | 29.43 | 6.80 | 352 | 0 | ground |
| 0.6 | 35.0deg | hawk | 14.29 | 3.09 | 201 | 0 | ground |
| 0.6 | 35.0deg | bat | 15.58 | 3.24 | 214 | 0 | ground |
| 0.6 | 55.0deg | dart | 3.74 | 2.68 | 97 | 0 | ground |
| 0.6 | 55.0deg | glide | 24.58 | 6.13 | 306 | 0 | ground |
| 0.6 | 55.0deg | jet | 3.68 | 2.61 | 97 | 0 | ground |
| 0.6 | 55.0deg | lock | 7.54 | 2.78 | 135 | 0 | ground |
| 0.6 | 55.0deg | squid | 7.71 | 3.11 | 137 | 0 | ground |
| 0.6 | 55.0deg | hawk | 8.12 | 2.87 | 141 | 0 | ground |
| 0.6 | 55.0deg | bat | 5.48 | 2.72 | 115 | 0 | ground |
| 0.8 | 0.0deg | dart | 57.18 | 12.84 | 624 | 0 | ground |
| 0.8 | 0.0deg | glide | 77.02 | 15.73 | 825 | 0 | ground |
| 0.8 | 0.0deg | jet | 55.18 | 10.23 | 603 | 0 | ground |
| 0.8 | 0.0deg | lock | 54.11 | 10.75 | 594 | 0 | ground |
| 0.8 | 0.0deg | squid | 56.52 | 12.27 | 619 | 0 | ground |
| 0.8 | 0.0deg | hawk | 50.82 | 9.47 | 560 | 0 | ground |
| 0.8 | 0.0deg | bat | 46.93 | 9.04 | 521 | 0 | ground |
| 0.8 | 8.6deg | dart | 56.20 | 12.52 | 618 | 0 | ground |
| 0.8 | 8.6deg | glide | 68.99 | 14.11 | 747 | 0 | ground |
| 0.8 | 8.6deg | jet | 49.62 | 8.62 | 550 | 0 | ground |
| 0.8 | 8.6deg | lock | 52.99 | 10.57 | 585 | 0 | ground |
| 0.8 | 8.6deg | squid | 55.46 | 12.16 | 611 | 0 | ground |
| 0.8 | 8.6deg | hawk | 47.68 | 8.85 | 532 | 0 | ground |
| 0.8 | 8.6deg | bat | 45.43 | 8.62 | 509 | 0 | ground |
| 0.8 | 20.0deg | dart | 49.11 | 10.16 | 550 | 0 | ground |
| 0.8 | 20.0deg | glide | 48.17 | 9.83 | 541 | 0 | ground |
| 0.8 | 20.0deg | jet | 29.41 | 4.80 | 352 | 0 | ground |
| 0.8 | 20.0deg | lock | 47.75 | 9.44 | 536 | 0 | ground |
| 0.8 | 20.0deg | squid | 49.35 | 10.93 | 552 | 0 | ground |
| 0.8 | 20.0deg | hawk | 35.99 | 6.55 | 418 | 0 | ground |
| 0.8 | 20.0deg | bat | 31.22 | 5.36 | 370 | 0 | ground |
| 0.8 | 35.0deg | dart | 15.14 | 3.23 | 213 | 0 | ground |
| 0.8 | 35.0deg | glide | 10.92 | 3.19 | 171 | 0 | ground |
| 0.8 | 35.0deg | jet | 15.68 | 3.16 | 218 | 0 | ground |
| 0.8 | 35.0deg | lock | 23.72 | 4.43 | 299 | 0 | ground |
| 0.8 | 35.0deg | squid | 25.04 | 5.84 | 311 | 0 | ground |
| 0.8 | 35.0deg | hawk | 13.64 | 3.12 | 198 | 0 | ground |
| 0.8 | 35.0deg | bat | 15.79 | 3.31 | 219 | 0 | ground |
| 0.8 | 55.0deg | dart | 3.95 | 2.90 | 103 | 0 | ground |
| 0.8 | 55.0deg | glide | 39.47 | 9.88 | 459 | 0 | ground |
| 0.8 | 55.0deg | jet | 4.42 | 2.81 | 108 | 0 | ground |
| 0.8 | 55.0deg | lock | 7.86 | 3.00 | 142 | 0 | ground |
| 0.8 | 55.0deg | squid | 0.66 | 2.22 | 70 | 0 | obstacle |
| 0.8 | 55.0deg | hawk | 9.23 | 3.14 | 156 | 0 | ground |
| 0.8 | 55.0deg | bat | 6.50 | 2.93 | 129 | 0 | ground |
| 1.0 | 0.0deg | dart | 58.47 | 13.34 | 638 | 0 | ground |
| 1.0 | 0.0deg | glide | 87.36 | 17.79 | 930 | 0 | ground |
| 1.0 | 0.0deg | jet | 57.18 | 10.65 | 623 | 0 | ground |
| 1.0 | 0.0deg | lock | 56.60 | 11.29 | 620 | 0 | ground |
| 1.0 | 0.0deg | squid | 59.97 | 12.93 | 655 | 0 | ground |
| 1.0 | 0.0deg | hawk | 53.66 | 9.95 | 589 | 0 | ground |
| 1.0 | 0.0deg | bat | 48.12 | 9.36 | 532 | 0 | ground |
| 1.0 | 8.6deg | dart | 57.73 | 13.08 | 635 | 0 | ground |
| 1.0 | 8.6deg | glide | 72.66 | 14.73 | 786 | 0 | ground |
| 1.0 | 8.6deg | jet | 53.21 | 9.16 | 588 | 0 | ground |
| 1.0 | 8.6deg | lock | 55.73 | 11.17 | 615 | 0 | ground |
| 1.0 | 8.6deg | squid | 58.91 | 12.84 | 647 | 0 | ground |
| 1.0 | 8.6deg | hawk | 50.97 | 9.39 | 566 | 0 | ground |
| 1.0 | 8.6deg | bat | 47.44 | 9.10 | 530 | 0 | ground |
| 1.0 | 20.0deg | dart | 50.48 | 10.29 | 566 | 0 | ground |
| 1.0 | 20.0deg | glide | 39.58 | 7.95 | 458 | 0 | ground |
| 1.0 | 20.0deg | jet | 32.15 | 5.13 | 382 | 0 | ground |
| 1.0 | 20.0deg | lock | 50.62 | 9.95 | 567 | 0 | ground |
| 1.0 | 20.0deg | squid | 50.31 | 11.01 | 564 | 0 | ground |
| 1.0 | 20.0deg | hawk | 38.37 | 6.88 | 444 | 0 | ground |
| 1.0 | 20.0deg | bat | 36.02 | 6.15 | 420 | 0 | ground |
| 1.0 | 35.0deg | dart | 15.83 | 3.36 | 223 | 0 | ground |
| 1.0 | 35.0deg | glide | 13.82 | 3.50 | 204 | 0 | ground |
| 1.0 | 35.0deg | jet | 17.25 | 3.36 | 237 | 0 | ground |
| 1.0 | 35.0deg | lock | 22.12 | 4.14 | 286 | 0 | ground |
| 1.0 | 35.0deg | squid | 24.53 | 5.78 | 309 | 0 | ground |
| 1.0 | 35.0deg | hawk | 14.00 | 3.25 | 204 | 0 | ground |
| 1.0 | 35.0deg | bat | 17.00 | 3.48 | 234 | 0 | ground |
| 1.0 | 55.0deg | dart | 4.61 | 3.09 | 114 | 0 | ground |
| 1.0 | 55.0deg | glide | 58.24 | 12.53 | 650 | 0 | ground |
| 1.0 | 55.0deg | jet | 5.38 | 3.01 | 122 | 0 | ground |
| 1.0 | 55.0deg | lock | 7.00 | 3.31 | 137 | 0 | ground |
| 1.0 | 55.0deg | squid | 17.94 | 6.18 | 246 | 0 | ground |
| 1.0 | 55.0deg | hawk | 11.12 | 3.73 | 178 | 0 | ground |
| 1.0 | 55.0deg | bat | 7.57 | 3.12 | 143 | 0 | ground |

### スイープ詳細（yard）
| charge | elevation | preset | distance_m | flight_time_s | score | thermal_combo | end_reason |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | --- |
| 0.2 | 0.0deg | dart | 17.17 | 3.65 | 186 | 0 | ground |
| 0.2 | 0.0deg | glide | 16.24 | 3.40 | 177 | 0 | ground |
| 0.2 | 0.0deg | jet | 7.99 | 1.54 | 94 | 0 | ground |
| 0.2 | 0.0deg | lock | 9.40 | 1.77 | 109 | 0 | ground |
| 0.2 | 0.0deg | squid | 15.92 | 3.52 | 174 | 0 | ground |
| 0.2 | 0.0deg | hawk | 7.43 | 1.44 | 89 | 0 | ground |
| 0.2 | 0.0deg | bat | 7.77 | 1.49 | 92 | 0 | ground |
| 0.2 | 8.6deg | dart | 11.51 | 2.30 | 130 | 0 | ground |
| 0.2 | 8.6deg | glide | 15.47 | 3.26 | 170 | 0 | ground |
| 0.2 | 8.6deg | jet | 7.78 | 1.60 | 93 | 0 | ground |
| 0.2 | 8.6deg | lock | 8.94 | 1.76 | 104 | 0 | ground |
| 0.2 | 8.6deg | squid | 15.82 | 3.57 | 173 | 0 | ground |
| 0.2 | 8.6deg | hawk | 7.17 | 1.48 | 87 | 0 | ground |
| 0.2 | 8.6deg | bat | 7.59 | 1.54 | 91 | 0 | ground |
| 0.2 | 20.0deg | dart | 7.84 | 1.77 | 94 | 0 | ground |
| 0.2 | 20.0deg | glide | 7.36 | 1.63 | 89 | 0 | ground |
| 0.2 | 20.0deg | jet | 6.43 | 1.50 | 80 | 0 | ground |
| 0.2 | 20.0deg | lock | 7.68 | 1.66 | 92 | 0 | ground |
| 0.2 | 20.0deg | squid | 13.95 | 3.28 | 155 | 0 | ground |
| 0.2 | 20.0deg | hawk | 6.25 | 1.47 | 78 | 0 | ground |
| 0.2 | 20.0deg | bat | 6.66 | 1.52 | 82 | 0 | ground |
| 0.2 | 35.0deg | dart | 4.52 | 1.36 | 62 | 0 | ground |
| 0.2 | 35.0deg | glide | 3.64 | 1.33 | 53 | 0 | ground |
| 0.2 | 35.0deg | jet | 4.07 | 1.29 | 57 | 0 | ground |
| 0.2 | 35.0deg | lock | 5.42 | 1.47 | 71 | 0 | ground |
| 0.2 | 35.0deg | squid | 5.33 | 1.50 | 70 | 0 | ground |
| 0.2 | 35.0deg | hawk | 3.73 | 1.32 | 54 | 0 | ground |
| 0.2 | 35.0deg | bat | 4.46 | 1.38 | 61 | 0 | ground |
| 0.2 | 55.0deg | dart | 1.14 | 1.36 | 29 | 0 | ground |
| 0.2 | 55.0deg | glide | 1.16 | 1.46 | 29 | 0 | ground |
| 0.2 | 55.0deg | jet | 0.89 | 1.37 | 26 | 0 | ground |
| 0.2 | 55.0deg | lock | 1.95 | 1.33 | 37 | 0 | ground |
| 0.2 | 55.0deg | squid | 1.47 | 1.39 | 32 | 0 | ground |
| 0.2 | 55.0deg | hawk | 1.21 | 1.41 | 29 | 0 | ground |
| 0.2 | 55.0deg | bat | 1.00 | 1.39 | 27 | 0 | ground |
| 0.4 | 0.0deg | dart | 28.14 | 6.50 | 296 | 0 | ground |
| 0.4 | 0.0deg | glide | 40.26 | 8.20 | 417 | 0 | ground |
| 0.4 | 0.0deg | jet | 16.03 | 2.74 | 175 | 0 | ground |
| 0.4 | 0.0deg | lock | 22.05 | 4.32 | 235 | 0 | ground |
| 0.4 | 0.0deg | squid | 31.27 | 6.78 | 327 | 0 | ground |
| 0.4 | 0.0deg | hawk | 18.54 | 3.48 | 200 | 0 | ground |
| 0.4 | 0.0deg | bat | 19.14 | 3.63 | 206 | 0 | ground |
| 0.4 | 8.6deg | dart | 28.39 | 6.47 | 300 | 0 | ground |
| 0.4 | 8.6deg | glide | 40.01 | 8.22 | 416 | 0 | ground |
| 0.4 | 8.6deg | jet | 13.94 | 2.46 | 155 | 0 | ground |
| 0.4 | 8.6deg | lock | 22.36 | 4.43 | 239 | 0 | ground |
| 0.4 | 8.6deg | squid | 31.87 | 6.97 | 335 | 0 | ground |
| 0.4 | 8.6deg | hawk | 15.06 | 2.71 | 166 | 0 | ground |
| 0.4 | 8.6deg | bat | 16.94 | 3.09 | 185 | 0 | ground |
| 0.4 | 20.0deg | dart | 14.45 | 2.85 | 163 | 0 | ground |
| 0.4 | 20.0deg | glide | 22.33 | 4.58 | 241 | 0 | ground |
| 0.4 | 20.0deg | jet | 10.99 | 2.16 | 127 | 0 | ground |
| 0.4 | 20.0deg | lock | 16.34 | 3.12 | 181 | 0 | ground |
| 0.4 | 20.0deg | squid | 27.18 | 6.07 | 290 | 0 | ground |
| 0.4 | 20.0deg | hawk | 10.79 | 2.08 | 125 | 0 | ground |
| 0.4 | 20.0deg | bat | 11.49 | 2.20 | 132 | 0 | ground |
| 0.4 | 35.0deg | dart | 6.54 | 1.71 | 84 | 0 | ground |
| 0.4 | 35.0deg | glide | 6.56 | 1.74 | 85 | 0 | ground |
| 0.4 | 35.0deg | jet | 6.39 | 1.65 | 83 | 0 | ground |
| 0.4 | 35.0deg | lock | 8.69 | 1.97 | 106 | 0 | ground |
| 0.4 | 35.0deg | squid | 8.29 | 2.00 | 102 | 0 | ground |
| 0.4 | 35.0deg | hawk | 7.06 | 1.78 | 90 | 0 | ground |
| 0.4 | 35.0deg | bat | 7.54 | 1.84 | 94 | 0 | ground |
| 0.4 | 55.0deg | dart | 1.86 | 1.61 | 39 | 0 | ground |
| 0.4 | 55.0deg | glide | 2.49 | 1.70 | 45 | 0 | ground |
| 0.4 | 55.0deg | jet | 1.74 | 1.60 | 37 | 0 | ground |
| 0.4 | 55.0deg | lock | 3.01 | 1.57 | 50 | 0 | ground |
| 0.4 | 55.0deg | squid | 2.29 | 1.64 | 43 | 0 | ground |
| 0.4 | 55.0deg | hawk | 2.12 | 1.65 | 41 | 0 | ground |
| 0.4 | 55.0deg | bat | 1.97 | 1.61 | 40 | 0 | ground |
| 0.6 | 0.0deg | dart | 28.34 | 8.21 | 303 | 0 | ground |
| 0.6 | 0.0deg | glide | 137.27 | 26.86 | 1730 | 2 | ground |
| 0.6 | 0.0deg | jet | 23.64 | 3.96 | 253 | 0 | ground |
| 0.6 | 0.0deg | lock | 30.00 | 7.02 | 317 | 0 | ground |
| 0.6 | 0.0deg | squid | 88.12 | 22.04 | 1219 | 2 | ground |
| 0.6 | 0.0deg | hawk | 27.70 | 5.54 | 293 | 0 | ground |
| 0.6 | 0.0deg | bat | 21.01 | 4.84 | 226 | 0 | ground |
| 0.6 | 8.6deg | dart | 30.27 | 8.48 | 323 | 0 | ground |
| 0.6 | 8.6deg | glide | 140.71 | 27.05 | 1765 | 2 | ground |
| 0.6 | 8.6deg | jet | 20.16 | 3.35 | 220 | 0 | ground |
| 0.6 | 8.6deg | lock | 30.60 | 6.98 | 325 | 0 | ground |
| 0.6 | 8.6deg | squid | 103.14 | 23.68 | 1377 | 2 | ground |
| 0.6 | 8.6deg | hawk | 26.22 | 4.97 | 280 | 0 | ground |
| 0.6 | 8.6deg | bat | 23.43 | 4.77 | 252 | 0 | ground |
| 0.6 | 20.0deg | dart | 18.77 | 3.46 | 210 | 0 | ground |
| 0.6 | 20.0deg | glide | 36.84 | 7.46 | 390 | 0 | ground |
| 0.6 | 20.0deg | jet | 15.57 | 2.80 | 177 | 0 | ground |
| 0.6 | 20.0deg | lock | 26.47 | 5.22 | 286 | 0 | ground |
| 0.6 | 20.0deg | squid | 53.29 | 11.60 | 554 | 0 | ground |
| 0.6 | 20.0deg | hawk | 16.18 | 2.88 | 182 | 0 | ground |
| 0.6 | 20.0deg | bat | 17.44 | 3.08 | 195 | 0 | ground |
| 0.6 | 35.0deg | dart | 8.01 | 1.99 | 103 | 0 | ground |
| 0.6 | 35.0deg | glide | 6.88 | 1.93 | 92 | 0 | ground |
| 0.6 | 35.0deg | jet | 8.50 | 1.99 | 107 | 0 | ground |
| 0.6 | 35.0deg | lock | 11.18 | 2.37 | 134 | 0 | ground |
| 0.6 | 35.0deg | squid | 8.84 | 2.14 | 111 | 0 | ground |
| 0.6 | 35.0deg | hawk | 9.07 | 2.12 | 113 | 0 | ground |
| 0.6 | 35.0deg | bat | 9.91 | 2.23 | 122 | 0 | ground |
| 0.6 | 55.0deg | dart | 2.22 | 1.87 | 46 | 0 | ground |
| 0.6 | 55.0deg | glide | 3.93 | 2.02 | 63 | 0 | ground |
| 0.6 | 55.0deg | jet | 2.36 | 1.86 | 47 | 0 | ground |
| 0.6 | 55.0deg | lock | 3.47 | 1.83 | 58 | 0 | ground |
| 0.6 | 55.0deg | squid | 2.53 | 1.93 | 49 | 0 | ground |
| 0.6 | 55.0deg | hawk | 3.39 | 1.91 | 57 | 0 | ground |
| 0.6 | 55.0deg | bat | 2.63 | 1.88 | 50 | 0 | ground |
| 0.8 | 0.0deg | dart | 43.15 | 11.47 | 611 | 1 | ground |
| 0.8 | 0.0deg | glide | 152.68 | 28.43 | 1891 | 2 | ground |
| 0.8 | 0.0deg | jet | 30.93 | 5.30 | 482 | 1 | ground |
| 0.8 | 0.0deg | lock | 43.32 | 9.95 | 611 | 1 | ground |
| 0.8 | 0.0deg | squid | 132.03 | 26.39 | 1681 | 2 | ground |
| 0.8 | 0.0deg | hawk | 29.24 | 7.21 | 311 | 0 | ground |
| 0.8 | 0.0deg | bat | 22.01 | 4.62 | 240 | 0 | ground |
| 0.8 | 8.6deg | dart | 43.60 | 11.40 | 615 | 1 | ground |
| 0.8 | 8.6deg | glide | 153.55 | 28.57 | 1900 | 2 | ground |
| 0.8 | 8.6deg | jet | 29.26 | 4.76 | 467 | 1 | ground |
| 0.8 | 8.6deg | lock | 44.35 | 10.29 | 623 | 1 | ground |
| 0.8 | 8.6deg | squid | 135.88 | 26.93 | 1721 | 2 | ground |
| 0.8 | 8.6deg | hawk | 31.88 | 7.33 | 341 | 0 | ground |
| 0.8 | 8.6deg | bat | 25.66 | 5.95 | 279 | 0 | ground |
| 0.8 | 20.0deg | dart | 25.16 | 4.42 | 278 | 0 | ground |
| 0.8 | 20.0deg | glide | 63.43 | 12.62 | 660 | 0 | ground |
| 0.8 | 20.0deg | jet | 21.88 | 3.64 | 245 | 0 | ground |
| 0.8 | 20.0deg | lock | 34.08 | 7.78 | 366 | 0 | ground |
| 0.8 | 20.0deg | squid | 130.66 | 26.41 | 1666 | 2 | ground |
| 0.8 | 20.0deg | hawk | 27.52 | 4.90 | 300 | 0 | ground |
| 0.8 | 20.0deg | bat | 24.89 | 4.25 | 273 | 0 | ground |
| 0.8 | 35.0deg | dart | 9.35 | 2.26 | 120 | 0 | ground |
| 0.8 | 35.0deg | glide | 7.32 | 2.18 | 100 | 0 | ground |
| 0.8 | 35.0deg | jet | 10.76 | 2.33 | 134 | 0 | ground |
| 0.8 | 35.0deg | lock | 13.72 | 2.74 | 164 | 0 | ground |
| 0.8 | 35.0deg | squid | 9.50 | 2.33 | 121 | 0 | ground |
| 0.8 | 35.0deg | hawk | 10.90 | 2.41 | 136 | 0 | ground |
| 0.8 | 35.0deg | bat | 12.57 | 2.63 | 152 | 0 | ground |
| 0.8 | 55.0deg | dart | 2.59 | 2.15 | 54 | 0 | ground |
| 0.8 | 55.0deg | glide | 22.01 | 5.68 | 248 | 0 | ground |
| 0.8 | 55.0deg | jet | 3.00 | 2.12 | 58 | 0 | ground |
| 0.8 | 55.0deg | lock | 3.99 | 2.10 | 67 | 0 | ground |
| 0.8 | 55.0deg | squid | 2.77 | 2.33 | 55 | 0 | ground |
| 0.8 | 55.0deg | hawk | 4.63 | 2.19 | 74 | 0 | ground |
| 0.8 | 55.0deg | bat | 3.46 | 2.14 | 62 | 0 | ground |
| 1.0 | 0.0deg | dart | 53.23 | 12.70 | 718 | 1 | ground |
| 1.0 | 0.0deg | glide | 158.37 | 29.05 | 1950 | 2 | ground |
| 1.0 | 0.0deg | jet | 38.50 | 7.15 | 564 | 1 | ground |
| 1.0 | 0.0deg | lock | 48.08 | 10.85 | 663 | 1 | ground |
| 1.0 | 0.0deg | squid | 136.88 | 26.88 | 1732 | 2 | ground |
| 1.0 | 0.0deg | hawk | 42.36 | 9.41 | 602 | 1 | ground |
| 1.0 | 0.0deg | bat | 20.17 | 7.37 | 376 | 1 | ground |
| 1.0 | 8.6deg | dart | 54.82 | 13.15 | 736 | 1 | ground |
| 1.0 | 8.6deg | glide | 158.84 | 29.15 | 1955 | 2 | ground |
| 1.0 | 8.6deg | jet | 46.61 | 10.36 | 648 | 1 | ground |
| 1.0 | 8.6deg | lock | 49.54 | 11.49 | 680 | 1 | ground |
| 1.0 | 8.6deg | squid | 140.12 | 27.43 | 1766 | 2 | ground |
| 1.0 | 8.6deg | hawk | 43.91 | 9.90 | 619 | 1 | ground |
| 1.0 | 8.6deg | bat | 24.27 | 7.97 | 420 | 1 | ground |
| 1.0 | 20.0deg | dart | 38.76 | 9.00 | 568 | 1 | ground |
| 1.0 | 20.0deg | glide | 151.63 | 27.90 | 1878 | 2 | ground |
| 1.0 | 20.0deg | jet | 31.58 | 5.02 | 497 | 1 | ground |
| 1.0 | 20.0deg | lock | 46.22 | 10.87 | 642 | 1 | ground |
| 1.0 | 20.0deg | squid | 139.36 | 27.25 | 1757 | 2 | ground |
| 1.0 | 20.0deg | hawk | 37.33 | 7.56 | 552 | 1 | ground |
| 1.0 | 20.0deg | bat | 32.05 | 6.12 | 499 | 1 | ground |
| 1.0 | 35.0deg | dart | 11.30 | 2.56 | 294 | 1 | ground |
| 1.0 | 35.0deg | glide | 8.33 | 2.48 | 264 | 1 | ground |
| 1.0 | 35.0deg | jet | 14.02 | 2.75 | 322 | 1 | ground |
| 1.0 | 35.0deg | lock | 17.93 | 3.32 | 210 | 0 | ground |
| 1.0 | 35.0deg | squid | 11.13 | 2.63 | 141 | 0 | ground |
| 1.0 | 35.0deg | hawk | 13.68 | 2.79 | 168 | 0 | ground |
| 1.0 | 35.0deg | bat | 16.58 | 3.17 | 347 | 1 | ground |
| 1.0 | 55.0deg | dart | 3.17 | 2.40 | 64 | 0 | ground |
| 1.0 | 55.0deg | glide | 21.36 | 5.79 | 246 | 0 | ground |
| 1.0 | 55.0deg | jet | 3.83 | 2.37 | 71 | 0 | ground |
| 1.0 | 55.0deg | lock | 4.83 | 2.35 | 80 | 0 | ground |
| 1.0 | 55.0deg | squid | 4.45 | 3.10 | 75 | 0 | ground |
| 1.0 | 55.0deg | hawk | 5.87 | 2.47 | 90 | 0 | ground |
| 1.0 | 55.0deg | bat | 4.44 | 2.38 | 76 | 0 | ground |

### スイープ詳細（gym）
| charge | elevation | preset | distance_m | flight_time_s | score | thermal_combo | end_reason |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | --- |
| 0.2 | 0.0deg | dart | 69.52 | 13.91 | 763 | 0 | ground |
| 0.2 | 0.0deg | glide | 77.71 | 15.21 | 845 | 0 | ground |
| 0.2 | 0.0deg | jet | 41.78 | 6.37 | 485 | 0 | ground |
| 0.2 | 0.0deg | lock | 61.36 | 11.60 | 681 | 0 | ground |
| 0.2 | 0.0deg | squid | 64.54 | 13.58 | 713 | 0 | ground |
| 0.2 | 0.0deg | hawk | 52.75 | 9.47 | 595 | 0 | ground |
| 0.2 | 0.0deg | bat | 48.44 | 8.81 | 552 | 0 | ground |
| 0.2 | 8.6deg | dart | 67.37 | 13.64 | 741 | 0 | ground |
| 0.2 | 8.6deg | glide | 75.41 | 14.79 | 822 | 0 | ground |
| 0.2 | 8.6deg | jet | 33.73 | 5.08 | 405 | 0 | ground |
| 0.2 | 8.6deg | lock | 59.47 | 11.33 | 662 | 0 | ground |
| 0.2 | 8.6deg | squid | 63.84 | 13.48 | 706 | 0 | ground |
| 0.2 | 8.6deg | hawk | 48.88 | 8.77 | 557 | 0 | ground |
| 0.2 | 8.6deg | bat | 44.34 | 7.97 | 511 | 0 | ground |
| 0.2 | 20.0deg | dart | 60.15 | 12.29 | 670 | 0 | ground |
| 0.2 | 20.0deg | glide | 70.35 | 13.76 | 772 | 0 | ground |
| 0.2 | 20.0deg | jet | 25.33 | 4.00 | 322 | 0 | ground |
| 0.2 | 20.0deg | lock | 54.69 | 10.53 | 615 | 0 | ground |
| 0.2 | 20.0deg | squid | 62.33 | 13.22 | 692 | 0 | ground |
| 0.2 | 20.0deg | hawk | 39.87 | 7.12 | 467 | 0 | ground |
| 0.2 | 20.0deg | bat | 30.00 | 5.06 | 368 | 0 | ground |
| 0.2 | 35.0deg | dart | 34.20 | 6.63 | 411 | 0 | ground |
| 0.2 | 35.0deg | glide | 44.72 | 8.96 | 517 | 0 | ground |
| 0.2 | 35.0deg | jet | 15.58 | 2.92 | 225 | 0 | ground |
| 0.2 | 35.0deg | lock | 43.12 | 8.41 | 501 | 0 | ground |
| 0.2 | 35.0deg | squid | 54.05 | 11.58 | 610 | 0 | ground |
| 0.2 | 35.0deg | hawk | 18.91 | 3.51 | 258 | 0 | ground |
| 0.2 | 35.0deg | bat | 18.19 | 3.46 | 251 | 0 | ground |
| 0.2 | 55.0deg | dart | 7.79 | 2.67 | 148 | 0 | ground |
| 0.2 | 55.0deg | glide | 0.41 | 1.21 | 74 | 0 | ground |
| 0.2 | 55.0deg | jet | 5.35 | 2.50 | 124 | 0 | ground |
| 0.2 | 55.0deg | lock | 14.07 | 3.16 | 211 | 0 | ground |
| 0.2 | 55.0deg | squid | 0.65 | 1.14 | 77 | 0 | ground |
| 0.2 | 55.0deg | hawk | 0.48 | 1.17 | 75 | 0 | ground |
| 0.2 | 55.0deg | bat | 0.49 | 1.13 | 75 | 0 | ground |
| 0.4 | 0.0deg | dart | 73.56 | 14.56 | 803 | 0 | ground |
| 0.4 | 0.0deg | glide | 83.63 | 16.15 | 904 | 0 | ground |
| 0.4 | 0.0deg | jet | 64.20 | 11.10 | 710 | 0 | ground |
| 0.4 | 0.0deg | lock | 65.71 | 12.29 | 725 | 0 | ground |
| 0.4 | 0.0deg | squid | 68.08 | 14.19 | 748 | 0 | ground |
| 0.4 | 0.0deg | hawk | 60.70 | 10.89 | 675 | 0 | ground |
| 0.4 | 0.0deg | bat | 54.50 | 10.29 | 612 | 0 | ground |
| 0.4 | 8.6deg | dart | 71.72 | 14.38 | 786 | 0 | ground |
| 0.4 | 8.6deg | glide | 81.98 | 15.93 | 888 | 0 | ground |
| 0.4 | 8.6deg | jet | 55.38 | 9.19 | 622 | 0 | ground |
| 0.4 | 8.6deg | lock | 64.56 | 12.19 | 714 | 0 | ground |
| 0.4 | 8.6deg | squid | 67.40 | 14.12 | 743 | 0 | ground |
| 0.4 | 8.6deg | hawk | 58.10 | 10.46 | 649 | 0 | ground |
| 0.4 | 8.6deg | bat | 52.67 | 9.88 | 595 | 0 | ground |
| 0.4 | 20.0deg | dart | 66.02 | 13.48 | 730 | 0 | ground |
| 0.4 | 20.0deg | glide | 76.39 | 14.88 | 834 | 0 | ground |
| 0.4 | 20.0deg | jet | 34.30 | 5.23 | 413 | 0 | ground |
| 0.4 | 20.0deg | lock | 60.71 | 11.61 | 677 | 0 | ground |
| 0.4 | 20.0deg | squid | 65.69 | 13.87 | 727 | 0 | ground |
| 0.4 | 20.0deg | hawk | 50.53 | 9.09 | 575 | 0 | ground |
| 0.4 | 20.0deg | bat | 44.31 | 8.05 | 513 | 0 | ground |
| 0.4 | 35.0deg | dart | 41.92 | 8.19 | 491 | 0 | ground |
| 0.4 | 35.0deg | glide | 50.48 | 10.04 | 577 | 0 | ground |
| 0.4 | 35.0deg | jet | 19.47 | 3.40 | 266 | 0 | ground |
| 0.4 | 35.0deg | lock | 49.62 | 9.61 | 568 | 0 | ground |
| 0.4 | 35.0deg | squid | 57.48 | 12.23 | 646 | 0 | ground |
| 0.4 | 35.0deg | hawk | 27.91 | 4.85 | 351 | 0 | ground |
| 0.4 | 35.0deg | bat | 22.64 | 4.14 | 298 | 0 | ground |
| 0.4 | 55.0deg | dart | 8.20 | 2.87 | 155 | 0 | ground |
| 0.4 | 55.0deg | glide | 30.23 | 6.48 | 375 | 0 | ground |
| 0.4 | 55.0deg | jet | 6.31 | 2.71 | 136 | 0 | ground |
| 0.4 | 55.0deg | lock | 14.85 | 3.36 | 221 | 0 | ground |
| 0.4 | 55.0deg | squid | 28.33 | 6.91 | 356 | 0 | ground |
| 0.4 | 55.0deg | hawk | 11.18 | 3.15 | 185 | 0 | ground |
| 0.4 | 55.0deg | bat | 8.88 | 2.93 | 162 | 0 | ground |
| 0.6 | 0.0deg | dart | 76.13 | 14.99 | 829 | 0 | ground |
| 0.6 | 0.0deg | glide | 87.31 | 16.76 | 942 | 0 | ground |
| 0.6 | 0.0deg | jet | 68.93 | 11.95 | 757 | 0 | ground |
| 0.6 | 0.0deg | lock | 68.48 | 12.72 | 753 | 0 | ground |
| 0.6 | 0.0deg | squid | 70.55 | 14.60 | 774 | 0 | ground |
| 0.6 | 0.0deg | hawk | 63.51 | 11.30 | 703 | 0 | ground |
| 0.6 | 0.0deg | bat | 55.48 | 10.66 | 623 | 0 | ground |
| 0.6 | 8.6deg | dart | 73.51 | 14.69 | 805 | 0 | ground |
| 0.6 | 8.6deg | glide | 84.07 | 16.22 | 912 | 0 | ground |
| 0.6 | 8.6deg | jet | 60.14 | 10.02 | 671 | 0 | ground |
| 0.6 | 8.6deg | lock | 66.80 | 12.53 | 738 | 0 | ground |
| 0.6 | 8.6deg | squid | 69.80 | 14.55 | 769 | 0 | ground |
| 0.6 | 8.6deg | hawk | 60.25 | 10.76 | 672 | 0 | ground |
| 0.6 | 8.6deg | bat | 53.43 | 10.12 | 604 | 0 | ground |
| 0.6 | 20.0deg | dart | 65.31 | 13.23 | 726 | 0 | ground |
| 0.6 | 20.0deg | glide | 75.29 | 14.61 | 826 | 0 | ground |
| 0.6 | 20.0deg | jet | 36.09 | 5.46 | 433 | 0 | ground |
| 0.6 | 20.0deg | lock | 61.75 | 11.76 | 690 | 0 | ground |
| 0.6 | 20.0deg | squid | 67.10 | 14.13 | 744 | 0 | ground |
| 0.6 | 20.0deg | hawk | 51.28 | 9.15 | 585 | 0 | ground |
| 0.6 | 20.0deg | bat | 43.56 | 7.86 | 508 | 0 | ground |
| 0.6 | 35.0deg | dart | 34.78 | 6.64 | 422 | 0 | ground |
| 0.6 | 35.0deg | glide | 37.69 | 7.75 | 452 | 0 | ground |
| 0.6 | 35.0deg | jet | 20.05 | 3.53 | 275 | 0 | ground |
| 0.6 | 35.0deg | lock | 47.06 | 9.08 | 545 | 0 | ground |
| 0.6 | 35.0deg | squid | 50.75 | 10.86 | 582 | 0 | ground |
| 0.6 | 35.0deg | hawk | 22.84 | 4.12 | 303 | 0 | ground |
| 0.6 | 35.0deg | bat | 22.14 | 4.15 | 296 | 0 | ground |
| 0.6 | 55.0deg | dart | 7.34 | 3.07 | 300 | 1 | ground |
| 0.6 | 55.0deg | glide | 46.93 | 10.31 | 696 | 1 | ground |
| 0.6 | 55.0deg | jet | 6.37 | 2.93 | 290 | 1 | ground |
| 0.6 | 55.0deg | lock | 13.51 | 3.45 | 361 | 1 | ground |
| 0.6 | 55.0deg | squid | 0.98 | 1.70 | 236 | 1 | ground |
| 0.6 | 55.0deg | hawk | 13.85 | 3.52 | 365 | 1 | ground |
| 0.6 | 55.0deg | bat | 9.30 | 3.16 | 319 | 1 | ground |
| 0.8 | 0.0deg | dart | 79.54 | 15.47 | 864 | 0 | ground |
| 0.8 | 0.0deg | glide | 90.79 | 17.24 | 979 | 0 | ground |
| 0.8 | 0.0deg | jet | 73.56 | 12.64 | 803 | 0 | ground |
| 0.8 | 0.0deg | lock | 71.16 | 13.08 | 781 | 0 | ground |
| 0.8 | 0.0deg | squid | 72.49 | 14.84 | 795 | 0 | ground |
| 0.8 | 0.0deg | hawk | 66.50 | 11.70 | 733 | 0 | ground |
| 0.8 | 0.0deg | bat | 56.02 | 11.00 | 628 | 0 | ground |
| 0.8 | 8.6deg | dart | 75.67 | 15.01 | 829 | 0 | ground |
| 0.8 | 8.6deg | glide | 85.33 | 16.28 | 927 | 0 | ground |
| 0.8 | 8.6deg | jet | 65.97 | 11.11 | 730 | 0 | ground |
| 0.8 | 8.6deg | lock | 69.05 | 12.85 | 763 | 0 | ground |
| 0.8 | 8.6deg | squid | 71.76 | 14.82 | 790 | 0 | ground |
| 0.8 | 8.6deg | hawk | 62.74 | 11.10 | 699 | 0 | ground |
| 0.8 | 8.6deg | bat | 54.14 | 10.48 | 613 | 0 | ground |
| 0.8 | 20.0deg | dart | 64.81 | 12.96 | 723 | 0 | ground |
| 0.8 | 20.0deg | glide | 73.51 | 14.14 | 961 | 1 | ground |
| 0.8 | 20.0deg | jet | 38.68 | 5.77 | 461 | 0 | ground |
| 0.8 | 20.0deg | lock | 62.86 | 11.89 | 704 | 0 | ground |
| 0.8 | 20.0deg | squid | 68.00 | 14.21 | 755 | 0 | ground |
| 0.8 | 20.0deg | hawk | 51.97 | 9.17 | 594 | 0 | ground |
| 0.8 | 20.0deg | bat | 43.83 | 7.86 | 513 | 0 | ground |
| 0.8 | 35.0deg | dart | 25.02 | 4.39 | 478 | 1 | ground |
| 0.8 | 35.0deg | glide | 29.83 | 6.36 | 527 | 1 | ground |
| 0.8 | 35.0deg | jet | 20.93 | 3.67 | 437 | 1 | ground |
| 0.8 | 35.0deg | lock | 45.43 | 8.71 | 682 | 1 | ground |
| 0.8 | 35.0deg | squid | 47.59 | 10.26 | 703 | 1 | ground |
| 0.8 | 35.0deg | hawk | 21.00 | 3.95 | 438 | 1 | ground |
| 0.8 | 35.0deg | bat | 22.12 | 4.18 | 449 | 1 | ground |
| 0.8 | 55.0deg | dart | 7.59 | 3.28 | 306 | 1 | ground |
| 0.8 | 55.0deg | glide | 63.91 | 14.33 | 869 | 1 | ground |
| 0.8 | 55.0deg | jet | 7.25 | 3.14 | 303 | 1 | ground |
| 0.8 | 55.0deg | lock | 13.82 | 3.66 | 368 | 1 | ground |
| 0.8 | 55.0deg | squid | 1.24 | 2.37 | 242 | 1 | ground |
| 0.8 | 55.0deg | hawk | 15.47 | 3.85 | 385 | 1 | ground |
| 0.8 | 55.0deg | bat | 10.17 | 3.40 | 332 | 1 | ground |
| 1.0 | 0.0deg | dart | 84.24 | 16.11 | 912 | 0 | ground |
| 1.0 | 0.0deg | glide | 98.84 | 18.62 | 1061 | 0 | ground |
| 1.0 | 0.0deg | jet | 77.58 | 13.09 | 843 | 0 | ground |
| 1.0 | 0.0deg | lock | 74.35 | 13.45 | 813 | 0 | ground |
| 1.0 | 0.0deg | squid | 74.31 | 15.02 | 814 | 0 | ground |
| 1.0 | 0.0deg | hawk | 69.79 | 12.10 | 767 | 0 | ground |
| 1.0 | 0.0deg | bat | 57.35 | 11.32 | 641 | 0 | ground |
| 1.0 | 8.6deg | dart | 79.74 | 15.59 | 871 | 0 | ground |
| 1.0 | 8.6deg | glide | 87.91 | 16.56 | 1105 | 1 | ground |
| 1.0 | 8.6deg | jet | 71.47 | 11.97 | 787 | 0 | ground |
| 1.0 | 8.6deg | lock | 72.10 | 13.25 | 795 | 0 | ground |
| 1.0 | 8.6deg | squid | 73.60 | 15.01 | 810 | 0 | ground |
| 1.0 | 8.6deg | hawk | 66.16 | 11.57 | 735 | 0 | ground |
| 1.0 | 8.6deg | bat | 55.27 | 11.00 | 625 | 0 | ground |
| 1.0 | 20.0deg | dart | 65.93 | 13.01 | 887 | 1 | ground |
| 1.0 | 20.0deg | glide | 66.08 | 12.58 | 890 | 1 | ground |
| 1.0 | 20.0deg | jet | 43.12 | 6.32 | 658 | 1 | ground |
| 1.0 | 20.0deg | lock | 64.76 | 12.15 | 875 | 1 | ground |
| 1.0 | 20.0deg | squid | 68.50 | 14.14 | 912 | 1 | ground |
| 1.0 | 20.0deg | hawk | 53.95 | 9.41 | 767 | 1 | ground |
| 1.0 | 20.0deg | bat | 45.97 | 8.27 | 686 | 1 | ground |
| 1.0 | 35.0deg | dart | 24.08 | 4.26 | 472 | 1 | ground |
| 1.0 | 35.0deg | glide | 37.88 | 7.90 | 610 | 1 | ground |
| 1.0 | 35.0deg | jet | 22.29 | 3.84 | 454 | 1 | ground |
| 1.0 | 35.0deg | lock | 44.24 | 8.34 | 673 | 1 | ground |
| 1.0 | 35.0deg | squid | 46.67 | 10.08 | 697 | 1 | ground |
| 1.0 | 35.0deg | hawk | 20.81 | 3.98 | 439 | 1 | ground |
| 1.0 | 35.0deg | bat | 23.13 | 4.33 | 462 | 1 | ground |
| 1.0 | 55.0deg | dart | 8.34 | 3.48 | 317 | 1 | ground |
| 1.0 | 55.0deg | glide | 79.06 | 15.66 | 1025 | 1 | ground |
| 1.0 | 55.0deg | jet | 8.44 | 3.33 | 319 | 1 | ground |
| 1.0 | 55.0deg | lock | 12.94 | 3.92 | 363 | 1 | ground |
| 1.0 | 55.0deg | squid | 35.73 | 9.62 | 590 | 1 | ground |
| 1.0 | 55.0deg | hawk | 14.51 | 4.47 | 379 | 1 | ground |
| 1.0 | 55.0deg | bat | 11.21 | 3.64 | 346 | 1 | ground |

## visual
- command: `node scripts/visual.mjs --out-dir reports\assets\2026-12-12-483e6f8 --json-out reports\assets\2026-12-12-483e6f8\_visual.json`
- started_at: 2026-12-12 22:23:20 JST
- finished_at: 2026-12-12 22:23:47 JST
- duration_ms: 27390.9
- exit_code: 0

### stdout
```text
VISUAL OK: 7 presets captured, aim=11.54fps (86.66ms), flight=13.37fps (74.81ms)
```
