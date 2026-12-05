/*
 * Subset copied from k1031oct/4D_SpaceEngine @ abfc0a9 (main, Phase 11): src/core/types.ts
 * PAPER GLIDER で使う型だけを抜粋（定義は原文のまま）。
 */

export type Vec3 = [number, number, number];

export type MediumId = 'vacuum' | 'air' | 'helium' | 'neon' | 'water';

export type InjectorBrushMode =
  | 'hot_air'
  | 'cold_air'
  | 'helium'
  | 'oxygen'
  | 'vacuum'
  | 'light_pulse';

/**
 * 空間を満たす背景媒質（真空・気体・液体）の物性定義
 */
export interface AmbientMediumSpec {
  readonly id: MediumId;
  readonly name: string;
  /** 背景密度 ρ_0（浮力・流体抗力の源） */
  readonly density: number;
  /** 粘性率 ν_0 */
  readonly viscosity: number;
  /** 背景誘電率 ε_r（空間パケット stiffness の基準値） */
  readonly permittivity: number;
  /** 絶縁破壊電界閾値（|∇Φ| 超過で気体電離・空中放電が発生） */
  readonly breakdownThreshold: number;
  /** 酸化剤・酸素濃度（0=不燃、0.21=大気） */
  readonly oxidizerRatio: number;
  /** 環境基準温度（内部振動エネルギーベースライン） */
  readonly ambientHeat: number;
}

export interface OctreeCellInfo {
  readonly center: Vec3;
  readonly size: number;
  readonly level: number;
  readonly phi: number;
}
