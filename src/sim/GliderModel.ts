import { cross, dot, norm, sub, type M3, type V3 } from './vec';

/**
 * 空力パネル（折った紙の面）。座標は機体座標（x 前、y 上、z 右、原点は重心）。
 * 設計書 §4.6 の GliderAeroModel.panels に相当。折り紙フェーズ実装後は折り状態から自動生成する。
 */
export interface AeroPanel {
  readonly centroid: V3;
  readonly normal: V3;
  readonly area: number;
  /** 翼弦方向（前縁→後縁、単位ベクトル） */
  readonly chordDir: V3;
  readonly chord: number;
  /** 重なり枚数（PLY）。質量分布の元 */
  readonly ply: number;
  /** 描画用の多角形（機体座標） */
  readonly polygon: readonly V3[];
  /** エレベーター（後縁を指で曲げる折り目）ならヒンジ */
  readonly hinge?: { readonly point: V3; readonly axis: V3 };
  readonly part: 'wing' | 'keel' | 'elevator';
}

export interface GliderAeroModel {
  readonly id: 'dart' | 'glide';
  readonly panels: readonly AeroPanel[];
  readonly mass: number;
  readonly inertia: M3;
  /** 翼の揚力傾斜（アスペクト比から算出：a = 2πAR / (2 + AR)） */
  readonly liftSlope: number;
  readonly aspectRatio: number;
  readonly span: number;
  readonly length: number;
  /** エレベーターの初期トリム（後縁上げ、rad） */
  readonly elevatorTrim: number;
  /** 投げるときに持つ位置（機体座標） */
  readonly gripPoint: V3;
}

export interface PaperSpec {
  readonly id: 'copy';
  /** 坪量 kg/m² */
  readonly areal: number;
  readonly sheetArea: number;
}

/** コピー用紙 A4・64g/m²（設計書 §5） */
export const COPY_A4: PaperSpec = { id: 'copy', areal: 0.064, sheetArea: 0.297 * 0.21 };

interface WingSpec {
  readonly rootLE: number;
  readonly rootTE: number;
  readonly tipLE: number;
  readonly tipTE: number;
  readonly halfSpan: number;
  readonly dihedralDeg: number;
  readonly strips: number;
  /** 後縁から何割をエレベーターにするか */
  readonly elevatorChordFrac: number;
  /** 翼端側から何割の幅にエレベーターを付けるか */
  readonly elevatorSpanFrac: number;
}

interface PresetSpec {
  readonly id: 'dart' | 'glide';
  readonly wing: WingSpec;
  /** キール（胴体の縦板）：前端 x、後端 x、深さ */
  readonly keel: { readonly fromX: number; readonly toX: number; readonly depth: number; readonly strips: number };
  /** PLY（重なり枚数）の分布：折り紙の層がどこに集まるか */
  readonly plyAt: (x: number, z: number, part: AeroPanel['part']) => number;
  readonly elevatorTrimDeg: number;
}

function quadArea(p: readonly V3[]): { area: number; centroid: V3 } {
  let area = 0;
  const c: V3 = [0, 0, 0];
  for (let i = 1; i + 1 < p.length; i++) {
    const a = 0.5 * Math.hypot(...cross(sub(p[i], p[0]), sub(p[i + 1], p[0])));
    area += a;
    for (let k = 0; k < 3; k++) c[k] += ((p[0][k] + p[i][k] + p[i + 1][k]) / 3) * a;
  }
  return { area, centroid: area > 0 ? [c[0] / area, c[1] / area, c[2] / area] : p[0].slice() as V3 };
}

type RawPanel = Omit<AeroPanel, 'centroid' | 'area' | 'hinge'> & { hinge?: AeroPanel['hinge'] };

function buildPreset(spec: PresetSpec, paper: PaperSpec): GliderAeroModel {
  const raw: RawPanel[] = [];
  const w = spec.wing;
  const g = (w.dihedralDeg * Math.PI) / 180;
  for (const side of [1, -1]) {
    const lift = (z: number): number => Math.abs(z) * Math.tan(g);
    const normal: V3 = norm([0, Math.cos(g), -Math.sin(g) * side]);
    const spanAxis: V3 = norm([0, Math.sin(g) * side, Math.cos(g)]);
    for (let s = 0; s < w.strips; s++) {
      const t0 = s / w.strips;
      const t1 = (s + 1) / w.strips;
      const z0 = side * t0 * w.halfSpan;
      const z1 = side * t1 * w.halfSpan;
      const le0 = w.rootLE + (w.tipLE - w.rootLE) * t0;
      const le1 = w.rootLE + (w.tipLE - w.rootLE) * t1;
      const te0 = w.rootTE + (w.tipTE - w.rootTE) * t0;
      const te1 = w.rootTE + (w.tipTE - w.rootTE) * t1;
      const hasElev = t0 >= 1 - w.elevatorSpanFrac - 1e-9;
      const cut0 = hasElev ? te0 + (le0 - te0) * w.elevatorChordFrac : te0;
      const cut1 = hasElev ? te1 + (le1 - te1) * w.elevatorChordFrac : te1;
      const P = (x: number, z: number): V3 => [x, lift(z), z];
      const chordMid = ((le0 - cut0) + (le1 - cut1)) / 2;
      raw.push({
        normal,
        chordDir: [-1, 0, 0],
        chord: chordMid,
        ply: 1,
        polygon: [P(le0, z0), P(le1, z1), P(cut1, z1), P(cut0, z0)],
        part: 'wing',
      });
      if (hasElev) {
        raw.push({
          normal,
          chordDir: [-1, 0, 0],
          chord: ((cut0 - te0) + (cut1 - te1)) / 2,
          ply: 1,
          polygon: [P(cut0, z0), P(cut1, z1), P(te1, z1), P(te0, z0)],
          hinge: { point: P((cut0 + cut1) / 2, (z0 + z1) / 2), axis: spanAxis },
          part: 'elevator',
        });
      }
    }
  }
  const k = spec.keel;
  for (let s = 0; s < k.strips; s++) {
    const x0 = k.fromX + ((k.toX - k.fromX) * s) / k.strips;
    const x1 = k.fromX + ((k.toX - k.fromX) * (s + 1)) / k.strips;
    // 機首側は浅く、後ろほど深い三角キール
    const d0 = (k.depth * s) / k.strips;
    const d1 = (k.depth * (s + 1)) / k.strips;
    raw.push({
      normal: [0, 0, 1],
      chordDir: [-1, 0, 0],
      chord: x0 - x1,
      ply: 1,
      polygon: [[x0, 0, 0], [x1, 0, 0], [x1, -d1, 0], [x0, -d0, 0]],
      part: 'keel',
    });
  }

  // PLY と面積から質量分布（紙1枚の総質量を層の重なりに比例して配る）。
  // 空力パネルは翼弦いっぱいの帯のまま、質量は帯の中を 6×6 点でサンプルして層の集まり方を拾う。
  const geo = raw.map((p) => quadArea(p.polygon));
  const samples: { pos: V3; w: number; panel: number }[] = [];
  raw.forEach((p, i) => {
    const [a, b, c, d] = p.polygon;
    const N = 6;
    for (let u = 0; u < N; u++) {
      for (let v = 0; v < N; v++) {
        const su = (u + 0.5) / N;
        const sv = (v + 0.5) / N;
        // 双一次補間：a-b が前縁側、d-c が後縁側
        const lerp = (x: V3, y: V3, t: number): V3 => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t];
        const pos = lerp(lerp(a, b, su), lerp(d, c, su), sv);
        samples.push({ pos, w: (geo[i].area / (N * N)) * spec.plyAt(pos[0], pos[2], p.part), panel: i });
      }
    }
  });
  const wSum = samples.reduce((acc, s) => acc + s.w, 0);
  const mass = paper.areal * paper.sheetArea;
  const com: V3 = [0, 0, 0];
  for (const s of samples) for (let a = 0; a < 3; a++) com[a] += (s.pos[a] * s.w) / wSum;
  const plys = raw.map((_, i) => {
    const own = samples.filter((s) => s.panel === i);
    return own.reduce((acc, s) => acc + s.w, 0) / Math.max(geo[i].area, 1e-9);
  });

  const shift = (v: V3): V3 => sub(v, com);
  const panels: AeroPanel[] = raw.map((p, i) => ({
    ...p,
    ply: plys[i],
    centroid: shift(geo[i].centroid),
    area: geo[i].area,
    polygon: p.polygon.map(shift),
    hinge: p.hinge ? { point: shift(p.hinge.point), axis: p.hinge.axis } : undefined,
  }));

  // 慣性テンソル（質量サンプル点の和）
  const I: M3 = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (const s of samples) {
    const r = shift(s.pos);
    const m = (mass * s.w) / wSum;
    const r2 = dot(r, r);
    I[0] += m * (r2 - r[0] * r[0]);
    I[4] += m * (r2 - r[1] * r[1]);
    I[8] += m * (r2 - r[2] * r[2]);
    I[1] -= m * r[0] * r[1];
    I[2] -= m * r[0] * r[2];
    I[5] -= m * r[1] * r[2];
  }
  I[3] = I[1];
  I[6] = I[2];
  I[7] = I[5];

  const wingArea = panels.filter((p) => p.part !== 'keel').reduce((a, p) => a + p.area, 0);
  const span = 2 * w.halfSpan;
  const ar = (span * span) / wingArea;
  const length = Math.max(w.rootLE, k.fromX) - Math.min(w.rootTE, k.toX);
  return {
    id: spec.id,
    panels,
    mass,
    inertia: I,
    aspectRatio: ar,
    liftSlope: (2 * Math.PI * ar) / (2 + ar),
    span,
    length,
    elevatorTrim: (spec.elevatorTrimDeg * Math.PI) / 180,
    gripPoint: shift([(k.fromX + k.toX) * 0.5, -k.depth * 0.5, 0]),
  };
}

/** やり型：細長い三角翼、機首に層が集まる（速くまっすぐ） */
const DART: PresetSpec = {
  id: 'dart',
  wing: {
    rootLE: 0, rootTE: -0.28, tipLE: -0.2, tipTE: -0.28,
    halfSpan: 0.085, dihedralDeg: 7, strips: 4,
    elevatorChordFrac: 0.22, elevatorSpanFrac: 0.5,
  },
  keel: { fromX: -0.03, toX: -0.28, depth: 0.03, strips: 3 },
  plyAt: (x, z, part) => {
    const nose = Math.max(0, 1 + x / 0.28); // 機首 1 → 尾 0
    if (part === 'keel') return 2 + 30 * nose * nose * nose;
    return 1 + 22 * Math.exp(-Math.abs(z) / 0.05) * nose * nose * nose;
  },
  elevatorTrimDeg: 3,
};

/** グライダー型：幅広でまっすぐな翼（ゆっくり長く浮く） */
const GLIDE: PresetSpec = {
  id: 'glide',
  wing: {
    rootLE: -0.08, rootTE: -0.23, tipLE: -0.13, tipTE: -0.22,
    halfSpan: 0.125, dihedralDeg: 9, strips: 5,
    elevatorChordFrac: 0.2, elevatorSpanFrac: 0.4,
  },
  keel: { fromX: 0, toX: -0.23, depth: 0.025, strips: 3 },
  plyAt: (x, z, part) => {
    const nose = Math.max(0, 1 + x / 0.23);
    if (part === 'keel') return 2 + 60 * nose * nose * nose * nose;
    return 1 + 30 * Math.exp(-Math.abs(z) / 0.05) * nose * nose * nose * nose;
  },
  elevatorTrimDeg: 3,
};

export const PRESETS = {
  dart: buildPreset(DART, COPY_A4),
  glide: buildPreset(GLIDE, COPY_A4),
} as const;

export type PresetId = keyof typeof PRESETS;
