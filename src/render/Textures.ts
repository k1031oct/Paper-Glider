import * as THREE from 'three';

/** 校庭の地面：土色＋チョークのトラック・10m ごとの距離線（文字なし、太線は 50m ごと） */
export function makeGroundTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  // 範囲：x 0..400m → 0..W、z -100..100m → H..0
  const X = (x: number): number => (x / 400) * W;
  const Z = (z: number): number => ((100 - z) / 200) * H;
  g.fillStyle = '#b89a72';
  g.fillRect(0, 0, W, H);
  // 土のムラ
  for (let i = 0; i < 9000; i++) {
    const a = Math.random() * 0.08;
    g.fillStyle = Math.random() < 0.5 ? `rgba(90,70,45,${a})` : `rgba(255,240,210,${a})`;
    const r = 1 + Math.random() * 6;
    g.fillRect(Math.random() * W, Math.random() * H, r, r);
  }
  g.strokeStyle = 'rgba(250,248,240,0.85)';
  g.lineCap = 'round';
  // トラック（楕円）
  g.lineWidth = 5;
  g.beginPath();
  g.ellipse(X(80), Z(-10), X(45), (36 / 200) * H, 0, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(X(80), Z(-10), X(39), (30 / 200) * H, 0, 0, Math.PI * 2);
  g.stroke();
  // 距離線
  for (let x = 10; x < 400; x += 10) {
    const major = x % 50 === 0;
    g.lineWidth = major ? 6 : 2;
    g.strokeStyle = major ? 'rgba(242,183,5,0.85)' : 'rgba(250,248,240,0.45)';
    g.beginPath();
    g.moveTo(X(x), Z(major ? 40 : 12));
    g.lineTo(X(x), Z(major ? -40 : -12));
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 校舎の壁：窓の並び */
export function makeFacadeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d9d2c3';
  g.fillRect(0, 0, 512, 256);
  for (let floor = 0; floor < 3; floor++) {
    for (let i = 0; i < 8; i++) {
      const x = 12 + i * 62;
      const y = 22 + floor * 80;
      g.fillStyle = '#5f7f8c';
      g.fillRect(x, y, 48, 44);
      g.strokeStyle = '#efe9dc';
      g.lineWidth = 3;
      g.strokeRect(x, y, 48, 44);
      g.beginPath();
      g.moveTo(x + 24, y);
      g.lineTo(x + 24, y + 44);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/** 空：午後の空（上は青、地平線は生成り色） */
export function makeSkyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, '#6f9fc8');
  grd.addColorStop(0.55, '#b7d0dd');
  grd.addColorStop(1, '#efe3cf');
  g.fillStyle = grd;
  g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 紙の質感（うっすら繊維） */
export function makePaperTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fbfaf5';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 400; i++) {
    g.strokeStyle = `rgba(120,110,90,${Math.random() * 0.06})`;
    g.beginPath();
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    g.moveTo(x, y);
    g.lineTo(x + (Math.random() - 0.5) * 10, y + (Math.random() - 0.5) * 3);
    g.stroke();
  }
  // 罫線（ノートの紙）
  g.strokeStyle = 'rgba(76,150,200,0.25)';
  for (let y = 8; y < 128; y += 16) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(128, y);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** 丸い粒（チョーク粉・煙） */
export function makeDotTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.5, 'rgba(255,255,255,0.6)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
