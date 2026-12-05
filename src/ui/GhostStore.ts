import type { FlightFrame, FlightResult } from '../sim/FlightSession';
import type { PresetId } from '../sim/GliderModel';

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
    return { score: o.score, presetId: o.presetId, frames };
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

export function ghostFrameAt(g: GhostRecord, t: number): FlightFrame | null {
  const fr = g.frames;
  if (fr.length === 0) return null;
  if (t >= fr[fr.length - 1].t) return fr[fr.length - 1];
  let lo = 0;
  let hi = fr.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (fr[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = fr[lo];
  const b = fr[hi];
  const k = Math.max(0, Math.min(1, (t - a.t) / Math.max(1e-6, b.t - a.t)));
  const L = (x: number, y: number): number => x + (y - x) * k;
  return {
    t,
    pos: [L(a.pos[0], b.pos[0]), L(a.pos[1], b.pos[1]), L(a.pos[2], b.pos[2])],
    quat: k < 0.5 ? a.quat : b.quat,
    elevator: L(a.elevator, b.elevator),
  };
}
