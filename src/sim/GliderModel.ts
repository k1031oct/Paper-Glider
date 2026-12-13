import { cross, dot, norm, sub, type M3, type V3 } from './vec';
import {
  PRESET_IDS,
  PRESET_RECIPES,
  presetIdForRecipe,
  recipeKey,
  type FoldRecipe,
  type PresetId,
} from './OrigamiFold';

export { PRESET_IDS, PRESET_RECIPES, type FoldRecipe, type PresetId };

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
  readonly part: 'wing' | 'keel' | 'elevator' | 'winglet';
}

export interface WingRigidity {
  /** 片翼の曲げ剛性（たわみ角 1 rad あたりの曲げモーメント [N·m/rad]） */
  readonly bendingStiffness: number;
  /** 片翼のねじり剛性（翼端ねじり角 1 rad あたりのモーメント [N·m/rad]） */
  readonly torsionalStiffness: number;
  /** 降伏たわみ角 [rad]（この弾性角を超えると折り癖＝塑性変形が残留する） */
  readonly yieldAngleRad: number;
  /** 弾性たわみの固有角振動数 [rad/s] */
  readonly naturalFreq: number;
  /** 弾性たわみの減衰比 */
  readonly dampingRatio: number;
  /** 算出元の幾何・折り構造サマリ */
  readonly halfSpan: number;
  readonly rootChord: number;
  readonly meanWingPly: number;
  readonly rootWingPly: number;
  readonly keelDepth: number;
  readonly wingletHeight: number;
}

export interface GliderAeroModel {
  readonly id: PresetId | 'custom';
  /** この形状を生んだ折り方の組み合わせ */
  readonly recipe: FoldRecipe;
  /** 折り方の組み合わせを一意に識別するキー */
  readonly recipeKey: string;
  readonly panels: readonly AeroPanel[];
  readonly mass: number;
  readonly inertia: M3;
  /** 翼の揚力傾斜（ウイングレットのエンドプレート効果を含む有効アスペクト比から算出） */
  readonly liftSlope: number;
  readonly aspectRatio: number;
  /** ウイングレットの翼端渦抑制を含む有効アスペクト比 */
  readonly effectiveAspectRatio: number;
  /** 翼端ウイングレットによる横流れ遮断率（0〜1） */
  readonly wingletFactor: number;
  /** 前縁後退角 [rad] */
  readonly sweepRad: number;
  /** テーパー比（翼端翼弦 / 翼根翼弦） */
  readonly taperRatio: number;
  /** 前縁折り厚みと後退角から決まる失速開始角 [rad] */
  readonly stallStart: number;
  /** 剥離遷移幅 [rad] */
  readonly stallWidth: number;
  /** 後退角・テーパーに応じた実効表面摩擦抗力係数 */
  readonly skinFriction: number;
  /** エレベーター折り目ヒンジの剛性パラメータ（押し戻し開始速度²・半減追加速度²） */
  readonly hingeFreeV2: number;
  readonly hingeFlexV2: number;
  readonly span: number;
  readonly length: number;
  /** エレベーターの初期トリム（後縁上げ、rad） */
  readonly elevatorTrim: number;
  /** 投げるときに持つ位置（機体座標） */
  readonly gripPoint: V3;
  /** 形状と折り重なり（PLY）から算出した翼の構造剛性 */
  readonly rigidity: WingRigidity;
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
  readonly id: PresetId | 'custom';
  readonly recipe: FoldRecipe;
  readonly wing: WingSpec;
  /** キール（胴体の縦板）：前端 x、後端 x、深さ。tri = 機首が浅い三角、rect = 同じ深さの板 */
  readonly keel: { readonly fromX: number; readonly toX: number; readonly depth: number; readonly strips: number; readonly shape?: 'tri' | 'rect' };
  /** 翼端を折り上げた小さな縦板（ウイングレット）：高さと外側への傾き */
  readonly winglet?: { readonly height: number; readonly cantDeg: number };
  /** PLY（重なり枚数）の分布：折り紙の層がどこに集まるか */
  readonly plyAt: (x: number, z: number, part: AeroPanel['part']) => number;
  readonly elevatorTrimDeg: number;
  /**
   * 静安定余裕（重心が空力中心より平均翼弦の何割前か）。指定すると、機首の折り込み量（PLY の寄せ方）を
   * この値になるまで調整する。実物で「機首をもう一回折る」のと同じ調整を形から自動で決める。
   */
  readonly staticMargin?: number;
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

function buildPreset(spec: PresetSpec, paper: PaperSpec, noseScale = 1): GliderAeroModel {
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
  if (spec.winglet) {
    const wl = spec.winglet;
    const cant = (wl.cantDeg * Math.PI) / 180;
    const yTip = w.halfSpan * Math.tan(g);
    for (const side of [1, -1]) {
      const z = side * w.halfSpan;
      const dz = side * wl.height * Math.sin(cant);
      const dy = wl.height * Math.cos(cant);
      raw.push({
        normal: norm([0, -Math.sin(cant), side * Math.cos(cant)]),
        chordDir: [-1, 0, 0],
        chord: w.tipLE - w.tipTE,
        ply: 1,
        polygon: [[w.tipLE, yTip, z], [w.tipLE, yTip + dy, z + dz], [w.tipTE, yTip + dy, z + dz], [w.tipTE, yTip, z]],
        part: 'winglet',
      });
    }
  }
  const k = spec.keel;
  const rect = k.shape === 'rect';
  for (let s = 0; s < k.strips; s++) {
    const x0 = k.fromX + ((k.toX - k.fromX) * s) / k.strips;
    const x1 = k.fromX + ((k.toX - k.fromX) * (s + 1)) / k.strips;
    // 機首側は浅く、後ろほど深い三角キール
    const d0 = rect ? k.depth : (k.depth * s) / k.strips;
    const d1 = rect ? k.depth : (k.depth * (s + 1)) / k.strips;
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
        samples.push({ pos, w: (geo[i].area / (N * N)) * (1 + (spec.plyAt(pos[0], pos[2], p.part) - 1) * noseScale), panel: i });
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

  const wingPanels = panels.filter((p) => p.part === 'wing' || p.part === 'elevator');
  const wingArea = wingPanels.reduce((a, p) => a + p.area, 0);
  const span = 2 * w.halfSpan;
  const ar = (span * span) / wingArea;
  const length = Math.max(w.rootLE, k.fromX) - Math.min(w.rootTE, k.toX);

  // 翼の構造剛性を形状と層の重なり（PLY）から物理的に算出する（片持ち梁モデル）。
  // - 片翼長さ L (= halfSpan) が長いほど曲げモーメント腕が伸び、剛性は L^2.4 に反比例して低下する。
  // - 翼根の翼弦長 rootChord と翼根寄りの層重なり rootWingPly が大きいほど断面二次モーメントが増える。
  // - キール深さ（胴体背骨の折り構造）とウイングレット（翼端リブ）が曲げ・ねじり剛性を補強する。
  const rootChord = Math.max(0.01, w.rootLE - w.rootTE);
  const tipChord = Math.max(0.005, w.tipLE - w.tipTE);
  const taperRatio = Math.min(1, tipChord / rootChord);
  const sweepRad = Math.atan2(Math.max(0, w.rootLE - w.tipLE), Math.max(0.01, w.halfSpan));
  const meanWingPly =
    wingArea > 0 ? wingPanels.reduce((acc, p) => acc + p.ply * p.area, 0) / wingArea : 1;
  const rootPanels = wingPanels.filter((p) => Math.abs(p.centroid[2]) <= w.halfSpan * 0.5);
  const rootArea = rootPanels.reduce((acc, p) => acc + p.area, 0);
  const rootWingPly =
    rootArea > 0 ? rootPanels.reduce((acc, p) => acc + p.ply * p.area, 0) / rootArea : meanWingPly;
  const keelDepth = k.depth;
  const wingletHeight = spec.winglet?.height ?? 0;

  // ウイングレットのエンドプレート効果（Hoerner 近似）：翼端渦の回り込みを抑え有効アスペクト比を高める
  const effectiveAspectRatio = ar * (1 + 2.4 * (wingletHeight / Math.max(0.05, span)));
  const wingletFactor = Math.min(1, (wingletHeight / Math.max(0.05, span)) * 7);

  // 前縁の折り重なり厚み（rootWingPly）と後退角から失速開始角と剥離遷移幅を算出
  // 層が厚く前縁が丸いほど高迎角まで付着流が保たれ、失速が穏やかになる（基準は 12° / 8°）
  const plyExcess = Math.max(0, rootWingPly - 2.2);
  const sweepStallBonus = Math.pow(Math.sin(sweepRad), 2) * ((2.0 * Math.PI) / 180);
  const stallStart = ((12.0 + Math.min(3.5, plyExcess) * 2.0) * Math.PI) / 180 + sweepStallBonus;
  const stallWidth = ((8.0 + Math.min(3.5, plyExcess) * 1.4) * Math.PI) / 180;

  // 後退角と先細り（低テーパー比）による形状・干渉摩擦抗力の低減
  const sinSweep = Math.sin(sweepRad);
  const skinFriction = 0.015 * (1 - 0.14 * sinSweep * sinSweep * (1 - taperRatio));

  // コピー用紙 A4（64g/m²）相当の基準曲げ剛性スケール [N·m/rad]
  const PAPER_BEND_SCALE = 0.0024;
  const keelReinforce = 1 + 12 * keelDepth;
  const wingletReinforce = 1 + 6 * wingletHeight;
  const plyFactor = Math.pow(Math.max(1, rootWingPly), 0.75);
  const bendingStiffness =
    (PAPER_BEND_SCALE * rootChord * plyFactor * keelReinforce * wingletReinforce) /
    Math.pow(w.halfSpan, 2.4);
  // ねじり剛性は翼弦の二乗とスパンの逆数・ウイングレット補強に依存
  const torsionalStiffness =
    (0.021 * rootChord * rootChord * Math.pow(Math.max(1, meanWingPly), 0.5) * (1 + 10 * wingletHeight)) /
    Math.pow(w.halfSpan, 1.5);
  // 降伏たわみ角：薄く長い翼ほど小さい曲げ角で折り癖がつき、層が厚く翼根が広いほど耐える
  const yieldAngleRad = Math.max(
    (4.5 * Math.PI) / 180,
    Math.min(
      (20 * Math.PI) / 180,
      ((5.2 * Math.PI) / 180) * Math.pow(rootChord / w.halfSpan, 0.65) * Math.pow(Math.max(1, rootWingPly) / 2, 0.25),
    ),
  );
  // 固有角振動数 ω_n = sqrt(K_bend / I_wing_flap)
  const wingFlapInertia = Math.max(1e-7, 0.25 * mass * w.halfSpan * w.halfSpan);
  const naturalFreq = Math.min(180, Math.sqrt(bendingStiffness / wingFlapInertia));
  const rigidity: WingRigidity = {
    bendingStiffness,
    torsionalStiffness,
    yieldAngleRad,
    naturalFreq,
    dampingRatio: 0.35,
    halfSpan: w.halfSpan,
    rootChord,
    meanWingPly,
    rootWingPly,
    keelDepth,
    wingletHeight,
  };

  // エレベーター折り目ヒンジの剛性（巡航域までは指令どおり、高速域では風圧で押し戻されて宙返りを防ぐ）
  const hingeFreeV2 = 30;
  const hingeFlexV2 = 25;

  return {
    id: spec.id,
    recipe: spec.recipe,
    recipeKey: recipeKey(spec.recipe),
    panels,
    mass,
    inertia: I,
    aspectRatio: ar,
    effectiveAspectRatio,
    wingletFactor,
    sweepRad,
    taperRatio,
    stallStart,
    stallWidth,
    skinFriction,
    hingeFreeV2,
    hingeFlexV2,
    liftSlope: (2 * Math.PI * effectiveAspectRatio) / (2 + effectiveAspectRatio),
    span,
    length,
    elevatorTrim: (spec.elevatorTrimDeg * Math.PI) / 180,
    gripPoint: shift([(k.fromX + k.toX) * 0.5, -k.depth * 0.5, 0]),
    rigidity,
  };
}

/**
 * 層（PLY）の集まり方：機首を何回折り込んだか。紙は同じ A4 1枚なので総質量は同じで、
 * 層が機首に寄るほど重心が前に出る。len = 機体の長さ、pow = 機首への寄り方。
 */
function noseLayers(len: number, keelK: number, wingK: number, pow: number, zScale = 0.05): PresetSpec['plyAt'] {
  return (x, z, part) => {
    const nose = Math.max(0, 1 + x / len) ** pow; // 機首 1 → 尾 0
    if (part === 'keel') return 2 + keelK * nose;
    if (part === 'winglet') return 2;
    return 1 + wingK * Math.exp(-Math.abs(z) / zScale) * nose;
  };
}

/**
 * 折り方の組み合わせ（FoldRecipe）から、A4用紙1枚を折ったときの幾何形状・PLY分布・キール・ウイングレットを導出する。
 * パラメータの直接調整ではなく、先端折り・折り返し回数・翼幅の折り分け・翼端仕上げの4工程から決定論的に導く。
 */
function specFromFold(recipe: FoldRecipe): PresetSpec {
  const { nose, folds, wing, tip } = recipe;
  const matchedPreset = presetIdForRecipe(recipe);

  // 1. 先端の形（nose）と折り返し回数（folds）から機体前後長・前縁後退角・キール形状を導出
  let rootLE: number;
  let rootTE: number;
  let tipLE: number;
  let tipTE: number;
  let keelFromX: number;
  let keelShape: 'tri' | 'rect' = 'tri';
  let strips: number;
  let elevatorChordFrac: number;
  let elevatorSpanFrac: number;
  let baseHalfSheet: number;

  if (nose === 'point') {
    // とがり折り：A4長辺を活かした細長いデルタ翼。折り返し回数が多いほど前縁が強く後退する
    rootLE = folds === 3 ? -0.02 : 0;
    rootTE = -0.28;
    tipLE = folds === 1 ? -0.165 : folds === 2 ? -0.20 : -0.24;
    tipTE = folds === 3 ? -0.285 : -0.28;
    keelFromX = folds === 3 ? 0 : -0.03;
    strips = 4;
    elevatorChordFrac = folds === 3 ? 0.3 : 0.22;
    elevatorSpanFrac = 0.5;
    baseHalfSheet = 0.115 - (folds - 2) * 0.01;
  } else if (nose === 'lock') {
    // ロック折り：先端を一度折り返して留める標準バランス型
    rootLE = -0.03;
    rootTE = -0.24;
    tipLE = -0.11;
    tipTE = -0.23;
    keelFromX = -0.01;
    strips = 5;
    elevatorChordFrac = 0.22;
    elevatorSpanFrac = 0.45;
    baseHalfSheet = 0.127 - (folds - 2) * 0.006;
  } else {
    // 平折り：先端を大きく平らに折り返し、後退角の小さい広い翼弦を作る
    const isFlatHeavy = folds === 3;
    rootLE = isFlatHeavy ? -0.05 : folds === 2 ? -0.08 : -0.09;
    rootTE = isFlatHeavy ? -0.25 : -0.23;
    tipLE = isFlatHeavy ? -0.07 : folds === 2 ? -0.13 : -0.14;
    tipTE = isFlatHeavy ? -0.245 : -0.22;
    keelFromX = 0;
    keelShape = isFlatHeavy ? 'rect' : 'tri';
    strips = 5;
    elevatorChordFrac = isFlatHeavy ? 0.18 : 0.2;
    elevatorSpanFrac = 0.4;
    baseHalfSheet = isFlatHeavy ? 0.132 : 0.15 - (folds - 2) * 0.006;
  }

  // 2. 翼の大きさ（wing）と翼端仕上げ（tip）からキール深さと水平翼半幅を紙幅保存で折り分ける
  let keelDepth: number;
  if (wing === 'narrow') {
    keelDepth = nose === 'flat' && folds === 3 ? 0.024 : 0.03;
  } else if (wing === 'medium') {
    keelDepth = nose === 'flat' && folds === 3 ? 0.018 : 0.022;
  } else {
    // wide：キールを浅く取って翼幅を最大化する
    keelDepth = nose === 'flat' && folds === 3 ? 0.012 : nose === 'flat' ? 0.025 : 0.015;
  }

  const winglet = tip === 'winglet' ? { height: 0.025, cantDeg: 10 } : undefined;
  // 翼端板を折り上げた分だけ水平翼の半幅が短くなる
  const wingletSpanLoss = winglet ? 0.018 : 0;
  // 翼幅の折り分け量：narrow は狭く、medium は標準、wide は広く
  const wingSpanBias = wing === 'narrow' ? 0 : wing === 'medium' ? (nose === 'point' ? 0.008 : 0) : nose === 'point' ? 0.014 : 0;
  const rawHalfSpan = baseHalfSheet - keelDepth - wingletSpanLoss + wingSpanBias;
  const halfSpan = Math.max(0.068, Math.min(0.132, rawHalfSpan));

  // 3. 仕上げ折り（tip）と折り重ねによるスプリングバック上反角・下反角
  let dihedralDeg: number;
  if (tip === 'anhedral') {
    dihedralDeg = -6;
  } else if (tip === 'winglet') {
    dihedralDeg = 3;
  } else if (nose === 'point') {
    dihedralDeg = folds === 3 ? 4 : 7;
  } else if (nose === 'lock') {
    dihedralDeg = 7;
  } else {
    dihedralDeg = folds === 3 ? 5 : 9;
  }

  // 4. 折り返し回数（folds）から層重なり（PLY）分布と静安定余裕（重心位置）を導出
  // folds が多いほど翼根に対する折り重ね層比（wingK/keelK）が増え、曲げ剛性・降伏角・前重心傾向が単調に増す
  const len = Math.abs(rootTE);
  const baseKeelK = nose === 'point' ? 30 : nose === 'lock' ? 44 : folds === 3 ? 70 : 60;
  const baseWingK = nose === 'point' ? 22 : nose === 'lock' ? 26 : folds === 3 ? 34 : 30;
  const pow = nose === 'point' ? 3 : nose === 'lock' ? 3.5 : folds === 3 ? 4.5 : 4;
  const wingRatio = folds === 1 ? 0.4 : folds === 2 ? 1.0 : 1.65;
  const keelK = baseKeelK;
  const wingK = baseWingK * wingRatio;
  const staticMargin = folds === 1 ? 0.064 : folds === 2 ? 0.07 : 0.071;

  return {
    id: matchedPreset ?? 'custom',
    recipe,
    wing: {
      rootLE,
      rootTE,
      tipLE,
      tipTE,
      halfSpan,
      dihedralDeg,
      strips,
      elevatorChordFrac,
      elevatorSpanFrac,
    },
    keel: {
      fromX: keelFromX,
      toX: rootTE,
      depth: keelDepth,
      strips: nose === 'point' && folds === 3 ? 4 : 3,
      shape: keelShape,
    },
    winglet,
    plyAt: noseLayers(len, keelK, wingK, pow),
    elevatorTrimDeg: 3,
    staticMargin,
  };
}

/** 水平面（翼＋エレベーター）から見た静安定余裕 */
export function staticMarginOf(m: GliderAeroModel): number {
  const h = m.panels.filter((p) => p.part === 'wing' || p.part === 'elevator');
  const area = h.reduce((a, p) => a + p.area, 0);
  // 空力中心＝各面の 1/4 翼弦点の面積平均（重心が原点）
  const ac = h.reduce((a, p) => a + p.area * (p.centroid[0] + 0.25 * p.chord), 0) / area;
  return -ac / (area / m.span);
}

/** staticMargin が指定された形は、機首の層の量を二分探索で合わせる */
function tunedPreset(spec: PresetSpec, paper: PaperSpec): GliderAeroModel {
  if (spec.staticMargin === undefined) return buildPreset(spec, paper);
  let lo = 0.05;
  let hi = 60;
  for (let i = 0; i < 44; i++) {
    const mid = Math.sqrt(lo * hi);
    if (staticMarginOf(buildPreset(spec, paper, mid)) < spec.staticMargin) lo = mid;
    else hi = mid;
  }
  return buildPreset(spec, paper, Math.sqrt(lo * hi));
}

const foldModelCache = new Map<string, GliderAeroModel>();

/** 折り方の組み合わせから空力・剛性モデルを生成する（決定論的・キャッシュ付き） */
export function buildGliderFromFold(recipe: FoldRecipe, paper: PaperSpec = COPY_A4): GliderAeroModel {
  const key = `${paper.id}:${recipeKey(recipe)}`;
  const cached = foldModelCache.get(key);
  if (cached) return cached;
  const model = tunedPreset(specFromFold(recipe), paper);
  foldModelCache.set(key, model);
  return model;
}

export const PRESETS: Record<PresetId, GliderAeroModel> = Object.fromEntries(
  PRESET_IDS.map((id) => [id, buildGliderFromFold(PRESET_RECIPES[id], COPY_A4)]),
) as Record<PresetId, GliderAeroModel>;
