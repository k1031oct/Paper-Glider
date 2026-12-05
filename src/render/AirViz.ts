import * as THREE from 'three';
import type { FlightSession } from '../sim/FlightSession';
import type { V3 } from '../sim/vec';

/**
 * 気流の見える化（矢印）。
 *  - near：リプレイ中、紙飛行機のまわり（前後 3m × 上下 1.6m × 左右 2m）の風＋翼端渦を細かい矢印で
 *  - field：投擲前の「気流ビュー」。ステージ全体の空気の格子を高さ別の矢印で（熱源の上昇気流、建物の陰、卓越風）
 * 色：上昇 = 青、下降 = 赤、水平 = チョークの白。長さ = 速度 × 秒数（near は後流が見えるように強調）。
 */
const UP = new THREE.Color(0x4cc9f0);
const DOWN = new THREE.Color(0xe05a47);
const FLAT = new THREE.Color(0xf4f1ea);

export class AirViz {
  public readonly lines: THREE.LineSegments;
  private readonly pos: Float32Array;
  private readonly col: Float32Array;
  private readonly max: number;
  private readonly u: V3 = [0, 0, 0];
  private readonly w: V3 = [0, 0, 0];
  private readonly c = new THREE.Color();

  constructor(maxArrows = 2400) {
    this.max = maxArrows;
    // 1 本 = 軸 1 + 矢じり 2 = 3 線分 = 6 頂点
    this.pos = new Float32Array(maxArrows * 6 * 3);
    this.col = new Float32Array(maxArrows * 6 * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    g.setDrawRange(0, 0);
    this.lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }));
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 5;
  }

  public hide(): void {
    this.lines.visible = false;
  }

  /** リプレイ中：機体のまわりの風（粗格子＋翼端渦） */
  public updateNear(s: FlightSession): void {
    const b = s.body;
    const v = b.vel;
    const hv = Math.hypot(v[0], v[2]);
    const fx = hv > 0.3 ? v[0] / hv : 1;
    const fz = hv > 0.3 ? v[2] / hv : 0;
    // 進行方向・横・上の格子（機体のやや後ろ寄り：自分の後流が見える）
    let n = 0;
    for (let i = -8; i <= 3; i++) {
      for (let j = -1; j <= 1; j++) {
        for (let k = -4; k <= 4; k++) {
          const a = i * 0.14;
          const side = k * 0.07;
          const p: V3 = [b.pos[0] + fx * a - fz * side, b.pos[1] + j * 0.12 - 0.04, b.pos[2] + fz * a + fx * side];
          s.air.sample(p, this.u);
          this.w[0] = 0;
          this.w[1] = 0;
          this.w[2] = 0;
          s.wake.addVelocity(p, this.w);
          // 風はそのまま、後流（小さい）は 4 倍に強調して足す
          const d: V3 = [this.u[0] + this.w[0] * 4, this.u[1] + this.w[1] * 4, this.u[2] + this.w[2] * 4];
          n = this.arrow(n, p, d, 0.035, this.u[1] + this.w[1] * 4, 0.12);
        }
      }
    }
    this.finish(n);
  }

  /** 投擲前の気流ビュー：ステージ全体を高さ別に */
  public updateField(s: FlightSession, heights: readonly number[], x0: number, x1: number, z0: number, z1: number, step: number): void {
    let n = 0;
    for (const y of heights) {
      for (let x = x0; x <= x1; x += step) {
        for (let z = z0; z <= z1; z += step) {
          const p: V3 = [x, y, z];
          s.air.sample(p, this.u);
          n = this.arrow(n, p, this.u, 3.2, this.u[1], 3.5);
          if (n >= this.max) break;
        }
      }
    }
    this.finish(n);
  }

  private arrow(n: number, p: V3, d: V3, secs: number, vy: number, minLen: number): number {
    if (n >= this.max) return n;
    const sp = Math.hypot(d[0], d[1], d[2]);
    if (sp < 1e-4) return n;
    // 遅い風も向きが分かるよう最短長を持たせる
    const len = Math.max(minLen * 0.35, sp * secs);
    const ux = d[0] / sp;
    const uy = d[1] / sp;
    const uz = d[2] / sp;
    const tip: V3 = [p[0] + ux * len, p[1] + uy * len, p[2] + uz * len];
    // 矢じり：進行方向と上下（または左右）を混ぜた 2 本
    let sx = -uz;
    let sy = 0;
    let sz = ux;
    const sl = Math.hypot(sx, sz);
    if (sl < 0.2) {
      sx = 1;
      sz = 0;
    } else {
      sx /= sl;
      sz /= sl;
    }
    const h = len * 0.3;
    const back: V3 = [tip[0] - ux * h, tip[1] - uy * h, tip[2] - uz * h];
    const k = Math.max(-1, Math.min(1, vy / 0.8));
    if (k >= 0) this.c.copy(FLAT).lerp(UP, k);
    else this.c.copy(FLAT).lerp(DOWN, -k);
    const segs: [V3, V3][] = [
      [p, tip],
      [tip, [back[0] + sx * h * 0.5, back[1] + sy * h * 0.5, back[2] + sz * h * 0.5]],
      [tip, [back[0] - sx * h * 0.5, back[1] - sy * h * 0.5, back[2] - sz * h * 0.5]],
    ];
    let o = n * 18;
    for (const [a, b2] of segs) {
      this.pos.set(a, o);
      this.pos.set(b2, o + 3);
      this.col[o] = this.c.r;
      this.col[o + 1] = this.c.g;
      this.col[o + 2] = this.c.b;
      this.col[o + 3] = this.c.r;
      this.col[o + 4] = this.c.g;
      this.col[o + 5] = this.c.b;
      o += 6;
    }
    return n + 1;
  }

  private finish(n: number): void {
    const g = this.lines.geometry;
    g.setDrawRange(0, n * 6);
    (g.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (g.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    this.lines.visible = n > 0;
  }
}
