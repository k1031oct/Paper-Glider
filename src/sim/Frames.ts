import type { FlightFrame } from './FlightSession';

/** 記録した軌跡（30Hz）を時刻 t で補間する */
export function framesAt(fr: readonly FlightFrame[], t: number): FlightFrame | null {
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

export function ghostFrameAt(g: { frames: readonly FlightFrame[] }, t: number): FlightFrame | null {
  return framesAt(g.frames, t);
}
