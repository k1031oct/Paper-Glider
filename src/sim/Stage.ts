import type { V3 } from './vec';

/** 熱源（サーマルの発生源）。空間パケットの内部振動エネルギー U_vib を毎ステップ注入する */
export interface HeatSource {
  readonly id: string;
  readonly kind: 'incinerator' | 'asphalt' | 'vent' | 'roof';
  readonly pos: V3;
  readonly radius: number;
  /** 1秒あたりの U_vib 注入量（中心） */
  readonly power: number;
}

/** 固体の障害物（空気は通らず、機体はぶつかる） */
export interface BoxObstacle {
  readonly id: string;
  readonly kind: 'school' | 'gym' | 'shop' | 'tree' | 'wall' | 'podium';
  readonly min: V3;
  readonly max: V3;
}

/** ステージの投げる場所の種類（構えカメラ・演出用） */
export type LaunchKind = 'window' | 'ground' | 'roof';

export interface StageSpec {
  readonly id: string;
  /** 表示番号（1〜） */
  readonly index: number;
  readonly launchKind: LaunchKind;
  /** 空気の格子の中心（ステージごとに飛ぶ範囲へ寄せる） */
  readonly airCenter: V3;
  /** 熱源の強さの倍率（日差し・時間帯） */
  readonly heatScale: number;
  /** 投げる位置（窓辺の手元） */
  readonly launch: V3;
  /** 高度 10m での卓越風 [m/s] */
  readonly wind: V3;
  readonly heatSources: readonly HeatSource[];
  readonly obstacles: readonly BoxObstacle[];
}

/**
 * 世界はひとつ（シュール学園とその周り）。ステージは「投げる場所」が窓 → 校庭 → 体育館の屋根と外へ広がっていく。
 * 座標：x = 奥方向（飛距離）、y = 高さ、z = 右。地面 y = 0。
 */
export const CLASSROOM_WINDOW: V3 = [0.6, 10.2, 0];

const WORLD_HEAT: readonly HeatSource[] = [
  { id: 'incinerator', kind: 'incinerator', pos: [42, 2, 14], radius: 9, power: 14 },
  { id: 'track', kind: 'asphalt', pos: [78, 1, -10], radius: 16, power: 8 },
  { id: 'gymRoof', kind: 'roof', pos: [150, 13, 0], radius: 18, power: 9 },
  { id: 'vent', kind: 'vent', pos: [205, 3, 20], radius: 10, power: 11 },
  { id: 'court', kind: 'asphalt', pos: [262, 1, -6], radius: 18, power: 9.5 },
  { id: 'street', kind: 'asphalt', pos: [352, 1, 0], radius: 14, power: 10 },
  { id: 'shopVent', kind: 'vent', pos: [410, 3, -8], radius: 10, power: 12 },
];

const WORLD_OBSTACLES: readonly BoxObstacle[] = [
  { id: 'school', kind: 'school', min: [-24, 0, -60], max: [0, 15, 60] },
  { id: 'gym', kind: 'gym', min: [130, 0, -22], max: [170, 12, 22] },
  { id: 'podium', kind: 'podium', min: [25.4, 0, 9], max: [26.9, 1.2, 11] },
  { id: 'tree1', kind: 'tree', min: [100, 0, 26], max: [106, 9, 32] },
  { id: 'tree2', kind: 'tree', min: [110, 0, -36], max: [116, 8, -30] },
  // 商店街：通りの両側に店が並ぶ
  { id: 'shop1', kind: 'shop', min: [300, 0, -40], max: [318, 9, -12] },
  { id: 'shop2', kind: 'shop', min: [300, 0, 10], max: [322, 11, 40] },
  { id: 'shop3', kind: 'shop', min: [326, 0, -38], max: [342, 13, -14] },
  { id: 'shop4', kind: 'shop', min: [330, 0, 14], max: [350, 8, 36] },
  { id: 'shop5', kind: 'shop', min: [372, 0, -40], max: [394, 10, -16] },
  { id: 'shop6', kind: 'shop', min: [368, 0, 16], max: [386, 14, 38] },
  { id: 'shop7', kind: 'shop', min: [430, 0, -36], max: [452, 12, -12] },
  { id: 'shop8', kind: 'shop', min: [426, 0, 12], max: [448, 9, 34] },
];

/** ステージ1：3階の教室の窓 → 校庭。風はおだやか。 */
export const STAGE_WINDOW: StageSpec = {
  id: 'schoolyard',
  index: 1,
  launchKind: 'window',
  airCenter: [160, 72, 0],
  heatScale: 1,
  launch: CLASSROOM_WINDOW,
  wind: [0.55, 0, 0.1],
  heatSources: WORLD_HEAT,
  obstacles: WORLD_OBSTACLES,
};

/** ステージ2：校庭の朝礼台の上から手投げ（暑い午後）。高さがないので、焼却炉やトラックのサーマルに乗らないと伸びない。 */
export const STAGE_YARD: StageSpec = {
  id: 'yard',
  index: 2,
  launchKind: 'ground',
  airCenter: [160, 72, 0],
  heatScale: 1.7,
  launch: [27, 2.9, 10],
  wind: [1.1, 0, -0.5],
  heatSources: WORLD_HEAT,
  obstacles: WORLD_OBSTACLES,
};

/** ステージ3：体育館の屋根の端 → 商店街。横風が強く、店の屋根の間を抜ける。 */
export const STAGE_GYM: StageSpec = {
  id: 'gym',
  index: 3,
  launchKind: 'roof',
  airCenter: [300, 72, 0],
  heatScale: 1,
  launch: [169.4, 13.5, 0],
  wind: [0.9, 0, 1.8],
  heatSources: WORLD_HEAT,
  obstacles: WORLD_OBSTACLES,
};

export const STAGES: readonly StageSpec[] = [STAGE_WINDOW, STAGE_YARD, STAGE_GYM];
/** 旧名（テスト互換） */
export const STAGE_SCHOOLYARD = STAGE_WINDOW;
