/**
 * 小さな GIF89a エンコーダ（外部ライブラリなし）。
 * 固定パレット（R6×G7×B6 = 252 色）＋ 4×4 の順序ディザ、LZW 圧縮、無限ループ。
 */
const LEVELS_R = 6;
const LEVELS_G = 7;
const LEVELS_B = 6;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

class ByteWriter {
  private buf = new Uint8Array(1 << 16);
  public length = 0;
  private ensure(n: number): void {
    if (this.length + n <= this.buf.length) return;
    let cap = this.buf.length * 2;
    while (cap < this.length + n) cap *= 2;
    const next = new Uint8Array(cap);
    next.set(this.buf.subarray(0, this.length));
    this.buf = next;
  }
  public byte(b: number): void {
    this.ensure(1);
    this.buf[this.length++] = b & 0xff;
  }
  public word(w: number): void {
    this.byte(w);
    this.byte(w >> 8);
  }
  public bytes(arr: ArrayLike<number>): void {
    this.ensure(arr.length);
    for (let i = 0; i < arr.length; i++) this.buf[this.length++] = arr[i];
  }
  public result(): Uint8Array {
    return this.buf.slice(0, this.length);
  }
}

export class GifEncoder {
  private readonly out = new ByteWriter();
  private readonly indices: Uint8Array;
  public frameCount = 0;

  constructor(public readonly width: number, public readonly height: number, private readonly delayCs = 10) {
    this.indices = new Uint8Array(width * height);
    const o = this.out;
    o.bytes([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]); // GIF89a
    o.word(width);
    o.word(height);
    o.byte(0xf7); // グローバルカラーテーブルあり、256 色
    o.byte(0);
    o.byte(0);
    for (let i = 0; i < 256; i++) {
      if (i < LEVELS_R * LEVELS_G * LEVELS_B) {
        const r = Math.floor(i / (LEVELS_G * LEVELS_B));
        const g = Math.floor(i / LEVELS_B) % LEVELS_G;
        const b = i % LEVELS_B;
        o.bytes([Math.round((r * 255) / (LEVELS_R - 1)), Math.round((g * 255) / (LEVELS_G - 1)), Math.round((b * 255) / (LEVELS_B - 1))]);
      } else {
        o.bytes([0, 0, 0]);
      }
    }
    // NETSCAPE2.0：無限ループ
    o.bytes([0x21, 0xff, 0x0b]);
    o.bytes(Array.from('NETSCAPE2.0', (c) => c.charCodeAt(0)));
    o.bytes([0x03, 0x01, 0x00, 0x00, 0x00]);
  }

  /** RGBA（width×height）を 1 コマ追加 */
  public addFrame(rgba: Uint8ClampedArray): void {
    const { width: w, height: h } = this;
    const idx = this.indices;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = (y * w + x) * 4;
        const d = BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5;
        const q = (v: number, levels: number): number => Math.max(0, Math.min(levels - 1, Math.round((v / 255) * (levels - 1) + d)));
        idx[y * w + x] = q(rgba[p], LEVELS_R) * LEVELS_G * LEVELS_B + q(rgba[p + 1], LEVELS_G) * LEVELS_B + q(rgba[p + 2], LEVELS_B);
      }
    }
    const o = this.out;
    o.bytes([0x21, 0xf9, 0x04, 0x00]);
    o.word(this.delayCs);
    o.bytes([0x00, 0x00]);
    o.byte(0x2c);
    o.word(0);
    o.word(0);
    o.word(w);
    o.word(h);
    o.byte(0);
    this.lzw(idx);
    this.frameCount++;
  }

  public finish(): Uint8Array {
    this.out.byte(0x3b);
    return this.out.result();
  }

  private lzw(pixels: Uint8Array): void {
    const minCode = 8;
    const clear = 1 << minCode;
    const eoi = clear + 1;
    const o = this.out;
    o.byte(minCode);
    const block: number[] = [];
    let cur = 0;
    let bits = 0;
    let codeSize = minCode + 1;
    const flushBlock = (): void => {
      if (!block.length) return;
      o.byte(block.length);
      o.bytes(block);
      block.length = 0;
    };
    const emit = (code: number): void => {
      cur |= code << bits;
      bits += codeSize;
      while (bits >= 8) {
        block.push(cur & 0xff);
        if (block.length === 255) flushBlock();
        cur >>>= 8;
        bits -= 8;
      }
    };
    let dict = new Map<number, number>();
    let next = eoi + 1;
    emit(clear);
    let prefix = pixels[0];
    for (let i = 1; i < pixels.length; i++) {
      const k = pixels[i];
      const key = prefix * 256 + k;
      const found = dict.get(key);
      if (found !== undefined) {
        prefix = found;
        continue;
      }
      emit(prefix);
      if (next < 4096) {
        dict.set(key, next++);
        if (next > 1 << codeSize && codeSize < 12) codeSize++;
      } else {
        emit(clear);
        dict = new Map();
        next = eoi + 1;
        codeSize = minCode + 1;
      }
      prefix = k;
    }
    emit(prefix);
    emit(eoi);
    if (bits > 0) block.push(cur & 0xff);
    flushBlock();
    o.byte(0);
  }
}
