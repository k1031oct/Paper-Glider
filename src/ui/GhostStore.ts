import type { FlightFrame, FlightResult } from '../sim/FlightSession';
import { PRESET_IDS, type PresetId } from '../sim/GliderModel';

/** ゴースト：自己ベストの軌跡を記録して再生するだけ（空気の影響は受けない。2026-12-05 決定） */
export interface GhostRecord {
  readonly score: number;
  readonly presetId: PresetId;
  readonly frames: FlightFrame[];
}

const key = (stageId: string): string => `paper-glider.best.${stageId}`;
const r3 = (v: number): number => Math.round(v * 1000) / 1000;

export function loadGhost(stageId: string): GhostRecord | null {
  try {
    const raw = localStorage.getItem(key(stageId));
    if (!raw) return null;
    const o = JSON.parse(raw) as { score: number; presetId: PresetId; f: number[] };
    const frames: FlightFrame[] = [];
    for (let i = 0; i + 8 < o.f.length; i += 9) {
      const f = o.f;
      frames.push({ t: f[i], pos: [f[i + 1], f[i + 2], f[i + 3]], quat: [f[i + 4], f[i + 5], f[i + 6], f[i + 7]], elevator: f[i + 8] });
    }
    return { score: o.score, presetId: PRESET_IDS.includes(o.presetId) ? o.presetId : 'dart', frames };
  } catch {
    return null;
  }
}

/** 自己ベストを更新したら保存して true を返す */
export function saveIfBest(stageId: string, r: FlightResult): boolean {
  const prev = loadGhost(stageId);
  if (prev && prev.score >= r.score) return false;
  const f: number[] = [];
  for (const fr of r.frames) f.push(r3(fr.t), r3(fr.pos[0]), r3(fr.pos[1]), r3(fr.pos[2]), r3(fr.quat[0]), r3(fr.quat[1]), r3(fr.quat[2]), r3(fr.quat[3]), r3(fr.elevator));
  try {
    localStorage.setItem(key(stageId), JSON.stringify({ score: r.score, presetId: r.presetId, f }));
  } catch {
    /* 容量超過などは無視 */
  }
  return true;
}

export { ghostFrameAt } from '../sim/Frames';
