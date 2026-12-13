/**
 * 折り紙フェーズの折り方定義（レシピ）と、既存7プリセットとの対応。
 * 数値パラメータの直接調整ではなく、「先端の形・折り返し回数・翼の大きさ・翼端の仕上げ」の
 * 4つの折り工程の組み合わせから、紙飛行機の幾何形状・PLY（積層）分布・物理特性を導出する。
 */

export const NOSE_FOLDS = ['point', 'lock', 'flat'] as const;
export type NoseFold = (typeof NOSE_FOLDS)[number];

export const FOLD_COUNTS = [1, 2, 3] as const;
export type FoldCount = (typeof FOLD_COUNTS)[number];

export const WING_FOLDS = ['narrow', 'medium', 'wide'] as const;
export type WingFold = (typeof WING_FOLDS)[number];

export const TIP_FOLDS = ['dihedral', 'winglet', 'anhedral'] as const;
export type TipFold = (typeof TIP_FOLDS)[number];

export interface FoldRecipe {
  /** 先端の形（機首の折り方） */
  readonly nose: NoseFold;
  /** 折り返しの回数（機首〜翼根の折り重ね層数） */
  readonly folds: FoldCount;
  /** 翼の大きさ（胴体キールと翼幅の折り分け位置） */
  readonly wing: WingFold;
  /** 翼端・角度の仕上げ折り */
  readonly tip: TipFold;
}

/** 並び順はリプレイURLの番号でもある（0 = dart, 1 = glide を変えないこと） */
export const PRESET_IDS = ['dart', 'glide', 'jet', 'lock', 'squid', 'hawk', 'bat'] as const;
export type PresetId = (typeof PRESET_IDS)[number];

/** 既存の7形状を折り方の組み合わせ（代表レシピ）として定義 */
export const PRESET_RECIPES: Record<PresetId, FoldRecipe> = {
  dart: { nose: 'point', folds: 2, wing: 'narrow', tip: 'dihedral' },
  glide: { nose: 'flat', folds: 2, wing: 'wide', tip: 'dihedral' },
  jet: { nose: 'point', folds: 3, wing: 'narrow', tip: 'dihedral' },
  lock: { nose: 'lock', folds: 2, wing: 'medium', tip: 'dihedral' },
  squid: { nose: 'flat', folds: 3, wing: 'wide', tip: 'dihedral' },
  hawk: { nose: 'flat', folds: 2, wing: 'medium', tip: 'winglet' },
  bat: { nose: 'lock', folds: 2, wing: 'medium', tip: 'anhedral' },
};

/** 折り方の組み合わせを一意に識別するキー */
export function recipeKey(r: FoldRecipe): string {
  return `${r.nose}-${r.folds}-${r.wing}-${r.tip}`;
}

/** 2つの折り方レシピが一致するか判定 */
export function sameRecipe(a: FoldRecipe, b: FoldRecipe): boolean {
  return a.nose === b.nose && a.folds === b.folds && a.wing === b.wing && a.tip === b.tip;
}

/** 全組み合わせ（3 × 3 × 3 × 3 = 81通り）を決定論的な固定順で列挙 */
export const ALL_FOLD_RECIPES: readonly FoldRecipe[] = (() => {
  const list: FoldRecipe[] = [];
  for (const nose of NOSE_FOLDS) {
    for (const folds of FOLD_COUNTS) {
      for (const wing of WING_FOLDS) {
        for (const tip of TIP_FOLDS) {
          list.push({ nose, folds, wing, tip });
        }
      }
    }
  }
  return list;
})();

/** 折り方レシピを 0〜80 の連番インデックスへ変換（リプレイURLエンコード用） */
export function recipeToIndex(r: FoldRecipe): number {
  const ni = NOSE_FOLDS.indexOf(r.nose);
  const fi = FOLD_COUNTS.indexOf(r.folds);
  const wi = WING_FOLDS.indexOf(r.wing);
  const ti = TIP_FOLDS.indexOf(r.tip);
  if (ni < 0 || fi < 0 || wi < 0 || ti < 0) return 0;
  return ((ni * 3 + fi) * 3 + wi) * 3 + ti;
}

/** 連番インデックス（0〜80）から折り方レシピを復元 */
export function recipeFromIndex(index: number): FoldRecipe {
  const clamped = Math.max(0, Math.min(ALL_FOLD_RECIPES.length - 1, Math.floor(index)));
  return ALL_FOLD_RECIPES[clamped];
}

/** 折り方レシピが既存の7形状のいずれかに一致すればその PresetId を返す */
export function presetIdForRecipe(r: FoldRecipe): PresetId | null {
  for (const id of PRESET_IDS) {
    if (sameRecipe(PRESET_RECIPES[id], r)) return id;
  }
  return null;
}

/** UI表示用の短い名称 */
export const FOLD_LABELS = {
  nose: {
    point: 'とがり',
    lock: 'ロック',
    flat: '平折り',
  },
  folds: {
    1: '1回',
    2: '2回',
    3: '3回',
  },
  wing: {
    narrow: '細い',
    medium: '標準',
    wide: '広い',
  },
  tip: {
    dihedral: '上反角',
    winglet: '翼端板',
    anhedral: '下反角',
  },
} as const;
