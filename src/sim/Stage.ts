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
  readonly kind: 'school' | 'gym' | 'shop' | 'tree' | 'wall';
  readonly min: V3;
  readonly max: V3;
}

export interface StageSpec {
  readonly id: string;
  /** 投げる位置（窓辺の手元） */
  readonly launch: V3;
  /** 高度 10m での卓越風 [m/s] */
  readonly wind: V3;
  readonly heatSources: readonly HeatSource[];
  readonly obstacles: readonly BoxObstacle[];
}

/**
 * ステージ1：シュール学園 3階の窓 → 校庭。
 * 座標：x = 校庭の奥方向（飛距離）、y = 高さ、z = 右。地面 y = 0。
 */
export const STAGE_SCHOOLYARD: StageSpec = {
  id: 'schoolyard',
  launch: [0.6, 10.2, 0],
  wind: [0.8, 0, 0.2],
  heatSources: [
    { id: 'incinerator', kind: 'incinerator', pos: [42, 2, 14], radius: 9, power: 14 },
    { id: 'track', kind: 'asphalt', pos: [78, 1, -10], radius: 16, power: 8 },
    { id: 'gymRoof', kind: 'roof', pos: [150, 13, 0], radius: 18, power: 9 },
    { id: 'vent', kind: 'vent', pos: [205, 3, 20], radius: 10, power: 11 },
    { id: 'court', kind: 'asphalt', pos: [262, 1, -6], radius: 18, power: 9.5 },
  ],
  obstacles: [
    { id: 'school', kind: 'school', min: [-24, 0, -60], max: [0, 15, 60] },
    { id: 'gym', kind: 'gym', min: [130, 0, -22], max: [170, 12, 22] },
    { id: 'shop1', kind: 'shop', min: [300, 0, -40], max: [318, 9, -12] },
    { id: 'shop2', kind: 'shop', min: [300, 0, 10], max: [322, 11, 40] },
    { id: 'tree1', kind: 'tree', min: [100, 0, 26], max: [106, 9, 32] },
    { id: 'tree2', kind: 'tree', min: [110, 0, -36], max: [116, 8, -30] },
  ],
};
