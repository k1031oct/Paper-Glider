import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const webDistDir = path.join(rootDir, 'dist', 'web');
const winDistDir = path.join(rootDir, 'dist', 'win-64');
const desktopDir = path.join(rootDir, 'desktop');
const publishTempDir = path.join(desktopDir, 'publish_out');

/**
 * CRC32 計算テーブルと関数（PNG-in-ICO 生成用）
 */
const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodeRgbaToPng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // Filter type 0 (None)
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', Buffer.alloc(0))
  ]);
}

/**
 * プロシージャルに PAPER GLIDER 用 64x64 アプリアイコン (.ico) を生成する
 * 黒板グリーンの角丸に白い紙飛行機（三角形2枚）
 */
function generateAppIcon(icoPath) {
  const size = 64;
  const rgba = Buffer.alloc(size * size * 4);
  const inTri = (px, py, a, b, c) => {
    const s = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
    const P = [px, py];
    const d1 = s(P, a, b), d2 = s(P, b, c), d3 = s(P, c, a);
    const neg = d1 < 0 || d2 < 0 || d3 < 0;
    const pos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(neg && pos);
  };
  const nose = [54, 12], tail = [10, 30], fold = [26, 36], keel = [28, 52];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = (x - 31.5) / 30;
      const ny = (y - 31.5) / 30;
      const rx = Math.max(0, Math.abs(nx) - 0.72);
      const ry = Math.max(0, Math.abs(ny) - 0.72);
      const cornerDist = Math.hypot(rx, ry);
      if (cornerDist > 0.28) {
        rgba[idx + 3] = 0;
        continue;
      }
      let r = Math.round(27 + (1 - ny) * 8);
      let g = Math.round(42 + (1 - ny) * 10);
      let b = Math.round(36 + (1 - ny) * 8);
      // 上昇気流のチョーク線
      if (Math.abs(y - (44 - Math.sin(x * 0.25) * 2)) < 0.8 && x > 6 && x < 30) {
        r = 160; g = 190; b = 175;
      }
      if (inTri(x + 0.5, y + 0.5, nose, tail, fold)) {
        r = 250; g = 248; b = 240;
      } else if (inTri(x + 0.5, y + 0.5, nose, fold, keel)) {
        r = 205; g = 210; b = 214;
      }
      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = cornerDist > 0.24 ? Math.round(((0.28 - cornerDist) / 0.04) * 255) : 255;
    }
  }
  const pngBuf = encodeRgbaToPng(size, size, rgba);
  const icoHeader = Buffer.alloc(22);
  icoHeader.writeUInt16LE(0, 0);
  icoHeader.writeUInt16LE(1, 2);
  icoHeader.writeUInt16LE(1, 4);
  icoHeader[6] = size;
  icoHeader[7] = size;
  icoHeader[8] = 0;
  icoHeader[9] = 0;
  icoHeader.writeUInt16LE(1, 10);
  icoHeader.writeUInt16LE(32, 12);
  icoHeader.writeUInt32LE(pngBuf.length, 14);
  icoHeader.writeUInt32LE(22, 18);
  fs.writeFileSync(icoPath, Buffer.concat([icoHeader, pngBuf]));
}
/**
 * node_modules 内の本番依存パッケージとデスクトップラッパーのOSSライセンスを自動抽出して LICENSE.txt を生成する
 */
function generateLicenseFile() {
  const pkgJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const runtimeDeps = Object.keys(pkgJson.dependencies ?? {});
  const sections = [];

  sections.push(
    [
      '================================================================================',
      'PAPER GLIDER - THIRD-PARTY OPEN SOURCE SOFTWARE NOTICES & LICENSES',
      '================================================================================',
      'This product includes the following open-source software components.',
      ''
    ].join('\n')
  );

  for (const depName of runtimeDeps) {
    const depDir = path.join(rootDir, 'node_modules', depName);
    if (!fs.existsSync(depDir)) continue;
    const depPkg = JSON.parse(fs.readFileSync(path.join(depDir, 'package.json'), 'utf8'));
    const licenseFiles = fs
      .readdirSync(depDir)
      .filter((f) => /^(license|licence|copying)/i.test(f));

    let licenseBody = `License: ${depPkg.license ?? 'MIT'}`;
    if (licenseFiles.length > 0) {
      licenseBody = fs.readFileSync(path.join(depDir, licenseFiles[0]), 'utf8').trim();
    }

    sections.push(
      [
        '--------------------------------------------------------------------------------',
        `Package: ${depPkg.name} (${depPkg.version})`,
        `Repository: ${typeof depPkg.repository === 'string' ? depPkg.repository : (depPkg.repository?.url ?? '')}`,
        '--------------------------------------------------------------------------------',
        licenseBody,
        ''
      ].join('\n')
    );
  }

  // .NET Runtime & Microsoft.Web.WebView2 SDK ライセンス表記を追加
  sections.push(
    [
      '--------------------------------------------------------------------------------',
      'Package: Microsoft.NETCore.App / System.Windows.Forms (.NET Runtime)',
      'License: MIT License',
      '--------------------------------------------------------------------------------',
      'Copyright (c) .NET Foundation and Contributors',
      'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software.',
      '',
      '--------------------------------------------------------------------------------',
      'Package: Microsoft.Web.WebView2 (1.0.2903.40)',
      'License: BSD-style Redistribution License',
      '--------------------------------------------------------------------------------',
      'Copyright (C) Microsoft Corporation. All rights reserved.',
      'Redistribution and use in binary forms, with or without modification, are permitted provided that the copyright notice and disclaimer are retained.',
      ''
    ].join('\n')
  );

  const fullText = sections.join('\n');
  fs.writeFileSync(path.join(rootDir, 'LICENSE.txt'), fullText, 'utf8');
  fs.mkdirSync(winDistDir, { recursive: true });
  fs.writeFileSync(path.join(winDistDir, 'LICENSE.txt'), fullText, 'utf8');
}

/**
 * Vite の出力 (dist/web) を単一のインライン bundle.html に結合する（JS と CSS をインライン化）
 */
function buildSingleBundleHtml() {
  const indexPath = path.join(webDistDir, 'index.html');
  let html = fs.readFileSync(indexPath, 'utf8');
  html = html.replace(/<script\s+[^>]*src=["']([^"']+\.js)["'][^>]*><\/script>/gi, (_m, relSrc) => {
    const jsCode = fs.readFileSync(path.join(webDistDir, relSrc.replace(/^\.\//, '')), 'utf8');
    const safeJs = jsCode.replace(/<\/script>/gi, '<\\/script>');
    return `<script type="module">\n${safeJs}\n</script>`;
  });
  html = html.replace(/<link\s+[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+\.css)["'][^>]*>/gi, (_m, relHref) => {
    const css = fs.readFileSync(path.join(webDistDir, relHref.replace(/^\.\//, '')), 'utf8');
    return `<style>\n${css}\n</style>`;
  });
  html = html.replace(/<link\s+[^>]*rel=["']modulepreload["'][^>]*>/gi, '');
  if (/src=["']\.\/assets\//.test(html)) throw new Error('bundle.html still references external assets');
  fs.writeFileSync(path.join(desktopDir, 'bundle.html'), html, 'utf8');
}

function main() {
  const version = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8')).version;
  const bundleOnly = process.argv.includes('--bundle-only');

  console.log('[1/4] Building web bundle (typecheck + vite)...');
  execSync('npm run build', { cwd: rootDir, stdio: 'inherit' });

  console.log('[2/4] Generating inline bundle.html & procedural app.ico...');
  buildSingleBundleHtml();
  generateAppIcon(path.join(desktopDir, 'app.ico'));
  if (bundleOnly) {
    console.log(` -> ${path.join(desktopDir, 'bundle.html')} (bundle-only mode, skipping dotnet)`);
    return;
  }

  console.log('[3/4] Publishing standalone Windows x64 executable (.exe)...');
  fs.rmSync(publishTempDir, { recursive: true, force: true });
  fs.rmSync(winDistDir, { recursive: true, force: true });
  fs.mkdirSync(winDistDir, { recursive: true });
  execSync(
    `dotnet publish "${path.join(desktopDir, 'PaperGlider.csproj')}" -c Release -r win-x64 --self-contained true -p:Version=${version} -o "${publishTempDir}"`,
    { cwd: rootDir, stdio: 'inherit' }
  );
  for (const entry of fs.readdirSync(publishTempDir)) {
    if (entry.endsWith('.pdb') || entry.endsWith('.xml')) continue;
    fs.copyFileSync(path.join(publishTempDir, entry), path.join(winDistDir, entry));
  }
  fs.rmSync(publishTempDir, { recursive: true, force: true });

  console.log('[4/4] Extracting OSS licenses to LICENSE.txt...');
  generateLicenseFile();

  const exePath = path.join(winDistDir, 'PaperGlider.exe');
  const sizeMb = (fs.statSync(exePath).size / (1024 * 1024)).toFixed(2);
  console.log(`\nSUCCESS! PAPER GLIDER ${version}`);
  console.log(` -> Windows Executable: ${exePath} (${sizeMb} MB)`);
  console.log(` -> Web build:          ${webDistDir}`);
}

main();
