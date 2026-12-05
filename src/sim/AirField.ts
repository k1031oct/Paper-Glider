import { SpacePacketGrid } from '../engine/SpacePacketGrid';
import { MediumFluxSolver } from '../engine/MediumFluxSolver';
import type { AmbientMediumSpec } from '../engine/types';
import type { StageSpec } from './Stage';
import type { V3 } from './vec';

/** 4D Space Engine MaterialCatalog の標準大気（Air）をそのまま使う */
export const AIR: AmbientMediumSpec = {
  id: 'air',
  name: '標準大気 (Air)',
  density: 0.0012,
  viscosity: 0.045,
  permittivity: 1.0006,
  breakdownThreshold: 12.0,
  oxidizerRatio: 0.21,
  ambientHeat: 0.05,
};

export interface AirFieldOptions {
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
  readonly cellSize: number;
  readonly center: V3;
}

/** 校庭全体の天気を持つ粗い空間パケット格子（設計書 §3.4 の粗格子） */
export const DEFAULT_AIR_OPTIONS: AirFieldOptions = {
  nx: 48,
  ny: 20,
  nz: 24,
  cellSize: 8,
  center: [160, 72, 0],
};

const GRAVITY: V3 = [0, -9.8, 0];
/** 風の鉛直プロファイル（対数則、粗度長 0.3m、10m で 1.0） */
const windProfile = (y: number): number =>
  y <= 0.3 ? 0 : Math.min(1.4, Math.log(y / 0.3) / Math.log(10 / 0.3));

/**
 * 空気の場：SpacePacketGrid（運動量フロー P を風速 [m/s] として扱う）＋ MediumFluxSolver（熱→密度差浮力）。
 * エンジンに無い「非圧縮の圧力投影」「固体セル」「卓越風への緩和」をここで足している（設計書 §3.4【新規】）。
 */
export class AirField {
  public readonly grid: SpacePacketGrid;
  public readonly solid: Uint8Array;
  private readonly medium = new MediumFluxSolver();
  private readonly pressure: Float32Array;
  private readonly pressureNext: Float32Array;
  private readonly divergence: Float32Array;
  private readonly windX: Float32Array;
  private readonly windZ: Float32Array;
  private readonly neighborKind: Uint8Array;
  private simTime = 0;

  /** 卓越風へ戻る緩和率 [1/s]（大きいほど上昇気流が弱く、すぐ収まる） */
  public relaxRate = 0.3;
  /** 熱が周囲温度へ冷める率 [1/s] */
  public coolingRate = 0.1;
  public viscosity = 0.6;
  public projectionIterations = 8;

  constructor(public readonly stage: StageSpec, opts: AirFieldOptions = { ...DEFAULT_AIR_OPTIONS, center: stage.airCenter }) {
    this.grid = new SpacePacketGrid(opts.nx, opts.ny, opts.nz, opts.cellSize, opts.center);
    const n = this.grid.count;
    this.solid = new Uint8Array(n);
    this.pressure = new Float32Array(n);
    this.pressureNext = new Float32Array(n);
    this.divergence = new Float32Array(n);
    this.windX = new Float32Array(n);
    this.windZ = new Float32Array(n);
    this.neighborKind = new Uint8Array(n);
    this.medium.syncMediumBaseline(this.grid, AIR);

    const g = this.grid;
    for (let z = 0; z < g.nz; z++) {
      for (let y = 0; y < g.ny; y++) {
        for (let x = 0; x < g.nx; x++) {
          const idx = g.index(x, y, z);
          const c = g.packetCenter(x, y, z);
          const prof = windProfile(c[1]);
          this.windX[idx] = stage.wind[0] * prof;
          this.windZ[idx] = stage.wind[2] * prof;
          let isSolid = c[1] < 0;
          for (const o of stage.obstacles) {
            if (
              c[0] >= o.min[0] && c[0] <= o.max[0] &&
              c[1] >= o.min[1] && c[1] <= o.max[1] &&
              c[2] >= o.min[2] && c[2] <= o.max[2]
            ) {
              isSolid = true;
            }
          }
          this.solid[idx] = isSolid ? 1 : 0;
          if (!isSolid) {
            g.px[idx] = this.windX[idx];
            g.pz[idx] = this.windZ[idx];
          }
        }
      }
    }
  }

  public get time(): number {
    return this.simTime;
  }

  /** 開始前に天気を回しておく（サーマルが立ち上がった状態から遊べるように） */
  public warmUp(seconds: number, dt = 0.1): void {
    for (let t = 0; t < seconds; t += dt) this.step(dt);
  }

  public step(dt: number): void {
    const g = this.grid;
    let remaining = dt;
    while (remaining > 1e-6) {
      const h = Math.min(remaining, 0.1);
      remaining -= h;
      this.simTime += h;

      // 1. 熱源 → U_vib 注入（MediumFluxSolver の hot_air と同じ「熱」経路。密度は触らない）
      for (const s of this.stage.heatSources) this.injectHeat(s.pos, s.radius, s.power * this.stage.heatScale * h);

      // 2. 周囲温度への冷却
      const amb = AIR.ambientHeat;
      const cool = Math.min(1, this.coolingRate * h);
      for (let i = 0; i < g.count; i++) {
        g.vibrationEnergy[i] += (amb - g.vibrationEnergy[i]) * cool;
      }

      // 3. エンジンの媒質チャネル：熱伝導・密度差浮力対流・熱の移流
      this.medium.solve(g, GRAVITY, h, h);

      // 4. 運動量：拡散（粘性）＋ 卓越風への緩和
      this.diffuseAndRelax(h);

      // 5. 非圧縮化（圧力投影）と固体・外周の境界条件
      this.project();
    }
  }

  /** 位置 p の風速 [m/s]（窓の外は卓越風プロファイル） */
  public sample(p: V3, out: V3 = [0, 0, 0]): V3 {
    const g = this.grid;
    if (
      p[0] < g.minBound[0] || p[0] > g.maxBound[0] ||
      p[1] < g.minBound[1] || p[1] > g.maxBound[1] ||
      p[2] < g.minBound[2] || p[2] > g.maxBound[2]
    ) {
      const prof = windProfile(p[1]);
      out[0] = this.stage.wind[0] * prof;
      out[1] = 0;
      out[2] = this.stage.wind[2] * prof;
      return out;
    }
    out[0] = g.sampleField(g.px, p);
    out[1] = g.sampleField(g.py, p);
    out[2] = g.sampleField(g.pz, p);
    if (p[1] < 6) {
      // 地表の境界層：格子より細かい地面近くは対数則で弱める
      const k = windProfile(p[1]) / Math.max(windProfile(6), 1e-3);
      out[0] *= k;
      out[2] *= k;
      out[1] *= Math.min(1, p[1] / 6);
    }
    return out;
  }

  public heatAt(p: V3): number {
    return this.grid.sampleField(this.grid.vibrationEnergy, p);
  }

  private injectHeat(pos: V3, radius: number, amount: number): void {
    const g = this.grid;
    const r2 = radius * radius;
    const [gx, gy, gz] = g.worldToGrid(pos);
    const rc = Math.ceil(radius / g.cellSize) + 1;
    for (let z = Math.max(1, Math.floor(gz) - rc); z <= Math.min(g.nz - 2, Math.ceil(gz) + rc); z++) {
      for (let y = Math.max(1, Math.floor(gy) - rc); y <= Math.min(g.ny - 2, Math.ceil(gy) + rc); y++) {
        for (let x = Math.max(1, Math.floor(gx) - rc); x <= Math.min(g.nx - 2, Math.ceil(gx) + rc); x++) {
          const c = g.packetCenter(x, y, z);
          const dx = c[0] - pos[0];
          const dy = c[1] - pos[1];
          const dz = c[2] - pos[2];
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > r2) continue;
          const idx = g.index(x, y, z);
          if (this.solid[idx]) continue;
          g.vibrationEnergy[idx] += amount * (1 - Math.sqrt(d2) / radius);
          g.isSleeping[idx] = 0;
        }
      }
    }
  }

  private diffuseAndRelax(dt: number): void {
    const g = this.grid;
    const { nx, ny, nz } = g;
    const nu = Math.min(0.15, (this.viscosity * dt) / (g.cellSize * g.cellSize) * 6) / 6;
    const k = Math.min(1, this.relaxRate * dt);
    const arrs = [g.px, g.py, g.pz];
    const next = [g.pxNext, g.pyNext, g.pzNext];
    for (let a = 0; a < 3; a++) {
      const src = arrs[a];
      const dst = next[a];
      const target = a === 0 ? this.windX : a === 2 ? this.windZ : null;
      for (let z = 1; z < nz - 1; z++) {
        for (let y = 1; y < ny - 1; y++) {
          for (let x = 1; x < nx - 1; x++) {
            const i = g.index(x, y, z);
            if (this.solid[i]) {
              dst[i] = 0;
              continue;
            }
            const lap =
              src[i - 1] + src[i + 1] + src[i - nx] + src[i + nx] + src[i - nx * ny] + src[i + nx * ny] - 6 * src[i];
            const goal = target ? target[i] : 0;
            dst[i] = src[i] + nu * lap + (goal - src[i]) * k;
          }
        }
      }
      // 外周は卓越風のまま
      for (let i = 0; i < g.count; i++) {
        if (g.isBoundary[i]) dst[i] = target && !this.solid[i] ? target[i] : 0;
      }
    }
    [g.px, g.pxNext] = [g.pxNext, g.px];
    [g.py, g.pyNext] = [g.pyNext, g.py];
    [g.pz, g.pzNext] = [g.pzNext, g.pz];
  }

  private project(): void {
    const g = this.grid;
    const { nx, ny, nz } = g;
    const sxy = nx * ny;
    const inv2h = 1 / (2 * g.cellSize);
    const h2 = g.cellSize * g.cellSize;
    const solid = this.solid;
    const div = this.divergence;
    // 固体セルの速度は 0
    for (let i = 0; i < g.count; i++) {
      if (solid[i]) {
        g.px[i] = 0;
        g.py[i] = 0;
        g.pz[i] = 0;
      }
    }
    for (let z = 1; z < nz - 1; z++) {
      for (let y = 1; y < ny - 1; y++) {
        for (let x = 1; x < nx - 1; x++) {
          const i = g.index(x, y, z);
          div[i] = solid[i]
            ? 0
            : (g.px[i + 1] - g.px[i - 1] + g.py[i + nx] - g.py[i - nx] + g.pz[i + sxy] - g.pz[i - sxy]) * inv2h;
        }
      }
    }
    // 固体は「自分の値」（ノイマン）、外周は 0（開放）として扱うため、近傍の種類を 0/1/2 で前計算しておく
    const kind = this.neighborKind;
    for (let i = 0; i < g.count; i++) kind[i] = solid[i] ? 2 : g.isBoundary[i] ? 1 : 0;
    let p = this.pressure;
    let pn = this.pressureNext;
    const offs = [-1, 1, -nx, nx, -sxy, sxy];
    for (let it = 0; it < this.projectionIterations; it++) {
      for (let z = 1; z < nz - 1; z++) {
        for (let y = 1; y < ny - 1; y++) {
          let i = g.index(1, y, z);
          for (let x = 1; x < nx - 1; x++, i++) {
            if (kind[i] === 2) {
              pn[i] = 0;
              continue;
            }
            const pi = p[i];
            let sum = 0;
            for (let k = 0; k < 6; k++) {
              const j = i + offs[k];
              const kj = kind[j];
              sum += kj === 0 ? p[j] : kj === 2 ? pi : 0;
            }
            pn[i] = (sum - h2 * div[i]) / 6;
          }
        }
      }
      const t = p;
      p = pn;
      pn = t;
    }
    for (let z = 1; z < nz - 1; z++) {
      for (let y = 1; y < ny - 1; y++) {
        let i = g.index(1, y, z);
        for (let x = 1; x < nx - 1; x++, i++) {
          if (kind[i] === 2) continue;
          const pi = p[i];
          const xm = kind[i - 1] === 0 ? p[i - 1] : kind[i - 1] === 2 ? pi : 0;
          const xp = kind[i + 1] === 0 ? p[i + 1] : kind[i + 1] === 2 ? pi : 0;
          const ym = kind[i - nx] === 0 ? p[i - nx] : kind[i - nx] === 2 ? pi : 0;
          const yp = kind[i + nx] === 0 ? p[i + nx] : kind[i + nx] === 2 ? pi : 0;
          const zm = kind[i - sxy] === 0 ? p[i - sxy] : kind[i - sxy] === 2 ? pi : 0;
          const zp = kind[i + sxy] === 0 ? p[i + sxy] : kind[i + sxy] === 2 ? pi : 0;
          g.px[i] -= (xp - xm) * inv2h;
          g.py[i] -= (yp - ym) * inv2h;
          g.pz[i] -= (zp - zm) * inv2h;
          // 固体（地面・屋根）へ向かう流れは止める
          if (kind[i - nx] === 2 && g.py[i] < 0) g.py[i] = 0;
        }
      }
    }
    // 次フレームの初期値として圧力を保持（反復回数を節約）
    if (p !== this.pressure) this.pressure.set(p);
  }
}
