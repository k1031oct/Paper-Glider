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
/** 翼の最大たわみ角・最大塑性角・最大ねじり角 [rad] */
const MAX_WING_FLEX = (50 * Math.PI) / 180;
const MAX_PLASTIC_FLEX = (32 * Math.PI) / 180;
const MAX_WING_TWIST = (10 * Math.PI) / 180;
/** 降伏超過分が折り癖（塑性変形）として定着する速度 [1/s] */
const PLASTIC_YIELD_RATE = 14;

export class GliderBody {
  public pos: V3 = [0, 0, 0];
  public vel: V3 = [0, 0, 0];
  public quat: Quat = [1, 0, 0, 0];
  /** 機体座標の角速度 */
  public omega: V3 = [0, 0, 0];
  /** エレベーター角（後縁上げが正、rad） */
  public elevator = 0;
  /** 翼の現在の総たわみ角（正＝翼端が上へ反り上がる、rad） */
  public wingFlex = 0;
  /** 弾性たわみ角速度（rad/s） */
  public wingFlexVel = 0;
  /** 降伏後に残留した折り癖（塑性たわみ角、rad） */
  public wingPlasticFlex = 0;
  /** 翼端のねじり角（正＝後縁めくれ／ウォッシュアウト方向、rad） */
  public wingTwist = 0;
  /** 測定用：飛行中の最大絶対たわみ角・最大ねじり角・最大曲げモーメント */
  public maxWingFlexRad = 0;
  public maxWingTwistRad = 0;
  public peakBendMomentNm = 0;
  /**
   * 紙の折り目ヒンジは柔らかいので、速いと風圧でエレベーターが押し戻されて平らに近づく。
   * 巡航速度（〜5.5 m/s）まではほぼ指令どおり、強く投げた直後は効きが弱まり、急な宙返りを防ぐ。
   */
  public effectiveElevator(): number {
    const v2 = this.airspeed * this.airspeed;
    return this.elevator / (1 + Math.max(0, v2 - this.model.hingeFreeV2) / this.model.hingeFlexV2);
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

  /** パネルの現在形（エレベーターの折り目角と翼のたわみ・ねじりを反映） */
  public panelGeometry(p: AeroPanel): { c: V3; n: V3; d: V3 } {
    let c = p.centroid;
    let n = p.normal;
    let d = p.chordDir;
    if (p.hinge && p.part === 'elevator') {
      // 後縁上げ（elevator > 0）は、翼幅軸まわりに -elevator 回す
      const q = qFromAxisAngle(p.hinge.axis, -this.effectiveElevator());
      c = add(p.hinge.point, qRotate(q, sub(c, p.hinge.point)));
      n = qRotate(q, n);
      d = qRotate(q, d);
    }
    if (p.part !== 'keel' && (Math.abs(this.wingFlex) > 1e-6 || Math.abs(this.wingTwist) > 1e-6)) {
      const halfSpan = Math.max(1e-4, this.model.rigidity.halfSpan);
      const u = Math.min(1, Math.abs(c[2]) / halfSpan);
      const side = c[2] >= 0 ? 1 : -1;
      if (Math.abs(this.wingFlex) > 1e-6) {
        // 左右対称に翼端が上へ反り上がる曲げ回転（前後軸 [1,0,0] まわり）
        const qBend = qFromAxisAngle([1, 0, 0], -side * this.wingFlex * u);
        const rel: V3 = [0, c[1], c[2]];
        const r = qRotate(qBend, rel);
        c = [c[0] + r[0], r[1], r[2]];
        n = qRotate(qBend, n);
        d = qRotate(qBend, d);
      }
      if (Math.abs(this.wingTwist) > 1e-6) {
        // 高負荷・折り崩れによる翼端のねじり（キャンバー崩れ・迎角低下、翼幅軸 [0,0,1] まわり）
        const qTwist = qFromAxisAngle([0, 0, 1], this.wingTwist * u);
        n = qRotate(qTwist, n);
        d = qRotate(qTwist, d);
      }
    }
    return { c, n, d };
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
    let aeroBendMomentSum = 0;
    // たわみ・折り崩れによる追加の形状・フラッター抗力
    const flexDrag = 0.45 * this.wingFlex * this.wingFlex + 1.1 * this.wingPlasticFlex * this.wingPlasticFlex;
    const sinSweep = Math.sin(m.sweepRad);
    const tanSweep = Math.tan(m.sweepRad);
    const deltaFactor = Math.pow(sinSweep, 3) * (1 - m.taperRatio);
    // 強後退・鋭テーパーの細長デルタ翼係数（tan(sweep) > 2.0 の極端な後退翼で高速渦吸引が立ち上がる）
    const sharpDelta =
      Math.pow(Math.max(0, (tanSweep - 2.0) / 1.0), 1.5) * (1 - m.taperRatio);
    // 有限翼の有効アスペクト比による誘導抗力低減（ウイングレット付きは翼端渦ロスがさらに小さい）
    const arSuction =
      Math.max(0, (m.effectiveAspectRatio - 1.2) / (m.effectiveAspectRatio + 2.0)) *
      (1 + 1.85 * m.wingletFactor);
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
      const s = Math.max(0, Math.min(1, (alpha - m.stallStart) / m.stallWidth));
      const st = this.panelStates[i];
      st.separation = s;
      st.alpha = alpha;
      sepSum += s * p.area;
      sepArea += p.area;
      // 横滑り時の翼端クロスフロー損失（ウイングレットがあるほど遮断される）
      const latRatio2 = (vRel[2] * vRel[2]) / V2;
      const isWing = p.part === 'wing' || p.part === 'elevator';
      const crossLiftKeep = isWing ? Math.max(0.45, 1 - 0.45 * (1 - m.wingletFactor) * latRatio2) : 1;
      const highSpeedFactor = Math.min(1.8, Math.max(0.1, (V - 4.2) / 3.8));
      // 法線力係数：付着流（揚力傾斜 a）＋高速域のデルタ前縁渦揚力と剥離流（平板）のブレンド
      const vortexCn = isWing
        ? 0.42 * deltaFactor * highSpeedFactor * sinA * Math.abs(sinA) * cosA
        : 0;
      const fAtt = (m.liftSlope * sinA * cosA + vortexCn) * crossLiftKeep;
      const fSep = 1.95 * sinA * (0.55 + 0.45 * Math.abs(sinA));
      const cn = (1 - s) * fAtt + s * fSep;
      const q = 0.5 * AIR_DENSITY * p.area;
      const fn = scale(n, -q * V2 * cn);
      if (p.part !== 'keel') {
        aeroBendMomentSum += fn[1] * Math.abs(c[2]);
      }
      const vt = sub(vRel, scale(n, vn));
      const crossDrag = isWing ? 0.95 * (1 - m.wingletFactor) * latRatio2 : 0;
      const ffSkin = scale(vt, -q * V * (m.skinFriction + crossDrag));
      // 前縁吸引（有限翼の誘導抗力低減＋高速域の細長デルタ渦吸引）
      let suctionMag = 0;
      if (p.part === 'wing') {
        const deltaSuction = 1.25 * sharpDelta * highSpeedFactor;
        const wingSuction = 0.65 * arSuction * crossLiftKeep;
        suctionMag = q * V2 * (1 - s) * (deltaSuction + wingSuction) * sinA * sinA;
      }
      const fSuction = suctionMag > 0 ? scale(d, -suctionMag) : ([0, 0, 0] as V3);
      const ffFlex = p.part === 'keel' ? ([0, 0, 0] as V3) : scale(vt, -q * V * flexDrag);
      const f = add(fn, ffSkin);
      // 作用点：付着流は 1/4 翼弦、剥離すると翼弦の中央へ（→ 失速で機首が下がる）
      const pt = sub(c, scale(d, p.chord * 0.25 * (1 - s)));
      fB = add(fB, add(add(f, ffFlex), fSuction));
      tB = add(tB, add(cross(pt, f), cross(p.centroid, ffFlex)));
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

    // 投擲時の慣性・座屈負荷と飛行中の空力曲げモーメントから、翼の弾塑性たわみ・ねじりを更新
    const rig = m.rigidity;
    const mAeroBend = 0.5 * aeroBendMomentSum;
    const aExtB = qRotateInv(this.quat, scale(fExtW, 1 / m.mass));
    const aFwd = Math.max(0, aExtB[0]);
    // 投擲パルス中の加速負荷：キールを押す力で片翼に働く慣性曲げ・座屈モーメント
    // 低速投擲では線形弾性に留まり、高加速域では紙の座屈により非線形に増加する
    const wingHalfMass = 0.35 * m.mass;
    const wingArm = 0.45 * rig.halfSpan;
    const mThrowBend = wingHalfMass * aFwd * wingArm * (0.45 + Math.pow(aFwd / 115, 2));
    const totalBendMoment = mAeroBend + mThrowBend;
    if (Math.abs(totalBendMoment) > this.peakBendMomentNm) {
      this.peakBendMomentNm = Math.abs(totalBendMoment);
    }

    let elastic = this.wingFlex - this.wingPlasticFlex;
    const targetElastic = Math.max(
      -MAX_WING_FLEX,
      Math.min(MAX_WING_FLEX, totalBendMoment / rig.bendingStiffness),
    );
    const flexAcc =
      rig.naturalFreq * rig.naturalFreq * (targetElastic - elastic) -
      2 * rig.dampingRatio * rig.naturalFreq * this.wingFlexVel;
    this.wingFlexVel += flexAcc * dt;
    elastic += this.wingFlexVel * dt;

    // 降伏角を超えた分は紙の折り癖（塑性変形）として不可逆に加算される
    const absElastic = Math.abs(elastic);
    if (absElastic > rig.yieldAngleRad) {
      const excess = absElastic - rig.yieldAngleRad;
      const dPlastic = Math.sign(elastic) * excess * Math.min(1, PLASTIC_YIELD_RATE * dt);
      const nextPlastic = Math.max(-MAX_PLASTIC_FLEX, Math.min(MAX_PLASTIC_FLEX, this.wingPlasticFlex + dPlastic));
      const applied = nextPlastic - this.wingPlasticFlex;
      this.wingPlasticFlex = nextPlastic;
      elastic -= applied;
    }
    this.wingFlex = Math.max(-MAX_WING_FLEX, Math.min(MAX_WING_FLEX, this.wingPlasticFlex + elastic));

    // 翼端ねじり（巡航動圧を超える高速域での空力ねじり＋降伏後の折り癖連成）
    const qExcess = Math.max(0, 0.5 * AIR_DENSITY * this.airspeed * this.airspeed - 18);
    const yieldMoment = rig.bendingStiffness * rig.yieldAngleRad;
    const twistMoment =
      0.025 * qExcess * rig.halfSpan * rig.rootChord * rig.rootChord * (0.15 + Math.abs(this.wingFlex)) +
      0.03 * Math.max(0, Math.abs(totalBendMoment) - yieldMoment * 0.6);
    const targetTwist = Math.min(
      MAX_WING_TWIST,
      twistMoment / rig.torsionalStiffness + 0.14 * Math.abs(this.wingPlasticFlex),
    );
    this.wingTwist += (targetTwist - this.wingTwist) * Math.min(1, 28 * dt);

    if (Math.abs(this.wingFlex) > this.maxWingFlexRad) this.maxWingFlexRad = Math.abs(this.wingFlex);
    if (Math.abs(this.wingTwist) > this.maxWingTwistRad) this.maxWingTwistRad = Math.abs(this.wingTwist);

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
