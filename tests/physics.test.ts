import { describe, expect, it } from 'vitest';
import { AirField } from '../src/sim/AirField';
import { FlightSession } from '../src/sim/FlightSession';
import { GliderBody } from '../src/sim/GliderBody';
import { PRESETS, PRESET_IDS, staticMarginOf, type PresetId } from '../src/sim/GliderModel';
import { STAGE_SCHOOLYARD } from '../src/sim/Stage';
import { qFromYawPitch, type V3 } from '../src/sim/vec';

const still = (_p: V3, o: V3): V3 => {
  o[0] = 0; o[1] = 0; o[2] = 0;
  return o;
};

function glide(id: PresetId, v0: number, opts: { elevator?: number; air?: (p: V3, o: V3) => V3; start?: V3 } = {}) {
  const b = new GliderBody(PRESETS[id]);
  if (opts.elevator !== undefined) b.elevator = opts.elevator;
  b.pos = opts.start ? [...opts.start] : [0, 10, 0];
  b.quat = qFromYawPitch(0, 0);
  b.vel = [v0, 0, 0];
  b.frozen = false;
  let t = 0;
  let maxSep = 0;
  let maxAlt = b.pos[1];
  let tumbled = false;
  const dt = 1 / 600;
  while (b.pos[1] > 0 && t < 30) {
    b.step(dt, opts.air ?? still);
    t += dt;
    maxSep = Math.max(maxSep, b.meanSeparation);
    maxAlt = Math.max(maxAlt, b.pos[1]);
    if (b.forward()[0] < -0.3) tumbled = true;
  }
  return { b, t, maxSep, maxAlt, tumbled };
}

describe('空気の場（4D Space Engine 粗格子＋媒質ソルバ）', () => {
  const air = new AirField(STAGE_SCHOOLYARD);
  air.warmUp(30);
  it('熱源の上に上昇気流ができる', () => {
    // このステージの空気の格子に（端から1セル以上）入っている地上の熱源
    const inside = (x: number): boolean => x > air.grid.minBound[0] + 8 && x < air.grid.maxBound[0] - 8;
    const sources = STAGE_SCHOOLYARD.heatSources.filter((h) => h.kind !== 'roof' && inside(h.pos[0]));
    expect(sources.length).toBeGreaterThanOrEqual(4);
    for (const s of sources) {
      expect(air.sample([s.pos[0], 6, s.pos[2]])[1]).toBeGreaterThan(1.2);
    }
  });
  it('熱源から離れた場所では上昇気流が弱く、卓越風が吹いている', () => {
    const u = air.sample([20, 10, -40]);
    expect(Math.abs(u[1])).toBeLessThan(0.5);
    expect(u[0]).toBeGreaterThan(0.3);
  });
  it('建物の中（固体セル）は風が 0', () => {
    expect(Math.hypot(...air.sample([150, 5, 0]))).toBeLessThan(0.6);
  });
});

describe('パネル空力の紙飛行機', () => {
  it('無風なら全機体が宙返りせずに滑空する（滑空比 2.5〜8）', () => {
    for (const id of PRESET_IDS) {
      const r = glide(id, 4);
      expect(r.tumbled).toBe(false);
      expect(r.b.pos[0] / 10).toBeGreaterThan(2.5);
      expect(r.b.pos[0] / 10).toBeLessThan(8);
      expect(Math.abs(r.b.pos[2])).toBeLessThan(3);
    }
  });
  it('機首を上げすぎると翼の流れが剥離する（失速）', () => {
    const r = glide('dart', 6, { elevator: (22 * Math.PI) / 180 });
    expect(r.maxSep).toBeGreaterThan(0.3);
    const calm = glide('dart', 6);
    expect(r.b.pos[0]).toBeLessThan(calm.b.pos[0]);
  });
  it('上昇気流の中では、無風より高く・長く浮く', () => {
    const lift = (_p: V3, o: V3): V3 => { o[0] = 0; o[1] = 2.0; o[2] = 0; return o; };
    const a = glide('glide', 4, { air: lift });
    const b = glide('glide', 4);
    expect(a.t).toBeGreaterThan(b.t * 1.5);
  });
  it('重心は前寄り：PLY（層の重なり）が機首に集まる', () => {
    for (const id of PRESET_IDS) {
      const m = PRESETS[id];
      const nose = m.panels.filter((p) => p.part === 'keel').sort((a, b) => b.centroid[0] - a.centroid[0])[0];
      expect(nose.ply).toBeGreaterThan(5);
      expect(m.mass).toBeCloseTo(0.004, 3);
    }
  });
});

describe('形のちがいが飛び方のちがいになる', () => {
  const side = (_p: V3, o: V3): V3 => { o[0] = 0; o[1] = 0; o[2] = 1; return o; };
  const run = (id: PresetId, air?: (p: V3, o: V3) => V3) => glide(id, 5, { air });
  it('どの機体も同じ紙 1 枚ぶんの重さで、重心は空力中心より前（静安定）', () => {
    for (const id of PRESET_IDS) {
      expect(PRESETS[id].mass).toBeCloseTo(0.004, 4);
      expect(staticMarginOf(PRESETS[id])).toBeGreaterThan(0.03);
    }
  });
  it('幅の広いイカ型はジェット型よりゆっくり飛ぶ', () => {
    expect(Math.hypot(...run('squid').b.vel)).toBeLessThan(Math.hypot(...run('jet').b.vel) - 0.5);
  });
  it('横風：ウイングレット型は流されにくく、下反角のコウモリ型は風に向かって大きく曲がる', () => {
    const drift = (id: PresetId): number => run(id, side).b.pos[2];
    expect(drift('hawk')).toBeLessThan(drift('glide') * 0.5);
    expect(drift('bat')).toBeLessThan(-3);
  });
});

describe('投げて飛ばす一連の流れ', () => {
  const s = new FlightSession(STAGE_SCHOOLYARD);
  s.air.warmUp(26);
  s.warmUpRemaining = 0;
  const fly = () => {
    let n = 0;
    while (!s.result && n < 20000) {
      s.update(1 / 60);
      n++;
    }
    return s.result!;
  };
  it('窓から投げると校庭に着地して点数が出る', () => {
    s.selectPreset('dart');
    s.setAim(0.6, (10 * Math.PI) / 180, 0);
    expect(s.release()).toBe(true);
    const r = fly();
    expect(r.endReason).toBe('ground');
    expect(r.distance).toBeGreaterThan(15);
    expect(r.score).toBeGreaterThan(0);
    expect(r.frames.length).toBeGreaterThan(30);
  });
  it('溜めずに離しても投げない', () => {
    s.resetAim();
    s.setAim(0, 0.2, 0);
    expect(s.release()).toBe(false);
    expect(s.phase).toBe('aim');
  });
  it('校舎に向かって投げると壁に当たって止まる', () => {
    s.resetAim();
    s.setAim(0.8, 0.1, 0);
    s.body.quat = qFromYawPitch(Math.PI, 0.1);
    s.release();
    const r = fly();
    expect(r.endReason).toBe('obstacle');
  });
  it('全力で投げても直後に失速・宙返りしない（全機体）', () => {
    for (const id of PRESET_IDS) {
      s.selectPreset(id);
      s.setAim(0.95, 0.15, 0);
      s.release();
      let minV = Infinity;
      let maxPitch = -Infinity;
      for (let t = 0; t < 2.5 && !s.result; t += 1 / 60) {
        s.update(1 / 60);
        minV = Math.min(minV, Math.hypot(...s.body.vel));
        maxPitch = Math.max(maxPitch, Math.asin(s.body.forward()[1]));
      }
      expect(minV).toBeGreaterThan(2);
      expect(maxPitch).toBeLessThan((45 * Math.PI) / 180);
      s.resetAim();
    }
  });
  it('強く投げたほうが遠くへ飛ぶ（DART）', () => {
    const dist = (c: number): number => {
      s.selectPreset('dart');
      s.setAim(c, 0.15, 0);
      s.release();
      const d = fly().distance;
      s.resetAim();
      return d;
    };
    expect(dist(0.95)).toBeGreaterThanOrEqual(dist(0.3) - 1);
  });
});

describe('後流（翼端渦）', () => {
  it('真後ろは吹き下ろし、翼端のすぐ外は吹き上げ', async () => {
    const { WakeField } = await import('../src/sim/WakeField');
    const w = new WakeField();
    for (let i = 0; i < 60; i++) w.emit([i * 0.1, 10, 0], [6, 0, 0], [0, 0.039, 0], [0, 0, 1], 0.1, 1, 1 / 60);
    const at = (z: number): number => w.addVelocity([3, 10, z], [0, 0, 0])[1];
    expect(at(0)).toBeLessThan(-0.05);
    expect(at(0.12)).toBeGreaterThan(0.03);
    expect(at(-0.12)).toBeGreaterThan(0.03);
    expect(Math.abs(at(1.0))).toBeLessThan(0.01);
  });
  it('ゴーストの真後ろを飛ぶと後流の吹き下ろしを受ける', () => {
    const s = new FlightSession(STAGE_SCHOOLYARD);
    s.selectPreset('glide');
    s.setAim(0.6, 0.15, 0);
    s.release();
    for (let t = 0; t < 4 && !s.result; t += 1 / 60) s.update(1 / 60);
    const frames = [...((s as unknown as { frames: { t: number; pos: V3; quat: [number, number, number, number]; elevator: number }[] }).frames)];
    s.resetAim();
    // 同じ軌跡を 0.2 秒先に飛ぶゴースト
    s.ghostFrames = frames.map((f) => ({ ...f, t: f.t - 0.2 })).filter((f) => f.t >= 0);
    s.setAim(0.6, 0.15, 0);
    s.release();
    let minW = 0;
    for (let t = 0; t < 3 && !s.result; t += 1 / 60) {
      s.update(1 / 60);
      minW = Math.min(minW, s.wakeAt[1][1]);
    }
    expect(minW).toBeLessThan(-0.05);
  });
});

describe('投げる瞬間の剛性と形の崩れ', () => {
  it('形状から算出した曲げ剛性は細身の dart / jet が幅広の glide / squid より高い', () => {
    expect(PRESETS.dart.rigidity.bendingStiffness).toBeGreaterThan(PRESETS.glide.rigidity.bendingStiffness * 4);
    expect(PRESETS.jet.rigidity.bendingStiffness).toBeGreaterThan(PRESETS.squid.rigidity.bendingStiffness * 3);
  });

  it('強く投げたとき glide は dart より大きくたわみ、折り癖（塑性変形）が残留する', () => {
    const air = new AirField(STAGE_SCHOOLYARD);
    air.warmUp(30);
    const run = (id: PresetId, speed: number) => {
      const s = new FlightSession(STAGE_SCHOOLYARD, air);
      s.selectPreset(id);
      s.setAim(1, 0.15, 0);
      s.release(speed);
      for (let t = 0; t < 120 && !s.result; t += 1 / 30) s.update(1 / 30);
      return {
        distance: s.result!.distance,
        maxFlex: s.body.maxWingFlexRad,
        plasticFlex: s.body.wingPlasticFlex,
      };
    };
    const gMid = run('glide', 5.0);
    const gHard = run('glide', 9.5);
    const dHard = run('dart', 9.5);
    expect(gHard.maxFlex).toBeGreaterThan(dHard.maxFlex * 5);
    expect(Math.abs(gHard.plasticFlex)).toBeGreaterThan((5 * Math.PI) / 180);
    expect(Math.abs(dHard.plasticFlex)).toBeLessThan((1 * Math.PI) / 180);
    // 強く投げすぎた glide は中速投擲より距離が落ちる
    expect(gHard.distance).toBeLessThan(gMid.distance);
  });
});
