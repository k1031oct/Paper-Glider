import * as THREE from 'three';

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
