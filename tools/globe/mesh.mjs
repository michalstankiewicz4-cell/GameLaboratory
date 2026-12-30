// Wypiekanie modeli na planetę — siatki (tools/globe/mesh.mjs, bez Three.js): sklejanie, upraszczanie, podział długich
// trójkątów, ostre krawędzie, normalne i zapis pliku .bin. Używa tego ./bake.mjs, plik czyta js/start/globe/models/baked.js.
// Siatka to { V: Float64Array (x, y, z…), F: Uint32Array (numery po trzy) }.
import { deflateSync } from 'node:zlib';

const cross = (V, a, b, c) => {
  const ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2];
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
};
/** największy wymiar zbioru punktów */
export function extent(P) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < lo[k]) lo[k] = P[i]; if (P[i] > hi[k]) hi[k] = P[i]; }
  return { lo, hi, size: Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) };
}
/** trójkąty bez wspólnych wierzchołków → siatka; wierzchołki bliższe niż eps są jednym */
export function weld(P, eps) {
  const { lo } = extent(P), n = P.length / 3, seen = new Map(), at = new Uint32Array(n), V = [];
  for (let i = 0; i < n; i++) {
    const q = [0, 1, 2].map((k) => Math.round((P[i * 3 + k] - lo[k]) / eps)), key = (q[0] * 131072 + q[1]) * 131072 + q[2];
    let j = seen.get(key); if (j === undefined) { j = V.length / 3; seen.set(key, j); V.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); } at[i] = j;
  }
  const F = []; for (let i = 0; i < n; i += 3) { const a = at[i], b = at[i + 1], c = at[i + 2]; if (a !== b && b !== c && a !== c) F.push(a, b, c); }
  return { V: Float64Array.from(V), F: Uint32Array.from(F) };
}
export const soup = ({ V, F }) => { const P = new Float64Array(F.length * 3); F.forEach((v, i) => { for (let k = 0; k < 3; k++) P[i * 3 + k] = V[v * 3 + k]; }); return P; };
/** tylko używane wierzchołki */
export function compact({ V, F }) {
  const to = new Int32Array(V.length / 3).fill(-1), W = [], G = new Uint32Array(F.length);
  F.forEach((v, i) => { if (to[v] < 0) { to[v] = W.length / 3; W.push(V[v * 3], V[v * 3 + 1], V[v * 3 + 2]); } G[i] = to[v]; });
  return { V: Float64Array.from(W), F: G };
}
export const join = (a, b) => { const n = a.V.length / 3, V = new Float64Array(a.V.length + b.V.length), F = new Uint32Array(a.F.length + b.F.length); V.set(a.V); V.set(b.V, a.V.length); F.set(a.F); F.set(b.F.map((v) => v + n), a.F.length); return { V, F }; };
/** uproszczenie do n trójkątów (meshoptimizer); drobne, osobne części mogą zniknąć całkiem */
export function simplify(S, m, n) {
  if (m.F.length / 3 <= n) return m;
  const { lo, size } = extent(m.V), P = Float32Array.from(m.V, (v, i) => (v - lo[i % 3]) / size);
  let [F] = S.simplify(m.F, P, 3, n * 3, 1, ['Prune']);
  if (F.length > n * 4) [F] = S.simplifySloppy(m.F, P, 3, null, n * 3, 1);   // siatka z samych strzępów nie daje się skleić
  return compact({ V: m.V, F });
}
/** trójkąty z bokiem dłuższym niż max dzielone na cztery, żeby w wierzchołkach zmieścił się wzór barw */
export function subdivide(m, max, steps = 12) {
  let P = soup(m), out = [];
  for (let s = 0; s < steps && P.length; s++) {
    const next = [];
    for (let i = 0; i < P.length; i += 9) {
      const p = [0, 1, 2].map((k) => [P[i + k * 3], P[i + k * 3 + 1], P[i + k * 3 + 2]]), d = [0, 1, 2].map((k) => Math.hypot(...p[k].map((v, c) => v - p[(k + 1) % 3][c])));
      if (Math.max(...d) <= max) { out.push(...p.flat()); continue; }
      const h = [0, 1, 2].map((k) => p[k].map((v, c) => (v + p[(k + 1) % 3][c]) / 2));
      for (const t of [[p[0], h[0], h[2]], [h[0], p[1], h[1]], [h[2], h[1], p[2]], h]) next.push(...t.flat());
    }
    P = next;
  }
  if (P.length) out = out.concat(Array.from(P));
  return weld(Float64Array.from(out), extent(m.V).size * 1e-5);
}
/** ostre krawędzie: ściany załamane mocniej niż angle (rad) dostają osobne wierzchołki */
export function crease({ V, F }, angle) {
  const nf = F.length / 3, N = new Float64Array(F.length), up = Int32Array.from({ length: F.length }, (_, i) => i), edges = new Map(), n = V.length / 3, lim = Math.cos(angle);
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < nf; t++) { const c = cross(V, F[t * 3] * 3, F[t * 3 + 1] * 3, F[t * 3 + 2] * 3), l = Math.hypot(...c) || 1; for (let k = 0; k < 3; k++) N[t * 3 + k] = c[k] / l; }
  for (let t = 0; t < nf; t++) for (let k = 0; k < 3; k++) {
    const i = t * 3 + k, j = t * 3 + (k + 1) % 3, a = F[i], b = F[j], key = a < b ? a * n + b : b * n + a, e = edges.get(key);
    if (!e) { edges.set(key, a < b ? [t, i, j] : [t, j, i]); continue; }
    if (N[t * 3] * N[e[0] * 3] + N[t * 3 + 1] * N[e[0] * 3 + 1] + N[t * 3 + 2] * N[e[0] * 3 + 2] < lim) continue;
    const [lo, hi] = a < b ? [i, j] : [j, i]; up[root(lo)] = root(e[1]); up[root(hi)] = root(e[2]);
  }
  const ids = new Map(), W = [], G = new Uint32Array(F.length);
  for (let i = 0; i < F.length; i++) { const r = root(i); let q = ids.get(r); if (q === undefined) { q = W.length / 3; ids.set(r, q); W.push(V[F[i] * 3], V[F[i] * 3 + 1], V[F[i] * 3 + 2]); } G[i] = q; }
  return { V: Float64Array.from(W), F: G };
}
export function normals({ V, F }) {
  const N = new Float64Array(V.length);
  for (let i = 0; i < F.length; i += 3) { const c = cross(V, F[i] * 3, F[i + 1] * 3, F[i + 2] * 3); for (let q = 0; q < 3; q++) for (let k = 0; k < 3; k++) N[F[i + q] * 3 + k] += c[k]; }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}
/** punkty do zdjęcia barw: trochę w głąb ścian, żeby krawędź nie brała barwy sąsiada */
export function inset({ V, F }, k = 0.15) {
  const S = new Float64Array(V.length), w = new Float64Array(V.length / 3);
  for (let i = 0; i < F.length; i += 3) for (let c = 0; c < 3; c++) { const m = (V[F[i] * 3 + c] + V[F[i + 1] * 3 + c] + V[F[i + 2] * 3 + c]) / 3; for (let q = 0; q < 3; q++) S[F[i + q] * 3 + c] += m; }
  F.forEach((v) => { w[v]++; });
  return S.map((s, i) => V[i] * (1 - k) + s / w[Math.floor(i / 3)] * k);
}
/** wierzchołki, których nie widać z żadnej strony, biorą barwę od sąsiadów (C — RGBA, alfa 0 to brak barwy) */
export function spread(C, F, rounds = 12) {
  for (let r = 0; r < rounds; r++) {
    const S = new Float64Array(C.length); let left = 0;
    for (let i = 0; i < C.length; i += 4) if (!C[i + 3]) left++;
    if (!left) return;
    for (let i = 0; i < F.length; i += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const from = F[i + b] * 4, to = F[i + a] * 4; if (a === b || !C[from + 3]) continue; for (let c = 0; c < 3; c++) S[to + c] += C[from + c]; S[to + 3]++; }
    for (let i = 0; i < C.length; i += 4) if (!C[i + 3] && S[i + 3]) { for (let c = 0; c < 3; c++) C[i + c] = S[i + c] / S[i + 3]; C[i + 3] = 255; }
  }
}

/* Zapis mniej więcej o połowę mniejszy od zwykłego: trójkąty w kolejności sąsiadów, wierzchołki w kolejności użycia, zamiast wartości
   różnice do poprzednich, w osobnych bajtach, spakowane. Układ: u32 wierzchołki, u32 trójkąty, f32 min[3], max[3], potem deflate:
   położenia (13 bitów), numery, barwy sRGB. Ten sam plik robi poligon (jego tools/globe/pack.py). */
const BITS = 13;
export function pack(V, F, C) {
  const { lo, hi } = extent(V), top = 2 ** BITS - 1, q = Uint16Array.from(V, (v, i) => Math.round((v - lo[i % 3]) / (hi[i % 3] - lo[i % 3] + 1e-9) * top));
  const code = (t) => { let m = 0; for (let k = 0; k < 3; k++) { const c = Math.floor((q[F[t] * 3 + k] + q[F[t + 1] * 3 + k] + q[F[t + 2] * 3 + k]) / 3) >> (BITS - 10); for (let i = 0; i < 10; i++) m += ((c >> i) & 1) * 2 ** (3 * i + k); } return m; };
  const order = Array.from({ length: F.length / 3 }, (_, i) => [code(i * 3), i * 3]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const to = new Int32Array(V.length / 3).fill(-1), from = [], I = [];
  for (const [, t] of order) for (let k = 0; k < 3; k++) { const v = F[t + k]; if (to[v] < 0) { to[v] = from.length; from.push(v); } I.push(to[v]); }
  const n = from.length, m = I.length, raw = new Uint8Array(n * 6 + m * 4 + n * 3); let p = 0;
  for (let k = 0; k < 3; k++, p += n * 2) for (let i = 0, w = 0; i < n; i++) { const v = q[from[i] * 3 + k], d = (v - w) & 65535; raw[p + i] = d & 255; raw[p + n + i] = d >> 8; w = v; }
  for (let i = 0, high = 0; i < m; i++) { const d = (high - I[i]) >>> 0; for (let b = 0; b < 4; b++) raw[p + b * m + i] = (d >>> (8 * b)) & 255; if (I[i] === high) high++; } p += m * 4;
  for (let k = 0; k < 3; k++, p += n) for (let i = 0, w = 0; i < n; i++) { const v = C[from[i] * 4 + k]; raw[p + i] = (v - w) & 255; w = v; }
  const head = Buffer.alloc(32); head.writeUInt32LE(n, 0); head.writeUInt32LE(m / 3, 4); [...lo, ...hi].forEach((v, i) => head.writeFloatLE(v, 8 + i * 4));
  return Buffer.concat([head, deflateSync(raw, { level: 9 })]);
}
