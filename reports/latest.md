# Measurement Report (2026-12-13 / c03a7f9)

## メタ情報
- executed_at: 2026-12-13 13:47:27 JST
- branch: main
- commit: c03a7f915890174d7362a2f61dd6c06dfd69f9ad (c03a7f9)
- commit_subject: 折り紙フェーズ（折り方レシピ導出・UI画面遷移・全81組合せスイープ測定）を実装
- working_tree_dirty: false
- overall_status: EXIT_0
- previous_report: 2026-12-13-a26efd4.md

## 物理モデル実装仕様（剛性・形状ごとの空力特性）
- 翼剛性・弾塑性たわみ（コミット `b4f0e35` 以降）:
  - `src/sim/GliderModel.ts`: 各機体の形状（`halfSpan`, `rootChord`, `rootWingPly`, `meanWingPly`, `keelDepth`, `wingletHeight`）から片持ち梁ベースで `bendingStiffness`, `torsionalStiffness`, `yieldAngleRad`, `naturalFreq` を算出。
  - `src/sim/GliderBody.ts`: 投擲パルスの慣性・座屈曲げモーメントと飛行中の空力曲げモーメントから、弾塑性たわみ（`wingFlex`, `wingPlasticFlex`）および翼端ねじり（`wingTwist`）を更新し、パネルの法線・位置・追加抗力（`flexDrag`）へ反映。
- 形状由来の空力メカニズム:
  - `src/sim/GliderModel.ts`: ウイングレットのエンドプレート効果による有効アスペクト比（`effectiveAspectRatio`）と横流れ遮断率（`wingletFactor`）、前縁後退角（`sweepRad`）・テーパー比（`taperRatio`）・実効摩擦抗力係数（`skinFriction`）、翼根折り重なり厚み（`rootWingPly`）に基づく失速開始角（`stallStart`）・剥離遷移幅（`stallWidth`）を形状から自動算出。
  - `src/sim/GliderBody.ts`: 有限翼の有効アスペクト比による誘導抗力低減（前縁吸引）、高速域の強後退デルタ翼の前縁渦揚力・渦吸引、横滑り時の翼端クロスフロー損失（ウイングレットによる遮断）をパネル空力へ反映。
  - `src/sim/Stage.ts`: 既存3ステージの風特性を調整（`schoolyard`: `[0.55, 0, 0.1]`, `yard`: `[1.1, 0, -0.5]`, `gym`: `[0.9, 0, 1.8]`）。

## 実行サマリ
| step | command | exit_code | duration_ms |
| --- | --- | ---: | ---: |
| smoke | `node scripts/build-win.mjs --bundle-only && node scripts/smoke.mjs --timing-out reports\assets\2026-12-13-c03a7f9\_smoke.json` | 0 | 64343.8 |
| measure | `node scripts/measure.mjs --json-out reports\assets\2026-12-13-c03a7f9\_measure.json` | 0 | 761221.9 |
| visual | `node scripts/visual.mjs --out-dir reports\assets\2026-12-13-c03a7f9 --json-out reports\assets\2026-12-13-c03a7f9\_visual.json` | 0 | 24918.8 |

## smoke 時間内訳と高速化前後比較
- mode: fast
- gl_backend: swiftshader
- score: 541 / distance: 48.2m / replay_score: 670
- reference_before_report: 2026-12-12-1a71764.md (287210.2 ms)

| phase | before_ms (realtime) | after_ms (current) | Δms |
| --- | ---: | ---: | ---: |
| build_bundle_ms | 5214.1 | 5268.4 | +54.3 |
| browser_launch_ms | 560.8 | 1034.6 | +473.8 |
| page_load_ms | 3401.3 | 1609.0 | -1792.3 |
| air_view_ms | 9907.5 | 4776.9 | -5130.6 |
| throw_1_ms | 43539.0 | 5784.6 | -37754.4 |
| again_btn_ms | 1967.1 | 1802.3 | -164.8 |
| throw_2_ms | 86644.2 | 4281.5 | -82362.7 |
| space_retry_ms | 2626.3 | 1589.5 | -1036.8 |
| throw_3_ms | 45758.0 | 4377.0 | -41381.0 |
| share_ms | 2582.2 | 2115.2 | -467.0 |
| gif_ms | 31168.5 | 16385.8 | -14782.7 |
| replay_url_ms | 48240.7 | 6572.9 | -41667.8 |
| browser_close_ms | 140.8 | 202.5 | +61.7 |
| origami_phase_ms | n/a | 8000.7 | n/a |
| total_smoke_script_ms | 276536.8 | 58532.7 | -218004.1 |
| total_with_build_ms | 281750.9 | 64343.8 | -217407.1 |

## ビルドサイズ
| file | raw_kb | gzip_kb | raw_bytes | gzip_bytes |
| --- | ---: | ---: | ---: | ---: |
| dist/web/index.html | 16.88 | 4.38 | 17280 | 4481 |
| dist/web/assets/index-CaviPOj2.js | 663.56 | 175.46 | 679490 | 179667 |
| desktop/bundle.html | 680.40 | 179.94 | 696727 | 184261 |
| dist/win-64/PaperGlider.exe | 50973.31 | 45637.44 | 52196671 | 46732740 |

## 描画速度
- viewport: 960x540
- gfx: low
- stage: schoolyard
- gl_backend: swiftshader
- webgl_renderer: unknown

| phase | samples | avg_fps | avg_ms | p50_ms | p95_ms | max_ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| aim | 40 | 9.80 | 102.08 | 83.30 | 100.00 | 1416.70 |
| flight | 45 | 13.17 | 75.92 | 83.30 | 83.40 | 83.40 |

## 前回との差分
- baseline: 2026-12-13-a26efd4.md (source: json)

### ビルドサイズ差分
| file | Δraw_kb | Δgzip_kb | Δraw_bytes |
| --- | ---: | ---: | ---: |
| dist/web/index.html | +4.59 | +0.92 | +4697 |
| dist/web/assets/index-CaviPOj2.js | +7.81 | +2.64 | +8004 |
| desktop/bundle.html | +12.41 | +3.49 | +12701 |
| dist/win-64/PaperGlider.exe | +0.00 | +0.00 | +0 |

### 描画速度差分
| phase | Δavg_fps | Δavg_ms | Δp95_ms |
| --- | ---: | ---: | ---: |
| aim | -1.79 | +15.79 | +0.00 |
| flight | -0.13 | +0.74 | +0.00 |

### ステージ × 機体 飛行測定差分
| stage | preset | Δdistance_m | Δflight_time_s | Δmax_alt_m | Δscore | Δpitch_std_deg | Δroll_std_deg | Δmax_lat_m | Δv_avg_ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| schoolyard | dart | -8.99 | -4.17 | -0.18 | -91 | +0.26 | -1.16 | -13.35 | +0.74 |
| schoolyard | glide | -1.62 | -0.49 | -0.03 | -17 | -0.19 | -0.02 | -0.37 | +0.07 |
| schoolyard | jet | -2.66 | -0.44 | -0.01 | -27 | +0.77 | -0.11 | -0.07 | +0.04 |
| schoolyard | lock | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| schoolyard | squid | -1.02 | -0.34 | -0.02 | -11 | -0.19 | -0.01 | -0.16 | +0.04 |
| schoolyard | hawk | +0.00 | -0.44 | -0.03 | +0 | +0.10 | -0.13 | -1.50 | +0.18 |
| schoolyard | bat | +1.78 | +0.71 | +0.02 | +18 | -0.67 | +0.06 | +1.58 | -0.20 |
| yard | dart | -11.03 | -5.55 | -0.45 | -113 | +4.92 | -2.20 | -23.10 | +0.78 |
| yard | glide | -10.23 | -2.05 | -0.29 | -103 | +0.61 | -0.20 | -5.61 | +0.01 |
| yard | jet | -0.40 | -0.07 | -0.04 | -4 | -0.01 | -0.09 | -0.29 | +0.00 |
| yard | lock | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| yard | squid | -31.99 | -6.50 | -3.87 | -640 | +0.68 | -0.11 | -29.65 | -0.16 |
| yard | hawk | +1.66 | -1.08 | -0.05 | +16 | +0.58 | -1.06 | -4.59 | +0.23 |
| yard | bat | +0.19 | +1.00 | +0.03 | +3 | -0.98 | +1.01 | +4.93 | -0.25 |
| gym | dart | -0.86 | -3.97 | -0.20 | -9 | -0.24 | -1.27 | -9.58 | +0.97 |
| gym | glide | -2.64 | -0.68 | -0.03 | -26 | -0.13 | +0.08 | -1.03 | +0.05 |
| gym | jet | -5.38 | -0.86 | -0.02 | -53 | +1.30 | -0.11 | +0.29 | +0.08 |
| gym | lock | +0.00 | +0.00 | +0.00 | +0 | +0.00 | +0.00 | +0.00 | +0.00 |
| gym | squid | -1.78 | -0.49 | -0.02 | -18 | -0.15 | +0.06 | -0.60 | +0.03 |
| gym | hawk | +0.86 | -0.23 | -0.03 | +8 | -0.07 | +0.30 | +0.04 | +0.18 |
| gym | bat | +3.52 | +0.73 | +0.02 | +35 | -0.50 | -0.14 | -0.86 | -0.13 |

### 投擲条件スイープ 1位回数差分（全75組合せ）
| preset | prev_dist_1st | curr_dist_1st | Δdist_1st | prev_score_1st | curr_score_1st | Δscore_1st | prev_time_1st | curr_time_1st | Δtime_1st |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| dart | 10 | 0 | -10 | 10 | 0 | -10 | 12 | 0 | -12 |
| glide | 23 | 24 | +1 | 23 | 24 | +1 | 22 | 24 | +2 |
| jet | 1 | 1 | +0 | 1 | 1 | +0 | 0 | 0 | +0 |
| lock | 10 | 9 | -1 | 10 | 10 | +0 | 6 | 4 | -2 |
| squid | 30 | 38 | +8 | 30 | 40 | +10 | 35 | 47 | +12 |
| hawk | 1 | 3 | +2 | 1 | 5 | +4 | 0 | 0 | +0 |
| bat | 0 | 0 | +0 | 0 | 1 | +1 | 0 | 0 | +0 |

## 画面スクリーンショット
- stage: schoolyard / viewport: 960x540 / gfx: low

### 折り紙フェーズ
| label | recipe | 画面 |
| --- | --- | --- |
| origami-dart | point-2-narrow-dihedral | ![origami-dart](./assets/2026-12-13-c03a7f9/origami-dart.jpg) |
| origami-custom | flat-3-medium-winglet | ![origami-custom](./assets/2026-12-13-c03a7f9/origami-custom.jpg) |

| preset | 見た目（構え） | 飛行中（schoolyard） | 飛行スナップショット |
| --- | --- | --- | --- |
| dart | ![dart aim](./assets/2026-12-13-c03a7f9/aim-dart.jpg) | ![dart flight](./assets/2026-12-13-c03a7f9/flight-dart.jpg) | t=2.1s / alt=8.53m / v=5.81m/s |
| glide | ![glide aim](./assets/2026-12-13-c03a7f9/aim-glide.jpg) | ![glide flight](./assets/2026-12-13-c03a7f9/flight-glide.jpg) | t=2.1s / alt=8.15m / v=6.2m/s |
| jet | ![jet aim](./assets/2026-12-13-c03a7f9/aim-jet.jpg) | ![jet flight](./assets/2026-12-13-c03a7f9/flight-jet.jpg) | t=2.1s / alt=8.61m / v=5.95m/s |
| lock | ![lock aim](./assets/2026-12-13-c03a7f9/aim-lock.jpg) | ![lock flight](./assets/2026-12-13-c03a7f9/flight-lock.jpg) | t=2.1s / alt=8.3m / v=5.96m/s |
| squid | ![squid aim](./assets/2026-12-13-c03a7f9/aim-squid.jpg) | ![squid flight](./assets/2026-12-13-c03a7f9/flight-squid.jpg) | t=2.1s / alt=8.39m / v=5.65m/s |
| hawk | ![hawk aim](./assets/2026-12-13-c03a7f9/aim-hawk.jpg) | ![hawk flight](./assets/2026-12-13-c03a7f9/flight-hawk.jpg) | t=2.1s / alt=8.12m / v=6.37m/s |
| bat | ![bat aim](./assets/2026-12-13-c03a7f9/aim-bat.jpg) | ![bat flight](./assets/2026-12-13-c03a7f9/flight-bat.jpg) | t=2.1s / alt=8.15m / v=6.05m/s |

## smoke
- command: `node scripts/build-win.mjs --bundle-only && node scripts/smoke.mjs --timing-out reports\assets\2026-12-13-c03a7f9\_smoke.json`
- started_at: 2026-12-13 13:47:27 JST
- finished_at: 2026-12-13 13:48:31 JST
- duration_ms: 64343.8
- exit_code: 0

### stdout
```text
[1/4] Building web bundle (typecheck + vite)...

> paper-glider@0.1.0 build
> tsc --noEmit && vite build

[36mvite v5.4.21 [32mbuilding for production...[36m[39m
transforming...
[32m✓[39m 37 modules transformed.
rendering chunks...
computing gzip size...
[2mdist/web/[22m[32mindex.html                [39m[1m[2m 17.17 kB[22m[1m[22m[2m │ gzip:   4.50 kB[22m
[2mdist/web/[22m[36massets/index-CaviPOj2.js  [39m[1m[2m679.01 kB[22m[1m[22m[2m │ gzip: 180.17 kB[22m
[32m✓ built in 1.44s[39m
[2/4] Generating inline bundle.html & procedural app.ico...
 -> C:\Engineering\ShortGames\PAPER GLIDER\desktop\bundle.html (bundle-only mode, skipping dotnet)
SMOKE TIMING (fast): {"browser_launch_ms":1034.6,"page_load_ms":1609,"origami_phase_ms":8000.7,"air_view_ms":4776.9,"throw_1_ms":5784.6,"again_btn_ms":1802.3,"throw_2_ms":4281.5,"space_retry_ms":1589.5,"throw_3_ms":4377,"share_ms":2115.2,"gif_ms":16385.8,"replay_url_ms":6572.9,"browser_close_ms":202.5} total=58532.7ms
SMOKE OK: score 541, distance 48.2m
```

## measure
- command: `node scripts/measure.mjs --json-out reports\assets\2026-12-13-c03a7f9\_measure.json`
- started_at: 2026-12-13 13:48:31 JST
- finished_at: 2026-12-13 14:01:12 JST
- duration_ms: 761221.9
- exit_code: 0

### 測定条件（標準条件）
- charge: 0.6
- elevation_rad: 0.15
- yaw_rad: 0
- step_dt_sec: 0.033333
- max_sim_time_sec: 150

### 機体プリセット諸元・構造剛性
| preset | mass_g | span_mm | length_mm | aspect_ratio | effective_ar | sweep_deg | stall_start_deg | lift_slope | static_margin | elevator_trim_deg | bending_stiffness_Nm_rad | torsional_stiffness_Nm_rad | yield_angle_deg | natural_freq_rad_s | root_chord_mm | root_wing_ply | keel_depth_mm | winglet_height_mm |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| dart | 3.992 | 170.0 | 280.0 | 0.937 | 0.937 | 67.0 | 17.0 | 2.005 | 0.0700 | 3.00 | 0.9316 | 0.1135 | 13.29 | 180.0 | 280.0 | 3.85 | 30.0 | 0.0 |
| glide | 3.992 | 250.0 | 230.0 | 2.058 | 2.058 | 21.8 | 12.3 | 3.186 | 0.0700 | 3.00 | 0.0904 | 0.0122 | 5.39 | 76.1 | 150.0 | 1.44 | 25.0 | 0.0 |
| jet | 3.992 | 150.0 | 280.0 | 0.981 | 0.981 | 71.2 | 14.7 | 2.068 | 0.0710 | 3.00 | 0.8870 | 0.1017 | 12.54 | 180.0 | 260.0 | 2.67 | 30.0 | 0.0 |
| lock | 3.992 | 210.0 | 230.0 | 1.263 | 1.263 | 37.3 | 17.8 | 2.432 | 0.0700 | 3.00 | 0.4556 | 0.0520 | 10.11 | 180.0 | 210.0 | 4.72 | 22.0 | 0.0 |
| squid | 3.992 | 240.0 | 250.0 | 1.275 | 1.275 | 9.5 | 12.9 | 2.446 | 0.0710 | 3.00 | 0.1833 | 0.0295 | 7.75 | 112.9 | 200.0 | 2.62 | 12.0 | 0.0 |
| hawk | 3.992 | 220.0 | 230.0 | 1.831 | 2.330 | 24.4 | 12.3 | 3.381 | 0.0700 | 3.00 | 0.1554 | 0.0198 | 6.10 | 113.4 | 150.0 | 1.70 | 22.0 | 25.0 |
| bat | 3.992 | 210.0 | 230.0 | 1.266 | 1.266 | 37.3 | 17.8 | 2.435 | 0.0700 | 3.00 | 0.4550 | 0.0520 | 10.11 | 180.0 | 210.0 | 4.71 | 22.0 | 0.0 |

### ステージ × 機体 飛行測定結果（基本）
| stage | preset | distance_m | max_alt_m | flight_time_s | thermal_combo | score | end_reason | end_x_m | end_y_m | end_z_m | max_flex_deg | plastic_flex_deg | max_twist_deg | peak_moment_mNm | sim_wall_ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| schoolyard | dart | 47.53 | 10.64 | 8.87 | 0 | 528 | ground | 48.05 | 0.02 | -2.80 | 0.63 | 0.00 | 0.06 | 8.140 | 250842.3 |
| schoolyard | glide | 56.62 | 10.85 | 11.66 | 0 | 620 | ground | 57.19 | 0.03 | -1.76 | 9.72 | 1.75 | 0.90 | 12.410 | 279577.0 |
| schoolyard | jet | 33.50 | 10.62 | 5.35 | 0 | 388 | ground | 34.10 | 0.06 | -0.32 | 0.58 | 0.00 | 0.23 | 7.073 | 184566.5 |
| schoolyard | lock | 51.01 | 10.78 | 10.39 | 0 | 564 | ground | 51.28 | 0.02 | -5.81 | 1.58 | 0.00 | 0.07 | 10.486 | 269642.4 |
| schoolyard | squid | 50.90 | 10.88 | 11.36 | 0 | 563 | ground | 51.49 | 0.03 | -1.10 | 4.45 | 0.00 | 0.12 | 12.120 | 277604.1 |
| schoolyard | hawk | 53.05 | 10.81 | 10.49 | 0 | 585 | ground | 53.27 | 0.03 | -6.37 | 4.83 | 0.00 | 0.15 | 10.687 | 270429.7 |
| schoolyard | bat | 45.15 | 10.70 | 8.93 | 0 | 505 | ground | 45.11 | 0.02 | -7.59 | 1.58 | 0.00 | 0.07 | 10.448 | 251235.5 |
| yard | dart | 19.54 | 3.77 | 3.32 | 0 | 214 | ground | 46.20 | 0.05 | 6.38 | 0.64 | 0.00 | 0.17 | 8.203 | 87377.1 |
| yard | glide | 45.16 | 3.80 | 8.91 | 0 | 471 | ground | 69.68 | 0.02 | -4.78 | 10.32 | 1.97 | 0.91 | 12.268 | 127591.8 |
| yard | jet | 19.91 | 3.76 | 3.24 | 0 | 218 | ground | 46.60 | 0.07 | 6.51 | 0.59 | 0.00 | 0.22 | 7.198 | 86587.6 |
| yard | lock | 30.78 | 3.75 | 7.02 | 0 | 327 | ground | 50.26 | 0.02 | -10.16 | 1.62 | 0.00 | 0.05 | 10.195 | 117381.5 |
| yard | squid | 72.10 | 4.88 | 17.20 | 0 | 745 | ground | 77.99 | 0.03 | -40.97 | 4.70 | 0.00 | 0.03 | 11.745 | 145817.0 |
| yard | hawk | 31.22 | 3.76 | 6.94 | 0 | 331 | ground | 51.45 | 0.02 | -9.42 | 5.05 | 0.00 | 0.12 | 10.748 | 116975.7 |
| yard | bat | 23.02 | 3.66 | 5.19 | 0 | 249 | ground | 46.21 | 0.04 | -2.69 | 1.62 | 0.00 | 0.06 | 10.189 | 104760.8 |
| gym | dart | 61.17 | 13.98 | 11.41 | 0 | 682 | ground | 230.56 | 0.02 | 1.53 | 0.63 | 0.00 | 0.07 | 8.137 | 237037.2 |
| gym | glide | 88.90 | 14.17 | 17.43 | 0 | 960 | ground | 256.94 | 0.03 | 15.52 | 9.94 | 1.84 | 0.91 | 12.470 | 273291.2 |
| gym | jet | 40.68 | 13.95 | 6.40 | 0 | 477 | ground | 210.03 | 0.06 | -2.15 | 0.59 | 0.00 | 0.25 | 7.090 | 167393.0 |
| gym | lock | 57.40 | 14.11 | 12.80 | 0 | 645 | ground | 226.20 | 0.02 | -8.25 | 1.60 | 0.00 | 0.05 | 10.384 | 250223.9 |
| gym | squid | 82.32 | 14.18 | 17.70 | 0 | 894 | ground | 250.78 | 0.03 | 12.44 | 4.54 | 0.00 | 0.08 | 12.018 | 273797.2 |
| gym | hawk | 58.97 | 14.15 | 13.13 | 0 | 660 | ground | 227.41 | 0.03 | -10.63 | 4.90 | 0.00 | 0.13 | 10.624 | 253208.6 |
| gym | bat | 43.69 | 14.00 | 10.83 | 0 | 507 | ground | 204.92 | 0.02 | -25.45 | 1.60 | 0.00 | 0.05 | 10.244 | 230428.3 |

### ステージ × 機体 安定性・速度変化
| stage | preset | pitch_std_deg | roll_std_deg | max_abs_roll_deg | max_lat_m | v_start_ms | v_q25_ms | v_q50_ms | v_q75_ms | v_end_ms | v_min_ms | v_max_ms | v_avg_ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| schoolyard | dart | 8.58 | 1.23 | 3.07 | 2.51 | 6.42 | 6.02 | 6.07 | 5.31 | 5.01 | 3.42 | 6.55 | 5.45 |
| schoolyard | glide | 9.74 | 1.02 | 2.55 | 1.55 | 6.37 | 5.56 | 5.02 | 4.75 | 4.60 | 3.13 | 6.37 | 4.95 |
| schoolyard | jet | 11.86 | 0.33 | 1.19 | 0.26 | 6.44 | 4.24 | 6.83 | 7.68 | 8.14 | 3.42 | 8.14 | 6.39 |
| schoolyard | lock | 8.67 | 1.65 | 4.20 | 5.33 | 6.41 | 5.91 | 5.48 | 5.09 | 4.80 | 3.41 | 6.41 | 5.04 |
| schoolyard | squid | 9.67 | 1.06 | 2.62 | 0.91 | 6.38 | 4.81 | 4.73 | 4.54 | 4.29 | 2.76 | 6.38 | 4.57 |
| schoolyard | hawk | 9.56 | 2.03 | 5.13 | 5.82 | 6.41 | 6.55 | 5.50 | 5.14 | 4.91 | 3.42 | 6.56 | 5.22 |
| schoolyard | bat | 8.83 | 2.21 | 6.20 | 6.95 | 6.41 | 6.16 | 5.10 | 5.18 | 5.01 | 3.42 | 6.41 | 5.24 |
| yard | dart | 13.86 | 3.57 | 10.23 | 3.05 | 6.43 | 4.39 | 5.48 | 6.73 | 7.25 | 3.42 | 7.25 | 5.78 |
| yard | glide | 8.20 | 2.62 | 8.16 | 14.31 | 6.38 | 6.19 | 5.16 | 5.15 | 4.58 | 3.42 | 6.38 | 5.16 |
| yard | jet | 13.99 | 5.39 | 14.89 | 2.92 | 6.45 | 4.62 | 5.57 | 7.03 | 8.01 | 3.43 | 8.01 | 6.03 |
| yard | lock | 8.39 | 4.59 | 15.89 | 19.19 | 6.42 | 5.86 | 5.16 | 5.17 | 4.69 | 3.42 | 6.42 | 5.19 |
| yard | squid | 6.38 | 3.20 | 12.45 | 50.05 | 6.39 | 4.93 | 5.03 | 4.20 | 4.30 | 3.42 | 6.39 | 4.72 |
| yard | hawk | 8.92 | 5.05 | 17.28 | 18.53 | 6.43 | 6.11 | 5.46 | 5.33 | 4.66 | 3.43 | 6.45 | 5.33 |
| yard | bat | 9.16 | 9.90 | 26.27 | 11.69 | 6.42 | 5.00 | 6.16 | 5.27 | 5.35 | 3.42 | 6.42 | 5.44 |
| gym | dart | 7.31 | 1.31 | 2.81 | 3.77 | 6.36 | 6.55 | 5.27 | 5.28 | 5.12 | 3.39 | 6.57 | 5.48 |
| gym | glide | 7.82 | 2.61 | 6.81 | 18.15 | 6.30 | 5.50 | 5.18 | 5.18 | 4.63 | 3.38 | 6.81 | 5.27 |
| gym | jet | 10.88 | 0.81 | 3.73 | 1.81 | 6.39 | 5.03 | 7.08 | 7.72 | 8.32 | 3.40 | 8.32 | 6.62 |
| gym | lock | 7.54 | 3.10 | 7.97 | 7.45 | 6.34 | 5.20 | 5.18 | 4.32 | 4.75 | 3.38 | 6.34 | 4.93 |
| gym | squid | 7.40 | 2.58 | 5.61 | 16.98 | 6.27 | 5.36 | 4.93 | 4.73 | 4.30 | 3.27 | 6.27 | 4.87 |
| gym | hawk | 8.20 | 3.49 | 8.80 | 9.83 | 6.41 | 6.00 | 5.12 | 4.34 | 4.88 | 3.42 | 6.62 | 5.06 |
| gym | bat | 7.43 | 1.97 | 9.04 | 24.66 | 6.34 | 5.05 | 4.31 | 4.23 | 4.96 | 3.38 | 6.34 | 4.41 |

### 投げる強さごとの距離・たわみ変化（ゲーム内 3.5〜9.5 m/s ＋ 高パワー帯 11.5〜16.0 m/s / 仰角 8.6deg）
- speeds_ms: 3.5, 5, 6.5, 8, 9.5, 11.5, 13.5, 16
- unique_distance_1st_presets (6): glide, hawk, lock, jet, dart, squid

#### 強さごとの1位・2位表（ステージ × 初速）
| stage | speed_ms | band | dist_1st | dist_1st_m | dist_2nd | dist_2nd_m |
| --- | ---: | --- | --- | ---: | --- | ---: |
| schoolyard | 3.5 | in_game | glide | 53.64 | squid | 43.60 |
| schoolyard | 5.0 | in_game | glide | 62.16 | hawk | 50.99 |
| schoolyard | 6.5 | in_game | glide | 56.62 | hawk | 53.05 |
| schoolyard | 8.0 | in_game | hawk | 56.51 | squid | 54.45 |
| schoolyard | 9.5 | in_game | lock | 57.03 | dart | 55.95 |
| schoolyard | 11.5 | high_power | jet | 59.90 | lock | 59.83 |
| schoolyard | 13.5 | high_power | dart | 60.95 | lock | 60.31 |
| schoolyard | 16.0 | high_power | dart | 34.63 | jet | 27.92 |
| yard | 3.5 | in_game | squid | 15.29 | glide | 9.06 |
| yard | 5.0 | in_game | glide | 36.66 | squid | 29.46 |
| yard | 6.5 | in_game | squid | 72.10 | glide | 45.16 |
| yard | 8.0 | in_game | squid | 132.17 | lock | 44.80 |
| yard | 9.5 | in_game | squid | 96.57 | dart | 50.54 |
| yard | 11.5 | high_power | dart | 54.47 | lock | 54.10 |
| yard | 13.5 | high_power | dart | 51.28 | lock | 51.22 |
| yard | 16.0 | high_power | dart | 19.11 | jet | 18.74 |
| gym | 3.5 | in_game | glide | 82.63 | squid | 71.12 |
| gym | 5.0 | in_game | glide | 95.13 | squid | 78.65 |
| gym | 6.5 | in_game | glide | 88.90 | squid | 82.32 |
| gym | 8.0 | in_game | squid | 84.70 | dart | 61.37 |
| gym | 9.5 | in_game | squid | 83.41 | dart | 61.18 |
| gym | 11.5 | high_power | lock | 73.27 | dart | 70.44 |
| gym | 13.5 | high_power | lock | 79.51 | dart | 74.71 |
| gym | 16.0 | high_power | dart | 49.59 | lock | 33.49 |

#### 機体ごとのピーク初速・頭打ち／低下サマリ（ステージ × 機体）
| stage | preset | peak_speed_ms | peak_dist_m | dist_9.5ms | Δfrom_peak_9.5m | dist_16.0ms | Δfrom_peak_16.0m | max_flex_9.5deg | plastic_9.5deg | max_flex_16.0deg | plastic_16.0deg |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| schoolyard | dart | 13.5 | 60.95 | 55.95 | -5.00 | 34.63 | -26.32 | 1.61 | 0.00 | 6.68 | 0.00 |
| schoolyard | glide | 5.0 | 62.16 | 18.73 | -43.43 | 9.18 | -52.98 | 28.40 | 11.09 | 50.00 | 28.42 |
| schoolyard | jet | 11.5 | 59.90 | 46.45 | -13.45 | 27.92 | -31.98 | 1.49 | 0.00 | 6.19 | 0.00 |
| schoolyard | lock | 13.5 | 60.31 | 57.03 | -3.28 | 22.45 | -37.86 | 4.05 | 0.00 | 17.01 | 2.70 |
| schoolyard | squid | 8.0 | 54.45 | 54.32 | -0.13 | 7.03 | -47.42 | 11.60 | 1.29 | 50.00 | 23.34 |
| schoolyard | hawk | 8.0 | 56.51 | 49.81 | -6.70 | 6.13 | -50.38 | 12.76 | 2.93 | 50.00 | 25.59 |
| schoolyard | bat | 11.5 | 49.84 | 49.25 | -0.59 | 13.62 | -36.22 | 4.05 | 0.00 | 17.03 | 2.68 |
| yard | dart | 11.5 | 54.47 | 50.54 | -3.93 | 19.11 | -35.36 | 1.62 | 0.00 | 6.71 | 0.00 |
| yard | glide | 6.5 | 45.16 | 10.97 | -34.19 | 5.06 | -40.10 | 28.57 | 11.19 | 50.00 | 28.36 |
| yard | jet | 11.5 | 51.51 | 46.90 | -4.61 | 18.74 | -32.77 | 1.50 | 0.00 | 6.21 | 0.00 |
| yard | lock | 11.5 | 54.10 | 50.06 | -4.04 | 11.57 | -42.53 | 4.11 | 0.00 | 17.11 | 2.69 |
| yard | squid | 8.0 | 132.17 | 96.57 | -35.60 | 3.92 | -128.25 | 11.94 | 1.34 | 50.00 | 23.34 |
| yard | hawk | 9.5 | 43.97 | 43.97 | 0.00 | 3.63 | -40.34 | 13.11 | 3.01 | 50.00 | 25.57 |
| yard | bat | 11.5 | 36.41 | 24.53 | -11.88 | 9.27 | -27.14 | 4.11 | 0.00 | 17.14 | 2.68 |
| gym | dart | 13.5 | 74.71 | 61.18 | -13.53 | 49.59 | -25.12 | 1.61 | 0.00 | 6.69 | 0.00 |
| gym | glide | 5.0 | 95.13 | 27.04 | -68.09 | 17.29 | -77.84 | 28.59 | 11.18 | 50.00 | 28.41 |
| gym | jet | 13.5 | 71.81 | 59.79 | -12.02 | 33.15 | -38.66 | 1.49 | 0.00 | 6.20 | 0.00 |
| gym | lock | 13.5 | 79.51 | 60.96 | -18.55 | 33.49 | -46.02 | 4.07 | 0.00 | 17.05 | 2.70 |
| gym | squid | 8.0 | 84.70 | 83.41 | -1.29 | 12.29 | -72.41 | 11.72 | 1.32 | 50.00 | 23.34 |
| gym | hawk | 8.0 | 60.95 | 60.84 | -0.11 | 10.27 | -50.68 | 12.87 | 2.96 | 50.00 | 25.59 |
| gym | bat | 13.5 | 62.30 | 41.56 | -20.74 | 15.90 | -46.40 | 4.07 | 0.00 | 17.07 | 2.68 |

#### 強さ別 距離・たわみ一覧（schoolyard）
| preset | 3.5m/s (dist / flex / plastic) | 5.0m/s (dist / flex / plastic) | 6.5m/s (dist / flex / plastic) | 8.0m/s (dist / flex / plastic) | 9.5m/s (dist / flex / plastic) | 11.5m/s (dist / flex / plastic) | 13.5m/s (dist / flex / plastic) | 16.0m/s (dist / flex / plastic) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dart | 24.6m / 0.2° / 0.0° | 43.5m / 0.3° / 0.0° | 47.5m / 0.6° / 0.0° | 52.0m / 1.0° / 0.0° | 56.0m / 1.6° / 0.0° | 59.7m / 2.7° / 0.0° | 61.0m / 4.2° / 0.0° | 34.6m / 6.7° / 0.0° |
| glide | 53.6m / 2.6° / 0.0° | 62.2m / 5.3° / 0.0° | 56.6m / 9.7° / 1.8° | 34.9m / 17.2° / 5.5° | 18.7m / 28.4° / 11.1° | 10.1m / 49.2° / 21.6° | 9.2m / 50.0° / 28.1° | 9.2m / 50.0° / 28.4° |
| jet | 20.5m / 0.2° / 0.0° | 29.7m / 0.3° / 0.0° | 33.5m / 0.6° / 0.0° | 38.4m / 1.0° / 0.0° | 46.5m / 1.5° / 0.0° | 59.9m / 2.5° / 0.0° | 59.4m / 3.8° / 0.0° | 27.9m / 6.2° / 0.0° |
| lock | 42.7m / 0.5° / 0.0° | 48.0m / 0.9° / 0.0° | 51.0m / 1.6° / 0.0° | 54.1m / 2.6° / 0.0° | 57.0m / 4.0° / 0.0° | 59.8m / 6.7° / 0.0° | 60.3m / 10.5° / 0.0° | 22.4m / 17.0° / 2.7° |
| squid | 43.6m / 1.3° / 0.0° | 47.7m / 2.5° / 0.0° | 50.9m / 4.5° / 0.0° | 54.5m / 7.4° / 0.0° | 54.3m / 11.6° / 1.3° | 28.9m / 20.1° / 6.0° | 13.3m / 33.9° / 12.8° | 7.0m / 50.0° / 23.3° |
| hawk | 40.2m / 1.4° / 0.0° | 51.0m / 2.7° / 0.0° | 53.0m / 4.8° / 0.0° | 56.5m / 8.0° / 0.4° | 49.8m / 12.8° / 2.9° | 23.1m / 22.8° / 8.2° | 11.1m / 37.7° / 15.7° | 6.1m / 50.0° / 25.6° |
| bat | 34.6m / 0.5° / 0.0° | 42.8m / 0.9° / 0.0° | 45.1m / 1.6° / 0.0° | 47.6m / 2.6° / 0.0° | 49.3m / 4.0° / 0.0° | 49.8m / 6.7° / 0.0° | 49.1m / 10.5° / 0.0° | 13.6m / 17.0° / 2.7° |

#### 強さ別 距離・たわみ一覧（yard）
| preset | 3.5m/s (dist / flex / plastic) | 5.0m/s (dist / flex / plastic) | 6.5m/s (dist / flex / plastic) | 8.0m/s (dist / flex / plastic) | 9.5m/s (dist / flex / plastic) | 11.5m/s (dist / flex / plastic) | 13.5m/s (dist / flex / plastic) | 16.0m/s (dist / flex / plastic) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dart | 8.1m / 0.2° / 0.0° | 14.1m / 0.4° / 0.0° | 19.5m / 0.6° / 0.0° | 28.9m / 1.1° / 0.0° | 50.5m / 1.6° / 0.0° | 54.5m / 2.7° / 0.0° | 51.3m / 4.2° / 0.0° | 19.1m / 6.7° / 0.0° |
| glide | 9.1m / 3.0° / 0.0° | 36.7m / 5.7° / 0.1° | 45.2m / 10.3° / 2.0° | 25.8m / 17.6° / 5.6° | 11.0m / 28.6° / 11.2° | 4.8m / 49.2° / 21.7° | 5.0m / 50.0° / 28.1° | 5.1m / 50.0° / 28.4° |
| jet | 7.8m / 0.2° / 0.0° | 13.9m / 0.3° / 0.0° | 19.9m / 0.6° / 0.0° | 28.3m / 1.0° / 0.0° | 46.9m / 1.5° / 0.0° | 51.5m / 2.5° / 0.0° | 31.8m / 3.9° / 0.0° | 18.7m / 6.2° / 0.0° |
| lock | 8.8m / 0.5° / 0.0° | 22.7m / 0.9° / 0.0° | 30.8m / 1.6° / 0.0° | 44.8m / 2.7° / 0.0° | 50.1m / 4.1° / 0.0° | 54.1m / 6.8° / 0.0° | 51.2m / 10.6° / 0.0° | 11.6m / 17.1° / 2.7° |
| squid | 15.3m / 1.4° / 0.0° | 29.5m / 2.7° / 0.0° | 72.1m / 4.7° / 0.0° | 132.2m / 7.7° / 0.0° | 96.6m / 11.9° / 1.3° | 32.7m / 20.3° / 5.9° | 8.4m / 33.5° / 12.8° | 3.9m / 50.0° / 23.3° |
| hawk | 7.7m / 1.5° / 0.0° | 22.6m / 2.9° / 0.0° | 31.2m / 5.0° / 0.0° | 42.7m / 8.3° / 0.5° | 44.0m / 13.1° / 3.0° | 15.2m / 22.5° / 8.2° | 7.2m / 37.4° / 15.7° | 3.6m / 50.0° / 25.6° |
| bat | 8.1m / 0.5° / 0.0° | 20.1m / 0.9° / 0.0° | 23.0m / 1.6° / 0.0° | 23.9m / 2.7° / 0.0° | 24.5m / 4.1° / 0.0° | 36.4m / 6.8° / 0.0° | 26.1m / 10.6° / 0.0° | 9.3m / 17.1° / 2.7° |

#### 強さ別 距離・たわみ一覧（gym）
| preset | 3.5m/s (dist / flex / plastic) | 5.0m/s (dist / flex / plastic) | 6.5m/s (dist / flex / plastic) | 8.0m/s (dist / flex / plastic) | 9.5m/s (dist / flex / plastic) | 11.5m/s (dist / flex / plastic) | 13.5m/s (dist / flex / plastic) | 16.0m/s (dist / flex / plastic) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dart | 33.1m / 0.2° / 0.0° | 57.6m / 0.4° / 0.0° | 61.2m / 0.6° / 0.0° | 61.4m / 1.0° / 0.0° | 61.2m / 1.6° / 0.0° | 70.4m / 2.7° / 0.0° | 74.7m / 4.2° / 0.0° | 49.6m / 6.7° / 0.0° |
| glide | 82.6m / 2.8° / 0.0° | 95.1m / 5.4° / 0.0° | 88.9m / 9.9° / 1.8° | 61.0m / 17.4° / 5.6° | 27.0m / 28.6° / 11.2° | 16.6m / 49.3° / 21.7° | 16.5m / 50.0° / 28.1° | 17.3m / 50.0° / 28.4° |
| jet | 24.6m / 0.2° / 0.0° | 37.0m / 0.3° / 0.0° | 40.7m / 0.6° / 0.0° | 45.9m / 1.0° / 0.0° | 59.8m / 1.5° / 0.0° | 67.8m / 2.5° / 0.0° | 71.8m / 3.9° / 0.0° | 33.1m / 6.2° / 0.0° |
| lock | 55.9m / 0.5° / 0.0° | 56.3m / 0.9° / 0.0° | 57.4m / 1.6° / 0.0° | 59.4m / 2.6° / 0.0° | 61.0m / 4.1° / 0.0° | 73.3m / 6.8° / 0.0° | 79.5m / 10.5° / 0.0° | 33.5m / 17.1° / 2.7° |
| squid | 71.1m / 1.3° / 0.0° | 78.7m / 2.5° / 0.0° | 82.3m / 4.5° / 0.0° | 84.7m / 7.5° / 0.0° | 83.4m / 11.7° / 1.3° | 45.4m / 20.1° / 6.0° | 19.9m / 33.9° / 12.9° | 12.3m / 50.0° / 23.3° |
| hawk | 58.1m / 1.4° / 0.0° | 58.5m / 2.8° / 0.0° | 59.0m / 4.9° / 0.0° | 61.0m / 8.1° / 0.5° | 60.8m / 12.9° / 3.0° | 31.2m / 22.7° / 8.2° | 16.1m / 37.6° / 15.7° | 10.3m / 50.0° / 25.6° |
| bat | 43.3m / 0.5° / 0.0° | 47.8m / 0.9° / 0.0° | 43.7m / 1.6° / 0.0° | 39.5m / 2.6° / 0.0° | 41.6m / 4.1° / 0.0° | 51.6m / 6.8° / 0.0° | 62.3m / 10.5° / 0.0° | 15.9m / 17.1° / 2.7° |

### 投擲条件スイープ測定条件
- charges (powerLevel 1..5): 0.2, 0.4, 0.6, 0.8, 1 (speed_ms: 3.5, 5, 6.5, 8, 9.5)
- elevations: 0.0deg (0.0000 rad), 8.6deg (0.1500 rad), 20.0deg (0.3491 rad), 35.0deg (0.6109 rad), 55.0deg (0.9599 rad)
- yaw_rad: 0
- total_stage_conditions: 75 (3 stages × 25 conditions)
- total_flights: 525
- unique_distance_1st_presets (5): glide, squid, hawk, jet, lock

### 機体ごとの1位回数（条件 × ステージ 全75組合せ）
| preset | dist_1st_total | dist_1st_schoolyard | dist_1st_yard | dist_1st_gym | score_1st_total | score_1st_schoolyard | score_1st_yard | score_1st_gym | time_1st_total | time_1st_schoolyard | time_1st_yard | time_1st_gym |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| dart | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| glide | 24 | 9 | 6 | 9 | 24 | 10 | 5 | 9 | 24 | 9 | 7 | 8 |
| jet | 1 | 1 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| lock | 9 | 2 | 6 | 1 | 10 | 2 | 7 | 1 | 4 | 0 | 3 | 1 |
| squid | 38 | 11 | 12 | 15 | 40 | 11 | 14 | 15 | 47 | 16 | 15 | 16 |
| hawk | 3 | 2 | 1 | 0 | 5 | 2 | 3 | 0 | 0 | 0 | 0 | 0 |
| bat | 0 | 0 | 0 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |

### 条件 × ステージ 1位・2位表
| stage | charge | elevation | dist_1st | dist_1st_m | dist_2nd | dist_2nd_m | score_1st | score_1st_val | time_1st | time_1st_s |
| --- | ---: | ---: | --- | ---: | --- | ---: | --- | ---: | --- | ---: |
| schoolyard | 0.2 | 0.0deg | glide | 55.80 | hawk | 45.54 | glide | 609 | glide | 11.59 |
| schoolyard | 0.2 | 8.6deg | glide | 53.64 | squid | 43.60 | glide | 588 | glide | 11.16 |
| schoolyard | 0.2 | 20.0deg | squid | 42.23 | glide | 42.19 | glide/squid | 474 | squid | 9.59 |
| schoolyard | 0.2 | 35.0deg | squid | 36.39 | lock | 19.68 | squid | 417 | squid | 8.39 |
| schoolyard | 0.2 | 55.0deg | squid | 9.59 | lock | 7.83 | squid | 150 | squid | 2.70 |
| schoolyard | 0.4 | 0.0deg | glide | 63.75 | hawk | 52.94 | glide | 689 | glide | 13.20 |
| schoolyard | 0.4 | 8.6deg | glide | 62.16 | hawk | 50.99 | glide | 674 | glide | 12.95 |
| schoolyard | 0.4 | 20.0deg | glide | 52.21 | squid | 46.03 | glide | 576 | glide | 10.75 |
| schoolyard | 0.4 | 35.0deg | squid | 37.88 | lock | 23.53 | squid | 434 | squid | 8.70 |
| schoolyard | 0.4 | 55.0deg | squid | 8.56 | lock | 7.44 | squid | 142 | squid | 2.80 |
| schoolyard | 0.6 | 0.0deg | glide | 60.30 | hawk | 56.09 | glide | 655 | glide | 12.37 |
| schoolyard | 0.6 | 8.6deg | glide | 56.62 | hawk | 53.05 | glide | 620 | glide | 11.66 |
| schoolyard | 0.6 | 20.0deg | squid | 47.82 | lock | 46.05 | squid | 535 | squid | 10.81 |
| schoolyard | 0.6 | 35.0deg | squid | 30.91 | lock | 19.29 | squid | 367 | squid | 7.09 |
| schoolyard | 0.6 | 55.0deg | squid | 6.79 | hawk | 6.09 | squid | 128 | squid | 2.94 |
| schoolyard | 0.8 | 0.0deg | hawk | 58.65 | jet | 57.64 | hawk | 638 | squid | 12.07 |
| schoolyard | 0.8 | 8.6deg | hawk | 56.51 | squid | 54.45 | hawk | 620 | squid | 12.09 |
| schoolyard | 0.8 | 20.0deg | squid | 50.28 | lock | 49.06 | squid | 562 | squid | 11.29 |
| schoolyard | 0.8 | 35.0deg | squid | 26.04 | lock | 18.52 | squid | 322 | squid | 5.95 |
| schoolyard | 0.8 | 55.0deg | glide | 17.54 | hawk | 6.50 | glide | 236 | glide | 5.39 |
| schoolyard | 1.0 | 0.0deg | jet | 58.51 | lock | 56.86 | jet | 636 | squid | 11.94 |
| schoolyard | 1.0 | 8.6deg | lock | 57.03 | dart | 55.95 | lock | 627 | squid | 11.96 |
| schoolyard | 1.0 | 20.0deg | lock | 53.51 | squid | 49.91 | lock | 596 | squid | 11.17 |
| schoolyard | 1.0 | 35.0deg | squid | 28.07 | lock | 20.57 | squid | 344 | squid | 6.48 |
| schoolyard | 1.0 | 55.0deg | glide | 12.54 | squid | 7.66 | glide | 184 | glide | 5.80 |
| yard | 0.2 | 0.0deg | glide | 15.50 | squid | 15.35 | glide | 170 | squid | 3.38 |
| yard | 0.2 | 8.6deg | squid | 15.29 | glide | 9.06 | squid | 168 | squid | 3.44 |
| yard | 0.2 | 20.0deg | squid | 13.38 | lock | 7.59 | squid | 150 | squid | 3.09 |
| yard | 0.2 | 35.0deg | lock | 5.57 | squid | 5.56 | lock/squid | 72 | squid | 1.54 |
| yard | 0.2 | 55.0deg | lock | 2.06 | bat | 1.86 | lock | 38 | glide | 1.46 |
| yard | 0.4 | 0.0deg | glide | 37.50 | squid | 28.80 | glide | 390 | glide | 7.57 |
| yard | 0.4 | 8.6deg | glide | 36.66 | squid | 29.46 | glide | 383 | glide | 7.45 |
| yard | 0.4 | 20.0deg | squid | 25.53 | glide | 15.15 | squid | 273 | squid | 5.66 |
| yard | 0.4 | 35.0deg | squid | 8.84 | lock | 8.55 | squid | 108 | squid | 2.08 |
| yard | 0.4 | 55.0deg | lock | 3.13 | bat | 2.97 | lock | 51 | glide | 1.70 |
| yard | 0.6 | 0.0deg | glide | 65.32 | squid | 59.49 | squid | 769 | squid | 12.95 |
| yard | 0.6 | 8.6deg | squid | 72.10 | glide | 45.16 | squid | 745 | squid | 17.20 |
| yard | 0.6 | 20.0deg | squid | 44.34 | lock | 25.57 | squid | 465 | squid | 9.73 |
| yard | 0.6 | 35.0deg | lock | 10.98 | bat | 10.47 | lock | 132 | lock | 2.35 |
| yard | 0.6 | 55.0deg | hawk | 3.58 | bat | 3.55 | lock/hawk/bat | 59 | glide | 1.97 |
| yard | 0.8 | 0.0deg | squid | 128.10 | hawk | 44.86 | squid | 1640 | squid | 25.68 |
| yard | 0.8 | 8.6deg | squid | 132.17 | lock | 44.80 | squid | 1682 | squid | 26.18 |
| yard | 0.8 | 20.0deg | squid | 125.70 | lock | 32.97 | squid | 1613 | squid | 25.62 |
| yard | 0.8 | 35.0deg | lock | 13.62 | bat | 13.28 | lock | 163 | lock | 2.76 |
| yard | 0.8 | 55.0deg | glide | 4.93 | hawk | 4.69 | glide/hawk | 74 | glide | 2.29 |
| yard | 1.0 | 0.0deg | squid | 95.88 | lock | 47.47 | squid | 1320 | squid | 17.99 |
| yard | 1.0 | 8.6deg | squid | 96.57 | dart | 50.54 | squid | 1328 | squid | 18.14 |
| yard | 1.0 | 20.0deg | squid | 132.06 | lock | 45.93 | squid | 1681 | squid | 25.68 |
| yard | 1.0 | 35.0deg | lock | 18.02 | bat | 17.86 | lock | 361 | lock | 3.35 |
| yard | 1.0 | 55.0deg | glide | 6.36 | hawk | 5.66 | glide/hawk | 87 | glide | 3.24 |
| gym | 0.2 | 0.0deg | glide | 89.57 | squid | 74.21 | glide | 963 | glide | 18.00 |
| gym | 0.2 | 8.6deg | glide | 82.63 | squid | 71.12 | glide | 894 | glide | 16.93 |
| gym | 0.2 | 20.0deg | squid | 63.39 | glide | 59.78 | squid | 702 | squid | 14.73 |
| gym | 0.2 | 35.0deg | squid | 49.50 | lock | 35.07 | squid | 564 | squid | 11.52 |
| gym | 0.2 | 55.0deg | lock | 11.40 | bat | 7.28 | lock | 184 | lock | 3.09 |
| gym | 0.4 | 0.0deg | glide | 97.74 | squid | 80.73 | glide | 1045 | glide | 19.17 |
| gym | 0.4 | 8.6deg | glide | 95.13 | squid | 78.65 | glide | 1020 | glide | 18.92 |
| gym | 0.4 | 20.0deg | glide | 82.53 | squid | 73.84 | glide | 896 | glide | 16.92 |
| gym | 0.4 | 35.0deg | squid | 56.56 | lock | 42.32 | squid | 637 | squid | 13.35 |
| gym | 0.4 | 55.0deg | squid | 22.63 | lock | 11.23 | squid | 299 | squid | 5.71 |
| gym | 0.6 | 0.0deg | glide | 92.90 | squid | 84.16 | glide | 998 | glide | 18.02 |
| gym | 0.6 | 8.6deg | glide | 88.90 | squid | 82.32 | glide | 960 | squid | 17.70 |
| gym | 0.6 | 20.0deg | squid | 77.08 | glide | 63.09 | squid | 844 | squid | 17.03 |
| gym | 0.6 | 35.0deg | squid | 51.06 | lock | 36.20 | squid | 585 | squid | 11.82 |
| gym | 0.6 | 55.0deg | squid | 14.49 | lock | 10.05 | squid | 371 | squid | 4.02 |
| gym | 0.8 | 0.0deg | squid | 85.98 | hawk | 69.77 | squid | 930 | squid | 18.08 |
| gym | 0.8 | 8.6deg | squid | 84.70 | dart | 61.37 | squid | 920 | squid | 18.04 |
| gym | 0.8 | 20.0deg | squid | 78.52 | lock | 58.37 | squid | 1011 | squid | 17.23 |
| gym | 0.8 | 35.0deg | squid | 45.48 | lock | 32.89 | squid | 682 | squid | 10.38 |
| gym | 0.8 | 55.0deg | glide | 26.83 | lock | 10.24 | glide | 496 | glide | 7.64 |
| gym | 1.0 | 0.0deg | squid | 84.55 | lock | 70.17 | squid | 916 | squid | 17.60 |
| gym | 1.0 | 8.6deg | squid | 83.41 | dart | 61.18 | squid | 908 | squid | 17.58 |
| gym | 1.0 | 20.0deg | squid | 77.45 | lock | 60.90 | squid | 1001 | squid | 16.83 |
| gym | 1.0 | 35.0deg | squid | 44.09 | lock | 33.58 | squid | 671 | squid | 10.22 |
| gym | 1.0 | 55.0deg | glide | 18.26 | lock | 10.57 | glide | 408 | glide | 7.44 |

### 拡張条件スイープ（風・投擲向き yaw・空間制約：全35条件）
- total_conditions: 35
- total_flights: 245
- unique_distance_1st_presets (7): glide, hawk, lock, jet, squid, dart, bat

#### 機体ごとの1位回数（拡張条件スイープ）
| preset | dist_1st | score_1st | time_1st |
| --- | ---: | ---: | ---: |
| dart | 1 | 1 | 0 |
| glide | 7 | 7 | 6 |
| jet | 4 | 4 | 0 |
| lock | 5 | 5 | 2 |
| squid | 8 | 8 | 24 |
| hawk | 6 | 6 | 0 |
| bat | 4 | 4 | 4 |

#### 拡張条件ごとの1位・2位表
| scenario | axis | charge | elevation | yaw_rad | dist_1st | dist_1st_m | dist_2nd | dist_2nd_m | score_1st | score_1st_val | time_1st | time_1st_s |
| --- | --- | ---: | ---: | ---: | --- | ---: | --- | ---: | --- | ---: | --- | ---: |
| wind_calm | wind | 0.2 | 8.6deg | 0.00 | glide | 48.31 | hawk | 41.53 | glide | 535 | glide | 10.77 |
| wind_calm | wind | 0.4 | 8.6deg | 0.00 | glide | 52.32 | hawk | 47.64 | glide | 576 | glide | 11.65 |
| wind_calm | wind | 0.6 | 8.6deg | 0.00 | hawk | 49.64 | glide | 49.05 | hawk | 551 | glide/squid | 10.83 |
| wind_calm | wind | 0.8 | 8.6deg | 0.00 | hawk | 52.48 | lock | 50.23 | hawk | 581 | squid | 11.26 |
| wind_calm | wind | 1.0 | 8.6deg | 0.00 | lock | 53.13 | dart | 52.26 | lock | 589 | lock | 11.13 |
| wind_head | wind | 0.6 | 0.0deg | 0.00 | jet | 48.47 | hawk | 46.32 | jet | 539 | squid | 14.38 |
| wind_head | wind | 0.8 | 0.0deg | 0.00 | jet | 49.20 | hawk | 44.87 | jet | 544 | squid | 14.61 |
| wind_head | wind | 1.0 | 0.0deg | 0.00 | lock | 43.29 | dart | 42.86 | lock | 487 | squid | 13.74 |
| wind_head | wind | 0.6 | 8.6deg | 0.00 | hawk | 47.21 | glide | 44.32 | hawk | 533 | squid | 14.86 |
| wind_head | wind | 0.8 | 8.6deg | 0.00 | jet | 48.52 | hawk | 47.49 | jet | 546 | squid | 15.44 |
| wind_head | wind | 1.0 | 8.6deg | 0.00 | jet | 53.70 | lock | 46.08 | jet | 596 | squid | 14.72 |
| wind_tail | wind | 0.4 | 8.6deg | 0.00 | glide | 52.36 | squid | 47.54 | glide | 575 | glide | 9.59 |
| wind_tail | wind | 0.6 | 8.6deg | 0.00 | lock | 50.88 | glide | 50.69 | lock | 561 | squid | 9.80 |
| wind_tail | wind | 0.8 | 8.6deg | 0.00 | lock | 54.57 | squid | 52.58 | lock | 600 | squid | 10.16 |
| wind_tail | wind | 0.4 | 20.0deg | 0.00 | squid | 44.33 | lock | 33.73 | squid | 496 | squid | 8.91 |
| wind_tail | wind | 0.6 | 20.0deg | 0.00 | squid | 45.47 | lock | 36.22 | squid | 510 | squid | 9.07 |
| wind_tail | wind | 0.8 | 20.0deg | 0.00 | squid | 46.88 | lock | 39.47 | squid | 526 | squid | 9.24 |
| wind_cross | wind | 0.4 | 8.6deg | 0.00 | glide | 51.96 | hawk | 43.90 | glide | 572 | glide | 11.30 |
| wind_cross | wind | 0.6 | 8.6deg | 0.00 | glide | 49.21 | hawk | 46.66 | glide | 547 | squid | 10.48 |
| wind_cross | wind | 0.8 | 8.6deg | 0.00 | hawk | 53.12 | lock | 48.58 | hawk | 587 | squid | 10.86 |
| wind_cross | wind | 1.0 | 8.6deg | 0.00 | lock | 55.09 | dart | 53.50 | lock | 609 | lock | 10.99 |
| yard_yaw | yaw | 0.6 | 8.6deg | -0.30 | squid | 63.72 | glide | 53.69 | squid | 826 | squid | 13.77 |
| yard_yaw | yaw | 0.6 | 8.6deg | 0.30 | glide | 32.58 | squid | 31.87 | glide | 345 | squid | 6.95 |
| yard_yaw | yaw | 0.8 | 8.6deg | -0.30 | squid | 69.73 | hawk | 65.70 | squid | 893 | squid | 14.72 |
| yard_yaw | yaw | 0.8 | 8.6deg | 0.30 | squid | 44.12 | hawk | 30.88 | squid | 464 | squid | 9.57 |
| yard_yaw | yaw | 0.6 | 20.0deg | 0.30 | squid | 28.94 | lock | 22.71 | squid | 310 | squid | 6.40 |
| yard_yaw | yaw | 0.8 | 20.0deg | 0.30 | squid | 37.99 | lock | 27.94 | squid | 405 | squid | 8.36 |
| space_corridor | space | 0.4 | 8.6deg | 0.00 | glide | 51.36 | hawk | 47.71 | glide | 566 | glide | 11.43 |
| space_corridor | space | 0.6 | 8.6deg | 0.00 | hawk | 49.53 | glide | 47.69 | hawk | 550 | squid | 10.57 |
| space_corridor | space | 0.8 | 8.6deg | 0.00 | hawk | 52.72 | lock | 49.85 | hawk | 583 | squid | 10.96 |
| space_corridor | space | 1.0 | 8.6deg | 0.00 | dart | 48.49 | jet | 47.14 | dart | 541 | squid | 10.79 |
| space_blocker | space | 0.4 | 8.6deg | 0.00 | bat | 36.87 | squid | 21.79 | bat | 421 | bat | 8.36 |
| space_blocker | space | 0.6 | 8.6deg | 0.00 | bat | 37.64 | squid | 21.93 | bat | 430 | bat | 8.76 |
| space_blocker | space | 0.8 | 8.6deg | 0.00 | bat | 40.82 | squid | 22.05 | bat | 463 | bat | 9.27 |
| space_blocker | space | 0.6 | 8.6deg | 0.18 | bat | 36.54 | jet | 21.64 | bat | 419 | bat | 8.79 |

### 全条件合算 機体ごとの1位回数（全110条件）
- unique_distance_1st_presets (7): glide, squid, hawk, jet, lock, dart, bat
- unique_flight_time_1st_presets (5): glide, squid, lock, glide/squid, bat
| preset | dist_1st_total | score_1st_total | time_1st_total |
| --- | ---: | ---: | ---: |
| dart | 1 | 1 | 0 |
| glide | 31 | 31 | 30 |
| jet | 5 | 5 | 0 |
| lock | 14 | 15 | 6 |
| squid | 46 | 48 | 71 |
| hawk | 9 | 11 | 0 |
| bat | 4 | 5 | 4 |

### 折り方の組み合わせ別 投擲条件スイープ 1位回数（全81組合せ × 全75条件）
- total_recipes: 81 (nose 3 × folds 3 × wing 3 × tip 3)
- total_conditions: 75 (3 stages × 25 conditions)
- total_flights: 6075
- unique_distance_1st_recipes: 21
- unique_flight_time_1st_recipes: 16

#### 1位獲得 折り方組み合わせ一覧（距離・スコア・滞空時間のいずれかで1位を1回以上獲得＋代表7レシピ）
| recipe_key | preset | nose | folds | wing | tip | dist_1st | schoolyard | yard | gym | score_1st | time_1st |
| --- | --- | --- | ---: | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| point-1-wide-dihedral | - | point | 1 | wide | dihedral | 21 | 5 | 6 | 10 | 22 | 47 |
| point-3-wide-dihedral | - | point | 3 | wide | dihedral | 11 | 9 | 0 | 2 | 13 | 1 |
| flat-3-wide-dihedral | squid | flat | 3 | wide | dihedral | 9 | 0 | 5 | 4 | 8 | 4 |
| flat-1-wide-dihedral | - | flat | 1 | wide | dihedral | 6 | 1 | 1 | 4 | 6 | 3 |
| flat-1-narrow-dihedral | - | flat | 1 | narrow | dihedral | 4 | 2 | 0 | 2 | 4 | 1 |
| point-1-wide-winglet | - | point | 1 | wide | winglet | 3 | 1 | 2 | 0 | 3 | 6 |
| flat-1-medium-dihedral | - | flat | 1 | medium | dihedral | 3 | 2 | 1 | 0 | 3 | 4 |
| flat-2-narrow-dihedral | - | flat | 2 | narrow | dihedral | 3 | 1 | 0 | 2 | 3 | 0 |
| lock-3-wide-winglet | - | lock | 3 | wide | winglet | 2 | 1 | 1 | 0 | 4 | 0 |
| lock-2-wide-winglet | - | lock | 2 | wide | winglet | 2 | 0 | 2 | 0 | 3 | 2 |
| flat-3-medium-dihedral | - | flat | 3 | medium | dihedral | 2 | 0 | 1 | 1 | 2 | 1 |
| point-2-wide-dihedral | - | point | 2 | wide | dihedral | 2 | 2 | 0 | 0 | 1 | 0 |
| lock-3-wide-dihedral | - | lock | 3 | wide | dihedral | 1 | 0 | 1 | 0 | 3 | 0 |
| lock-2-wide-dihedral | - | lock | 2 | wide | dihedral | 1 | 0 | 1 | 0 | 2 | 1 |
| flat-3-narrow-dihedral | - | flat | 3 | narrow | dihedral | 1 | 0 | 1 | 0 | 1 | 1 |
| lock-1-wide-dihedral | - | lock | 1 | wide | dihedral | 1 | 0 | 1 | 0 | 1 | 1 |
| point-1-medium-anhedral | - | point | 1 | medium | anhedral | 1 | 0 | 1 | 0 | 1 | 1 |
| flat-1-wide-winglet | - | flat | 1 | wide | winglet | 1 | 1 | 0 | 0 | 1 | 0 |
| flat-2-medium-dihedral | - | flat | 2 | medium | dihedral | 1 | 1 | 0 | 0 | 1 | 0 |
| flat-2-wide-dihedral | glide | flat | 2 | wide | dihedral | 1 | 0 | 1 | 0 | 0 | 0 |
| point-1-wide-anhedral | - | point | 1 | wide | anhedral | 0 | 0 | 0 | 0 | 1 | 3 |
| lock-1-wide-winglet | - | lock | 1 | wide | winglet | 0 | 0 | 0 | 0 | 1 | 0 |
| flat-3-wide-winglet | - | flat | 3 | wide | winglet | 0 | 0 | 0 | 0 | 0 | 1 |
| flat-2-medium-winglet | hawk | flat | 2 | medium | winglet | 0 | 0 | 0 | 0 | 0 | 0 |
| lock-2-medium-anhedral | bat | lock | 2 | medium | anhedral | 0 | 0 | 0 | 0 | 0 | 0 |
| lock-2-medium-dihedral | lock | lock | 2 | medium | dihedral | 0 | 0 | 0 | 0 | 0 | 0 |
| point-2-narrow-dihedral | dart | point | 2 | narrow | dihedral | 0 | 0 | 0 | 0 | 0 | 0 |
| point-3-narrow-dihedral | jet | point | 3 | narrow | dihedral | 0 | 0 | 0 | 0 | 0 | 0 |

#### 折り方の軸別 1位回数集計（全75条件）
| axis | option | dist_1st | score_1st | time_1st |
| --- | --- | ---: | ---: | ---: |
| nose | point | 38 | 41 | 58 |
| nose | lock | 7 | 14 | 4 |
| nose | flat | 31 | 29 | 15 |
| folds | 1 | 40 | 43 | 66 |
| folds | 2 | 10 | 10 | 3 |
| folds | 3 | 26 | 31 | 8 |
| wing | narrow | 8 | 8 | 2 |
| wing | medium | 7 | 7 | 6 |
| wing | wide | 61 | 69 | 69 |
| tip | dihedral | 67 | 70 | 64 |
| tip | winglet | 8 | 12 | 9 |
| tip | anhedral | 1 | 2 | 4 |

### スイープ詳細（schoolyard）
| charge | elevation | preset | distance_m | flight_time_s | score | thermal_combo | max_flex_deg | plastic_flex_deg | max_twist_deg | end_reason |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 0.2 | 0.0deg | dart | 33.01 | 5.75 | 381 | 0 | 0.17 | 0.00 | 0.10 | ground |
| 0.2 | 0.0deg | glide | 55.80 | 11.59 | 609 | 0 | 2.54 | 0.00 | 0.06 | ground |
| 0.2 | 0.0deg | jet | 22.72 | 3.62 | 278 | 0 | 0.16 | 0.00 | 0.30 | ground |
| 0.2 | 0.0deg | lock | 43.85 | 8.86 | 490 | 0 | 0.43 | 0.00 | 0.03 | ground |
| 0.2 | 0.0deg | squid | 44.00 | 9.80 | 491 | 0 | 1.21 | 0.00 | 0.00 | ground |
| 0.2 | 0.0deg | hawk | 45.54 | 8.91 | 507 | 0 | 1.32 | 0.00 | 0.14 | ground |
| 0.2 | 0.0deg | bat | 38.31 | 7.42 | 434 | 0 | 0.44 | 0.00 | 0.08 | ground |
| 0.2 | 8.6deg | dart | 24.65 | 4.22 | 298 | 0 | 0.18 | 0.00 | 0.17 | ground |
| 0.2 | 8.6deg | glide | 53.64 | 11.16 | 588 | 0 | 2.63 | 0.00 | 0.19 | ground |
| 0.2 | 8.6deg | jet | 20.51 | 3.40 | 256 | 0 | 0.17 | 0.00 | 0.34 | ground |
| 0.2 | 8.6deg | lock | 42.70 | 8.64 | 478 | 0 | 0.45 | 0.00 | 0.06 | ground |
| 0.2 | 8.6deg | squid | 43.60 | 9.78 | 487 | 0 | 1.25 | 0.00 | 0.00 | ground |
| 0.2 | 8.6deg | hawk | 40.22 | 7.73 | 454 | 0 | 1.37 | 0.00 | 0.23 | ground |
| 0.2 | 8.6deg | bat | 34.59 | 6.59 | 397 | 0 | 0.45 | 0.00 | 0.13 | ground |
| 0.2 | 20.0deg | dart | 19.02 | 3.47 | 242 | 0 | 0.19 | 0.00 | 0.29 | ground |
| 0.2 | 20.0deg | glide | 42.19 | 8.55 | 474 | 0 | 2.75 | 0.00 | 0.52 | ground |
| 0.2 | 20.0deg | jet | 16.86 | 3.06 | 220 | 0 | 0.18 | 0.00 | 0.40 | ground |
| 0.2 | 20.0deg | lock | 38.56 | 7.77 | 438 | 0 | 0.48 | 0.00 | 0.13 | ground |
| 0.2 | 20.0deg | squid | 42.23 | 9.59 | 474 | 0 | 1.31 | 0.00 | 0.02 | ground |
| 0.2 | 20.0deg | hawk | 19.34 | 3.45 | 245 | 0 | 1.44 | 0.00 | 0.54 | ground |
| 0.2 | 20.0deg | bat | 21.17 | 3.81 | 264 | 0 | 0.48 | 0.00 | 0.26 | ground |
| 0.2 | 35.0deg | dart | 12.40 | 2.72 | 177 | 0 | 0.20 | 0.00 | 0.43 | ground |
| 0.2 | 35.0deg | glide | 10.71 | 2.59 | 160 | 0 | 2.92 | 0.00 | 1.79 | ground |
| 0.2 | 35.0deg | jet | 10.72 | 2.43 | 160 | 0 | 0.19 | 0.00 | 0.50 | ground |
| 0.2 | 35.0deg | lock | 19.68 | 3.70 | 250 | 0 | 0.51 | 0.00 | 0.30 | ground |
| 0.2 | 35.0deg | squid | 36.39 | 8.39 | 417 | 0 | 1.39 | 0.00 | 0.21 | ground |
| 0.2 | 35.0deg | hawk | 11.06 | 2.60 | 164 | 0 | 1.53 | 0.00 | 0.94 | ground |
| 0.2 | 35.0deg | bat | 14.28 | 2.97 | 196 | 0 | 0.51 | 0.00 | 0.49 | ground |
| 0.2 | 55.0deg | dart | 4.67 | 2.21 | 101 | 0 | 0.22 | 0.00 | 0.55 | ground |
| 0.2 | 55.0deg | glide | 2.23 | 2.34 | 76 | 0 | 3.11 | 0.00 | 2.13 | ground |
| 0.2 | 55.0deg | jet | 3.25 | 2.14 | 86 | 0 | 0.20 | 0.00 | 0.57 | ground |
| 0.2 | 55.0deg | lock | 7.83 | 2.38 | 132 | 0 | 0.54 | 0.00 | 0.65 | ground |
| 0.2 | 55.0deg | squid | 9.59 | 2.70 | 150 | 0 | 1.48 | 0.00 | 0.72 | ground |
| 0.2 | 55.0deg | hawk | 2.82 | 2.32 | 82 | 0 | 1.63 | 0.00 | 1.14 | ground |
| 0.2 | 55.0deg | bat | 6.24 | 2.29 | 116 | 0 | 0.54 | 0.00 | 0.71 | ground |
| 0.4 | 0.0deg | dart | 47.09 | 8.95 | 522 | 0 | 0.34 | 0.00 | 0.01 | ground |
| 0.4 | 0.0deg | glide | 63.75 | 13.20 | 689 | 0 | 5.09 | 0.00 | 0.13 | ground |
| 0.4 | 0.0deg | jet | 50.92 | 9.09 | 560 | 0 | 0.32 | 0.00 | 0.05 | ground |
| 0.4 | 0.0deg | lock | 48.51 | 9.78 | 536 | 0 | 0.86 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | squid | 48.23 | 10.68 | 533 | 0 | 2.41 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | hawk | 52.94 | 10.55 | 580 | 0 | 2.62 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | bat | 43.88 | 8.63 | 490 | 0 | 0.86 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | dart | 43.48 | 8.13 | 487 | 0 | 0.35 | 0.00 | 0.06 | ground |
| 0.4 | 8.6deg | glide | 62.16 | 12.95 | 674 | 0 | 5.25 | 0.00 | 0.16 | ground |
| 0.4 | 8.6deg | jet | 29.66 | 4.75 | 348 | 0 | 0.33 | 0.00 | 0.24 | ground |
| 0.4 | 8.6deg | lock | 48.01 | 9.75 | 532 | 0 | 0.89 | 0.00 | 0.01 | ground |
| 0.4 | 8.6deg | squid | 47.74 | 10.66 | 530 | 0 | 2.48 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | hawk | 50.99 | 10.11 | 562 | 0 | 2.70 | 0.00 | 0.09 | ground |
| 0.4 | 8.6deg | bat | 42.79 | 8.43 | 480 | 0 | 0.89 | 0.00 | 0.04 | ground |
| 0.4 | 20.0deg | dart | 24.52 | 4.31 | 299 | 0 | 0.37 | 0.00 | 0.22 | ground |
| 0.4 | 20.0deg | glide | 52.21 | 10.75 | 576 | 0 | 5.46 | 0.01 | 0.40 | ground |
| 0.4 | 20.0deg | jet | 21.64 | 3.71 | 270 | 0 | 0.34 | 0.00 | 0.36 | ground |
| 0.4 | 20.0deg | lock | 44.61 | 9.04 | 500 | 0 | 0.93 | 0.00 | 0.09 | ground |
| 0.4 | 20.0deg | squid | 46.03 | 10.42 | 514 | 0 | 2.58 | 0.00 | 0.01 | ground |
| 0.4 | 20.0deg | hawk | 34.75 | 6.40 | 401 | 0 | 2.82 | 0.00 | 0.33 | ground |
| 0.4 | 20.0deg | bat | 34.52 | 6.52 | 399 | 0 | 0.93 | 0.00 | 0.16 | ground |
| 0.4 | 35.0deg | dart | 15.04 | 3.15 | 206 | 0 | 0.39 | 0.00 | 0.41 | ground |
| 0.4 | 35.0deg | glide | 11.11 | 2.78 | 167 | 0 | 5.75 | 0.06 | 1.91 | ground |
| 0.4 | 35.0deg | jet | 13.34 | 2.83 | 189 | 0 | 0.36 | 0.00 | 0.49 | ground |
| 0.4 | 35.0deg | lock | 23.53 | 4.38 | 291 | 0 | 0.98 | 0.00 | 0.29 | ground |
| 0.4 | 35.0deg | squid | 37.88 | 8.70 | 434 | 0 | 2.72 | 0.00 | 0.26 | ground |
| 0.4 | 35.0deg | hawk | 13.14 | 2.94 | 187 | 0 | 2.96 | 0.00 | 0.92 | ground |
| 0.4 | 35.0deg | bat | 16.39 | 3.32 | 219 | 0 | 0.98 | 0.00 | 0.47 | ground |
| 0.4 | 55.0deg | dart | 4.96 | 2.41 | 106 | 0 | 0.41 | 0.00 | 0.57 | ground |
| 0.4 | 55.0deg | glide | 3.32 | 2.54 | 90 | 0 | 6.08 | 0.15 | 2.22 | ground |
| 0.4 | 55.0deg | jet | 3.49 | 2.34 | 92 | 0 | 0.38 | 0.00 | 0.60 | ground |
| 0.4 | 55.0deg | lock | 7.44 | 2.54 | 131 | 0 | 1.03 | 0.00 | 0.69 | ground |
| 0.4 | 55.0deg | squid | 8.56 | 2.80 | 142 | 0 | 2.87 | 0.00 | 0.80 | ground |
| 0.4 | 55.0deg | hawk | 4.18 | 2.53 | 98 | 0 | 3.13 | 0.00 | 1.16 | ground |
| 0.4 | 55.0deg | bat | 6.11 | 2.47 | 118 | 0 | 1.03 | 0.00 | 0.74 | ground |
| 0.6 | 0.0deg | dart | 50.98 | 9.69 | 561 | 0 | 0.61 | 0.00 | 0.05 | ground |
| 0.6 | 0.0deg | glide | 60.30 | 12.37 | 655 | 0 | 9.43 | 1.60 | 0.85 | ground |
| 0.6 | 0.0deg | jet | 55.64 | 10.47 | 608 | 0 | 0.57 | 0.00 | 0.05 | ground |
| 0.6 | 0.0deg | lock | 51.81 | 10.49 | 570 | 0 | 1.54 | 0.00 | 0.07 | ground |
| 0.6 | 0.0deg | squid | 51.59 | 11.40 | 568 | 0 | 4.33 | 0.00 | 0.12 | ground |
| 0.6 | 0.0deg | hawk | 56.09 | 11.31 | 613 | 0 | 4.70 | 0.00 | 0.11 | ground |
| 0.6 | 0.0deg | bat | 46.31 | 9.19 | 515 | 0 | 1.54 | 0.00 | 0.07 | ground |
| 0.6 | 8.6deg | dart | 47.53 | 8.87 | 528 | 0 | 0.63 | 0.00 | 0.06 | ground |
| 0.6 | 8.6deg | glide | 56.62 | 11.66 | 620 | 0 | 9.72 | 1.75 | 0.90 | ground |
| 0.6 | 8.6deg | jet | 33.50 | 5.35 | 388 | 0 | 0.58 | 0.00 | 0.23 | ground |
| 0.6 | 8.6deg | lock | 51.01 | 10.39 | 564 | 0 | 1.58 | 0.00 | 0.07 | ground |
| 0.6 | 8.6deg | squid | 50.90 | 11.36 | 563 | 0 | 4.45 | 0.00 | 0.12 | ground |
| 0.6 | 8.6deg | hawk | 53.05 | 10.49 | 585 | 0 | 4.83 | 0.00 | 0.15 | ground |
| 0.6 | 8.6deg | bat | 45.15 | 8.93 | 505 | 0 | 1.58 | 0.00 | 0.07 | ground |
| 0.6 | 20.0deg | dart | 26.16 | 4.58 | 317 | 0 | 0.65 | 0.00 | 0.24 | ground |
| 0.6 | 20.0deg | glide | 23.75 | 4.37 | 294 | 0 | 10.11 | 1.95 | 1.19 | ground |
| 0.6 | 20.0deg | jet | 23.68 | 4.03 | 293 | 0 | 0.61 | 0.00 | 0.38 | ground |
| 0.6 | 20.0deg | lock | 46.05 | 9.27 | 517 | 0 | 1.64 | 0.00 | 0.13 | ground |
| 0.6 | 20.0deg | squid | 47.82 | 10.81 | 535 | 0 | 4.61 | 0.00 | 0.12 | ground |
| 0.6 | 20.0deg | hawk | 23.49 | 4.15 | 291 | 0 | 5.01 | 0.00 | 0.54 | ground |
| 0.6 | 20.0deg | bat | 31.29 | 5.58 | 369 | 0 | 1.64 | 0.00 | 0.19 | ground |
| 0.6 | 35.0deg | dart | 15.00 | 3.22 | 208 | 0 | 0.68 | 0.00 | 0.45 | ground |
| 0.6 | 35.0deg | glide | 7.14 | 2.70 | 130 | 0 | 10.62 | 2.20 | 2.69 | ground |
| 0.6 | 35.0deg | jet | 13.62 | 2.97 | 195 | 0 | 0.64 | 0.00 | 0.53 | ground |
| 0.6 | 35.0deg | lock | 19.29 | 3.79 | 251 | 0 | 1.72 | 0.00 | 0.38 | ground |
| 0.6 | 35.0deg | squid | 30.91 | 7.09 | 367 | 0 | 4.82 | 0.00 | 0.48 | ground |
| 0.6 | 35.0deg | hawk | 9.47 | 2.76 | 153 | 0 | 5.24 | 0.00 | 1.13 | ground |
| 0.6 | 35.0deg | bat | 15.96 | 3.38 | 218 | 0 | 1.72 | 0.00 | 0.54 | ground |
| 0.6 | 55.0deg | dart | 4.22 | 2.60 | 102 | 0 | 0.72 | 0.00 | 0.60 | ground |
| 0.6 | 55.0deg | glide | 4.49 | 2.83 | 105 | 0 | 11.22 | 2.50 | 2.71 | ground |
| 0.6 | 55.0deg | jet | 2.63 | 2.57 | 87 | 0 | 0.67 | 0.00 | 0.62 | ground |
| 0.6 | 55.0deg | lock | 5.86 | 2.70 | 119 | 0 | 1.80 | 0.00 | 0.75 | ground |
| 0.6 | 55.0deg | squid | 6.79 | 2.94 | 128 | 0 | 5.05 | 0.00 | 0.89 | ground |
| 0.6 | 55.0deg | hawk | 6.09 | 2.82 | 121 | 0 | 5.50 | 0.00 | 1.15 | ground |
| 0.6 | 55.0deg | bat | 4.91 | 2.64 | 109 | 0 | 1.80 | 0.00 | 0.78 | ground |
| 0.8 | 0.0deg | dart | 54.19 | 10.28 | 593 | 0 | 1.01 | 0.00 | 0.18 | ground |
| 0.8 | 0.0deg | glide | 36.45 | 7.73 | 416 | 0 | 16.65 | 5.22 | 2.45 | ground |
| 0.8 | 0.0deg | jet | 57.64 | 11.24 | 628 | 0 | 0.94 | 0.00 | 0.16 | ground |
| 0.8 | 0.0deg | lock | 54.69 | 11.12 | 599 | 0 | 2.54 | 0.00 | 0.27 | ground |
| 0.8 | 0.0deg | squid | 54.97 | 12.07 | 603 | 0 | 7.20 | 0.00 | 0.54 | ground |
| 0.8 | 0.0deg | hawk | 58.65 | 11.89 | 638 | 0 | 7.83 | 0.37 | 0.69 | ground |
| 0.8 | 0.0deg | bat | 48.12 | 9.62 | 532 | 0 | 2.55 | 0.00 | 0.27 | ground |
| 0.8 | 8.6deg | dart | 51.95 | 9.72 | 574 | 0 | 1.04 | 0.00 | 0.18 | ground |
| 0.8 | 8.6deg | glide | 34.91 | 7.59 | 403 | 0 | 17.16 | 5.47 | 2.53 | ground |
| 0.8 | 8.6deg | jet | 38.44 | 6.04 | 439 | 0 | 0.96 | 0.00 | 0.22 | ground |
| 0.8 | 8.6deg | lock | 54.13 | 11.07 | 597 | 0 | 2.61 | 0.00 | 0.27 | ground |
| 0.8 | 8.6deg | squid | 54.45 | 12.09 | 601 | 0 | 7.38 | 0.00 | 0.55 | ground |
| 0.8 | 8.6deg | hawk | 56.51 | 11.26 | 620 | 0 | 8.04 | 0.43 | 0.73 | ground |
| 0.8 | 8.6deg | bat | 47.62 | 9.53 | 531 | 0 | 2.61 | 0.00 | 0.27 | ground |
| 0.8 | 20.0deg | dart | 28.79 | 4.94 | 346 | 0 | 1.07 | 0.00 | 0.24 | ground |
| 0.8 | 20.0deg | glide | 31.51 | 7.15 | 372 | 0 | 17.85 | 5.80 | 2.64 | ground |
| 0.8 | 20.0deg | jet | 26.46 | 4.40 | 323 | 0 | 0.99 | 0.00 | 0.38 | ground |
| 0.8 | 20.0deg | lock | 49.06 | 9.82 | 549 | 0 | 2.70 | 0.00 | 0.26 | ground |
| 0.8 | 20.0deg | squid | 50.28 | 11.29 | 562 | 0 | 7.62 | 0.00 | 0.57 | ground |
| 0.8 | 20.0deg | hawk | 24.90 | 4.36 | 308 | 0 | 8.31 | 0.54 | 0.78 | ground |
| 0.8 | 20.0deg | bat | 37.98 | 6.95 | 438 | 0 | 2.70 | 0.00 | 0.26 | ground |
| 0.8 | 35.0deg | dart | 16.14 | 3.40 | 223 | 0 | 1.12 | 0.00 | 0.47 | ground |
| 0.8 | 35.0deg | glide | 17.56 | 4.63 | 235 | 0 | 18.71 | 6.22 | 2.79 | ground |
| 0.8 | 35.0deg | jet | 14.96 | 3.18 | 211 | 0 | 1.04 | 0.00 | 0.55 | ground |
| 0.8 | 35.0deg | lock | 18.52 | 3.71 | 247 | 0 | 2.81 | 0.00 | 0.45 | ground |
| 0.8 | 35.0deg | squid | 26.04 | 5.95 | 322 | 0 | 7.92 | 0.01 | 0.61 | ground |
| 0.8 | 35.0deg | hawk | 9.81 | 2.92 | 160 | 0 | 8.66 | 0.71 | 1.36 | ground |
| 0.8 | 35.0deg | bat | 16.93 | 3.56 | 231 | 0 | 2.81 | 0.00 | 0.57 | ground |
| 0.8 | 55.0deg | dart | 4.26 | 2.79 | 107 | 0 | 1.16 | 0.00 | 0.62 | ground |
| 0.8 | 55.0deg | glide | 17.54 | 5.39 | 236 | 0 | 19.67 | 6.69 | 2.96 | ground |
| 0.8 | 55.0deg | jet | 2.63 | 2.80 | 91 | 0 | 1.08 | 0.00 | 0.65 | ground |
| 0.8 | 55.0deg | lock | 5.64 | 2.90 | 120 | 0 | 2.93 | 0.00 | 0.78 | ground |
| 0.8 | 55.0deg | squid | 0.58 | 2.00 | 69 | 0 | 8.27 | 0.06 | 0.66 | obstacle |
| 0.8 | 55.0deg | hawk | 6.50 | 3.03 | 129 | 0 | 9.05 | 0.92 | 1.42 | ground |
| 0.8 | 55.0deg | bat | 4.86 | 2.83 | 112 | 0 | 2.93 | 0.00 | 0.81 | ground |
| 1.0 | 0.0deg | dart | 56.52 | 10.66 | 616 | 0 | 1.57 | 0.00 | 0.34 | ground |
| 1.0 | 0.0deg | glide | 19.66 | 5.39 | 249 | 0 | 27.68 | 10.73 | 5.07 | ground |
| 1.0 | 0.0deg | jet | 58.51 | 11.72 | 636 | 0 | 1.46 | 0.00 | 0.30 | ground |
| 1.0 | 0.0deg | lock | 56.86 | 11.57 | 621 | 0 | 3.95 | 0.00 | 0.52 | ground |
| 1.0 | 0.0deg | squid | 54.97 | 11.94 | 604 | 0 | 11.33 | 1.14 | 1.53 | ground |
| 1.0 | 0.0deg | hawk | 49.98 | 9.43 | 551 | 0 | 12.46 | 2.76 | 1.89 | ground |
| 1.0 | 0.0deg | bat | 49.05 | 9.83 | 542 | 0 | 3.96 | 0.00 | 0.52 | ground |
| 1.0 | 8.6deg | dart | 55.95 | 10.59 | 614 | 0 | 1.61 | 0.00 | 0.34 | ground |
| 1.0 | 8.6deg | glide | 18.73 | 5.41 | 241 | 0 | 28.40 | 11.09 | 5.17 | ground |
| 1.0 | 8.6deg | jet | 46.45 | 7.19 | 519 | 0 | 1.49 | 0.00 | 0.30 | ground |
| 1.0 | 8.6deg | lock | 57.03 | 11.78 | 627 | 0 | 4.05 | 0.00 | 0.51 | ground |
| 1.0 | 8.6deg | squid | 54.32 | 11.96 | 600 | 0 | 11.60 | 1.29 | 1.58 | ground |
| 1.0 | 8.6deg | hawk | 49.81 | 9.58 | 552 | 0 | 12.76 | 2.93 | 1.96 | ground |
| 1.0 | 8.6deg | bat | 49.25 | 10.11 | 547 | 0 | 4.05 | 0.00 | 0.51 | ground |
| 1.0 | 20.0deg | dart | 33.01 | 5.51 | 390 | 0 | 1.65 | 0.00 | 0.33 | ground |
| 1.0 | 20.0deg | glide | 16.27 | 5.19 | 219 | 0 | 29.35 | 11.57 | 5.31 | ground |
| 1.0 | 20.0deg | jet | 30.36 | 4.87 | 364 | 0 | 1.54 | 0.00 | 0.38 | ground |
| 1.0 | 20.0deg | lock | 53.51 | 10.79 | 596 | 0 | 4.17 | 0.00 | 0.51 | ground |
| 1.0 | 20.0deg | squid | 49.91 | 11.17 | 559 | 0 | 11.95 | 1.48 | 1.66 | ground |
| 1.0 | 20.0deg | hawk | 42.09 | 8.06 | 479 | 0 | 13.16 | 3.16 | 2.05 | ground |
| 1.0 | 20.0deg | bat | 46.00 | 8.74 | 520 | 0 | 4.17 | 0.00 | 0.51 | ground |
| 1.0 | 35.0deg | dart | 18.35 | 3.69 | 248 | 0 | 1.71 | 0.00 | 0.47 | ground |
| 1.0 | 35.0deg | glide | 12.78 | 5.19 | 186 | 0 | 30.54 | 12.16 | 5.48 | ground |
| 1.0 | 35.0deg | jet | 17.30 | 3.47 | 238 | 0 | 1.59 | 0.00 | 0.56 | ground |
| 1.0 | 35.0deg | lock | 20.57 | 3.98 | 270 | 0 | 4.32 | 0.00 | 0.50 | ground |
| 1.0 | 35.0deg | squid | 28.07 | 6.48 | 344 | 0 | 12.40 | 1.73 | 1.76 | ground |
| 1.0 | 35.0deg | hawk | 16.01 | 3.59 | 223 | 0 | 13.66 | 3.45 | 2.16 | ground |
| 1.0 | 35.0deg | bat | 19.51 | 3.87 | 259 | 0 | 4.32 | 0.00 | 0.55 | ground |
| 1.0 | 55.0deg | dart | 5.01 | 2.96 | 118 | 0 | 1.78 | 0.00 | 0.64 | ground |
| 1.0 | 55.0deg | glide | 12.54 | 5.80 | 184 | 0 | 31.85 | 12.82 | 5.68 | ground |
| 1.0 | 55.0deg | jet | 3.37 | 2.99 | 102 | 0 | 1.65 | 0.00 | 0.68 | ground |
| 1.0 | 55.0deg | lock | 6.10 | 3.09 | 129 | 0 | 4.48 | 0.00 | 0.80 | ground |
| 1.0 | 55.0deg | squid | 7.66 | 3.86 | 142 | 0 | 12.90 | 2.01 | 1.87 | ground |
| 1.0 | 55.0deg | hawk | 7.25 | 3.17 | 138 | 0 | 14.22 | 3.77 | 2.29 | ground |
| 1.0 | 55.0deg | bat | 5.74 | 3.01 | 125 | 0 | 4.49 | 0.00 | 0.83 | ground |

### スイープ詳細（yard）
| charge | elevation | preset | distance_m | flight_time_s | score | thermal_combo | max_flex_deg | plastic_flex_deg | max_twist_deg | end_reason |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 0.2 | 0.0deg | dart | 8.21 | 1.59 | 97 | 0 | 0.18 | 0.00 | 0.11 | ground |
| 0.2 | 0.0deg | glide | 15.50 | 3.17 | 170 | 0 | 2.91 | 0.00 | 0.22 | ground |
| 0.2 | 0.0deg | jet | 7.93 | 1.51 | 94 | 0 | 0.17 | 0.00 | 0.12 | ground |
| 0.2 | 0.0deg | lock | 9.24 | 1.74 | 107 | 0 | 0.46 | 0.00 | 0.09 | ground |
| 0.2 | 0.0deg | squid | 15.35 | 3.38 | 168 | 0 | 1.34 | 0.00 | 0.00 | ground |
| 0.2 | 0.0deg | hawk | 8.15 | 1.54 | 96 | 0 | 1.41 | 0.00 | 0.22 | ground |
| 0.2 | 0.0deg | bat | 8.29 | 1.58 | 97 | 0 | 0.46 | 0.00 | 0.12 | ground |
| 0.2 | 8.6deg | dart | 8.06 | 1.65 | 96 | 0 | 0.19 | 0.00 | 0.12 | ground |
| 0.2 | 8.6deg | glide | 9.06 | 1.77 | 106 | 0 | 2.95 | 0.00 | 0.37 | ground |
| 0.2 | 8.6deg | jet | 7.77 | 1.58 | 93 | 0 | 0.17 | 0.00 | 0.13 | ground |
| 0.2 | 8.6deg | lock | 8.79 | 1.73 | 103 | 0 | 0.47 | 0.00 | 0.12 | ground |
| 0.2 | 8.6deg | squid | 15.29 | 3.44 | 168 | 0 | 1.37 | 0.00 | 0.00 | ground |
| 0.2 | 8.6deg | hawk | 7.69 | 1.54 | 92 | 0 | 1.46 | 0.00 | 0.26 | ground |
| 0.2 | 8.6deg | bat | 8.10 | 1.62 | 96 | 0 | 0.47 | 0.00 | 0.14 | ground |
| 0.2 | 20.0deg | dart | 7.05 | 1.64 | 86 | 0 | 0.19 | 0.00 | 0.14 | ground |
| 0.2 | 20.0deg | glide | 7.02 | 1.58 | 86 | 0 | 3.01 | 0.00 | 0.55 | ground |
| 0.2 | 20.0deg | jet | 6.70 | 1.57 | 83 | 0 | 0.18 | 0.00 | 0.14 | ground |
| 0.2 | 20.0deg | lock | 7.59 | 1.65 | 92 | 0 | 0.49 | 0.00 | 0.17 | ground |
| 0.2 | 20.0deg | squid | 13.38 | 3.09 | 150 | 0 | 1.41 | 0.00 | 0.07 | ground |
| 0.2 | 20.0deg | hawk | 6.47 | 1.50 | 80 | 0 | 1.52 | 0.00 | 0.31 | ground |
| 0.2 | 20.0deg | bat | 7.17 | 1.59 | 87 | 0 | 0.49 | 0.00 | 0.17 | ground |
| 0.2 | 35.0deg | dart | 4.46 | 1.39 | 61 | 0 | 0.20 | 0.00 | 0.15 | ground |
| 0.2 | 35.0deg | glide | 3.60 | 1.33 | 53 | 0 | 3.07 | 0.00 | 0.60 | ground |
| 0.2 | 35.0deg | jet | 4.06 | 1.30 | 57 | 0 | 0.19 | 0.00 | 0.14 | ground |
| 0.2 | 35.0deg | lock | 5.57 | 1.52 | 72 | 0 | 0.52 | 0.00 | 0.21 | ground |
| 0.2 | 35.0deg | squid | 5.56 | 1.54 | 72 | 0 | 1.46 | 0.00 | 0.27 | ground |
| 0.2 | 35.0deg | hawk | 3.45 | 1.31 | 51 | 0 | 1.58 | 0.00 | 0.32 | ground |
| 0.2 | 35.0deg | bat | 5.21 | 1.49 | 69 | 0 | 0.52 | 0.00 | 0.20 | ground |
| 0.2 | 55.0deg | dart | 1.45 | 1.35 | 32 | 0 | 0.22 | 0.00 | 0.14 | ground |
| 0.2 | 55.0deg | glide | 1.04 | 1.46 | 28 | 0 | 3.15 | 0.00 | 0.51 | ground |
| 0.2 | 55.0deg | jet | 0.92 | 1.36 | 26 | 0 | 0.20 | 0.00 | 0.12 | ground |
| 0.2 | 55.0deg | lock | 2.06 | 1.34 | 38 | 0 | 0.54 | 0.00 | 0.21 | ground |
| 0.2 | 55.0deg | squid | 1.73 | 1.37 | 35 | 0 | 1.51 | 0.00 | 0.30 | ground |
| 0.2 | 55.0deg | hawk | 1.26 | 1.43 | 30 | 0 | 1.67 | 0.00 | 0.27 | ground |
| 0.2 | 55.0deg | bat | 1.86 | 1.35 | 36 | 0 | 0.54 | 0.00 | 0.19 | ground |
| 0.4 | 0.0deg | dart | 16.18 | 2.83 | 176 | 0 | 0.35 | 0.00 | 0.05 | ground |
| 0.4 | 0.0deg | glide | 37.50 | 7.57 | 390 | 0 | 5.62 | 0.03 | 0.19 | ground |
| 0.4 | 0.0deg | jet | 15.57 | 2.59 | 170 | 0 | 0.32 | 0.00 | 0.09 | ground |
| 0.4 | 0.0deg | lock | 22.63 | 4.44 | 241 | 0 | 0.89 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | squid | 28.80 | 6.20 | 303 | 0 | 2.61 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | hawk | 25.56 | 5.01 | 270 | 0 | 2.79 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | bat | 19.85 | 3.84 | 213 | 0 | 0.89 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | dart | 14.10 | 2.53 | 157 | 0 | 0.36 | 0.00 | 0.11 | ground |
| 0.4 | 8.6deg | glide | 36.66 | 7.45 | 383 | 0 | 5.71 | 0.05 | 0.21 | ground |
| 0.4 | 8.6deg | jet | 13.87 | 2.40 | 154 | 0 | 0.33 | 0.00 | 0.14 | ground |
| 0.4 | 8.6deg | lock | 22.74 | 4.51 | 243 | 0 | 0.91 | 0.00 | 0.02 | ground |
| 0.4 | 8.6deg | squid | 29.46 | 6.41 | 311 | 0 | 2.66 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | hawk | 22.60 | 4.37 | 242 | 0 | 2.86 | 0.00 | 0.08 | ground |
| 0.4 | 8.6deg | bat | 20.05 | 3.89 | 216 | 0 | 0.92 | 0.00 | 0.03 | ground |
| 0.4 | 20.0deg | dart | 11.30 | 2.23 | 131 | 0 | 0.38 | 0.00 | 0.17 | ground |
| 0.4 | 20.0deg | glide | 15.15 | 2.82 | 169 | 0 | 5.81 | 0.07 | 0.38 | ground |
| 0.4 | 20.0deg | jet | 11.10 | 2.15 | 128 | 0 | 0.35 | 0.00 | 0.18 | ground |
| 0.4 | 20.0deg | lock | 14.45 | 2.71 | 162 | 0 | 0.95 | 0.00 | 0.11 | ground |
| 0.4 | 20.0deg | squid | 25.53 | 5.66 | 273 | 0 | 2.73 | 0.00 | 0.01 | ground |
| 0.4 | 20.0deg | hawk | 11.57 | 2.19 | 133 | 0 | 2.95 | 0.00 | 0.29 | ground |
| 0.4 | 20.0deg | bat | 12.51 | 2.37 | 142 | 0 | 0.95 | 0.00 | 0.15 | ground |
| 0.4 | 35.0deg | dart | 7.16 | 1.82 | 91 | 0 | 0.39 | 0.00 | 0.20 | ground |
| 0.4 | 35.0deg | glide | 6.65 | 1.76 | 86 | 0 | 5.93 | 0.10 | 0.83 | ground |
| 0.4 | 35.0deg | jet | 6.60 | 1.69 | 85 | 0 | 0.37 | 0.00 | 0.19 | ground |
| 0.4 | 35.0deg | lock | 8.55 | 1.95 | 105 | 0 | 0.99 | 0.00 | 0.25 | ground |
| 0.4 | 35.0deg | squid | 8.84 | 2.08 | 108 | 0 | 2.81 | 0.00 | 0.26 | ground |
| 0.4 | 35.0deg | hawk | 6.94 | 1.79 | 89 | 0 | 3.04 | 0.00 | 0.43 | ground |
| 0.4 | 35.0deg | bat | 8.11 | 1.91 | 100 | 0 | 1.00 | 0.00 | 0.25 | ground |
| 0.4 | 55.0deg | dart | 2.45 | 1.58 | 45 | 0 | 0.41 | 0.00 | 0.19 | ground |
| 0.4 | 55.0deg | glide | 2.14 | 1.70 | 41 | 0 | 6.04 | 0.13 | 0.77 | ground |
| 0.4 | 55.0deg | jet | 1.86 | 1.59 | 39 | 0 | 0.38 | 0.00 | 0.17 | ground |
| 0.4 | 55.0deg | lock | 3.13 | 1.58 | 51 | 0 | 1.04 | 0.00 | 0.28 | ground |
| 0.4 | 55.0deg | squid | 2.60 | 1.61 | 46 | 0 | 2.89 | 0.00 | 0.41 | ground |
| 0.4 | 55.0deg | hawk | 2.28 | 1.67 | 43 | 0 | 3.17 | 0.00 | 0.39 | ground |
| 0.4 | 55.0deg | bat | 2.97 | 1.59 | 50 | 0 | 1.04 | 0.00 | 0.27 | ground |
| 0.6 | 0.0deg | dart | 23.10 | 3.93 | 247 | 0 | 0.62 | 0.00 | 0.10 | ground |
| 0.6 | 0.0deg | glide | 65.32 | 12.79 | 675 | 0 | 10.13 | 1.86 | 0.88 | ground |
| 0.6 | 0.0deg | jet | 23.42 | 3.80 | 251 | 0 | 0.57 | 0.00 | 0.18 | ground |
| 0.6 | 0.0deg | lock | 30.31 | 7.22 | 320 | 0 | 1.58 | 0.00 | 0.03 | ground |
| 0.6 | 0.0deg | squid | 59.49 | 12.95 | 769 | 1 | 4.61 | 0.00 | 0.04 | ground |
| 0.6 | 0.0deg | hawk | 30.27 | 8.14 | 321 | 0 | 4.95 | 0.00 | 0.05 | ground |
| 0.6 | 0.0deg | bat | 20.71 | 5.22 | 223 | 0 | 1.58 | 0.00 | 0.03 | ground |
| 0.6 | 8.6deg | dart | 19.54 | 3.32 | 214 | 0 | 0.64 | 0.00 | 0.17 | ground |
| 0.6 | 8.6deg | glide | 45.16 | 8.91 | 471 | 0 | 10.32 | 1.97 | 0.91 | ground |
| 0.6 | 8.6deg | jet | 19.91 | 3.24 | 218 | 0 | 0.59 | 0.00 | 0.22 | ground |
| 0.6 | 8.6deg | lock | 30.78 | 7.02 | 327 | 0 | 1.62 | 0.00 | 0.05 | ground |
| 0.6 | 8.6deg | squid | 72.10 | 17.20 | 745 | 0 | 4.70 | 0.00 | 0.03 | ground |
| 0.6 | 8.6deg | hawk | 31.22 | 6.94 | 331 | 0 | 5.05 | 0.00 | 0.12 | ground |
| 0.6 | 8.6deg | bat | 23.02 | 5.19 | 249 | 0 | 1.62 | 0.00 | 0.06 | ground |
| 0.6 | 20.0deg | dart | 15.68 | 2.87 | 178 | 0 | 0.66 | 0.00 | 0.22 | ground |
| 0.6 | 20.0deg | glide | 16.56 | 3.04 | 187 | 0 | 10.55 | 2.10 | 0.96 | ground |
| 0.6 | 20.0deg | jet | 15.63 | 2.77 | 177 | 0 | 0.61 | 0.00 | 0.25 | ground |
| 0.6 | 20.0deg | lock | 25.57 | 4.94 | 276 | 0 | 1.67 | 0.00 | 0.13 | ground |
| 0.6 | 20.0deg | squid | 44.34 | 9.73 | 465 | 0 | 4.80 | 0.00 | 0.06 | ground |
| 0.6 | 20.0deg | hawk | 16.40 | 2.90 | 185 | 0 | 5.18 | 0.00 | 0.33 | ground |
| 0.6 | 20.0deg | bat | 18.62 | 3.30 | 207 | 0 | 1.68 | 0.00 | 0.16 | ground |
| 0.6 | 35.0deg | dart | 9.33 | 2.18 | 116 | 0 | 0.69 | 0.00 | 0.25 | ground |
| 0.6 | 35.0deg | glide | 6.85 | 1.93 | 91 | 0 | 10.81 | 2.26 | 1.41 | ground |
| 0.6 | 35.0deg | jet | 8.80 | 2.04 | 110 | 0 | 0.64 | 0.00 | 0.25 | ground |
| 0.6 | 35.0deg | lock | 10.98 | 2.35 | 132 | 0 | 1.74 | 0.00 | 0.29 | ground |
| 0.6 | 35.0deg | squid | 9.86 | 2.28 | 121 | 0 | 4.92 | 0.00 | 0.34 | ground |
| 0.6 | 35.0deg | hawk | 7.92 | 2.01 | 102 | 0 | 5.33 | 0.00 | 0.54 | ground |
| 0.6 | 35.0deg | bat | 10.47 | 2.30 | 127 | 0 | 1.74 | 0.00 | 0.30 | ground |
| 0.6 | 55.0deg | dart | 3.10 | 1.83 | 55 | 0 | 0.72 | 0.00 | 0.25 | ground |
| 0.6 | 55.0deg | glide | 3.44 | 1.97 | 58 | 0 | 11.06 | 2.42 | 1.43 | ground |
| 0.6 | 55.0deg | jet | 2.44 | 1.85 | 48 | 0 | 0.67 | 0.00 | 0.23 | ground |
| 0.6 | 55.0deg | lock | 3.52 | 1.83 | 59 | 0 | 1.81 | 0.00 | 0.36 | ground |
| 0.6 | 55.0deg | squid | 2.87 | 1.88 | 52 | 0 | 5.06 | 0.00 | 0.52 | ground |
| 0.6 | 55.0deg | hawk | 3.58 | 1.96 | 59 | 0 | 5.51 | 0.00 | 0.52 | ground |
| 0.6 | 55.0deg | bat | 3.55 | 1.85 | 59 | 0 | 1.81 | 0.00 | 0.35 | ground |
| 0.8 | 0.0deg | dart | 31.60 | 5.51 | 337 | 0 | 1.02 | 0.00 | 0.14 | ground |
| 0.8 | 0.0deg | glide | 24.53 | 4.91 | 263 | 0 | 17.28 | 5.43 | 2.25 | ground |
| 0.8 | 0.0deg | jet | 30.60 | 5.09 | 480 | 1 | 0.95 | 0.00 | 0.24 | ground |
| 0.8 | 0.0deg | lock | 43.52 | 10.05 | 613 | 1 | 2.60 | 0.00 | 0.21 | ground |
| 0.8 | 0.0deg | squid | 128.10 | 25.68 | 1640 | 2 | 7.54 | 0.00 | 0.42 | ground |
| 0.8 | 0.0deg | hawk | 44.86 | 10.48 | 628 | 1 | 8.16 | 0.48 | 0.64 | ground |
| 0.8 | 0.0deg | bat | 21.91 | 4.92 | 239 | 0 | 2.60 | 0.00 | 0.21 | ground |
| 0.8 | 8.6deg | dart | 28.94 | 4.82 | 313 | 0 | 1.05 | 0.00 | 0.20 | ground |
| 0.8 | 8.6deg | glide | 25.76 | 5.29 | 278 | 0 | 17.64 | 5.64 | 2.29 | ground |
| 0.8 | 8.6deg | jet | 28.25 | 4.47 | 458 | 1 | 0.97 | 0.00 | 0.30 | ground |
| 0.8 | 8.6deg | lock | 44.80 | 10.39 | 627 | 1 | 2.66 | 0.00 | 0.19 | ground |
| 0.8 | 8.6deg | squid | 132.17 | 26.18 | 1682 | 2 | 7.67 | 0.00 | 0.42 | ground |
| 0.8 | 8.6deg | hawk | 42.67 | 10.31 | 604 | 1 | 8.32 | 0.54 | 0.67 | ground |
| 0.8 | 8.6deg | bat | 23.86 | 7.38 | 261 | 0 | 2.66 | 0.00 | 0.20 | ground |
| 0.8 | 20.0deg | dart | 21.47 | 3.68 | 240 | 0 | 1.08 | 0.00 | 0.26 | ground |
| 0.8 | 20.0deg | glide | 21.58 | 4.64 | 238 | 0 | 18.10 | 5.91 | 2.35 | ground |
| 0.8 | 20.0deg | jet | 21.54 | 3.56 | 242 | 0 | 1.00 | 0.00 | 0.32 | ground |
| 0.8 | 20.0deg | lock | 32.97 | 6.91 | 355 | 0 | 2.74 | 0.00 | 0.18 | ground |
| 0.8 | 20.0deg | squid | 125.70 | 25.62 | 1613 | 2 | 7.84 | 0.00 | 0.42 | ground |
| 0.8 | 20.0deg | hawk | 22.39 | 3.73 | 249 | 0 | 8.52 | 0.62 | 0.71 | ground |
| 0.8 | 20.0deg | bat | 24.79 | 4.26 | 272 | 0 | 2.74 | 0.00 | 0.21 | ground |
| 0.8 | 35.0deg | dart | 11.61 | 2.52 | 143 | 0 | 1.12 | 0.00 | 0.30 | ground |
| 0.8 | 35.0deg | glide | 7.50 | 2.18 | 99 | 0 | 18.68 | 6.22 | 2.44 | ground |
| 0.8 | 35.0deg | jet | 11.22 | 2.41 | 139 | 0 | 1.04 | 0.00 | 0.32 | ground |
| 0.8 | 35.0deg | lock | 13.62 | 2.76 | 163 | 0 | 2.83 | 0.00 | 0.34 | ground |
| 0.8 | 35.0deg | squid | 10.55 | 2.44 | 131 | 0 | 8.04 | 0.02 | 0.44 | ground |
| 0.8 | 35.0deg | hawk | 9.70 | 2.31 | 124 | 0 | 8.77 | 0.74 | 0.78 | ground |
| 0.8 | 35.0deg | bat | 13.28 | 2.73 | 159 | 0 | 2.84 | 0.00 | 0.35 | ground |
| 0.8 | 55.0deg | dart | 3.70 | 2.08 | 65 | 0 | 1.17 | 0.00 | 0.31 | ground |
| 0.8 | 55.0deg | glide | 4.93 | 2.29 | 74 | 0 | 19.38 | 6.57 | 2.57 | ground |
| 0.8 | 55.0deg | jet | 2.96 | 2.12 | 58 | 0 | 1.08 | 0.00 | 0.29 | ground |
| 0.8 | 55.0deg | lock | 4.00 | 2.10 | 68 | 0 | 2.93 | 0.00 | 0.43 | ground |
| 0.8 | 55.0deg | squid | 3.11 | 2.17 | 58 | 0 | 8.24 | 0.05 | 0.63 | ground |
| 0.8 | 55.0deg | hawk | 4.69 | 2.23 | 74 | 0 | 9.02 | 0.87 | 0.82 | ground |
| 0.8 | 55.0deg | bat | 4.33 | 2.11 | 71 | 0 | 2.94 | 0.00 | 0.42 | ground |
| 1.0 | 0.0deg | dart | 41.88 | 8.69 | 595 | 1 | 1.59 | 0.00 | 0.30 | ground |
| 1.0 | 0.0deg | glide | 11.07 | 2.71 | 128 | 0 | 27.90 | 10.86 | 4.69 | ground |
| 1.0 | 0.0deg | jet | 30.79 | 4.72 | 329 | 0 | 1.47 | 0.00 | 0.26 | ground |
| 1.0 | 0.0deg | lock | 47.47 | 10.64 | 656 | 1 | 4.02 | 0.00 | 0.45 | ground |
| 1.0 | 0.0deg | squid | 95.88 | 17.99 | 1320 | 2 | 11.73 | 1.20 | 1.36 | ground |
| 1.0 | 0.0deg | hawk | 30.94 | 6.71 | 326 | 0 | 12.87 | 2.85 | 1.77 | ground |
| 1.0 | 0.0deg | bat | 19.46 | 7.54 | 367 | 1 | 4.03 | 0.00 | 0.45 | ground |
| 1.0 | 8.6deg | dart | 50.54 | 10.65 | 687 | 1 | 1.62 | 0.00 | 0.28 | ground |
| 1.0 | 8.6deg | glide | 10.97 | 2.86 | 129 | 0 | 28.57 | 11.19 | 4.74 | ground |
| 1.0 | 8.6deg | jet | 46.90 | 8.12 | 653 | 1 | 1.50 | 0.00 | 0.25 | ground |
| 1.0 | 8.6deg | lock | 50.06 | 11.57 | 686 | 1 | 4.11 | 0.00 | 0.42 | ground |
| 1.0 | 8.6deg | squid | 96.57 | 18.14 | 1328 | 2 | 11.94 | 1.34 | 1.39 | ground |
| 1.0 | 8.6deg | hawk | 43.97 | 9.48 | 619 | 1 | 13.11 | 3.01 | 1.81 | ground |
| 1.0 | 8.6deg | bat | 24.53 | 8.83 | 423 | 1 | 4.11 | 0.00 | 0.43 | ground |
| 1.0 | 20.0deg | dart | 32.50 | 5.33 | 506 | 1 | 1.67 | 0.00 | 0.26 | ground |
| 1.0 | 20.0deg | glide | 9.12 | 2.68 | 113 | 0 | 29.41 | 11.61 | 4.82 | ground |
| 1.0 | 20.0deg | jet | 31.47 | 4.88 | 497 | 1 | 1.54 | 0.00 | 0.35 | ground |
| 1.0 | 20.0deg | lock | 45.93 | 10.81 | 639 | 1 | 4.21 | 0.00 | 0.40 | ground |
| 1.0 | 20.0deg | squid | 132.06 | 25.68 | 1681 | 2 | 12.21 | 1.52 | 1.43 | ground |
| 1.0 | 20.0deg | hawk | 35.67 | 7.15 | 533 | 1 | 13.41 | 3.21 | 1.87 | ground |
| 1.0 | 20.0deg | bat | 33.57 | 7.03 | 514 | 1 | 4.22 | 0.00 | 0.40 | ground |
| 1.0 | 35.0deg | dart | 15.31 | 3.03 | 335 | 1 | 1.72 | 0.00 | 0.34 | ground |
| 1.0 | 35.0deg | glide | 5.23 | 2.44 | 75 | 0 | 30.40 | 12.11 | 4.94 | ground |
| 1.0 | 35.0deg | jet | 15.04 | 2.90 | 333 | 1 | 1.60 | 0.00 | 0.37 | ground |
| 1.0 | 35.0deg | lock | 18.02 | 3.35 | 361 | 1 | 4.35 | 0.00 | 0.38 | ground |
| 1.0 | 35.0deg | squid | 12.94 | 2.85 | 158 | 0 | 12.52 | 1.72 | 1.49 | ground |
| 1.0 | 35.0deg | hawk | 14.20 | 2.92 | 171 | 0 | 13.78 | 3.45 | 1.95 | ground |
| 1.0 | 35.0deg | bat | 17.86 | 3.34 | 359 | 1 | 4.35 | 0.00 | 0.39 | ground |
| 1.0 | 55.0deg | dart | 4.63 | 2.32 | 79 | 0 | 1.78 | 0.00 | 0.36 | ground |
| 1.0 | 55.0deg | glide | 6.36 | 3.24 | 87 | 0 | 31.50 | 12.66 | 5.13 | ground |
| 1.0 | 55.0deg | jet | 3.82 | 2.37 | 71 | 0 | 1.65 | 0.00 | 0.36 | ground |
| 1.0 | 55.0deg | lock | 4.87 | 2.34 | 80 | 0 | 4.49 | 0.00 | 0.50 | ground |
| 1.0 | 55.0deg | squid | 3.49 | 2.64 | 65 | 0 | 12.84 | 1.96 | 1.59 | ground |
| 1.0 | 55.0deg | hawk | 5.66 | 2.40 | 87 | 0 | 14.14 | 3.71 | 2.06 | ground |
| 1.0 | 55.0deg | bat | 5.46 | 2.35 | 86 | 0 | 4.49 | 0.00 | 0.49 | ground |

### スイープ詳細（gym）
| charge | elevation | preset | distance_m | flight_time_s | score | thermal_combo | max_flex_deg | plastic_flex_deg | max_twist_deg | end_reason |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 0.2 | 0.0deg | dart | 48.46 | 8.57 | 552 | 0 | 0.17 | 0.00 | 0.11 | ground |
| 0.2 | 0.0deg | glide | 89.57 | 18.00 | 963 | 0 | 2.67 | 0.00 | 0.06 | ground |
| 0.2 | 0.0deg | jet | 27.68 | 4.27 | 344 | 0 | 0.16 | 0.00 | 0.36 | ground |
| 0.2 | 0.0deg | lock | 55.38 | 12.17 | 621 | 0 | 0.44 | 0.00 | 0.03 | ground |
| 0.2 | 0.0deg | squid | 74.21 | 16.30 | 810 | 0 | 1.26 | 0.00 | 0.00 | ground |
| 0.2 | 0.0deg | hawk | 56.70 | 12.26 | 635 | 0 | 1.36 | 0.00 | 0.12 | ground |
| 0.2 | 0.0deg | bat | 48.12 | 9.68 | 549 | 0 | 0.44 | 0.00 | 0.10 | ground |
| 0.2 | 8.6deg | dart | 33.07 | 5.52 | 399 | 0 | 0.18 | 0.00 | 0.16 | ground |
| 0.2 | 8.6deg | glide | 82.63 | 16.93 | 894 | 0 | 2.75 | 0.00 | 0.19 | ground |
| 0.2 | 8.6deg | jet | 24.56 | 3.99 | 313 | 0 | 0.17 | 0.00 | 0.39 | ground |
| 0.2 | 8.6deg | lock | 55.89 | 11.56 | 627 | 0 | 0.46 | 0.00 | 0.06 | ground |
| 0.2 | 8.6deg | squid | 71.12 | 15.89 | 779 | 0 | 1.30 | 0.00 | 0.00 | ground |
| 0.2 | 8.6deg | hawk | 58.13 | 11.27 | 649 | 0 | 1.40 | 0.00 | 0.21 | ground |
| 0.2 | 8.6deg | bat | 43.27 | 8.85 | 500 | 0 | 0.46 | 0.00 | 0.15 | ground |
| 0.2 | 20.0deg | dart | 23.42 | 4.24 | 303 | 0 | 0.19 | 0.00 | 0.28 | ground |
| 0.2 | 20.0deg | glide | 59.78 | 12.35 | 666 | 0 | 2.85 | 0.00 | 0.55 | ground |
| 0.2 | 20.0deg | jet | 19.50 | 3.55 | 263 | 0 | 0.18 | 0.00 | 0.44 | ground |
| 0.2 | 20.0deg | lock | 51.15 | 10.61 | 580 | 0 | 0.48 | 0.00 | 0.14 | ground |
| 0.2 | 20.0deg | squid | 63.39 | 14.73 | 702 | 0 | 1.35 | 0.00 | 0.02 | ground |
| 0.2 | 20.0deg | hawk | 29.19 | 5.01 | 360 | 0 | 1.46 | 0.00 | 0.43 | ground |
| 0.2 | 20.0deg | bat | 24.76 | 4.80 | 316 | 0 | 0.48 | 0.00 | 0.26 | ground |
| 0.2 | 35.0deg | dart | 14.35 | 3.28 | 213 | 0 | 0.20 | 0.00 | 0.41 | ground |
| 0.2 | 35.0deg | glide | 10.63 | 2.86 | 176 | 0 | 2.99 | 0.00 | 2.11 | ground |
| 0.2 | 35.0deg | jet | 12.04 | 2.83 | 190 | 0 | 0.19 | 0.00 | 0.54 | ground |
| 0.2 | 35.0deg | lock | 35.07 | 7.42 | 420 | 0 | 0.51 | 0.00 | 0.30 | ground |
| 0.2 | 35.0deg | squid | 49.50 | 11.52 | 564 | 0 | 1.41 | 0.00 | 0.23 | ground |
| 0.2 | 35.0deg | hawk | 14.09 | 3.19 | 210 | 0 | 1.53 | 0.00 | 0.94 | ground |
| 0.2 | 35.0deg | bat | 14.01 | 3.39 | 209 | 0 | 0.51 | 0.00 | 0.49 | ground |
| 0.2 | 55.0deg | dart | 6.45 | 2.64 | 135 | 0 | 0.21 | 0.00 | 0.57 | ground |
| 0.2 | 55.0deg | glide | 1.11 | 1.23 | 81 | 0 | 3.14 | 0.00 | 0.00 | ground |
| 0.2 | 55.0deg | jet | 4.70 | 2.48 | 117 | 0 | 0.20 | 0.00 | 0.65 | ground |
| 0.2 | 55.0deg | lock | 11.40 | 3.09 | 184 | 0 | 0.54 | 0.00 | 0.57 | ground |
| 0.2 | 55.0deg | squid | 0.99 | 1.11 | 80 | 0 | 1.49 | 0.00 | 0.00 | ground |
| 0.2 | 55.0deg | hawk | 1.16 | 1.22 | 82 | 0 | 1.61 | 0.00 | 0.00 | ground |
| 0.2 | 55.0deg | bat | 7.28 | 2.86 | 143 | 0 | 0.54 | 0.00 | 0.69 | ground |
| 0.4 | 0.0deg | dart | 57.93 | 11.88 | 647 | 0 | 0.34 | 0.00 | 0.02 | ground |
| 0.4 | 0.0deg | glide | 97.74 | 19.17 | 1045 | 0 | 5.27 | 0.00 | 0.16 | ground |
| 0.4 | 0.0deg | jet | 65.08 | 11.73 | 718 | 0 | 0.32 | 0.00 | 0.05 | ground |
| 0.4 | 0.0deg | lock | 59.28 | 13.28 | 660 | 0 | 0.87 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | squid | 80.73 | 17.32 | 875 | 0 | 2.48 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | hawk | 63.04 | 13.96 | 698 | 0 | 2.68 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | bat | 50.70 | 10.74 | 575 | 0 | 0.87 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | dart | 57.60 | 10.89 | 644 | 0 | 0.36 | 0.00 | 0.06 | ground |
| 0.4 | 8.6deg | glide | 95.13 | 18.92 | 1020 | 0 | 5.41 | 0.00 | 0.18 | ground |
| 0.4 | 8.6deg | jet | 37.02 | 5.78 | 438 | 0 | 0.33 | 0.00 | 0.27 | ground |
| 0.4 | 8.6deg | lock | 56.26 | 12.58 | 631 | 0 | 0.90 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | squid | 78.65 | 17.08 | 855 | 0 | 2.55 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | hawk | 58.49 | 13.05 | 653 | 0 | 2.76 | 0.00 | 0.07 | ground |
| 0.4 | 8.6deg | bat | 47.76 | 10.59 | 546 | 0 | 0.90 | 0.00 | 0.04 | ground |
| 0.4 | 20.0deg | dart | 33.15 | 5.73 | 402 | 0 | 0.37 | 0.00 | 0.17 | ground |
| 0.4 | 20.0deg | glide | 82.53 | 16.92 | 896 | 0 | 5.60 | 0.03 | 0.34 | ground |
| 0.4 | 20.0deg | jet | 25.77 | 4.38 | 328 | 0 | 0.35 | 0.00 | 0.39 | ground |
| 0.4 | 20.0deg | lock | 58.22 | 11.98 | 652 | 0 | 0.94 | 0.00 | 0.08 | ground |
| 0.4 | 20.0deg | squid | 73.84 | 16.46 | 809 | 0 | 2.64 | 0.00 | 0.00 | ground |
| 0.4 | 20.0deg | hawk | 56.36 | 11.07 | 634 | 0 | 2.86 | 0.00 | 0.26 | ground |
| 0.4 | 20.0deg | bat | 40.94 | 9.13 | 479 | 0 | 0.94 | 0.00 | 0.15 | ground |
| 0.4 | 35.0deg | dart | 18.08 | 3.87 | 252 | 0 | 0.39 | 0.00 | 0.37 | ground |
| 0.4 | 35.0deg | glide | 13.81 | 3.26 | 210 | 0 | 5.84 | 0.08 | 2.13 | ground |
| 0.4 | 35.0deg | jet | 15.13 | 3.33 | 223 | 0 | 0.36 | 0.00 | 0.51 | ground |
| 0.4 | 35.0deg | lock | 42.32 | 9.04 | 495 | 0 | 0.98 | 0.00 | 0.25 | ground |
| 0.4 | 35.0deg | squid | 56.56 | 13.35 | 637 | 0 | 2.75 | 0.00 | 0.20 | ground |
| 0.4 | 35.0deg | hawk | 17.05 | 3.61 | 242 | 0 | 2.98 | 0.00 | 0.89 | ground |
| 0.4 | 35.0deg | bat | 16.00 | 3.84 | 232 | 0 | 0.98 | 0.00 | 0.44 | ground |
| 0.4 | 55.0deg | dart | 6.82 | 2.85 | 141 | 0 | 0.41 | 0.00 | 0.58 | ground |
| 0.4 | 55.0deg | glide | 1.43 | 1.46 | 87 | 0 | 6.12 | 0.16 | 0.30 | ground |
| 0.4 | 55.0deg | jet | 5.24 | 2.70 | 125 | 0 | 0.38 | 0.00 | 0.66 | ground |
| 0.4 | 55.0deg | lock | 11.23 | 3.25 | 185 | 0 | 1.03 | 0.00 | 0.60 | ground |
| 0.4 | 55.0deg | squid | 22.63 | 5.71 | 299 | 0 | 2.88 | 0.00 | 0.74 | ground |
| 0.4 | 55.0deg | hawk | 1.34 | 1.48 | 87 | 0 | 3.13 | 0.00 | 0.06 | ground |
| 0.4 | 55.0deg | bat | 7.27 | 3.10 | 146 | 0 | 1.03 | 0.00 | 0.69 | ground |
| 0.6 | 0.0deg | dart | 59.07 | 12.27 | 658 | 0 | 0.61 | 0.00 | 0.04 | ground |
| 0.6 | 0.0deg | glide | 92.90 | 18.02 | 998 | 0 | 9.67 | 1.71 | 0.87 | ground |
| 0.6 | 0.0deg | jet | 71.13 | 12.91 | 779 | 0 | 0.57 | 0.00 | 0.04 | ground |
| 0.6 | 0.0deg | lock | 59.63 | 13.46 | 665 | 0 | 1.55 | 0.00 | 0.06 | ground |
| 0.6 | 0.0deg | squid | 84.16 | 17.86 | 911 | 0 | 4.43 | 0.00 | 0.08 | ground |
| 0.6 | 0.0deg | hawk | 64.26 | 14.28 | 711 | 0 | 4.78 | 0.00 | 0.10 | ground |
| 0.6 | 0.0deg | bat | 47.44 | 10.98 | 542 | 0 | 1.55 | 0.00 | 0.06 | ground |
| 0.6 | 8.6deg | dart | 61.17 | 11.41 | 682 | 0 | 0.63 | 0.00 | 0.07 | ground |
| 0.6 | 8.6deg | glide | 88.90 | 17.43 | 960 | 0 | 9.94 | 1.84 | 0.91 | ground |
| 0.6 | 8.6deg | jet | 40.68 | 6.40 | 477 | 0 | 0.59 | 0.00 | 0.25 | ground |
| 0.6 | 8.6deg | lock | 57.40 | 12.80 | 645 | 0 | 1.60 | 0.00 | 0.05 | ground |
| 0.6 | 8.6deg | squid | 82.32 | 17.70 | 894 | 0 | 4.54 | 0.00 | 0.08 | ground |
| 0.6 | 8.6deg | hawk | 58.97 | 13.13 | 660 | 0 | 4.90 | 0.00 | 0.13 | ground |
| 0.6 | 8.6deg | bat | 43.69 | 10.83 | 507 | 0 | 1.60 | 0.00 | 0.05 | ground |
| 0.6 | 20.0deg | dart | 33.97 | 5.89 | 412 | 0 | 0.66 | 0.00 | 0.18 | ground |
| 0.6 | 20.0deg | glide | 63.09 | 12.53 | 704 | 0 | 10.30 | 2.03 | 0.97 | ground |
| 0.6 | 20.0deg | jet | 27.34 | 4.70 | 346 | 0 | 0.61 | 0.00 | 0.39 | ground |
| 0.6 | 20.0deg | lock | 57.93 | 12.09 | 652 | 0 | 1.65 | 0.00 | 0.11 | ground |
| 0.6 | 20.0deg | squid | 77.08 | 17.03 | 844 | 0 | 4.68 | 0.00 | 0.07 | ground |
| 0.6 | 20.0deg | hawk | 44.92 | 8.22 | 522 | 0 | 5.07 | 0.00 | 0.39 | ground |
| 0.6 | 20.0deg | bat | 38.16 | 9.00 | 454 | 0 | 1.66 | 0.00 | 0.17 | ground |
| 0.6 | 35.0deg | dart | 17.66 | 3.97 | 251 | 0 | 0.69 | 0.00 | 0.39 | ground |
| 0.6 | 35.0deg | glide | 8.36 | 3.08 | 158 | 0 | 10.75 | 2.26 | 2.89 | ground |
| 0.6 | 35.0deg | jet | 15.08 | 3.47 | 226 | 0 | 0.64 | 0.00 | 0.54 | ground |
| 0.6 | 35.0deg | lock | 36.20 | 7.75 | 437 | 0 | 1.73 | 0.00 | 0.31 | ground |
| 0.6 | 35.0deg | squid | 51.06 | 11.82 | 585 | 0 | 4.87 | 0.00 | 0.39 | ground |
| 0.6 | 35.0deg | hawk | 12.61 | 3.29 | 351 | 1 | 5.27 | 0.00 | 1.14 | ground |
| 0.6 | 35.0deg | bat | 13.85 | 3.83 | 213 | 0 | 1.73 | 0.00 | 0.51 | ground |
| 0.6 | 55.0deg | dart | 6.28 | 3.05 | 289 | 1 | 0.72 | 0.00 | 0.59 | ground |
| 0.6 | 55.0deg | glide | 4.89 | 3.18 | 275 | 1 | 11.26 | 2.53 | 2.93 | ground |
| 0.6 | 55.0deg | jet | 4.80 | 2.92 | 275 | 1 | 0.67 | 0.00 | 0.68 | ground |
| 0.6 | 55.0deg | lock | 10.05 | 3.42 | 327 | 1 | 1.80 | 0.00 | 0.62 | ground |
| 0.6 | 55.0deg | squid | 14.49 | 4.02 | 371 | 1 | 5.07 | 0.00 | 0.82 | ground |
| 0.6 | 55.0deg | hawk | 6.43 | 3.17 | 291 | 1 | 5.50 | 0.00 | 1.26 | ground |
| 0.6 | 55.0deg | bat | 6.39 | 3.34 | 290 | 1 | 1.81 | 0.00 | 0.71 | ground |
| 0.8 | 0.0deg | dart | 63.26 | 12.95 | 700 | 0 | 1.01 | 0.00 | 0.17 | ground |
| 0.8 | 0.0deg | glide | 64.61 | 13.24 | 715 | 0 | 16.89 | 5.33 | 2.39 | ground |
| 0.8 | 0.0deg | jet | 62.14 | 13.20 | 689 | 0 | 0.94 | 0.00 | 0.15 | ground |
| 0.8 | 0.0deg | lock | 61.79 | 13.83 | 687 | 0 | 2.56 | 0.00 | 0.25 | ground |
| 0.8 | 0.0deg | squid | 85.98 | 18.08 | 930 | 0 | 7.31 | 0.00 | 0.49 | ground |
| 0.8 | 0.0deg | hawk | 69.77 | 14.88 | 766 | 0 | 7.94 | 0.40 | 0.68 | ground |
| 0.8 | 0.0deg | bat | 46.59 | 11.18 | 534 | 0 | 2.57 | 0.00 | 0.25 | ground |
| 0.8 | 8.6deg | dart | 61.37 | 11.77 | 685 | 0 | 1.04 | 0.00 | 0.16 | ground |
| 0.8 | 8.6deg | glide | 61.02 | 12.75 | 681 | 0 | 17.38 | 5.57 | 2.46 | ground |
| 0.8 | 8.6deg | jet | 45.93 | 7.16 | 530 | 0 | 0.96 | 0.00 | 0.23 | ground |
| 0.8 | 8.6deg | lock | 59.41 | 13.08 | 667 | 0 | 2.63 | 0.00 | 0.24 | ground |
| 0.8 | 8.6deg | squid | 84.70 | 18.04 | 920 | 0 | 7.48 | 0.00 | 0.49 | ground |
| 0.8 | 8.6deg | hawk | 60.95 | 13.51 | 682 | 0 | 8.13 | 0.47 | 0.72 | ground |
| 0.8 | 8.6deg | bat | 39.53 | 11.06 | 467 | 0 | 2.63 | 0.00 | 0.24 | ground |
| 0.8 | 20.0deg | dart | 35.70 | 6.15 | 432 | 0 | 1.08 | 0.00 | 0.19 | ground |
| 0.8 | 20.0deg | glide | 50.99 | 10.98 | 584 | 0 | 18.03 | 5.88 | 2.55 | ground |
| 0.8 | 20.0deg | jet | 29.43 | 5.02 | 369 | 0 | 1.00 | 0.00 | 0.39 | ground |
| 0.8 | 20.0deg | lock | 58.37 | 12.26 | 809 | 1 | 2.71 | 0.00 | 0.23 | ground |
| 0.8 | 20.0deg | squid | 78.52 | 17.23 | 1011 | 1 | 7.70 | 0.00 | 0.51 | ground |
| 0.8 | 20.0deg | hawk | 32.64 | 5.44 | 552 | 1 | 8.39 | 0.57 | 0.77 | ground |
| 0.8 | 20.0deg | bat | 36.08 | 9.36 | 436 | 0 | 2.71 | 0.00 | 0.23 | ground |
| 0.8 | 35.0deg | dart | 18.02 | 4.12 | 408 | 1 | 1.12 | 0.00 | 0.41 | ground |
| 0.8 | 35.0deg | glide | 28.20 | 7.02 | 508 | 1 | 18.84 | 6.28 | 2.68 | ground |
| 0.8 | 35.0deg | jet | 15.73 | 3.67 | 386 | 1 | 1.04 | 0.00 | 0.55 | ground |
| 0.8 | 35.0deg | lock | 32.89 | 6.96 | 557 | 1 | 2.82 | 0.00 | 0.36 | ground |
| 0.8 | 35.0deg | squid | 45.48 | 10.38 | 682 | 1 | 7.98 | 0.02 | 0.55 | ground |
| 0.8 | 35.0deg | hawk | 12.23 | 3.37 | 351 | 1 | 8.70 | 0.73 | 1.43 | ground |
| 0.8 | 35.0deg | bat | 13.10 | 3.99 | 359 | 1 | 2.82 | 0.00 | 0.53 | ground |
| 0.8 | 55.0deg | dart | 6.10 | 3.28 | 291 | 1 | 1.17 | 0.00 | 0.59 | ground |
| 0.8 | 55.0deg | glide | 26.83 | 7.64 | 496 | 1 | 19.74 | 6.72 | 2.84 | ground |
| 0.8 | 55.0deg | jet | 4.95 | 3.15 | 280 | 1 | 1.08 | 0.00 | 0.69 | ground |
| 0.8 | 55.0deg | lock | 10.24 | 3.76 | 333 | 1 | 2.93 | 0.00 | 0.60 | ground |
| 0.8 | 55.0deg | squid | 2.33 | 2.02 | 252 | 1 | 8.28 | 0.06 | 0.60 | ground |
| 0.8 | 55.0deg | hawk | 6.50 | 3.40 | 295 | 1 | 9.05 | 0.92 | 1.51 | ground |
| 0.8 | 55.0deg | bat | 0.69 | 2.52 | 237 | 1 | 2.93 | 0.00 | 0.45 | obstacle |
| 1.0 | 0.0deg | dart | 69.82 | 13.62 | 766 | 0 | 1.57 | 0.00 | 0.33 | ground |
| 1.0 | 0.0deg | glide | 28.23 | 7.03 | 351 | 0 | 27.89 | 10.83 | 4.96 | ground |
| 1.0 | 0.0deg | jet | 64.91 | 13.60 | 717 | 0 | 1.46 | 0.00 | 0.29 | ground |
| 1.0 | 0.0deg | lock | 70.17 | 14.80 | 771 | 0 | 3.98 | 0.00 | 0.49 | ground |
| 1.0 | 0.0deg | squid | 84.55 | 17.60 | 916 | 0 | 11.47 | 1.18 | 1.47 | ground |
| 1.0 | 0.0deg | hawk | 66.43 | 13.12 | 732 | 0 | 12.59 | 2.79 | 1.87 | ground |
| 1.0 | 0.0deg | bat | 51.66 | 11.41 | 584 | 0 | 3.98 | 0.00 | 0.49 | ground |
| 1.0 | 8.6deg | dart | 61.18 | 12.54 | 684 | 0 | 1.61 | 0.00 | 0.32 | ground |
| 1.0 | 8.6deg | glide | 27.04 | 7.04 | 341 | 0 | 28.59 | 11.18 | 5.05 | ground |
| 1.0 | 8.6deg | jet | 59.79 | 9.27 | 669 | 0 | 1.49 | 0.00 | 0.28 | ground |
| 1.0 | 8.6deg | lock | 60.96 | 13.67 | 683 | 0 | 4.07 | 0.00 | 0.48 | ground |
| 1.0 | 8.6deg | squid | 83.41 | 17.58 | 908 | 0 | 11.72 | 1.32 | 1.51 | ground |
| 1.0 | 8.6deg | hawk | 60.84 | 12.55 | 679 | 0 | 12.87 | 2.96 | 1.93 | ground |
| 1.0 | 8.6deg | bat | 41.56 | 11.43 | 487 | 0 | 4.07 | 0.00 | 0.48 | ground |
| 1.0 | 20.0deg | dart | 40.34 | 6.79 | 630 | 1 | 1.66 | 0.00 | 0.31 | ground |
| 1.0 | 20.0deg | glide | 23.70 | 6.81 | 310 | 0 | 29.51 | 11.64 | 5.17 | ground |
| 1.0 | 20.0deg | jet | 33.25 | 5.46 | 560 | 1 | 1.54 | 0.00 | 0.39 | ground |
| 1.0 | 20.0deg | lock | 60.90 | 12.74 | 837 | 1 | 4.18 | 0.00 | 0.47 | ground |
| 1.0 | 20.0deg | squid | 77.45 | 16.83 | 1001 | 1 | 12.05 | 1.51 | 1.58 | ground |
| 1.0 | 20.0deg | hawk | 50.25 | 10.26 | 728 | 1 | 13.25 | 3.18 | 2.01 | ground |
| 1.0 | 20.0deg | bat | 34.34 | 10.07 | 570 | 1 | 4.19 | 0.00 | 0.47 | ground |
| 1.0 | 35.0deg | dart | 19.69 | 4.40 | 428 | 1 | 1.72 | 0.00 | 0.40 | ground |
| 1.0 | 35.0deg | glide | 18.02 | 6.87 | 255 | 0 | 30.66 | 12.22 | 5.33 | ground |
| 1.0 | 35.0deg | jet | 17.44 | 3.94 | 406 | 1 | 1.59 | 0.00 | 0.55 | ground |
| 1.0 | 35.0deg | lock | 33.58 | 7.02 | 567 | 1 | 4.33 | 0.00 | 0.46 | ground |
| 1.0 | 35.0deg | squid | 44.09 | 10.22 | 671 | 1 | 12.46 | 1.75 | 1.66 | ground |
| 1.0 | 35.0deg | hawk | 19.43 | 4.21 | 424 | 1 | 13.71 | 3.46 | 2.11 | ground |
| 1.0 | 35.0deg | bat | 13.82 | 4.26 | 369 | 1 | 4.33 | 0.00 | 0.51 | ground |
| 1.0 | 55.0deg | dart | 6.24 | 3.48 | 297 | 1 | 1.78 | 0.00 | 0.59 | ground |
| 1.0 | 55.0deg | glide | 18.26 | 7.44 | 408 | 1 | 31.91 | 12.84 | 5.52 | ground |
| 1.0 | 55.0deg | jet | 5.42 | 3.37 | 289 | 1 | 1.65 | 0.00 | 0.69 | ground |
| 1.0 | 55.0deg | lock | 10.57 | 4.05 | 340 | 1 | 4.49 | 0.00 | 0.58 | ground |
| 1.0 | 55.0deg | squid | 2.90 | 2.41 | 261 | 1 | 12.91 | 2.02 | 1.77 | ground |
| 1.0 | 55.0deg | hawk | 8.32 | 3.60 | 315 | 1 | 14.22 | 3.77 | 2.23 | ground |
| 1.0 | 55.0deg | bat | 0.83 | 2.69 | 242 | 1 | 4.49 | 0.00 | 0.47 | obstacle |

## visual
- command: `node scripts/visual.mjs --out-dir reports\assets\2026-12-13-c03a7f9 --json-out reports\assets\2026-12-13-c03a7f9\_visual.json`
- started_at: 2026-12-13 14:01:12 JST
- finished_at: 2026-12-13 14:01:37 JST
- duration_ms: 24918.8
- exit_code: 0

### stdout
```text
VISUAL OK: 7 presets captured, aim=9.8fps (102.08ms), flight=13.17fps (75.92ms)
```
