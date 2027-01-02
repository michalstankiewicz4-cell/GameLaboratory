// Drobna rzeźba terenu (właściciel, 2027-01-02): szczegół między oczkami mapy, aż do pół metra — żleby i grzędy na stokach, skarpy, nierówności
// gruntu. Liczy się z miejsca, mapy i ziarna, więc nic się nie powtarza, nie ma szwów, a każdy punkt wychodzi zawsze tak samo: dla obrazu, kół i stóp.
// Mapa (T.h) mówi, gdzie są góry i rzeki; ta warstwa tylko dokłada do niej, co mniejsze od oczka. Bez Three.js, działa w node i w wątku.
// Sposób: szum z pasów ułożonych wzdłuż spadku (żleby biegną w dół stoku, a każda mniejsza warstwa idzie za stokami poprzedniej, więc się rozgałęziają) —
// znany z Shadertoya jako „erosion noise” (Clay John, 2018), tu napisany od nowa. Liczby i założenia: docs/labs/land.md, „Fine relief”.
//
// fineRelief(T) → (x, z, least = 0) → ile dodać do wysokości z mapy [m]; least — najmniejszy potrzebny szczegół [m] (rzadsza siatka — mniej liczenia).
//   T: { h, res, size, cell, wrap, seed, calm } — calm (Uint8Array res², 0…255 albo brak): ile drobnej rzeźby w tym miejscu (przy potokach mniej)
// mapHeight(T, x, z) → wysokość z samej mapy [m]; razem z drobną rzeźbą: sampleHeight (landkit.js)
// calmNear(T, S)  → Uint8Array dla pola calm z biegu potoków S (streams.js findStreams): w korycie prawie nic, od trzech oczek dalej wszystko

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix2 = (i, j, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; }, hash = (i, j, s) => mix2(i, j, s) / 4294967296, JIT = 0.6 / 1023;
// żleby: głębokość względem długości fali i spadek, przy którym są w pełni (założenia); od najdłuższej fali do najkrótszej
export const GULLY = { deep: 0.11, full: 0.45, from: 0.06, shortest: 7 };
// nierówności gruntu: długość fali [m] i wysokość względem niej na płaskim i na stromym (założenie)
const ROUGH = [[23, 0.012, 0.03], [8.3, 0.012, 0.045], [3.1, 0.014, 0.06], [1.3, 0.016, 0.06]];

// wysokość z samej mapy (dwuliniowo, wartość oczka w jego środku — jak w shaderze); za brzegiem mapy bez zawijania — dno albo góry
export function mapHeight(T, x, z) {
  const N = T.res, c = T.cell;
  let fx = x / c - 0.5, fz = z / c - 0.5;
  if (!T.wrap) {
    const out = Math.hypot(Math.max(-fx, fx - (N - 1), 0), Math.max(-fz, fz - (N - 1), 0)) * c;   // metry za mapą (za rogiem — prosto do niego, jak w shaderze)
    fx = Math.min(N - 1, Math.max(0, fx)); fz = Math.min(N - 1, Math.max(0, fz));
    if (out > 0) return outsideHeight(T, bilinear(T, fx, fz), out);
  }
  return bilinear(T, fx, fz);
}
function bilinear(T, fx, fz) {
  const N = T.res, x0 = Math.floor(fx), z0 = Math.floor(fz), u = fx - x0, v = fz - z0;
  const at = (i, j) => T.h[(((j % N) + N) % N) * N + (((i % N) + N) % N)];
  const cl = (i) => (T.wrap ? i : Math.min(N - 1, Math.max(0, i)));
  return at(cl(x0), cl(z0)) * (1 - u) * (1 - v) + at(cl(x0 + 1), cl(z0)) * u * (1 - v) + at(cl(x0), cl(z0 + 1)) * (1 - u) * v + at(cl(x0 + 1), cl(z0 + 1)) * u * v;
}
function outsideHeight(T, edge, out) {
  const k = Math.min(1, out / 300);
  return edge + ((T.barrier === 'mountains' ? Math.max(T.relief, 250) * 1.2 : -T.depth) - edge) * k;
}

export function fineRelief(T) {
  const N = T.res, cell = T.cell, h = T.h, wrap = T.wrap, L = T.size, seed = (T.seed | 0) + 501, M = N - 1;
  const at = wrap ? (i, j) => h[((j % N + N) % N) * N + (i % N + N) % N] : (i, j) => h[(j < 0 ? 0 : j > M ? M : j) * N + (i < 0 ? 0 : i > M ? M : i)];
  const calm = T.calm || null, calmAt = wrap ? (i, j) => calm[((j % N + N) % N) * N + (i % N + N) % N] : (i, j) => calm[(j < 0 ? 0 : j > M ? M : j) * N + (i < 0 ? 0 : i > M ? M : i)];
  // fale żlebów: co druga długość od oczka mapy w dół; na mapie zawijanej całkowita liczba fal na bok, więc bez szwu
  const waves = []; for (let w = Math.min(160, cell * 1.3); w >= GULLY.shortest; w /= 2) { const P = Math.max(4, Math.round(L / w)); waves.push({ P, w: L / P }); }
  const rough = ROUGH.map(([w, a, b]) => { const P = Math.max(4, Math.round(L / w)); return { P, w: L / P, a, b }; });
  const patch = { P: Math.max(4, Math.round(L / 420)) }; patch.w = L / patch.P;   // miejscami stoki pocięte gęściej, miejscami gładsze
  const C = [0, 0, 0, 0], D = [0, 0, 0, 0];
  const cub = (o, t) => { const t2 = t * t, t3 = t2 * t; o[0] = (-t3 + 2 * t2 - t) / 2; o[1] = (3 * t3 - 5 * t2 + 2) / 2; o[2] = (-3 * t3 + 4 * t2 + t) / 2; o[3] = (t3 - t2) / 2; };
  const cubD = (o, t) => { const t2 = t * t; o[0] = (-3 * t2 + 4 * t - 1) / 2; o[1] = (9 * t2 - 10 * t) / 2; o[2] = (-9 * t2 + 8 * t + 1) / 2; o[3] = (3 * t2 - 2 * t) / 2; };
  const Cz = [0, 0, 0, 0], Dz = [0, 0, 0, 0], V = [0, 0, 0];
  // pasy wzdłuż (dx, dz): wartość −1…1 i jej pochodna po p; środki pasów rozrzucone w oczkach, waga gaśnie gładko w promieniu 1,5 oczka
  function stripes(px, pz, P, dx, dz, s) {
    const i = Math.floor(px), j = Math.floor(pz), fx = px - i, fz = pz - j; let v = 0, a = 0, b = 0, k = 0;
    for (let n = -1; n <= 2; n++) for (let m = -1; m <= 2; m++) {
      let ci = i + m, cj = j + n; if (wrap) { ci = (ci % P + P) % P; cj = (cj % P + P) % P; }
      const r = mix2(ci, cj, s), ox = fx - m - (r & 1023) * JIT + 0.3, oz = fz - n - ((r >>> 10) & 1023) * JIT + 0.3, d = 1 - (ox * ox + oz * oz) / 2.25; if (d <= 0) continue;
      const w = d * d * d, ph = (ox * dx + oz * dz) * TAU, c = Math.cos(ph), q = -Math.sin(ph) * w; v += w * c; a += q * dx; b += q * dz; k += w;
    }
    V[0] = v / k; V[1] = a / k; V[2] = b / k;
  }
  const noise = (px, pz, P, s) => {
    const i = Math.floor(px), j = Math.floor(pz), u0 = px - i, v0 = pz - j, u = u0 * u0 * (3 - 2 * u0), v = v0 * v0 * (3 - 2 * v0), q = (a, b) => (wrap ? hash((a % P + P) % P, (b % P + P) % P, s) : hash(a, b, s));
    return ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v) * 2 - 1;
  };
  return (x, z, least = 0) => {
    const gx = x / cell - 0.5, gz = z / cell - 0.5; if (!wrap && (gx < 0 || gz < 0 || gx > M || gz > M)) return 0;
    const i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j, a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
    const flat = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v; if (flat <= 0.3) return 0;
    // gładka powierzchnia przez te same punkty (dwusześcienna) i jej spadek
    cub(C, u); cubD(D, u); cub(Cz, v); cubD(Dz, v); let H = 0, sx = 0, sz = 0;
    for (let n = 0; n < 4; n++) { let r = 0, q = 0; for (let m = 0; m < 4; m++) { const k = at(i + m - 1, j + n - 1); r += k * C[m]; q += k * D[m]; } H += r * Cz[n]; sz += r * Dz[n]; sx += q * Cz[n]; }
    sx /= cell; sz /= cell; let y = H - flat, S = Math.hypot(sx, sz); const slope = S, still = calm ? ((calmAt(i, j) * (1 - u) + calmAt(i + 1, j) * u) * (1 - v) + (calmAt(i, j + 1) * (1 - u) + calmAt(i + 1, j + 1) * u) * v) / 255 : 1, coast = smooth(0.3, 14, flat) * still;   // przy morzu bez szczegółu: linia brzegu zostaje
    // żleby: każda fala głębsza na stromszym; spadek z poprzednich fal skręca następne
    let gxs = sx, gzs = sz; const live = smooth(GULLY.from, GULLY.full, slope) * (0.75 + 0.5 * noise(x / patch.w, z / patch.w, patch.P, seed + 77));
    if (live > 0) for (let q = 0; q < waves.length; q++) {
      const { P, w } = waves[q]; if (w < least * 2) break; const l = Math.hypot(gxs, gzs) || 1e-6;
      stripes(x / w, z / w, P, -gzs / l, gxs / l, seed + q * 7); const A = GULLY.deep * w * live * (q === 0 ? 0.7 : 1); y += A * V[0]; const k = A * TAU / w * 0.55; gxs += k * V[1]; gzs += k * V[2];
    }
    S = Math.min(1, slope / 0.7); for (const r of rough) { if (r.w < least * 2) break; y += noise(x / r.w, z / r.w, r.P, seed + 91 + r.P % 13) * r.w * (r.a + (r.b - r.a) * S); }
    return Math.max(y * coast, 0.3 - flat);
  };
}

export function calmNear(T, S) {
  const N = T.res, out = new Uint8Array(N * N).fill(255), put = (i, j, v) => { if (T.wrap) { i = (i % N + N) % N; j = (j % N + N) % N; } else if (i < 0 || j < 0 || i >= N || j >= N) return; const k = j * N + i; if (v < out[k]) out[k] = v; };
  const near = (i, j) => { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) put(i + a, j + b, Math.round(255 * smooth(0.4, 2.9, Math.hypot(a, b))) + 12); };
  for (const s of S.streams) for (let q = 0; q < s.n; q++) near(Math.floor(s.x[q] / T.cell), Math.floor(s.z[q] / T.cell));
  for (const p of S.ponds || []) for (const k of p.cells) near(k % N, (k / N) | 0);
  return out;
}
