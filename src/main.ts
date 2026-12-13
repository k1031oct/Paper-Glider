import { Scene3D, type GfxQuality } from './render/Scene3D';
import { FlightSession } from './sim/FlightSession';
import {
  buildGliderFromFold,
  PRESETS,
  PRESET_IDS,
  PRESET_RECIPES,
  staticMarginOf,
  type FoldRecipe,
  type GliderAeroModel,
  type PresetId,
} from './sim/GliderModel';
import {
  FOLD_COUNTS,
  FOLD_LABELS,
  NOSE_FOLDS,
  TIP_FOLDS,
  WING_FOLDS,
  presetIdForRecipe,
  recipeKey,
  sameRecipe,
  type FoldCount,
  type NoseFold,
  type TipFold,
  type WingFold,
} from './sim/OrigamiFold';
import { STAGES, type StageSpec } from './sim/Stage';
import { ghostFrameAt, loadGhost, saveIfBest, type GhostRecord } from './ui/GhostStore';
import { WindAudio } from './ui/WindAudio';
import { GifEncoder } from './ui/GifEncoder';
import { decodeReplay, encodeReplay, replayUrl, type ReplayData } from './ui/ReplayCodec';
import type { FlightResult } from './sim/FlightSession';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const params = new URLSearchParams(location.search);
const stageParam = Number(params.get('stage') ?? '1');
let stage: StageSpec = STAGES.find((st) => st.index === stageParam) ?? STAGES[0];
const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
const quality: GfxQuality = (params.get('gfx') as GfxQuality | null) ?? (coarse ? 'low' : 'high');

const sessions = new Map<string, FlightSession>();
const sessionFor = (st: StageSpec): FlightSession => {
  let s = sessions.get(st.id);
  if (!s) {
    s = new FlightSession(st);
    sessions.set(st.id, s);
  }
  return s;
};
let session = sessionFor(stage);
const world = $<HTMLCanvasElement>('world');
const overlay = $<HTMLCanvasElement>('overlay');
const octx = overlay.getContext('2d')!;
const scene = new Scene3D(world, stage, quality);
const audio = new WindAudio();
let ghost: GhostRecord | null = loadGhost(stage.id);

// ---- レイアウト ----
function resize(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  scene.resize(w, h);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  overlay.width = Math.round(w * dpr);
  overlay.height = Math.round(h * dpr);
  octx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// ---- ステージの選択 ----
const stageButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('#stages .stg'));
function switchStage(st: StageSpec): void {
  if (session.phase === 'flight' || st === stage) return;
  const prev = session;
  stage = st;
  session = sessionFor(st);
  session.setAim(0, prev.elevation, prev.yaw);
  if (!sameRecipe(session.foldRecipe, prev.foldRecipe)) session.selectFold(prev.foldRecipe);
  session.resetAim();
  scene.setStage(st);
  ghost = loadGhost(st.id);
  stageButtons.forEach((b) => b.classList.toggle('sel', Number(b.dataset.stage) === st.index));
  const url = new URL(location.href);
  url.searchParams.set('stage', String(st.index));
  history.replaceState(null, '', url);
  retry();
}
stageButtons.forEach((b) => {
  b.classList.toggle('sel', Number(b.dataset.stage) === stage.index);
  b.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    const st = STAGES.find((x) => x.index === Number(b.dataset.stage));
    if (st) switchStage(st);
  });
});

// ---- 気流ビュー（投擲前）：俯瞰してステージの風・上昇気流・建物の陰を矢印で見る ----
function setAirView(on: boolean): void {
  if (on && session.phase !== 'aim') return;
  scene.airView = on;
  $('airView').classList.toggle('sel', on);
  if (on) {
    scene.viewYaw = 0;
    scene.viewZoom = 1;
  }
}
$('airView').addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  setAirView(!scene.airView);
});
let viewDrag: { x: number; y: number; id: number } | null = null;
let origamiDrag: { x: number; y: number; id: number } | null = null;
window.addEventListener('wheel', (e) => {
  if (!scene.airView) return;
  scene.viewZoom = Math.max(0.35, Math.min(1.8, scene.viewZoom * Math.exp(e.deltaY * 0.001)));
}, { passive: true });

// ---- 機体の選択 ----
/** 形の名前と、形から出る飛び方の特徴（数値は機体の面から計算） */
const PLANE_INFO: Record<PresetId, { name: string; key: string; note: string }> = {
  dart: { name: 'DART', key: 'd', note: 'まっすぐ・標準' },
  glide: { name: 'GLIDE', key: 'g', note: '細長い翼で長く浮く' },
  jet: { name: 'JET', key: 'j', note: '速い・横風でもぶれない' },
  lock: { name: 'LOCK', key: 'l', note: '素直で扱いやすい' },
  squid: { name: 'SQUID', key: 's', note: '広い翼でふわっと・風に流される' },
  hawk: { name: 'HAWK', key: 'h', note: '翼端の板で横風に強い' },
  bat: { name: 'BAT', key: 'b', note: '下反角・横風でくるりと曲がる' },
};

/** 真上から見た機体のシルエット（空力パネルそのものを描く） */
function planeIcon(m: GliderAeroModel): string {
  const pts = m.panels.flatMap((p) => p.polygon);
  const xs = pts.map((v) => v[0]);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const k = 40 / Math.max(Math.max(...xs) - Math.min(...xs), m.span + 0.04);
  const P = (v: readonly number[]): string => `${(23 + (v[0] - cx) * k).toFixed(1)},${(23 + v[2] * k).toFixed(1)}`;
  const fill: Record<string, string> = { wing: '#F4F1EA', elevator: '#d9d3c4', keel: '#8a8478', winglet: '#4CC9F0' };
  const order = ['keel', 'wing', 'elevator', 'winglet'];
  return `<svg viewBox="0 0 46 46">${[...m.panels].sort((a, b) => order.indexOf(a.part) - order.indexOf(b.part)).map((p) =>
    `<polygon points="${p.polygon.map(P).join(' ')}" fill="${fill[p.part]}" stroke="#B8C4BE" stroke-width="0.6" stroke-linejoin="round"/>`).join('')}</svg>`;
}

const planeBtns = new Map<PresetId, HTMLButtonElement>();
const origamiPresetBtns = new Map<PresetId, HTMLButtonElement>();
for (const id of PRESET_IDS) {
  const b = document.createElement('button');
  b.className = 'btn';
  b.id = `pick-${id}`;
  b.setAttribute('aria-label', id);
  b.innerHTML = planeIcon(PRESETS[id]);
  b.addEventListener('pointerdown', (e) => { e.stopPropagation(); pick(id); });
  $('planes').appendChild(b);
  planeBtns.set(id, b);

  const ob = document.createElement('button');
  ob.className = 'btn';
  ob.id = `origami-preset-${id}`;
  ob.setAttribute('aria-label', `preset ${id}`);
  ob.title = PLANE_INFO[id].name;
  ob.innerHTML = planeIcon(PRESETS[id]);
  ob.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    pick(id);
  });
  $('origamiPresets').appendChild(ob);
  origamiPresetBtns.set(id, ob);
}

// ---- 折り紙フェーズ（折り方の選択肢から形状と物理を導く） ----
const FOLD_ICONS: Record<string, string> = {
  'nose:point': '<svg viewBox="0 0 24 24"><path d="M12 2 L19 21 L12 17 L5 21 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  'nose:lock': '<svg viewBox="0 0 24 24"><path d="M12 4 L19 19 L12 16 L5 19 Z M9 9 L15 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  'nose:flat': '<svg viewBox="0 0 24 24"><path d="M7 5 H17 L20 19 H4 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  'folds:1': '<svg viewBox="0 0 24 24"><path d="M4 13 H20" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  'folds:2': '<svg viewBox="0 0 24 24"><path d="M4 10 H20 M4 15 H20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  'folds:3': '<svg viewBox="0 0 24 24"><path d="M4 7 H20 M4 12 H20 M4 17 H20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  'wing:narrow': '<svg viewBox="0 0 24 24"><path d="M12 3 L16 20 L12 17 L8 20 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  'wing:medium': '<svg viewBox="0 0 24 24"><path d="M12 4 L19 19 L12 16 L5 19 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  'wing:wide': '<svg viewBox="0 0 24 24"><path d="M12 5 L22 18 L12 15 L2 18 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  'tip:dihedral': '<svg viewBox="0 0 24 24"><path d="M3 11 L12 16 L21 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  'tip:winglet': '<svg viewBox="0 0 24 24"><path d="M4 9 V15 L12 16 L20 15 V9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  'tip:anhedral': '<svg viewBox="0 0 24 24"><path d="M3 16 L12 11 L21 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

const foldOptBtns = new Map<string, HTMLButtonElement>();
function buildOrigamiAxis<T extends string | number>(
  axisKey: keyof FoldRecipe,
  title: string,
  values: readonly T[],
  labels: Record<T, string>,
  onPick: (v: T) => void,
): void {
  const wrap = document.createElement('div');
  wrap.className = 'origami-axis';
  const lbl = document.createElement('div');
  lbl.className = 'origami-axis-label';
  lbl.textContent = title;
  const row = document.createElement('div');
  row.className = 'origami-opts';
  for (const v of values) {
    const btn = document.createElement('button');
    btn.className = 'fold-opt';
    const key = `${axisKey}:${v}`;
    btn.id = `fold-${axisKey}-${v}`;
    btn.setAttribute('aria-label', `${title} ${labels[v]}`);
    btn.innerHTML = `${FOLD_ICONS[key] ?? ''}<span>${labels[v]}</span>`;
    btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      audio.unlock();
      onPick(v);
    });
    row.appendChild(btn);
    foldOptBtns.set(key, btn);
  }
  wrap.append(lbl, row);
  $('origamiGrid').appendChild(wrap);
}

buildOrigamiAxis<NoseFold>('nose', '先端の形', NOSE_FOLDS, FOLD_LABELS.nose, (nose) => {
  applyFoldRecipe({ ...session.foldRecipe, nose });
});
buildOrigamiAxis<FoldCount>('folds', '折り返し回数', FOLD_COUNTS, FOLD_LABELS.folds, (folds) => {
  applyFoldRecipe({ ...session.foldRecipe, folds });
});
buildOrigamiAxis<WingFold>('wing', '翼の大きさ', WING_FOLDS, FOLD_LABELS.wing, (wing) => {
  applyFoldRecipe({ ...session.foldRecipe, wing });
});
buildOrigamiAxis<TipFold>('tip', '翼端・角度', TIP_FOLDS, FOLD_LABELS.tip, (tip) => {
  applyFoldRecipe({ ...session.foldRecipe, tip });
});

let origamiMode = params.get('phase') !== 'throw' && !/(?:#|[?&])r=[A-Za-z0-9_-]+/.test(location.hash);
scene.origamiView = origamiMode;

function setOrigamiMode(on: boolean): void {
  origamiMode = on;
  scene.origamiView = on;
  if (on) {
    setAirView(false);
    retry();
  }
  updateOrigamiUi();
  updateHud();
}

$('openOrigami').addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  audio.unlock();
  setOrigamiMode(true);
});
$('origamiLaunch').addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  audio.unlock();
  setOrigamiMode(false);
});
$('origamiPanel').addEventListener('pointerdown', (e) => e.stopPropagation());
$('resultOrigami').addEventListener('pointerdown', (e) => e.stopPropagation());
$('resultOrigami').addEventListener('click', (e) => {
  e.stopPropagation();
  setOrigamiMode(true);
});

let shownRecipeKey = '';
function applyFoldRecipe(recipe: FoldRecipe): void {
  session.selectFold(recipe);
  showFold(recipe);
}
function pick(id: PresetId): void {
  applyFoldRecipe(PRESET_RECIPES[id]);
}
function foldSummaryText(r: FoldRecipe): string {
  return `${FOLD_LABELS.nose[r.nose]}・${FOLD_LABELS.folds[r.folds]}・${FOLD_LABELS.wing[r.wing]}・${FOLD_LABELS.tip[r.tip]}`;
}
function updateOrigamiUi(): void {
  const r = session.foldRecipe;
  const m = buildGliderFromFold(r);
  const matched = presetIdForRecipe(r);
  const wingArea = (m.span * m.span) / m.aspectRatio;
  const sm = staticMarginOf(m);
  $('origamiName').textContent = matched ? PLANE_INFO[matched].name : 'CUSTOM';
  $('origamiSpec').textContent = `${foldSummaryText(r)} / 幅${(m.span * 100).toFixed(0)}cm 翼面積${(wingArea * 1e4).toFixed(0)}cm²`;

  const clampPct = (v: number): number => Math.round(Math.max(8, Math.min(100, v * 100)));
  const areaPct = clampPct((wingArea * 1e4 - 110) / 310);
  const rigPct = clampPct((Math.log10(Math.max(0.05, m.rigidity.bendingStiffness)) + 0.4) / 2.2);
  const cgPct = clampPct((sm - 0.05) / 0.03);
  const spanPct = clampPct((m.span - 0.13) / 0.14);
  $('origamiStats').innerHTML = [
    ['翼幅', spanPct],
    ['翼面積', areaPct],
    ['剛性', rigPct],
    ['前重心', cgPct],
  ].map(([label, pct]) => `<span class="origami-stat">${label}<span class="origami-bar"><i style="width:${pct}%"></i></span></span>`).join('');

  for (const [k, btn] of foldOptBtns) {
    const [axis, val] = k.split(':');
    const cur = String(r[axis as keyof FoldRecipe]);
    btn.classList.toggle('sel', cur === val);
  }
  for (const [id, btn] of origamiPresetBtns) {
    btn.classList.toggle('sel', matched === id);
  }
}

/** リプレイ読み込みやステージ切り替えで機体が変わったときにも表示を合わせる */
function showFold(r: FoldRecipe): void {
  shownRecipeKey = recipeKey(r);
  const matched = presetIdForRecipe(r);
  for (const [k, b] of planeBtns) b.classList.toggle('sel', k === matched);
  const m = buildGliderFromFold(r);
  const wingArea = (m.span * m.span) / m.aspectRatio;
  if (matched) {
    const info = PLANE_INFO[matched];
    $('planeInfo').innerHTML = `<b>${info.name}</b>${info.note}<small>幅${(m.span * 100).toFixed(0)}cm 翼面積${(wingArea * 1e4).toFixed(0)}cm²</small>`;
  } else {
    $('planeInfo').innerHTML = `<b>CUSTOM</b>${foldSummaryText(r)}<small>幅${(m.span * 100).toFixed(0)}cm 翼面積${(wingArea * 1e4).toFixed(0)}cm²</small>`;
  }
  updateOrigamiUi();
}
showFold(session.foldRecipe);

// ---- 仰角ゲージ（右下の 1/4 円、0〜90°） ----
const elev = $<HTMLCanvasElement>('elev');
const ectx = elev.getContext('2d')!;
function drawElev(): void {
  const s = elev.width;
  ectx.clearRect(0, 0, s, s);
  const ox = s * 0.12;
  const oy = s * 0.88;
  const R = s * 0.74;
  ectx.lineCap = 'round';
  ectx.strokeStyle = 'rgba(244,241,234,0.35)';
  ectx.lineWidth = 6;
  ectx.setLineDash([4, 12]);
  ectx.beginPath();
  ectx.arc(ox, oy, R, -Math.PI / 2, 0);
  ectx.stroke();
  ectx.setLineDash([]);
  for (let d = 0; d <= 90; d += 15) {
    const a = (-d * Math.PI) / 180;
    ectx.strokeStyle = 'rgba(244,241,234,0.5)';
    ectx.lineWidth = d % 45 === 0 ? 5 : 3;
    ectx.beginPath();
    ectx.moveTo(ox + Math.cos(a) * (R - 14), oy + Math.sin(a) * (R - 14));
    ectx.lineTo(ox + Math.cos(a) * (R + 6), oy + Math.sin(a) * (R + 6));
    ectx.stroke();
  }
  const a = -session.elevation;
  ectx.strokeStyle = '#F2B705';
  ectx.lineWidth = 7;
  ectx.beginPath();
  ectx.moveTo(ox, oy);
  ectx.lineTo(ox + Math.cos(a) * R, oy + Math.sin(a) * R);
  ectx.stroke();
  ectx.fillStyle = '#F2B705';
  ectx.beginPath();
  ectx.arc(ox + Math.cos(a) * R, oy + Math.sin(a) * R, 16, 0, Math.PI * 2);
  ectx.fill();
}
let elevDragging = false;
const setElevFromEvent = (e: PointerEvent): void => {
  const r = elev.getBoundingClientRect();
  const x = e.clientX - (r.left + r.width * 0.12);
  const y = r.top + r.height * 0.88 - e.clientY;
  session.setAim(session.charge, Math.atan2(Math.max(0, y), Math.max(0, x)), session.yaw);
};
elev.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  audio.unlock();
  elevDragging = true;
  elev.setPointerCapture(e.pointerId);
  setElevFromEvent(e);
});
elev.addEventListener('pointermove', (e) => { if (elevDragging) setElevFromEvent(e); });
elev.addEventListener('pointerup', () => { elevDragging = false; });

// ---- 構え（引っ張って離す）と飛行中の上下 ----
let drag: { x0: number; y0: number; x: number; y: number; id: number } | null = null;
let pitchPointer: { id: number; up: boolean } | null = null;
const pullRadius = (): number => Math.min(window.innerWidth, window.innerHeight) * 0.3;

world.addEventListener('pointerdown', (e) => {
  audio.unlock();
  if (origamiMode && session.phase === 'aim') {
    origamiDrag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    world.setPointerCapture(e.pointerId);
    return;
  }
  if (scene.airView && session.phase === 'aim') {
    viewDrag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    world.setPointerCapture(e.pointerId);
    return;
  }
  if (session.phase === 'aim') {
    drag = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, id: e.pointerId };
    world.setPointerCapture(e.pointerId);
  } else if (session.phase === 'flight') {
    pitchPointer = { id: e.pointerId, up: e.clientY < window.innerHeight / 2 };
  } else if (resultVisible()) {
    retry();
  }
});
world.addEventListener('pointermove', (e) => {
  if (origamiDrag && e.pointerId === origamiDrag.id) {
    scene.origamiYaw += ((e.clientX - origamiDrag.x) / window.innerWidth) * Math.PI * 2;
    scene.origamiPitch = Math.max(-0.35, Math.min(1.05, scene.origamiPitch + ((e.clientY - origamiDrag.y) / window.innerHeight) * Math.PI));
    origamiDrag.x = e.clientX;
    origamiDrag.y = e.clientY;
    return;
  }
  if (viewDrag && e.pointerId === viewDrag.id) {
    scene.viewYaw += ((e.clientX - viewDrag.x) / window.innerWidth) * Math.PI;
    scene.viewZoom = Math.max(0.35, Math.min(1.8, scene.viewZoom * Math.exp(((e.clientY - viewDrag.y) / window.innerHeight) * 1.5)));
    viewDrag.x = e.clientX;
    viewDrag.y = e.clientY;
    return;
  }
  if (drag && e.pointerId === drag.id && session.phase === 'aim') {
    drag.x = e.clientX;
    drag.y = e.clientY;
    const dx = drag.x - drag.x0;
    const dy = drag.y - drag.y0;
    const R = pullRadius();
    // 下へ引くほど溜まる。左へ引くと右へ飛ぶ（パチンコと同じ）
    const charge = Math.max(0, dy) / R;
    session.setAim(charge, session.elevation, (dx / R) * 0.45);
  } else if (pitchPointer && e.pointerId === pitchPointer.id) {
    pitchPointer.up = e.clientY < window.innerHeight / 2;
  }
});
const endPointer = (e: PointerEvent): void => {
  if (origamiDrag && e.pointerId === origamiDrag.id) origamiDrag = null;
  if (viewDrag && e.pointerId === viewDrag.id) viewDrag = null;
  if (drag && e.pointerId === drag.id) {
    drag = null;
    if (session.release()) audio.paperFlick();
  }
  if (pitchPointer && e.pointerId === pitchPointer.id) pitchPointer = null;
};
world.addEventListener('pointerup', endPointer);
world.addEventListener('pointercancel', endPointer);

const keys = new Set<string>();
window.addEventListener('keydown', (e) => {
  keys.add(e.key);
  audio.unlock();
  if (origamiMode && session.phase === 'aim') {
    if (e.key === 'Enter' && !e.repeat) setOrigamiMode(false);
    const byKey = PRESET_IDS.find((id) => PLANE_INFO[id].key === e.key);
    if (byKey) pick(byKey);
    return;
  }
  if ((e.key === 'f' || e.key === 'F') && !e.repeat && session.phase === 'aim') {
    setOrigamiMode(true);
    return;
  }
  if ((e.key === 'v' || e.key === 'V') && !e.repeat && session.phase === 'aim') setAirView(!scene.airView);
  if (session.phase === 'aim' && (e.key === '1' || e.key === '2' || e.key === '3')) switchStage(STAGES[Number(e.key) - 1]);
  if (session.phase === 'aim' && scene.airView) {
    if (e.key === 'ArrowLeft') scene.viewYaw -= 0.1;
    if (e.key === 'ArrowRight') scene.viewYaw += 0.1;
    if (e.key === 'ArrowUp') scene.viewZoom = Math.max(0.35, scene.viewZoom * 0.9);
    if (e.key === 'ArrowDown') scene.viewZoom = Math.min(1.8, scene.viewZoom * 1.1);
    if (e.key === ' ') spaceLocked = true;
  } else if (session.phase === 'aim') {
    if (e.key === 'ArrowUp') session.setAim(session.charge, session.elevation + 0.05, session.yaw);
    if (e.key === 'ArrowDown') session.setAim(session.charge, session.elevation - 0.05, session.yaw);
    if (e.key === 'ArrowLeft') session.setAim(session.charge, session.elevation, session.yaw + 0.04);
    if (e.key === 'ArrowRight') session.setAim(session.charge, session.elevation, session.yaw - 0.04);
    if (e.key === ' ' && !e.repeat && !spaceLocked) session.setAim(0.01, session.elevation, session.yaw);
    const byKey = PRESET_IDS.find((id) => PLANE_INFO[id].key === e.key);
    if (byKey) pick(byKey);
  } else if (resultVisible() && (e.key === ' ' || e.key === 'Enter') && !e.repeat) {
    retry();
    // リトライに使ったスペースを押したままでも溜めが始まらないよう、離すまで無視する
    if (e.key === ' ') spaceLocked = true;
  }
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.key);
  if (e.key === ' ') {
    if (spaceLocked) spaceLocked = false;
    else if (!origamiMode && session.phase === 'aim' && session.release()) audio.paperFlick();
  }
});

// ---- 結果カード → もう一回 ----
let lastResult: FlightResult | null = null;
let spaceLocked = false;
let resultTimer: number | undefined;
const resultVisible = (): boolean => $('result').classList.contains('show');
const onAgain = (e: Event): void => {
  e.preventDefault();
  e.stopPropagation();
  if (resultVisible()) retry();
};
$('result').addEventListener('pointerdown', (e) => {
  if ((e.target as HTMLElement).closest('.tool')) return;
  onAgain(e);
});

// ---- リプレイURL ----
const flash = (id: string): void => {
  $(id).classList.add('done');
  window.setTimeout(() => $(id).classList.remove('done'), 1600);
};
$('share').addEventListener('pointerdown', (e) => e.stopPropagation());
$('share').addEventListener('click', async (e) => {
  e.stopPropagation();
  const r = lastResult;
  if (!r) return;
  const code = await encodeReplay({
    stageIndex: stage.index, presetId: r.presetId, recipe: r.recipe, score: r.score, distance: r.distance,
    maxAltitude: r.maxAltitude, thermalCombo: r.thermalCombo, frames: [...r.frames],
  });
  const url = replayUrl(code);
  try {
    if (coarse && navigator.share) await navigator.share({ url });
    else await navigator.clipboard.writeText(url);
    flash('share');
  } catch {
    window.prompt('URL', url);
  }
});

/** リプレイを読み込む：そのステージへ移って再生し、終わったらゴーストとして挑戦できる */
async function loadReplay(code: string): Promise<void> {
  const rep = await decodeReplay(code);
  if (!rep) return;
  const st = STAGES.find((x) => x.index === rep.stageIndex);
  if (!st) return;
  if (session.phase === 'flight' && !session.replayFrames) return;
  setOrigamiMode(false);
  switchStage(st);
  retry();
  playReplay(rep);
}
function playReplay(rep: ReplayData, speed = 1): void {
  const recipe = rep.recipe ?? PRESET_RECIPES[rep.presetId];
  ghost = { score: rep.score, presetId: rep.presetId, recipe, frames: rep.frames };
  session.startReplay(
    rep.presetId,
    rep.frames,
    { distance: rep.distance, maxAltitude: rep.maxAltitude, thermalCombo: rep.thermalCombo, score: rep.score },
    speed,
    recipe,
  );
}
const codeFrom = (text: string): string | null => {
  const m = /(?:#|[?&])r=([A-Za-z0-9_-]+)/.exec(text);
  return m ? m[1] : /^[uz][A-Za-z0-9_-]{20,}$/.test(text.trim()) ? text.trim() : null;
};
window.addEventListener('paste', (e) => {
  const code = codeFrom(e.clipboardData?.getData('text') ?? '');
  if (code) void loadReplay(code);
});
window.addEventListener('hashchange', () => {
  const code = codeFrom(location.hash);
  if (code) void loadReplay(code);
});

// ---- GIF：直前の飛行を 1.5 倍速で再生しながら撮る ----
const GIF_W = 320;
const GIF_FPS = 10;
const GIF_MAX_FRAMES = 90;
let gifRec: { enc: GifEncoder; ctx: CanvasRenderingContext2D; h: number; acc: number } | null = null;
$('gif').addEventListener('pointerdown', (e) => e.stopPropagation());
$('gif').addEventListener('click', (e) => {
  e.stopPropagation();
  const r = lastResult;
  if (!r || gifRec) return;
  const h = Math.round((GIF_W * world.height) / Math.max(1, world.width) / 2) * 2;
  const cv = document.createElement('canvas');
  cv.width = GIF_W;
  cv.height = h;
  gifRec = { enc: new GifEncoder(GIF_W, h, Math.round(100 / GIF_FPS)), ctx: cv.getContext('2d', { willReadFrequently: true })!, h, acc: 1 };
  $('gif').classList.add('busy');
  $('rec').classList.add('show');
  retry();
  session.startReplay(r.presetId, r.frames, { distance: r.distance, maxAltitude: r.maxAltitude, thermalCombo: r.thermalCombo, score: r.score }, 1.5, r.recipe);
});
function captureGif(dt: number): void {
  const g = gifRec;
  if (!g || session.phase === 'aim') return;
  g.acc += dt;
  if (g.acc < 1 / GIF_FPS || g.enc.frameCount >= GIF_MAX_FRAMES) return;
  g.acc = 0;
  g.ctx.drawImage(world, 0, 0, GIF_W, g.h);
  g.enc.addFrame(g.ctx.getImageData(0, 0, GIF_W, g.h).data);
}
function finishGif(): void {
  const g = gifRec;
  gifRec = null;
  $('rec').classList.remove('show');
  $('gif').classList.remove('busy');
  if (!g || g.enc.frameCount === 0) return;
  const blob = new Blob([g.enc.finish() as Uint8Array<ArrayBuffer>], { type: 'image/gif' });
  const name = `paper-glider-stage${stage.index}.gif`;
  const file = new File([blob], name, { type: 'image/gif' });
  if (coarse && navigator.canShare?.({ files: [file] })) {
    void navigator.share({ files: [file] }).catch(() => undefined);
  } else {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  flash('gif');
}

function retry(): void {
  if (gifRec && session.replayFrames && session.phase !== 'aim') return;
  window.clearTimeout(resultTimer);
  resultTimer = undefined;
  $('result').classList.remove('show');
  $('stamp').classList.remove('show');
  drag = null;
  pitchPointer = null;
  session.resetAim();
}

// ---- 描画ループ ----
let last = performance.now();
let resultShown = false;
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (!origamiMode && session.phase === 'aim' && keys.has(' ') && !spaceLocked) session.setAim(Math.min(1, session.charge + dt * 0.8), session.elevation, session.yaw);
  let pitch = 0;
  if (pitchPointer) pitch = pitchPointer.up ? 1 : -1;
  if (keys.has('ArrowUp') || keys.has('w')) pitch = 1;
  if (keys.has('ArrowDown') || keys.has('s')) pitch = -1;
  session.pitchInput = session.phase === 'flight' ? pitch : 0;

  const replaying = !!session.replayFrames;
  session.ghostFrames = replaying ? null : ghost?.frames ?? null;
  session.update(dt);
  const gFrame = ghost && !replaying && session.phase !== 'aim' ? ghostFrameAt(ghost, session.flightTime) : null;
  scene.render(session, dt, gFrame, ghost?.presetId ?? null, ghost?.recipe ?? null);
  captureGif(dt * session.replaySpeed);
  audio.update(session.body.airspeed, session.phase === 'flight');
  updateHud();
  drawOverlay(now);
  requestAnimationFrame(frame);
}

function updateHud(): void {
  const b = session.body;
  if (shownRecipeKey !== b.model.recipeKey) showFold(session.foldRecipe);
  $('dist').innerHTML = `${session.distance.toFixed(1)}<small>m</small>`;
  $('alt').textContent = `↑${b.pos[1].toFixed(1)}`;
  const vz = session.phase === 'flight' ? b.vel[1] : 0;
  const bar = $('varioBar');
  const k = Math.max(-1, Math.min(1, vz / 2.5));
  bar.style.top = k >= 0 ? `${50 - k * 50}%` : '50%';
  bar.style.height = `${Math.abs(k) * 50}%`;
  bar.style.background = k >= 0 ? 'var(--accent-physics)' : 'var(--accent-danger)';
  const combo = $('combo');
  const n = Math.max(3, Math.min(5, session.thermalCombo));
  if (combo.childElementCount !== n) combo.innerHTML = '<i></i>'.repeat(n);
  Array.from(combo.children).forEach((c, i) => c.classList.toggle('on', i < session.thermalCombo));

  const aiming = session.phase === 'aim';
  const folding = aiming && origamiMode;
  const viewing = aiming && !folding && scene.airView;
  $('origamiPanel').classList.toggle('hidden', !folding);
  $('dock').classList.toggle('hidden', !aiming || folding || viewing);
  $('airView').classList.toggle('hidden', !aiming || folding);
  $('airLegend').classList.toggle('show', viewing || (!!session.replayFrames && !aiming));
  $('stages').classList.toggle('hidden', !aiming || folding);
  $('elev').classList.toggle('hidden', !aiming || folding || viewing);
  $('vario').classList.toggle('hidden', folding);
  if (aiming && !folding && !viewing) drawElev();
  const flying = session.phase === 'flight';
  $('hintUp').classList.toggle('show', flying);
  $('hintDown').classList.toggle('show', flying);
  $('hintUp').classList.toggle('active', flying && session.pitchInput > 0);
  $('hintDown').classList.toggle('active', flying && session.pitchInput < 0);

  if (session.result && !resultShown) {
    resultShown = true;
    const r = session.result;
    const isReplay = !!session.replayFrames;
    const best = !isReplay && saveIfBest(stage.id, r);
    if (!isReplay) lastResult = r;
    if (gifRec) finishGif();
    if (best) ghost = loadGhost(stage.id);
    $('rScore').textContent = String(r.score);
    $('rDist').textContent = `${r.distance.toFixed(1)}m`;
    $('rAlt').textContent = `↑${r.maxAltitude.toFixed(1)}m`;
    $('rCombo').innerHTML = '◎'.repeat(r.thermalCombo);
    $('rReason').innerHTML = r.endReason === 'obstacle'
      ? '<svg viewBox="0 0 18 18"><path d="M3 3 L15 15 M15 3 L3 15" stroke="#E05A47" stroke-width="3" stroke-linecap="round"/></svg>'
      : '';
    $('stamp').classList.toggle('show', best);
    window.clearTimeout(resultTimer);
    resultTimer = window.setTimeout(() => {
      resultTimer = undefined;
      // 待っている間にリトライ済みなら出さない
      if (session.result === r) $('result').classList.add('show');
    }, 700);
  } else if (!session.result) {
    resultShown = false;
  }
}

function drawOverlay(now: number): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  octx.clearRect(0, 0, w, h);
  if (session.phase !== 'aim' || origamiMode || scene.airView) return;
  const R = pullRadius();
  const cx = drag ? drag.x0 : w / 2;
  const cy = drag ? drag.y0 : h * 0.62;
  const level = session.powerLevel;
  const pulse = 1 + 0.04 * Math.sin(now / 120);
  // 同心円パワーサークル（1〜5段、黄 → 赤）
  for (let i = 1; i <= 5; i++) {
    const r = (R / 5) * i * 0.55 * (i <= level ? pulse : 1);
    octx.beginPath();
    octx.arc(cx, cy, r, 0, Math.PI * 2);
    const on = i <= level;
    octx.strokeStyle = on ? (level >= 5 ? '#E05A47' : '#F2B705') : 'rgba(244,241,234,0.25)';
    octx.lineWidth = on ? 4 : 2;
    octx.setLineDash(on ? [] : [3, 8]);
    octx.stroke();
  }
  octx.setLineDash([]);
  if (drag) {
    octx.strokeStyle = 'rgba(244,241,234,0.6)';
    octx.lineWidth = 3;
    octx.setLineDash([2, 9]);
    octx.beginPath();
    octx.moveTo(cx, cy);
    octx.lineTo(drag.x, drag.y);
    octx.stroke();
    octx.setLineDash([]);
  } else {
    // 指アイコンが下へ引く動きを繰り返す（文字なしの操作ガイド）
    const t = (now / 1400) % 1;
    const fy = cy + t * R * 0.6;
    octx.globalAlpha = 0.8 * (1 - t);
    octx.fillStyle = '#F4F1EA';
    octx.beginPath();
    octx.arc(cx, fy, 14, 0, Math.PI * 2);
    octx.fill();
    octx.globalAlpha = 1;
  }
}

requestAnimationFrame(frame);
{
  const code = codeFrom(location.hash);
  if (code) void loadReplay(code);
}

// テスト用フック（?debug のときだけ）
if (params.has('debug')) {
  const fastForwardFlight = (dt = 1 / 30, maxSteps = 4500): { steps: number; done: boolean } => {
    let steps = 0;
    while (!session.result && session.phase !== 'aim' && steps < maxSteps) {
      const replaying = !!session.replayFrames;
      session.ghostFrames = replaying ? null : ghost?.frames ?? null;
      session.update(dt);
      steps += 1;
    }
    if (session.result) {
      const replaying = !!session.replayFrames;
      const gFrame = ghost && !replaying && session.phase !== 'aim' ? ghostFrameAt(ghost, session.flightTime) : null;
      scene.render(session, dt, gFrame, ghost?.presetId ?? null, ghost?.recipe ?? null);
      updateHud();
    }
    return { steps, done: !!session.result };
  };

  const fastForwardGif = (dt = 1 / 30, maxSteps = 4500): { steps: number; frames: number; done: boolean } => {
    let steps = 0;
    let frames = 0;
    while (gifRec && !session.result && steps < maxSteps) {
      session.ghostFrames = null;
      session.update(dt);
      const stepEff = dt * session.replaySpeed;
      const willCapture = gifRec.acc + stepEff >= 1 / GIF_FPS && gifRec.enc.frameCount < GIF_MAX_FRAMES;
      if (willCapture) {
        scene.render(session, dt, null, null);
        captureGif(stepEff);
        frames += 1;
      } else {
        gifRec.acc += stepEff;
      }
      steps += 1;
    }
    if (session.result) {
      scene.render(session, dt, null, null);
      updateHud();
    }
    return { steps, frames, done: !!session.result && !gifRec };
  };

  (window as unknown as { __pg: unknown }).__pg = {
    get session() { return session; },
    get origamiMode() { return origamiMode; },
    setOrigamiMode,
    selectFold: applyFoldRecipe,
    scene,
    fastForwardFlight,
    fastForwardGif,
  };
}
