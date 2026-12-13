import type { FlightFrame } from '../sim/FlightSession';
import { PRESET_IDS, PRESET_RECIPES, type FoldRecipe, type PresetId } from '../sim/GliderModel';
import { presetIdForRecipe, recipeFromIndex, recipeToIndex } from '../sim/OrigamiFold';

/**
 * リプレイURL：サーバーなしで記録を共有する（2026-12-05 決定：自分の記録＋ゴースト＋リプレイURL）。
 * 軌跡を 10Hz に間引き、位置は cm 単位の差分（Int16）、姿勢は 4 成分を Int8、エレベーターを Int8 にして
 * deflate-raw で縮め、base64url で URL の # に載せる。
 * VERSION 2 ではバイト2に折り方レシピ番号（0〜80）を格納し、VERSION 1（プリセット番号）も後方互換で読み込む。
 */
export interface ReplayData {
  readonly stageIndex: number;
  readonly presetId: PresetId;
  readonly recipe?: FoldRecipe;
  readonly score: number;
  readonly distance: number;
  readonly maxAltitude: number;
  readonly thermalCombo: number;
  readonly frames: FlightFrame[];
}

const VERSION = 2;
const RATE = 10;
const HEADER = 16;
const PER_FRAME = 6 + 4 + 1;

const clampI = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, Math.round(v)));

function toB64Url(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64Url(str: string): Uint8Array {
  const s = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const res = new Response(new Blob([bytes as Uint8Array<ArrayBuffer>]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

/** 10Hz に間引いた軌跡をバイト列にする（圧縮前） */
export function packReplay(r: ReplayData): Uint8Array {
  const src = r.frames;
  const picked: FlightFrame[] = [];
  let next = 0;
  for (const f of src) {
    if (f.t + 1e-6 >= next) {
      picked.push(f);
      next = f.t + 1 / RATE;
    }
  }
  if (src.length && picked[picked.length - 1] !== src[src.length - 1]) picked.push(src[src.length - 1]);
  const buf = new ArrayBuffer(HEADER + picked.length * PER_FRAME);
  const dv = new DataView(buf);
  const recipe = r.recipe ?? PRESET_RECIPES[r.presetId];
  dv.setUint8(0, VERSION);
  dv.setUint8(1, r.stageIndex);
  dv.setUint8(2, recipeToIndex(recipe));
  dv.setUint8(3, r.thermalCombo);
  dv.setUint32(4, r.score);
  dv.setUint32(8, Math.round(r.distance * 100));
  dv.setUint16(12, Math.round(r.maxAltitude * 10));
  dv.setUint16(14, picked.length);
  let px = 0;
  let py = 0;
  let pz = 0;
  let o = HEADER;
  for (const f of picked) {
    // 差分を量子化した値で積み上げる（誤差が溜まらないように、復元値との差を取る）
    const dx = clampI((f.pos[0] - px) * 100, -32768, 32767);
    const dy = clampI((f.pos[1] - py) * 100, -32768, 32767);
    const dz = clampI((f.pos[2] - pz) * 100, -32768, 32767);
    px += dx / 100;
    py += dy / 100;
    pz += dz / 100;
    dv.setInt16(o, dx);
    dv.setInt16(o + 2, dy);
    dv.setInt16(o + 4, dz);
    const s = f.quat[0] < 0 ? -1 : 1;
    for (let k = 0; k < 4; k++) dv.setInt8(o + 6 + k, clampI(f.quat[k] * s * 127, -127, 127));
    dv.setInt8(o + 10, clampI(f.elevator * 400, -127, 127));
    o += PER_FRAME;
  }
  return new Uint8Array(buf);
}

export function unpackReplay(bytes: Uint8Array): ReplayData | null {
  if (bytes.length < HEADER) return null;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ver = dv.getUint8(0);
  if (ver !== 1 && ver !== VERSION) return null;
  const n = dv.getUint16(14);
  if (bytes.length < HEADER + n * PER_FRAME) return null;
  const frames: FlightFrame[] = [];
  let px = 0;
  let py = 0;
  let pz = 0;
  let o = HEADER;
  for (let i = 0; i < n; i++) {
    px += dv.getInt16(o) / 100;
    py += dv.getInt16(o + 2) / 100;
    pz += dv.getInt16(o + 4) / 100;
    const q = [0, 1, 2, 3].map((k) => dv.getInt8(o + 6 + k) / 127);
    const ql = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    frames.push({
      t: i / RATE,
      pos: [px, py, pz],
      quat: [q[0] / ql, q[1] / ql, q[2] / ql, q[3] / ql],
      elevator: dv.getInt8(o + 10) / 400,
    });
    o += PER_FRAME;
  }
  // 最後の 1 枚は着地の瞬間（間引きの端数）なので時刻を詰めすぎない
  const codeByte = dv.getUint8(2);
  let presetId: PresetId;
  let recipe: FoldRecipe;
  if (ver === 1) {
    presetId = PRESET_IDS[codeByte] ?? 'dart';
    recipe = PRESET_RECIPES[presetId];
  } else {
    recipe = recipeFromIndex(codeByte);
    presetId = presetIdForRecipe(recipe) ?? 'dart';
  }
  return {
    stageIndex: dv.getUint8(1),
    presetId,
    recipe,
    thermalCombo: dv.getUint8(3),
    score: dv.getUint32(4),
    distance: dv.getUint32(8) / 100,
    maxAltitude: dv.getUint16(12) / 10,
    frames,
  };
}

export async function encodeReplay(r: ReplayData): Promise<string> {
  const raw = packReplay(r);
  if (typeof CompressionStream === 'undefined') return 'u' + toB64Url(raw);
  return 'z' + toB64Url(await pipe(raw, new CompressionStream('deflate-raw')));
}

export async function decodeReplay(code: string): Promise<ReplayData | null> {
  try {
    const kind = code[0];
    const bytes = fromB64Url(code.slice(1));
    if (kind === 'u') return unpackReplay(bytes);
    if (kind === 'z' && typeof DecompressionStream !== 'undefined') return unpackReplay(await pipe(bytes, new DecompressionStream('deflate-raw')));
    return null;
  } catch {
    return null;
  }
}

/** いまのページの URL に #r=… を付けたリプレイURL */
export function replayUrl(code: string): string {
  const url = new URL(location.href);
  url.searchParams.delete('stage');
  url.searchParams.delete('debug');
  url.hash = `r=${code}`;
  return url.toString();
}
