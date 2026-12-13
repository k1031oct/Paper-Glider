# Measurement Report (2026-12-13 / a26efd4)

## メタ情報
- executed_at: 2026-12-13 09:05:15 JST
- branch: main
- commit: a26efd4bc533efe918b7316e19dc5db707a2316c (a26efd4)
- commit_subject: 形状由来の空力物理と拡張スイープ測定（風・yaw・空間制約・滞空時間）を追加
- working_tree_dirty: false
- overall_status: EXIT_0
- previous_report: 2026-12-13-b4f0e35.md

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
| smoke | `node scripts/build-win.mjs --bundle-only && node scripts/smoke.mjs --timing-out reports\assets\2026-12-13-a26efd4\_smoke.json` | 0 | 62325.6 |
| measure | `node scripts/measure.mjs --json-out reports\assets\2026-12-13-a26efd4\_measure.json` | 0 | 113531.6 |
| visual | `node scripts/visual.mjs --out-dir reports\assets\2026-12-13-a26efd4 --json-out reports\assets\2026-12-13-a26efd4\_visual.json` | 0 | 27549.1 |

## smoke 時間内訳と高速化前後比較
- mode: fast
- gl_backend: swiftshader
- score: 644 / distance: 58.5m / replay_score: 644
- reference_before_report: 2026-12-12-1a71764.md (287210.2 ms)

| phase | before_ms (realtime) | after_ms (current) | Δms |
| --- | ---: | ---: | ---: |
| build_bundle_ms | 5214.1 | 5357.3 | +143.2 |
| browser_launch_ms | 560.8 | 618.8 | +58.0 |
| page_load_ms | 3401.3 | 1763.7 | -1637.6 |
| air_view_ms | 9907.5 | 7044.8 | -2862.7 |
| throw_1_ms | 43539.0 | 7150.4 | -36388.6 |
| again_btn_ms | 1967.1 | 1866.9 | -100.2 |
| throw_2_ms | 86644.2 | 4792.7 | -81851.5 |
| space_retry_ms | 2626.3 | 1575.7 | -1050.6 |
| throw_3_ms | 45758.0 | 4938.6 | -40819.4 |
| share_ms | 2582.2 | 2133.3 | -448.9 |
| gif_ms | 31168.5 | 16904.2 | -14264.3 |
| replay_url_ms | 48240.7 | 7528.1 | -40712.6 |
| browser_close_ms | 140.8 | 145.6 | +4.8 |
| total_smoke_script_ms | 276536.8 | 56463.0 | -220073.8 |
| total_with_build_ms | 281750.9 | 62325.6 | -219425.3 |

## ビルドサイズ
| file | raw_kb | gzip_kb | raw_bytes | gzip_bytes |
| --- | ---: | ---: | ---: | ---: |
| dist/web/index.html | 12.29 | 3.46 | 12583 | 3541 |
| dist/web/assets/index-DQ3GMyw6.js | 655.75 | 172.82 | 671486 | 176968 |
| desktop/bundle.html | 667.99 | 176.45 | 684026 | 180681 |
| dist/win-64/PaperGlider.exe | 50973.31 | 45637.44 | 52196671 | 46732740 |

## 描画速度
- viewport: 960x540
- gfx: low
- stage: schoolyard
- gl_backend: swiftshader
- webgl_renderer: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)

| phase | samples | avg_fps | avg_ms | p50_ms | p95_ms | max_ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| aim | 45 | 11.59 | 86.29 | 83.40 | 100.00 | 116.60 |
| flight | 45 | 13.30 | 75.18 | 83.20 | 83.40 | 83.40 |

## 前回との差分
- baseline: 2026-12-13-b4f0e35.md (source: json)

### ビルドサイズ差分
| file | Δraw_kb | Δgzip_kb | Δraw_bytes |
| --- | ---: | ---: | ---: |
| dist/web/index.html | +0.00 | +0.00 | +0 |
| dist/web/assets/index-DQ3GMyw6.js | +1.15 | +0.51 | +1174 |
| desktop/bundle.html | +1.14 | +0.51 | +1174 |
| dist/win-64/PaperGlider.exe | +0.00 | +0.00 | +0 |

### 描画速度差分
| phase | Δavg_fps | Δavg_ms | Δp95_ms |
| --- | ---: | ---: | ---: |
| aim | +0.20 | -1.49 | +0.00 |
| flight | +0.19 | -1.11 | +0.00 |

### ステージ × 機体 飛行測定差分
| stage | preset | Δdistance_m | Δflight_time_s | Δmax_alt_m | Δscore | Δpitch_std_deg | Δroll_std_deg | Δmax_lat_m | Δv_avg_ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| schoolyard | dart | +2.14 | +1.11 | +0.09 | +22 | -0.17 | +0.24 | +5.74 | -0.09 |
| schoolyard | glide | +0.75 | +0.38 | +0.06 | +8 | -0.25 | -0.04 | +0.51 | -0.10 |
| schoolyard | jet | +0.32 | -0.04 | +0.07 | +4 | +0.22 | +0.06 | -0.06 | +0.09 |
| schoolyard | lock | +0.95 | +0.40 | +0.05 | +10 | -0.20 | +0.13 | +1.31 | -0.09 |
| schoolyard | squid | -0.35 | +0.17 | +0.06 | -3 | -0.05 | -0.11 | -0.34 | -0.10 |
| schoolyard | hawk | +9.24 | +2.76 | +0.17 | +94 | -0.73 | +1.18 | +6.25 | -0.44 |
| schoolyard | bat | +2.04 | +0.58 | +0.04 | +21 | -0.56 | +0.79 | +0.24 | -0.13 |
| yard | dart | +0.23 | +0.67 | +0.06 | +3 | -0.34 | +0.42 | +2.07 | +0.01 |
| yard | glide | +1.80 | +0.35 | +0.05 | +18 | -0.13 | +0.01 | +0.97 | +0.01 |
| yard | jet | +0.76 | +0.05 | +0.06 | +8 | +0.11 | +0.69 | +0.39 | +0.15 |
| yard | lock | +0.30 | +0.11 | +0.01 | +3 | -0.05 | +0.07 | +0.56 | +0.01 |
| yard | squid | -6.54 | -0.70 | -0.89 | -70 | +0.10 | +0.08 | -3.39 | -0.08 |
| yard | hawk | +3.71 | +3.15 | +0.19 | +38 | -1.59 | +2.52 | +16.02 | -0.32 |
| yard | bat | -0.09 | -0.06 | +0.00 | -1 | +0.06 | +0.00 | -0.15 | +0.03 |
| gym | dart | -11.64 | +0.68 | +0.14 | -116 | -0.02 | +1.59 | +5.92 | -0.63 |
| gym | glide | +15.69 | +3.51 | +0.09 | +157 | -1.04 | +0.60 | +13.79 | -0.12 |
| gym | jet | +3.87 | +0.98 | +0.09 | +39 | -1.21 | +0.15 | +0.93 | -0.39 |
| gym | lock | -9.55 | +0.25 | +0.09 | -95 | -0.23 | +2.01 | +3.87 | -0.53 |
| gym | squid | +13.72 | +3.52 | +0.06 | +138 | -0.94 | +0.31 | +12.24 | -0.13 |
| gym | hawk | -1.30 | +2.79 | +0.21 | -12 | -0.54 | +1.92 | +7.63 | -0.90 |
| gym | bat | -11.09 | +0.89 | +0.04 | -110 | -1.31 | +1.33 | +11.52 | -1.25 |

### 投擲条件スイープ 1位回数差分（全75組合せ）
| preset | prev_dist_1st | curr_dist_1st | Δdist_1st | prev_score_1st | curr_score_1st | Δscore_1st | prev_time_1st | curr_time_1st | Δtime_1st |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| dart | 11 | 10 | -1 | 11 | 10 | -1 | n/a | 12 | n/a |
| glide | 22 | 23 | +1 | 22 | 23 | +1 | n/a | 22 | n/a |
| jet | 0 | 1 | +1 | 0 | 1 | +1 | n/a | 0 | n/a |
| lock | 8 | 10 | +2 | 7 | 10 | +3 | n/a | 6 | n/a |
| squid | 32 | 30 | -2 | 32 | 30 | -2 | n/a | 35 | n/a |
| hawk | 2 | 1 | -1 | 2 | 1 | -1 | n/a | 0 | n/a |
| bat | 0 | 0 | +0 | 1 | 0 | -1 | n/a | 0 | n/a |

## 画面スクリーンショット
- stage: schoolyard / viewport: 960x540 / gfx: low

| preset | 見た目（構え） | 飛行中（schoolyard） | 飛行スナップショット |
| --- | --- | --- | --- |
| dart | ![dart aim](./assets/2026-12-13-a26efd4/aim-dart.jpg) | ![dart flight](./assets/2026-12-13-a26efd4/flight-dart.jpg) | t=2.1s / alt=9.06m / v=5.32m/s |
| glide | ![glide aim](./assets/2026-12-13-a26efd4/aim-glide.jpg) | ![glide flight](./assets/2026-12-13-a26efd4/flight-glide.jpg) | t=2.1s / alt=8.18m / v=6.19m/s |
| jet | ![jet aim](./assets/2026-12-13-a26efd4/aim-jet.jpg) | ![jet flight](./assets/2026-12-13-a26efd4/flight-jet.jpg) | t=2.1s / alt=8.66m / v=5.91m/s |
| lock | ![lock aim](./assets/2026-12-13-a26efd4/aim-lock.jpg) | ![lock flight](./assets/2026-12-13-a26efd4/flight-lock.jpg) | t=2.1s / alt=8.3m / v=5.96m/s |
| squid | ![squid aim](./assets/2026-12-13-a26efd4/aim-squid.jpg) | ![squid flight](./assets/2026-12-13-a26efd4/flight-squid.jpg) | t=2.1s / alt=8.39m / v=5.67m/s |
| hawk | ![hawk aim](./assets/2026-12-13-a26efd4/aim-hawk.jpg) | ![hawk flight](./assets/2026-12-13-a26efd4/flight-hawk.jpg) | t=2.1s / alt=8.2m / v=6.2m/s |
| bat | ![bat aim](./assets/2026-12-13-a26efd4/aim-bat.jpg) | ![bat flight](./assets/2026-12-13-a26efd4/flight-bat.jpg) | t=2.1s / alt=8.04m / v=6.21m/s |

## smoke
- command: `node scripts/build-win.mjs --bundle-only && node scripts/smoke.mjs --timing-out reports\assets\2026-12-13-a26efd4\_smoke.json`
- started_at: 2026-12-13 09:05:16 JST
- finished_at: 2026-12-13 09:06:18 JST
- duration_ms: 62325.6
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
[2mdist/web/[22m[36massets/index-DQ3GMyw6.js  [39m[1m[2m671.14 kB[22m[1m[22m[2m │ gzip: 177.47 kB[22m
[32m✓ built in 1.44s[39m
[2/4] Generating inline bundle.html & procedural app.ico...
 -> C:\Engineering\ShortGames\PAPER GLIDER\desktop\bundle.html (bundle-only mode, skipping dotnet)
SMOKE TIMING (fast): {"browser_launch_ms":618.8,"page_load_ms":1763.7,"air_view_ms":7044.8,"throw_1_ms":7150.4,"again_btn_ms":1866.9,"throw_2_ms":4792.7,"space_retry_ms":1575.7,"throw_3_ms":4938.6,"share_ms":2133.3,"gif_ms":16904.2,"replay_url_ms":7528.1,"browser_close_ms":145.6} total=56463ms
SMOKE OK: score 644, distance 58.5m
```

## measure
- command: `node scripts/measure.mjs --json-out reports\assets\2026-12-13-a26efd4\_measure.json`
- started_at: 2026-12-13 09:06:18 JST
- finished_at: 2026-12-13 09:08:11 JST
- duration_ms: 113531.6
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
| dart | 3.992 | 170.0 | 280.0 | 0.937 | 0.937 | 67.0 | 16.2 | 2.005 | 0.0530 | 3.00 | 0.8546 | 0.1079 | 12.91 | 180.0 | 280.0 | 3.43 | 30.0 | 0.0 |
| glide | 3.992 | 250.0 | 230.0 | 2.058 | 2.058 | 21.8 | 12.3 | 3.186 | 0.0680 | 3.00 | 0.0901 | 0.0122 | 5.39 | 76.0 | 150.0 | 1.43 | 25.0 | 0.0 |
| jet | 3.992 | 150.0 | 280.0 | 0.981 | 0.981 | 71.2 | 14.1 | 2.068 | 0.0700 | 3.00 | 0.8106 | 0.0966 | 12.16 | 180.0 | 260.0 | 2.36 | 30.0 | 0.0 |
| lock | 3.992 | 210.0 | 230.0 | 1.263 | 1.263 | 37.3 | 17.8 | 2.432 | 0.0700 | 3.00 | 0.4556 | 0.0520 | 10.11 | 180.0 | 210.0 | 4.72 | 22.0 | 0.0 |
| squid | 3.992 | 240.0 | 250.0 | 1.275 | 1.275 | 9.5 | 12.1 | 2.446 | 0.0700 | 3.00 | 0.1533 | 0.0267 | 7.30 | 103.3 | 200.0 | 2.06 | 12.0 | 0.0 |
| hawk | 3.992 | 220.0 | 230.0 | 1.690 | 2.151 | 24.4 | 12.4 | 3.256 | 0.0700 | 3.00 | 0.2048 | 0.0253 | 6.83 | 130.2 | 160.0 | 2.25 | 22.0 | 25.0 |
| bat | 3.992 | 220.0 | 240.0 | 1.459 | 1.459 | 32.5 | 13.3 | 2.650 | 0.0700 | 3.00 | 0.2346 | 0.0302 | 7.91 | 139.4 | 190.0 | 2.58 | 22.0 | 0.0 |

### ステージ × 機体 飛行測定結果（基本）
| stage | preset | distance_m | max_alt_m | flight_time_s | thermal_combo | score | end_reason | end_x_m | end_y_m | end_z_m | max_flex_deg | plastic_flex_deg | max_twist_deg | peak_moment_mNm | sim_wall_ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| schoolyard | dart | 56.52 | 10.82 | 13.04 | 0 | 619 | ground | 54.62 | 0.02 | -16.61 | 0.69 | 0.00 | 0.05 | 8.111 | 22748.1 |
| schoolyard | glide | 58.24 | 10.88 | 12.15 | 0 | 637 | ground | 58.80 | 0.03 | -2.13 | 9.75 | 1.77 | 0.91 | 12.408 | 22571.6 |
| schoolyard | jet | 36.16 | 10.63 | 5.79 | 0 | 415 | ground | 36.76 | 0.05 | -0.41 | 0.64 | 0.00 | 0.19 | 7.067 | 16122.0 |
| schoolyard | lock | 51.01 | 10.78 | 10.39 | 0 | 564 | ground | 51.28 | 0.02 | -5.81 | 1.58 | 0.00 | 0.07 | 10.486 | 21724.3 |
| schoolyard | squid | 51.92 | 10.90 | 11.70 | 0 | 574 | ground | 52.51 | 0.03 | -1.28 | 5.32 | 0.00 | 0.13 | 12.062 | 22447.3 |
| schoolyard | hawk | 53.05 | 10.84 | 10.93 | 0 | 585 | ground | 53.07 | 0.02 | -7.88 | 3.67 | 0.00 | 0.09 | 10.783 | 22095.4 |
| schoolyard | bat | 43.37 | 10.68 | 8.22 | 0 | 487 | ground | 43.56 | 0.02 | -5.91 | 3.21 | 0.00 | 0.14 | 10.803 | 19595.7 |
| yard | dart | 30.57 | 4.22 | 8.87 | 0 | 327 | ground | 41.85 | 0.02 | -16.72 | 0.70 | 0.00 | 0.06 | 8.210 | 14345.8 |
| yard | glide | 55.39 | 4.09 | 10.96 | 0 | 574 | ground | 78.49 | 0.02 | -10.42 | 10.36 | 1.99 | 0.92 | 12.270 | 15341.7 |
| yard | jet | 20.31 | 3.80 | 3.31 | 0 | 222 | ground | 46.95 | 0.06 | 6.17 | 0.65 | 0.00 | 0.23 | 7.199 | 10110.8 |
| yard | lock | 30.78 | 3.75 | 7.02 | 0 | 327 | ground | 50.26 | 0.02 | -10.16 | 1.62 | 0.00 | 0.05 | 10.195 | 13239.3 |
| yard | squid | 104.09 | 8.75 | 23.70 | 2 | 1385 | ground | 92.85 | 0.03 | -70.62 | 5.63 | 0.00 | 0.03 | 11.752 | 17918.7 |
| yard | hawk | 29.56 | 3.81 | 8.02 | 0 | 315 | ground | 44.35 | 0.03 | -13.94 | 3.82 | 0.00 | 0.07 | 10.746 | 13862.4 |
| yard | bat | 22.83 | 3.63 | 4.19 | 0 | 246 | ground | 48.43 | 0.05 | 2.13 | 3.32 | 0.00 | 0.13 | 10.703 | 11029.0 |
| gym | dart | 62.03 | 14.18 | 15.38 | 0 | 691 | ground | 229.81 | 0.02 | -14.07 | 0.69 | 0.00 | 0.04 | 8.129 | 28232.4 |
| gym | glide | 91.54 | 14.20 | 18.11 | 0 | 986 | ground | 259.40 | 0.02 | 16.72 | 9.97 | 1.86 | 0.92 | 12.472 | 29133.2 |
| gym | jet | 46.06 | 13.97 | 7.26 | 0 | 530 | ground | 215.42 | 0.04 | -1.88 | 0.64 | 0.00 | 0.18 | 7.090 | 19033.0 |
| gym | lock | 57.40 | 14.11 | 12.80 | 0 | 645 | ground | 226.20 | 0.02 | -8.25 | 1.60 | 0.00 | 0.05 | 10.384 | 26451.1 |
| gym | squid | 84.10 | 14.20 | 18.19 | 0 | 912 | ground | 252.48 | 0.03 | 13.05 | 5.43 | 0.00 | 0.09 | 11.986 | 29145.8 |
| gym | hawk | 58.11 | 14.18 | 13.36 | 0 | 652 | ground | 226.53 | 0.03 | -10.64 | 3.72 | 0.00 | 0.08 | 10.683 | 26952.9 |
| gym | bat | 40.17 | 13.98 | 10.10 | 0 | 472 | ground | 199.66 | 0.03 | -26.43 | 3.25 | 0.00 | 0.12 | 10.624 | 23297.3 |

### ステージ × 機体 安定性・速度変化
| stage | preset | pitch_std_deg | roll_std_deg | max_abs_roll_deg | max_lat_m | v_start_ms | v_q25_ms | v_q50_ms | v_q75_ms | v_end_ms | v_min_ms | v_max_ms | v_avg_ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| schoolyard | dart | 8.32 | 2.39 | 6.89 | 15.86 | 6.42 | 5.38 | 5.04 | 4.70 | 4.44 | 2.95 | 6.42 | 4.71 |
| schoolyard | glide | 9.93 | 1.04 | 2.72 | 1.92 | 6.37 | 5.13 | 4.74 | 4.72 | 4.60 | 3.03 | 6.37 | 4.88 |
| schoolyard | jet | 11.09 | 0.44 | 1.44 | 0.33 | 6.44 | 4.35 | 6.95 | 7.53 | 7.66 | 3.42 | 7.66 | 6.35 |
| schoolyard | lock | 8.67 | 1.65 | 4.20 | 5.33 | 6.41 | 5.91 | 5.48 | 5.09 | 4.80 | 3.41 | 6.41 | 5.04 |
| schoolyard | squid | 9.86 | 1.07 | 2.67 | 1.07 | 6.37 | 4.63 | 4.60 | 4.47 | 4.25 | 2.67 | 6.37 | 4.53 |
| schoolyard | hawk | 9.46 | 2.16 | 5.64 | 7.32 | 6.41 | 6.00 | 5.47 | 5.02 | 4.75 | 3.27 | 6.41 | 5.04 |
| schoolyard | bat | 9.50 | 2.15 | 6.40 | 5.37 | 6.41 | 6.17 | 6.03 | 5.33 | 4.97 | 3.42 | 6.52 | 5.44 |
| yard | dart | 8.94 | 5.77 | 19.40 | 26.15 | 6.43 | 6.10 | 5.61 | 4.38 | 4.36 | 3.42 | 6.55 | 5.00 |
| yard | glide | 7.59 | 2.82 | 8.76 | 19.92 | 6.38 | 5.75 | 5.13 | 5.13 | 4.54 | 3.42 | 6.38 | 5.15 |
| yard | jet | 14.00 | 5.48 | 15.19 | 3.21 | 6.45 | 4.55 | 5.59 | 7.08 | 8.00 | 3.43 | 8.00 | 6.03 |
| yard | lock | 8.39 | 4.59 | 15.89 | 19.19 | 6.42 | 5.86 | 5.16 | 5.17 | 4.69 | 3.42 | 6.42 | 5.19 |
| yard | squid | 5.70 | 3.31 | 12.04 | 79.70 | 6.39 | 4.97 | 5.03 | 4.66 | 4.25 | 3.42 | 6.39 | 4.88 |
| yard | hawk | 8.34 | 6.11 | 21.26 | 23.12 | 6.43 | 6.25 | 4.90 | 4.65 | 4.79 | 3.43 | 6.43 | 5.10 |
| yard | bat | 10.14 | 8.89 | 23.75 | 6.76 | 6.42 | 4.61 | 6.28 | 6.16 | 5.72 | 3.42 | 6.42 | 5.69 |
| gym | dart | 7.55 | 2.58 | 7.67 | 13.35 | 6.36 | 4.52 | 4.54 | 3.89 | 4.45 | 3.24 | 6.36 | 4.51 |
| gym | glide | 7.95 | 2.53 | 6.89 | 19.18 | 6.30 | 5.82 | 5.15 | 5.06 | 4.55 | 3.38 | 6.80 | 5.22 |
| gym | jet | 9.58 | 0.92 | 3.25 | 1.52 | 6.39 | 5.44 | 7.17 | 7.41 | 7.52 | 3.40 | 7.52 | 6.54 |
| gym | lock | 7.54 | 3.10 | 7.97 | 7.45 | 6.34 | 5.20 | 5.18 | 4.32 | 4.75 | 3.38 | 6.34 | 4.93 |
| gym | squid | 7.55 | 2.52 | 5.68 | 17.58 | 6.27 | 5.43 | 4.90 | 4.70 | 4.25 | 3.21 | 6.27 | 4.84 |
| gym | hawk | 8.27 | 3.19 | 8.74 | 9.79 | 6.41 | 5.00 | 5.01 | 4.28 | 4.75 | 3.42 | 6.41 | 4.88 |
| gym | bat | 7.93 | 2.11 | 10.80 | 25.52 | 6.33 | 5.49 | 3.86 | 4.09 | 5.06 | 3.38 | 6.33 | 4.54 |

### 投げる強さごとの距離・たわみ変化（ゲーム内 3.5〜9.5 m/s ＋ 高パワー帯 11.5〜16.0 m/s / 仰角 8.6deg）
- speeds_ms: 3.5, 5, 6.5, 8, 9.5, 11.5, 13.5, 16
- unique_distance_1st_presets (4): glide, dart, squid, jet

#### 強さごとの1位・2位表（ステージ × 初速）
| stage | speed_ms | band | dist_1st | dist_1st_m | dist_2nd | dist_2nd_m |
| --- | ---: | --- | --- | ---: | --- | ---: |
| schoolyard | 3.5 | in_game | glide | 55.87 | dart | 51.66 |
| schoolyard | 5.0 | in_game | glide | 64.69 | dart | 54.88 |
| schoolyard | 6.5 | in_game | glide | 58.24 | dart | 56.52 |
| schoolyard | 8.0 | in_game | dart | 58.05 | hawk | 55.94 |
| schoolyard | 9.5 | in_game | dart | 59.48 | hawk | 58.24 |
| schoolyard | 11.5 | high_power | dart | 61.30 | jet | 59.86 |
| schoolyard | 13.5 | high_power | dart | 62.43 | lock | 60.31 |
| schoolyard | 16.0 | high_power | dart | 57.19 | jet | 27.65 |
| yard | 3.5 | in_game | squid | 15.67 | dart | 11.49 |
| yard | 5.0 | in_game | glide | 41.09 | squid | 31.41 |
| yard | 6.5 | in_game | squid | 104.09 | glide | 55.39 |
| yard | 8.0 | in_game | squid | 137.84 | hawk | 46.39 |
| yard | 9.5 | in_game | squid | 121.29 | dart | 56.72 |
| yard | 11.5 | high_power | dart | 55.68 | lock | 54.10 |
| yard | 13.5 | high_power | dart | 52.95 | lock | 51.22 |
| yard | 16.0 | high_power | dart | 20.24 | jet | 18.48 |
| gym | 3.5 | in_game | glide | 86.98 | squid | 72.90 |
| gym | 5.0 | in_game | glide | 98.22 | squid | 80.46 |
| gym | 6.5 | in_game | glide | 91.54 | squid | 84.10 |
| gym | 8.0 | in_game | squid | 86.14 | dart | 70.94 |
| gym | 9.5 | in_game | jet | 75.75 | squid | 75.51 |
| gym | 11.5 | high_power | dart | 83.96 | lock | 73.27 |
| gym | 13.5 | high_power | dart | 100.11 | lock | 79.51 |
| gym | 16.0 | high_power | dart | 69.79 | lock | 33.49 |

#### 機体ごとのピーク初速・頭打ち／低下サマリ（ステージ × 機体）
| stage | preset | peak_speed_ms | peak_dist_m | dist_9.5ms | Δfrom_peak_9.5m | dist_16.0ms | Δfrom_peak_16.0m | max_flex_9.5deg | plastic_9.5deg | max_flex_16.0deg | plastic_16.0deg |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| schoolyard | dart | 13.5 | 62.43 | 59.48 | -2.95 | 57.19 | -5.24 | 1.75 | 0.00 | 7.28 | 0.00 |
| schoolyard | glide | 5.0 | 64.69 | 18.95 | -45.74 | 9.37 | -55.32 | 28.50 | 11.14 | 50.00 | 28.43 |
| schoolyard | jet | 13.5 | 60.28 | 54.13 | -6.15 | 27.65 | -32.63 | 1.63 | 0.00 | 6.78 | 0.00 |
| schoolyard | lock | 13.5 | 60.31 | 57.03 | -3.28 | 22.45 | -37.86 | 4.05 | 0.00 | 17.01 | 2.70 |
| schoolyard | squid | 8.0 | 55.08 | 44.38 | -10.70 | 6.64 | -48.44 | 14.08 | 2.91 | 50.00 | 25.75 |
| schoolyard | hawk | 9.5 | 58.24 | 58.24 | 0.00 | 7.84 | -50.40 | 9.47 | 0.67 | 47.99 | 19.94 |
| schoolyard | bat | 9.5 | 48.26 | 48.26 | 0.00 | 7.00 | -41.26 | 8.23 | 0.02 | 40.36 | 15.47 |
| yard | dart | 9.5 | 56.72 | 56.72 | 0.00 | 20.24 | -36.48 | 1.77 | 0.00 | 7.31 | 0.00 |
| yard | glide | 6.5 | 55.39 | 11.11 | -44.28 | 5.13 | -50.26 | 28.68 | 11.24 | 50.00 | 28.37 |
| yard | jet | 11.5 | 47.44 | 46.22 | -1.22 | 18.48 | -28.96 | 1.64 | 0.00 | 6.80 | 0.00 |
| yard | lock | 11.5 | 54.10 | 50.06 | -4.04 | 11.57 | -42.53 | 4.11 | 0.00 | 17.11 | 2.69 |
| yard | squid | 8.0 | 137.84 | 121.29 | -16.55 | 3.63 | -134.21 | 14.51 | 2.98 | 50.00 | 25.74 |
| yard | hawk | 9.5 | 49.43 | 49.43 | 0.00 | 4.90 | -44.53 | 9.71 | 0.73 | 47.71 | 19.91 |
| yard | bat | 8.0 | 25.56 | 24.10 | -1.46 | 5.32 | -20.24 | 8.39 | 0.05 | 40.11 | 15.45 |
| gym | dart | 13.5 | 100.11 | 64.22 | -35.89 | 69.79 | -30.32 | 1.76 | 0.00 | 7.29 | 0.00 |
| gym | glide | 5.0 | 98.22 | 27.52 | -70.70 | 17.73 | -80.49 | 28.69 | 11.24 | 50.00 | 28.42 |
| gym | jet | 9.5 | 75.75 | 75.75 | 0.00 | 33.02 | -42.73 | 1.63 | 0.00 | 6.78 | 0.00 |
| gym | lock | 13.5 | 79.51 | 60.96 | -18.55 | 33.49 | -46.02 | 4.07 | 0.00 | 17.05 | 2.70 |
| gym | squid | 8.0 | 86.14 | 75.51 | -10.63 | 12.03 | -74.11 | 14.23 | 2.96 | 50.00 | 25.75 |
| gym | hawk | 9.5 | 62.77 | 62.77 | 0.00 | 12.47 | -50.30 | 9.55 | 0.69 | 47.88 | 19.93 |
| gym | bat | 5.0 | 44.25 | 39.58 | -4.67 | 9.66 | -34.59 | 8.28 | 0.03 | 40.29 | 15.47 |

#### 強さ別 距離・たわみ一覧（schoolyard）
| preset | 3.5m/s (dist / flex / plastic) | 5.0m/s (dist / flex / plastic) | 6.5m/s (dist / flex / plastic) | 8.0m/s (dist / flex / plastic) | 9.5m/s (dist / flex / plastic) | 11.5m/s (dist / flex / plastic) | 13.5m/s (dist / flex / plastic) | 16.0m/s (dist / flex / plastic) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dart | 51.7m / 0.2° / 0.0° | 54.9m / 0.4° / 0.0° | 56.5m / 0.7° / 0.0° | 58.0m / 1.1° / 0.0° | 59.5m / 1.8° / 0.0° | 61.3m / 2.9° / 0.0° | 62.4m / 4.5° / 0.0° | 57.2m / 7.3° / 0.0° |
| glide | 55.9m / 2.6° / 0.0° | 64.7m / 5.3° / 0.0° | 58.2m / 9.8° / 1.8° | 35.5m / 17.2° / 5.5° | 18.9m / 28.5° / 11.1° | 10.3m / 49.3° / 21.7° | 9.4m / 50.0° / 28.1° | 9.4m / 50.0° / 28.4° |
| jet | 21.4m / 0.2° / 0.0° | 32.5m / 0.4° / 0.0° | 36.2m / 0.6° / 0.0° | 41.5m / 1.1° / 0.0° | 54.1m / 1.6° / 0.0° | 59.9m / 2.7° / 0.0° | 60.3m / 4.2° / 0.0° | 27.6m / 6.8° / 0.0° |
| lock | 42.7m / 0.5° / 0.0° | 48.0m / 0.9° / 0.0° | 51.0m / 1.6° / 0.0° | 54.1m / 2.6° / 0.0° | 57.0m / 4.0° / 0.0° | 59.8m / 6.7° / 0.0° | 60.3m / 10.5° / 0.0° | 22.4m / 17.0° / 2.7° |
| squid | 44.6m / 1.5° / 0.0° | 48.9m / 3.0° / 0.0° | 51.9m / 5.3° / 0.0° | 55.1m / 8.8° / 0.3° | 44.4m / 14.1° / 2.9° | 20.3m / 24.9° / 8.7° | 9.7m / 41.1° / 17.0° | 6.6m / 50.0° / 25.8° |
| hawk | 44.8m / 1.0° / 0.0° | 50.8m / 2.0° / 0.0° | 53.0m / 3.7° / 0.0° | 55.9m / 6.1° / 0.0° | 58.2m / 9.5° / 0.7° | 39.8m / 16.5° / 4.5° | 18.3m / 28.2° / 10.1° | 7.8m / 48.0° / 19.9° |
| bat | 20.5m / 0.9° / 0.0° | 41.0m / 1.8° / 0.0° | 43.4m / 3.2° / 0.0° | 46.8m / 5.3° / 0.0° | 48.3m / 8.2° / 0.0° | 22.9m / 13.9° / 2.4° | 18.9m / 23.3° / 7.1° | 7.0m / 40.4° / 15.5° |

#### 強さ別 距離・たわみ一覧（yard）
| preset | 3.5m/s (dist / flex / plastic) | 5.0m/s (dist / flex / plastic) | 6.5m/s (dist / flex / plastic) | 8.0m/s (dist / flex / plastic) | 9.5m/s (dist / flex / plastic) | 11.5m/s (dist / flex / plastic) | 13.5m/s (dist / flex / plastic) | 16.0m/s (dist / flex / plastic) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dart | 11.5m / 0.2° / 0.0° | 30.2m / 0.4° / 0.0° | 30.6m / 0.7° / 0.0° | 44.2m / 1.1° / 0.0° | 56.7m / 1.8° / 0.0° | 55.7m / 2.9° / 0.0° | 53.0m / 4.5° / 0.0° | 20.2m / 7.3° / 0.0° |
| glide | 9.9m / 3.0° / 0.0° | 41.1m / 5.7° / 0.1° | 55.4m / 10.4° / 2.0° | 27.5m / 17.7° / 5.7° | 11.1m / 28.7° / 11.2° | 5.0m / 49.4° / 21.8° | 5.0m / 50.0° / 28.1° | 5.1m / 50.0° / 28.4° |
| jet | 7.9m / 0.2° / 0.0° | 14.3m / 0.4° / 0.0° | 20.3m / 0.7° / 0.0° | 29.0m / 1.1° / 0.0° | 46.2m / 1.6° / 0.0° | 47.4m / 2.7° / 0.0° | 33.9m / 4.2° / 0.0° | 18.5m / 6.8° / 0.0° |
| lock | 8.8m / 0.5° / 0.0° | 22.7m / 0.9° / 0.0° | 30.8m / 1.6° / 0.0° | 44.8m / 2.7° / 0.0° | 50.1m / 4.1° / 0.0° | 54.1m / 6.8° / 0.0° | 51.2m / 10.6° / 0.0° | 11.6m / 17.1° / 2.7° |
| squid | 15.7m / 1.6° / 0.0° | 31.4m / 3.2° / 0.0° | 104.1m / 5.6° / 0.0° | 137.8m / 9.2° / 0.4° | 121.3m / 14.5° / 3.0° | 14.2m / 24.8° / 8.7° | 5.4m / 40.7° / 16.9° | 3.6m / 50.0° / 25.7° |
| hawk | 8.5m / 1.1° / 0.0° | 25.9m / 2.2° / 0.0° | 29.6m / 3.8° / 0.0° | 46.4m / 6.3° / 0.0° | 49.4m / 9.7° / 0.7° | 36.7m / 16.4° / 4.5° | 12.1m / 27.9° / 10.1° | 4.9m / 47.7° / 19.9° |
| bat | 7.5m / 1.0° / 0.0° | 15.7m / 1.9° / 0.0° | 22.8m / 3.3° / 0.0° | 25.6m / 5.4° / 0.0° | 24.1m / 8.4° / 0.1° | 14.9m / 14.1° / 2.4° | 9.5m / 23.1° / 7.1° | 5.3m / 40.1° / 15.4° |

#### 強さ別 距離・たわみ一覧（gym）
| preset | 3.5m/s (dist / flex / plastic) | 5.0m/s (dist / flex / plastic) | 6.5m/s (dist / flex / plastic) | 8.0m/s (dist / flex / plastic) | 9.5m/s (dist / flex / plastic) | 11.5m/s (dist / flex / plastic) | 13.5m/s (dist / flex / plastic) | 16.0m/s (dist / flex / plastic) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dart | 58.5m / 0.2° / 0.0° | 59.5m / 0.4° / 0.0° | 62.0m / 0.7° / 0.0° | 70.9m / 1.1° / 0.0° | 64.2m / 1.8° / 0.0° | 84.0m / 2.9° / 0.0° | 100.1m / 4.5° / 0.0° | 69.8m / 7.3° / 0.0° |
| glide | 87.0m / 2.8° / 0.0° | 98.2m / 5.4° / 0.0° | 91.5m / 10.0° / 1.9° | 63.5m / 17.4° / 5.6° | 27.5m / 28.7° / 11.2° | 17.0m / 49.5° / 21.8° | 16.8m / 50.0° / 28.1° | 17.7m / 50.0° / 28.4° |
| jet | 25.9m / 0.2° / 0.0° | 42.9m / 0.4° / 0.0° | 46.1m / 0.6° / 0.0° | 52.8m / 1.1° / 0.0° | 75.8m / 1.6° / 0.0° | 69.1m / 2.7° / 0.0° | 74.1m / 4.2° / 0.0° | 33.0m / 6.8° / 0.0° |
| lock | 55.9m / 0.5° / 0.0° | 56.3m / 0.9° / 0.0° | 57.4m / 1.6° / 0.0° | 59.4m / 2.6° / 0.0° | 61.0m / 4.1° / 0.0° | 73.3m / 6.8° / 0.0° | 79.5m / 10.5° / 0.0° | 33.5m / 17.1° / 2.7° |
| squid | 72.9m / 1.6° / 0.0° | 80.5m / 3.0° / 0.0° | 84.1m / 5.4° / 0.0° | 86.1m / 9.0° / 0.4° | 75.5m / 14.2° / 3.0° | 29.4m / 24.9° / 8.7° | 15.4m / 41.0° / 17.0° | 12.0m / 50.0° / 25.8° |
| hawk | 57.6m / 1.1° / 0.0° | 57.1m / 2.1° / 0.0° | 58.1m / 3.7° / 0.0° | 59.2m / 6.1° / 0.0° | 62.8m / 9.6° / 0.7° | 53.0m / 16.4° / 4.5° | 24.9m / 28.1° / 10.1° | 12.5m / 47.9° / 19.9° |
| bat | 22.1m / 0.9° / 0.0° | 44.3m / 1.8° / 0.0° | 40.2m / 3.3° / 0.0° | 36.3m / 5.3° / 0.0° | 39.6m / 8.3° / 0.0° | 29.4m / 14.0° / 2.4° | 24.7m / 23.3° / 7.1° | 9.7m / 40.3° / 15.5° |

### 投擲条件スイープ測定条件
- charges (powerLevel 1..5): 0.2, 0.4, 0.6, 0.8, 1 (speed_ms: 3.5, 5, 6.5, 8, 9.5)
- elevations: 0.0deg (0.0000 rad), 8.6deg (0.1500 rad), 20.0deg (0.3491 rad), 35.0deg (0.6109 rad), 55.0deg (0.9599 rad)
- yaw_rad: 0
- total_stage_conditions: 75 (3 stages × 25 conditions)
- total_flights: 525
- unique_distance_1st_presets (6): glide, dart, squid, hawk, lock, jet

### 機体ごとの1位回数（条件 × ステージ 全75組合せ）
| preset | dist_1st_total | dist_1st_schoolyard | dist_1st_yard | dist_1st_gym | score_1st_total | score_1st_schoolyard | score_1st_yard | score_1st_gym | time_1st_total | time_1st_schoolyard | time_1st_yard | time_1st_gym |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| dart | 10 | 8 | 1 | 1 | 10 | 8 | 1 | 1 | 12 | 9 | 1 | 2 |
| glide | 23 | 8 | 5 | 10 | 23 | 8 | 5 | 10 | 22 | 7 | 7 | 8 |
| jet | 1 | 0 | 0 | 1 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 0 |
| lock | 10 | 0 | 8 | 2 | 10 | 0 | 8 | 2 | 6 | 0 | 4 | 2 |
| squid | 30 | 8 | 11 | 11 | 30 | 8 | 11 | 11 | 35 | 9 | 13 | 13 |
| hawk | 1 | 1 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| bat | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

### 条件 × ステージ 1位・2位表
| stage | charge | elevation | dist_1st | dist_1st_m | dist_2nd | dist_2nd_m | score_1st | score_1st_val | time_1st | time_1st_s |
| --- | ---: | ---: | --- | ---: | --- | ---: | --- | ---: | --- | ---: |
| schoolyard | 0.2 | 0.0deg | glide | 58.37 | dart | 52.62 | glide | 635 | glide | 12.29 |
| schoolyard | 0.2 | 8.6deg | glide | 55.87 | dart | 51.66 | glide | 610 | glide | 11.78 |
| schoolyard | 0.2 | 20.0deg | dart | 46.75 | glide | 46.31 | dart | 520 | dart | 10.04 |
| schoolyard | 0.2 | 35.0deg | squid | 36.00 | lock | 19.68 | squid | 413 | squid | 8.35 |
| schoolyard | 0.2 | 55.0deg | squid | 8.54 | lock | 7.83 | squid | 139 | squid | 2.62 |
| schoolyard | 0.4 | 0.0deg | glide | 66.44 | dart | 55.53 | glide | 715 | glide | 13.94 |
| schoolyard | 0.4 | 8.6deg | glide | 64.69 | dart | 54.88 | glide | 699 | glide | 13.66 |
| schoolyard | 0.4 | 20.0deg | glide | 55.45 | dart | 51.80 | glide | 608 | glide | 11.64 |
| schoolyard | 0.4 | 35.0deg | squid | 36.80 | lock | 23.53 | squid | 423 | squid | 8.51 |
| schoolyard | 0.4 | 55.0deg | squid | 7.56 | lock | 7.44 | squid | 132 | squid | 2.76 |
| schoolyard | 0.6 | 0.0deg | glide | 62.36 | dart | 57.06 | glide | 676 | dart | 13.26 |
| schoolyard | 0.6 | 8.6deg | glide | 58.24 | dart | 56.52 | glide | 637 | dart | 13.04 |
| schoolyard | 0.6 | 20.0deg | dart | 51.78 | squid | 48.25 | dart | 574 | dart | 11.17 |
| schoolyard | 0.6 | 35.0deg | squid | 25.96 | lock | 19.29 | squid | 318 | squid | 5.99 |
| schoolyard | 0.6 | 55.0deg | hawk | 6.42 | squid | 6.13 | hawk | 124 | squid | 2.98 |
| schoolyard | 0.8 | 0.0deg | dart | 58.34 | jet | 58.20 | dart | 636 | dart | 13.88 |
| schoolyard | 0.8 | 8.6deg | dart | 58.05 | hawk | 55.94 | dart | 636 | dart | 13.72 |
| schoolyard | 0.8 | 20.0deg | dart | 52.46 | squid | 49.92 | dart | 584 | squid | 11.31 |
| schoolyard | 0.8 | 35.0deg | squid | 23.38 | lock | 18.52 | squid | 295 | squid | 5.50 |
| schoolyard | 0.8 | 55.0deg | glide | 18.68 | hawk | 7.15 | glide | 248 | glide | 5.69 |
| schoolyard | 1.0 | 0.0deg | dart | 59.36 | jet | 59.00 | dart | 646 | dart | 14.30 |
| schoolyard | 1.0 | 8.6deg | dart | 59.48 | hawk | 58.24 | dart | 652 | dart | 14.44 |
| schoolyard | 1.0 | 20.0deg | dart | 56.18 | lock | 53.51 | dart | 623 | dart | 12.32 |
| schoolyard | 1.0 | 35.0deg | squid | 26.96 | lock | 20.57 | squid | 332 | squid | 6.75 |
| schoolyard | 1.0 | 55.0deg | squid | 15.13 | glide | 12.67 | squid | 215 | glide | 5.89 |
| yard | 0.2 | 0.0deg | dart | 18.30 | glide | 16.31 | dart | 198 | dart | 3.89 |
| yard | 0.2 | 8.6deg | squid | 15.67 | dart | 11.49 | squid | 172 | squid | 3.55 |
| yard | 0.2 | 20.0deg | squid | 13.70 | dart | 8.29 | squid | 153 | squid | 3.23 |
| yard | 0.2 | 35.0deg | lock | 5.57 | squid | 5.20 | lock | 72 | lock | 1.52 |
| yard | 0.2 | 55.0deg | lock | 2.06 | squid | 1.42 | lock | 38 | glide | 1.46 |
| yard | 0.4 | 0.0deg | glide | 41.63 | squid | 30.90 | glide | 431 | glide | 8.48 |
| yard | 0.4 | 8.6deg | glide | 41.09 | squid | 31.41 | glide | 427 | glide | 8.44 |
| yard | 0.4 | 20.0deg | squid | 26.69 | glide | 20.85 | squid | 285 | squid | 5.98 |
| yard | 0.4 | 35.0deg | lock | 8.55 | squid | 8.12 | lock | 105 | squid | 1.97 |
| yard | 0.4 | 55.0deg | lock | 3.13 | glide | 2.29 | lock | 51 | glide | 1.70 |
| yard | 0.6 | 0.0deg | glide | 92.81 | squid | 90.15 | glide | 1274 | squid | 21.90 |
| yard | 0.6 | 8.6deg | squid | 104.09 | glide | 55.39 | squid | 1385 | squid | 23.70 |
| yard | 0.6 | 20.0deg | squid | 46.46 | lock | 25.57 | squid | 486 | squid | 10.24 |
| yard | 0.6 | 35.0deg | lock | 10.98 | bat | 9.44 | lock | 132 | lock | 2.35 |
| yard | 0.6 | 55.0deg | lock | 3.52 | glide | 3.51 | lock | 59 | glide | 1.98 |
| yard | 0.8 | 0.0deg | squid | 134.93 | hawk | 46.08 | squid | 1711 | squid | 26.67 |
| yard | 0.8 | 8.6deg | squid | 137.84 | hawk | 46.39 | squid | 1741 | squid | 27.16 |
| yard | 0.8 | 20.0deg | squid | 132.40 | lock | 32.97 | squid | 1683 | squid | 26.52 |
| yard | 0.8 | 35.0deg | lock | 13.62 | bat | 11.97 | lock | 163 | lock | 2.76 |
| yard | 0.8 | 55.0deg | glide | 5.07 | hawk | 4.47 | glide | 76 | glide | 2.32 |
| yard | 1.0 | 0.0deg | squid | 121.56 | dart | 55.71 | squid | 1572 | squid | 24.14 |
| yard | 1.0 | 8.6deg | squid | 121.29 | dart | 56.72 | squid | 1570 | squid | 24.12 |
| yard | 1.0 | 20.0deg | squid | 107.38 | lock | 45.93 | squid | 1426 | squid | 22.02 |
| yard | 1.0 | 35.0deg | lock | 18.02 | bat | 16.57 | lock | 361 | lock | 3.35 |
| yard | 1.0 | 55.0deg | glide | 6.39 | hawk | 5.61 | glide | 88 | glide | 3.28 |
| gym | 0.2 | 0.0deg | glide | 93.10 | squid | 76.08 | glide | 999 | glide | 18.85 |
| gym | 0.2 | 8.6deg | glide | 86.98 | squid | 72.90 | glide | 938 | glide | 17.93 |
| gym | 0.2 | 20.0deg | glide | 65.78 | squid | 64.88 | glide | 726 | squid | 15.19 |
| gym | 0.2 | 35.0deg | squid | 48.75 | lock | 35.07 | squid | 557 | squid | 11.40 |
| gym | 0.2 | 55.0deg | lock | 11.40 | dart | 6.63 | lock | 184 | lock | 3.09 |
| gym | 0.4 | 0.0deg | glide | 100.24 | squid | 82.66 | glide | 1070 | glide | 19.87 |
| gym | 0.4 | 8.6deg | glide | 98.22 | squid | 80.46 | glide | 1051 | glide | 19.69 |
| gym | 0.4 | 20.0deg | glide | 86.81 | squid | 75.30 | glide | 938 | glide | 17.92 |
| gym | 0.4 | 35.0deg | squid | 55.23 | lock | 42.32 | squid | 624 | squid | 13.13 |
| gym | 0.4 | 55.0deg | squid | 21.00 | lock | 11.23 | squid | 283 | squid | 5.49 |
| gym | 0.6 | 0.0deg | glide | 95.50 | squid | 86.12 | glide | 1024 | glide | 18.69 |
| gym | 0.6 | 8.6deg | glide | 91.54 | squid | 84.10 | glide | 986 | squid | 18.19 |
| gym | 0.6 | 20.0deg | squid | 78.22 | glide | 69.87 | squid | 855 | squid | 17.42 |
| gym | 0.6 | 35.0deg | squid | 46.73 | lock | 36.20 | squid | 542 | squid | 10.80 |
| gym | 0.6 | 55.0deg | lock | 10.05 | dart | 5.70 | lock | 327 | lock | 3.42 |
| gym | 0.8 | 0.0deg | squid | 87.68 | dart | 68.04 | squid | 947 | squid | 18.53 |
| gym | 0.8 | 8.6deg | squid | 86.14 | dart | 70.94 | squid | 934 | squid | 18.44 |
| gym | 0.8 | 20.0deg | squid | 78.99 | dart | 60.89 | squid | 1015 | squid | 17.47 |
| gym | 0.8 | 35.0deg | squid | 41.18 | lock | 32.89 | squid | 639 | squid | 9.50 |
| gym | 0.8 | 55.0deg | glide | 28.05 | lock | 10.24 | glide | 508 | glide | 7.99 |
| gym | 1.0 | 0.0deg | dart | 86.61 | squid | 77.45 | dart | 936 | dart | 19.71 |
| gym | 1.0 | 8.6deg | jet | 75.75 | squid | 75.51 | jet | 829 | dart | 16.53 |
| gym | 1.0 | 20.0deg | squid | 69.07 | dart | 62.60 | squid | 917 | squid | 15.59 |
| gym | 1.0 | 35.0deg | squid | 39.18 | lock | 33.58 | squid | 620 | squid | 9.66 |
| gym | 1.0 | 55.0deg | glide | 18.69 | lock | 10.57 | glide | 413 | glide | 7.59 |

### 拡張条件スイープ（風・投擲向き yaw・空間制約：全35条件）
- total_conditions: 35
- total_flights: 245
- unique_distance_1st_presets (6): glide, dart, jet, squid, hawk, bat

#### 機体ごとの1位回数（拡張条件スイープ）
| preset | dist_1st | score_1st | time_1st |
| --- | ---: | ---: | ---: |
| dart | 18 | 19 | 18 |
| glide | 6 | 6 | 5 |
| jet | 2 | 2 | 1 |
| lock | 0 | 0 | 0 |
| squid | 4 | 3 | 7 |
| hawk | 1 | 1 | 0 |
| bat | 4 | 4 | 4 |

#### 拡張条件ごとの1位・2位表
| scenario | axis | charge | elevation | yaw_rad | dist_1st | dist_1st_m | dist_2nd | dist_2nd_m | score_1st | score_1st_val | time_1st | time_1st_s |
| --- | --- | ---: | ---: | ---: | --- | ---: | --- | ---: | --- | ---: | --- | ---: |
| wind_calm | wind | 0.2 | 8.6deg | 0.00 | glide | 49.36 | dart | 48.26 | glide | 545 | glide | 11.16 |
| wind_calm | wind | 0.4 | 8.6deg | 0.00 | glide | 53.28 | dart | 51.80 | glide | 586 | glide | 12.02 |
| wind_calm | wind | 0.6 | 8.6deg | 0.00 | dart | 54.23 | glide | 49.97 | dart | 598 | dart | 12.45 |
| wind_calm | wind | 0.8 | 8.6deg | 0.00 | dart | 57.18 | hawk | 52.26 | dart | 629 | dart | 12.96 |
| wind_calm | wind | 1.0 | 8.6deg | 0.00 | dart | 60.68 | jet | 57.02 | dart | 666 | dart | 13.55 |
| wind_head | wind | 0.6 | 0.0deg | 0.00 | dart | 49.65 | jet | 49.24 | dart | 557 | dart | 16.86 |
| wind_head | wind | 0.8 | 0.0deg | 0.00 | dart | 50.38 | jet | 50.08 | dart | 564 | dart | 16.74 |
| wind_head | wind | 1.0 | 0.0deg | 0.00 | dart | 49.86 | jet | 46.08 | dart | 556 | dart | 15.81 |
| wind_head | wind | 0.6 | 8.6deg | 0.00 | dart | 50.17 | hawk | 46.18 | dart | 565 | dart | 17.44 |
| wind_head | wind | 0.8 | 8.6deg | 0.00 | dart | 52.26 | jet | 50.87 | dart | 588 | dart | 18.23 |
| wind_head | wind | 1.0 | 8.6deg | 0.00 | jet | 54.29 | dart | 53.16 | jet | 603 | dart | 18.22 |
| wind_tail | wind | 0.4 | 8.6deg | 0.00 | dart | 56.40 | glide | 55.00 | dart | 615 | dart | 10.69 |
| wind_tail | wind | 0.6 | 8.6deg | 0.00 | dart | 60.33 | glide | 52.01 | dart | 656 | dart | 11.31 |
| wind_tail | wind | 0.8 | 8.6deg | 0.00 | dart | 63.93 | hawk | 54.97 | dart | 693 | dart | 11.82 |
| wind_tail | wind | 0.4 | 20.0deg | 0.00 | squid | 44.61 | dart | 42.48 | squid | 499 | squid | 9.05 |
| wind_tail | wind | 0.6 | 20.0deg | 0.00 | dart | 45.88 | squid | 45.23 | dart | 513 | squid | 9.11 |
| wind_tail | wind | 0.8 | 20.0deg | 0.00 | dart | 47.56 | squid | 45.35 | dart | 532 | squid | 9.02 |
| wind_cross | wind | 0.4 | 8.6deg | 0.00 | glide | 53.09 | dart | 46.00 | glide | 583 | glide | 11.65 |
| wind_cross | wind | 0.6 | 8.6deg | 0.00 | glide | 50.28 | dart | 47.92 | glide | 558 | dart | 11.95 |
| wind_cross | wind | 0.8 | 8.6deg | 0.00 | dart | 55.44 | hawk | 51.16 | dart | 612 | dart | 12.57 |
| wind_cross | wind | 1.0 | 8.6deg | 0.00 | dart | 64.08 | hawk | 57.87 | dart | 699 | dart | 13.40 |
| yard_yaw | yaw | 0.6 | 8.6deg | -0.30 | dart | 71.96 | squid | 65.29 | dart | 912 | dart | 15.29 |
| yard_yaw | yaw | 0.6 | 8.6deg | 0.30 | glide | 34.15 | squid | 32.93 | glide | 360 | squid | 7.24 |
| yard_yaw | yaw | 0.8 | 8.6deg | -0.30 | dart | 79.45 | squid | 70.44 | dart | 993 | dart | 16.41 |
| yard_yaw | yaw | 0.8 | 8.6deg | 0.30 | squid | 45.88 | dart | 31.62 | dart | 491 | squid | 9.94 |
| yard_yaw | yaw | 0.6 | 20.0deg | 0.30 | squid | 29.28 | lock | 22.71 | squid | 314 | squid | 6.54 |
| yard_yaw | yaw | 0.8 | 20.0deg | 0.30 | squid | 38.01 | lock | 27.94 | squid | 405 | squid | 8.37 |
| space_corridor | space | 0.4 | 8.6deg | 0.00 | glide | 52.26 | hawk | 46.96 | glide | 575 | glide | 11.78 |
| space_corridor | space | 0.6 | 8.6deg | 0.00 | hawk | 49.00 | glide | 48.59 | hawk | 545 | glide | 10.92 |
| space_corridor | space | 0.8 | 8.6deg | 0.00 | dart | 56.99 | hawk | 52.29 | dart | 627 | dart | 12.83 |
| space_corridor | space | 1.0 | 8.6deg | 0.00 | jet | 56.99 | lock | 44.92 | jet | 626 | jet | 10.07 |
| space_blocker | space | 0.4 | 8.6deg | 0.00 | bat | 35.59 | squid | 21.80 | bat | 408 | bat | 7.95 |
| space_blocker | space | 0.6 | 8.6deg | 0.00 | bat | 36.54 | squid | 21.95 | bat | 419 | bat | 8.23 |
| space_blocker | space | 0.8 | 8.6deg | 0.00 | bat | 40.57 | squid | 22.06 | bat | 460 | bat | 8.96 |
| space_blocker | space | 0.6 | 8.6deg | 0.18 | bat | 35.56 | jet | 21.56 | bat | 409 | bat | 8.31 |

### 全条件合算 機体ごとの1位回数（全110条件）
- unique_distance_1st_presets (7): glide, dart, squid, hawk, lock, jet, bat
- unique_flight_time_1st_presets (6): glide, dart, squid, lock, jet, bat
| preset | dist_1st_total | score_1st_total | time_1st_total |
| --- | ---: | ---: | ---: |
| dart | 28 | 29 | 30 |
| glide | 29 | 29 | 27 |
| jet | 3 | 3 | 1 |
| lock | 10 | 10 | 6 |
| squid | 34 | 33 | 42 |
| hawk | 2 | 2 | 0 |
| bat | 4 | 4 | 4 |

### スイープ詳細（schoolyard）
| charge | elevation | preset | distance_m | flight_time_s | score | thermal_combo | max_flex_deg | plastic_flex_deg | max_twist_deg | end_reason |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 0.2 | 0.0deg | dart | 52.62 | 11.55 | 577 | 0 | 0.19 | 0.00 | 0.00 | ground |
| 0.2 | 0.0deg | glide | 58.37 | 12.29 | 635 | 0 | 2.54 | 0.00 | 0.03 | ground |
| 0.2 | 0.0deg | jet | 24.22 | 3.84 | 293 | 0 | 0.18 | 0.00 | 0.28 | ground |
| 0.2 | 0.0deg | lock | 43.85 | 8.86 | 490 | 0 | 0.43 | 0.00 | 0.03 | ground |
| 0.2 | 0.0deg | squid | 45.08 | 10.13 | 502 | 0 | 1.44 | 0.00 | 0.00 | ground |
| 0.2 | 0.0deg | hawk | 46.55 | 9.46 | 517 | 0 | 1.00 | 0.00 | 0.05 | ground |
| 0.2 | 0.0deg | bat | 25.12 | 4.29 | 302 | 0 | 0.88 | 0.00 | 0.28 | ground |
| 0.2 | 8.6deg | dart | 51.66 | 11.35 | 568 | 0 | 0.20 | 0.00 | 0.01 | ground |
| 0.2 | 8.6deg | glide | 55.87 | 11.78 | 610 | 0 | 2.63 | 0.00 | 0.15 | ground |
| 0.2 | 8.6deg | jet | 21.40 | 3.53 | 265 | 0 | 0.18 | 0.00 | 0.33 | ground |
| 0.2 | 8.6deg | lock | 42.70 | 8.64 | 478 | 0 | 0.45 | 0.00 | 0.06 | ground |
| 0.2 | 8.6deg | squid | 44.60 | 10.09 | 497 | 0 | 1.49 | 0.00 | 0.00 | ground |
| 0.2 | 8.6deg | hawk | 44.84 | 9.11 | 500 | 0 | 1.04 | 0.00 | 0.11 | ground |
| 0.2 | 8.6deg | bat | 20.50 | 3.60 | 256 | 0 | 0.91 | 0.00 | 0.52 | ground |
| 0.2 | 20.0deg | dart | 46.75 | 10.04 | 520 | 0 | 0.21 | 0.00 | 0.09 | ground |
| 0.2 | 20.0deg | glide | 46.31 | 9.66 | 515 | 0 | 2.76 | 0.00 | 0.46 | ground |
| 0.2 | 20.0deg | jet | 17.23 | 3.10 | 224 | 0 | 0.19 | 0.00 | 0.41 | ground |
| 0.2 | 20.0deg | lock | 38.56 | 7.77 | 438 | 0 | 0.48 | 0.00 | 0.13 | ground |
| 0.2 | 20.0deg | squid | 43.04 | 9.86 | 482 | 0 | 1.56 | 0.00 | 0.02 | ground |
| 0.2 | 20.0deg | hawk | 37.49 | 7.50 | 427 | 0 | 1.10 | 0.00 | 0.24 | ground |
| 0.2 | 20.0deg | bat | 16.21 | 3.09 | 214 | 0 | 0.96 | 0.00 | 0.72 | ground |
| 0.2 | 35.0deg | dart | 13.77 | 2.83 | 191 | 0 | 0.22 | 0.00 | 0.40 | ground |
| 0.2 | 35.0deg | glide | 10.60 | 2.58 | 159 | 0 | 2.92 | 0.00 | 1.80 | ground |
| 0.2 | 35.0deg | jet | 10.59 | 2.41 | 159 | 0 | 0.21 | 0.00 | 0.53 | ground |
| 0.2 | 35.0deg | lock | 19.68 | 3.70 | 250 | 0 | 0.51 | 0.00 | 0.30 | ground |
| 0.2 | 35.0deg | squid | 36.00 | 8.35 | 413 | 0 | 1.66 | 0.00 | 0.27 | ground |
| 0.2 | 35.0deg | hawk | 14.24 | 2.95 | 195 | 0 | 1.17 | 0.00 | 0.59 | ground |
| 0.2 | 35.0deg | bat | 11.30 | 2.66 | 166 | 0 | 1.02 | 0.00 | 0.93 | ground |
| 0.2 | 55.0deg | dart | 3.97 | 2.21 | 94 | 0 | 0.23 | 0.00 | 0.58 | ground |
| 0.2 | 55.0deg | glide | 2.33 | 2.34 | 77 | 0 | 3.12 | 0.00 | 2.12 | ground |
| 0.2 | 55.0deg | jet | 2.95 | 2.14 | 83 | 0 | 0.22 | 0.00 | 0.60 | ground |
| 0.2 | 55.0deg | lock | 7.83 | 2.38 | 132 | 0 | 0.54 | 0.00 | 0.65 | ground |
| 0.2 | 55.0deg | squid | 8.54 | 2.62 | 139 | 0 | 1.76 | 0.00 | 0.85 | ground |
| 0.2 | 55.0deg | hawk | 3.55 | 2.34 | 89 | 0 | 1.24 | 0.00 | 0.94 | ground |
| 0.2 | 55.0deg | bat | 3.00 | 2.22 | 84 | 0 | 1.09 | 0.00 | 1.15 | ground |
| 0.4 | 0.0deg | dart | 55.53 | 12.55 | 606 | 0 | 0.37 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | glide | 66.44 | 13.94 | 715 | 0 | 5.10 | 0.00 | 0.14 | ground |
| 0.4 | 0.0deg | jet | 53.41 | 10.00 | 585 | 0 | 0.35 | 0.00 | 0.04 | ground |
| 0.4 | 0.0deg | lock | 48.51 | 9.78 | 536 | 0 | 0.86 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | squid | 49.43 | 11.04 | 545 | 0 | 2.87 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | hawk | 51.71 | 10.57 | 568 | 0 | 1.99 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | bat | 43.61 | 8.45 | 487 | 0 | 1.74 | 0.00 | 0.03 | ground |
| 0.4 | 8.6deg | dart | 54.88 | 12.38 | 601 | 0 | 0.39 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | glide | 64.69 | 13.66 | 699 | 0 | 5.26 | 0.00 | 0.16 | ground |
| 0.4 | 8.6deg | jet | 32.53 | 5.22 | 377 | 0 | 0.36 | 0.00 | 0.20 | ground |
| 0.4 | 8.6deg | lock | 48.01 | 9.75 | 532 | 0 | 0.89 | 0.00 | 0.01 | ground |
| 0.4 | 8.6deg | squid | 48.85 | 11.00 | 541 | 0 | 2.96 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | hawk | 50.79 | 10.42 | 560 | 0 | 2.05 | 0.00 | 0.03 | ground |
| 0.4 | 8.6deg | bat | 40.99 | 7.79 | 462 | 0 | 1.80 | 0.00 | 0.13 | ground |
| 0.4 | 20.0deg | dart | 51.80 | 11.35 | 572 | 0 | 0.40 | 0.00 | 0.07 | ground |
| 0.4 | 20.0deg | glide | 55.45 | 11.64 | 608 | 0 | 5.48 | 0.01 | 0.38 | ground |
| 0.4 | 20.0deg | jet | 22.19 | 3.78 | 275 | 0 | 0.38 | 0.00 | 0.37 | ground |
| 0.4 | 20.0deg | lock | 44.61 | 9.04 | 500 | 0 | 0.93 | 0.00 | 0.09 | ground |
| 0.4 | 20.0deg | squid | 46.90 | 10.71 | 523 | 0 | 3.08 | 0.00 | 0.02 | ground |
| 0.4 | 20.0deg | hawk | 45.31 | 9.17 | 507 | 0 | 2.14 | 0.00 | 0.18 | ground |
| 0.4 | 20.0deg | bat | 20.91 | 3.78 | 263 | 0 | 1.88 | 0.00 | 0.60 | ground |
| 0.4 | 35.0deg | dart | 14.86 | 3.08 | 204 | 0 | 0.42 | 0.00 | 0.41 | ground |
| 0.4 | 35.0deg | glide | 10.46 | 2.72 | 160 | 0 | 5.76 | 0.06 | 1.95 | ground |
| 0.4 | 35.0deg | jet | 13.10 | 2.80 | 186 | 0 | 0.40 | 0.00 | 0.52 | ground |
| 0.4 | 35.0deg | lock | 23.53 | 4.38 | 291 | 0 | 0.98 | 0.00 | 0.29 | ground |
| 0.4 | 35.0deg | squid | 36.80 | 8.51 | 423 | 0 | 3.24 | 0.00 | 0.33 | ground |
| 0.4 | 35.0deg | hawk | 16.15 | 3.30 | 217 | 0 | 2.26 | 0.00 | 0.57 | ground |
| 0.4 | 35.0deg | bat | 13.21 | 2.97 | 187 | 0 | 1.98 | 0.00 | 0.92 | ground |
| 0.4 | 55.0deg | dart | 3.52 | 2.42 | 92 | 0 | 0.45 | 0.00 | 0.61 | ground |
| 0.4 | 55.0deg | glide | 3.71 | 2.55 | 94 | 0 | 6.10 | 0.16 | 2.21 | ground |
| 0.4 | 55.0deg | jet | 3.10 | 2.35 | 88 | 0 | 0.42 | 0.00 | 0.63 | ground |
| 0.4 | 55.0deg | lock | 7.44 | 2.54 | 131 | 0 | 1.03 | 0.00 | 0.69 | ground |
| 0.4 | 55.0deg | squid | 7.56 | 2.76 | 132 | 0 | 3.42 | 0.00 | 0.93 | ground |
| 0.4 | 55.0deg | hawk | 4.38 | 2.56 | 100 | 0 | 2.38 | 0.00 | 0.95 | ground |
| 0.4 | 55.0deg | bat | 2.94 | 2.43 | 86 | 0 | 2.09 | 0.00 | 1.19 | ground |
| 0.6 | 0.0deg | dart | 57.06 | 13.26 | 622 | 0 | 0.67 | 0.00 | 0.05 | ground |
| 0.6 | 0.0deg | glide | 62.36 | 12.96 | 676 | 0 | 9.46 | 1.62 | 0.86 | ground |
| 0.6 | 0.0deg | jet | 56.47 | 10.94 | 616 | 0 | 0.62 | 0.00 | 0.05 | ground |
| 0.6 | 0.0deg | lock | 51.81 | 10.49 | 570 | 0 | 1.54 | 0.00 | 0.07 | ground |
| 0.6 | 0.0deg | squid | 52.76 | 11.77 | 580 | 0 | 5.18 | 0.00 | 0.14 | ground |
| 0.6 | 0.0deg | hawk | 54.63 | 11.33 | 598 | 0 | 3.57 | 0.00 | 0.10 | ground |
| 0.6 | 0.0deg | bat | 45.93 | 9.00 | 511 | 0 | 3.12 | 0.00 | 0.11 | ground |
| 0.6 | 8.6deg | dart | 56.52 | 13.04 | 619 | 0 | 0.69 | 0.00 | 0.05 | ground |
| 0.6 | 8.6deg | glide | 58.24 | 12.15 | 637 | 0 | 9.75 | 1.77 | 0.91 | ground |
| 0.6 | 8.6deg | jet | 36.16 | 5.79 | 415 | 0 | 0.64 | 0.00 | 0.19 | ground |
| 0.6 | 8.6deg | lock | 51.01 | 10.39 | 564 | 0 | 1.58 | 0.00 | 0.07 | ground |
| 0.6 | 8.6deg | squid | 51.92 | 11.70 | 574 | 0 | 5.32 | 0.00 | 0.13 | ground |
| 0.6 | 8.6deg | hawk | 53.05 | 10.93 | 585 | 0 | 3.67 | 0.00 | 0.09 | ground |
| 0.6 | 8.6deg | bat | 43.37 | 8.22 | 487 | 0 | 3.21 | 0.00 | 0.14 | ground |
| 0.6 | 20.0deg | dart | 51.78 | 11.17 | 574 | 0 | 0.71 | 0.00 | 0.11 | ground |
| 0.6 | 20.0deg | glide | 26.17 | 4.78 | 318 | 0 | 10.15 | 1.97 | 1.03 | ground |
| 0.6 | 20.0deg | jet | 24.02 | 4.09 | 296 | 0 | 0.66 | 0.00 | 0.39 | ground |
| 0.6 | 20.0deg | lock | 46.05 | 9.27 | 517 | 0 | 1.64 | 0.00 | 0.13 | ground |
| 0.6 | 20.0deg | squid | 48.25 | 11.00 | 539 | 0 | 5.51 | 0.00 | 0.14 | ground |
| 0.6 | 20.0deg | hawk | 42.52 | 8.44 | 482 | 0 | 3.81 | 0.00 | 0.26 | ground |
| 0.6 | 20.0deg | bat | 21.59 | 3.94 | 272 | 0 | 3.33 | 0.00 | 0.67 | ground |
| 0.6 | 35.0deg | dart | 12.85 | 2.98 | 187 | 0 | 0.75 | 0.00 | 0.50 | ground |
| 0.6 | 35.0deg | glide | 6.63 | 2.69 | 125 | 0 | 10.66 | 2.22 | 2.71 | ground |
| 0.6 | 35.0deg | jet | 13.19 | 2.92 | 190 | 0 | 0.70 | 0.00 | 0.56 | ground |
| 0.6 | 35.0deg | lock | 19.29 | 3.79 | 251 | 0 | 1.72 | 0.00 | 0.38 | ground |
| 0.6 | 35.0deg | squid | 25.96 | 5.99 | 318 | 0 | 5.76 | 0.00 | 0.62 | ground |
| 0.6 | 35.0deg | hawk | 11.20 | 2.88 | 171 | 0 | 3.98 | 0.00 | 0.85 | ground |
| 0.6 | 35.0deg | bat | 12.85 | 3.07 | 187 | 0 | 3.48 | 0.00 | 1.01 | ground |
| 0.6 | 55.0deg | dart | 2.21 | 2.65 | 82 | 0 | 0.78 | 0.00 | 0.63 | ground |
| 0.6 | 55.0deg | glide | 4.73 | 2.85 | 107 | 0 | 11.25 | 2.52 | 2.69 | ground |
| 0.6 | 55.0deg | jet | 2.20 | 2.59 | 82 | 0 | 0.73 | 0.00 | 0.65 | ground |
| 0.6 | 55.0deg | lock | 5.86 | 2.70 | 119 | 0 | 1.80 | 0.00 | 0.75 | ground |
| 0.6 | 55.0deg | squid | 6.13 | 2.98 | 121 | 0 | 6.05 | 0.00 | 1.00 | ground |
| 0.6 | 55.0deg | hawk | 6.42 | 2.83 | 124 | 0 | 4.18 | 0.00 | 0.94 | ground |
| 0.6 | 55.0deg | bat | 2.53 | 2.68 | 85 | 0 | 3.65 | 0.00 | 1.22 | ground |
| 0.8 | 0.0deg | dart | 58.34 | 13.88 | 636 | 0 | 1.10 | 0.00 | 0.19 | ground |
| 0.8 | 0.0deg | glide | 37.16 | 7.97 | 424 | 0 | 16.72 | 5.25 | 2.46 | ground |
| 0.8 | 0.0deg | jet | 58.20 | 11.65 | 633 | 0 | 1.02 | 0.00 | 0.17 | ground |
| 0.8 | 0.0deg | lock | 54.69 | 11.12 | 599 | 0 | 2.54 | 0.00 | 0.27 | ground |
| 0.8 | 0.0deg | squid | 55.88 | 12.39 | 613 | 0 | 8.63 | 0.26 | 0.73 | ground |
| 0.8 | 0.0deg | hawk | 57.03 | 11.99 | 623 | 0 | 5.92 | 0.00 | 0.38 | ground |
| 0.8 | 0.0deg | bat | 47.56 | 9.45 | 527 | 0 | 5.17 | 0.00 | 0.42 | ground |
| 0.8 | 8.6deg | dart | 58.05 | 13.72 | 636 | 0 | 1.13 | 0.00 | 0.19 | ground |
| 0.8 | 8.6deg | glide | 35.51 | 7.81 | 410 | 0 | 17.23 | 5.50 | 2.54 | ground |
| 0.8 | 8.6deg | jet | 41.51 | 6.55 | 470 | 0 | 1.05 | 0.00 | 0.18 | ground |
| 0.8 | 8.6deg | lock | 54.13 | 11.07 | 597 | 0 | 2.61 | 0.00 | 0.27 | ground |
| 0.8 | 8.6deg | squid | 55.08 | 12.34 | 607 | 0 | 8.85 | 0.32 | 0.77 | ground |
| 0.8 | 8.6deg | hawk | 55.94 | 11.68 | 615 | 0 | 6.07 | 0.00 | 0.38 | ground |
| 0.8 | 8.6deg | bat | 46.77 | 9.13 | 522 | 0 | 5.30 | 0.00 | 0.41 | ground |
| 0.8 | 20.0deg | dart | 52.46 | 11.11 | 584 | 0 | 1.17 | 0.00 | 0.18 | ground |
| 0.8 | 20.0deg | glide | 31.93 | 7.33 | 376 | 0 | 17.91 | 5.83 | 2.65 | ground |
| 0.8 | 20.0deg | jet | 26.68 | 4.44 | 325 | 0 | 1.09 | 0.00 | 0.40 | ground |
| 0.8 | 20.0deg | lock | 49.06 | 9.82 | 549 | 0 | 2.70 | 0.00 | 0.26 | ground |
| 0.8 | 20.0deg | squid | 49.92 | 11.31 | 558 | 0 | 9.15 | 0.42 | 0.82 | ground |
| 0.8 | 20.0deg | hawk | 44.22 | 8.66 | 501 | 0 | 6.27 | 0.00 | 0.40 | ground |
| 0.8 | 20.0deg | bat | 24.50 | 4.34 | 303 | 0 | 5.48 | 0.00 | 0.66 | ground |
| 0.8 | 35.0deg | dart | 12.96 | 3.10 | 191 | 0 | 1.22 | 0.00 | 0.55 | ground |
| 0.8 | 35.0deg | glide | 17.48 | 4.72 | 234 | 0 | 18.77 | 6.25 | 2.80 | ground |
| 0.8 | 35.0deg | jet | 14.38 | 3.12 | 206 | 0 | 1.13 | 0.00 | 0.59 | ground |
| 0.8 | 35.0deg | lock | 18.52 | 3.71 | 247 | 0 | 2.81 | 0.00 | 0.45 | ground |
| 0.8 | 35.0deg | squid | 23.38 | 5.50 | 295 | 0 | 9.52 | 0.56 | 0.88 | ground |
| 0.8 | 35.0deg | hawk | 10.69 | 2.98 | 169 | 0 | 6.52 | 0.00 | 0.93 | ground |
| 0.8 | 35.0deg | bat | 13.92 | 3.26 | 200 | 0 | 5.70 | 0.00 | 1.05 | ground |
| 0.8 | 55.0deg | dart | 2.01 | 2.88 | 84 | 0 | 1.27 | 0.00 | 0.65 | ground |
| 0.8 | 55.0deg | glide | 18.68 | 5.69 | 248 | 0 | 19.74 | 6.73 | 2.97 | ground |
| 0.8 | 55.0deg | jet | 2.37 | 2.81 | 88 | 0 | 1.18 | 0.00 | 0.68 | ground |
| 0.8 | 55.0deg | lock | 5.64 | 2.90 | 120 | 0 | 2.93 | 0.00 | 0.78 | ground |
| 0.8 | 55.0deg | squid | 0.57 | 1.97 | 69 | 0 | 9.96 | 0.77 | 0.97 | obstacle |
| 0.8 | 55.0deg | hawk | 7.15 | 3.11 | 135 | 0 | 6.80 | 0.00 | 0.94 | ground |
| 0.8 | 55.0deg | bat | 3.09 | 2.87 | 95 | 0 | 5.94 | 0.00 | 1.26 | ground |
| 1.0 | 0.0deg | dart | 59.36 | 14.30 | 646 | 0 | 1.71 | 0.00 | 0.36 | ground |
| 1.0 | 0.0deg | glide | 19.94 | 5.51 | 252 | 0 | 27.78 | 10.78 | 5.08 | ground |
| 1.0 | 0.0deg | jet | 59.00 | 12.09 | 641 | 0 | 1.59 | 0.00 | 0.32 | ground |
| 1.0 | 0.0deg | lock | 56.86 | 11.57 | 621 | 0 | 3.95 | 0.00 | 0.52 | ground |
| 1.0 | 0.0deg | squid | 45.80 | 10.17 | 512 | 0 | 13.75 | 2.73 | 2.07 | ground |
| 1.0 | 0.0deg | hawk | 58.29 | 12.14 | 634 | 0 | 9.26 | 0.56 | 1.11 | ground |
| 1.0 | 0.0deg | bat | 48.10 | 9.45 | 532 | 0 | 8.04 | 0.01 | 0.90 | ground |
| 1.0 | 8.6deg | dart | 59.48 | 14.44 | 652 | 0 | 1.75 | 0.00 | 0.36 | ground |
| 1.0 | 8.6deg | glide | 18.95 | 5.52 | 244 | 0 | 28.50 | 11.14 | 5.18 | ground |
| 1.0 | 8.6deg | jet | 54.13 | 8.68 | 596 | 0 | 1.63 | 0.00 | 0.31 | ground |
| 1.0 | 8.6deg | lock | 57.03 | 11.78 | 627 | 0 | 4.05 | 0.00 | 0.51 | ground |
| 1.0 | 8.6deg | squid | 44.38 | 10.03 | 500 | 0 | 14.08 | 2.91 | 2.13 | ground |
| 1.0 | 8.6deg | hawk | 58.24 | 12.26 | 638 | 0 | 9.47 | 0.67 | 1.16 | ground |
| 1.0 | 8.6deg | bat | 48.26 | 9.90 | 536 | 0 | 8.23 | 0.02 | 0.92 | ground |
| 1.0 | 20.0deg | dart | 56.18 | 12.32 | 623 | 0 | 1.80 | 0.00 | 0.35 | ground |
| 1.0 | 20.0deg | glide | 16.32 | 5.27 | 219 | 0 | 29.45 | 11.62 | 5.32 | ground |
| 1.0 | 20.0deg | jet | 30.62 | 4.91 | 367 | 0 | 1.68 | 0.00 | 0.39 | ground |
| 1.0 | 20.0deg | lock | 53.51 | 10.79 | 596 | 0 | 4.17 | 0.00 | 0.51 | ground |
| 1.0 | 20.0deg | squid | 40.67 | 9.47 | 466 | 0 | 14.53 | 3.17 | 2.22 | ground |
| 1.0 | 20.0deg | hawk | 52.08 | 10.32 | 581 | 0 | 9.76 | 0.83 | 1.23 | ground |
| 1.0 | 20.0deg | bat | 32.91 | 5.51 | 388 | 0 | 8.47 | 0.05 | 0.95 | ground |
| 1.0 | 35.0deg | dart | 14.59 | 3.31 | 211 | 0 | 1.87 | 0.00 | 0.55 | ground |
| 1.0 | 35.0deg | glide | 13.06 | 5.30 | 188 | 0 | 30.65 | 12.22 | 5.50 | ground |
| 1.0 | 35.0deg | jet | 16.64 | 3.40 | 232 | 0 | 1.74 | 0.00 | 0.60 | ground |
| 1.0 | 35.0deg | lock | 20.57 | 3.98 | 270 | 0 | 4.32 | 0.00 | 0.50 | ground |
| 1.0 | 35.0deg | squid | 26.96 | 6.75 | 332 | 0 | 15.08 | 3.48 | 2.33 | ground |
| 1.0 | 35.0deg | hawk | 13.62 | 3.27 | 200 | 0 | 10.12 | 1.03 | 1.31 | ground |
| 1.0 | 35.0deg | bat | 17.62 | 3.66 | 240 | 0 | 8.78 | 0.10 | 1.03 | ground |
| 1.0 | 55.0deg | dart | 2.59 | 3.07 | 94 | 0 | 1.94 | 0.00 | 0.68 | ground |
| 1.0 | 55.0deg | glide | 12.67 | 5.89 | 186 | 0 | 31.96 | 12.87 | 5.69 | ground |
| 1.0 | 55.0deg | jet | 3.09 | 3.01 | 100 | 0 | 1.81 | 0.00 | 0.71 | ground |
| 1.0 | 55.0deg | lock | 6.10 | 3.09 | 129 | 0 | 4.48 | 0.00 | 0.80 | ground |
| 1.0 | 55.0deg | squid | 15.13 | 5.79 | 215 | 0 | 15.71 | 3.83 | 2.46 | ground |
| 1.0 | 55.0deg | hawk | 7.62 | 3.20 | 143 | 0 | 10.53 | 1.26 | 1.41 | ground |
| 1.0 | 55.0deg | bat | 3.81 | 3.01 | 105 | 0 | 9.12 | 0.16 | 1.34 | ground |

### スイープ詳細（yard）
| charge | elevation | preset | distance_m | flight_time_s | score | thermal_combo | max_flex_deg | plastic_flex_deg | max_twist_deg | end_reason |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 0.2 | 0.0deg | dart | 18.30 | 3.89 | 198 | 0 | 0.20 | 0.00 | 0.02 | ground |
| 0.2 | 0.0deg | glide | 16.31 | 3.41 | 178 | 0 | 2.92 | 0.00 | 0.17 | ground |
| 0.2 | 0.0deg | jet | 8.08 | 1.54 | 95 | 0 | 0.18 | 0.00 | 0.13 | ground |
| 0.2 | 0.0deg | lock | 9.24 | 1.74 | 107 | 0 | 0.46 | 0.00 | 0.09 | ground |
| 0.2 | 0.0deg | squid | 15.82 | 3.51 | 173 | 0 | 1.61 | 0.00 | 0.00 | ground |
| 0.2 | 0.0deg | hawk | 9.32 | 1.75 | 108 | 0 | 1.07 | 0.00 | 0.12 | ground |
| 0.2 | 0.0deg | bat | 7.69 | 1.48 | 91 | 0 | 0.93 | 0.00 | 0.22 | ground |
| 0.2 | 8.6deg | dart | 11.49 | 2.27 | 130 | 0 | 0.20 | 0.00 | 0.07 | ground |
| 0.2 | 8.6deg | glide | 9.86 | 1.91 | 114 | 0 | 2.96 | 0.00 | 0.32 | ground |
| 0.2 | 8.6deg | jet | 7.88 | 1.60 | 94 | 0 | 0.19 | 0.00 | 0.14 | ground |
| 0.2 | 8.6deg | lock | 8.79 | 1.73 | 103 | 0 | 0.47 | 0.00 | 0.12 | ground |
| 0.2 | 8.6deg | squid | 15.67 | 3.55 | 172 | 0 | 1.64 | 0.00 | 0.00 | ground |
| 0.2 | 8.6deg | hawk | 8.51 | 1.68 | 100 | 0 | 1.10 | 0.00 | 0.17 | ground |
| 0.2 | 8.6deg | bat | 7.49 | 1.53 | 90 | 0 | 0.96 | 0.00 | 0.25 | ground |
| 0.2 | 20.0deg | dart | 8.29 | 1.88 | 99 | 0 | 0.21 | 0.00 | 0.13 | ground |
| 0.2 | 20.0deg | glide | 7.19 | 1.61 | 88 | 0 | 3.02 | 0.00 | 0.54 | ground |
| 0.2 | 20.0deg | jet | 6.64 | 1.55 | 82 | 0 | 0.20 | 0.00 | 0.15 | ground |
| 0.2 | 20.0deg | lock | 7.59 | 1.65 | 92 | 0 | 0.49 | 0.00 | 0.17 | ground |
| 0.2 | 20.0deg | squid | 13.70 | 3.23 | 153 | 0 | 1.69 | 0.00 | 0.08 | ground |
| 0.2 | 20.0deg | hawk | 7.01 | 1.57 | 86 | 0 | 1.15 | 0.00 | 0.24 | ground |
| 0.2 | 20.0deg | bat | 6.57 | 1.51 | 81 | 0 | 1.00 | 0.00 | 0.29 | ground |
| 0.2 | 35.0deg | dart | 4.37 | 1.38 | 60 | 0 | 0.22 | 0.00 | 0.16 | ground |
| 0.2 | 35.0deg | glide | 3.57 | 1.32 | 52 | 0 | 3.08 | 0.00 | 0.60 | ground |
| 0.2 | 35.0deg | jet | 4.00 | 1.29 | 56 | 0 | 0.21 | 0.00 | 0.15 | ground |
| 0.2 | 35.0deg | lock | 5.57 | 1.52 | 72 | 0 | 0.52 | 0.00 | 0.21 | ground |
| 0.2 | 35.0deg | squid | 5.20 | 1.49 | 69 | 0 | 1.74 | 0.00 | 0.32 | ground |
| 0.2 | 35.0deg | hawk | 4.03 | 1.35 | 57 | 0 | 1.20 | 0.00 | 0.27 | ground |
| 0.2 | 35.0deg | bat | 4.30 | 1.39 | 60 | 0 | 1.05 | 0.00 | 0.31 | ground |
| 0.2 | 55.0deg | dart | 1.12 | 1.37 | 28 | 0 | 0.23 | 0.00 | 0.14 | ground |
| 0.2 | 55.0deg | glide | 1.08 | 1.46 | 28 | 0 | 3.16 | 0.00 | 0.51 | ground |
| 0.2 | 55.0deg | jet | 0.81 | 1.37 | 25 | 0 | 0.22 | 0.00 | 0.12 | ground |
| 0.2 | 55.0deg | lock | 2.06 | 1.34 | 38 | 0 | 0.54 | 0.00 | 0.21 | ground |
| 0.2 | 55.0deg | squid | 1.42 | 1.39 | 32 | 0 | 1.80 | 0.00 | 0.33 | ground |
| 0.2 | 55.0deg | hawk | 0.97 | 1.44 | 27 | 0 | 1.27 | 0.00 | 0.23 | ground |
| 0.2 | 55.0deg | bat | 0.91 | 1.42 | 26 | 0 | 1.10 | 0.00 | 0.26 | ground |
| 0.4 | 0.0deg | dart | 29.53 | 7.35 | 310 | 0 | 0.38 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | glide | 41.63 | 8.48 | 431 | 0 | 5.64 | 0.04 | 0.20 | ground |
| 0.4 | 0.0deg | jet | 16.73 | 2.79 | 182 | 0 | 0.35 | 0.00 | 0.08 | ground |
| 0.4 | 0.0deg | lock | 22.63 | 4.44 | 241 | 0 | 0.89 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | squid | 30.90 | 6.71 | 324 | 0 | 3.14 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | hawk | 25.93 | 5.29 | 274 | 0 | 2.10 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | bat | 19.33 | 3.67 | 208 | 0 | 1.82 | 0.00 | 0.02 | ground |
| 0.4 | 8.6deg | dart | 30.22 | 7.34 | 319 | 0 | 0.39 | 0.00 | 0.01 | ground |
| 0.4 | 8.6deg | glide | 41.09 | 8.44 | 427 | 0 | 5.73 | 0.05 | 0.21 | ground |
| 0.4 | 8.6deg | jet | 14.33 | 2.48 | 159 | 0 | 0.36 | 0.00 | 0.14 | ground |
| 0.4 | 8.6deg | lock | 22.74 | 4.51 | 243 | 0 | 0.91 | 0.00 | 0.02 | ground |
| 0.4 | 8.6deg | squid | 31.41 | 6.89 | 330 | 0 | 3.20 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | hawk | 25.93 | 5.29 | 275 | 0 | 2.16 | 0.00 | 0.02 | ground |
| 0.4 | 8.6deg | bat | 15.68 | 2.81 | 172 | 0 | 1.87 | 0.00 | 0.10 | ground |
| 0.4 | 20.0deg | dart | 14.23 | 2.78 | 160 | 0 | 0.41 | 0.00 | 0.13 | ground |
| 0.4 | 20.0deg | glide | 20.85 | 4.29 | 226 | 0 | 5.83 | 0.08 | 0.34 | ground |
| 0.4 | 20.0deg | jet | 11.20 | 2.17 | 129 | 0 | 0.38 | 0.00 | 0.19 | ground |
| 0.4 | 20.0deg | lock | 14.45 | 2.71 | 162 | 0 | 0.95 | 0.00 | 0.11 | ground |
| 0.4 | 20.0deg | squid | 26.69 | 5.98 | 285 | 0 | 3.27 | 0.00 | 0.01 | ground |
| 0.4 | 20.0deg | hawk | 14.06 | 2.64 | 158 | 0 | 2.23 | 0.00 | 0.16 | ground |
| 0.4 | 20.0deg | bat | 11.23 | 2.15 | 129 | 0 | 1.94 | 0.00 | 0.29 | ground |
| 0.4 | 35.0deg | dart | 6.43 | 1.73 | 83 | 0 | 0.43 | 0.00 | 0.21 | ground |
| 0.4 | 35.0deg | glide | 6.40 | 1.73 | 83 | 0 | 5.95 | 0.11 | 0.83 | ground |
| 0.4 | 35.0deg | jet | 6.44 | 1.67 | 83 | 0 | 0.40 | 0.00 | 0.20 | ground |
| 0.4 | 35.0deg | lock | 8.55 | 1.95 | 105 | 0 | 0.99 | 0.00 | 0.25 | ground |
| 0.4 | 35.0deg | squid | 8.12 | 1.97 | 100 | 0 | 3.35 | 0.00 | 0.33 | ground |
| 0.4 | 35.0deg | hawk | 7.49 | 1.85 | 94 | 0 | 2.31 | 0.00 | 0.34 | ground |
| 0.4 | 35.0deg | bat | 7.34 | 1.82 | 92 | 0 | 2.02 | 0.00 | 0.40 | ground |
| 0.4 | 55.0deg | dart | 1.85 | 1.61 | 39 | 0 | 0.45 | 0.00 | 0.19 | ground |
| 0.4 | 55.0deg | glide | 2.29 | 1.70 | 43 | 0 | 6.06 | 0.14 | 0.78 | ground |
| 0.4 | 55.0deg | jet | 1.69 | 1.60 | 37 | 0 | 0.42 | 0.00 | 0.18 | ground |
| 0.4 | 55.0deg | lock | 3.13 | 1.58 | 51 | 0 | 1.04 | 0.00 | 0.28 | ground |
| 0.4 | 55.0deg | squid | 2.23 | 1.63 | 42 | 0 | 3.44 | 0.00 | 0.45 | ground |
| 0.4 | 55.0deg | hawk | 1.90 | 1.68 | 39 | 0 | 2.41 | 0.00 | 0.33 | ground |
| 0.4 | 55.0deg | bat | 1.87 | 1.65 | 39 | 0 | 2.11 | 0.00 | 0.38 | ground |
| 0.6 | 0.0deg | dart | 39.81 | 11.08 | 574 | 1 | 0.68 | 0.00 | 0.02 | ground |
| 0.6 | 0.0deg | glide | 92.81 | 17.55 | 1274 | 2 | 10.17 | 1.88 | 0.88 | obstacle |
| 0.6 | 0.0deg | jet | 24.00 | 3.93 | 257 | 0 | 0.63 | 0.00 | 0.19 | ground |
| 0.6 | 0.0deg | lock | 30.31 | 7.22 | 320 | 0 | 1.58 | 0.00 | 0.03 | ground |
| 0.6 | 0.0deg | squid | 90.15 | 21.90 | 1236 | 2 | 5.53 | 0.00 | 0.05 | ground |
| 0.6 | 0.0deg | hawk | 28.29 | 8.53 | 303 | 0 | 3.73 | 0.00 | 0.04 | ground |
| 0.6 | 0.0deg | bat | 20.70 | 4.82 | 223 | 0 | 3.24 | 0.00 | 0.04 | ground |
| 0.6 | 8.6deg | dart | 30.57 | 8.87 | 327 | 0 | 0.70 | 0.00 | 0.06 | ground |
| 0.6 | 8.6deg | glide | 55.39 | 10.96 | 574 | 0 | 10.36 | 1.99 | 0.92 | ground |
| 0.6 | 8.6deg | jet | 20.31 | 3.31 | 222 | 0 | 0.65 | 0.00 | 0.23 | ground |
| 0.6 | 8.6deg | lock | 30.78 | 7.02 | 327 | 0 | 1.62 | 0.00 | 0.05 | ground |
| 0.6 | 8.6deg | squid | 104.09 | 23.70 | 1385 | 2 | 5.63 | 0.00 | 0.03 | ground |
| 0.6 | 8.6deg | hawk | 29.56 | 8.02 | 315 | 0 | 3.82 | 0.00 | 0.07 | ground |
| 0.6 | 8.6deg | bat | 22.83 | 4.19 | 246 | 0 | 3.32 | 0.00 | 0.13 | ground |
| 0.6 | 20.0deg | dart | 18.69 | 3.43 | 209 | 0 | 0.72 | 0.00 | 0.18 | ground |
| 0.6 | 20.0deg | glide | 17.98 | 3.31 | 201 | 0 | 10.59 | 2.12 | 0.97 | ground |
| 0.6 | 20.0deg | jet | 15.76 | 2.80 | 179 | 0 | 0.67 | 0.00 | 0.26 | ground |
| 0.6 | 20.0deg | lock | 25.57 | 4.94 | 276 | 0 | 1.67 | 0.00 | 0.13 | ground |
| 0.6 | 20.0deg | squid | 46.46 | 10.24 | 486 | 0 | 5.75 | 0.00 | 0.08 | ground |
| 0.6 | 20.0deg | hawk | 25.05 | 4.88 | 272 | 0 | 3.92 | 0.00 | 0.20 | ground |
| 0.6 | 20.0deg | bat | 15.91 | 2.84 | 180 | 0 | 3.42 | 0.00 | 0.35 | ground |
| 0.6 | 35.0deg | dart | 7.75 | 2.00 | 100 | 0 | 0.75 | 0.00 | 0.26 | ground |
| 0.6 | 35.0deg | glide | 6.58 | 1.91 | 88 | 0 | 10.84 | 2.28 | 1.41 | ground |
| 0.6 | 35.0deg | jet | 8.53 | 2.01 | 108 | 0 | 0.70 | 0.00 | 0.27 | ground |
| 0.6 | 35.0deg | lock | 10.98 | 2.35 | 132 | 0 | 1.74 | 0.00 | 0.29 | ground |
| 0.6 | 35.0deg | squid | 8.58 | 2.11 | 108 | 0 | 5.89 | 0.00 | 0.45 | ground |
| 0.6 | 35.0deg | hawk | 8.36 | 2.06 | 106 | 0 | 4.05 | 0.00 | 0.43 | ground |
| 0.6 | 35.0deg | bat | 9.44 | 2.18 | 117 | 0 | 3.54 | 0.00 | 0.50 | ground |
| 0.6 | 55.0deg | dart | 2.18 | 1.88 | 45 | 0 | 0.78 | 0.00 | 0.25 | ground |
| 0.6 | 55.0deg | glide | 3.51 | 1.98 | 58 | 0 | 11.09 | 2.44 | 1.43 | ground |
| 0.6 | 55.0deg | jet | 2.23 | 1.87 | 46 | 0 | 0.73 | 0.00 | 0.24 | ground |
| 0.6 | 55.0deg | lock | 3.52 | 1.83 | 59 | 0 | 1.81 | 0.00 | 0.36 | ground |
| 0.6 | 55.0deg | squid | 2.45 | 1.93 | 48 | 0 | 6.03 | 0.00 | 0.57 | ground |
| 0.6 | 55.0deg | hawk | 3.39 | 1.94 | 57 | 0 | 4.20 | 0.00 | 0.44 | ground |
| 0.6 | 55.0deg | bat | 2.53 | 1.92 | 49 | 0 | 3.67 | 0.00 | 0.50 | ground |
| 0.8 | 0.0deg | dart | 45.57 | 12.20 | 637 | 1 | 1.12 | 0.00 | 0.15 | ground |
| 0.8 | 0.0deg | glide | 26.05 | 5.28 | 278 | 0 | 17.34 | 5.46 | 2.26 | ground |
| 0.8 | 0.0deg | jet | 31.97 | 5.39 | 495 | 1 | 1.04 | 0.00 | 0.23 | ground |
| 0.8 | 0.0deg | lock | 43.52 | 10.05 | 613 | 1 | 2.60 | 0.00 | 0.21 | ground |
| 0.8 | 0.0deg | squid | 134.93 | 26.67 | 1711 | 2 | 9.06 | 0.38 | 0.62 | ground |
| 0.8 | 0.0deg | hawk | 46.08 | 11.08 | 642 | 1 | 6.13 | 0.00 | 0.30 | ground |
| 0.8 | 0.0deg | bat | 21.47 | 4.37 | 234 | 0 | 5.33 | 0.00 | 0.33 | ground |
| 0.8 | 8.6deg | dart | 44.19 | 11.89 | 621 | 1 | 1.14 | 0.00 | 0.14 | ground |
| 0.8 | 8.6deg | glide | 27.49 | 5.71 | 295 | 0 | 17.70 | 5.68 | 2.30 | ground |
| 0.8 | 8.6deg | jet | 28.96 | 4.60 | 465 | 1 | 1.06 | 0.00 | 0.31 | ground |
| 0.8 | 8.6deg | lock | 44.80 | 10.39 | 627 | 1 | 2.66 | 0.00 | 0.19 | ground |
| 0.8 | 8.6deg | squid | 137.84 | 27.16 | 1741 | 2 | 9.23 | 0.43 | 0.63 | ground |
| 0.8 | 8.6deg | hawk | 46.39 | 11.18 | 645 | 1 | 6.25 | 0.00 | 0.30 | ground |
| 0.8 | 8.6deg | bat | 25.56 | 4.82 | 277 | 0 | 5.44 | 0.00 | 0.30 | ground |
| 0.8 | 20.0deg | dart | 23.54 | 4.10 | 412 | 1 | 1.18 | 0.00 | 0.21 | ground |
| 0.8 | 20.0deg | glide | 22.35 | 4.85 | 246 | 0 | 18.16 | 5.95 | 2.36 | ground |
| 0.8 | 20.0deg | jet | 21.64 | 3.58 | 243 | 0 | 1.10 | 0.00 | 0.33 | ground |
| 0.8 | 20.0deg | lock | 32.97 | 6.91 | 355 | 0 | 2.74 | 0.00 | 0.18 | ground |
| 0.8 | 20.0deg | squid | 132.40 | 26.52 | 1683 | 2 | 9.43 | 0.50 | 0.66 | ground |
| 0.8 | 20.0deg | hawk | 31.32 | 6.46 | 338 | 0 | 6.41 | 0.00 | 0.30 | ground |
| 0.8 | 20.0deg | bat | 21.32 | 3.61 | 238 | 0 | 5.58 | 0.00 | 0.44 | ground |
| 0.8 | 35.0deg | dart | 9.12 | 2.27 | 118 | 0 | 1.22 | 0.00 | 0.32 | ground |
| 0.8 | 35.0deg | glide | 7.21 | 2.17 | 96 | 0 | 18.75 | 6.26 | 2.45 | ground |
| 0.8 | 35.0deg | jet | 10.80 | 2.36 | 135 | 0 | 1.14 | 0.00 | 0.33 | ground |
| 0.8 | 35.0deg | lock | 13.62 | 2.76 | 163 | 0 | 2.83 | 0.00 | 0.34 | ground |
| 0.8 | 35.0deg | squid | 9.26 | 2.30 | 118 | 0 | 9.66 | 0.59 | 0.69 | ground |
| 0.8 | 35.0deg | hawk | 9.43 | 2.28 | 121 | 0 | 6.60 | 0.00 | 0.52 | ground |
| 0.8 | 35.0deg | bat | 11.97 | 2.57 | 146 | 0 | 5.76 | 0.00 | 0.59 | ground |
| 0.8 | 55.0deg | dart | 2.50 | 2.15 | 53 | 0 | 1.27 | 0.00 | 0.31 | ground |
| 0.8 | 55.0deg | glide | 5.07 | 2.32 | 76 | 0 | 19.44 | 6.61 | 2.58 | ground |
| 0.8 | 55.0deg | jet | 2.75 | 2.14 | 56 | 0 | 1.18 | 0.00 | 0.31 | ground |
| 0.8 | 55.0deg | lock | 4.00 | 2.10 | 68 | 0 | 2.93 | 0.00 | 0.43 | ground |
| 0.8 | 55.0deg | squid | 2.78 | 2.24 | 54 | 0 | 9.90 | 0.72 | 0.83 | ground |
| 0.8 | 55.0deg | hawk | 4.47 | 2.22 | 72 | 0 | 6.80 | 0.00 | 0.54 | ground |
| 0.8 | 55.0deg | bat | 3.37 | 2.18 | 61 | 0 | 5.95 | 0.00 | 0.63 | ground |
| 1.0 | 0.0deg | dart | 55.71 | 13.32 | 743 | 1 | 1.73 | 0.00 | 0.31 | ground |
| 1.0 | 0.0deg | glide | 11.26 | 2.78 | 130 | 0 | 28.00 | 10.91 | 4.71 | ground |
| 1.0 | 0.0deg | jet | 38.88 | 8.86 | 565 | 1 | 1.61 | 0.00 | 0.28 | ground |
| 1.0 | 0.0deg | lock | 47.47 | 10.64 | 656 | 1 | 4.02 | 0.00 | 0.45 | ground |
| 1.0 | 0.0deg | squid | 121.56 | 24.14 | 1572 | 2 | 14.25 | 2.79 | 1.85 | ground |
| 1.0 | 0.0deg | hawk | 47.88 | 10.98 | 660 | 1 | 9.53 | 0.63 | 1.02 | ground |
| 1.0 | 0.0deg | bat | 20.79 | 4.53 | 225 | 0 | 8.24 | 0.03 | 0.78 | ground |
| 1.0 | 8.6deg | dart | 56.72 | 13.81 | 755 | 1 | 1.77 | 0.00 | 0.30 | ground |
| 1.0 | 8.6deg | glide | 11.11 | 2.92 | 131 | 0 | 28.68 | 11.24 | 4.75 | ground |
| 1.0 | 8.6deg | jet | 46.22 | 11.44 | 646 | 1 | 1.64 | 0.00 | 0.26 | ground |
| 1.0 | 8.6deg | lock | 50.06 | 11.57 | 686 | 1 | 4.11 | 0.00 | 0.42 | ground |
| 1.0 | 8.6deg | squid | 121.29 | 24.12 | 1570 | 2 | 14.51 | 2.98 | 1.88 | ground |
| 1.0 | 8.6deg | hawk | 49.43 | 12.01 | 681 | 1 | 9.71 | 0.73 | 1.05 | ground |
| 1.0 | 8.6deg | bat | 24.10 | 7.45 | 418 | 1 | 8.39 | 0.05 | 0.78 | ground |
| 1.0 | 20.0deg | dart | 42.25 | 11.11 | 604 | 1 | 1.82 | 0.00 | 0.28 | ground |
| 1.0 | 20.0deg | glide | 8.74 | 2.62 | 109 | 0 | 29.52 | 11.66 | 4.83 | ground |
| 1.0 | 20.0deg | jet | 31.91 | 4.95 | 502 | 1 | 1.69 | 0.00 | 0.36 | ground |
| 1.0 | 20.0deg | lock | 45.93 | 10.81 | 639 | 1 | 4.21 | 0.00 | 0.40 | ground |
| 1.0 | 20.0deg | squid | 107.38 | 22.02 | 1426 | 2 | 14.84 | 3.20 | 1.93 | obstacle |
| 1.0 | 20.0deg | hawk | 43.38 | 10.63 | 613 | 1 | 9.94 | 0.87 | 1.10 | ground |
| 1.0 | 20.0deg | bat | 27.26 | 4.66 | 451 | 1 | 8.60 | 0.07 | 0.79 | ground |
| 1.0 | 35.0deg | dart | 11.53 | 2.61 | 297 | 1 | 1.88 | 0.00 | 0.36 | ground |
| 1.0 | 35.0deg | glide | 5.25 | 2.49 | 75 | 0 | 30.51 | 12.16 | 4.95 | ground |
| 1.0 | 35.0deg | jet | 14.41 | 2.83 | 326 | 1 | 1.75 | 0.00 | 0.39 | ground |
| 1.0 | 35.0deg | lock | 18.02 | 3.35 | 361 | 1 | 4.35 | 0.00 | 0.38 | ground |
| 1.0 | 35.0deg | squid | 11.57 | 2.78 | 143 | 0 | 15.21 | 3.47 | 2.00 | ground |
| 1.0 | 35.0deg | hawk | 13.86 | 2.84 | 319 | 1 | 10.22 | 1.04 | 1.16 | ground |
| 1.0 | 35.0deg | bat | 16.57 | 3.14 | 346 | 1 | 8.85 | 0.11 | 0.83 | ground |
| 1.0 | 55.0deg | dart | 3.13 | 2.40 | 64 | 0 | 1.94 | 0.00 | 0.37 | ground |
| 1.0 | 55.0deg | glide | 6.39 | 3.28 | 88 | 0 | 31.60 | 12.71 | 5.14 | ground |
| 1.0 | 55.0deg | jet | 3.55 | 2.39 | 68 | 0 | 1.81 | 0.00 | 0.37 | ground |
| 1.0 | 55.0deg | lock | 4.87 | 2.34 | 80 | 0 | 4.49 | 0.00 | 0.50 | ground |
| 1.0 | 55.0deg | squid | 3.63 | 2.72 | 65 | 0 | 15.60 | 3.77 | 2.11 | ground |
| 1.0 | 55.0deg | hawk | 5.61 | 2.44 | 87 | 0 | 10.50 | 1.22 | 1.25 | ground |
| 1.0 | 55.0deg | bat | 4.42 | 2.38 | 76 | 0 | 9.11 | 0.16 | 0.90 | ground |

### スイープ詳細（gym）
| charge | elevation | preset | distance_m | flight_time_s | score | thermal_combo | max_flex_deg | plastic_flex_deg | max_twist_deg | end_reason |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 0.2 | 0.0deg | dart | 63.86 | 15.99 | 706 | 0 | 0.19 | 0.00 | 0.00 | ground |
| 0.2 | 0.0deg | glide | 93.10 | 18.85 | 999 | 0 | 2.68 | 0.00 | 0.03 | ground |
| 0.2 | 0.0deg | jet | 29.89 | 4.56 | 366 | 0 | 0.18 | 0.00 | 0.34 | ground |
| 0.2 | 0.0deg | lock | 55.38 | 12.17 | 621 | 0 | 0.44 | 0.00 | 0.03 | ground |
| 0.2 | 0.0deg | squid | 76.08 | 16.80 | 828 | 0 | 1.51 | 0.00 | 0.00 | ground |
| 0.2 | 0.0deg | hawk | 55.96 | 12.86 | 627 | 0 | 1.03 | 0.00 | 0.04 | ground |
| 0.2 | 0.0deg | bat | 28.13 | 4.94 | 349 | 0 | 0.90 | 0.00 | 0.39 | ground |
| 0.2 | 8.6deg | dart | 58.55 | 14.59 | 653 | 0 | 0.20 | 0.00 | 0.02 | ground |
| 0.2 | 8.6deg | glide | 86.98 | 17.93 | 938 | 0 | 2.76 | 0.00 | 0.15 | ground |
| 0.2 | 8.6deg | jet | 25.92 | 4.16 | 327 | 0 | 0.18 | 0.00 | 0.39 | ground |
| 0.2 | 8.6deg | lock | 55.89 | 11.56 | 627 | 0 | 0.46 | 0.00 | 0.06 | ground |
| 0.2 | 8.6deg | squid | 72.90 | 16.37 | 797 | 0 | 1.55 | 0.00 | 0.00 | ground |
| 0.2 | 8.6deg | hawk | 57.64 | 12.19 | 644 | 0 | 1.06 | 0.00 | 0.09 | ground |
| 0.2 | 8.6deg | bat | 22.05 | 4.11 | 288 | 0 | 0.93 | 0.00 | 0.61 | ground |
| 0.2 | 20.0deg | dart | 59.06 | 13.09 | 659 | 0 | 0.21 | 0.00 | 0.09 | ground |
| 0.2 | 20.0deg | glide | 65.78 | 14.00 | 726 | 0 | 2.86 | 0.00 | 0.49 | ground |
| 0.2 | 20.0deg | jet | 20.11 | 3.61 | 269 | 0 | 0.19 | 0.00 | 0.45 | ground |
| 0.2 | 20.0deg | lock | 51.15 | 10.61 | 580 | 0 | 0.48 | 0.00 | 0.14 | ground |
| 0.2 | 20.0deg | squid | 64.88 | 15.19 | 717 | 0 | 1.61 | 0.00 | 0.02 | ground |
| 0.2 | 20.0deg | hawk | 52.25 | 10.83 | 591 | 0 | 1.11 | 0.00 | 0.22 | ground |
| 0.2 | 20.0deg | bat | 16.29 | 3.47 | 231 | 0 | 0.97 | 0.00 | 0.81 | ground |
| 0.2 | 35.0deg | dart | 17.88 | 3.68 | 248 | 0 | 0.22 | 0.00 | 0.35 | ground |
| 0.2 | 35.0deg | glide | 10.54 | 2.85 | 175 | 0 | 3.00 | 0.00 | 2.11 | ground |
| 0.2 | 35.0deg | jet | 12.08 | 2.81 | 190 | 0 | 0.21 | 0.00 | 0.57 | ground |
| 0.2 | 35.0deg | lock | 35.07 | 7.42 | 420 | 0 | 0.51 | 0.00 | 0.30 | ground |
| 0.2 | 35.0deg | squid | 48.75 | 11.40 | 557 | 0 | 1.69 | 0.00 | 0.30 | ground |
| 0.2 | 35.0deg | hawk | 21.19 | 4.18 | 281 | 0 | 1.16 | 0.00 | 0.49 | ground |
| 0.2 | 35.0deg | bat | 9.75 | 2.94 | 167 | 0 | 1.03 | 0.00 | 1.04 | ground |
| 0.2 | 55.0deg | dart | 6.63 | 2.67 | 137 | 0 | 0.23 | 0.00 | 0.59 | ground |
| 0.2 | 55.0deg | glide | 1.11 | 1.23 | 81 | 0 | 3.15 | 0.00 | 0.00 | ground |
| 0.2 | 55.0deg | jet | 4.39 | 2.47 | 114 | 0 | 0.22 | 0.00 | 0.69 | ground |
| 0.2 | 55.0deg | lock | 11.40 | 3.09 | 184 | 0 | 0.54 | 0.00 | 0.57 | ground |
| 0.2 | 55.0deg | squid | 0.87 | 1.11 | 79 | 0 | 1.77 | 0.00 | 0.00 | ground |
| 0.2 | 55.0deg | hawk | 1.00 | 1.17 | 80 | 0 | 1.23 | 0.00 | 0.00 | ground |
| 0.2 | 55.0deg | bat | 5.38 | 2.74 | 124 | 0 | 1.09 | 0.00 | 1.20 | ground |
| 0.4 | 0.0deg | dart | 66.39 | 16.61 | 731 | 0 | 0.38 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | glide | 100.24 | 19.87 | 1070 | 0 | 5.28 | 0.00 | 0.16 | ground |
| 0.4 | 0.0deg | jet | 61.12 | 12.41 | 679 | 0 | 0.35 | 0.00 | 0.04 | ground |
| 0.4 | 0.0deg | lock | 59.28 | 13.28 | 660 | 0 | 0.87 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | squid | 82.66 | 17.83 | 894 | 0 | 2.97 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | hawk | 59.71 | 13.88 | 665 | 0 | 2.03 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | bat | 47.33 | 10.42 | 541 | 0 | 1.77 | 0.00 | 0.02 | ground |
| 0.4 | 8.6deg | dart | 59.47 | 15.37 | 663 | 0 | 0.39 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | glide | 98.22 | 19.69 | 1051 | 0 | 5.42 | 0.00 | 0.18 | ground |
| 0.4 | 8.6deg | jet | 42.87 | 6.70 | 497 | 0 | 0.36 | 0.00 | 0.19 | ground |
| 0.4 | 8.6deg | lock | 56.26 | 12.58 | 631 | 0 | 0.90 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | squid | 80.46 | 17.58 | 873 | 0 | 3.05 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | hawk | 57.07 | 13.20 | 639 | 0 | 2.09 | 0.00 | 0.02 | ground |
| 0.4 | 8.6deg | bat | 44.25 | 9.86 | 511 | 0 | 1.83 | 0.00 | 0.12 | ground |
| 0.4 | 20.0deg | dart | 65.09 | 14.46 | 721 | 0 | 0.41 | 0.00 | 0.06 | ground |
| 0.4 | 20.0deg | glide | 86.81 | 17.92 | 938 | 0 | 5.62 | 0.03 | 0.32 | ground |
| 0.4 | 20.0deg | jet | 26.84 | 4.51 | 338 | 0 | 0.38 | 0.00 | 0.39 | ground |
| 0.4 | 20.0deg | lock | 58.22 | 11.98 | 652 | 0 | 0.94 | 0.00 | 0.08 | ground |
| 0.4 | 20.0deg | squid | 75.30 | 16.90 | 823 | 0 | 3.15 | 0.00 | 0.00 | ground |
| 0.4 | 20.0deg | hawk | 59.80 | 12.43 | 668 | 0 | 2.17 | 0.00 | 0.14 | ground |
| 0.4 | 20.0deg | bat | 22.03 | 4.47 | 290 | 0 | 1.90 | 0.00 | 0.58 | ground |
| 0.4 | 35.0deg | dart | 20.61 | 4.17 | 278 | 0 | 0.43 | 0.00 | 0.33 | ground |
| 0.4 | 35.0deg | glide | 13.09 | 3.19 | 203 | 0 | 5.86 | 0.09 | 2.16 | ground |
| 0.4 | 35.0deg | jet | 15.14 | 3.29 | 223 | 0 | 0.40 | 0.00 | 0.54 | ground |
| 0.4 | 35.0deg | lock | 42.32 | 9.04 | 495 | 0 | 0.98 | 0.00 | 0.25 | ground |
| 0.4 | 35.0deg | squid | 55.23 | 13.13 | 624 | 0 | 3.29 | 0.00 | 0.27 | ground |
| 0.4 | 35.0deg | hawk | 31.93 | 6.35 | 391 | 0 | 2.27 | 0.00 | 0.44 | ground |
| 0.4 | 35.0deg | bat | 11.62 | 3.30 | 188 | 0 | 1.99 | 0.00 | 0.98 | ground |
| 0.4 | 55.0deg | dart | 6.43 | 2.87 | 137 | 0 | 0.45 | 0.00 | 0.60 | ground |
| 0.4 | 55.0deg | glide | 1.43 | 1.46 | 87 | 0 | 6.13 | 0.17 | 0.30 | ground |
| 0.4 | 55.0deg | jet | 4.88 | 2.69 | 122 | 0 | 0.42 | 0.00 | 0.70 | ground |
| 0.4 | 55.0deg | lock | 11.23 | 3.25 | 185 | 0 | 1.03 | 0.00 | 0.60 | ground |
| 0.4 | 55.0deg | squid | 21.00 | 5.49 | 283 | 0 | 3.44 | 0.00 | 0.86 | ground |
| 0.4 | 55.0deg | hawk | 1.34 | 1.45 | 87 | 0 | 2.38 | 0.00 | 0.06 | ground |
| 0.4 | 55.0deg | bat | 5.67 | 2.98 | 130 | 0 | 2.09 | 0.00 | 1.20 | ground |
| 0.6 | 0.0deg | dart | 63.33 | 16.38 | 702 | 0 | 0.67 | 0.00 | 0.04 | ground |
| 0.6 | 0.0deg | glide | 95.50 | 18.69 | 1024 | 0 | 9.70 | 1.72 | 0.87 | ground |
| 0.6 | 0.0deg | jet | 62.68 | 12.99 | 694 | 0 | 0.62 | 0.00 | 0.04 | ground |
| 0.6 | 0.0deg | lock | 59.63 | 13.46 | 665 | 0 | 1.55 | 0.00 | 0.06 | ground |
| 0.6 | 0.0deg | squid | 86.12 | 18.38 | 931 | 0 | 5.30 | 0.00 | 0.09 | ground |
| 0.6 | 0.0deg | hawk | 60.05 | 14.11 | 669 | 0 | 3.62 | 0.00 | 0.08 | ground |
| 0.6 | 0.0deg | bat | 41.86 | 10.64 | 487 | 0 | 3.16 | 0.00 | 0.08 | ground |
| 0.6 | 8.6deg | dart | 62.03 | 15.38 | 691 | 0 | 0.69 | 0.00 | 0.04 | ground |
| 0.6 | 8.6deg | glide | 91.54 | 18.11 | 986 | 0 | 9.97 | 1.86 | 0.92 | ground |
| 0.6 | 8.6deg | jet | 46.06 | 7.26 | 530 | 0 | 0.64 | 0.00 | 0.18 | ground |
| 0.6 | 8.6deg | lock | 57.40 | 12.80 | 645 | 0 | 1.60 | 0.00 | 0.05 | ground |
| 0.6 | 8.6deg | squid | 84.10 | 18.19 | 912 | 0 | 5.43 | 0.00 | 0.09 | ground |
| 0.6 | 8.6deg | hawk | 58.11 | 13.36 | 652 | 0 | 3.72 | 0.00 | 0.08 | ground |
| 0.6 | 8.6deg | bat | 40.17 | 10.10 | 472 | 0 | 3.25 | 0.00 | 0.12 | ground |
| 0.6 | 20.0deg | dart | 61.38 | 13.99 | 687 | 0 | 0.72 | 0.00 | 0.10 | ground |
| 0.6 | 20.0deg | glide | 69.87 | 14.21 | 772 | 0 | 10.33 | 2.05 | 0.98 | ground |
| 0.6 | 20.0deg | jet | 28.17 | 4.79 | 354 | 0 | 0.67 | 0.00 | 0.40 | ground |
| 0.6 | 20.0deg | lock | 57.93 | 12.09 | 652 | 0 | 1.65 | 0.00 | 0.11 | ground |
| 0.6 | 20.0deg | squid | 78.22 | 17.42 | 855 | 0 | 5.60 | 0.00 | 0.09 | ground |
| 0.6 | 20.0deg | hawk | 57.90 | 12.06 | 652 | 0 | 3.85 | 0.00 | 0.22 | ground |
| 0.6 | 20.0deg | bat | 20.83 | 4.52 | 281 | 0 | 3.36 | 0.00 | 0.64 | ground |
| 0.6 | 35.0deg | dart | 16.58 | 3.77 | 241 | 0 | 0.75 | 0.00 | 0.42 | ground |
| 0.6 | 35.0deg | glide | 7.79 | 3.06 | 153 | 0 | 10.79 | 2.28 | 2.90 | ground |
| 0.6 | 35.0deg | jet | 14.97 | 3.42 | 225 | 0 | 0.70 | 0.00 | 0.57 | ground |
| 0.6 | 35.0deg | lock | 36.20 | 7.75 | 437 | 0 | 1.73 | 0.00 | 0.31 | ground |
| 0.6 | 35.0deg | squid | 46.73 | 10.80 | 542 | 0 | 5.82 | 0.00 | 0.52 | ground |
| 0.6 | 35.0deg | hawk | 16.15 | 3.69 | 237 | 0 | 4.00 | 0.00 | 0.70 | ground |
| 0.6 | 35.0deg | bat | 9.79 | 3.39 | 172 | 0 | 3.50 | 0.00 | 1.07 | ground |
| 0.6 | 55.0deg | dart | 5.70 | 3.09 | 284 | 1 | 0.78 | 0.00 | 0.61 | ground |
| 0.6 | 55.0deg | glide | 5.15 | 3.21 | 278 | 1 | 11.30 | 2.55 | 2.92 | ground |
| 0.6 | 55.0deg | jet | 4.38 | 2.91 | 270 | 1 | 0.73 | 0.00 | 0.72 | ground |
| 0.6 | 55.0deg | lock | 10.05 | 3.42 | 327 | 1 | 1.80 | 0.00 | 0.62 | ground |
| 0.6 | 55.0deg | squid | 1.76 | 1.66 | 243 | 1 | 6.06 | 0.00 | 0.18 | ground |
| 0.6 | 55.0deg | hawk | 1.65 | 1.75 | 243 | 1 | 4.17 | 0.00 | 0.18 | ground |
| 0.6 | 55.0deg | bat | 5.43 | 3.24 | 280 | 1 | 3.66 | 0.00 | 1.22 | ground |
| 0.8 | 0.0deg | dart | 68.04 | 17.08 | 750 | 0 | 1.11 | 0.00 | 0.18 | ground |
| 0.8 | 0.0deg | glide | 67.64 | 13.96 | 745 | 0 | 16.96 | 5.36 | 2.40 | ground |
| 0.8 | 0.0deg | jet | 62.35 | 13.66 | 691 | 0 | 1.03 | 0.00 | 0.16 | ground |
| 0.8 | 0.0deg | lock | 61.79 | 13.83 | 687 | 0 | 2.56 | 0.00 | 0.25 | ground |
| 0.8 | 0.0deg | squid | 87.68 | 18.53 | 947 | 0 | 8.78 | 0.30 | 0.69 | ground |
| 0.8 | 0.0deg | hawk | 62.92 | 14.60 | 699 | 0 | 5.99 | 0.00 | 0.36 | ground |
| 0.8 | 0.0deg | bat | 41.53 | 10.90 | 483 | 0 | 5.22 | 0.00 | 0.38 | ground |
| 0.8 | 8.6deg | dart | 70.94 | 15.90 | 782 | 0 | 1.13 | 0.00 | 0.17 | ground |
| 0.8 | 8.6deg | glide | 63.50 | 13.40 | 706 | 0 | 17.45 | 5.60 | 2.47 | ground |
| 0.8 | 8.6deg | jet | 52.75 | 8.32 | 599 | 0 | 1.06 | 0.00 | 0.15 | ground |
| 0.8 | 8.6deg | lock | 59.41 | 13.08 | 667 | 0 | 2.63 | 0.00 | 0.24 | ground |
| 0.8 | 8.6deg | squid | 86.14 | 18.44 | 934 | 0 | 8.98 | 0.36 | 0.72 | ground |
| 0.8 | 8.6deg | hawk | 59.18 | 13.63 | 665 | 0 | 6.13 | 0.00 | 0.36 | ground |
| 0.8 | 8.6deg | bat | 36.30 | 10.48 | 434 | 0 | 5.35 | 0.00 | 0.37 | ground |
| 0.8 | 20.0deg | dart | 60.89 | 13.92 | 835 | 1 | 1.17 | 0.00 | 0.16 | ground |
| 0.8 | 20.0deg | glide | 53.32 | 11.63 | 607 | 0 | 18.10 | 5.92 | 2.56 | ground |
| 0.8 | 20.0deg | jet | 30.13 | 5.09 | 376 | 0 | 1.09 | 0.00 | 0.40 | ground |
| 0.8 | 20.0deg | lock | 58.37 | 12.26 | 809 | 1 | 2.71 | 0.00 | 0.23 | ground |
| 0.8 | 20.0deg | squid | 78.99 | 17.47 | 1015 | 1 | 9.25 | 0.45 | 0.76 | ground |
| 0.8 | 20.0deg | hawk | 57.84 | 11.96 | 804 | 1 | 6.32 | 0.00 | 0.37 | ground |
| 0.8 | 20.0deg | bat | 21.63 | 4.86 | 291 | 0 | 5.51 | 0.00 | 0.61 | ground |
| 0.8 | 35.0deg | dart | 15.71 | 3.78 | 385 | 1 | 1.22 | 0.00 | 0.46 | ground |
| 0.8 | 35.0deg | glide | 28.25 | 7.18 | 508 | 1 | 18.91 | 6.32 | 2.69 | ground |
| 0.8 | 35.0deg | jet | 15.59 | 3.60 | 384 | 1 | 1.14 | 0.00 | 0.59 | ground |
| 0.8 | 35.0deg | lock | 32.89 | 6.96 | 557 | 1 | 2.82 | 0.00 | 0.36 | ground |
| 0.8 | 35.0deg | squid | 41.18 | 9.50 | 639 | 1 | 9.59 | 0.59 | 0.81 | ground |
| 0.8 | 35.0deg | hawk | 14.67 | 3.60 | 375 | 1 | 6.55 | 0.00 | 0.84 | ground |
| 0.8 | 35.0deg | bat | 9.61 | 3.57 | 324 | 1 | 5.72 | 0.00 | 1.10 | ground |
| 0.8 | 55.0deg | dart | 5.91 | 3.39 | 290 | 1 | 1.27 | 0.00 | 0.59 | ground |
| 0.8 | 55.0deg | glide | 28.05 | 7.99 | 508 | 1 | 19.81 | 6.76 | 2.85 | ground |
| 0.8 | 55.0deg | jet | 4.63 | 3.14 | 277 | 1 | 1.18 | 0.00 | 0.74 | ground |
| 0.8 | 55.0deg | lock | 10.24 | 3.76 | 333 | 1 | 2.93 | 0.00 | 0.60 | ground |
| 0.8 | 55.0deg | squid | 2.50 | 2.18 | 254 | 1 | 9.98 | 0.78 | 0.89 | ground |
| 0.8 | 55.0deg | hawk | 6.69 | 3.48 | 297 | 1 | 6.80 | 0.00 | 0.98 | ground |
| 0.8 | 55.0deg | bat | 4.91 | 3.48 | 279 | 1 | 5.95 | 0.00 | 1.23 | ground |
| 1.0 | 0.0deg | dart | 86.61 | 19.71 | 936 | 0 | 1.72 | 0.00 | 0.35 | ground |
| 1.0 | 0.0deg | glide | 28.79 | 7.21 | 357 | 0 | 27.99 | 10.88 | 4.98 | ground |
| 1.0 | 0.0deg | jet | 67.35 | 14.18 | 741 | 0 | 1.60 | 0.00 | 0.31 | ground |
| 1.0 | 0.0deg | lock | 70.17 | 14.80 | 771 | 0 | 3.98 | 0.00 | 0.49 | ground |
| 1.0 | 0.0deg | squid | 77.45 | 16.54 | 845 | 0 | 13.92 | 2.78 | 1.99 | ground |
| 1.0 | 0.0deg | hawk | 73.30 | 15.51 | 801 | 0 | 9.34 | 0.58 | 1.09 | ground |
| 1.0 | 0.0deg | bat | 51.28 | 11.15 | 580 | 0 | 8.11 | 0.01 | 0.86 | ground |
| 1.0 | 8.6deg | dart | 64.22 | 16.53 | 716 | 0 | 1.76 | 0.00 | 0.34 | ground |
| 1.0 | 8.6deg | glide | 27.52 | 7.20 | 346 | 0 | 28.69 | 11.24 | 5.07 | ground |
| 1.0 | 8.6deg | jet | 75.75 | 13.13 | 829 | 0 | 1.63 | 0.00 | 0.30 | ground |
| 1.0 | 8.6deg | lock | 60.96 | 13.67 | 683 | 0 | 4.07 | 0.00 | 0.48 | ground |
| 1.0 | 8.6deg | squid | 75.51 | 16.38 | 828 | 0 | 14.23 | 2.96 | 2.04 | ground |
| 1.0 | 8.6deg | hawk | 62.77 | 14.38 | 701 | 0 | 9.55 | 0.69 | 1.13 | ground |
| 1.0 | 8.6deg | bat | 39.58 | 11.20 | 466 | 0 | 8.28 | 0.03 | 0.87 | ground |
| 1.0 | 20.0deg | dart | 62.60 | 14.42 | 854 | 1 | 1.81 | 0.00 | 0.33 | ground |
| 1.0 | 20.0deg | glide | 23.67 | 6.93 | 310 | 0 | 29.62 | 11.70 | 5.19 | ground |
| 1.0 | 20.0deg | jet | 34.01 | 5.54 | 568 | 1 | 1.68 | 0.00 | 0.40 | ground |
| 1.0 | 20.0deg | lock | 60.90 | 12.74 | 837 | 1 | 4.18 | 0.00 | 0.47 | ground |
| 1.0 | 20.0deg | squid | 69.07 | 15.59 | 917 | 1 | 14.65 | 3.21 | 2.11 | ground |
| 1.0 | 20.0deg | hawk | 62.25 | 12.64 | 850 | 1 | 9.83 | 0.85 | 1.20 | ground |
| 1.0 | 20.0deg | bat | 26.45 | 5.79 | 490 | 1 | 8.52 | 0.06 | 0.90 | ground |
| 1.0 | 35.0deg | dart | 16.71 | 3.95 | 399 | 1 | 1.87 | 0.00 | 0.48 | ground |
| 1.0 | 35.0deg | glide | 18.46 | 7.02 | 259 | 0 | 30.77 | 12.27 | 5.34 | ground |
| 1.0 | 35.0deg | jet | 17.30 | 3.86 | 405 | 1 | 1.74 | 0.00 | 0.60 | ground |
| 1.0 | 35.0deg | lock | 33.58 | 7.02 | 567 | 1 | 4.33 | 0.00 | 0.46 | ground |
| 1.0 | 35.0deg | squid | 39.18 | 9.66 | 620 | 1 | 15.16 | 3.51 | 2.21 | ground |
| 1.0 | 35.0deg | hawk | 16.97 | 3.89 | 401 | 1 | 10.16 | 1.04 | 1.28 | ground |
| 1.0 | 35.0deg | bat | 12.22 | 3.90 | 352 | 1 | 8.81 | 0.11 | 1.07 | ground |
| 1.0 | 55.0deg | dart | 6.10 | 3.64 | 295 | 1 | 1.94 | 0.00 | 0.58 | ground |
| 1.0 | 55.0deg | glide | 18.69 | 7.59 | 413 | 1 | 32.02 | 12.90 | 5.53 | ground |
| 1.0 | 55.0deg | jet | 5.28 | 3.34 | 288 | 1 | 1.81 | 0.00 | 0.75 | ground |
| 1.0 | 55.0deg | lock | 10.57 | 4.05 | 340 | 1 | 4.49 | 0.00 | 0.58 | ground |
| 1.0 | 55.0deg | squid | 2.76 | 2.39 | 258 | 1 | 15.73 | 3.84 | 2.34 | ground |
| 1.0 | 55.0deg | hawk | 6.95 | 3.61 | 303 | 1 | 10.53 | 1.26 | 1.37 | ground |
| 1.0 | 55.0deg | bat | 5.36 | 3.63 | 287 | 1 | 9.12 | 0.16 | 1.30 | ground |

## visual
- command: `node scripts/visual.mjs --out-dir reports\assets\2026-12-13-a26efd4 --json-out reports\assets\2026-12-13-a26efd4\_visual.json`
- started_at: 2026-12-13 09:08:11 JST
- finished_at: 2026-12-13 09:08:39 JST
- duration_ms: 27549.1
- exit_code: 0

### stdout
```text
VISUAL OK: 7 presets captured, aim=11.59fps (86.29ms), flight=13.3fps (75.18ms)
```
