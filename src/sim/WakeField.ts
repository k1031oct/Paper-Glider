import type { V3 } from './vec';

/**
 * 機体が後ろに残す空気の乱れ（後流）。設計書 §3.4 の「細かい層」。
 *
 * 粗い空間パケット格子（8m セル）では 20cm の紙飛行機の後流は表せないので、
 * 翼端から流れ出す 2 本の渦を「渦の小片（パフ）」の列として持ち、粗格子の風に乗せて流す。
 * 速度は Lamb–Oseen 渦（u_θ = Γ/2πr · (1 − e^{−r²/rc²})）を小片ごとに足し合わせる：
 *  - 2 本の渦の内側（真後ろ）は吹き下ろし → 後ろにつくと沈む
 *  - 外側（翼端のすぐ横）は吹き上げ → 斜め後ろに並ぶと少し楽に飛べる（雁の編隊と同じ）
 * 渦の強さ Γ = L / (ρ V b')、b' = π/4·b（楕円循環）。時間で弱まり、芯が太り、自分の誘導速度で沈む。
 */
export interface WakePuff {
  pos: V3;
  /** 渦の軸（進行方向の単位ベクトル） */
  axis: V3;
  /** 回転の向きを含む循環 [m²/s] */
  gamma: number;
  age: number;
  /** 小片 1 つが受け持つ渦線の長さ [m] */
  ds: number;
  /** 左翼端 0 / 右翼端 1 */
  side: number;
  /** 出した機体（0 = 自機, 1 = ゴースト） */
  source: number;
  /** 吹き下ろしの向き（揚力の反対） */
  sink: V3;
}

const RHO = 1.2;
const MAX_PUFFS = 900;
const LIFETIME = 4;
const DECAY = 2.2;
const CORE0 = 0.03;
/** 芯の太り方 rc = CORE0 + CORE_GROWTH·√age */
const CORE_GROWTH = 0.06;
/** 小片の間隔（軸方向のぼかし幅） */
const SEG = 0.12;
const CUTOFF = 1.6;

export class WakeField {
  public readonly puffs: WakePuff[] = [];

  /**
   * 翼端渦を 2 本出す。
   * @param center 機体の位置 / @param vel 対気速度ベクトル / @param lift 揚力ベクトル [N]
   * @param spanDir 右翼方向の単位ベクトル / @param halfSpan 半翼幅 [m] / @param emitDt 前回出してからの時間
   */
  public emit(center: V3, vel: V3, lift: V3, spanDir: V3, halfSpan: number, source: number, emitDt: number): void {
    const V = Math.hypot(vel[0], vel[1], vel[2]);
    const L = Math.hypot(lift[0], lift[1], lift[2]);
    if (V < 0.5 || L < 1e-5) return;
    const axis: V3 = [vel[0] / V, vel[1] / V, vel[2] / V];
    const bEff = (Math.PI / 4) * 2 * halfSpan;
    // 強さは現実的な範囲に抑える（再生や投擲直後の速度の乱れで暴れないように）
    const gamma = Math.min(0.05, L / (RHO * Math.max(V, 3) * bEff));
    const lh: V3 = [lift[0] / L, lift[1] / L, lift[2] / L];
    const sink: V3 = [-lh[0], -lh[1], -lh[2]];
    const off = bEff / 2;
    for (const side of [-1, 1]) {
      const pos: V3 = [center[0] + spanDir[0] * off * side, center[1] + spanDir[1] * off * side, center[2] + spanDir[2] * off * side];
      // 回転の向き：機体中心（内側）で吹き下ろしになるように符号を決める
      const r: V3 = [center[0] - pos[0], center[1] - pos[1], center[2] - pos[2]];
      const t: V3 = [axis[1] * r[2] - axis[2] * r[1], axis[2] * r[0] - axis[0] * r[2], axis[0] * r[1] - axis[1] * r[0]];
      const sgn = t[0] * sink[0] + t[1] * sink[1] + t[2] * sink[2] >= 0 ? 1 : -1;
      this.puffs.push({ pos, axis, gamma: gamma * sgn, age: 0, source, side: side > 0 ? 1 : 0, sink, ds: Math.max(0.02, V * emitDt) });
    }
    if (this.puffs.length > MAX_PUFFS) this.puffs.splice(0, this.puffs.length - MAX_PUFFS);
  }

  /** 粗格子の風で流し、弱め、自分の誘導速度で沈ませる */
  public step(dt: number, air: (p: V3, out: V3) => V3): void {
    const u: V3 = [0, 0, 0];
    let w = 0;
    for (const p of this.puffs) {
      p.age += dt;
      air(p.pos, u);
      // 渦対の沈下速度 Γ / (2π b')（b' ≈ 渦の間隔）。強さに比例して小さく
      const descent = Math.abs(p.gamma) / (2 * Math.PI * 0.15);
      p.pos[0] += (u[0] + p.sink[0] * descent) * dt;
      p.pos[1] += (u[1] + p.sink[1] * descent) * dt;
      p.pos[2] += (u[2] + p.sink[2] * descent) * dt;
      if (p.age < LIFETIME && p.pos[1] > 0.05) this.puffs[w++] = p;
    }
    this.puffs.length = w;
  }

  /** 位置 p の後流による速度を out に足す。skipYoungSource の機体が出したばかり（0.25s 未満）の小片は無視 */
  public addVelocity(p: V3, out: V3, skipYoungSource = -1): V3 {
    for (const q of this.puffs) {
      const dx = p[0] - q.pos[0];
      const dy = p[1] - q.pos[1];
      const dz = p[2] - q.pos[2];
      if (dx > CUTOFF || dx < -CUTOFF || dy > CUTOFF || dy < -CUTOFF || dz > CUTOFF || dz < -CUTOFF) continue;
      if (q.source === skipYoungSource && q.age < 0.25) continue;
      const a = q.axis;
      const along = dx * a[0] + dy * a[1] + dz * a[2];
      // 軸方向は隣の小片とつながるようにガウスでぼかす（列で 1 本の渦線になる）
      const wAx = (Math.exp(-(along * along) / (SEG * SEG)) * q.ds) / (1.7725 * SEG);
      if (wAx < 1e-3) continue;
      const rx = dx - a[0] * along;
      const ry = dy - a[1] * along;
      const rz = dz - a[2] * along;
      const r2 = rx * rx + ry * ry + rz * rz + 1e-6;
      const rc = CORE0 + CORE_GROWTH * Math.sqrt(q.age);
      const g = q.gamma * Math.exp(-q.age / DECAY);
      // u_θ = Γ/(2π r) (1 − e^{−r²/rc²})、方向 = axis × r̂
      const k = (g / (2 * Math.PI * r2)) * (1 - Math.exp(-r2 / (rc * rc))) * wAx;
      out[0] += (a[1] * rz - a[2] * ry) * k;
      out[1] += (a[2] * rx - a[0] * rz) * k;
      out[2] += (a[0] * ry - a[1] * rx) * k;
    }
    return out;
  }

  public clear(): void {
    this.puffs.length = 0;
  }
}
