// Tiny pixel-painting helpers for the art generator.
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

export const OUT = path.resolve('public/assets');

export function rgba(c) {
  if (c === null || c === undefined) return [0, 0, 0, 0];
  if (Array.isArray(c)) return c;
  const s = c.replace('#', '');
  const n = parseInt(s.slice(0, 6), 16);
  const a = s.length === 8 ? parseInt(s.slice(6, 8), 16) : 255;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
}

export class Img {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8Array(w * h * 4); }
  px(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const [r, g, b, a] = rgba(c);
    const i = (y * this.w + x) * 4;
    this.d[i] = r; this.d[i + 1] = g; this.d[i + 2] = b; this.d[i + 3] = a;
  }
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return [0, 0, 0, 0];
    const i = (y * this.w + x) * 4;
    return [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]];
  }
  opaque(x, y) { return this.get(x, y)[3] > 0; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); }
  /** rows: array of strings; pal: char -> color. Unknown chars and '.' are skipped. */
  grid(x, y, rows, pal) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (pal[ch] !== undefined && pal[ch] !== null) this.px(x + i, y + j, pal[ch]); }));
  }
  /** Draw a 1px outline around opaque pixels. */
  outline(c) {
    const pts = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.opaque(x, y)) continue;
      if (this.opaque(x - 1, y) || this.opaque(x + 1, y) || this.opaque(x, y - 1) || this.opaque(x, y + 1)) pts.push([x, y]);
    }
    pts.forEach(([x, y]) => this.px(x, y, c));
  }
  blit(src, dx, dy) {
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const c = src.get(x, y); if (c[3]) this.px(dx + x, dy + y, c); }
  }
  save(name) {
    const png = new PNG({ width: this.w, height: this.h });
    png.data = Buffer.from(this.d);
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, name), PNG.sync.write(png));
  }
}

/** Deterministic random so the art is identical on every run. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
/** Ordered dither: true if this pixel should take the "next" color at blend t (0..1). */
export const dither = (x, y, t) => (BAYER[y & 3][x & 3] + 0.5) / 16 < t;
