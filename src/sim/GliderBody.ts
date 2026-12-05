import type { AeroPanel, GliderAeroModel } from './GliderModel';
import {
  add, cross, dot, m3Inverse, m3MulV, qFromAxisAngle, qMul, qNormalize, qRotate, qRotateInv, scale, sub,
  type M3, type Quat, type V3,
} from './vec';

export const AIR_DENSITY = 1.2;
export const GRAVITY_Y = -9.8;
/** 失速が始まる迎え角と、剥離が完了するまでの幅 */
export const STALL_START = (12 * Math.PI) / 180;
export const STALL_WIDTH = (8 * Math.PI) / 180;
/** 摩擦抗力係数（両面） */
export const SKIN_FRICTION = 0.015;

export type AirSampler = (p: V3, out: V3) => V3;

export interface PanelState {
  /** 剥離度 s ∈ [0,1]（0 = 付着流、1 = 完全剥離） */
  separation: number;
  alpha: number;
}

export interface ExternalPulse {
  /** 世界座標の力 [N] */
  force: V3;
  /** 機体座標の作用点 */
  point: V3;
  remaining: number;
}

/**
 * 紙飛行機の剛体（6自由度）。力はすべて「パネルの位置の空気の流れ」から計算する（設計書 §3.2）。
 * 揚力と抗力を別の式で書かず、パネルの向きと相対風だけで法線力が決まるので、
 * 上反角の横安定・キールの方向安定・重心位置による縦安定・失速時の機首下げが形から出る。
 */
/** ヒンジが押し戻され始める速度² と、効きが半分になる追加の速度²（m²/s²） */
const HINGE_FREE_V2 = 30;
const HINGE_FLEX_V2 = 25;

export class GliderBody {
  public pos: V3 = [0, 0, 0];
  public vel: V3 = [0, 0, 0];
  public quat: Quat = [1, 0, 0, 0];
  /** 機体座標の角速度 */
  public omega: V3 = [0, 0, 0];
  /** エレベーター角（後縁上げが正、rad） */
  public elevator = 0;
  /**
   * 紙の折り目ヒンジは柔らかいので、速いと風圧でエレベーターが押し戻されて平らに近づく。
   * 巡航速度（〜5.5 m/s）まではほぼ指令どおり、強く投げた直後は効きが弱まり、急な宙返りを防ぐ。
   */
  public effectiveElevator(): number {
    const v2 = this.airspeed * this.airspeed;
    return this.elevator / (1 + Math.max(0, v2 - HINGE_FREE_V2) / HINGE_FLEX_V2);
  }
  public frozen = true;
  public readonly panelStates: PanelState[];
  public readonly pulses: ExternalPulse[] = [];
  /** 直近ステップの合力（世界座標、重力抜き）と各指標 */
  public lastAeroForce: V3 = [0, 0, 0];
  public meanSeparation = 0;
  public airspeed = 0;
  private readonly invInertia: M3;
  private readonly airTmp: V3 = [0, 0, 0];

  constructor(public readonly model: GliderAeroModel) {
    this.invInertia = m3Inverse(model.inertia);
    this.panelStates = model.panels.map(() => ({ separation: 0, alpha: 0 }));
    this.elevator = model.elevatorTrim;
  }

  /** パネルの現在形（エレベーターの折り目角を反映） */
  public panelGeometry(p: AeroPanel): { c: V3; n: V3; d: V3 } {
    if (!p.hinge || p.part !== 'elevator') return { c: p.centroid, n: p.normal, d: p.chordDir };
    // 後縁上げ（elevator > 0）は、翼幅軸まわりに -elevator 回す
    const q = qFromAxisAngle(p.hinge.axis, -this.effectiveElevator());
    const c = add(p.hinge.point, qRotate(q, sub(p.centroid, p.hinge.point)));
    return { c, n: qRotate(q, p.normal), d: qRotate(q, p.chordDir) };
  }

  public bodyToWorld(v: V3): V3 {
    return add(this.pos, qRotate(this.quat, v));
  }

  public step(dt: number, air: AirSampler): void {
    if (this.frozen) return;
    const m = this.model;
    let fB: V3 = [0, 0, 0];
    let tB: V3 = [0, 0, 0];
    const velB = qRotateInv(this.quat, this.vel);
    let sepSum = 0;
    let sepArea = 0;
    for (let i = 0; i < m.panels.length; i++) {
      const p = m.panels[i];
      const { c, n, d } = this.panelGeometry(p);
      const wp = this.bodyToWorld(c);
      const u = air(wp, this.airTmp);
      const uB = qRotateInv(this.quat, u);
      // 相対風（機体から見た空気に対するパネルの速度）
      const vRel = add(sub(velB, uB), cross(this.omega, c));
      const V2 = dot(vRel, vRel);
      if (V2 < 1e-8) continue;
      const V = Math.sqrt(V2);
      const vn = dot(vRel, n);
      const sinA = Math.max(-1, Math.min(1, vn / V));
      const alpha = Math.asin(Math.abs(sinA));
      const cosA = Math.sqrt(Math.max(0, 1 - sinA * sinA));
      const s = Math.max(0, Math.min(1, (alpha - STALL_START) / STALL_WIDTH));
      const st = this.panelStates[i];
      st.separation = s;
      st.alpha = alpha;
      sepSum += s * p.area;
      sepArea += p.area;
      // 法線力係数：付着流（揚力傾斜 a）と剥離流（平板）のブレンド
      const fAtt = m.liftSlope * sinA * cosA;
      const fSep = 1.95 * sinA * (0.55 + 0.45 * Math.abs(sinA));
      const cn = (1 - s) * fAtt + s * fSep;
      const q = 0.5 * AIR_DENSITY * p.area;
      const fn = scale(n, -q * V2 * cn);
      const vt = sub(vRel, scale(n, vn));
      const ff = scale(vt, -q * V * SKIN_FRICTION);
      const f = add(fn, ff);
      // 作用点：付着流は 1/4 翼弦、剥離すると翼弦の中央へ（→ 失速で機首が下がる）
      const pt = sub(c, scale(d, p.chord * 0.25 * (1 - s)));
      fB = add(fB, f);
      tB = add(tB, cross(pt, f));
    }
    this.meanSeparation = sepArea > 0 ? sepSum / sepArea : 0;
    this.airspeed = Math.hypot(...sub(this.vel, air(this.pos, this.airTmp)));

    // 投擲パルス（StrainField の解放パルスと同じ考え方：持ち手の位置から運動量を受け渡す）
    let fExtW: V3 = [0, 0, 0];
    for (const pulse of this.pulses) {
      if (pulse.remaining <= 0) continue;
      const h = Math.min(dt, pulse.remaining);
      const k = h / dt;
      pulse.remaining -= h;
      fExtW = add(fExtW, scale(pulse.force, k));
      tB = add(tB, cross(pulse.point, qRotateInv(this.quat, scale(pulse.force, k))));
    }

    const fAeroW = qRotate(this.quat, fB);
    this.lastAeroForce = fAeroW;
    const acc: V3 = add(scale(add(fAeroW, fExtW), 1 / m.mass), [0, GRAVITY_Y, 0]);
    this.vel = add(this.vel, scale(acc, dt));
    this.pos = add(this.pos, scale(this.vel, dt));

    const Iw = m3MulV(m.inertia, this.omega);
    const angAcc = m3MulV(this.invInertia, sub(tB, cross(this.omega, Iw)));
    this.omega = add(this.omega, scale(angAcc, dt));
    // 数値安定のための上限（紙飛行機が 1 秒に 8 回転以上することはない）
    const wMag = Math.hypot(...this.omega);
    if (wMag > 50) this.omega = scale(this.omega, 50 / wMag);
    const dq: Quat = [0, this.omega[0], this.omega[1], this.omega[2]];
    const qd = qMul(this.quat, dq);
    this.quat = qNormalize([
      this.quat[0] + 0.5 * qd[0] * dt,
      this.quat[1] + 0.5 * qd[1] * dt,
      this.quat[2] + 0.5 * qd[2] * dt,
      this.quat[3] + 0.5 * qd[3] * dt,
    ]);
    this.pulses.splice(0, this.pulses.length, ...this.pulses.filter((p) => p.remaining > 0));
  }

  /** 機首方向（世界座標） */
  public forward(): V3 {
    return qRotate(this.quat, [1, 0, 0]);
  }
  public up(): V3 {
    return qRotate(this.quat, [0, 1, 0]);
  }
}
