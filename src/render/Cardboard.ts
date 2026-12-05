import * as THREE from 'three';
import type { V3 } from '../sim/vec';

/**
 * 段ボールのジオラマ部品（シリーズ共通の「安い段ボールにイラストを貼った」世界観）。
 * 建物は段ボール箱：側面にイラストを印刷した紙を貼り、上の縁には段ボールの断面（波目）が見える。
 * 木や看板は 1 枚の段ボールを切り抜いた立て看板（後ろに三角の支え）。
 * イラストはすべてコードで描く（画像ファイルなし）。
 */
export const KRAFT = { face: '#c49a63', light: '#d6b07a', edge: '#8a6239', flute: '#5a3c20', ink: '#3a2a1c', paper: '#f6f0e1', tape: 'rgba(214,190,140,0.75)' } as const;

type Painter = (g: CanvasRenderingContext2D, w: number, h: number) => void;

let seed = 1234567;
const rnd = (): number => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function toTexture(c: HTMLCanvasElement, aniso = 4): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

/** クラフト紙の地（繊維のムラ） */
function kraftFill(g: CanvasRenderingContext2D, w: number, h: number, base: string = KRAFT.face): void {
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 60; i++) {
    const a = rnd() * 0.07;
    g.fillStyle = rnd() < 0.5 ? `rgba(80,50,20,${a})` : `rgba(255,235,200,${a})`;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1);
  }
}

/** 段ボールの断面（ライナー 2 枚の間に波形の中芯） */
function fluteBand(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  g.fillStyle = KRAFT.edge;
  g.fillRect(x, y, w, h);
  g.fillStyle = KRAFT.light;
  g.fillRect(x, y, w, h * 0.16);
  g.fillRect(x, y + h * 0.84, w, h * 0.16);
  g.strokeStyle = KRAFT.flute;
  g.lineWidth = Math.max(1, h * 0.09);
  g.beginPath();
  const p = h * 0.9;
  for (let i = 0; i <= w; i += 2) {
    const yy = y + h * 0.5 + Math.sin((i / p) * Math.PI * 2) * h * 0.3;
    if (i === 0) g.moveTo(x + i, yy);
    else g.lineTo(x + i, yy);
  }
  g.stroke();
}

/** 手描き風の線（少し揺らす） */
function wobbleRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const j = (): number => (rnd() - 0.5) * 1.6;
  g.beginPath();
  g.moveTo(x + j(), y + j());
  g.lineTo(x + w + j(), y + j());
  g.lineTo(x + w + j(), y + h + j());
  g.lineTo(x + j(), y + h + j());
  g.closePath();
}

/**
 * 印刷した面：周りに白フチ（紙）→ クラフトの地、上端に段ボールの断面。
 * painter は内側の絵だけを描く。
 */
function printedFace(w: number, h: number, painter: Painter | null, opts: { flute?: boolean; tape?: boolean } = {}): THREE.CanvasTexture {
  const [c, g] = canvas(w, h);
  kraftFill(g, w, h);
  const fl = opts.flute === false ? 0 : Math.max(6, Math.round(h * 0.035));
  if (painter) {
    const m = Math.round(Math.min(w, h) * 0.03);
    const ix = m;
    const iy = fl + m;
    const iw = w - m * 2;
    const ih = h - fl - m * 2;
    // 貼った紙（白フチ）と、ほんの少しの影
    g.fillStyle = 'rgba(60,40,20,0.25)';
    g.fillRect(ix + 3, iy + 4, iw, ih);
    g.fillStyle = KRAFT.paper;
    g.fillRect(ix, iy, iw, ih);
    g.save();
    g.translate(ix + m * 0.4, iy + m * 0.4);
    g.beginPath();
    g.rect(0, 0, iw - m * 0.8, ih - m * 0.8);
    g.clip();
    painter(g, iw - m * 0.8, ih - m * 0.8);
    g.restore();
  }
  if (fl) fluteBand(g, 0, 0, w, fl);
  if (opts.tape) {
    g.fillStyle = KRAFT.tape;
    g.fillRect(w * 0.42, 0, w * 0.16, h * 0.22);
  }
  return toTexture(c);
}

/** 天面：クラフト地＋ガムテープ＋縁の断面 */
function topFace(w: number, h: number): THREE.CanvasTexture {
  const [c, g] = canvas(w, h);
  kraftFill(g, w, h, KRAFT.light);
  g.strokeStyle = 'rgba(90,60,30,0.35)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, h / 2);
  g.lineTo(w, h / 2);
  g.stroke();
  g.fillStyle = KRAFT.tape;
  g.fillRect(0, h / 2 - h * 0.06, w, h * 0.12);
  const b = Math.max(4, Math.round(Math.min(w, h) * 0.03));
  fluteBand(g, 0, 0, w, b);
  fluteBand(g, 0, h - b, w, b);
  g.save();
  g.translate(0, h);
  g.rotate(-Math.PI / 2);
  fluteBand(g, 0, 0, h, b);
  g.restore();
  g.save();
  g.translate(w, 0);
  g.rotate(Math.PI / 2);
  fluteBand(g, 0, 0, h, b);
  g.restore();
  return toTexture(c);
}

// ---------- イラスト ----------

const ink = (g: CanvasRenderingContext2D, lw: number): void => {
  g.strokeStyle = KRAFT.ink;
  g.lineWidth = lw;
  g.lineJoin = 'round';
  g.lineCap = 'round';
};

function windowsGrid(g: CanvasRenderingContext2D, w: number, h: number, cols: number, rows: number, top: number, bottom: number, glass: string, curtain: boolean): void {
  const cw = w / cols;
  const rh = (h - top - bottom) / rows;
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < cols; i++) {
      const x = i * cw + cw * 0.14;
      const y = top + r * rh + rh * 0.18;
      const ww = cw * 0.72;
      const hh = rh * 0.6;
      g.fillStyle = glass;
      wobbleRect(g, x, y, ww, hh);
      g.fill();
      // 映り込み
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath();
      g.moveTo(x + ww * 0.1, y + hh * 0.9);
      g.lineTo(x + ww * 0.45, y + hh * 0.1);
      g.lineTo(x + ww * 0.6, y + hh * 0.1);
      g.lineTo(x + ww * 0.25, y + hh * 0.9);
      g.fill();
      if (curtain && rnd() < 0.6) {
        g.fillStyle = rnd() < 0.5 ? '#e9dcc0' : '#f1e8d2';
        g.fillRect(x + (rnd() < 0.5 ? 0 : ww * 0.7), y, ww * 0.3, hh);
      }
      ink(g, 2.2);
      wobbleRect(g, x, y, ww, hh);
      g.stroke();
      g.beginPath();
      g.moveTo(x + ww / 2, y);
      g.lineTo(x + ww / 2, y + hh);
      g.stroke();
    }
  }
}

const schoolFront: Painter = (g, w, h) => {
  g.fillStyle = '#ece3cf';
  g.fillRect(0, 0, w, h);
  // 階の帯
  g.fillStyle = '#d8ccb2';
  for (let f = 1; f < 3; f++) g.fillRect(0, (h * f) / 3 - 4, w, 8);
  windowsGrid(g, w, h, 22, 3, h * 0.04, h * 0.02, '#7fa3b0', true);
  // 時計
  const cx = w / 2;
  const cy = h * 0.06;
  g.fillStyle = '#fbf8ef';
  g.beginPath();
  g.arc(cx, cy + 18, 22, 0, Math.PI * 2);
  g.fill();
  ink(g, 3);
  g.stroke();
  g.beginPath();
  g.moveTo(cx, cy + 18);
  g.lineTo(cx, cy + 4);
  g.moveTo(cx, cy + 18);
  g.lineTo(cx + 10, cy + 22);
  g.stroke();
};

const schoolSide: Painter = (g, w, h) => {
  g.fillStyle = '#e4dac4';
  g.fillRect(0, 0, w, h);
  windowsGrid(g, w, h, 4, 3, h * 0.04, h * 0.02, '#86a8b3', false);
};

const gymFront: Painter = (g, w, h) => {
  g.fillStyle = '#cfd6d8';
  g.fillRect(0, 0, w, h);
  // かまぼこ屋根の妻面
  g.fillStyle = '#9fb0b6';
  g.beginPath();
  g.moveTo(0, h * 0.35);
  g.quadraticCurveTo(w / 2, -h * 0.2, w, h * 0.35);
  g.lineTo(w, 0);
  g.lineTo(0, 0);
  g.fill();
  ink(g, 3);
  g.beginPath();
  g.moveTo(0, h * 0.35);
  g.quadraticCurveTo(w / 2, -h * 0.2, w, h * 0.35);
  g.stroke();
  // 高窓
  for (let i = 0; i < 7; i++) {
    const x = w * 0.12 + i * w * 0.11;
    g.fillStyle = '#8fb1bd';
    wobbleRect(g, x, h * 0.36, w * 0.07, h * 0.12);
    g.fill();
    ink(g, 2);
    g.stroke();
  }
  // 大扉
  g.fillStyle = '#7f8f95';
  wobbleRect(g, w * 0.36, h * 0.6, w * 0.28, h * 0.4);
  g.fill();
  ink(g, 3);
  g.stroke();
  g.beginPath();
  g.moveTo(w * 0.5, h * 0.6);
  g.lineTo(w * 0.5, h);
  g.stroke();
};

const gymSide: Painter = (g, w, h) => {
  g.fillStyle = '#d3d9db';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 10; i++) {
    const x = i * (w / 10) + w * 0.02;
    g.fillStyle = '#8fb1bd';
    wobbleRect(g, x, h * 0.15, w * 0.07, h * 0.25);
    g.fill();
    ink(g, 2);
    g.stroke();
  }
  g.fillStyle = '#b4bec2';
  g.fillRect(0, h * 0.78, w, h * 0.22);
};

const SHOP_THEMES = [
  { wall: '#f0d9b5', awning: ['#d9534f', '#fbf3e4'], goods: 'bread' },
  { wall: '#dfe8d5', awning: ['#3e8e6a', '#fbf3e4'], goods: 'flower' },
  { wall: '#e8d9e6', awning: ['#7c5ba6', '#fbf3e4'], goods: 'cake' },
  { wall: '#dbe3ec', awning: ['#2f6fa8', '#fbf3e4'], goods: 'fish' },
  { wall: '#f2e6c8', awning: ['#e0a42b', '#fbf3e4'], goods: 'book' },
  { wall: '#efd3c4', awning: ['#c2552e', '#fbf3e4'], goods: 'ramen' },
  { wall: '#e3e0cf', awning: ['#5d7a3a', '#fbf3e4'], goods: 'veg' },
  { wall: '#e9dcc8', awning: ['#9a3b3b', '#fbf3e4'], goods: 'tea' },
] as const;

function goodsIcon(g: CanvasRenderingContext2D, kind: string, x: number, y: number, s: number): void {
  ink(g, Math.max(2, s * 0.06));
  switch (kind) {
    case 'bread':
      g.fillStyle = '#d9a35b';
      g.beginPath();
      g.ellipse(x, y, s * 0.45, s * 0.28, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      for (let i = -1; i <= 1; i++) {
        g.beginPath();
        g.moveTo(x + i * s * 0.18 - s * 0.06, y - s * 0.12);
        g.lineTo(x + i * s * 0.18 + s * 0.06, y + s * 0.12);
        g.stroke();
      }
      break;
    case 'flower':
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.fillStyle = '#e46a8a';
        g.beginPath();
        g.arc(x + Math.cos(a) * s * 0.2, y + Math.sin(a) * s * 0.2, s * 0.16, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      g.fillStyle = '#f2c94c';
      g.beginPath();
      g.arc(x, y, s * 0.12, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      break;
    case 'cake':
      g.fillStyle = '#f7efe3';
      g.fillRect(x - s * 0.35, y - s * 0.1, s * 0.7, s * 0.35);
      g.strokeRect(x - s * 0.35, y - s * 0.1, s * 0.7, s * 0.35);
      g.fillStyle = '#e05a47';
      g.beginPath();
      g.arc(x, y - s * 0.2, s * 0.1, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      break;
    case 'fish':
      g.fillStyle = '#8fb3c9';
      g.beginPath();
      g.ellipse(x, y, s * 0.36, s * 0.18, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(x + s * 0.32, y);
      g.lineTo(x + s * 0.55, y - s * 0.16);
      g.lineTo(x + s * 0.55, y + s * 0.16);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = KRAFT.ink;
      g.beginPath();
      g.arc(x - s * 0.2, y - s * 0.04, s * 0.03, 0, Math.PI * 2);
      g.fill();
      break;
    case 'book':
      g.fillStyle = '#f4ecd8';
      g.beginPath();
      g.moveTo(x - s * 0.4, y - s * 0.25);
      g.lineTo(x, y - s * 0.15);
      g.lineTo(x + s * 0.4, y - s * 0.25);
      g.lineTo(x + s * 0.4, y + s * 0.25);
      g.lineTo(x, y + s * 0.35);
      g.lineTo(x - s * 0.4, y + s * 0.25);
      g.closePath();
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(x, y - s * 0.15);
      g.lineTo(x, y + s * 0.35);
      g.stroke();
      break;
    case 'ramen':
      g.fillStyle = '#c94f3a';
      g.beginPath();
      g.moveTo(x - s * 0.42, y - s * 0.05);
      g.lineTo(x + s * 0.42, y - s * 0.05);
      g.quadraticCurveTo(x + s * 0.38, y + s * 0.35, x, y + s * 0.35);
      g.quadraticCurveTo(x - s * 0.38, y + s * 0.35, x - s * 0.42, y - s * 0.05);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(x + s * 0.1, y - s * 0.4);
      g.lineTo(x + s * 0.35, y - s * 0.05);
      g.moveTo(x + s * 0.2, y - s * 0.42);
      g.lineTo(x + s * 0.42, y - s * 0.08);
      g.stroke();
      break;
    case 'veg':
      g.fillStyle = '#e48b2f';
      g.beginPath();
      g.moveTo(x - s * 0.1, y - s * 0.2);
      g.lineTo(x + s * 0.1, y - s * 0.2);
      g.lineTo(x, y + s * 0.4);
      g.closePath();
      g.fill();
      g.stroke();
      g.strokeStyle = '#4f8a3a';
      g.beginPath();
      g.moveTo(x, y - s * 0.2);
      g.lineTo(x - s * 0.12, y - s * 0.42);
      g.moveTo(x, y - s * 0.2);
      g.lineTo(x + s * 0.12, y - s * 0.42);
      g.stroke();
      break;
    default:
      g.fillStyle = '#7a9a62';
      g.beginPath();
      g.arc(x, y, s * 0.3, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(x + s * 0.3, y);
      g.lineTo(x + s * 0.45, y);
      g.stroke();
  }
}

function shopFront(theme: (typeof SHOP_THEMES)[number], floors: number): Painter {
  return (g, w, h) => {
    g.fillStyle = theme.wall;
    g.fillRect(0, 0, w, h);
    const storeTop = h * (1 - 0.42 / Math.max(1, floors * 0.6));
    // 上階の窓
    if (floors > 1) windowsGrid(g, w, storeTop * 0.9, Math.max(2, Math.round(w / 90)), floors - 1, h * 0.04, 0, '#8aa7b3', true);
    // 看板（絵だけ）
    const sy = storeTop - h * 0.12;
    g.fillStyle = '#fbf6ea';
    wobbleRect(g, w * 0.2, sy, w * 0.6, h * 0.1);
    g.fill();
    ink(g, 3);
    g.stroke();
    goodsIcon(g, theme.goods, w * 0.5, sy + h * 0.05, h * 0.09);
    // 日除け（ストライプ）
    const ay = storeTop;
    const stripes = 9;
    for (let i = 0; i < stripes; i++) {
      g.fillStyle = theme.awning[i % 2];
      g.beginPath();
      g.moveTo((i / stripes) * w, ay);
      g.lineTo(((i + 1) / stripes) * w, ay);
      g.lineTo(((i + 1) / stripes) * w, ay + h * 0.07);
      g.quadraticCurveTo(((i + 0.5) / stripes) * w, ay + h * 0.1, (i / stripes) * w, ay + h * 0.07);
      g.fill();
    }
    ink(g, 2.5);
    g.beginPath();
    g.moveTo(0, ay);
    g.lineTo(w, ay);
    g.stroke();
    // ショーウィンドウと商品
    const wy = ay + h * 0.11;
    g.fillStyle = '#a9c4cc';
    wobbleRect(g, w * 0.06, wy, w * 0.5, h - wy - h * 0.04);
    g.fill();
    ink(g, 3);
    g.stroke();
    for (let i = 0; i < 3; i++) goodsIcon(g, theme.goods, w * (0.15 + i * 0.15), wy + (h - wy) * 0.55, h * 0.07);
    // 入口
    g.fillStyle = '#6d5a47';
    wobbleRect(g, w * 0.64, wy, w * 0.26, h - wy);
    g.fill();
    ink(g, 3);
    g.stroke();
  };
}

const plainSide: Painter = (g, w, h) => {
  g.fillStyle = '#e6dccb';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(120,100,80,0.25)';
  g.lineWidth = 2;
  for (let y = h * 0.2; y < h; y += h * 0.2) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
};

const ventSide: Painter = (g, w, h) => {
  g.fillStyle = '#b9c2c6';
  g.fillRect(0, 0, w, h);
  ink(g, 3);
  for (let y = h * 0.15; y < h * 0.85; y += h * 0.1) {
    g.beginPath();
    g.moveTo(w * 0.12, y);
    g.lineTo(w * 0.88, y);
    g.stroke();
  }
  g.fillStyle = '#8a959a';
  g.beginPath();
  g.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.2, 0, Math.PI * 2);
  g.fill();
  g.stroke();
};

const podiumFront: Painter = (g, w, h) => {
  g.fillStyle = '#b88a5a';
  g.fillRect(0, 0, w, h);
  ink(g, 3);
  for (let i = 1; i < 3; i++) {
    g.beginPath();
    g.moveTo(w * 0.3, (h * i) / 3);
    g.lineTo(w * 0.7, (h * i) / 3);
    g.stroke();
  }
  g.strokeRect(w * 0.3, h * 0.05, w * 0.4, h * 0.95);
};

const brick: Painter = (g, w, h) => {
  g.fillStyle = '#b2694a';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#e6d6c0';
  g.lineWidth = 3;
  const bh = h / 8;
  for (let r = 0; r < 8; r++) {
    g.beginPath();
    g.moveTo(0, r * bh);
    g.lineTo(w, r * bh);
    g.stroke();
    for (let x = (r % 2) * (w / 16); x < w; x += w / 8) {
      g.beginPath();
      g.moveTo(x, r * bh);
      g.lineTo(x, (r + 1) * bh);
      g.stroke();
    }
  }
  g.fillStyle = '#3a2a1c';
  g.fillRect(w * 0.4, h * 0.55, w * 0.2, h * 0.3);
  g.fillStyle = '#e0742c';
  g.fillRect(w * 0.43, h * 0.7, w * 0.14, h * 0.12);
};

// ---------- 組み立て ----------

export type BoxStyle = 'school' | 'gym' | 'shop' | 'vent' | 'podium' | 'plain';

const shadowed = <T extends THREE.Object3D>(o: T): T => {
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return o;
};

/** 1 面あたりのテクスチャ解像度（大きい面ほど細かく、上限あり） */
const texSize = (meters: number): number => Math.min(1024, Math.max(128, Math.round(meters * 24 / 64) * 64));

/**
 * 段ボール箱の建物。facing = 正面（+x 側）の向き。BoxGeometry の面順は +x, -x, +y, -y, +z, -z。
 */
export function cardboardBox(min: V3, max: V3, style: BoxStyle, variant = 0): THREE.Object3D {
  const sx = max[0] - min[0];
  const sy = max[1] - min[1];
  const sz = max[2] - min[2];
  const face = (wMeters: number, painter: Painter | null, tape = false): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({ map: printedFace(texSize(wMeters), texSize(sy), painter, { tape }), roughness: 0.93, metalness: 0 });
  let front: Painter | null = plainSide;
  let side: Painter | null = plainSide;
  let back: Painter | null = null;
  switch (style) {
    case 'school':
      front = schoolFront;
      side = schoolSide;
      back = schoolSide;
      break;
    case 'gym':
      front = gymSide;
      side = gymFront;
      back = gymSide;
      break;
    case 'shop': {
      const theme = SHOP_THEMES[variant % SHOP_THEMES.length];
      const floors = Math.max(1, Math.round(sy / 4.5));
      // 商店は通り（z = 0）側が正面
      side = null;
      front = null;
      back = null;
      const toStreet = shopFront(theme, floors);
      const mats = [
        face(sz, plainSide),
        face(sz, null, true),
        new THREE.MeshStandardMaterial({ map: topFace(texSize(sx), texSize(sz)), roughness: 0.95 }),
        new THREE.MeshStandardMaterial({ color: KRAFT.edge }),
        face(sx, (min[2] + max[2]) / 2 < 0 ? toStreet : plainSide),
        face(sx, (min[2] + max[2]) / 2 < 0 ? plainSide : toStreet),
      ];
      return finishBox(min, max, mats);
    }
    case 'vent':
      front = ventSide;
      side = ventSide;
      back = ventSide;
      break;
    case 'podium':
      front = podiumFront;
      side = plainSide;
      back = plainSide;
      break;
    default:
      break;
  }
  const mats = [
    face(sz, front),
    face(sz, back, true),
    new THREE.MeshStandardMaterial({ map: topFace(texSize(sx), texSize(sz)), roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ color: KRAFT.edge }),
    face(sx, side),
    face(sx, side),
  ];
  return finishBox(min, max, mats);
}

function finishBox(min: V3, max: V3, mats: THREE.Material[]): THREE.Object3D {
  const geo = new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  const m = new THREE.Mesh(geo, mats);
  m.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  return shadowed(m);
}

/** 切り抜きの立て看板（イラスト＋白フチ＋クラフトの縁、裏はクラフト、三角の支え） */
function standee(width: number, height: number, draw: Painter, pxPerM = 48): THREE.Object3D {
  const W = Math.round(width * pxPerM);
  const H = Math.round(height * pxPerM);
  const [art, ag] = canvas(W, H);
  draw(ag, W, H);
  // 白フチ・クラフト縁：絵の外形を太らせて重ねる
  const [front, fg] = canvas(W, H);
  const [backC, bg] = canvas(W, H);
  const outline = (ctx: CanvasRenderingContext2D, color: string, r: number): void => {
    const [tmp, tg] = canvas(W, H);
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      tg.drawImage(art, Math.cos(ang) * r, Math.sin(ang) * r);
    }
    tg.globalCompositeOperation = 'source-in';
    tg.fillStyle = color;
    tg.fillRect(0, 0, W, H);
    ctx.drawImage(tmp, 0, 0);
  };
  outline(fg, KRAFT.edge, 7);
  outline(fg, KRAFT.paper, 4);
  fg.drawImage(art, 0, 0);
  outline(bg, KRAFT.edge, 7);
  bg.globalCompositeOperation = 'source-atop';
  kraftFill(bg, W, H);
  const geo = new THREE.PlaneGeometry(width, height);
  geo.translate(0, height / 2, 0);
  const group = new THREE.Group();
  // 表と裏の両方にイラスト、間にクラフトの芯（板の厚み）
  const t = height * 0.008;
  const printMat = new THREE.MeshStandardMaterial({ map: toTexture(front), alphaTest: 0.5, roughness: 0.9 });
  const f = new THREE.Mesh(geo, printMat);
  f.position.z = t;
  const b = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: toTexture(front), alphaTest: 0.5, roughness: 0.9, side: THREE.BackSide }));
  b.position.z = -t;
  const core = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: toTexture(backC), alphaTest: 0.5, roughness: 1, side: THREE.DoubleSide }));
  core.scale.set(1.004, 1.002, 1);
  group.add(f, b, core);
  // 支え（三角）
  const leg = new THREE.Shape();
  leg.moveTo(0, 0);
  leg.lineTo(height * 0.28, 0);
  leg.lineTo(0, height * 0.42);
  leg.closePath();
  const legMesh = new THREE.Mesh(new THREE.ShapeGeometry(leg), new THREE.MeshStandardMaterial({ color: KRAFT.face, side: THREE.DoubleSide, roughness: 1 }));
  legMesh.rotation.y = Math.PI / 2;
  legMesh.position.z = -t;
  group.add(legMesh);
  return shadowed(group);
}

const treeArt: Painter = (g, w, h) => {
  // 幹
  g.fillStyle = '#7a5134';
  g.beginPath();
  g.moveTo(w * 0.44, h);
  g.lineTo(w * 0.47, h * 0.5);
  g.lineTo(w * 0.53, h * 0.5);
  g.lineTo(w * 0.56, h);
  g.closePath();
  g.fill();
  ink(g, 4);
  g.stroke();
  // 葉のかたまり
  const blobs: [number, number, number, string][] = [
    [0.5, 0.3, 0.3, '#5f8f48'],
    [0.3, 0.42, 0.22, '#4f7d3c'],
    [0.7, 0.42, 0.22, '#6a9a50'],
    [0.42, 0.18, 0.2, '#79a95a'],
    [0.6, 0.2, 0.19, '#5c8a45'],
  ];
  for (const [x, y, r, c] of blobs) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(w * x, h * y, w * r, 0, Math.PI * 2);
    g.fill();
  }
  ink(g, 4);
  for (const [x, y, r] of blobs) {
    g.beginPath();
    g.arc(w * x, h * y, w * r, Math.PI * 0.9, Math.PI * 2.1);
    g.stroke();
  }
  // ハイライト
  g.fillStyle = 'rgba(255,255,220,0.25)';
  g.beginPath();
  g.arc(w * 0.45, h * 0.2, w * 0.1, 0, Math.PI * 2);
  g.fill();
};

/** 木：立て看板を 2 枚十字に組む（どこから見ても板に見える） */
export function cardboardTree(min: V3, max: V3): THREE.Object3D {
  const w = Math.max(max[0] - min[0], max[2] - min[2]) + 2;
  const h = max[1] - min[1] + 1;
  const g = new THREE.Group();
  const a = standee(w, h, treeArt);
  const b = standee(w, h, treeArt);
  b.rotation.y = Math.PI / 2;
  g.add(a, b);
  g.position.set((min[0] + max[0]) / 2, 0, (min[2] + max[2]) / 2);
  return g;
}

/** 焼却炉：レンガを印刷した段ボールの筒＋煙突（紙管） */
export function cardboardIncinerator(pos: V3): THREE.Object3D {
  const g = new THREE.Group();
  const bodyTex = printedFace(512, 256, brick, { flute: false });
  bodyTex.wrapS = THREE.RepeatWrapping;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 3, 24, 1, false), [
    new THREE.MeshStandardMaterial({ map: bodyTex, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ map: topFace(128, 128), roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ color: KRAFT.edge }),
  ]);
  body.position.set(pos[0], 1.5, pos[2]);
  const [tc, tg] = canvas(128, 256);
  kraftFill(tg, 128, 256, '#9b8f84');
  tg.strokeStyle = 'rgba(60,40,20,0.4)';
  tg.lineWidth = 3;
  for (let y = 0; y < 256; y += 28) {
    tg.beginPath();
    tg.moveTo(0, y);
    tg.lineTo(128, y + 14);
    tg.stroke();
  }
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 4.5, 16, 1, true), new THREE.MeshStandardMaterial({ map: toTexture(tc), roughness: 0.95, side: THREE.DoubleSide }));
  chimney.position.set(pos[0], 5.2, pos[2]);
  g.add(body, chimney);
  return shadowed(g);
}

export function cardboardVent(pos: V3): THREE.Object3D {
  return cardboardBox([pos[0] - 1.5, 0, pos[2] - 1.5], [pos[0] + 1.5, 2.5, pos[2] + 1.5], 'vent');
}

/** 校舎の正面（窓をくり抜く壁に位置どおりに貼る用） */
export function schoolFrontTexture(widthM: number, heightM: number): THREE.CanvasTexture {
  return printedFace(Math.min(2048, Math.round(widthM * 14)), Math.max(256, Math.round(heightM * 24)), schoolFront);
}
