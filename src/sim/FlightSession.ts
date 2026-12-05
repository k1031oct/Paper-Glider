import { AirField } from './AirField';
import { GliderBody } from './GliderBody';
import { PRESETS, type PresetId } from './GliderModel';
import type { StageSpec } from './Stage';
import { add, qFromYawPitch, qRotate, scale, sub, type Quat, type V3 } from './vec';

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

export class FlightSession {
  public readonly air: AirField;
  public phase: Phase = 'aim';
  public presetId: PresetId = 'dart';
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

  constructor(public readonly stage: StageSpec) {
    this.air = new AirField(stage);
    // 起動を止めないよう、最初は少しだけ回して残りは構え中に少しずつ進める
    this.air.warmUp(4);
    this.warmUpRemaining = 26;
    this.body = new GliderBody(PRESETS[this.presetId]);
    this.resetAim();
  }

  public get powerLevel(): number {
    return Math.max(0, Math.min(5, Math.ceil(this.charge * 5 - 1e-6)));
  }

  public selectPreset(id: PresetId): void {
    if (this.phase === 'flight') return;
    this.presetId = id;
    this.resetAim();
  }

  public resetAim(): void {
    this.phase = 'aim';
    this.body = new GliderBody(PRESETS[this.presetId]);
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
  public release(): boolean {
    if (this.phase !== 'aim' || this.powerLevel < 1) {
      this.charge = 0;
      return false;
    }
    const b = this.body;
    const v = POWER_SPEED[this.powerLevel];
    const dir = qRotate(b.quat, [1, 0, 0]);
    // 運動量 J = m v を PULSE_TIME かけて受け渡す。手の支えで重力を打ち消す分も足す
    const force = add(scale(dir, (b.model.mass * v) / PULSE_TIME), [0, b.model.mass * 9.8, 0]);
    b.pulses.push({ force, point: b.model.gripPoint, remaining: PULSE_TIME });
    b.frozen = false;
    b.elevator = b.model.elevatorTrim;
    this.phase = 'flight';
    this.flightTime = 0;
    this.maxAltitude = b.pos[1];
    return true;
  }

  public update(realDt: number): void {
    const dt = Math.min(realDt, 0.05);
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
    if (this.phase === 'aim') return;

    const b = this.body;
    if (this.phase === 'flight') {
      // エレベーター：後縁の折り目を指で曲げる（速度制限つき）
      const target = b.model.elevatorTrim + this.pitchInput * ELEVATOR_RANGE;
      const step = ELEVATOR_RATE * dt;
      b.elevator += Math.max(-step, Math.min(step, target - b.elevator));
    }

    this.physAcc += dt;
    const sampler = (p: V3, out: V3): V3 => this.air.sample(p, out);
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
      frames: this.frames,
    };
  }
}
