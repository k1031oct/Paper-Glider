import { describe, expect, it } from 'vitest';
import { buildGliderFromFold, PRESETS, PRESET_IDS, staticMarginOf } from '../src/sim/GliderModel';
import {
  ALL_FOLD_RECIPES,
  PRESET_RECIPES,
  presetIdForRecipe,
  recipeFromIndex,
  recipeKey,
  recipeToIndex,
  type FoldRecipe,
} from '../src/sim/OrigamiFold';
import { packReplay, unpackReplay } from '../src/ui/ReplayCodec';
import { FlightSession } from '../src/sim/FlightSession';
import { STAGE_SCHOOLYARD } from '../src/sim/Stage';

describe('折り紙フェーズ（折り方レシピから形状・物理を導出）', () => {
  it('全81通りの折り方が決定論的に生成され、紙1枚の質量・正の剛性・静安定を保つ', () => {
    expect(ALL_FOLD_RECIPES.length).toBe(81);
    const seen = new Set<string>();
    for (let i = 0; i < ALL_FOLD_RECIPES.length; i++) {
      const r = ALL_FOLD_RECIPES[i];
      const key = recipeKey(r);
      expect(seen.has(key)).toBe(false);
      seen.add(key);
      expect(recipeToIndex(r)).toBe(i);
      expect(recipeFromIndex(i)).toEqual(r);

      const m1 = buildGliderFromFold(r);
      const m2 = buildGliderFromFold(r);
      expect(m1).toBe(m2);
      expect(m1.mass).toBeCloseTo(0.004, 4);
      expect(m1.rigidity.bendingStiffness).toBeGreaterThan(0);
      expect(m1.rigidity.torsionalStiffness).toBeGreaterThan(0);
      expect(staticMarginOf(m1)).toBeGreaterThan(0.03);
    }
  });

  it('既存7形状はすべて互いに異なる折り方レシピとして表せる', () => {
    const keys = new Set<string>();
    for (const id of PRESET_IDS) {
      const r = PRESET_RECIPES[id];
      const key = recipeKey(r);
      expect(keys.has(key)).toBe(false);
      keys.add(key);
      expect(presetIdForRecipe(r)).toBe(id);
      expect(PRESETS[id]).toBe(buildGliderFromFold(r));
    }
  });

  it('選んだ折り方が翼面積・剛性・重心・ウイングレットに効く', () => {
    const narrow = buildGliderFromFold({ nose: 'lock', folds: 2, wing: 'narrow', tip: 'dihedral' });
    const medium = buildGliderFromFold({ nose: 'lock', folds: 2, wing: 'medium', tip: 'dihedral' });
    const wide = buildGliderFromFold({ nose: 'lock', folds: 2, wing: 'wide', tip: 'dihedral' });
    const area = (m: typeof narrow) => (m.span * m.span) / m.aspectRatio;
    expect(narrow.span).toBeLessThan(medium.span);
    expect(medium.span).toBeLessThan(wide.span);
    expect(area(narrow)).toBeLessThan(area(medium));
    expect(area(medium)).toBeLessThan(area(wide));
    expect(narrow.rigidity.bendingStiffness).toBeGreaterThan(wide.rigidity.bendingStiffness);

    const f1 = buildGliderFromFold({ nose: 'lock', folds: 1, wing: 'medium', tip: 'dihedral' });
    const f2 = buildGliderFromFold({ nose: 'lock', folds: 2, wing: 'medium', tip: 'dihedral' });
    const f3 = buildGliderFromFold({ nose: 'lock', folds: 3, wing: 'medium', tip: 'dihedral' });
    expect(f1.rigidity.rootWingPly).toBeLessThan(f2.rigidity.rootWingPly);
    expect(f2.rigidity.rootWingPly).toBeLessThan(f3.rigidity.rootWingPly);
    expect(f1.rigidity.bendingStiffness).toBeLessThan(f2.rigidity.bendingStiffness);
    expect(f2.rigidity.bendingStiffness).toBeLessThan(f3.rigidity.bendingStiffness);
    expect(staticMarginOf(f1)).toBeLessThan(staticMarginOf(f2));
    expect(staticMarginOf(f2)).toBeLessThan(staticMarginOf(f3));

    const wl = buildGliderFromFold({ nose: 'flat', folds: 2, wing: 'medium', tip: 'winglet' });
    expect(wl.wingletFactor).toBeGreaterThan(0.5);
    expect(wl.effectiveAspectRatio).toBeGreaterThan(wl.aspectRatio);
  });

  it('カスタム折りレシピが FlightSession と ReplayCodec で正しく往復できる', () => {
    const custom: FoldRecipe = { nose: 'point', folds: 1, wing: 'wide', tip: 'winglet' };
    expect(presetIdForRecipe(custom)).toBeNull();
    const s = new FlightSession(STAGE_SCHOOLYARD);
    s.selectFold(custom);
    expect(s.body.model.recipe).toEqual(custom);
    const packed = packReplay({
      stageIndex: 1,
      presetId: s.presetId,
      recipe: custom,
      score: 123,
      distance: 12.3,
      maxAltitude: 10.5,
      thermalCombo: 0,
      frames: [{ t: 0, pos: [0, 10, 0], quat: [1, 0, 0, 0], elevator: 0 }],
    });
    const unpacked = unpackReplay(packed);
    expect(unpacked).not.toBeNull();
    expect(unpacked!.recipe).toEqual(custom);
  });
});
