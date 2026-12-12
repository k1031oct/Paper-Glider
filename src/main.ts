import { Scene3D, type GfxQuality } from './render/Scene3D';
import { FlightSession } from './sim/FlightSession';
import { PRESETS, PRESET_IDS, type GliderAeroModel, type PresetId } from './sim/GliderModel';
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
  if (session.presetId !== prev.presetId) session.selectPreset(prev.presetId);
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
for (const id of PRESET_IDS) {
  const b = document.createElement('button');
  b.className = 'btn';
  b.id = `pick-${id}`;
  b.setAttribute('aria-label', id);
  b.innerHTML = planeIcon(PRESETS[id]);
  b.addEventListener('pointerdown', (e) => { e.stopPropagation(); pick(id); });
  $('planes').appendChild(b);
  planeBtns.set(id, b);
}
let shownPreset: PresetId | null = null;
function pick(id: PresetId): void {
  session.selectPreset(id);
  showPick(id);
}
/** リプレイ読み込みやステージ切り替えで機体が変わったときにも表示を合わせる */
function showPick(id: PresetId): void {
  shownPreset = id;
  for (const [k, b] of planeBtns) b.classList.toggle('sel', k === id);
  const m = PRESETS[id];
  const wingArea = (m.span * m.span) / m.aspectRatio;
  const info = PLANE_INFO[id];
  $('planeInfo').innerHTML = `<b>${info.name}</b>${info.note}<small>幅${(m.span * 100).toFixed(0)}cm 翼面積${(wingArea * 1e4).toFixed(0)}cm²</small>`;
}
pick(session.presetId);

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
    else if (session.phase === 'aim' && session.release()) audio.paperFlick();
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
    stageIndex: stage.index, presetId: r.presetId, score: r.score, distance: r.distance,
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
  switchStage(st);
  retry();
  playReplay(rep);
}
function playReplay(rep: ReplayData, speed = 1): void {
  ghost = { score: rep.score, presetId: rep.presetId, frames: rep.frames };
  session.startReplay(rep.presetId, rep.frames, { distance: rep.distance, maxAltitude: rep.maxAltitude, thermalCombo: rep.thermalCombo, score: rep.score }, speed);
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
  session.startReplay(r.presetId, r.frames, { distance: r.distance, maxAltitude: r.maxAltitude, thermalCombo: r.thermalCombo, score: r.score }, 1.5);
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

  if (session.phase === 'aim' && keys.has(' ') && !spaceLocked) session.setAim(Math.min(1, session.charge + dt * 0.8), session.elevation, session.yaw);
  let pitch = 0;
  if (pitchPointer) pitch = pitchPointer.up ? 1 : -1;
  if (keys.has('ArrowUp') || keys.has('w')) pitch = 1;
  if (keys.has('ArrowDown') || keys.has('s')) pitch = -1;
  session.pitchInput = session.phase === 'flight' ? pitch : 0;

  const replaying = !!session.replayFrames;
  session.ghostFrames = replaying ? null : ghost?.frames ?? null;
  session.update(dt);
  const gFrame = ghost && !replaying && session.phase !== 'aim' ? ghostFrameAt(ghost, session.flightTime) : null;
  scene.render(session, dt, gFrame, ghost?.presetId ?? null);
  captureGif(dt * session.replaySpeed);
  audio.update(session.body.airspeed, session.phase === 'flight');
  updateHud();
  drawOverlay(now);
  requestAnimationFrame(frame);
}

function updateHud(): void {
  const b = session.body;
  if (shownPreset !== session.presetId) showPick(session.presetId);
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
  const viewing = aiming && scene.airView;
  $('dock').classList.toggle('hidden', !aiming || viewing);
  $('airView').classList.toggle('hidden', !aiming);
  $('airLegend').classList.toggle('show', viewing || (!!session.replayFrames && !aiming));
  $('stages').classList.toggle('hidden', !aiming);
  $('elev').classList.toggle('hidden', !aiming || viewing);
  if (aiming && !viewing) drawElev();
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
  if (session.phase !== 'aim' || scene.airView) return;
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
      scene.render(session, dt, gFrame, ghost?.presetId ?? null);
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
    scene,
    fastForwardFlight,
    fastForwardGif,
  };
}
