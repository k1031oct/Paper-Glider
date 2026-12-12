# Measurement Report (2026-12-13 / b4f0e35)

## メタ情報
- executed_at: 2026-12-13 08:14:27 JST
- branch: main
- commit: b4f0e3564cbe8d59e666574a3167df5ef19dcba7 (b4f0e35)
- commit_subject: 投げる瞬間の翼剛性・弾塑性たわみと3D描画・測定レポート拡張
- working_tree_dirty: false
- overall_status: EXIT_0
- previous_report: 2026-12-12-483e6f8.md

## 投げる瞬間の剛性：事前確認と実装仕様
- 実装前の剛性有無（コミット `8213743` / `483e6f8` 時点の確認）: 投げる瞬間の剛性および翼のたわみ・形の崩れは未実装。`FlightSession.release()` は `POWER_SPEED`（3.5〜9.5 m/s）に応じた運動量を `PULSE_TIME=0.06s` かけて重心 `[0,0,0]` に与えるのみであり、`GliderBody.ts` には飛行中の動圧でエレベーター角を押し戻す全機体共通の `effectiveElevator()`（`HINGE_FREE_V2=30`, `HINGE_FLEX_V2=25`）のみが存在していた。
- 今回実装した剛性モデル:
  - `src/sim/GliderModel.ts`: 各機体の形状（`halfSpan`, `rootChord`, `rootWingPly`, `meanWingPly`, `keelDepth`, `wingletHeight`）から片持ち梁ベースで `bendingStiffness`, `torsionalStiffness`, `yieldAngleRad`, `naturalFreq` を自動算出。
  - `src/sim/GliderBody.ts`: 投擲パルス中の加速による慣性・座屈曲げモーメントと飛行中の空力曲げモーメントから、弾塑性たわみ（`wingFlex`, 降伏超過分が残留する `wingPlasticFlex`）および翼端ねじり（`wingTwist`）を毎ステップ更新し、翼パネルの法線・位置・追加抗力（`flexDrag`）へ反映。
  - `src/render/GliderMesh.ts` / `src/render/Scene3D.ts`: `wingFlex` / `wingTwist` を3D翼メッシュへ反映（リプレイ記録形式は既存互換を維持）。

## 実行サマリ
| step | command | exit_code | duration_ms |
| --- | --- | ---: | ---: |
| smoke | `node scripts/build-win.mjs --bundle-only && node scripts/smoke.mjs --timing-out reports\assets\2026-12-13-b4f0e35\_smoke.json` | 0 | 62603.5 |
| measure | `node scripts/measure.mjs --json-out reports\assets\2026-12-13-b4f0e35\_measure.json` | 0 | 73795.9 |
| visual | `node scripts/visual.mjs --out-dir reports\assets\2026-12-13-b4f0e35 --json-out reports\assets\2026-12-13-b4f0e35\_visual.json` | 0 | 28067.9 |

## smoke 時間内訳と高速化前後比較
- mode: fast
- gl_backend: swiftshader
- score: 629 / distance: 57.0m / replay_score: 1089
- reference_before_report: 2026-12-12-1a71764.md (287210.2 ms)

| phase | before_ms (realtime) | after_ms (current) | Δms |
| --- | ---: | ---: | ---: |
| build_bundle_ms | 5214.1 | 5248.4 | +34.3 |
| browser_launch_ms | 560.8 | 729.9 | +169.1 |
| page_load_ms | 3401.3 | 1713.5 | -1687.8 |
| air_view_ms | 9907.5 | 6992.5 | -2915.0 |
| throw_1_ms | 43539.0 | 6903.2 | -36635.8 |
| again_btn_ms | 1967.1 | 1816.6 | -150.5 |
| throw_2_ms | 86644.2 | 4683.1 | -81961.1 |
| space_retry_ms | 2626.3 | 1628.5 | -997.8 |
| throw_3_ms | 45758.0 | 5480.1 | -40277.9 |
| share_ms | 2582.2 | 2143.6 | -438.6 |
| gif_ms | 31168.5 | 16943.5 | -14225.0 |
| replay_url_ms | 48240.7 | 7591.9 | -40648.8 |
| browser_close_ms | 140.8 | 208.5 | +67.7 |
| total_smoke_script_ms | 276536.8 | 56835.1 | -219701.7 |
| total_with_build_ms | 281750.9 | 62603.5 | -219147.4 |

## ビルドサイズ
| file | raw_kb | gzip_kb | raw_bytes | gzip_bytes |
| --- | ---: | ---: | ---: | ---: |
| dist/web/index.html | 12.29 | 3.46 | 12583 | 3540 |
| dist/web/assets/index-BZLPhpyL.js | 654.60 | 172.31 | 670312 | 176448 |
| desktop/bundle.html | 666.85 | 175.94 | 682852 | 180158 |
| dist/win-64/PaperGlider.exe | 50973.31 | 45637.44 | 52196671 | 46732740 |

## 描画速度
- viewport: 960x540
- gfx: low
- stage: schoolyard
- gl_backend: swiftshader
- webgl_renderer: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)

| phase | samples | avg_fps | avg_ms | p50_ms | p95_ms | max_ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| aim | 45 | 11.39 | 87.78 | 83.40 | 100.00 | 100.10 |
| flight | 45 | 13.11 | 76.29 | 83.30 | 83.40 | 83.40 |

## 前回との差分
- baseline: 2026-12-12-483e6f8.md (source: json)

### ビルドサイズ差分
| file | Δraw_kb | Δgzip_kb | Δraw_bytes |
| --- | ---: | ---: | ---: |
| dist/web/index.html | +0.00 | +0.00 | +0 |
| dist/web/assets/index-BZLPhpyL.js | +3.66 | +1.28 | +3753 |
| desktop/bundle.html | +3.67 | +1.29 | +3753 |
| dist/win-64/PaperGlider.exe | +0.00 | +0.00 | +0 |

### 描画速度差分
| phase | Δavg_fps | Δavg_ms | Δp95_ms |
| --- | ---: | ---: | ---: |
| aim | -0.15 | +1.12 | +0.00 |
| flight | -0.26 | +1.48 | +0.00 |

### ステージ × 機体 飛行測定差分
| stage | preset | Δdistance_m | Δflight_time_s | Δmax_alt_m | Δscore | Δpitch_std_deg | Δroll_std_deg | Δmax_lat_m | Δv_avg_ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| schoolyard | dart | +0.09 | +0.03 | +0.00 | +0 | -0.03 | +0.02 | -0.06 | +0.00 |
| schoolyard | glide | -8.19 | -1.76 | -0.09 | -82 | -0.16 | -0.33 | -3.15 | +0.01 |
| schoolyard | jet | -9.81 | -2.16 | -0.01 | -98 | +1.59 | -0.69 | -1.36 | +0.44 |
| schoolyard | lock | +0.09 | +0.02 | +0.00 | +1 | -0.03 | +0.01 | -0.13 | +0.00 |
| schoolyard | squid | +0.21 | +0.06 | +0.00 | +2 | +0.00 | -0.01 | +0.10 | +0.00 |
| schoolyard | hawk | -0.56 | -0.14 | +0.00 | -6 | +0.18 | -0.06 | -0.32 | +0.02 |
| schoolyard | bat | -1.57 | -0.48 | +0.00 | -16 | +0.48 | -0.30 | -2.11 | +0.11 |
| yard | dart | +0.07 | -0.28 | +0.00 | +1 | +0.25 | -0.18 | -0.72 | +0.04 |
| yard | glide | -87.12 | -16.44 | -7.47 | -1209 | +2.12 | +0.12 | -71.94 | -0.31 |
| yard | jet | -0.61 | -0.09 | +0.00 | -6 | +0.51 | -0.08 | -0.30 | -0.03 |
| yard | lock | -0.12 | -0.07 | +0.00 | -1 | +0.05 | -0.10 | -0.28 | +0.00 |
| yard | squid | +7.49 | +0.72 | +0.51 | +78 | -0.02 | -0.35 | +1.40 | +0.07 |
| yard | hawk | -0.37 | -0.10 | +0.01 | -3 | +0.18 | -0.25 | -0.33 | +0.01 |
| yard | bat | -0.51 | -0.52 | +0.00 | -5 | +0.66 | -1.89 | -2.31 | +0.11 |
| gym | dart | +0.16 | +0.01 | -0.01 | +2 | -0.03 | +0.01 | -0.26 | +0.01 |
| gym | glide | -8.22 | -1.62 | -0.08 | -83 | -0.30 | +0.10 | +0.32 | +0.00 |
| gym | jet | -17.95 | -3.74 | +0.00 | -180 | +2.38 | -0.36 | -3.99 | +0.78 |
| gym | lock | +0.15 | +0.02 | -0.01 | +2 | -0.02 | +0.02 | -0.42 | +0.01 |
| gym | squid | +0.58 | +0.12 | +0.00 | +5 | -0.02 | -0.04 | +0.16 | -0.01 |
| gym | hawk | -0.84 | -0.19 | +0.00 | -8 | +0.23 | +0.05 | -0.64 | +0.03 |
| gym | bat | -2.17 | -0.91 | +0.00 | -22 | +0.85 | -0.03 | -5.61 | +0.24 |

### 投擲条件スイープ 1位回数差分（全75組合せ）
| preset | prev_dist_1st | curr_dist_1st | Δdist_1st | prev_score_1st | curr_score_1st | Δscore_1st |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| dart | 1 | 11 | +10 | 1 | 11 | +10 |
| glide | 47 | 22 | -25 | 47 | 22 | -25 |
| jet | 0 | 0 | +0 | 0 | 0 | +0 |
| lock | 9 | 8 | -1 | 8 | 7 | -1 |
| squid | 18 | 32 | +14 | 18 | 32 | +14 |
| hawk | 0 | 2 | +2 | 0 | 2 | +2 |
| bat | 0 | 0 | +0 | 1 | 1 | +0 |

## 画面スクリーンショット
- stage: schoolyard / viewport: 960x540 / gfx: low

| preset | 見た目（構え） | 飛行中（schoolyard） | 飛行スナップショット |
| --- | --- | --- | --- |
| dart | ![dart aim](./assets/2026-12-13-b4f0e35/aim-dart.jpg) | ![dart flight](./assets/2026-12-13-b4f0e35/flight-dart.jpg) | t=2.1s / alt=8.77m / v=5.52m/s |
| glide | ![glide aim](./assets/2026-12-13-b4f0e35/aim-glide.jpg) | ![glide flight](./assets/2026-12-13-b4f0e35/flight-glide.jpg) | t=2.1s / alt=7.96m / v=6.37m/s |
| jet | ![jet aim](./assets/2026-12-13-b4f0e35/aim-jet.jpg) | ![jet flight](./assets/2026-12-13-b4f0e35/flight-jet.jpg) | t=2.1s / alt=8.3m / v=6.13m/s |
| lock | ![lock aim](./assets/2026-12-13-b4f0e35/aim-lock.jpg) | ![lock flight](./assets/2026-12-13-b4f0e35/flight-lock.jpg) | t=2.1s / alt=8.09m / v=6.12m/s |
| squid | ![squid aim](./assets/2026-12-13-b4f0e35/aim-squid.jpg) | ![squid flight](./assets/2026-12-13-b4f0e35/flight-squid.jpg) | t=2.1s / alt=8.22m / v=5.82m/s |
| hawk | ![hawk aim](./assets/2026-12-13-b4f0e35/aim-hawk.jpg) | ![hawk flight](./assets/2026-12-13-b4f0e35/flight-hawk.jpg) | t=2.1s / alt=7.66m / v=6.54m/s |
| bat | ![bat aim](./assets/2026-12-13-b4f0e35/aim-bat.jpg) | ![bat flight](./assets/2026-12-13-b4f0e35/flight-bat.jpg) | t=2.1s / alt=7.81m / v=6.38m/s |

## smoke
- command: `node scripts/build-win.mjs --bundle-only && node scripts/smoke.mjs --timing-out reports\assets\2026-12-13-b4f0e35\_smoke.json`
- started_at: 2026-12-13 08:14:27 JST
- finished_at: 2026-12-13 08:15:30 JST
- duration_ms: 62603.5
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
[2mdist/web/[22m[36massets/index-BZLPhpyL.js  [39m[1m[2m669.97 kB[22m[1m[22m[2m │ gzip: 176.96 kB[22m
[32m✓ built in 1.44s[39m
[2/4] Generating inline bundle.html & procedural app.ico...
 -> C:\Engineering\ShortGames\PAPER GLIDER\desktop\bundle.html (bundle-only mode, skipping dotnet)
SMOKE TIMING (fast): {"browser_launch_ms":729.9,"page_load_ms":1713.5,"air_view_ms":6992.5,"throw_1_ms":6903.2,"again_btn_ms":1816.6,"throw_2_ms":4683.1,"space_retry_ms":1628.5,"throw_3_ms":5480.1,"share_ms":2143.6,"gif_ms":16943.5,"replay_url_ms":7591.9,"browser_close_ms":208.5} total=56835.1ms
SMOKE OK: score 629, distance 57.0m
```

## measure
- command: `node scripts/measure.mjs --json-out reports\assets\2026-12-13-b4f0e35\_measure.json`
- started_at: 2026-12-13 08:15:30 JST
- finished_at: 2026-12-13 08:16:44 JST
- duration_ms: 73795.9
- exit_code: 0

### 測定条件（標準条件）
- charge: 0.6
- elevation_rad: 0.15
- yaw_rad: 0
- step_dt_sec: 0.033333
- max_sim_time_sec: 150

### 機体プリセット諸元・構造剛性
| preset | mass_g | span_mm | length_mm | aspect_ratio | lift_slope | static_margin | elevator_trim_deg | bending_stiffness_Nm_rad | torsional_stiffness_Nm_rad | yield_angle_deg | natural_freq_rad_s | root_chord_mm | root_wing_ply | keel_depth_mm | winglet_height_mm |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| dart | 3.992 | 170.0 | 280.0 | 0.937 | 2.005 | 0.0530 | 3.00 | 0.8546 | 0.1079 | 12.91 | 180.0 | 280.0 | 3.43 | 30.0 | 0.0 |
| glide | 3.992 | 250.0 | 230.0 | 2.058 | 3.186 | 0.0680 | 3.00 | 0.0901 | 0.0122 | 5.39 | 76.0 | 150.0 | 1.43 | 25.0 | 0.0 |
| jet | 3.992 | 150.0 | 280.0 | 0.981 | 2.068 | 0.0700 | 3.00 | 0.8106 | 0.0966 | 12.16 | 180.0 | 260.0 | 2.36 | 30.0 | 0.0 |
| lock | 3.992 | 210.0 | 230.0 | 1.263 | 2.432 | 0.0700 | 3.00 | 0.4556 | 0.0520 | 10.11 | 180.0 | 210.0 | 4.72 | 22.0 | 0.0 |
| squid | 3.992 | 240.0 | 250.0 | 1.275 | 2.446 | 0.0700 | 3.00 | 0.1533 | 0.0267 | 7.30 | 103.3 | 200.0 | 2.06 | 12.0 | 0.0 |
| hawk | 3.992 | 220.0 | 230.0 | 1.690 | 2.878 | 0.0700 | 3.00 | 0.2048 | 0.0253 | 6.83 | 130.2 | 160.0 | 2.25 | 22.0 | 25.0 |
| bat | 3.992 | 220.0 | 240.0 | 1.459 | 2.650 | 0.0700 | 3.00 | 0.2346 | 0.0302 | 7.91 | 139.4 | 190.0 | 2.58 | 22.0 | 0.0 |

### ステージ × 機体 飛行測定結果（基本）
| stage | preset | distance_m | max_alt_m | flight_time_s | thermal_combo | score | end_reason | end_x_m | end_y_m | end_z_m | max_flex_deg | plastic_flex_deg | max_twist_deg | peak_moment_mNm | sim_wall_ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| schoolyard | dart | 54.38 | 10.73 | 11.93 | 0 | 597 | ground | 53.88 | 0.02 | -10.84 | 0.68 | 0.00 | 0.04 | 8.092 | 23598.8 |
| schoolyard | glide | 57.49 | 10.82 | 11.77 | 0 | 629 | ground | 58.08 | 0.03 | -0.96 | 9.66 | 1.73 | 0.89 | 12.403 | 23572.5 |
| schoolyard | jet | 35.84 | 10.56 | 5.83 | 0 | 411 | ground | 36.44 | 0.04 | -0.47 | 0.64 | 0.00 | 0.13 | 7.042 | 17584.5 |
| schoolyard | lock | 50.06 | 10.73 | 9.99 | 0 | 554 | ground | 50.46 | 0.02 | -4.43 | 1.58 | 0.00 | 0.06 | 10.515 | 22773.1 |
| schoolyard | squid | 52.27 | 10.84 | 11.53 | 0 | 577 | ground | 52.86 | 0.03 | -0.61 | 5.28 | 0.00 | 0.12 | 12.088 | 23504.9 |
| schoolyard | hawk | 43.81 | 10.67 | 8.17 | 0 | 491 | ground | 44.39 | 0.03 | -1.26 | 3.66 | 0.00 | 0.14 | 10.700 | 20996.2 |
| schoolyard | bat | 41.33 | 10.64 | 7.64 | 0 | 466 | ground | 41.56 | 0.02 | -5.53 | 3.20 | 0.00 | 0.15 | 10.824 | 20285.9 |
| yard | dart | 30.34 | 4.16 | 8.20 | 0 | 324 | ground | 44.54 | 0.02 | -14.75 | 0.70 | 0.00 | 0.06 | 8.205 | 14475.4 |
| yard | glide | 53.59 | 4.04 | 10.61 | 0 | 556 | ground | 76.94 | 0.02 | -9.42 | 10.35 | 1.99 | 0.92 | 12.267 | 15605.4 |
| yard | jet | 19.55 | 3.74 | 3.26 | 0 | 214 | ground | 46.25 | 0.06 | 6.58 | 0.65 | 0.00 | 0.19 | 7.198 | 10468.2 |
| yard | lock | 30.48 | 3.74 | 6.91 | 0 | 324 | ground | 50.39 | 0.02 | -9.55 | 1.62 | 0.00 | 0.04 | 10.183 | 13749.4 |
| yard | squid | 110.63 | 9.64 | 24.40 | 2 | 1455 | ground | 99.13 | 0.03 | -73.89 | 5.63 | 0.00 | 0.04 | 11.750 | 18622.0 |
| yard | hawk | 25.85 | 3.62 | 4.87 | 0 | 277 | ground | 51.64 | 0.03 | 2.19 | 3.81 | 0.00 | 0.10 | 10.723 | 12179.3 |
| yard | bat | 22.92 | 3.63 | 4.25 | 0 | 247 | ground | 48.49 | 0.05 | 2.05 | 3.32 | 0.00 | 0.12 | 10.701 | 11604.0 |
| gym | dart | 73.67 | 14.04 | 14.70 | 0 | 807 | ground | 242.66 | 0.02 | -7.75 | 0.69 | 0.00 | 0.03 | 8.062 | 29285.3 |
| gym | glide | 75.85 | 14.11 | 14.60 | 0 | 829 | ground | 245.25 | 0.02 | -0.24 | 9.87 | 1.80 | 0.89 | 12.229 | 29259.3 |
| gym | jet | 42.19 | 13.88 | 6.28 | 0 | 491 | ground | 211.58 | 0.05 | -0.75 | 0.64 | 0.00 | 0.22 | 7.044 | 19152.7 |
| gym | lock | 66.95 | 14.02 | 12.55 | 0 | 740 | ground | 236.24 | 0.02 | -3.88 | 1.59 | 0.00 | 0.05 | 10.301 | 28203.0 |
| gym | squid | 70.38 | 14.14 | 14.67 | 0 | 774 | ground | 239.76 | 0.03 | -1.70 | 5.39 | 0.00 | 0.07 | 11.824 | 29280.4 |
| gym | hawk | 59.41 | 13.97 | 10.57 | 0 | 664 | ground | 228.76 | 0.02 | -2.48 | 3.71 | 0.00 | 0.17 | 10.550 | 26071.4 |
| gym | bat | 51.26 | 13.94 | 9.21 | 0 | 582 | ground | 218.57 | 0.02 | -14.50 | 3.24 | 0.00 | 0.21 | 10.625 | 24130.9 |

### ステージ × 機体 安定性・速度変化
| stage | preset | pitch_std_deg | roll_std_deg | max_abs_roll_deg | max_lat_m | v_start_ms | v_q25_ms | v_q50_ms | v_q75_ms | v_end_ms | v_min_ms | v_max_ms | v_avg_ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| schoolyard | dart | 8.49 | 2.15 | 5.74 | 10.12 | 6.42 | 5.74 | 5.32 | 4.87 | 4.48 | 3.10 | 6.42 | 4.80 |
| schoolyard | glide | 10.18 | 1.08 | 2.59 | 1.41 | 6.37 | 5.50 | 4.93 | 4.73 | 4.56 | 3.14 | 6.40 | 4.98 |
| schoolyard | jet | 10.87 | 0.38 | 1.30 | 0.39 | 6.44 | 4.59 | 7.01 | 7.26 | 6.96 | 3.42 | 7.27 | 6.26 |
| schoolyard | lock | 8.87 | 1.52 | 3.80 | 4.02 | 6.41 | 6.09 | 5.57 | 5.14 | 4.78 | 3.42 | 6.41 | 5.13 |
| schoolyard | squid | 9.91 | 1.18 | 2.76 | 1.41 | 6.38 | 4.76 | 4.73 | 4.54 | 4.24 | 2.82 | 6.38 | 4.63 |
| schoolyard | hawk | 10.19 | 0.98 | 2.49 | 1.07 | 6.41 | 6.50 | 5.63 | 5.55 | 5.01 | 3.42 | 6.72 | 5.48 |
| schoolyard | bat | 10.06 | 1.36 | 4.55 | 5.13 | 6.41 | 6.17 | 6.42 | 5.06 | 5.05 | 3.42 | 6.68 | 5.57 |
| yard | dart | 9.28 | 5.35 | 17.84 | 24.08 | 6.43 | 5.75 | 5.60 | 4.50 | 4.35 | 3.43 | 6.43 | 4.99 |
| yard | glide | 7.72 | 2.81 | 8.71 | 18.95 | 6.39 | 5.85 | 5.13 | 5.12 | 4.50 | 3.42 | 6.39 | 5.14 |
| yard | jet | 13.89 | 4.79 | 13.32 | 2.82 | 6.45 | 4.50 | 5.47 | 6.85 | 7.59 | 3.43 | 7.59 | 5.88 |
| yard | lock | 8.44 | 4.52 | 15.69 | 18.63 | 6.43 | 5.84 | 5.18 | 5.16 | 4.68 | 3.43 | 6.43 | 5.18 |
| yard | squid | 5.60 | 3.23 | 12.15 | 83.09 | 6.40 | 5.03 | 4.82 | 4.81 | 4.24 | 3.42 | 6.40 | 4.96 |
| yard | hawk | 9.93 | 3.59 | 10.92 | 7.10 | 6.43 | 4.98 | 6.29 | 5.20 | 4.99 | 3.43 | 6.43 | 5.42 |
| yard | bat | 10.08 | 8.89 | 23.83 | 6.91 | 6.43 | 4.65 | 6.27 | 6.08 | 5.58 | 3.43 | 6.43 | 5.66 |
| gym | dart | 7.57 | 0.99 | 2.56 | 7.43 | 6.43 | 5.06 | 5.10 | 5.03 | 4.44 | 3.42 | 6.52 | 5.14 |
| gym | glide | 8.99 | 1.93 | 4.53 | 5.39 | 6.38 | 4.74 | 5.76 | 5.21 | 4.56 | 3.42 | 6.90 | 5.34 |
| gym | jet | 10.79 | 0.77 | 2.54 | 0.59 | 6.44 | 5.54 | 7.71 | 8.00 | 7.89 | 3.43 | 8.00 | 6.93 |
| gym | lock | 7.77 | 1.09 | 2.40 | 3.58 | 6.42 | 5.77 | 5.55 | 5.32 | 4.76 | 3.42 | 6.66 | 5.46 |
| gym | squid | 8.49 | 2.21 | 5.56 | 5.34 | 6.39 | 4.63 | 5.29 | 4.89 | 4.23 | 3.26 | 6.39 | 4.97 |
| gym | hawk | 8.81 | 1.27 | 2.71 | 2.16 | 6.42 | 7.18 | 5.67 | 5.45 | 4.99 | 3.42 | 7.19 | 5.78 |
| gym | bat | 9.24 | 0.78 | 4.74 | 14.00 | 6.42 | 6.90 | 6.54 | 5.20 | 4.94 | 3.42 | 7.00 | 5.79 |

### 投げる強さごとの距離・たわみ変化（ゲーム内 3.5〜9.5 m/s ＋ 高パワー帯 11.5〜16.0 m/s / 仰角 8.6deg）
- speeds_ms: 3.5, 5, 6.5, 8, 9.5, 11.5, 13.5, 16
- unique_distance_1st_presets (3): glide, dart, squid

#### 強さごとの1位・2位表（ステージ × 初速）
| stage | speed_ms | band | dist_1st | dist_1st_m | dist_2nd | dist_2nd_m |
| --- | ---: | --- | --- | ---: | --- | ---: |
| schoolyard | 3.5 | in_game | glide | 54.05 | dart | 48.22 |
| schoolyard | 5.0 | in_game | glide | 63.23 | dart | 52.21 |
| schoolyard | 6.5 | in_game | glide | 57.49 | dart | 54.38 |
| schoolyard | 8.0 | in_game | dart | 56.52 | squid | 55.64 |
| schoolyard | 9.5 | in_game | dart | 58.37 | lock | 56.72 |
| schoolyard | 11.5 | high_power | dart | 60.28 | lock | 60.00 |
| schoolyard | 13.5 | high_power | dart | 61.44 | lock | 60.91 |
| schoolyard | 16.0 | high_power | dart | 59.22 | jet | 32.72 |
| yard | 3.5 | in_game | squid | 15.87 | dart | 11.37 |
| yard | 5.0 | in_game | glide | 40.32 | squid | 32.17 |
| yard | 6.5 | in_game | squid | 110.63 | glide | 53.59 |
| yard | 8.0 | in_game | squid | 138.11 | lock | 44.39 |
| yard | 9.5 | in_game | squid | 121.39 | dart | 54.67 |
| yard | 11.5 | high_power | dart | 54.06 | lock | 53.79 |
| yard | 13.5 | high_power | dart | 53.16 | lock | 51.48 |
| yard | 16.0 | high_power | dart | 30.66 | jet | 19.87 |
| gym | 3.5 | in_game | glide | 75.81 | dart | 67.39 |
| gym | 5.0 | in_game | glide | 82.73 | dart | 71.80 |
| gym | 6.5 | in_game | glide | 75.85 | dart | 73.67 |
| gym | 8.0 | in_game | dart | 76.43 | squid | 72.37 |
| gym | 9.5 | in_game | dart | 82.33 | lock | 73.76 |
| gym | 11.5 | high_power | dart | 95.82 | jet | 83.15 |
| gym | 13.5 | high_power | dart | 107.81 | jet | 89.54 |
| gym | 16.0 | high_power | dart | 89.07 | lock | 48.98 |

#### 機体ごとのピーク初速・頭打ち／低下サマリ（ステージ × 機体）
| stage | preset | peak_speed_ms | peak_dist_m | dist_9.5ms | Δfrom_peak_9.5m | dist_16.0ms | Δfrom_peak_16.0m | max_flex_9.5deg | plastic_9.5deg | max_flex_16.0deg | plastic_16.0deg |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| schoolyard | dart | 13.5 | 61.44 | 58.37 | -3.07 | 59.22 | -2.22 | 1.75 | 0.00 | 7.28 | 0.00 |
| schoolyard | glide | 5.0 | 63.23 | 19.22 | -44.01 | 9.85 | -53.38 | 28.42 | 11.10 | 50.00 | 28.43 |
| schoolyard | jet | 13.5 | 60.66 | 54.30 | -6.36 | 32.72 | -27.94 | 1.63 | 0.00 | 6.77 | 0.00 |
| schoolyard | lock | 13.5 | 60.91 | 56.72 | -4.19 | 25.69 | -35.22 | 4.04 | 0.00 | 17.00 | 2.70 |
| schoolyard | squid | 8.0 | 55.64 | 44.92 | -10.72 | 7.11 | -48.53 | 14.02 | 2.90 | 50.00 | 25.74 |
| schoolyard | hawk | 9.5 | 52.74 | 52.74 | 0.00 | 7.85 | -44.89 | 9.45 | 0.65 | 47.90 | 19.90 |
| schoolyard | bat | 9.5 | 48.59 | 48.59 | 0.00 | 7.29 | -41.30 | 8.21 | 0.02 | 40.40 | 15.47 |
| yard | dart | 9.5 | 54.67 | 54.67 | 0.00 | 30.66 | -24.01 | 1.77 | 0.00 | 7.31 | 0.00 |
| yard | glide | 6.5 | 53.59 | 11.06 | -42.53 | 5.15 | -48.44 | 28.66 | 11.24 | 50.00 | 28.37 |
| yard | jet | 11.5 | 47.70 | 46.66 | -1.04 | 19.87 | -27.83 | 1.64 | 0.00 | 6.80 | 0.00 |
| yard | lock | 11.5 | 53.79 | 49.65 | -4.14 | 11.73 | -42.06 | 4.10 | 0.00 | 17.11 | 2.69 |
| yard | squid | 8.0 | 138.11 | 121.39 | -16.72 | 3.63 | -134.48 | 14.51 | 2.97 | 50.00 | 25.74 |
| yard | hawk | 9.5 | 43.52 | 43.52 | 0.00 | 4.72 | -38.80 | 9.70 | 0.73 | 47.64 | 19.88 |
| yard | bat | 8.0 | 25.40 | 23.76 | -1.64 | 5.32 | -20.08 | 8.39 | 0.05 | 40.10 | 15.44 |
| gym | dart | 13.5 | 107.81 | 82.33 | -25.48 | 89.07 | -18.74 | 1.75 | 0.00 | 7.29 | 0.00 |
| gym | glide | 5.0 | 82.73 | 27.16 | -55.57 | 15.90 | -66.83 | 28.44 | 11.12 | 50.00 | 28.40 |
| gym | jet | 13.5 | 89.54 | 73.45 | -16.09 | 43.69 | -45.85 | 1.63 | 0.00 | 6.78 | 0.00 |
| gym | lock | 13.5 | 81.78 | 73.76 | -8.02 | 48.98 | -32.80 | 4.06 | 0.00 | 17.04 | 2.69 |
| gym | squid | 8.0 | 72.37 | 62.16 | -10.21 | 11.55 | -60.82 | 14.16 | 2.91 | 50.00 | 25.74 |
| gym | hawk | 9.5 | 67.90 | 67.90 | 0.00 | 11.66 | -56.24 | 9.53 | 0.67 | 47.80 | 19.88 |
| gym | bat | 9.5 | 58.72 | 58.72 | 0.00 | 9.51 | -49.21 | 8.27 | 0.03 | 40.30 | 15.46 |

#### 強さ別 距離・たわみ一覧（schoolyard）
| preset | 3.5m/s (dist / flex / plastic) | 5.0m/s (dist / flex / plastic) | 6.5m/s (dist / flex / plastic) | 8.0m/s (dist / flex / plastic) | 9.5m/s (dist / flex / plastic) | 11.5m/s (dist / flex / plastic) | 13.5m/s (dist / flex / plastic) | 16.0m/s (dist / flex / plastic) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dart | 48.2m / 0.2° / 0.0° | 52.2m / 0.4° / 0.0° | 54.4m / 0.7° / 0.0° | 56.5m / 1.1° / 0.0° | 58.4m / 1.8° / 0.0° | 60.3m / 2.9° / 0.0° | 61.4m / 4.5° / 0.0° | 59.2m / 7.3° / 0.0° |
| glide | 54.0m / 2.6° / 0.0° | 63.2m / 5.2° / 0.0° | 57.5m / 9.7° / 1.7° | 35.7m / 17.1° / 5.5° | 19.2m / 28.4° / 11.1° | 10.7m / 49.3° / 21.7° | 9.8m / 50.0° / 28.1° | 9.8m / 50.0° / 28.4° |
| jet | 20.6m / 0.2° / 0.0° | 31.1m / 0.4° / 0.0° | 35.8m / 0.6° / 0.0° | 42.0m / 1.1° / 0.0° | 54.3m / 1.6° / 0.0° | 59.5m / 2.7° / 0.0° | 60.7m / 4.2° / 0.0° | 32.7m / 6.8° / 0.0° |
| lock | 41.2m / 0.5° / 0.0° | 47.0m / 0.9° / 0.0° | 50.1m / 1.6° / 0.0° | 53.4m / 2.6° / 0.0° | 56.7m / 4.0° / 0.0° | 60.0m / 6.7° / 0.0° | 60.9m / 10.4° / 0.0° | 25.7m / 17.0° / 2.7° |
| squid | 44.6m / 1.5° / 0.0° | 49.0m / 2.9° / 0.0° | 52.3m / 5.3° / 0.0° | 55.6m / 8.8° / 0.3° | 44.9m / 14.0° / 2.9° | 20.7m / 24.9° / 8.7° | 10.1m / 41.1° / 16.9° | 7.1m / 50.0° / 25.7° |
| hawk | 23.3m / 1.0° / 0.0° | 40.9m / 2.0° / 0.0° | 43.8m / 3.7° / 0.0° | 48.1m / 6.0° / 0.0° | 52.7m / 9.4° / 0.7° | 36.3m / 16.4° / 4.4° | 17.6m / 28.1° / 10.1° | 7.8m / 47.9° / 19.9° |
| bat | 19.3m / 0.9° / 0.0° | 38.1m / 1.8° / 0.0° | 41.3m / 3.2° / 0.0° | 46.1m / 5.3° / 0.0° | 48.6m / 8.2° / 0.0° | 26.0m / 13.9° / 2.4° | 19.3m / 23.4° / 7.1° | 7.3m / 40.4° / 15.5° |

#### 強さ別 距離・たわみ一覧（yard）
| preset | 3.5m/s (dist / flex / plastic) | 5.0m/s (dist / flex / plastic) | 6.5m/s (dist / flex / plastic) | 8.0m/s (dist / flex / plastic) | 9.5m/s (dist / flex / plastic) | 11.5m/s (dist / flex / plastic) | 13.5m/s (dist / flex / plastic) | 16.0m/s (dist / flex / plastic) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dart | 11.4m / 0.2° / 0.0° | 28.4m / 0.4° / 0.0° | 30.3m / 0.7° / 0.0° | 43.4m / 1.1° / 0.0° | 54.7m / 1.8° / 0.0° | 54.1m / 2.9° / 0.0° | 53.2m / 4.5° / 0.0° | 30.7m / 7.3° / 0.0° |
| glide | 10.0m / 3.0° / 0.0° | 40.3m / 5.7° / 0.1° | 53.6m / 10.3° / 2.0° | 27.1m / 17.7° / 5.7° | 11.1m / 28.7° / 11.2° | 5.0m / 49.4° / 21.8° | 5.0m / 50.0° / 28.1° | 5.2m / 50.0° / 28.4° |
| jet | 7.8m / 0.2° / 0.0° | 13.8m / 0.4° / 0.0° | 19.6m / 0.7° / 0.0° | 27.8m / 1.1° / 0.0° | 46.7m / 1.6° / 0.0° | 47.7m / 2.7° / 0.0° | 42.8m / 4.2° / 0.0° | 19.9m / 6.8° / 0.0° |
| lock | 8.9m / 0.5° / 0.0° | 22.4m / 0.9° / 0.0° | 30.5m / 1.6° / 0.0° | 44.4m / 2.7° / 0.0° | 49.6m / 4.1° / 0.0° | 53.8m / 6.8° / 0.0° | 51.5m / 10.6° / 0.0° | 11.7m / 17.1° / 2.7° |
| squid | 15.9m / 1.6° / 0.0° | 32.2m / 3.2° / 0.0° | 110.6m / 5.6° / 0.0° | 138.1m / 9.2° / 0.4° | 121.4m / 14.5° / 3.0° | 14.2m / 24.8° / 8.7° | 5.4m / 40.7° / 16.9° | 3.6m / 50.0° / 25.7° |
| hawk | 7.2m / 1.1° / 0.0° | 14.6m / 2.1° / 0.0° | 25.9m / 3.8° / 0.0° | 31.6m / 6.2° / 0.0° | 43.5m / 9.7° / 0.7° | 27.6m / 16.4° / 4.5° | 11.5m / 27.8° / 10.1° | 4.7m / 47.6° / 19.9° |
| bat | 7.5m / 1.0° / 0.0° | 15.7m / 1.9° / 0.0° | 22.9m / 3.3° / 0.0° | 25.4m / 5.4° / 0.0° | 23.8m / 8.4° / 0.1° | 15.1m / 14.1° / 2.4° | 9.6m / 23.1° / 7.1° | 5.3m / 40.1° / 15.4° |

#### 強さ別 距離・たわみ一覧（gym）
| preset | 3.5m/s (dist / flex / plastic) | 5.0m/s (dist / flex / plastic) | 6.5m/s (dist / flex / plastic) | 8.0m/s (dist / flex / plastic) | 9.5m/s (dist / flex / plastic) | 11.5m/s (dist / flex / plastic) | 13.5m/s (dist / flex / plastic) | 16.0m/s (dist / flex / plastic) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dart | 67.4m / 0.2° / 0.0° | 71.8m / 0.4° / 0.0° | 73.7m / 0.7° / 0.0° | 76.4m / 1.1° / 0.0° | 82.3m / 1.8° / 0.0° | 95.8m / 2.9° / 0.0° | 107.8m / 4.5° / 0.0° | 89.1m / 7.3° / 0.0° |
| glide | 75.8m / 2.7° / 0.0° | 82.7m / 5.4° / 0.0° | 75.8m / 9.9° / 1.8° | 51.0m / 17.2° / 5.5° | 27.2m / 28.4° / 11.1° | 16.5m / 49.2° / 21.7° | 15.7m / 50.0° / 28.1° | 15.9m / 50.0° / 28.4° |
| jet | 26.3m / 0.2° / 0.0° | 38.2m / 0.4° / 0.0° | 42.2m / 0.6° / 0.0° | 53.7m / 1.1° / 0.0° | 73.5m / 1.6° / 0.0° | 83.2m / 2.7° / 0.0° | 89.5m / 4.2° / 0.0° | 43.7m / 6.8° / 0.0° |
| lock | 59.4m / 0.5° / 0.0° | 64.7m / 0.9° / 0.0° | 67.0m / 1.6° / 0.0° | 69.6m / 2.6° / 0.0° | 73.8m / 4.1° / 0.0° | 79.9m / 6.8° / 0.0° | 81.8m / 10.5° / 0.0° | 49.0m / 17.0° / 2.7° |
| squid | 64.1m / 1.5° / 0.0° | 67.8m / 3.0° / 0.0° | 70.4m / 5.4° / 0.0° | 72.4m / 8.9° / 0.3° | 62.2m / 14.2° / 2.9° | 29.2m / 24.8° / 8.7° | 15.2m / 40.9° / 16.9° | 11.6m / 50.0° / 25.7° |
| hawk | 41.4m / 1.1° / 0.0° | 57.8m / 2.1° / 0.0° | 59.4m / 3.7° / 0.0° | 62.8m / 6.1° / 0.0° | 67.9m / 9.5° / 0.7° | 49.0m / 16.3° / 4.4° | 23.6m / 28.0° / 10.1° | 11.7m / 47.8° / 19.9° |
| bat | 24.6m / 0.9° / 0.0° | 51.4m / 1.8° / 0.0° | 51.3m / 3.2° / 0.0° | 55.3m / 5.3° / 0.0° | 58.7m / 8.3° / 0.0° | 55.2m / 13.9° / 2.4° | 25.6m / 23.3° / 7.1° | 9.5m / 40.3° / 15.5° |

### 投擲条件スイープ測定条件
- charges (powerLevel 1..5): 0.2, 0.4, 0.6, 0.8, 1 (speed_ms: 3.5, 5, 6.5, 8, 9.5)
- elevations: 0.0deg (0.0000 rad), 8.6deg (0.1500 rad), 20.0deg (0.3491 rad), 35.0deg (0.6109 rad), 55.0deg (0.9599 rad)
- yaw_rad: 0
- total_stage_conditions: 75 (3 stages × 25 conditions)
- total_flights: 525
- unique_distance_1st_presets (5): glide, squid, hawk, dart, lock

### 機体ごとの1位回数（条件 × ステージ 全75組合せ）
| preset | dist_1st_total | dist_1st_schoolyard | dist_1st_yard | dist_1st_gym | score_1st_total | score_1st_schoolyard | score_1st_yard | score_1st_gym |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| dart | 11 | 5 | 1 | 5 | 11 | 5 | 1 | 5 |
| glide | 22 | 8 | 5 | 9 | 22 | 8 | 5 | 9 |
| jet | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| lock | 8 | 0 | 7 | 1 | 7 | 0 | 6 | 1 |
| squid | 32 | 11 | 12 | 9 | 32 | 11 | 12 | 9 |
| hawk | 2 | 1 | 0 | 1 | 2 | 1 | 0 | 1 |
| bat | 0 | 0 | 0 | 0 | 1 | 0 | 1 | 0 |

### 条件 × ステージ 1位・2位表
| stage | charge | elevation | dist_1st | dist_1st_m | dist_2nd | dist_2nd_m | score_1st | score_1st_val | score_2nd | score_2nd_val |
| --- | ---: | ---: | --- | ---: | --- | ---: | --- | ---: | --- | ---: |
| schoolyard | 0.2 | 0.0deg | glide | 56.74 | dart | 49.51 | glide | 619 | dart | 546 |
| schoolyard | 0.2 | 8.6deg | glide | 54.05 | dart | 48.22 | glide | 592 | dart | 533 |
| schoolyard | 0.2 | 20.0deg | squid | 42.78 | dart | 41.88 | squid | 480 | dart | 471 |
| schoolyard | 0.2 | 35.0deg | squid | 34.29 | lock | 17.84 | squid | 396 | lock | 231 |
| schoolyard | 0.2 | 55.0deg | squid | 7.91 | lock | 6.88 | squid | 133 | lock | 123 |
| schoolyard | 0.4 | 0.0deg | glide | 65.33 | dart | 53.33 | glide | 704 | dart | 584 |
| schoolyard | 0.4 | 8.6deg | glide | 63.23 | dart | 52.21 | glide | 684 | dart | 574 |
| schoolyard | 0.4 | 20.0deg | glide | 51.95 | dart | 48.03 | glide | 573 | dart | 534 |
| schoolyard | 0.4 | 35.0deg | squid | 35.31 | lock | 21.39 | squid | 408 | lock | 269 |
| schoolyard | 0.4 | 55.0deg | squid | 7.23 | lock | 6.79 | squid | 129 | lock | 125 |
| schoolyard | 0.6 | 0.0deg | glide | 61.94 | dart | 55.55 | glide | 672 | dart | 607 |
| schoolyard | 0.6 | 8.6deg | glide | 57.49 | dart | 54.38 | glide | 629 | dart | 597 |
| schoolyard | 0.6 | 20.0deg | squid | 48.07 | dart | 47.22 | squid | 537 | dart | 528 |
| schoolyard | 0.6 | 35.0deg | squid | 24.45 | lock | 17.91 | squid | 303 | lock | 237 |
| schoolyard | 0.6 | 55.0deg | hawk | 6.12 | squid | 6.06 | hawk | 121 | squid | 120 |
| schoolyard | 0.8 | 0.0deg | dart | 57.35 | squid | 56.69 | dart | 626 | squid | 620 |
| schoolyard | 0.8 | 8.6deg | dart | 56.52 | squid | 55.64 | dart | 620 | squid | 612 |
| schoolyard | 0.8 | 20.0deg | squid | 49.67 | dart | 48.77 | squid | 555 | dart | 546 |
| schoolyard | 0.8 | 35.0deg | squid | 22.32 | lock | 17.55 | squid | 284 | lock | 237 |
| schoolyard | 0.8 | 55.0deg | glide | 18.92 | hawk | 6.96 | glide | 250 | hawk | 133 |
| schoolyard | 1.0 | 0.0deg | dart | 58.65 | jet | 57.49 | dart | 639 | jet | 626 |
| schoolyard | 1.0 | 8.6deg | dart | 58.37 | lock | 56.72 | dart | 640 | lock | 623 |
| schoolyard | 1.0 | 20.0deg | dart | 53.23 | lock | 52.26 | dart | 593 | lock | 583 |
| schoolyard | 1.0 | 35.0deg | squid | 26.16 | lock | 19.57 | squid | 323 | lock | 260 |
| schoolyard | 1.0 | 55.0deg | squid | 15.14 | glide | 12.85 | squid | 215 | glide | 187 |
| yard | 0.2 | 0.0deg | dart | 17.15 | glide | 16.26 | dart | 186 | glide | 177 |
| yard | 0.2 | 8.6deg | squid | 15.87 | dart | 11.37 | squid | 174 | dart | 129 |
| yard | 0.2 | 20.0deg | squid | 13.98 | dart | 7.79 | squid | 156 | dart | 94 |
| yard | 0.2 | 35.0deg | lock | 5.40 | squid | 5.32 | lock | 71 | squid | 70 |
| yard | 0.2 | 55.0deg | lock | 1.93 | squid | 1.46 | lock | 37 | squid | 32 |
| yard | 0.4 | 0.0deg | glide | 40.65 | squid | 31.57 | glide | 421 | squid | 330 |
| yard | 0.4 | 8.6deg | glide | 40.32 | squid | 32.17 | glide | 419 | squid | 338 |
| yard | 0.4 | 20.0deg | squid | 27.36 | glide | 20.86 | squid | 291 | glide | 226 |
| yard | 0.4 | 35.0deg | lock | 8.56 | squid | 8.19 | lock | 105 | squid | 101 |
| yard | 0.4 | 55.0deg | lock | 2.97 | glide | 2.43 | lock | 50 | glide | 44 |
| yard | 0.6 | 0.0deg | squid | 99.12 | glide | 92.36 | squid | 1333 | glide | 1266 |
| yard | 0.6 | 8.6deg | squid | 110.63 | glide | 53.59 | squid | 1455 | glide | 556 |
| yard | 0.6 | 20.0deg | squid | 52.27 | lock | 25.45 | squid | 544 | lock | 275 |
| yard | 0.6 | 35.0deg | lock | 10.81 | bat | 9.56 | lock | 131 | bat | 118 |
| yard | 0.6 | 55.0deg | glide | 3.56 | lock | 3.38 | glide | 59 | lock/hawk | 57 |
| yard | 0.8 | 0.0deg | squid | 135.40 | dart | 43.07 | squid | 1716 | dart | 610 |
| yard | 0.8 | 8.6deg | squid | 138.11 | lock | 44.39 | squid | 1744 | lock | 623 |
| yard | 0.8 | 20.0deg | squid | 134.14 | lock | 32.90 | squid | 1701 | lock | 354 |
| yard | 0.8 | 35.0deg | lock | 13.15 | bat | 12.07 | lock | 158 | bat | 147 |
| yard | 0.8 | 55.0deg | glide | 5.14 | hawk | 4.48 | glide | 76 | hawk | 72 |
| yard | 1.0 | 0.0deg | squid | 121.92 | dart | 52.64 | squid | 1576 | dart | 711 |
| yard | 1.0 | 8.6deg | squid | 121.39 | dart | 54.67 | squid | 1571 | dart | 734 |
| yard | 1.0 | 20.0deg | squid | 107.08 | lock | 45.81 | squid | 1423 | lock | 637 |
| yard | 1.0 | 35.0deg | lock | 17.38 | bat | 16.59 | bat | 347 | jet | 323 |
| yard | 1.0 | 55.0deg | glide | 6.49 | hawk | 5.56 | glide | 89 | hawk | 87 |
| gym | 0.2 | 0.0deg | glide | 78.36 | dart | 69.55 | glide | 851 | dart | 763 |
| gym | 0.2 | 8.6deg | glide | 75.81 | dart | 67.39 | glide | 826 | dart | 742 |
| gym | 0.2 | 20.0deg | glide | 66.33 | squid | 62.56 | glide | 732 | squid | 694 |
| gym | 0.2 | 35.0deg | squid | 53.57 | lock | 32.98 | squid | 605 | lock | 399 |
| gym | 0.2 | 55.0deg | lock | 9.61 | dart | 5.30 | lock | 166 | dart | 123 |
| gym | 0.4 | 0.0deg | glide | 84.51 | dart | 73.64 | glide | 913 | dart | 804 |
| gym | 0.4 | 8.6deg | glide | 82.73 | dart | 71.80 | glide | 896 | dart | 786 |
| gym | 0.4 | 20.0deg | glide | 75.51 | squid | 65.96 | glide | 825 | squid | 730 |
| gym | 0.4 | 35.0deg | squid | 56.94 | lock | 43.23 | squid | 641 | lock | 504 |
| gym | 0.4 | 55.0deg | squid | 14.95 | lock | 10.00 | squid | 222 | lock | 173 |
| gym | 0.6 | 0.0deg | glide | 79.21 | dart | 76.28 | glide | 861 | dart | 831 |
| gym | 0.6 | 8.6deg | glide | 75.85 | dart | 73.67 | glide | 829 | dart | 807 |
| gym | 0.6 | 20.0deg | squid | 67.37 | dart | 64.45 | squid | 746 | dart | 717 |
| gym | 0.6 | 35.0deg | squid | 47.53 | lock | 28.65 | squid | 550 | lock | 361 |
| gym | 0.6 | 55.0deg | hawk | 9.01 | lock | 8.85 | hawk | 316 | lock | 315 |
| gym | 0.8 | 0.0deg | dart | 80.07 | jet | 74.08 | dart | 870 | jet | 808 |
| gym | 0.8 | 8.6deg | dart | 76.43 | squid | 72.37 | dart | 836 | squid | 796 |
| gym | 0.8 | 20.0deg | squid | 68.17 | dart | 63.87 | squid | 757 | dart | 714 |
| gym | 0.8 | 35.0deg | squid | 42.26 | glide | 27.92 | squid | 650 | glide | 505 |
| gym | 0.8 | 55.0deg | glide | 31.94 | hawk | 9.97 | glide | 547 | hawk | 330 |
| gym | 1.0 | 0.0deg | dart | 83.67 | jet | 78.16 | dart | 905 | jet | 849 |
| gym | 1.0 | 8.6deg | dart | 82.33 | lock | 73.76 | dart | 896 | lock | 810 |
| gym | 1.0 | 20.0deg | dart | 67.86 | lock | 66.07 | dart | 906 | lock | 888 |
| gym | 1.0 | 35.0deg | squid | 42.20 | lock | 25.96 | squid | 650 | lock | 490 |
| gym | 1.0 | 55.0deg | squid | 29.85 | glide | 19.67 | squid | 529 | glide | 422 |

### スイープ詳細（schoolyard）
| charge | elevation | preset | distance_m | flight_time_s | score | thermal_combo | max_flex_deg | plastic_flex_deg | max_twist_deg | end_reason |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 0.2 | 0.0deg | dart | 49.51 | 10.57 | 546 | 0 | 0.19 | 0.00 | 0.00 | ground |
| 0.2 | 0.0deg | glide | 56.74 | 11.73 | 619 | 0 | 2.52 | 0.00 | 0.06 | ground |
| 0.2 | 0.0deg | jet | 23.24 | 3.75 | 283 | 0 | 0.18 | 0.00 | 0.24 | ground |
| 0.2 | 0.0deg | lock | 42.73 | 8.50 | 478 | 0 | 0.44 | 0.00 | 0.04 | ground |
| 0.2 | 0.0deg | squid | 45.20 | 9.97 | 503 | 0 | 1.43 | 0.00 | 0.00 | ground |
| 0.2 | 0.0deg | hawk | 32.68 | 5.98 | 378 | 0 | 1.01 | 0.00 | 0.20 | ground |
| 0.2 | 0.0deg | bat | 22.67 | 3.85 | 278 | 0 | 0.88 | 0.00 | 0.40 | ground |
| 0.2 | 8.6deg | dart | 48.22 | 10.34 | 533 | 0 | 0.20 | 0.00 | 0.02 | ground |
| 0.2 | 8.6deg | glide | 54.05 | 11.21 | 592 | 0 | 2.60 | 0.00 | 0.20 | ground |
| 0.2 | 8.6deg | jet | 20.55 | 3.45 | 257 | 0 | 0.18 | 0.00 | 0.30 | ground |
| 0.2 | 8.6deg | lock | 41.24 | 8.22 | 464 | 0 | 0.45 | 0.00 | 0.07 | ground |
| 0.2 | 8.6deg | squid | 44.62 | 9.92 | 497 | 0 | 1.48 | 0.00 | 0.00 | ground |
| 0.2 | 8.6deg | hawk | 23.33 | 4.00 | 285 | 0 | 1.04 | 0.00 | 0.28 | ground |
| 0.2 | 8.6deg | bat | 19.33 | 3.40 | 245 | 0 | 0.91 | 0.00 | 0.57 | ground |
| 0.2 | 20.0deg | dart | 41.88 | 8.86 | 471 | 0 | 0.21 | 0.00 | 0.09 | ground |
| 0.2 | 20.0deg | glide | 41.83 | 8.46 | 470 | 0 | 2.71 | 0.00 | 0.55 | ground |
| 0.2 | 20.0deg | jet | 16.47 | 3.02 | 216 | 0 | 0.19 | 0.00 | 0.38 | ground |
| 0.2 | 20.0deg | lock | 36.97 | 7.35 | 422 | 0 | 0.48 | 0.00 | 0.15 | ground |
| 0.2 | 20.0deg | squid | 42.78 | 9.63 | 480 | 0 | 1.54 | 0.00 | 0.04 | ground |
| 0.2 | 20.0deg | hawk | 17.06 | 3.14 | 223 | 0 | 1.10 | 0.00 | 0.51 | ground |
| 0.2 | 20.0deg | bat | 15.52 | 2.98 | 207 | 0 | 0.96 | 0.00 | 0.75 | ground |
| 0.2 | 35.0deg | dart | 13.60 | 2.78 | 189 | 0 | 0.22 | 0.00 | 0.36 | ground |
| 0.2 | 35.0deg | glide | 9.00 | 2.41 | 143 | 0 | 2.86 | 0.00 | 1.91 | ground |
| 0.2 | 35.0deg | jet | 10.32 | 2.37 | 156 | 0 | 0.21 | 0.00 | 0.49 | ground |
| 0.2 | 35.0deg | lock | 17.84 | 3.40 | 231 | 0 | 0.50 | 0.00 | 0.33 | ground |
| 0.2 | 35.0deg | squid | 34.29 | 7.81 | 396 | 0 | 1.63 | 0.00 | 0.32 | ground |
| 0.2 | 35.0deg | hawk | 10.56 | 2.52 | 159 | 0 | 1.17 | 0.00 | 0.78 | ground |
| 0.2 | 35.0deg | bat | 10.54 | 2.56 | 158 | 0 | 1.02 | 0.00 | 0.95 | ground |
| 0.2 | 55.0deg | dart | 3.82 | 2.21 | 92 | 0 | 0.23 | 0.00 | 0.54 | ground |
| 0.2 | 55.0deg | glide | 2.84 | 2.33 | 82 | 0 | 3.04 | 0.00 | 2.10 | ground |
| 0.2 | 55.0deg | jet | 2.73 | 2.15 | 81 | 0 | 0.22 | 0.00 | 0.56 | ground |
| 0.2 | 55.0deg | lock | 6.88 | 2.32 | 123 | 0 | 0.54 | 0.00 | 0.67 | ground |
| 0.2 | 55.0deg | squid | 7.91 | 2.56 | 133 | 0 | 1.73 | 0.00 | 0.89 | ground |
| 0.2 | 55.0deg | hawk | 3.81 | 2.30 | 92 | 0 | 1.24 | 0.00 | 0.93 | ground |
| 0.2 | 55.0deg | bat | 2.77 | 2.22 | 82 | 0 | 1.08 | 0.00 | 1.14 | ground |
| 0.4 | 0.0deg | dart | 53.33 | 11.50 | 584 | 0 | 0.37 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | glide | 65.33 | 13.45 | 704 | 0 | 5.05 | 0.00 | 0.13 | ground |
| 0.4 | 0.0deg | jet | 48.01 | 8.74 | 531 | 0 | 0.35 | 0.00 | 0.04 | ground |
| 0.4 | 0.0deg | lock | 47.68 | 9.44 | 528 | 0 | 0.86 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | squid | 49.72 | 10.89 | 548 | 0 | 2.85 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | hawk | 43.97 | 8.30 | 491 | 0 | 1.99 | 0.00 | 0.04 | ground |
| 0.4 | 0.0deg | bat | 42.58 | 8.09 | 477 | 0 | 1.74 | 0.00 | 0.04 | ground |
| 0.4 | 8.6deg | dart | 52.21 | 11.30 | 574 | 0 | 0.38 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | glide | 63.23 | 13.10 | 684 | 0 | 5.20 | 0.00 | 0.15 | ground |
| 0.4 | 8.6deg | jet | 31.05 | 5.05 | 362 | 0 | 0.36 | 0.00 | 0.15 | ground |
| 0.4 | 8.6deg | lock | 46.97 | 9.38 | 522 | 0 | 0.89 | 0.00 | 0.02 | ground |
| 0.4 | 8.6deg | squid | 49.03 | 10.83 | 542 | 0 | 2.93 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | hawk | 40.93 | 7.69 | 461 | 0 | 2.05 | 0.00 | 0.13 | ground |
| 0.4 | 8.6deg | bat | 38.15 | 7.05 | 433 | 0 | 1.79 | 0.00 | 0.16 | ground |
| 0.4 | 20.0deg | dart | 48.03 | 10.27 | 534 | 0 | 0.40 | 0.00 | 0.06 | ground |
| 0.4 | 20.0deg | glide | 51.95 | 10.65 | 573 | 0 | 5.40 | 0.00 | 0.43 | ground |
| 0.4 | 20.0deg | jet | 21.51 | 3.71 | 268 | 0 | 0.38 | 0.00 | 0.32 | ground |
| 0.4 | 20.0deg | lock | 42.96 | 8.57 | 483 | 0 | 0.93 | 0.00 | 0.10 | ground |
| 0.4 | 20.0deg | squid | 46.80 | 10.48 | 522 | 0 | 3.05 | 0.00 | 0.03 | ground |
| 0.4 | 20.0deg | hawk | 23.11 | 4.04 | 284 | 0 | 2.14 | 0.00 | 0.33 | ground |
| 0.4 | 20.0deg | bat | 20.04 | 3.62 | 254 | 0 | 1.87 | 0.00 | 0.63 | ground |
| 0.4 | 35.0deg | dart | 15.01 | 3.06 | 205 | 0 | 0.42 | 0.00 | 0.36 | ground |
| 0.4 | 35.0deg | glide | 9.49 | 2.60 | 150 | 0 | 5.66 | 0.04 | 2.01 | ground |
| 0.4 | 35.0deg | jet | 12.72 | 2.73 | 182 | 0 | 0.40 | 0.00 | 0.48 | ground |
| 0.4 | 35.0deg | lock | 21.39 | 3.99 | 269 | 0 | 0.98 | 0.00 | 0.30 | ground |
| 0.4 | 35.0deg | squid | 35.31 | 8.01 | 408 | 0 | 3.19 | 0.00 | 0.37 | ground |
| 0.4 | 35.0deg | hawk | 13.42 | 2.93 | 189 | 0 | 2.25 | 0.00 | 0.73 | ground |
| 0.4 | 35.0deg | bat | 12.80 | 2.91 | 183 | 0 | 1.96 | 0.00 | 0.93 | ground |
| 0.4 | 55.0deg | dart | 3.53 | 2.42 | 92 | 0 | 0.45 | 0.00 | 0.57 | ground |
| 0.4 | 55.0deg | glide | 4.56 | 2.55 | 102 | 0 | 5.98 | 0.12 | 2.17 | ground |
| 0.4 | 55.0deg | jet | 2.99 | 2.36 | 86 | 0 | 0.42 | 0.00 | 0.58 | ground |
| 0.4 | 55.0deg | lock | 6.79 | 2.50 | 125 | 0 | 1.03 | 0.00 | 0.70 | ground |
| 0.4 | 55.0deg | squid | 7.23 | 2.73 | 129 | 0 | 3.36 | 0.00 | 0.96 | ground |
| 0.4 | 55.0deg | hawk | 4.66 | 2.51 | 103 | 0 | 2.37 | 0.00 | 0.96 | ground |
| 0.4 | 55.0deg | bat | 2.96 | 2.43 | 86 | 0 | 2.07 | 0.00 | 1.17 | ground |
| 0.6 | 0.0deg | dart | 55.55 | 12.22 | 607 | 0 | 0.66 | 0.00 | 0.04 | ground |
| 0.6 | 0.0deg | glide | 61.94 | 12.62 | 672 | 0 | 9.39 | 1.59 | 0.84 | ground |
| 0.6 | 0.0deg | jet | 52.39 | 9.65 | 575 | 0 | 0.62 | 0.00 | 0.04 | ground |
| 0.6 | 0.0deg | lock | 51.16 | 10.14 | 563 | 0 | 1.53 | 0.00 | 0.06 | ground |
| 0.6 | 0.0deg | squid | 53.28 | 11.64 | 585 | 0 | 5.15 | 0.00 | 0.12 | ground |
| 0.6 | 0.0deg | hawk | 47.72 | 8.98 | 529 | 0 | 3.56 | 0.00 | 0.08 | ground |
| 0.6 | 0.0deg | bat | 45.25 | 8.65 | 504 | 0 | 3.11 | 0.00 | 0.09 | ground |
| 0.6 | 8.6deg | dart | 54.38 | 11.93 | 597 | 0 | 0.68 | 0.00 | 0.04 | ground |
| 0.6 | 8.6deg | glide | 57.49 | 11.77 | 629 | 0 | 9.66 | 1.73 | 0.89 | ground |
| 0.6 | 8.6deg | jet | 35.84 | 5.83 | 411 | 0 | 0.64 | 0.00 | 0.13 | ground |
| 0.6 | 8.6deg | lock | 50.06 | 9.99 | 554 | 0 | 1.58 | 0.00 | 0.06 | ground |
| 0.6 | 8.6deg | squid | 52.27 | 11.53 | 577 | 0 | 5.28 | 0.00 | 0.12 | ground |
| 0.6 | 8.6deg | hawk | 43.81 | 8.17 | 491 | 0 | 3.66 | 0.00 | 0.14 | ground |
| 0.6 | 8.6deg | bat | 41.33 | 7.64 | 466 | 0 | 3.20 | 0.00 | 0.15 | ground |
| 0.6 | 20.0deg | dart | 47.22 | 9.87 | 528 | 0 | 0.71 | 0.00 | 0.11 | ground |
| 0.6 | 20.0deg | glide | 22.02 | 4.07 | 276 | 0 | 10.04 | 1.92 | 1.40 | ground |
| 0.6 | 20.0deg | jet | 23.58 | 4.04 | 291 | 0 | 0.66 | 0.00 | 0.33 | ground |
| 0.6 | 20.0deg | lock | 44.39 | 8.79 | 500 | 0 | 1.64 | 0.00 | 0.14 | ground |
| 0.6 | 20.0deg | squid | 48.07 | 10.74 | 537 | 0 | 5.46 | 0.00 | 0.13 | ground |
| 0.6 | 20.0deg | hawk | 23.12 | 4.07 | 287 | 0 | 3.79 | 0.00 | 0.42 | ground |
| 0.6 | 20.0deg | bat | 20.97 | 3.81 | 265 | 0 | 3.31 | 0.00 | 0.69 | ground |
| 0.6 | 35.0deg | dart | 13.21 | 2.97 | 190 | 0 | 0.74 | 0.00 | 0.45 | ground |
| 0.6 | 35.0deg | glide | 6.25 | 2.65 | 121 | 0 | 10.52 | 2.17 | 2.71 | ground |
| 0.6 | 35.0deg | jet | 13.02 | 2.87 | 188 | 0 | 0.69 | 0.00 | 0.52 | ground |
| 0.6 | 35.0deg | lock | 17.91 | 3.53 | 237 | 0 | 1.71 | 0.00 | 0.41 | ground |
| 0.6 | 35.0deg | squid | 24.45 | 5.60 | 303 | 0 | 5.69 | 0.00 | 0.65 | ground |
| 0.6 | 35.0deg | hawk | 11.51 | 2.85 | 173 | 0 | 3.96 | 0.00 | 0.86 | ground |
| 0.6 | 35.0deg | bat | 12.18 | 2.96 | 180 | 0 | 3.46 | 0.00 | 1.02 | ground |
| 0.6 | 55.0deg | dart | 2.52 | 2.65 | 85 | 0 | 0.78 | 0.00 | 0.59 | ground |
| 0.6 | 55.0deg | glide | 5.07 | 2.86 | 110 | 0 | 11.10 | 2.47 | 2.67 | ground |
| 0.6 | 55.0deg | jet | 2.66 | 2.59 | 87 | 0 | 0.73 | 0.00 | 0.61 | ground |
| 0.6 | 55.0deg | lock | 5.71 | 2.69 | 117 | 0 | 1.80 | 0.00 | 0.75 | ground |
| 0.6 | 55.0deg | squid | 6.06 | 2.97 | 120 | 0 | 5.96 | 0.00 | 1.02 | ground |
| 0.6 | 55.0deg | hawk | 6.12 | 2.76 | 121 | 0 | 4.15 | 0.00 | 0.96 | ground |
| 0.6 | 55.0deg | bat | 3.13 | 2.65 | 91 | 0 | 3.63 | 0.00 | 1.21 | ground |
| 0.8 | 0.0deg | dart | 57.35 | 12.89 | 626 | 0 | 1.10 | 0.00 | 0.18 | ground |
| 0.8 | 0.0deg | glide | 37.36 | 7.86 | 425 | 0 | 16.65 | 5.22 | 2.40 | ground |
| 0.8 | 0.0deg | jet | 55.44 | 10.29 | 605 | 0 | 1.02 | 0.00 | 0.16 | ground |
| 0.8 | 0.0deg | lock | 54.36 | 10.79 | 596 | 0 | 2.54 | 0.00 | 0.26 | ground |
| 0.8 | 0.0deg | squid | 56.69 | 12.30 | 620 | 0 | 8.59 | 0.25 | 0.71 | ground |
| 0.8 | 0.0deg | hawk | 51.42 | 9.61 | 566 | 0 | 5.91 | 0.00 | 0.36 | ground |
| 0.8 | 0.0deg | bat | 47.48 | 9.14 | 526 | 0 | 5.15 | 0.00 | 0.40 | ground |
| 0.8 | 8.6deg | dart | 56.52 | 12.64 | 620 | 0 | 1.13 | 0.00 | 0.18 | ground |
| 0.8 | 8.6deg | glide | 35.67 | 7.69 | 411 | 0 | 17.15 | 5.46 | 2.48 | ground |
| 0.8 | 8.6deg | jet | 41.95 | 6.77 | 473 | 0 | 1.05 | 0.00 | 0.15 | ground |
| 0.8 | 8.6deg | lock | 53.43 | 10.67 | 590 | 0 | 2.60 | 0.00 | 0.25 | ground |
| 0.8 | 8.6deg | squid | 55.64 | 12.20 | 612 | 0 | 8.80 | 0.31 | 0.74 | ground |
| 0.8 | 8.6deg | hawk | 48.12 | 8.92 | 536 | 0 | 6.05 | 0.00 | 0.36 | ground |
| 0.8 | 8.6deg | bat | 46.07 | 8.73 | 515 | 0 | 5.28 | 0.00 | 0.39 | ground |
| 0.8 | 20.0deg | dart | 48.77 | 10.03 | 546 | 0 | 1.17 | 0.00 | 0.17 | ground |
| 0.8 | 20.0deg | glide | 31.81 | 7.17 | 375 | 0 | 17.83 | 5.79 | 2.60 | ground |
| 0.8 | 20.0deg | jet | 26.26 | 4.39 | 320 | 0 | 1.09 | 0.00 | 0.34 | ground |
| 0.8 | 20.0deg | lock | 47.40 | 9.31 | 532 | 0 | 2.69 | 0.00 | 0.25 | ground |
| 0.8 | 20.0deg | squid | 49.67 | 11.02 | 555 | 0 | 9.08 | 0.40 | 0.79 | ground |
| 0.8 | 20.0deg | hawk | 25.35 | 4.38 | 312 | 0 | 6.25 | 0.00 | 0.41 | ground |
| 0.8 | 20.0deg | bat | 23.84 | 4.20 | 296 | 0 | 5.45 | 0.00 | 0.67 | ground |
| 0.8 | 35.0deg | dart | 13.32 | 3.08 | 194 | 0 | 1.21 | 0.00 | 0.49 | ground |
| 0.8 | 35.0deg | glide | 14.36 | 3.88 | 203 | 0 | 18.69 | 6.21 | 2.75 | ground |
| 0.8 | 35.0deg | jet | 14.30 | 3.07 | 204 | 0 | 1.13 | 0.00 | 0.54 | ground |
| 0.8 | 35.0deg | lock | 17.55 | 3.52 | 237 | 0 | 2.80 | 0.00 | 0.48 | ground |
| 0.8 | 35.0deg | squid | 22.32 | 5.15 | 284 | 0 | 9.44 | 0.54 | 0.87 | ground |
| 0.8 | 35.0deg | hawk | 11.74 | 2.98 | 179 | 0 | 6.49 | 0.00 | 0.91 | ground |
| 0.8 | 35.0deg | bat | 13.22 | 3.14 | 193 | 0 | 5.67 | 0.00 | 1.06 | ground |
| 0.8 | 55.0deg | dart | 2.69 | 2.86 | 91 | 0 | 1.27 | 0.00 | 0.60 | ground |
| 0.8 | 55.0deg | glide | 18.92 | 5.65 | 250 | 0 | 19.66 | 6.68 | 2.95 | ground |
| 0.8 | 55.0deg | jet | 3.26 | 2.79 | 97 | 0 | 1.18 | 0.00 | 0.63 | ground |
| 0.8 | 55.0deg | lock | 5.95 | 2.88 | 123 | 0 | 2.92 | 0.00 | 0.77 | ground |
| 0.8 | 55.0deg | squid | 0.65 | 2.14 | 69 | 0 | 9.86 | 0.75 | 0.96 | obstacle |
| 0.8 | 55.0deg | hawk | 6.96 | 2.98 | 133 | 0 | 6.77 | 0.00 | 0.97 | ground |
| 0.8 | 55.0deg | bat | 3.80 | 2.83 | 101 | 0 | 5.90 | 0.00 | 1.24 | ground |
| 1.0 | 0.0deg | dart | 58.65 | 13.36 | 639 | 0 | 1.71 | 0.00 | 0.35 | ground |
| 1.0 | 0.0deg | glide | 20.24 | 5.46 | 254 | 0 | 27.71 | 10.74 | 4.99 | ground |
| 1.0 | 0.0deg | jet | 57.49 | 10.74 | 626 | 0 | 1.59 | 0.00 | 0.30 | ground |
| 1.0 | 0.0deg | lock | 56.89 | 11.30 | 621 | 0 | 3.95 | 0.00 | 0.50 | ground |
| 1.0 | 0.0deg | squid | 46.47 | 10.10 | 518 | 0 | 13.71 | 2.71 | 2.02 | ground |
| 1.0 | 0.0deg | hawk | 53.55 | 9.85 | 587 | 0 | 9.24 | 0.55 | 1.08 | ground |
| 1.0 | 0.0deg | bat | 48.54 | 9.26 | 536 | 0 | 8.03 | 0.01 | 0.87 | ground |
| 1.0 | 8.6deg | dart | 58.37 | 13.38 | 640 | 0 | 1.75 | 0.00 | 0.34 | ground |
| 1.0 | 8.6deg | glide | 19.22 | 5.46 | 246 | 0 | 28.42 | 11.10 | 5.10 | ground |
| 1.0 | 8.6deg | jet | 54.30 | 9.32 | 598 | 0 | 1.63 | 0.00 | 0.30 | ground |
| 1.0 | 8.6deg | lock | 56.72 | 11.41 | 623 | 0 | 4.04 | 0.00 | 0.49 | ground |
| 1.0 | 8.6deg | squid | 44.92 | 9.93 | 505 | 0 | 14.02 | 2.90 | 2.09 | ground |
| 1.0 | 8.6deg | hawk | 52.74 | 9.77 | 582 | 0 | 9.45 | 0.65 | 1.13 | ground |
| 1.0 | 8.6deg | bat | 48.59 | 9.56 | 539 | 0 | 8.21 | 0.02 | 0.90 | ground |
| 1.0 | 20.0deg | dart | 53.23 | 11.05 | 593 | 0 | 1.80 | 0.00 | 0.34 | ground |
| 1.0 | 20.0deg | glide | 16.51 | 5.20 | 221 | 0 | 29.38 | 11.58 | 5.25 | ground |
| 1.0 | 20.0deg | jet | 30.00 | 4.84 | 360 | 0 | 1.68 | 0.00 | 0.33 | ground |
| 1.0 | 20.0deg | lock | 52.26 | 10.28 | 583 | 0 | 4.16 | 0.00 | 0.49 | ground |
| 1.0 | 20.0deg | squid | 40.86 | 9.30 | 468 | 0 | 14.45 | 3.15 | 2.18 | ground |
| 1.0 | 20.0deg | hawk | 30.59 | 5.11 | 365 | 0 | 9.73 | 0.81 | 1.20 | ground |
| 1.0 | 20.0deg | bat | 31.35 | 5.20 | 372 | 0 | 8.44 | 0.05 | 0.93 | ground |
| 1.0 | 35.0deg | dart | 15.10 | 3.30 | 215 | 0 | 1.87 | 0.00 | 0.49 | ground |
| 1.0 | 35.0deg | glide | 13.44 | 5.25 | 192 | 0 | 30.57 | 12.17 | 5.45 | ground |
| 1.0 | 35.0deg | jet | 16.57 | 3.34 | 230 | 0 | 1.74 | 0.00 | 0.54 | ground |
| 1.0 | 35.0deg | lock | 19.57 | 3.77 | 260 | 0 | 4.31 | 0.00 | 0.49 | ground |
| 1.0 | 35.0deg | squid | 26.16 | 6.44 | 323 | 0 | 14.99 | 3.47 | 2.30 | ground |
| 1.0 | 35.0deg | hawk | 14.85 | 3.31 | 212 | 0 | 10.09 | 1.01 | 1.29 | ground |
| 1.0 | 35.0deg | bat | 17.22 | 3.57 | 235 | 0 | 8.74 | 0.09 | 1.02 | ground |
| 1.0 | 55.0deg | dart | 3.41 | 3.03 | 101 | 0 | 1.94 | 0.00 | 0.62 | ground |
| 1.0 | 55.0deg | glide | 12.85 | 5.80 | 187 | 0 | 31.90 | 12.83 | 5.67 | ground |
| 1.0 | 55.0deg | jet | 4.13 | 2.97 | 109 | 0 | 1.81 | 0.00 | 0.66 | ground |
| 1.0 | 55.0deg | lock | 6.71 | 3.06 | 134 | 0 | 4.47 | 0.00 | 0.78 | ground |
| 1.0 | 55.0deg | squid | 15.14 | 5.75 | 215 | 0 | 15.60 | 3.82 | 2.46 | ground |
| 1.0 | 55.0deg | hawk | 7.53 | 3.12 | 142 | 0 | 10.48 | 1.23 | 1.40 | ground |
| 1.0 | 55.0deg | bat | 4.51 | 2.98 | 112 | 0 | 9.07 | 0.15 | 1.32 | ground |

### スイープ詳細（yard）
| charge | elevation | preset | distance_m | flight_time_s | score | thermal_combo | max_flex_deg | plastic_flex_deg | max_twist_deg | end_reason |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 0.2 | 0.0deg | dart | 17.15 | 3.65 | 186 | 0 | 0.20 | 0.00 | 0.01 | ground |
| 0.2 | 0.0deg | glide | 16.26 | 3.40 | 177 | 0 | 2.92 | 0.00 | 0.16 | ground |
| 0.2 | 0.0deg | jet | 7.96 | 1.54 | 94 | 0 | 0.18 | 0.00 | 0.11 | ground |
| 0.2 | 0.0deg | lock | 9.32 | 1.76 | 108 | 0 | 0.46 | 0.00 | 0.08 | ground |
| 0.2 | 0.0deg | squid | 15.99 | 3.54 | 174 | 0 | 1.61 | 0.00 | 0.00 | ground |
| 0.2 | 0.0deg | hawk | 7.41 | 1.44 | 89 | 0 | 1.07 | 0.00 | 0.19 | ground |
| 0.2 | 0.0deg | bat | 7.72 | 1.49 | 92 | 0 | 0.93 | 0.00 | 0.22 | ground |
| 0.2 | 8.6deg | dart | 11.37 | 2.28 | 129 | 0 | 0.20 | 0.00 | 0.05 | ground |
| 0.2 | 8.6deg | glide | 10.04 | 1.94 | 115 | 0 | 2.96 | 0.00 | 0.30 | ground |
| 0.2 | 8.6deg | jet | 7.76 | 1.60 | 92 | 0 | 0.19 | 0.00 | 0.12 | ground |
| 0.2 | 8.6deg | lock | 8.88 | 1.75 | 104 | 0 | 0.47 | 0.00 | 0.11 | ground |
| 0.2 | 8.6deg | squid | 15.87 | 3.58 | 174 | 0 | 1.65 | 0.00 | 0.00 | ground |
| 0.2 | 8.6deg | hawk | 7.15 | 1.47 | 86 | 0 | 1.10 | 0.00 | 0.21 | ground |
| 0.2 | 8.6deg | bat | 7.54 | 1.53 | 90 | 0 | 0.96 | 0.00 | 0.24 | ground |
| 0.2 | 20.0deg | dart | 7.79 | 1.76 | 94 | 0 | 0.21 | 0.00 | 0.12 | ground |
| 0.2 | 20.0deg | glide | 7.23 | 1.61 | 88 | 0 | 3.02 | 0.00 | 0.54 | ground |
| 0.2 | 20.0deg | jet | 6.42 | 1.50 | 80 | 0 | 0.20 | 0.00 | 0.14 | ground |
| 0.2 | 20.0deg | lock | 7.64 | 1.66 | 92 | 0 | 0.49 | 0.00 | 0.16 | ground |
| 0.2 | 20.0deg | squid | 13.98 | 3.29 | 156 | 0 | 1.69 | 0.00 | 0.08 | ground |
| 0.2 | 20.0deg | hawk | 6.22 | 1.47 | 78 | 0 | 1.15 | 0.00 | 0.25 | ground |
| 0.2 | 20.0deg | bat | 6.62 | 1.52 | 82 | 0 | 1.00 | 0.00 | 0.28 | ground |
| 0.2 | 35.0deg | dart | 4.50 | 1.36 | 62 | 0 | 0.22 | 0.00 | 0.15 | ground |
| 0.2 | 35.0deg | glide | 3.60 | 1.33 | 53 | 0 | 3.08 | 0.00 | 0.60 | ground |
| 0.2 | 35.0deg | jet | 4.06 | 1.29 | 57 | 0 | 0.21 | 0.00 | 0.14 | ground |
| 0.2 | 35.0deg | lock | 5.40 | 1.47 | 71 | 0 | 0.52 | 0.00 | 0.20 | ground |
| 0.2 | 35.0deg | squid | 5.32 | 1.50 | 70 | 0 | 1.74 | 0.00 | 0.32 | ground |
| 0.2 | 35.0deg | hawk | 3.71 | 1.32 | 54 | 0 | 1.20 | 0.00 | 0.27 | ground |
| 0.2 | 35.0deg | bat | 4.43 | 1.38 | 61 | 0 | 1.05 | 0.00 | 0.32 | ground |
| 0.2 | 55.0deg | dart | 1.14 | 1.36 | 29 | 0 | 0.23 | 0.00 | 0.13 | ground |
| 0.2 | 55.0deg | glide | 1.18 | 1.46 | 29 | 0 | 3.16 | 0.00 | 0.51 | ground |
| 0.2 | 55.0deg | jet | 0.88 | 1.37 | 26 | 0 | 0.22 | 0.00 | 0.12 | ground |
| 0.2 | 55.0deg | lock | 1.93 | 1.33 | 37 | 0 | 0.54 | 0.00 | 0.20 | ground |
| 0.2 | 55.0deg | squid | 1.46 | 1.39 | 32 | 0 | 1.80 | 0.00 | 0.33 | ground |
| 0.2 | 55.0deg | hawk | 1.21 | 1.41 | 29 | 0 | 1.27 | 0.00 | 0.23 | ground |
| 0.2 | 55.0deg | bat | 0.98 | 1.39 | 27 | 0 | 1.10 | 0.00 | 0.27 | ground |
| 0.4 | 0.0deg | dart | 28.15 | 6.50 | 296 | 0 | 0.38 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | glide | 40.65 | 8.28 | 421 | 0 | 5.64 | 0.04 | 0.20 | ground |
| 0.4 | 0.0deg | jet | 15.77 | 2.69 | 172 | 0 | 0.35 | 0.00 | 0.07 | ground |
| 0.4 | 0.0deg | lock | 22.07 | 4.33 | 235 | 0 | 0.89 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | squid | 31.57 | 6.85 | 330 | 0 | 3.14 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | hawk | 18.67 | 3.51 | 201 | 0 | 2.09 | 0.00 | 0.02 | ground |
| 0.4 | 0.0deg | bat | 19.14 | 3.63 | 206 | 0 | 1.82 | 0.00 | 0.01 | ground |
| 0.4 | 8.6deg | dart | 28.36 | 6.46 | 300 | 0 | 0.39 | 0.00 | 0.01 | ground |
| 0.4 | 8.6deg | glide | 40.32 | 8.29 | 419 | 0 | 5.73 | 0.05 | 0.21 | ground |
| 0.4 | 8.6deg | jet | 13.78 | 2.43 | 153 | 0 | 0.36 | 0.00 | 0.12 | ground |
| 0.4 | 8.6deg | lock | 22.36 | 4.44 | 239 | 0 | 0.91 | 0.00 | 0.01 | ground |
| 0.4 | 8.6deg | squid | 32.17 | 7.04 | 338 | 0 | 3.20 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | hawk | 14.61 | 2.62 | 162 | 0 | 2.15 | 0.00 | 0.09 | ground |
| 0.4 | 8.6deg | bat | 15.67 | 2.82 | 172 | 0 | 1.87 | 0.00 | 0.10 | ground |
| 0.4 | 20.0deg | dart | 13.99 | 2.77 | 158 | 0 | 0.41 | 0.00 | 0.11 | ground |
| 0.4 | 20.0deg | glide | 20.86 | 4.30 | 226 | 0 | 5.83 | 0.08 | 0.33 | ground |
| 0.4 | 20.0deg | jet | 10.91 | 2.15 | 126 | 0 | 0.38 | 0.00 | 0.17 | ground |
| 0.4 | 20.0deg | lock | 14.62 | 2.76 | 164 | 0 | 0.95 | 0.00 | 0.10 | ground |
| 0.4 | 20.0deg | squid | 27.36 | 6.12 | 291 | 0 | 3.27 | 0.00 | 0.01 | ground |
| 0.4 | 20.0deg | hawk | 10.62 | 2.05 | 123 | 0 | 2.23 | 0.00 | 0.24 | ground |
| 0.4 | 20.0deg | bat | 11.21 | 2.16 | 129 | 0 | 1.94 | 0.00 | 0.28 | ground |
| 0.4 | 35.0deg | dart | 6.49 | 1.71 | 84 | 0 | 0.43 | 0.00 | 0.19 | ground |
| 0.4 | 35.0deg | glide | 6.36 | 1.73 | 83 | 0 | 5.94 | 0.11 | 0.83 | ground |
| 0.4 | 35.0deg | jet | 6.35 | 1.65 | 82 | 0 | 0.40 | 0.00 | 0.19 | ground |
| 0.4 | 35.0deg | lock | 8.56 | 1.96 | 105 | 0 | 0.99 | 0.00 | 0.24 | ground |
| 0.4 | 35.0deg | squid | 8.19 | 1.98 | 101 | 0 | 3.35 | 0.00 | 0.33 | ground |
| 0.4 | 35.0deg | hawk | 6.99 | 1.78 | 89 | 0 | 2.31 | 0.00 | 0.34 | ground |
| 0.4 | 35.0deg | bat | 7.42 | 1.83 | 93 | 0 | 2.02 | 0.00 | 0.40 | ground |
| 0.4 | 55.0deg | dart | 1.84 | 1.61 | 38 | 0 | 0.45 | 0.00 | 0.18 | ground |
| 0.4 | 55.0deg | glide | 2.43 | 1.69 | 44 | 0 | 6.06 | 0.14 | 0.78 | ground |
| 0.4 | 55.0deg | jet | 1.72 | 1.60 | 37 | 0 | 0.42 | 0.00 | 0.17 | ground |
| 0.4 | 55.0deg | lock | 2.97 | 1.57 | 50 | 0 | 1.04 | 0.00 | 0.28 | ground |
| 0.4 | 55.0deg | squid | 2.26 | 1.64 | 43 | 0 | 3.44 | 0.00 | 0.46 | ground |
| 0.4 | 55.0deg | hawk | 2.10 | 1.65 | 41 | 0 | 2.42 | 0.00 | 0.33 | ground |
| 0.4 | 55.0deg | bat | 1.92 | 1.61 | 39 | 0 | 2.11 | 0.00 | 0.39 | ground |
| 0.6 | 0.0deg | dart | 28.40 | 8.09 | 303 | 0 | 0.68 | 0.00 | 0.04 | ground |
| 0.6 | 0.0deg | glide | 92.36 | 17.65 | 1266 | 2 | 10.16 | 1.88 | 0.88 | obstacle |
| 0.6 | 0.0deg | jet | 23.11 | 3.86 | 247 | 0 | 0.63 | 0.00 | 0.14 | ground |
| 0.6 | 0.0deg | lock | 29.97 | 7.01 | 316 | 0 | 1.57 | 0.00 | 0.03 | ground |
| 0.6 | 0.0deg | squid | 99.12 | 23.07 | 1333 | 2 | 5.53 | 0.00 | 0.05 | ground |
| 0.6 | 0.0deg | hawk | 27.71 | 5.57 | 293 | 0 | 3.72 | 0.00 | 0.04 | ground |
| 0.6 | 0.0deg | bat | 20.87 | 4.81 | 225 | 0 | 3.24 | 0.00 | 0.04 | ground |
| 0.6 | 8.6deg | dart | 30.34 | 8.20 | 324 | 0 | 0.70 | 0.00 | 0.06 | ground |
| 0.6 | 8.6deg | glide | 53.59 | 10.61 | 556 | 0 | 10.35 | 1.99 | 0.92 | ground |
| 0.6 | 8.6deg | jet | 19.55 | 3.26 | 214 | 0 | 0.65 | 0.00 | 0.19 | ground |
| 0.6 | 8.6deg | lock | 30.48 | 6.91 | 324 | 0 | 1.62 | 0.00 | 0.04 | ground |
| 0.6 | 8.6deg | squid | 110.63 | 24.40 | 1455 | 2 | 5.63 | 0.00 | 0.04 | ground |
| 0.6 | 8.6deg | hawk | 25.85 | 4.87 | 277 | 0 | 3.81 | 0.00 | 0.10 | ground |
| 0.6 | 8.6deg | bat | 22.92 | 4.25 | 247 | 0 | 3.32 | 0.00 | 0.12 | ground |
| 0.6 | 20.0deg | dart | 17.32 | 3.23 | 195 | 0 | 0.72 | 0.00 | 0.15 | ground |
| 0.6 | 20.0deg | glide | 18.50 | 3.41 | 206 | 0 | 10.58 | 2.12 | 0.97 | ground |
| 0.6 | 20.0deg | jet | 15.19 | 2.76 | 173 | 0 | 0.67 | 0.00 | 0.23 | ground |
| 0.6 | 20.0deg | lock | 25.45 | 4.94 | 275 | 0 | 1.67 | 0.00 | 0.13 | ground |
| 0.6 | 20.0deg | squid | 52.27 | 11.37 | 544 | 0 | 5.75 | 0.00 | 0.08 | ground |
| 0.6 | 20.0deg | hawk | 15.18 | 2.73 | 172 | 0 | 3.92 | 0.00 | 0.27 | ground |
| 0.6 | 20.0deg | bat | 15.88 | 2.84 | 179 | 0 | 3.42 | 0.00 | 0.33 | ground |
| 0.6 | 35.0deg | dart | 7.89 | 1.98 | 101 | 0 | 0.75 | 0.00 | 0.25 | ground |
| 0.6 | 35.0deg | glide | 6.57 | 1.91 | 88 | 0 | 10.84 | 2.27 | 1.41 | ground |
| 0.6 | 35.0deg | jet | 8.41 | 1.98 | 106 | 0 | 0.70 | 0.00 | 0.25 | ground |
| 0.6 | 35.0deg | lock | 10.81 | 2.32 | 131 | 0 | 1.74 | 0.00 | 0.29 | ground |
| 0.6 | 35.0deg | squid | 8.59 | 2.11 | 108 | 0 | 5.89 | 0.00 | 0.45 | ground |
| 0.6 | 35.0deg | hawk | 8.76 | 2.09 | 110 | 0 | 4.05 | 0.00 | 0.43 | ground |
| 0.6 | 35.0deg | bat | 9.56 | 2.20 | 118 | 0 | 3.54 | 0.00 | 0.49 | ground |
| 0.6 | 55.0deg | dart | 2.17 | 1.87 | 45 | 0 | 0.79 | 0.00 | 0.24 | ground |
| 0.6 | 55.0deg | glide | 3.56 | 1.98 | 59 | 0 | 11.09 | 2.44 | 1.42 | ground |
| 0.6 | 55.0deg | jet | 2.33 | 1.86 | 47 | 0 | 0.73 | 0.00 | 0.23 | ground |
| 0.6 | 55.0deg | lock | 3.38 | 1.83 | 57 | 0 | 1.81 | 0.00 | 0.35 | ground |
| 0.6 | 55.0deg | squid | 2.46 | 1.93 | 48 | 0 | 6.03 | 0.00 | 0.58 | ground |
| 0.6 | 55.0deg | hawk | 3.34 | 1.91 | 57 | 0 | 4.20 | 0.00 | 0.44 | ground |
| 0.6 | 55.0deg | bat | 2.52 | 1.87 | 49 | 0 | 3.67 | 0.00 | 0.51 | ground |
| 0.8 | 0.0deg | dart | 43.07 | 11.45 | 610 | 1 | 1.12 | 0.00 | 0.15 | ground |
| 0.8 | 0.0deg | glide | 25.72 | 5.21 | 275 | 0 | 17.33 | 5.46 | 2.26 | ground |
| 0.8 | 0.0deg | jet | 29.65 | 5.03 | 319 | 0 | 1.04 | 0.00 | 0.19 | ground |
| 0.8 | 0.0deg | lock | 42.66 | 9.84 | 604 | 1 | 2.59 | 0.00 | 0.21 | ground |
| 0.8 | 0.0deg | squid | 135.40 | 26.73 | 1716 | 2 | 9.06 | 0.38 | 0.62 | ground |
| 0.8 | 0.0deg | hawk | 28.99 | 7.22 | 309 | 0 | 6.11 | 0.00 | 0.30 | ground |
| 0.8 | 0.0deg | bat | 21.51 | 4.40 | 234 | 0 | 5.32 | 0.00 | 0.33 | ground |
| 0.8 | 8.6deg | dart | 43.41 | 11.36 | 613 | 1 | 1.14 | 0.00 | 0.14 | ground |
| 0.8 | 8.6deg | glide | 27.13 | 5.64 | 292 | 0 | 17.70 | 5.67 | 2.30 | ground |
| 0.8 | 8.6deg | jet | 27.79 | 4.51 | 452 | 1 | 1.06 | 0.00 | 0.25 | ground |
| 0.8 | 8.6deg | lock | 44.39 | 10.24 | 623 | 1 | 2.66 | 0.00 | 0.20 | ground |
| 0.8 | 8.6deg | squid | 138.11 | 27.19 | 1744 | 2 | 9.23 | 0.43 | 0.64 | ground |
| 0.8 | 8.6deg | hawk | 31.59 | 7.02 | 337 | 0 | 6.24 | 0.00 | 0.30 | ground |
| 0.8 | 8.6deg | bat | 25.40 | 4.82 | 276 | 0 | 5.44 | 0.00 | 0.30 | ground |
| 0.8 | 20.0deg | dart | 21.95 | 3.86 | 245 | 0 | 1.18 | 0.00 | 0.18 | ground |
| 0.8 | 20.0deg | glide | 22.18 | 4.82 | 244 | 0 | 18.16 | 5.94 | 2.36 | ground |
| 0.8 | 20.0deg | jet | 20.87 | 3.53 | 235 | 0 | 1.10 | 0.00 | 0.29 | ground |
| 0.8 | 20.0deg | lock | 32.90 | 6.97 | 354 | 0 | 2.74 | 0.00 | 0.18 | ground |
| 0.8 | 20.0deg | squid | 134.14 | 26.73 | 1701 | 2 | 9.43 | 0.50 | 0.66 | ground |
| 0.8 | 20.0deg | hawk | 21.84 | 3.68 | 243 | 0 | 6.40 | 0.00 | 0.30 | ground |
| 0.8 | 20.0deg | bat | 21.31 | 3.62 | 237 | 0 | 5.58 | 0.00 | 0.43 | ground |
| 0.8 | 35.0deg | dart | 9.27 | 2.25 | 119 | 0 | 1.22 | 0.00 | 0.29 | ground |
| 0.8 | 35.0deg | glide | 7.20 | 2.16 | 96 | 0 | 18.74 | 6.26 | 2.45 | ground |
| 0.8 | 35.0deg | jet | 10.65 | 2.33 | 133 | 0 | 1.14 | 0.00 | 0.30 | ground |
| 0.8 | 35.0deg | lock | 13.15 | 2.67 | 158 | 0 | 2.83 | 0.00 | 0.33 | ground |
| 0.8 | 35.0deg | squid | 9.30 | 2.31 | 119 | 0 | 9.66 | 0.59 | 0.69 | ground |
| 0.8 | 35.0deg | hawk | 10.81 | 2.41 | 135 | 0 | 6.60 | 0.00 | 0.50 | ground |
| 0.8 | 35.0deg | bat | 12.07 | 2.58 | 147 | 0 | 5.76 | 0.00 | 0.58 | ground |
| 0.8 | 55.0deg | dart | 2.55 | 2.14 | 53 | 0 | 1.27 | 0.00 | 0.30 | ground |
| 0.8 | 55.0deg | glide | 5.14 | 2.32 | 76 | 0 | 19.44 | 6.60 | 2.58 | ground |
| 0.8 | 55.0deg | jet | 2.95 | 2.12 | 57 | 0 | 1.19 | 0.00 | 0.29 | ground |
| 0.8 | 55.0deg | lock | 3.90 | 2.09 | 66 | 0 | 2.94 | 0.00 | 0.42 | ground |
| 0.8 | 55.0deg | squid | 2.79 | 2.24 | 55 | 0 | 9.90 | 0.72 | 0.83 | ground |
| 0.8 | 55.0deg | hawk | 4.48 | 2.17 | 72 | 0 | 6.82 | 0.00 | 0.54 | ground |
| 0.8 | 55.0deg | bat | 3.30 | 2.12 | 60 | 0 | 5.95 | 0.00 | 0.64 | ground |
| 1.0 | 0.0deg | dart | 52.64 | 12.53 | 711 | 1 | 1.73 | 0.00 | 0.31 | ground |
| 1.0 | 0.0deg | glide | 11.22 | 2.77 | 129 | 0 | 27.99 | 10.90 | 4.71 | ground |
| 1.0 | 0.0deg | jet | 36.31 | 7.01 | 539 | 1 | 1.61 | 0.00 | 0.27 | ground |
| 1.0 | 0.0deg | lock | 46.64 | 10.43 | 647 | 1 | 4.02 | 0.00 | 0.45 | ground |
| 1.0 | 0.0deg | squid | 121.92 | 24.14 | 1576 | 2 | 14.25 | 2.79 | 1.86 | ground |
| 1.0 | 0.0deg | hawk | 35.73 | 7.99 | 379 | 0 | 9.52 | 0.62 | 1.02 | ground |
| 1.0 | 0.0deg | bat | 20.82 | 4.56 | 225 | 0 | 8.23 | 0.03 | 0.78 | ground |
| 1.0 | 8.6deg | dart | 54.67 | 13.12 | 734 | 1 | 1.77 | 0.00 | 0.29 | ground |
| 1.0 | 8.6deg | glide | 11.06 | 2.91 | 130 | 0 | 28.66 | 11.24 | 4.76 | ground |
| 1.0 | 8.6deg | jet | 46.66 | 10.14 | 649 | 1 | 1.64 | 0.00 | 0.26 | ground |
| 1.0 | 8.6deg | lock | 49.65 | 11.39 | 682 | 1 | 4.10 | 0.00 | 0.43 | ground |
| 1.0 | 8.6deg | squid | 121.39 | 24.13 | 1571 | 2 | 14.51 | 2.97 | 1.89 | ground |
| 1.0 | 8.6deg | hawk | 43.52 | 9.65 | 615 | 1 | 9.70 | 0.73 | 1.05 | ground |
| 1.0 | 8.6deg | bat | 23.76 | 7.44 | 414 | 1 | 8.39 | 0.05 | 0.78 | ground |
| 1.0 | 20.0deg | dart | 40.99 | 9.48 | 591 | 1 | 1.82 | 0.00 | 0.28 | ground |
| 1.0 | 20.0deg | glide | 8.66 | 2.60 | 108 | 0 | 29.51 | 11.66 | 4.83 | ground |
| 1.0 | 20.0deg | jet | 30.05 | 4.80 | 482 | 1 | 1.69 | 0.00 | 0.31 | ground |
| 1.0 | 20.0deg | lock | 45.81 | 10.70 | 637 | 1 | 4.21 | 0.00 | 0.40 | ground |
| 1.0 | 20.0deg | squid | 107.08 | 21.96 | 1423 | 2 | 14.84 | 3.20 | 1.93 | obstacle |
| 1.0 | 20.0deg | hawk | 35.42 | 6.50 | 532 | 1 | 9.94 | 0.86 | 1.09 | ground |
| 1.0 | 20.0deg | bat | 27.30 | 4.69 | 451 | 1 | 8.60 | 0.07 | 0.79 | ground |
| 1.0 | 35.0deg | dart | 11.62 | 2.60 | 297 | 1 | 1.88 | 0.00 | 0.33 | ground |
| 1.0 | 35.0deg | glide | 5.28 | 2.49 | 75 | 0 | 30.50 | 12.16 | 4.95 | ground |
| 1.0 | 35.0deg | jet | 14.19 | 2.79 | 323 | 1 | 1.75 | 0.00 | 0.35 | ground |
| 1.0 | 35.0deg | lock | 17.38 | 3.25 | 205 | 0 | 4.35 | 0.00 | 0.39 | ground |
| 1.0 | 35.0deg | squid | 11.65 | 2.79 | 144 | 0 | 15.21 | 3.46 | 2.00 | ground |
| 1.0 | 35.0deg | hawk | 14.98 | 2.95 | 180 | 0 | 10.22 | 1.03 | 1.16 | ground |
| 1.0 | 35.0deg | bat | 16.59 | 3.15 | 347 | 1 | 8.85 | 0.11 | 0.83 | ground |
| 1.0 | 55.0deg | dart | 3.23 | 2.38 | 64 | 0 | 1.94 | 0.00 | 0.35 | ground |
| 1.0 | 55.0deg | glide | 6.49 | 3.31 | 89 | 0 | 31.60 | 12.71 | 5.15 | ground |
| 1.0 | 55.0deg | jet | 3.80 | 2.36 | 71 | 0 | 1.81 | 0.00 | 0.35 | ground |
| 1.0 | 55.0deg | lock | 4.81 | 2.33 | 80 | 0 | 4.49 | 0.00 | 0.49 | ground |
| 1.0 | 55.0deg | squid | 3.61 | 2.70 | 65 | 0 | 15.60 | 3.77 | 2.11 | ground |
| 1.0 | 55.0deg | hawk | 5.56 | 2.39 | 87 | 0 | 10.52 | 1.21 | 1.24 | ground |
| 1.0 | 55.0deg | bat | 4.41 | 2.33 | 76 | 0 | 9.11 | 0.16 | 0.90 | ground |

### スイープ詳細（gym）
| charge | elevation | preset | distance_m | flight_time_s | score | thermal_combo | max_flex_deg | plastic_flex_deg | max_twist_deg | end_reason |
| ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 0.2 | 0.0deg | dart | 69.55 | 13.92 | 763 | 0 | 0.19 | 0.00 | 0.00 | ground |
| 0.2 | 0.0deg | glide | 78.36 | 15.37 | 851 | 0 | 2.67 | 0.00 | 0.01 | ground |
| 0.2 | 0.0deg | jet | 30.16 | 4.51 | 369 | 0 | 0.18 | 0.00 | 0.31 | ground |
| 0.2 | 0.0deg | lock | 61.42 | 11.62 | 682 | 0 | 0.44 | 0.00 | 0.02 | ground |
| 0.2 | 0.0deg | squid | 64.90 | 13.66 | 717 | 0 | 1.50 | 0.00 | 0.00 | ground |
| 0.2 | 0.0deg | hawk | 50.86 | 9.06 | 576 | 0 | 1.03 | 0.00 | 0.19 | ground |
| 0.2 | 0.0deg | bat | 31.08 | 5.00 | 378 | 0 | 0.90 | 0.00 | 0.43 | ground |
| 0.2 | 8.6deg | dart | 67.39 | 13.65 | 742 | 0 | 0.20 | 0.00 | 0.01 | ground |
| 0.2 | 8.6deg | glide | 75.81 | 14.90 | 826 | 0 | 2.72 | 0.00 | 0.13 | ground |
| 0.2 | 8.6deg | jet | 26.33 | 4.08 | 331 | 0 | 0.18 | 0.00 | 0.37 | ground |
| 0.2 | 8.6deg | lock | 59.40 | 11.31 | 662 | 0 | 0.46 | 0.00 | 0.06 | ground |
| 0.2 | 8.6deg | squid | 64.14 | 13.55 | 709 | 0 | 1.54 | 0.00 | 0.00 | ground |
| 0.2 | 8.6deg | hawk | 41.38 | 7.16 | 482 | 0 | 1.06 | 0.00 | 0.28 | ground |
| 0.2 | 8.6deg | bat | 24.55 | 4.11 | 313 | 0 | 0.93 | 0.00 | 0.70 | ground |
| 0.2 | 20.0deg | dart | 59.52 | 12.13 | 664 | 0 | 0.21 | 0.00 | 0.09 | ground |
| 0.2 | 20.0deg | glide | 66.33 | 12.86 | 732 | 0 | 2.80 | 0.00 | 0.50 | ground |
| 0.2 | 20.0deg | jet | 20.63 | 3.49 | 275 | 0 | 0.19 | 0.00 | 0.45 | ground |
| 0.2 | 20.0deg | lock | 53.81 | 10.32 | 607 | 0 | 0.48 | 0.00 | 0.14 | ground |
| 0.2 | 20.0deg | squid | 62.56 | 13.28 | 694 | 0 | 1.59 | 0.00 | 0.01 | ground |
| 0.2 | 20.0deg | hawk | 23.24 | 3.93 | 301 | 0 | 1.11 | 0.00 | 0.54 | ground |
| 0.2 | 20.0deg | bat | 18.78 | 3.48 | 256 | 0 | 0.97 | 0.00 | 0.90 | ground |
| 0.2 | 35.0deg | dart | 18.34 | 3.40 | 253 | 0 | 0.22 | 0.00 | 0.37 | ground |
| 0.2 | 35.0deg | glide | 10.06 | 2.73 | 170 | 0 | 2.92 | 0.00 | 2.22 | ground |
| 0.2 | 35.0deg | jet | 12.73 | 2.73 | 197 | 0 | 0.21 | 0.00 | 0.57 | ground |
| 0.2 | 35.0deg | lock | 32.98 | 6.08 | 399 | 0 | 0.51 | 0.00 | 0.33 | ground |
| 0.2 | 35.0deg | squid | 53.57 | 11.49 | 605 | 0 | 1.66 | 0.00 | 0.29 | ground |
| 0.2 | 35.0deg | hawk | 13.12 | 2.92 | 201 | 0 | 1.18 | 0.00 | 0.87 | ground |
| 0.2 | 35.0deg | bat | 12.09 | 2.92 | 190 | 0 | 1.03 | 0.00 | 1.10 | ground |
| 0.2 | 55.0deg | dart | 5.30 | 2.57 | 123 | 0 | 0.23 | 0.00 | 0.61 | ground |
| 0.2 | 55.0deg | glide | 0.41 | 1.21 | 74 | 0 | 3.05 | 0.00 | 0.00 | ground |
| 0.2 | 55.0deg | jet | 3.55 | 2.46 | 106 | 0 | 0.22 | 0.00 | 0.66 | ground |
| 0.2 | 55.0deg | lock | 9.61 | 2.77 | 166 | 0 | 0.53 | 0.00 | 0.71 | ground |
| 0.2 | 55.0deg | squid | 0.65 | 1.14 | 77 | 0 | 1.74 | 0.00 | 0.00 | ground |
| 0.2 | 55.0deg | hawk | 0.49 | 1.17 | 75 | 0 | 1.25 | 0.00 | 0.00 | ground |
| 0.2 | 55.0deg | bat | 0.48 | 1.13 | 75 | 0 | 1.08 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | dart | 73.64 | 14.57 | 804 | 0 | 0.38 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | glide | 84.51 | 16.34 | 913 | 0 | 5.26 | 0.00 | 0.15 | ground |
| 0.4 | 0.0deg | jet | 63.00 | 10.81 | 698 | 0 | 0.35 | 0.00 | 0.06 | ground |
| 0.4 | 0.0deg | lock | 65.83 | 12.31 | 726 | 0 | 0.87 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | squid | 68.57 | 14.29 | 753 | 0 | 2.96 | 0.00 | 0.00 | ground |
| 0.4 | 0.0deg | hawk | 61.01 | 10.96 | 678 | 0 | 2.03 | 0.00 | 0.05 | ground |
| 0.4 | 0.0deg | bat | 54.67 | 10.30 | 614 | 0 | 1.77 | 0.00 | 0.06 | ground |
| 0.4 | 8.6deg | dart | 71.80 | 14.39 | 786 | 0 | 0.39 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | glide | 82.73 | 16.10 | 896 | 0 | 5.37 | 0.00 | 0.17 | ground |
| 0.4 | 8.6deg | jet | 38.19 | 5.72 | 450 | 0 | 0.36 | 0.00 | 0.23 | ground |
| 0.4 | 8.6deg | lock | 64.67 | 12.20 | 715 | 0 | 0.90 | 0.00 | 0.02 | ground |
| 0.4 | 8.6deg | squid | 67.82 | 14.21 | 747 | 0 | 3.02 | 0.00 | 0.00 | ground |
| 0.4 | 8.6deg | hawk | 57.84 | 10.40 | 647 | 0 | 2.09 | 0.00 | 0.13 | ground |
| 0.4 | 8.6deg | bat | 51.36 | 9.43 | 582 | 0 | 1.82 | 0.00 | 0.17 | ground |
| 0.4 | 20.0deg | dart | 65.84 | 13.42 | 728 | 0 | 0.40 | 0.00 | 0.06 | ground |
| 0.4 | 20.0deg | glide | 75.51 | 14.70 | 825 | 0 | 5.52 | 0.01 | 0.35 | ground |
| 0.4 | 20.0deg | jet | 27.02 | 4.29 | 340 | 0 | 0.38 | 0.00 | 0.40 | ground |
| 0.4 | 20.0deg | lock | 60.46 | 11.54 | 675 | 0 | 0.93 | 0.00 | 0.09 | ground |
| 0.4 | 20.0deg | squid | 65.96 | 13.94 | 730 | 0 | 3.11 | 0.00 | 0.00 | ground |
| 0.4 | 20.0deg | hawk | 39.46 | 6.58 | 464 | 0 | 2.17 | 0.00 | 0.31 | ground |
| 0.4 | 20.0deg | bat | 24.70 | 4.27 | 317 | 0 | 1.89 | 0.00 | 0.76 | ground |
| 0.4 | 35.0deg | dart | 21.57 | 3.85 | 287 | 0 | 0.43 | 0.00 | 0.33 | ground |
| 0.4 | 35.0deg | glide | 11.71 | 3.00 | 189 | 0 | 5.72 | 0.05 | 2.27 | ground |
| 0.4 | 35.0deg | jet | 15.97 | 3.13 | 231 | 0 | 0.40 | 0.00 | 0.56 | ground |
| 0.4 | 35.0deg | lock | 43.23 | 8.18 | 504 | 0 | 0.98 | 0.00 | 0.28 | ground |
| 0.4 | 35.0deg | squid | 56.94 | 12.12 | 641 | 0 | 3.23 | 0.00 | 0.29 | ground |
| 0.4 | 35.0deg | hawk | 17.76 | 3.48 | 249 | 0 | 2.27 | 0.00 | 0.78 | ground |
| 0.4 | 35.0deg | bat | 15.05 | 3.33 | 222 | 0 | 1.98 | 0.00 | 1.06 | ground |
| 0.4 | 55.0deg | dart | 5.51 | 2.76 | 128 | 0 | 0.45 | 0.00 | 0.62 | ground |
| 0.4 | 55.0deg | glide | 5.69 | 2.90 | 130 | 0 | 5.95 | 0.11 | 2.39 | ground |
| 0.4 | 55.0deg | jet | 4.29 | 2.66 | 116 | 0 | 0.42 | 0.00 | 0.67 | ground |
| 0.4 | 55.0deg | lock | 10.00 | 2.95 | 173 | 0 | 1.03 | 0.00 | 0.73 | ground |
| 0.4 | 55.0deg | squid | 14.95 | 3.77 | 222 | 0 | 3.36 | 0.00 | 0.89 | ground |
| 0.4 | 55.0deg | hawk | 7.25 | 2.91 | 145 | 0 | 2.38 | 0.00 | 1.03 | ground |
| 0.4 | 55.0deg | bat | 4.39 | 2.76 | 117 | 0 | 2.08 | 0.00 | 1.30 | ground |
| 0.6 | 0.0deg | dart | 76.28 | 15.01 | 831 | 0 | 0.67 | 0.00 | 0.03 | ground |
| 0.6 | 0.0deg | glide | 79.21 | 15.16 | 861 | 0 | 9.65 | 1.69 | 0.85 | ground |
| 0.6 | 0.0deg | jet | 68.74 | 11.88 | 755 | 0 | 0.62 | 0.00 | 0.04 | ground |
| 0.6 | 0.0deg | lock | 68.70 | 12.76 | 755 | 0 | 1.55 | 0.00 | 0.04 | ground |
| 0.6 | 0.0deg | squid | 71.23 | 14.73 | 781 | 0 | 5.28 | 0.00 | 0.08 | ground |
| 0.6 | 0.0deg | hawk | 63.83 | 11.37 | 706 | 0 | 3.62 | 0.00 | 0.07 | ground |
| 0.6 | 0.0deg | bat | 56.04 | 10.68 | 628 | 0 | 3.16 | 0.00 | 0.07 | ground |
| 0.6 | 8.6deg | dart | 73.67 | 14.70 | 807 | 0 | 0.69 | 0.00 | 0.03 | ground |
| 0.6 | 8.6deg | glide | 75.85 | 14.60 | 829 | 0 | 9.87 | 1.80 | 0.89 | ground |
| 0.6 | 8.6deg | jet | 42.19 | 6.28 | 491 | 0 | 0.64 | 0.00 | 0.22 | ground |
| 0.6 | 8.6deg | lock | 66.95 | 12.55 | 740 | 0 | 1.59 | 0.00 | 0.05 | ground |
| 0.6 | 8.6deg | squid | 70.38 | 14.67 | 774 | 0 | 5.39 | 0.00 | 0.07 | ground |
| 0.6 | 8.6deg | hawk | 59.41 | 10.57 | 664 | 0 | 3.71 | 0.00 | 0.17 | ground |
| 0.6 | 8.6deg | bat | 51.26 | 9.21 | 582 | 0 | 3.24 | 0.00 | 0.21 | ground |
| 0.6 | 20.0deg | dart | 64.45 | 13.00 | 717 | 0 | 0.71 | 0.00 | 0.11 | ground |
| 0.6 | 20.0deg | glide | 51.74 | 9.56 | 590 | 0 | 10.17 | 1.97 | 1.04 | ground |
| 0.6 | 20.0deg | jet | 28.50 | 4.50 | 357 | 0 | 0.67 | 0.00 | 0.42 | ground |
| 0.6 | 20.0deg | lock | 61.09 | 11.58 | 683 | 0 | 1.65 | 0.00 | 0.14 | ground |
| 0.6 | 20.0deg | squid | 67.37 | 14.21 | 746 | 0 | 5.54 | 0.00 | 0.10 | ground |
| 0.6 | 20.0deg | hawk | 31.99 | 5.14 | 392 | 0 | 3.83 | 0.00 | 0.38 | ground |
| 0.6 | 20.0deg | bat | 24.57 | 4.31 | 318 | 0 | 3.35 | 0.00 | 0.84 | ground |
| 0.6 | 35.0deg | dart | 18.50 | 3.58 | 259 | 0 | 0.75 | 0.00 | 0.45 | ground |
| 0.6 | 35.0deg | glide | 7.30 | 3.00 | 148 | 0 | 10.56 | 2.18 | 2.89 | ground |
| 0.6 | 35.0deg | jet | 16.40 | 3.26 | 238 | 0 | 0.70 | 0.00 | 0.59 | ground |
| 0.6 | 35.0deg | lock | 28.65 | 4.97 | 361 | 0 | 1.72 | 0.00 | 0.37 | ground |
| 0.6 | 35.0deg | squid | 47.53 | 10.18 | 550 | 0 | 5.73 | 0.00 | 0.56 | ground |
| 0.6 | 35.0deg | hawk | 15.42 | 3.34 | 229 | 0 | 3.99 | 0.00 | 0.91 | ground |
| 0.6 | 35.0deg | bat | 14.62 | 3.41 | 221 | 0 | 3.48 | 0.00 | 1.13 | ground |
| 0.6 | 55.0deg | dart | 4.60 | 2.97 | 272 | 1 | 0.78 | 0.00 | 0.64 | ground |
| 0.6 | 55.0deg | glide | 6.21 | 3.24 | 288 | 1 | 11.01 | 2.43 | 2.87 | ground |
| 0.6 | 55.0deg | jet | 4.20 | 2.88 | 268 | 1 | 0.73 | 0.00 | 0.69 | ground |
| 0.6 | 55.0deg | lock | 8.85 | 3.11 | 315 | 1 | 1.80 | 0.00 | 0.77 | ground |
| 0.6 | 55.0deg | squid | 0.97 | 1.70 | 236 | 1 | 5.95 | 0.00 | 0.18 | ground |
| 0.6 | 55.0deg | hawk | 9.01 | 3.18 | 316 | 1 | 4.16 | 0.00 | 1.02 | ground |
| 0.6 | 55.0deg | bat | 4.40 | 2.99 | 270 | 1 | 3.63 | 0.00 | 1.32 | ground |
| 0.8 | 0.0deg | dart | 80.07 | 15.54 | 870 | 0 | 1.11 | 0.00 | 0.16 | ground |
| 0.8 | 0.0deg | glide | 53.07 | 10.56 | 599 | 0 | 16.81 | 5.29 | 2.31 | ground |
| 0.8 | 0.0deg | jet | 74.08 | 12.70 | 808 | 0 | 1.03 | 0.00 | 0.14 | ground |
| 0.8 | 0.0deg | lock | 71.64 | 13.13 | 785 | 0 | 2.56 | 0.00 | 0.23 | ground |
| 0.8 | 0.0deg | squid | 73.16 | 14.95 | 802 | 0 | 8.75 | 0.29 | 0.66 | ground |
| 0.8 | 0.0deg | hawk | 67.38 | 11.85 | 742 | 0 | 5.98 | 0.00 | 0.33 | ground |
| 0.8 | 0.0deg | bat | 57.50 | 11.12 | 643 | 0 | 5.22 | 0.00 | 0.36 | ground |
| 0.8 | 8.6deg | dart | 76.43 | 15.12 | 836 | 0 | 1.13 | 0.00 | 0.15 | ground |
| 0.8 | 8.6deg | glide | 51.03 | 10.33 | 581 | 0 | 17.23 | 5.51 | 2.38 | ground |
| 0.8 | 8.6deg | jet | 53.66 | 8.08 | 607 | 0 | 1.06 | 0.00 | 0.14 | ground |
| 0.8 | 8.6deg | lock | 69.64 | 12.92 | 768 | 0 | 2.62 | 0.00 | 0.22 | ground |
| 0.8 | 8.6deg | squid | 72.37 | 14.92 | 796 | 0 | 8.93 | 0.34 | 0.68 | ground |
| 0.8 | 8.6deg | hawk | 62.80 | 11.06 | 699 | 0 | 6.12 | 0.00 | 0.33 | ground |
| 0.8 | 8.6deg | bat | 55.33 | 10.33 | 624 | 0 | 5.33 | 0.00 | 0.35 | ground |
| 0.8 | 20.0deg | dart | 63.87 | 12.68 | 714 | 0 | 1.17 | 0.00 | 0.15 | ground |
| 0.8 | 20.0deg | glide | 46.20 | 9.64 | 536 | 0 | 17.85 | 5.81 | 2.47 | ground |
| 0.8 | 20.0deg | jet | 30.99 | 4.78 | 384 | 0 | 1.09 | 0.00 | 0.42 | ground |
| 0.8 | 20.0deg | lock | 62.30 | 11.70 | 698 | 0 | 2.71 | 0.00 | 0.21 | ground |
| 0.8 | 20.0deg | squid | 68.17 | 14.25 | 757 | 0 | 9.17 | 0.42 | 0.72 | ground |
| 0.8 | 20.0deg | hawk | 31.93 | 5.07 | 394 | 0 | 6.30 | 0.00 | 0.47 | ground |
| 0.8 | 20.0deg | bat | 26.04 | 4.51 | 335 | 0 | 5.49 | 0.00 | 0.87 | ground |
| 0.8 | 35.0deg | dart | 17.87 | 3.59 | 406 | 1 | 1.22 | 0.00 | 0.51 | ground |
| 0.8 | 35.0deg | glide | 27.92 | 6.71 | 505 | 1 | 18.63 | 6.19 | 2.61 | ground |
| 0.8 | 35.0deg | jet | 17.37 | 3.42 | 401 | 1 | 1.13 | 0.00 | 0.61 | ground |
| 0.8 | 35.0deg | lock | 25.08 | 4.44 | 478 | 1 | 2.81 | 0.00 | 0.43 | ground |
| 0.8 | 35.0deg | squid | 42.26 | 9.07 | 650 | 1 | 9.47 | 0.53 | 0.79 | ground |
| 0.8 | 35.0deg | hawk | 15.13 | 3.40 | 379 | 1 | 6.52 | 0.00 | 0.98 | ground |
| 0.8 | 35.0deg | bat | 15.19 | 3.55 | 379 | 1 | 5.69 | 0.00 | 1.17 | ground |
| 0.8 | 55.0deg | dart | 4.79 | 3.18 | 278 | 1 | 1.27 | 0.00 | 0.66 | ground |
| 0.8 | 55.0deg | glide | 31.94 | 8.25 | 547 | 1 | 19.52 | 6.62 | 2.79 | ground |
| 0.8 | 55.0deg | jet | 4.85 | 3.08 | 279 | 1 | 1.18 | 0.00 | 0.71 | ground |
| 0.8 | 55.0deg | lock | 8.96 | 3.29 | 320 | 1 | 2.92 | 0.00 | 0.79 | ground |
| 0.8 | 55.0deg | squid | 1.16 | 2.29 | 241 | 1 | 9.82 | 0.72 | 0.88 | ground |
| 0.8 | 55.0deg | hawk | 9.97 | 3.41 | 330 | 1 | 6.76 | 0.00 | 1.03 | ground |
| 0.8 | 55.0deg | bat | 4.90 | 3.18 | 279 | 1 | 5.90 | 0.00 | 1.34 | ground |
| 1.0 | 0.0deg | dart | 83.67 | 16.07 | 905 | 0 | 1.72 | 0.00 | 0.32 | ground |
| 1.0 | 0.0deg | glide | 28.26 | 7.04 | 351 | 0 | 27.77 | 10.78 | 4.83 | ground |
| 1.0 | 0.0deg | jet | 78.16 | 13.11 | 849 | 0 | 1.60 | 0.00 | 0.29 | ground |
| 1.0 | 0.0deg | lock | 75.07 | 13.49 | 819 | 0 | 3.98 | 0.00 | 0.47 | ground |
| 1.0 | 0.0deg | squid | 63.58 | 13.08 | 706 | 0 | 13.88 | 2.74 | 1.93 | ground |
| 1.0 | 0.0deg | hawk | 69.94 | 12.03 | 767 | 0 | 9.34 | 0.57 | 1.04 | ground |
| 1.0 | 0.0deg | bat | 59.88 | 11.34 | 666 | 0 | 8.10 | 0.01 | 0.83 | ground |
| 1.0 | 8.6deg | dart | 82.33 | 15.98 | 896 | 0 | 1.75 | 0.00 | 0.31 | ground |
| 1.0 | 8.6deg | glide | 27.16 | 7.05 | 342 | 0 | 28.44 | 11.12 | 4.92 | ground |
| 1.0 | 8.6deg | jet | 73.45 | 12.27 | 806 | 0 | 1.63 | 0.00 | 0.28 | ground |
| 1.0 | 8.6deg | lock | 73.76 | 13.46 | 810 | 0 | 4.06 | 0.00 | 0.46 | ground |
| 1.0 | 8.6deg | squid | 62.16 | 12.96 | 694 | 0 | 14.16 | 2.91 | 1.98 | ground |
| 1.0 | 8.6deg | hawk | 67.90 | 11.79 | 750 | 0 | 9.53 | 0.67 | 1.09 | ground |
| 1.0 | 8.6deg | bat | 58.72 | 11.46 | 657 | 0 | 8.27 | 0.03 | 0.84 | ground |
| 1.0 | 20.0deg | dart | 67.86 | 13.37 | 906 | 1 | 1.81 | 0.00 | 0.31 | ground |
| 1.0 | 20.0deg | glide | 24.02 | 6.82 | 313 | 0 | 29.34 | 11.57 | 5.06 | ground |
| 1.0 | 20.0deg | jet | 35.78 | 5.31 | 584 | 1 | 1.68 | 0.00 | 0.40 | ground |
| 1.0 | 20.0deg | lock | 66.07 | 12.27 | 888 | 1 | 4.18 | 0.00 | 0.45 | ground |
| 1.0 | 20.0deg | squid | 58.05 | 12.37 | 806 | 1 | 14.54 | 3.15 | 2.06 | ground |
| 1.0 | 20.0deg | hawk | 36.14 | 5.59 | 587 | 1 | 9.79 | 0.82 | 1.15 | ground |
| 1.0 | 20.0deg | bat | 32.58 | 5.29 | 551 | 1 | 8.49 | 0.06 | 0.87 | ground |
| 1.0 | 35.0deg | dart | 19.08 | 3.74 | 421 | 1 | 1.87 | 0.00 | 0.52 | ground |
| 1.0 | 35.0deg | glide | 20.43 | 6.91 | 279 | 0 | 30.47 | 12.13 | 5.24 | ground |
| 1.0 | 35.0deg | jet | 19.30 | 3.64 | 424 | 1 | 1.74 | 0.00 | 0.62 | ground |
| 1.0 | 35.0deg | lock | 25.96 | 4.53 | 490 | 1 | 4.32 | 0.00 | 0.45 | ground |
| 1.0 | 35.0deg | squid | 42.20 | 9.52 | 650 | 1 | 15.01 | 3.45 | 2.17 | ground |
| 1.0 | 35.0deg | hawk | 17.41 | 3.65 | 404 | 1 | 10.11 | 1.00 | 1.23 | ground |
| 1.0 | 35.0deg | bat | 18.05 | 3.86 | 410 | 1 | 8.76 | 0.10 | 1.18 | ground |
| 1.0 | 55.0deg | dart | 5.58 | 3.35 | 290 | 1 | 1.94 | 0.00 | 0.67 | ground |
| 1.0 | 55.0deg | glide | 19.67 | 7.45 | 422 | 1 | 31.73 | 12.76 | 5.47 | ground |
| 1.0 | 55.0deg | jet | 5.83 | 3.26 | 293 | 1 | 1.81 | 0.00 | 0.72 | ground |
| 1.0 | 55.0deg | lock | 9.72 | 3.47 | 331 | 1 | 4.47 | 0.00 | 0.81 | ground |
| 1.0 | 55.0deg | squid | 29.85 | 8.78 | 529 | 1 | 15.54 | 3.78 | 2.32 | ground |
| 1.0 | 55.0deg | hawk | 10.31 | 3.53 | 336 | 1 | 10.46 | 1.21 | 1.34 | ground |
| 1.0 | 55.0deg | bat | 5.83 | 3.32 | 292 | 1 | 9.06 | 0.15 | 1.40 | ground |

## visual
- command: `node scripts/visual.mjs --out-dir reports\assets\2026-12-13-b4f0e35 --json-out reports\assets\2026-12-13-b4f0e35\_visual.json`
- started_at: 2026-12-13 08:16:44 JST
- finished_at: 2026-12-13 08:17:12 JST
- duration_ms: 28067.9
- exit_code: 0

### stdout
```text
VISUAL OK: 7 presets captured, aim=11.39fps (87.78ms), flight=13.11fps (76.29ms)
```
