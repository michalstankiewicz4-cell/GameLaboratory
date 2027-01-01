// SkinKit: mapy powierzchni z opisu — skóra, sierść, pióra, łuski (liczby, bez Three.js)
import { mulberry32nz as rng } from '../../../core/rng.js';
import { clamp, normalize } from './defs.js';

/* ---------------- szumy i komórki zawinięte (okres 1 w u i v) ---------------- */
function pnoise(seed, P) {
  const r = rng(seed), g = new Float32Array(P * P); for (let i = 0; i < g.length; i++) g[i] = r();
  return (u, v) => {
    const x = u * P, y = v * P, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const i0 = ((xi % P) + P) % P, i1 = (i0 + 1) % P, j0 = ((yi % P) + P) % P, j1 = (j0 + 1) % P;
    const a = g[j0 * P + i0] + (g[j0 * P + i1] - g[j0 * P + i0]) * sx, b = g[j1 * P + i0] + (g[j1 * P + i1] - g[j1 * P + i0]) * sx;
    return a + (b - a) * sy;
  };
}
function fbm(seed, P, oct = 4) {
  const ns = Array.from({ length: oct }, (_, i) => pnoise(seed + i * 97, Math.max(1, P) << i));
  return (u, v) => { let s = 0, a = 0.5, n = 0; for (const f of ns) { s += f(u, v) * a; n += a; a *= 0.5; } return s / n; };
}
// komórki Woronoja na siatce G × G: d1, d2 — odległości (w komórkach) do dwóch najbliższych punktów, id — liczba komórki
function cells(seed, G) {
  const r = rng(seed), pts = new Float32Array(G * G * 2), ids = new Float32Array(G * G);
  for (let k = 0; k < G * G; k++) { pts[k * 2] = r(); pts[k * 2 + 1] = r(); ids[k] = r(); }
  const out = { d1: 0, d2: 0, id: 0, dx: 0, dy: 0 };
  return (u, v) => {
    const x = u * G, y = v * G, xi = Math.floor(x), yi = Math.floor(y);
    let d1 = 9, d2 = 9, k1 = 0, dx1 = 0, dy1 = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const cx = xi + di, cy = yi + dj, ci = ((cx % G) + G) % G, cj = ((cy % G) + G) % G, k = cj * G + ci;
      const ex = cx + pts[k * 2] - x, ey = cy + pts[k * 2 + 1] - y, d = Math.hypot(ex, ey);
      if (d < d1) { d2 = d1; d1 = d; k1 = k; dx1 = ex; dy1 = ey; } else if (d < d2) d2 = d;
    }
    out.d1 = d1; out.d2 = d2; out.id = ids[k1]; out.dx = dx1; out.dy = dy1; return out;
  };
}
const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const wrap01 = (x) => x - Math.floor(x);
const wrapS = (x) => x - Math.round(x);   // −0,5…0,5
// liczba powtórzeń wzoru w kafelku: całkowita (bez szwów), co najmniej 1
const reps = (tile, size) => Math.max(1, Math.round(tile / size));

/* ---------------- generator ---------------- */
export const MAX_RES = 2048;   // mapy powierzchni: bok najwyżej 2048 px (kilka tablic res² naraz)
export function generate(def0, res = 512) {
  res = Math.round(+res); if (!(res >= 16 && res <= MAX_RES)) throw new Error(`SkinKit: res must be 16–${MAX_RES} px`);
  const d = normalize(def0), N = res * res;
  const albedo = new Uint8Array(N * 4), H = new Float32Array(N), R = new Float32Array(N), M = new Float32Array(N);
  const put = (i, c) => { albedo[i * 4] = clamp(c[0]) * 255; albedo[i * 4 + 1] = clamp(c[1]) * 255; albedo[i * 4 + 2] = clamp(c[2]) * 255; albedo[i * 4 + 3] = 255; };
  const out = { res, def: d, albedo, height: H, rough: R, metal: M };
  GEN[d.kind](d, res, put, H, R, M, out);
  return out;
}
const GEN = {
  // skóra: pory (drobne dołki), zmarszczki (bruzdy w jedną stronę, zawinięte), nierówności; barwa z nakrapianiem,
  // rumieńcem i piegami; połysk sebum w plamach
  skin(d, res, put, H, R) {
    const S = d.seed * 131, c0 = hex(d.color), c2 = hex(d.color2), red = [0.78, 0.3, 0.3];
    const poreG = reps(d.tile, 0.0009), poreC = cells(S + 1, Math.min(poreG, 220));
    const frkC = cells(S + 2, reps(d.tile, 0.004)), mott = fbm(S + 3, reps(d.tile, 0.02), 4), blushN = fbm(S + 4, reps(d.tile, 0.06), 3);
    const oilN = fbm(S + 5, reps(d.tile, 0.05), 3), lumps = fbm(S + 6, reps(d.tile, 0.03), 4);
    const wrK = reps(d.tile, 0.006), warp = fbm(S + 7, reps(d.tile, 0.04), 3), breakN = fbm(S + 8, reps(d.tile, 0.025), 3);
    for (let y = 0, i = 0; y < res; y++) for (let x = 0; x < res; x++, i++) {
      const u = (x + 0.5) / res, v = (y + 0.5) / res;
      const p = poreC(u, v), pore = d.pores * Math.max(0, 1 - p.d1 / 0.22) ** 2;
      // zmarszczki: krótkie bruzdy, tylko tam, gdzie szum je przepuszcza (u człowieka — drobna siateczka, u słonia — wszędzie)
      const wr = d.wrinkles * Math.max(0, Math.abs(Math.sin(Math.PI * (v * wrK + warp(u, v) * 3))) ** 14) * clamp((breakN(u, v) - 0.62 + 0.3 * d.wrinkles) * 4);
      H[i] = 0.5 + (lumps(u, v) - 0.5) * 0.5 - pore * 0.45 - wr * (0.4 + 0.5 * d.wrinkles);
      let c = c0.map((ch) => ch * (0.94 + (mott(u, v) - 0.5) * 0.18));
      c = mix3(c, red, d.blush * clamp((blushN(u, v) - 0.45) * 2.5) * 0.35);
      const f = frkC(u, v); if (f.id < d.freckles * 0.6 && f.d1 < 0.28 + f.id * 0.2) c = mix3(c, c2, 0.45 * (1 - f.d1 / 0.48));
      c = c.map((ch) => ch * (1 - pore * 0.12 - wr * 0.25));
      put(i, c);
      R[i] = clamp(d.roughness + 0.12 * pore + 0.1 * wr - d.oil * 0.3 * clamp((oilN(u, v) - 0.4) * 3), 0.08, 1);
    }
  },
  // sierść: wzór sierści na podszerstku i na włosach; mapa włosów osobno (strand: R — długość włosa 0…1, G — odcień)
  fur(d, res, put, H, R, M, out) {
    const S = d.seed * 137, c0 = hex(d.color), c2 = hex(d.color2);
    const P = reps(d.tile, d.patternScale), warp = fbm(S + 1, Math.max(1, Math.round(P / 2)), 3), breaks = fbm(S + 2, P * 2, 3);
    const spots = cells(S + 3, P), patch = fbm(S + 4, Math.max(1, Math.round(P / 2)), 4), shade = fbm(S + 5, P * 3, 3);
    const cd = Math.max(0.05, 1 - d.undercoat);
    for (let y = 0, i = 0; y < res; y++) for (let x = 0; x < res; x++, i++) {
      const u = (x + 0.5) / res, v = (y + 0.5) / res;
      let t = 0;   // udział barwy wzoru
      if (d.furPattern === 'stripes') { const s = Math.abs(Math.sin(Math.PI * (u * P + (warp(u, v) - 0.5) * 2.4))); t = clamp((s - 0.86) * 12) * clamp((breaks(u, v) - 0.3) * 4); }
      else if (d.furPattern === 'spots') { const c = spots(u, v); t = clamp((0.3 + c.id * 0.1 - c.d1) * 14); }
      else if (d.furPattern === 'rosettes') { const c = spots(u, v), ang = Math.atan2(c.dy, c.dx), ring = Math.abs(c.d1 - 0.27) < 0.075 && Math.sin(ang * 3 + c.id * 20) > -0.55; t = ring ? 1 : 0; if (!ring && c.d1 < 0.22) t = 0.18; }
      else if (d.furPattern === 'patches') t = clamp((patch(u, v) - 0.56) * 5) * 0.75;
      let c = mix3(c0, c2, t); c = c.map((ch) => ch * (0.9 + (shade(u, v) - 0.5) * 0.25));
      put(i, c); H[i] = 0.5; R[i] = d.roughness;
    }
    // włosy: 256 × 256 na powtórzenie mapy włosów; puste miejsca między kępkami
    const SR = 256, st = new Uint8Array(SR * SR * 4), r = rng(S + 9), tufts = cells(S + 10, 24);
    for (let y = 0, i = 0; y < SR; y++) for (let x = 0; x < SR; x++, i++) {
      const tf = tufts((x + 0.5) / SR, (y + 0.5) / SR), clump = 1 - clamp(tf.d1 / 0.7) * 0.35;
      const len = r() < 0.85 ? (0.45 + 0.55 * r()) * clump : 0;
      st[i * 4] = len * 255; st[i * 4 + 1] = r() * 255; st[i * 4 + 2] = clamp(tf.d1 / 0.7) * 255; st[i * 4 + 3] = 255;
    }
    out.strand = { res: SR, data: st };
    out.underColor = cd;
  },
  // pióra: rzędy dachówkowo, w każdym punkcie wygrywa pióro, którego koniuszek tu leży (największe a — położenie
  // wzdłuż pióra od nasady 0 do koniuszka 1); wysokość rośnie ku koniuszkowi, więc na brzegu koniuszka jest uskok
  feathers(d, res, put, H, R, M) {
    const S = d.seed * 139, c0 = hex(d.color), c2 = hex(d.color2), core = [0.05, 0.1, 0.38], gold = [0.78, 0.6, 0.24];
    const rows = reps(d.tile, d.size * 0.42), per = reps(d.tile, d.size * 0.5), Lv = 1.0 / rows / 0.42, Wu = 1.15 / per;
    const r = rng(S + 1), N = res * res, Z = new Float32Array(N).fill(-1), A = new Float32Array(N), B = new Float32Array(N), F = new Int32Array(N);
    const fj = [];
    for (let j = 0; j < rows; j++) for (let k = 0; k < per; k++) {
      const f = { u0: (k + (j % 2) * 0.5 + (r() - 0.5) * 0.15) / per, v0: (j + (r() - 0.5) * 0.12) / rows, L: Lv * (0.9 + r() * 0.2), W: Wu * (0.9 + r() * 0.2), tilt: (r() - 0.5) * 0.3, jit: r() };
      fj.push(f);
      const x0 = Math.floor((f.u0 - f.W / 2) * res), x1 = Math.ceil((f.u0 + f.W / 2 + f.L * 0.15) * res), y0 = Math.floor(f.v0 * res), y1 = Math.ceil((f.v0 + f.L) * res);
      for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
        const px = ((xx % res) + res) % res, py = ((yy % res) + res) % res, i = py * res + px;
        const a = wrap01((py + 0.5) / res - f.v0) / f.L; if (a > 1) continue;
        const b = (wrapS((px + 0.5) / res - f.u0) - f.tilt * a * f.W) / (f.W / 2);
        const w = Math.sin(Math.PI * Math.min(1, Math.pow(a, 0.75))) ** 0.55;
        if (Math.abs(b) > w || a <= Z[i]) continue;
        Z[i] = a; A[i] = a; B[i] = b / Math.max(0.05, w); F[i] = fj.length - 1;
      }
    }
    for (let i = 0; i < N; i++) {
      if (Z[i] < 0) { H[i] = 0; put(i, c0.map((x) => x * 0.25)); R[i] = 1; continue; }
      const a = A[i], b = B[i], f = fj[F[i]], ab = Math.abs(b);
      const rachis = Math.exp(-((b / 0.07) ** 2)), barb = 0.5 + 0.5 * Math.sin((a * 26 + ab * 9) * Math.PI * 2);
      H[i] = 0.15 + 0.6 * a + 0.05 * rachis + 0.025 * barb - 0.18 * ab ** 4;
      let c = mix3(c0, c0.map((x) => Math.min(1, x * 1.25)), a * 0.6);
      if (d.featherPattern === 'bars') { if (Math.sin((a * 3 + f.jit) * Math.PI * 2 + b * 0.8) > 0.55) c = mix3(c, c2, 0.8); }
      else if (d.featherPattern === 'edged') { if (a > 0.82 || ab > 0.86) c = mix3(c, c2, 0.8); }
      else if (d.featherPattern === 'spots') { const sa = wrap01(a * 4 + f.jit), sb = wrap01(b * 1.5 + 0.25); if ((sa - 0.5) ** 2 + (sb - 0.5) ** 2 < 0.05) c = mix3(c, c2, 0.9); }
      else if (d.featherPattern === 'eye') {
        const e = Math.hypot((a - 0.78) / 0.15, b / 0.62);
        c = e < 0.38 ? core : e < 0.62 ? c2 : e < 0.86 ? gold : c;
      }
      c = mix3(c, [0.92, 0.9, 0.85], rachis * 0.45);
      c = c.map((x) => x * (0.86 + 0.18 * barb) * (0.75 + 0.25 * a) * (0.9 + 0.2 * f.jit));   // każde pióro trochę inne
      put(i, c); R[i] = clamp(d.roughness - 0.08 * a + 0.1 * (1 - barb), 0.1, 1);
    }
  },
  // łuski: jak pióra (wygrywa łuska, której koniec tu leży); kształt z rodzaju, kil wzdłuż środka; barwa wzoru liczona
  // w środku łuski — jedna łuska, jedna barwa; między łuskami ciemniejsza skóra
  scales(d, res, put, H, R, M) {
    const S = d.seed * 149, c0 = hex(d.color), c2 = hex(d.color2), T = d.scaleType;
    const ov = T === 'fish' ? 0.5 : T === 'dragon' ? 0.42 : 0.82;   // krok rzędu względem długości łuski
    const wf = T === 'fish' ? 0.95 : T === 'dragon' ? 0.8 : 0.62;     // szerokość względem długości
    const rows = reps(d.tile, d.size * ov), per = reps(d.tile, d.size * wf), Lv = 1.0 / rows / ov, Wu = (T === 'reptile' ? 1.04 : 1.12) / per;
    const r = rng(S + 1), N = res * res, Z = new Float32Array(N).fill(-1), A = new Float32Array(N), B = new Float32Array(N), K = new Int32Array(N);
    const P = reps(d.tile, d.size * 6), blot = cells(S + 2, Math.max(2, Math.round(P / 2))), shade = fbm(S + 3, P, 3);
    const list = [];
    const shape = (a) => (T === 'fish' ? Math.sqrt(Math.max(0, 1 - (2 * a - 1) ** 2)) : T === 'dragon' ? (a < 0.55 ? Math.sqrt(a / 0.55) : Math.max(0, (1 - a) / 0.45)) ** 0.8 : 1 - Math.abs(2 * a - 1) * 0.55);
    for (let j = 0; j < rows; j++) for (let k = 0; k < per; k++) {
      const s = { u0: (k + (j % 2) * 0.5 + (r() - 0.5) * 0.06) / per, v0: (j + (r() - 0.5) * 0.06) / rows, L: Lv * (0.95 + r() * 0.1), W: Wu * (0.95 + r() * 0.1), jit: r() };
      // barwa łuski: wzór w jej środku
      const cu = s.u0, cv = wrap01(s.v0 + s.L * 0.6);
      let t = 0;
      if (d.scalePattern === 'bands') t = Math.sin(Math.PI * 2 * cv * Math.max(1, Math.round(P / 3))) > 0.4 ? 1 : 0;
      else if (d.scalePattern === 'blotches') { const c = blot(cu, cv); t = c.d1 < 0.32 ? 1 : c.d1 < 0.4 ? -1 : 0; }
      else if (d.scalePattern === 'diamonds') { const q = Math.max(1, Math.round(P / 2)), du = Math.abs(wrap01(cu * q) - 0.5), dv = Math.abs(wrap01(cv * q * 2) - 0.5); const m = du + dv; t = m < 0.28 ? 1 : m < 0.34 ? -1 : 0; }
      let c = t > 0 ? c2 : t < 0 ? c0.map((x) => x * 0.25) : c0;
      c = c.map((x) => x * (0.88 + (shade(cu, cv) - 0.5) * 0.3 + (s.jit - 0.5) * 0.08));
      s.c = c; list.push(s);
      const x0 = Math.floor((s.u0 - s.W / 2) * res), x1 = Math.ceil((s.u0 + s.W / 2) * res), y0 = Math.floor(s.v0 * res), y1 = Math.ceil((s.v0 + s.L) * res);
      for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
        const px = ((xx % res) + res) % res, py = ((yy % res) + res) % res, i = py * res + px;
        const a = wrap01((py + 0.5) / res - s.v0) / s.L; if (a > 1) continue;
        const b = wrapS((px + 0.5) / res - s.u0) / (s.W / 2), w = shape(a);
        if (Math.abs(b) > w || a <= Z[i]) continue;
        Z[i] = a; A[i] = a; B[i] = b / Math.max(0.05, w); K[i] = list.length - 1;
      }
    }
    const metal = T === 'fish' ? d.shine * 0.75 : 0;
    for (let i = 0; i < N; i++) {
      if (Z[i] < 0) { H[i] = 0; put(i, c0.map((x) => x * 0.3)); R[i] = 0.9; M[i] = 0; continue; }
      const a = A[i], b = B[i], s = list[K[i]], ab = Math.abs(b);
      const edge = clamp((1 - Math.max(ab, T === 'reptile' ? Math.abs(2 * a - 1) : a)) * 6);   // przy brzegu łuski ku 0
      const keel = d.keel * Math.max(0, 1 - ab * 2.2) ** 2 * a;
      const dome = T === 'reptile' ? 1 - ((2 * a - 1) ** 2 + b * b) * 0.5 : a;
      const circuli = T === 'fish' ? 0.02 * Math.sin(Math.hypot(a, b * 0.8) * 60) : 0;
      H[i] = 0.12 + 0.45 * dome * (T === 'reptile' ? 1 : 0.9) + 0.35 * keel + circuli - 0.1 * (1 - edge);
      const c = s.c.map((x) => x * (0.62 + 0.38 * edge) * (1 + keel * 0.25));
      put(i, c); R[i] = clamp(d.roughness * (1 - d.shine * 0.5) + 0.25 * (1 - edge), 0.05, 1); M[i] = metal * edge;
    }
  },
};

export { fbm, mix3, wrapS };
