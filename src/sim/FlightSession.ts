import { AirField } from './AirField';
import { GliderBody } from './GliderBody';
import { buildGliderFromFold, PRESET_RECIPES, type FoldRecipe, type PresetId } from './GliderModel';
import { presetIdForRecipe } from './OrigamiFold';
import type { StageSpec } from './Stage';
import { framesAt } from './Frames';
import { WakeField } from './WakeField';
import { add, dot, qFromYawPitch, qRotate, scale, sub, type Quat, type V3 } from './vec';

export type Phase = 'aim' | 'flight' | 'landed';

export interface FlightFrame {
  readonly t: number;
  readonly pos: V3;
  readonly quat: Quat;
  readonly elevator: number;
}

export interface FlightResult {
  readonly distance: number;
  readonly maxAltitude: number;
  readonly thermalCombo: number;
  readonly score: number;
  readonly endReason: 'ground' | 'obstacle' | 'timeout';
  readonly presetId: PresetId;
  readonly recipe: FoldRecipe;
  readonly frames: readonly FlightFrame[];
}

/** 投擲パワー段階 1〜5 → 初速 [m/s] */
export const POWER_SPEED = [0, 3.5, 5, 6.5, 8, 9.5] as const;
const PHYSICS_DT = 1 / 600;
const AIR_TICK = 0.1;
const RECORD_DT = 1 / 30;
/** 投擲パルスを受け渡す時間（RULER FLICK StrainField の解放パルスと同じ「数フレームかけて運動量を渡す」） */
const PULSE_TIME = 0.06;
const ELEVATOR_RANGE = (12 * Math.PI) / 180;
const ELEVATOR_RATE = (90 * Math.PI) / 180;
const MAX_FLIGHT_TIME = 150;
/** 後流（翼端渦）を出す・測る間隔 */
const WAKE_DT = 1 / 60;
const GHOST_WEIGHT_N = 0.004 * 9.8;

export class FlightSession {
  public readonly air: AirField;
  /** 翼端渦（自機とゴーストが出す細かい空気の乱れ） */
  public readonly wake = new WakeField();
  /** 再生中のゴーストの軌跡（あれば後流を出す） */
  public ghostFrames: readonly FlightFrame[] | null = null;
  /** 直近の後流の速度（左翼・中心・右翼、世界座標） */
  public readonly wakeAt: [V3, V3, V3] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  private wakeAcc = 0;
  /** リプレイ再生中の軌跡（物理を回さず、記録どおりに動かす） */
  public replayFrames: readonly FlightFrame[] | null = null;
  public replaySpeed = 1;
  private replayStats: Omit<FlightResult, 'frames' | 'presetId' | 'recipe' | 'endReason'> | null = null;
  public phase: Phase = 'aim';
  public presetId: PresetId = 'dart';
  public foldRecipe: FoldRecipe = PRESET_RECIPES.dart;
  public body: GliderBody;
  /** 0〜1 の溜め（パワーサークル）。段階は ceil(charge*5) */
  public charge = 0;
  /** 仰角 rad（0〜90°） */
  public elevation = (15 * Math.PI) / 180;
  /** 左右の向き rad */
  public yaw = 0;
  /** 上下入力 −1〜1（上 = 機首上げ） */
  public pitchInput = 0;
  public flightTime = 0;
  public maxAltitude = 0;
  public thermalCombo = 0;
  public result: FlightResult | null = null;
  public lastLandingSpot: V3 | null = null;
  private frames: FlightFrame[] = [];
  private recordAcc = 0;
  private airAcc = 0;
  private physAcc = 0;
  private thermalVisited = new Set<string>();
  private thermalEntryAlt = new Map<string, number>();
  private landedTimer = 0;
  private endReason: FlightResult['endReason'] = 'ground';
  private readonly tmp: V3 = [0, 0, 0];
  /** 構え中に追加で回す天気の残り秒数（サーマルの立ち上がり） */
  public warmUpRemaining = 0;
  private readonly ownsAir: boolean;

  constructor(public readonly stage: StageSpec, sharedAir?: AirField) {
    if (sharedAir) {
      this.air = sharedAir;
      this.ownsAir = false;
      this.warmUpRemaining = 0;
    } else {
      this.air = new AirField(stage);
      this.ownsAir = true;
      // 起動を止めないよう、最初は少しだけ回して残りは構え中に少しずつ進める
      this.air.warmUp(4);
      this.warmUpRemaining = 26;
    }
    this.body = new GliderBody(buildGliderFromFold(this.foldRecipe));
    this.resetAim();
  }

  public get powerLevel(): number {
    return Math.max(0, Math.min(5, Math.ceil(this.charge * 5 - 1e-6)));
  }

  public selectFold(recipe: FoldRecipe): void {
    if (this.phase === 'flight' && !this.replayFrames) return;
    this.foldRecipe = recipe;
    this.presetId = presetIdForRecipe(recipe) ?? 'dart';
    this.resetAim();
  }

  public selectPreset(id: PresetId): void {
    this.selectFold(PRESET_RECIPES[id]);
  }

  public resetAim(): void {
    this.stopReplay();
    this.phase = 'aim';
    this.body = new GliderBody(buildGliderFromFold(this.foldRecipe));
    this.body.frozen = true;
    this.charge = 0;
    this.flightTime = 0;
    this.result = null;
    this.frames = [];
    this.recordAcc = 0;
    this.physAcc = 0;
    this.thermalVisited.clear();
    this.thermalEntryAlt.clear();
    this.thermalCombo = 0;
    this.landedTimer = 0;
    this.pitchInput = 0;
    this.wake.clear();
    this.wakeAcc = 0;
    for (const w of this.wakeAt) w.fill(0);
    this.holdPose();
  }

  /** 構え中：手に持った機体の姿勢を仰角・向きに合わせる */
  public holdPose(): void {
    const b = this.body;
    b.quat = qFromYawPitch(this.yaw, this.elevation);
    // 持ち手（グリップ）が手元の位置に来るように置く
    b.pos = sub(this.stage.launch, qRotate(b.quat, b.model.gripPoint));
    b.vel = [0, 0, 0];
    b.omega = [0, 0, 0];
    this.maxAltitude = b.pos[1];
  }

  public setAim(charge: number, elevation: number, yaw: number): void {
    if (this.phase !== 'aim') return;
    this.charge = Math.max(0, Math.min(1, charge));
    this.elevation = Math.max(0, Math.min(Math.PI / 2, elevation));
    this.yaw = Math.max(-0.5, Math.min(0.5, yaw));
    this.holdPose();
  }

  /** 離す＝溜めた歪みを持ち手から運動量パルスとして機体へ渡す */
  public release(speedOverride?: number): boolean {
    const hasOverride = typeof speedOverride === 'number' && Number.isFinite(speedOverride) && speedOverride > 0;
    if (this.phase !== 'aim' || (!hasOverride && this.powerLevel < 1)) {
      this.charge = 0;
      return false;
    }
    const b = this.body;
    const v = hasOverride ? speedOverride : POWER_SPEED[this.powerLevel];
    const dir = qRotate(b.quat, [1, 0, 0]);
    // 運動量 J = m v を PULSE_TIME かけて受け渡す。手の支えで重力を打ち消す分も足す
    const force = add(scale(dir, (b.model.mass * v) / PULSE_TIME), [0, b.model.mass * 9.8, 0]);
    b.pulses.push({ force, point: [0, 0, 0], remaining: PULSE_TIME });
    b.frozen = false;
    b.elevator = b.model.elevatorTrim;
    this.phase = 'flight';
    this.flightTime = 0;
    this.maxAltitude = b.pos[1];
    return true;
  }

  public update(realDt: number): void {
    const dt = Math.min(realDt, 0.05);
    if (this.ownsAir) {
      if (this.warmUpRemaining > 0) {
        const chunk = Math.min(this.warmUpRemaining, 0.3);
        this.air.step(chunk);
        this.warmUpRemaining -= chunk;
      }
      // 天気（粗格子）は 0.1 秒ごとに進める
      this.airAcc += dt;
      while (this.airAcc >= AIR_TICK) {
        this.airAcc -= AIR_TICK;
        this.air.step(AIR_TICK);
      }
    }
    if (this.phase === 'aim') return;
    if (this.replayFrames) {
      this.updateReplay(dt);
      return;
    }

    const b = this.body;
    if (this.phase === 'flight') {
      // エレベーター：後縁の折り目を指で曲げる（速度制限つき）
      const target = b.model.elevatorTrim + this.pitchInput * ELEVATOR_RANGE;
      const step = ELEVATOR_RATE * dt;
      b.elevator += Math.max(-step, Math.min(step, target - b.elevator));
    }

    if (this.phase === 'flight') this.updateWake(dt);
    else this.wake.step(dt, (p, out) => this.air.sample(p, out));

    this.physAcc += dt;
    const spanW = qRotate(b.quat, [0, 0, 1]);
    const half = b.model.span / 2;
    const [wl, wc, wr] = this.wakeAt;
    const sampler = (p: V3, out: V3): V3 => {
      this.air.sample(p, out);
      // 後流は翼幅方向の 3 点で測った値を線形にならす（左右で違えば機体が傾く）
      const s = Math.max(-1, Math.min(1, ((p[0] - b.pos[0]) * spanW[0] + (p[1] - b.pos[1]) * spanW[1] + (p[2] - b.pos[2]) * spanW[2]) / half));
      const a = s < 0 ? wl : wr;
      const k = Math.abs(s);
      out[0] += wc[0] + (a[0] - wc[0]) * k;
      out[1] += wc[1] + (a[1] - wc[1]) * k;
      out[2] += wc[2] + (a[2] - wc[2]) * k;
      return out;
    };
    while (this.physAcc >= PHYSICS_DT) {
      this.physAcc -= PHYSICS_DT;
      if (this.phase === 'flight') {
        b.step(PHYSICS_DT, sampler);
        this.flightTime += PHYSICS_DT;
        if (this.checkCollisions()) break;
      } else {
        this.slideOnGround(PHYSICS_DT);
      }
    }
    if (this.phase === 'flight') {
      this.maxAltitude = Math.max(this.maxAltitude, b.pos[1]);
      this.trackThermals();
      this.recordAcc += dt;
      if (this.recordAcc >= RECORD_DT) {
        this.recordAcc = 0;
        this.frames.push({ t: this.flightTime, pos: [...b.pos], quat: [...b.quat], elevator: b.elevator });
      }
      if (this.flightTime > MAX_FLIGHT_TIME) this.finish('timeout');
    } else if (this.phase === 'landed' && !this.result) {
      this.landedTimer += dt;
      if (this.landedTimer > 0.6 || Math.hypot(...b.vel) < 0.05) this.finishResult();
    }
  }

  /** 記録した軌跡を再生する（リプレイURL・GIF 用）。終わると結果カード用の result が入る */
  public startReplay(
    presetId: PresetId,
    frames: readonly FlightFrame[],
    stats: Omit<FlightResult, 'frames' | 'presetId' | 'recipe' | 'endReason'>,
    speed = 1,
    recipe?: FoldRecipe,
  ): void {
    if (frames.length < 2) return;
    if (recipe) this.selectFold(recipe);
    else this.selectPreset(presetId);
    this.replayFrames = frames;
    this.replayStats = stats;
    this.replaySpeed = speed;
    this.phase = 'flight';
    this.flightTime = 0;
    this.applyReplayFrame(0);
  }

  public stopReplay(): void {
    this.replayFrames = null;
    this.replayStats = null;
    this.replaySpeed = 1;
  }

  private applyReplayFrame(_dt: number): void {
    const fr = this.replayFrames;
    if (!fr) return;
    const b = this.body;
    const f = framesAt(fr, this.flightTime);
    if (!f) return;
    const prev = framesAt(fr, Math.max(0, this.flightTime - 0.05));
    if (prev && this.flightTime > 0.05) b.vel = scale(sub(f.pos, prev.pos), 1 / 0.05);
    b.pos = [...f.pos];
    b.quat = [...f.quat];
    b.elevator = f.elevator;
    b.frozen = true;
    b.lastAeroForce = scale(qRotate(b.quat, [0, 1, 0]), b.model.mass * 9.8);
    this.maxAltitude = Math.max(this.maxAltitude, b.pos[1]);
  }

  private updateReplay(dt: number): void {
    const fr = this.replayFrames!;
    const last = fr[fr.length - 1];
    if (this.phase === 'flight') {
      this.flightTime = Math.min(last.t, this.flightTime + dt * this.replaySpeed);
      this.applyReplayFrame(dt * this.replaySpeed);
      this.updateWake(dt * this.replaySpeed);
      if (this.flightTime >= last.t) {
        this.phase = 'landed';
        this.body.vel = [0, 0, 0];
        const st = this.replayStats!;
        this.thermalCombo = st.thermalCombo;
        this.result = { ...st, endReason: 'ground', presetId: this.presetId, recipe: this.foldRecipe, frames: fr };
      }
    }
  }

  /** 後流：自機とゴーストの翼端渦を出し、流し、機体の 3 点での速度を測る */
  private updateWake(dt: number): void {
    const b = this.body;
    const air = (p: V3, out: V3): V3 => this.air.sample(p, out);
    this.wakeAcc += dt;
    if (this.wakeAcc >= WAKE_DT) {
      const edt = this.wakeAcc;
      this.wakeAcc = 0;
      const half = b.model.span / 2;
      // 自機：揚力 = 空力のうち対気速度に垂直な成分
      const u = this.air.sample(b.pos, [0, 0, 0]);
      const vRel = sub(b.vel, u);
      const V = Math.hypot(...vRel);
      if (V > 0.5) {
        const f = b.lastAeroForce;
        const lift = sub(f, scale(vRel, dot(f, vRel) / (V * V)));
        this.wake.emit(b.pos, vRel, lift, qRotate(b.quat, [0, 0, 1]), half, 0, edt);
      }
      // ゴースト：記録した軌跡から速度を出し、揚力 ≒ 重さを機体の上向きに
      if (this.ghostFrames) {
        const g0 = framesAt(this.ghostFrames, this.flightTime - edt);
        const g1 = framesAt(this.ghostFrames, this.flightTime);
        const last = this.ghostFrames[this.ghostFrames.length - 1];
        if (g0 && g1 && this.flightTime < last.t) {
          const gv = scale(sub(g1.pos, g0.pos), 1 / edt);
          const up = qRotate(g1.quat, [0, 1, 0]);
          this.wake.emit(g1.pos, gv, scale(up, GHOST_WEIGHT_N), qRotate(g1.quat, [0, 0, 1]), half, 1, edt);
        }
      }
      this.wake.step(edt, air);
      const spanW = qRotate(b.quat, [0, 0, 1]);
      const pts: V3[] = [add(b.pos, scale(spanW, -half * 0.6)), b.pos, add(b.pos, scale(spanW, half * 0.6))];
      for (let i = 0; i < 3; i++) {
        this.wakeAt[i].fill(0);
        this.wake.addVelocity(pts[i], this.wakeAt[i], 0);
      }
    }
  }

  public get distance(): number {
    const d = sub(this.body.pos, this.stage.launch);
    return Math.max(0, Math.hypot(d[0], d[2]));
  }

  /** 機体位置での上昇気流 [m/s]（HUD・演出用） */
  public updraftHere(): number {
    return this.air.sample(this.body.pos, this.tmp)[1];
  }

  private checkCollisions(): boolean {
    const b = this.body;
    let minY = Infinity;
    for (const p of b.model.panels) {
      for (const v of p.polygon) {
        const w = b.bodyToWorld(v);
        if (w[1] < minY) minY = w[1];
        for (const o of this.stage.obstacles) {
          if (
            w[0] > o.min[0] && w[0] < o.max[0] &&
            w[1] > o.min[1] && w[1] < o.max[1] &&
            w[2] > o.min[2] && w[2] < o.max[2]
          ) {
            // 屋根の上なら着地、側面なら衝突
            if (w[1] > o.max[1] - 0.25 && b.vel[1] <= 0) {
              b.pos[1] += o.max[1] - w[1];
              this.touchDown();
              return true;
            }
            this.endReason = 'obstacle';
            b.vel = scale(b.vel, -0.15);
            b.omega = scale(b.omega, 0.2);
            b.frozen = true;
            this.finish('obstacle');
            return true;
          }
        }
      }
    }
    if (minY < 0) {
      b.pos[1] -= minY;
      this.touchDown();
      return true;
    }
    return false;
  }

  private touchDown(): void {
    this.phase = 'landed';
    this.endReason = 'ground';
    this.body.vel[1] = Math.max(0, this.body.vel[1]);
    this.lastLandingSpot = [...this.body.pos];
  }

  private slideOnGround(dt: number): void {
    const b = this.body;
    if (b.frozen) return;
    const k = Math.exp(-5 * dt);
    b.vel = [b.vel[0] * k, 0, b.vel[2] * k];
    b.omega = scale(b.omega, Math.exp(-10 * dt));
    b.pos = add(b.pos, scale(b.vel, dt));
  }

  private trackThermals(): void {
    const b = this.body;
    for (const s of this.stage.heatSources) {
      const dx = b.pos[0] - s.pos[0];
      const dz = b.pos[2] - s.pos[2];
      const inside = Math.hypot(dx, dz) < s.radius * 1.5;
      if (inside) {
        if (!this.thermalEntryAlt.has(s.id)) this.thermalEntryAlt.set(s.id, b.pos[1]);
        const gained = b.pos[1] - (this.thermalEntryAlt.get(s.id) ?? b.pos[1]);
        if (gained > 1.5 && !this.thermalVisited.has(s.id)) {
          this.thermalVisited.add(s.id);
          this.thermalCombo++;
        }
      } else {
        this.thermalEntryAlt.delete(s.id);
      }
    }
  }

  private finish(reason: FlightResult['endReason']): void {
    this.endReason = reason;
    this.phase = 'landed';
    this.lastLandingSpot = [...this.body.pos];
    this.finishResult();
  }

  private finishResult(): void {
    if (this.result) return;
    const distance = this.distance;
    const maxAlt = this.maxAltitude;
    const combo = this.thermalVisited.size;
    this.thermalCombo = combo;
    this.frames.push({ t: this.flightTime, pos: [...this.body.pos], quat: [...this.body.quat], elevator: this.body.elevator });
    this.result = {
      distance,
      maxAltitude: maxAlt,
      thermalCombo: combo,
      score: Math.round(distance * 10 + maxAlt * 5 + combo * 150),
      endReason: this.endReason,
      presetId: this.presetId,
      recipe: this.foldRecipe,
      frames: this.frames,
    };
  }
}
