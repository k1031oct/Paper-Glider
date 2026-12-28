# PAPER GLIDER（SURREAL SCHOOL LAB 03/06）

教室の窓から紙飛行機を投げ、校庭の上昇気流をつないで飛距離を競うゲーム。
飛び方は **4D Scale Space Engine の空間パケット格子（空気の流れ）** から計算する。

## 現在の状態

- itch.io で HTML5 版を公開中（任意課金 ¥100）
- 最新の更新は 2026-12-26（背景を写実的にする変更を main にマージ）

## 動かし方

```bash
npm install
npm run dev        # 開発サーバー
npm test           # 物理の自動テスト（Vitest）
npm run build      # dist/web へビルド
```

`?gfx=low` で軽量グラフィック（スマホは自動で low）。

## 操作（文字なし UI）

- 構え：画面を下へ引くとパワーサークル（1〜5段）が溜まる。左右に引くと向き。右下の弧で仰角 0〜90°。離すと投げる
- 飛行：画面の上半分を押すと機首上げ、下半分で機首下げ（後縁のエレベーター折り目を曲げる）
- 左下：機体の選択（DART / GLIDE）
- キーボード：Space 長押しで溜めて離す、↑↓ で仰角・機首、←→ で向き、1/2 で機体

## 構成

| 場所 | 中身 |
| :-- | :-- |
| `src/engine/` | 4D_SpaceEngine からのコピー（`SpacePacketGrid`, `MediumFluxSolver`, 型の一部）。以後このリポジトリで独立に改造する |
| `src/sim/AirField.ts` | 校庭の粗格子（48×20×24, 8m）。熱源 → U_vib → 密度差浮力（エンジン）＋ 粘性・卓越風への緩和・圧力投影・固体セル（追加） |
| `src/sim/GliderModel.ts` | 機体＝空力パネルの集まり。PLY（層の重なり）から質量・重心・慣性を出す。DART / GLIDE プリセット |
| `src/sim/GliderBody.ts` | 6自由度の剛体。パネルごとに格子の風をサンプルし、付着流/剥離流ブレンドの法線力で揚力・抗力・失速を出す |
| `src/sim/FlightSession.ts` | 構え→投擲パルス→飛行→着地、スコア、記録 |
| `src/render/` | Three.js 3D 表示（肩越し→チェイスカメラ、チョーク粉で気流を見せる、サーマルの輪） |
| `src/ui/` | ゴースト（自己ベストの記録再生）、風切り音 |

## Build & test pipeline

| command | what it does |
| --- | --- |
| `npm run check` | typecheck → unit/physics tests (Vitest) → web build (`dist/web`) |
| `npm run smoke` | builds the single-file `desktop/bundle.html`, opens it in headless Chromium (Playwright), throws a plane and waits for the result card |
| `npm run measure` | runs deterministic physics measurements for all preset planes across all stages and outputs raw tables |
| `npm run report` | runs `smoke` and `measure` and writes raw results to `reports/YYYY-MM-DD-<short-hash>.md` and `reports/latest.md` (see `AGENTS.md`) |
| `npm run build:win` | tests → web build → `bundle.html` + icon → `dotnet publish` win-x64 single exe → `dist/win-64/PaperGlider.exe` (Windows + .NET 10 SDK) |

The Windows wrapper (`desktop/`) is the same WebView2 setup as RULER FLICK: the bundle is embedded in the exe and served from `https://app.paperglider.local`. F11 toggles fullscreen. Close a running `PaperGlider.exe` before rebuilding.

## Stages & sharing (web trial)

- Stage 1 classroom window → schoolyard, stage 2 schoolyard podium (low, thermals needed), stage 3 gym roof → shopping street. Buttons at the top while aiming, keys 1/2/3, or `?stage=N`.
- Wingtip vortices: every plane (and the ghost) leaves two vortex lines; directly behind sinks, just outside the tips lifts.
- Result card: link button copies a replay URL (`#r=…`, no server); opening it, or pasting it into the game, plays it back and then lets you race it as a ghost. Film button records a GIF of the last flight (1.5× speed, 10 fps).
