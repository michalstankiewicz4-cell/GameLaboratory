// Wspólne dla narzędzi danych laboratorium obrazów (tools/img/build-*.mjs; dawniej w Pythonie — zasada projektu:
// wszystko w JavaScript, przegląd GPT 2026-12-04): zapis PNG z paletą (node:zlib), zmiana rozmiaru (średnia z obszaru,
// dwusześcienna), paleta median cut i przypisanie do najbliższego koloru — bez zewnętrznych bibliotek.
//   pngIndexed(w, h, idx: Uint8Array, palette: [r,g,b,…]) → Buffer
//   resizeBox(gray, w, h, W, H) → Float32Array (średnia z obszaru, ułamkowe pokrycie pikseli — jak filtr BOX)
//   resizeBicubic(rgb, w, h, W, H) → Float32Array RGB (jądro Keysa a = −0,5)
//   medianCut(rgb, n) → [[r,g,b], …]   nearest(rgb, palette) → Uint8Array indeksów
import { deflateSync } from 'node:zlib';

const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]), crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
export function pngIndexed(w, h, idx, palette) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 3; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w + 1)] = 0; for (let x = 0; x < w; x++) raw[y * (w + 1) + 1 + x] = idx[y * w + x]; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('PLTE', Buffer.from(palette)), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

export function resizeBox(src, w, h, W, H) {
  const out = new Float32Array(W * H), sx = w / W, sy = h / H;
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const x0 = X * sx, x1 = x0 + sx, y0 = Y * sy, y1 = y0 + sy; let s = 0, a = 0;
    for (let y = Math.floor(y0); y < Math.ceil(y1); y++) {
      const wy = Math.min(y + 1, y1) - Math.max(y, y0);
      for (let x = Math.floor(x0); x < Math.ceil(x1); x++) { const wx = Math.min(x + 1, x1) - Math.max(x, x0), k = wx * wy; s += src[y * w + x] * k; a += k; }
    }
    out[Y * W + X] = s / a;
  }
  return out;
}

const cub = (t) => { t = Math.abs(t); const a = -0.5; return t <= 1 ? (a + 2) * t ** 3 - (a + 3) * t * t + 1 : t < 2 ? a * t ** 3 - 5 * a * t * t + 8 * a * t - 4 * a : 0; };
export function resizeBicubic(src, w, h, W, H) {
  const out = new Float32Array(W * H * 3), sx = w / W, sy = h / H;
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const fx = (X + 0.5) * sx - 0.5, fy = (Y + 0.5) * sy - 0.5, ix = Math.floor(fx), iy = Math.floor(fy);
    const acc = [0, 0, 0]; let ws = 0;
    for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) {
      const k = cub(fx - (ix + i)) * cub(fy - (iy + j)), x = Math.min(w - 1, Math.max(0, ix + i)), y = Math.min(h - 1, Math.max(0, iy + j));
      for (let c = 0; c < 3; c++) acc[c] += src[(y * w + x) * 3 + c] * k; ws += k;
    }
    for (let c = 0; c < 3; c++) out[(Y * W + X) * 3 + c] = Math.min(255, Math.max(0, acc[c] / ws));
  }
  return out;
}

// paleta median cut: dzieli pudełko o największym zakresie kanału na pół (mediana), aż będzie n pudełek
export function medianCut(rgb, n) {
  const px = []; for (let i = 0; i < rgb.length; i += 3) px.push([rgb[i], rgb[i + 1], rgb[i + 2]]);
  const range = (b) => { const lo = [255, 255, 255], hi = [0, 0, 0]; for (const p of b) for (let c = 0; c < 3; c++) { if (p[c] < lo[c]) lo[c] = p[c]; if (p[c] > hi[c]) hi[c] = p[c]; } const r = hi.map((v, c) => v - lo[c]); const c = r.indexOf(Math.max(...r)); return { c, r: r[c] }; };
  let boxes = [px];
  while (boxes.length < n) {
    let bi = -1, best = -1, bc = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; const { c, r } = range(b); if (r * b.length > best) { best = r * b.length; bi = i; bc = c; } });
    if (bi < 0) break;
    const b = boxes[bi].sort((p, q) => p[bc] - q[bc]), m = b.length >> 1;
    boxes.splice(bi, 1, b.slice(0, m), b.slice(m));
  }
  const pal = boxes.map((b) => { const s = [0, 0, 0]; for (const p of b) for (let c = 0; c < 3; c++) s[c] += p[c]; return s.map((v) => Math.round(v / b.length)); });
  while (pal.length < n) pal.push([0, 0, 0]);
  return pal;
}
export function nearest(rgb, pal) {
  const out = new Uint8Array(rgb.length / 3), cache = new Map();
  for (let i = 0; i < out.length; i++) {
    const r = Math.round(rgb[i * 3]), g = Math.round(rgb[i * 3 + 1]), b = Math.round(rgb[i * 3 + 2]), key = (r << 16) | (g << 8) | b;
    let k = cache.get(key);
    if (k === undefined) { let d = Infinity; pal.forEach((p, j) => { const e = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2; if (e < d) { d = e; k = j; } }); cache.set(key, k); }
    out[i] = k;
  }
  return out;
}
