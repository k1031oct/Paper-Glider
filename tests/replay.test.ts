import { describe, expect, it } from 'vitest';
import { FlightSession } from '../src/sim/FlightSession';
import { STAGE_WINDOW } from '../src/sim/Stage';
import { decodeReplay, encodeReplay, packReplay, unpackReplay } from '../src/ui/ReplayCodec';
import { GifEncoder } from '../src/ui/GifEncoder';

describe('リプレイURL', () => {
  const s = new FlightSession(STAGE_WINDOW);
  s.selectPreset('glide');
  s.setAim(0.6, 0.15, 0);
  s.release();
  for (let t = 0; t < 90 && !s.result; t += 1 / 30) s.update(1 / 30);
  const r = s.result!;
  const data = { stageIndex: 1, presetId: r.presetId, score: r.score, distance: r.distance, maxAltitude: r.maxAltitude, thermalCombo: r.thermalCombo, frames: [...r.frames] };

  it('詰めて戻すと軌跡が 2cm 以内で一致する', () => {
    const back = unpackReplay(packReplay(data))!;
    expect(back.presetId).toBe('glide');
    expect(back.score).toBe(r.score);
    const last = back.frames[back.frames.length - 1];
    const orig = r.frames[r.frames.length - 1];
    for (let k = 0; k < 3; k++) expect(Math.abs(last.pos[k] - orig.pos[k])).toBeLessThan(0.02);
  });
  it('どの機体の番号も詰めて戻せる（0 = DART, 1 = GLIDE は以前の URL と同じ）', async () => {
    const { PRESET_IDS } = await import('../src/sim/GliderModel');
    expect(PRESET_IDS[0]).toBe('dart');
    expect(PRESET_IDS[1]).toBe('glide');
    for (const id of PRESET_IDS) expect(unpackReplay(packReplay({ ...data, presetId: id }))!.presetId).toBe(id);
  });
  it('URL 用の文字列は短く、復元できる', async () => {
    const code = await encodeReplay(data);
    expect(code).toMatch(/^[uz][A-Za-z0-9_-]+$/);
    expect(code.length).toBeLessThan(4000);
    const back = await decodeReplay(code);
    expect(back?.distance).toBeCloseTo(r.distance, 1);
  });
  it('壊れた文字列は null', async () => {
    expect(await decodeReplay('zAAAA')).toBeNull();
  });
  it('リプレイ再生は記録どおりに動いて結果が出る', () => {
    const p = new FlightSession(STAGE_WINDOW);
    p.startReplay('glide', r.frames, { distance: r.distance, maxAltitude: r.maxAltitude, thermalCombo: r.thermalCombo, score: r.score }, 2);
    for (let t = 0; t < 120 && !p.result; t += 1 / 30) p.update(1 / 30);
    expect(p.result?.score).toBe(r.score);
    expect(Math.hypot(p.body.pos[0] - r.frames[r.frames.length - 1].pos[0], p.body.pos[2] - r.frames[r.frames.length - 1].pos[2])).toBeLessThan(0.05);
    p.resetAim();
    expect(p.replayFrames).toBeNull();
  });
});

describe('GIF', () => {
  it('GIF89a の頭と終端を持つ', () => {
    const e = new GifEncoder(8, 4);
    e.addFrame(new Uint8ClampedArray(8 * 4 * 4).fill(200));
    const b = e.finish();
    expect(String.fromCharCode(...b.slice(0, 6))).toBe('GIF89a');
    expect(b[b.length - 1]).toBe(0x3b);
  });
});
