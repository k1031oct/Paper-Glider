import { describe, expect, it } from 'vitest';
import { FlightSession } from '../src/sim/FlightSession';
import { STAGES } from '../src/sim/Stage';

describe('ステージ1〜3', () => {
  it('番号が 1,2,3 で id が重ならない', () => {
    expect(STAGES.map((s) => s.index)).toEqual([1, 2, 3]);
    expect(new Set(STAGES.map((s) => s.id)).size).toBe(STAGES.length);
  });
  for (const st of STAGES) {
    it(`${st.index}: 投げると着地して点数が出る（${st.id}）`, () => {
      const s = new FlightSession(st);
      // 投げる位置は空気の格子の中で、障害物に埋まっていない
      expect(s.air.grid.minBound[0]).toBeLessThan(st.launch[0]);
      expect(s.air.grid.maxBound[0]).toBeGreaterThan(st.launch[0] + 60);
      s.selectPreset('glide');
      s.setAim(0.6, 0.15, 0);
      expect(s.release()).toBe(true);
      for (let t = 0; t < 90 && !s.result; t += 1 / 30) s.update(1 / 30);
      expect(s.result).not.toBeNull();
      expect(s.result!.distance).toBeGreaterThan(10);
    }, 30000);
  }
});
