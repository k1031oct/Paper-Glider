import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { grassEdge } from './Ground';

/**
 * 段ボールの学園の外に広がる本物の景色：草むら、木立、家並み、電柱。
 * 飛ぶ範囲（校庭と商店街）の外側だけに置くので、当たり判定や風には関係しない。
 * まとめて描く（種類ごとに 1 回の描画）。
 */

let seed = 77001;
const rnd = (): number => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
const range = (a: number, b: number): number => a + (b - a) * rnd();

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function texture(c: HTMLCanvasElement, aniso: number): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

/** 切り抜きの葉：裏から見ても法線を反転させない（球のように丸く陰がつく） */
function foliageMaterial(map: THREE.Texture, alphaTest: number, sway: { value: number }, swayAmount: string): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest, roughness: 1, side: THREE.DoubleSide, vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSway = sway;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uSway;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23; transformed.x += sin(uSway * 1.7 + ph + position.y * 1.3) * ${swayAmount}; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
  };
  return m;
}

function leafTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  // 透明部分にも葉の色を敷く（縮小表示で縁が黒くならないように）
  g.fillStyle = 'rgba(70,98,38,0.004)';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 520; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 112;
    const k = i / 520;
    const l = 20 + k * 24 + rnd() * 8;
    g.save();
    g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    g.rotate(rnd() * Math.PI * 2);
    g.fillStyle = `hsl(${range(70, 98)},${range(28, 44)}%,${l}%)`;
    g.beginPath();
    g.ellipse(0, 0, range(6, 11), range(2.6, 4.6), 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = `hsla(80,40%,${l + 14}%,0.5)`;
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(-6, 0);
    g.lineTo(6, 0);
    g.stroke();
    g.restore();
  }
  return texture(c, 2);
}

function grassTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 128);
  for (let i = 0; i < 90; i++) {
    const x = range(14, 242);
    const h = range(45, 122) * (1 - Math.abs(x - 128) / 260);
    const lean = range(-26, 26);
    const w = range(1.6, 3.4);
    const grd = g.createLinearGradient(0, 128, 0, 128 - h);
    const hue = rnd() < 0.15 ? range(44, 54) : range(72, 96);
    grd.addColorStop(0, `hsl(${hue},38%,14%)`);
    grd.addColorStop(1, `hsl(${hue},${range(36, 50)}%,${range(34, 48)}%)`);
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(x - w, 128);
    g.quadraticCurveTo(x - w + lean * 0.2, 128 - h * 0.6, x + lean, 128 - h);
    g.quadraticCurveTo(x + w + lean * 0.2, 128 - h * 0.6, x + w, 128);
    g.fill();
  }
  return texture(c, 2);
}

function setColor(geo: THREE.BufferGeometry, f: (x: number, y: number, z: number) => [number, number, number]): void {
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) col.set(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

/** 木（高さ 1 に正規化）：枝先の葉のかたまりを板で散らす。法線は樹冠の中心から外向き */
function canopyGeometry(cards: number): THREE.BufferGeometry {
  const lobes: [number, number, number, number][] = [
    [0, 0.68, 0, 0.27],
    [0.17, 0.56, 0.06, 0.2],
    [-0.15, 0.58, 0.1, 0.2],
    [0.02, 0.54, -0.18, 0.2],
    [0.03, 0.84, 0.02, 0.16],
  ];
  const parts: THREE.BufferGeometry[] = [];
  const c0 = new THREE.Vector3(0, 0.6, 0);
  for (let i = 0; i < cards; i++) {
    const [lx, ly, lz, lr] = lobes[i % lobes.length];
    const n = new THREE.Vector3(range(-1, 1), range(-0.6, 1), range(-1, 1)).normalize();
    const pos = new THREE.Vector3(lx, ly, lz).addScaledVector(n, lr * range(0.3, 0.85));
    const s = range(0.23, 0.33) * (cards < 40 ? 1.35 : 1);
    const g = new THREE.PlaneGeometry(s, s);
    g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(range(-1, 1), range(0, 6.28), range(0, 6.28))));
    g.translate(pos.x, pos.y, pos.z);
    const nrm = g.attributes.normal;
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const v = new THREE.Vector3(p.getX(k), p.getY(k), p.getZ(k)).sub(c0).normalize().addScaledVector(n, 0.8).normalize();
      nrm.setXYZ(k, v.x, v.y, v.z);
    }
    parts.push(g);
  }
  const geo = mergeGeometries(parts);
  // 樹冠の内側と下側は暗い
  setColor(geo, (x, y, z) => {
    const k = Math.min(1.1, 0.35 + 0.9 * Math.max(0, y - 0.38) + 0.9 * Math.hypot(x, z));
    return [k, k, k];
  });
  return geo;
}

type Placement = { x: number; z: number; h: number };

/** 木の場所：校庭の外周、家並みのあいだ、奥の林 */
function treePlaces(n: number): Placement[] {
  const out: Placement[] = [];
  for (let i = 0; i < n; i++) {
    const side = rnd() < 0.5 ? -1 : 1;
    const t = i / n;
    if (t < 0.3) out.push({ x: range(-30, 285), z: side * range(82, 97), h: range(6, 10) });
    else if (t < 0.5) out.push({ x: range(-80, 560), z: side * range(110, 175), h: range(6, 11) });
    else if (t < 0.8) out.push({ x: range(-160, 700), z: side * range(195, 330), h: range(9, 16) });
    else out.push({ x: range(560, 760), z: (rnd() < 0.5 ? -1 : 1) * range(14, 260), h: range(8, 15) });
  }
  return out;
}

const SHOW = new THREE.Object3D();

function buildTrees(g: THREE.Group, high: boolean, sway: { value: number }): Placement[] {
  const places = treePlaces(high ? 260 : 130);
  const leaves = new THREE.InstancedMesh(canopyGeometry(high ? 44 : 20), foliageMaterial(leafTexture(), 0.42, sway, '0.006 * position.y'), places.length);
  const trunkGeo = new THREE.CylinderGeometry(0.018, 0.032, 0.6, 6, 1, true);
  trunkGeo.translate(0, 0.3, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x4a3a2b, roughness: 1 }), places.length);
  const col = new THREE.Color();
  places.forEach((p, i) => {
    SHOW.position.set(p.x, 0, p.z);
    SHOW.rotation.set(0, range(0, 6.28), 0);
    SHOW.scale.set(p.h * range(0.85, 1.25), p.h, p.h * range(0.85, 1.25));
    SHOW.updateMatrix();
    leaves.setMatrixAt(i, SHOW.matrix);
    trunks.setMatrixAt(i, SHOW.matrix);
    leaves.setColorAt(i, col.setRGB(range(0.75, 1.25), range(0.85, 1.15), range(0.6, 0.95)));
  });
  g.add(leaves, trunks);
  return places;
}

function buildTufts(g: THREE.Group, high: boolean, sway: { value: number }): void {
  const quad = (a: number): THREE.BufferGeometry => {
    const q = new THREE.PlaneGeometry(1, 0.5);
    q.translate(0, 0.25, 0);
    q.rotateY(a);
    const n = q.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    return q;
  };
  const geo = mergeGeometries([quad(0), quad(Math.PI / 2.4)]);
  setColor(geo, () => [1, 1, 1]);
  const n = high ? 5200 : 1100;
  const m = new THREE.InstancedMesh(geo, foliageMaterial(grassTexture(), 0.35, sway, '0.06 * position.y'), n);
  const col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = range(-20, 288);
    // 土との境目ほど密に
    const z = (rnd() < 0.5 ? -1 : 1) * (grassEdge(x) - 3 + rnd() * rnd() * 34);
    const s = range(0.5, 1.5);
    SHOW.position.set(x, -0.02, z);
    SHOW.rotation.set(0, range(0, 6.28), 0);
    SHOW.scale.set(s, s * range(0.7, 1.3), s);
    SHOW.updateMatrix();
    m.setMatrixAt(i, SHOW.matrix);
    m.setColorAt(i, col.setRGB(range(0.62, 0.95), range(0.55, 0.78), range(0.22, 0.42)));
  }
  g.add(m);
}

// ---------- 家並み ----------

/** 1024×512 の一枚に、正面 4 種・側面 2 種・瓦屋根・集合住宅をまとめる（256px のマス） */
function houseAtlas(): THREE.CanvasTexture {
  const [c, g] = canvas(1024, 512);
  const cell = (cx: number, cy: number, f: () => void): void => {
    g.save();
    g.beginPath();
    g.rect(cx * 256, cy * 256, 256, 256);
    g.clip();
    g.translate(cx * 256, cy * 256);
    f();
    g.restore();
  };
  const wall = (siding: number): void => {
    g.fillStyle = '#e4e0d8';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += siding) {
      g.fillStyle = `rgba(60,55,50,${range(0.1, 0.18)})`;
      g.fillRect(0, y, 256, 1.5);
    }
    // 雨だれと汚れ
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 256;
      const grd = g.createLinearGradient(0, 0, 0, 200);
      grd.addColorStop(0, `rgba(70,62,50,${rnd() * 0.14})`);
      grd.addColorStop(1, 'rgba(70,62,50,0)');
      g.fillStyle = grd;
      g.fillRect(x, 0, range(2, 9), 200);
    }
    const base = g.createLinearGradient(0, 215, 0, 256);
    base.addColorStop(0, 'rgba(60,50,38,0)');
    base.addColorStop(1, 'rgba(60,50,38,0.45)');
    g.fillStyle = base;
    g.fillRect(0, 215, 256, 41);
  };
  const win = (x: number, y: number, w: number, h: number): void => {
    g.fillStyle = 'rgba(40,36,30,0.35)';
    g.fillRect(x - 3, y - 2, w + 6, h + 8);
    g.fillStyle = '#b9bcbd';
    g.fillRect(x - 2, y - 2, w + 4, h + 4);
    const grd = g.createLinearGradient(0, y, 0, y + h);
    grd.addColorStop(0, '#8fa9bd');
    grd.addColorStop(0.45, '#465663');
    grd.addColorStop(1, '#232b31');
    g.fillStyle = grd;
    g.fillRect(x, y, w, h);
    if (rnd() < 0.6) {
      g.fillStyle = 'rgba(214,208,192,0.75)';
      g.fillRect(x, y, w * range(0.2, 0.45), h);
    }
    g.fillStyle = '#8f9495';
    g.fillRect(x + w / 2 - 1, y, 2, h);
  };
  const door = (x: number, w: number): void => {
    g.fillStyle = '#4b3526';
    g.fillRect(x, 170, w, 86);
    g.fillStyle = '#6a4c36';
    g.fillRect(x + 4, 175, w - 8, 78);
    g.fillStyle = 'rgba(30,24,18,0.5)';
    g.fillRect(x - 10, 160, w + 20, 7);
  };
  cell(0, 0, () => { wall(9); win(28, 40, 72, 58); win(152, 40, 72, 58); win(24, 156, 104, 84); door(172, 44); });
  cell(1, 0, () => { wall(256); win(20, 44, 50, 50); win(100, 44, 58, 50); win(188, 44, 48, 50); door(34, 42); win(116, 158, 112, 80); });
  cell(2, 0, () => {
    wall(14);
    // 2 階のベランダ
    win(40, 34, 176, 74);
    g.fillStyle = '#cfcac0';
    g.fillRect(20, 92, 216, 34);
    g.fillStyle = 'rgba(30,26,22,0.35)';
    g.fillRect(20, 126, 216, 12);
    win(28, 160, 90, 80);
    door(168, 46);
  });
  cell(3, 0, () => { wall(7); win(60, 40, 136, 56); win(36, 160, 60, 60); door(116, 46); win(186, 164, 44, 50); });
  cell(0, 1, () => { wall(9); win(96, 48, 46, 46); win(60, 168, 40, 36); g.fillStyle = '#d9dad8'; g.fillRect(176, 214, 44, 34); g.fillStyle = '#55595a'; g.beginPath(); g.arc(192, 231, 12, 0, 7); g.fill(); });
  cell(1, 1, () => { wall(14); win(40, 50, 40, 40); win(160, 50, 52, 44); });
  cell(2, 1, () => {
    // 瓦
    g.fillStyle = '#c4c6c9';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      for (let x = 0; x < 256; x += 16) {
        const v = Math.round(range(150, 205));
        const grd = g.createLinearGradient(x, 0, x + 16, 0);
        grd.addColorStop(0, `rgb(${v * 0.55},${v * 0.56},${v * 0.58})`);
        grd.addColorStop(0.4, `rgb(${v},${v},${v + 3})`);
        grd.addColorStop(1, `rgb(${v * 0.6},${v * 0.6},${v * 0.62})`);
        g.fillStyle = grd;
        g.fillRect(x, y, 16, 16);
      }
      g.fillStyle = 'rgba(15,15,18,0.55)';
      g.fillRect(0, y + 13, 256, 3);
    }
  });
  cell(3, 1, () => {
    // 集合住宅：4 階分のベランダ
    wall(256);
    for (let f = 0; f < 4; f++) {
      for (let i = 0; i < 4; i++) {
        win(8 + i * 63, f * 64 + 8, 50, 40);
      }
      g.fillStyle = '#d8d4ca';
      g.fillRect(0, f * 64 + 36, 256, 20);
      g.fillStyle = 'rgba(25,22,20,0.4)';
      g.fillRect(0, f * 64 + 56, 256, 8);
      g.fillStyle = 'rgba(80,76,70,0.8)';
      for (let i = 1; i < 4; i++) g.fillRect(i * 63 + 1, f * 64, 3, 64);
    }
  });
  return texture(c, 4);
}

class QuadSoup {
  private readonly pos: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];

  /** a→b→c→d は外から見て反時計回り。uv は a=左下, b=右下, c=右上, d=左上 */
  public quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, cx: number, cy: number, tint: THREE.Color): void {
    const e = 3 / 1024;
    const u0 = cx / 4 + e;
    const u1 = (cx + 1) / 4 - e;
    const v0 = 1 - (cy + 1) / 2 + e * 2;
    const v1 = 1 - cy / 2 - e * 2;
    for (const [p, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]] as [THREE.Vector3, number, number][]) {
      this.pos.push(p.x, p.y, p.z);
      this.uv.push(u, v);
      this.col.push(tint.r, tint.g, tint.b);
    }
  }

  public build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}

type House = { x: number; z: number; w: number; d: number; h: number; ry: number };

function addHouse(s: QuadSoup, o: House, flat: boolean): void {
  const M = new THREE.Matrix4().makeRotationY(o.ry).setPosition(o.x, 0, o.z);
  const P = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z).applyMatrix4(M);
  const { w, d, h } = o;
  const X = w / 2;
  const Z = d / 2;
  const walls = [0xffffff, 0xf2e6cf, 0xd9cdb8, 0xcfd6da, 0xe8dcd2, 0xb9a88f];
  const tint = new THREE.Color(walls[Math.floor(rnd() * walls.length)]);
  const front = flat ? 3 : Math.floor(rnd() * 4);
  const fy = flat ? 1 : 0;
  const side = flat ? 1 : Math.floor(rnd() * 2);
  // 正面は +z
  s.quad(P(-X, 0, Z), P(X, 0, Z), P(X, h, Z), P(-X, h, Z), front, fy, tint);
  s.quad(P(X, 0, -Z), P(-X, 0, -Z), P(-X, h, -Z), P(X, h, -Z), side, 1, tint);
  s.quad(P(X, 0, Z), P(X, 0, -Z), P(X, h, -Z), P(X, h, Z), side, 1, tint);
  s.quad(P(-X, 0, -Z), P(-X, 0, Z), P(-X, h, Z), P(-X, h, -Z), side, 1, tint);
  if (flat) {
    s.quad(P(-X, h, Z), P(X, h, Z), P(X, h, -Z), P(-X, h, -Z), 1, 1, new THREE.Color(0x8d8c88));
    return;
  }
  const roofs = [0x4a4d54, 0x3c4048, 0x5a3f34, 0x44546a, 0x6b4a3a, 0x55585c];
  const rt = new THREE.Color(roofs[Math.floor(rnd() * roofs.length)]);
  const rh = d * range(0.24, 0.34);
  const o1 = 0.6; // 軒の出
  const drop = (o1 / Z) * rh;
  // 妻壁
  for (const [a, b] of [[1, -1], [-1, 1]] as const) {
    s.quad(P(a * X, h, a * Z), P(a * X, h, b * Z), P(a * X, h + rh, 0), P(a * X, h + rh, 0), 1, 1, tint);
  }
  for (const k of [1, -1]) {
    s.quad(P(-k * (X + o1), h - drop, k * (Z + o1)), P(k * (X + o1), h - drop, k * (Z + o1)), P(k * (X + o1), h + rh, 0), P(-k * (X + o1), h + rh, 0), 2, 1, rt);
    // 軒裏
    s.quad(P(k * (X + o1), h - drop - 0.05, k * (Z + o1)), P(-k * (X + o1), h - drop - 0.05, k * (Z + o1)), P(-k * (X + o1), h + rh - 0.12, 0), P(k * (X + o1), h + rh - 0.12, 0), 1, 1, new THREE.Color(0x4a443c));
  }
}

function buildTown(g: THREE.Group, high: boolean): House[] {
  const s = new QuadSoup();
  const houses: House[] = [];
  // 校庭と通りの両わきの道（|z| ≈ 103）沿いと、その裏の列
  for (const side of [-1, 1]) {
    for (const [z0, step] of high ? [[116, 15], [140, 21]] as const : [[116, 17]] as const) {
      for (let x = -70; x < 560; x += step * range(0.9, 1.5)) {
        if (rnd() < 0.16) continue;
        const flat = rnd() < 0.09;
        houses.push({
          x,
          z: side * (z0 + range(-2, 3)),
          w: flat ? range(13, 16) : range(7.5, 11),
          d: range(6.5, 8.5),
          h: flat ? 12 : rnd() < 0.75 ? range(5.4, 6.2) : 3.2,
          ry: (side < 0 ? 0 : Math.PI) + range(-0.05, 0.05),
        });
        addHouse(s, houses[houses.length - 1], flat);
      }
    }
  }
  // 通りの突き当たりの奥
  for (let i = 0; i < (high ? 26 : 14); i++) {
    const h = { x: range(500, 640), z: (i % 2 ? 1 : -1) * range(16, 100), w: range(8, 12), d: range(7, 9), h: range(5.2, 6.4), ry: -Math.PI / 2 + range(-0.1, 0.1) };
    houses.push(h);
    addHouse(s, h, false);
  }
  g.add(new THREE.Mesh(s.build(), new THREE.MeshStandardMaterial({ map: houseAtlas(), vertexColors: true, roughness: 0.85 })));
  return houses;
}

/** 太陽の影の範囲外にある物の影：地面にやわらかい暗がりを置く */
function buildSoftShadows(g: THREE.Group, trees: readonly Placement[], houses: readonly House[], sun: THREE.Vector3): void {
  const [c, cg] = canvas(64, 64);
  const grd = cg.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.55, 'rgba(255,255,255,0.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  cg.fillStyle = grd;
  cg.fillRect(0, 0, 64, 64);
  const sx = -sun.x / sun.y;
  const sz = -sun.z / sun.y;
  const pos: number[] = [];
  const uv: number[] = [];
  const add = (x: number, z: number, rx: number, rz: number): void => {
    for (const [u, v] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) {
      pos.push(x + (u * 2 - 1) * rx, 0.03, z + (v * 2 - 1) * rz);
      uv.push(u, v);
    }
  };
  for (const t of trees) add(t.x + sx * t.h * 0.55, t.z + sz * t.h * 0.55, t.h * 0.42, t.h * 0.48);
  for (const h of houses) {
    const along = Math.abs(Math.sin(h.ry)) > 0.5;
    add(h.x + sx * h.h * 0.5, h.z + sz * h.h * 0.5, (along ? h.d : h.w) * 0.72 + h.h * 0.2, (along ? h.w : h.d) * 0.72 + h.h * 0.35);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color: 0x0b1008, map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  );
  m.renderOrder = -5;
  g.add(m);
}

function buildPoles(g: THREE.Group): void {
  const parts: THREE.BufferGeometry[] = [];
  const wire: number[] = [];
  const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, rotX = 0): void => {
    const c = new THREE.CylinderGeometry(r0, r1, h, 8);
    if (rotX) c.rotateX(rotX);
    c.translate(x, y, z);
    parts.push(c);
  };
  for (const side of [-1, 1]) {
    const z = side * 99.6;
    let px: number | null = null;
    for (let x = -60; x <= 560; x += 34) {
      cyl(0.13, 0.19, 10, x, 5, z);
      cyl(0.05, 0.05, 2.2, x, 9.3, z, Math.PI / 2);
      cyl(0.05, 0.05, 1.8, x, 8.3, z, Math.PI / 2);
      if (((x + 60) / 34) % 3 === 1) cyl(0.32, 0.32, 0.9, x, 7.3, z + 0.5);
      if (px !== null) {
        for (const [dz, y] of [[-1, 9.35], [0, 9.35], [1, 9.35], [-0.8, 8.35], [0.8, 8.35]]) {
          for (let k = 0; k < 8; k++) {
            for (const t of [k / 8, (k + 1) / 8]) wire.push(px + (x - px) * t, y - 4 * t * (1 - t) * 0.7, z + dz);
          }
        }
      }
      px = x;
    }
  }
  g.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ color: 0x8e8a82, roughness: 0.9 })));
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  g.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x15171a, transparent: true, opacity: 0.55 })));
}

export class Scenery {
  public readonly group = new THREE.Group();
  private readonly sway = { value: 0 };

  constructor(sunDir: THREE.Vector3, high: boolean) {
    const trees = buildTrees(this.group, high, this.sway);
    buildTufts(this.group, high, this.sway);
    const houses = buildTown(this.group, high);
    buildSoftShadows(this.group, trees, houses, sunDir);
    buildPoles(this.group);
    this.group.traverse((o) => {
      o.matrixAutoUpdate = false;
      o.updateMatrix();
    });
  }

  public update(time: number): void {
    this.sway.value = time;
  }
}

/** 教室の床板 */
export function makeFloorTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(512, 512);
  for (let i = 0; i < 8; i++) {
    let y = -rnd() * 300;
    while (y < 512) {
      const len = range(200, 420);
      g.fillStyle = `hsl(${range(26, 32)},${range(34, 44)}%,${range(34, 44)}%)`;
      g.fillRect(i * 64, y, 63, len - 1);
      for (let k = 0; k < 26; k++) {
        g.strokeStyle = `rgba(50,28,12,${range(0.04, 0.16)})`;
        const x = i * 64 + rnd() * 62;
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + range(-3, 3), y + len * 0.3, x + range(-3, 3), y + len * 0.6, x, y + len - 1);
        g.stroke();
      }
      y += len;
    }
  }
  const t = texture(c, 4);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
