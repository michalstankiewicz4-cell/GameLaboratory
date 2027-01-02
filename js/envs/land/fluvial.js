// Rzeźbienie terenu przez rzeki (dla LandKit, rodzaje „rivers” i „hills”): ląd podnosi się, a potoki wcinają w niego doliny.
// Sposób z programów, które policzyły „Krainę wulkanu” (teren.c i pagorki.c; historia git, commit 75565ae) — tu w JavaScripcie, na mapie z ziarna,
// która może zawijać się brzegami. Bez Three.js i bez DOM (działa w node i w wątku).
//   carveRivers({ N, size, up, z0, hard, relief, age, steep, hills, wrap, seed }) → Float32Array wysokości nad morzem [m]
//     N — bok mapy, size — jej długość [m]; up — podnoszenie 0…1 w każdym punkcie (0 — morze: poziom 0, tam uchodzą rzeki);
//     z0 — rzeźba na starcie 0…1; hard — twardość skały −1…1; relief — wysokość najwyższego szczytu [m];
//     twist — na końcu wygiąć doliny (proste odcinki z siatki znikają) — dla map z drobną rzeźbą;
//     age — 0…1: ile czasu pracowały rzeki (0 — sama rzeźba startowa); steep — najstromszy stok (tangens kąta)
// Krok: 1) spływ — z każdego punktu do najniższego sąsiada; zagłębienia przelewają się najniższym progiem (priority flood), więc każda
// kropla dochodzi do morza; 2) zlewnia A — suma pól powyżej; 3) wcinanie dz/dt = podnoszenie − K·A^m·spadek (stream power), liczone niejawnie
// od ujścia w górę (Braun i Willett 2013) — długi krok jest stabilny. Góry: m = 0,5 i stok nie stromszy niż graniczny (osypywanie);
// wzgórza: m = 0,8 i pełzanie gleby (dyfuzja), które zaokrągla grzbiety (Perron i in. 2009).
// Najpierw na rzadkiej siatce (główne doliny), potem na coraz gęstszych (dopływy) — jak w programach Krainy.

const DX = [1, -1, 0, 0, 1, -1, -1, 1], DY = [0, 0, 1, -1, 1, 1, -1, -1], INV = [1, 1, 1, 1, Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2];
const hash = (i, k, s) => { let h = (Math.imul(i, 374761393) + Math.imul(k, 668265263) + Math.imul(s, 2246822519)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 8) / 16777216; };
const smooth = (x) => { const t = x < 0 ? 0 : x > 1 ? 1 : x; return t * t * (3 - 2 * t); };

// Siatka jednego poziomu: sąsiedzi (−1 — poza mapą), odbiorca wody, kolejność od ujścia w górę, zlewnia
// (route: seed null — zwykły najstromszy spadek, bez losu; bierze ją też bieg potoków, streams.js)
export function network(n, wrap) {
  const M = n * n, nb = new Int32Array(M * 8), ord = new Int32Array(M), rcv = new Int32Array(M), fill = new Float64Array(M), area = new Float64Array(M), seen = new Uint8Array(M), dir = new Uint8Array(M);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let k = 0; k < 8; k++) { let a = x + DX[k], b = y + DY[k]; if (wrap) { a = (a + n) % n; b = (b + n) % n; } nb[(y * n + x) * 8 + k] = a < 0 || b < 0 || a >= n || b >= n ? -1 : b * n + a; }
  // kopiec czwórkowy: wysokość i punkt
  const hz = new Float64Array(M + 4), hi = new Int32Array(M + 4); let hn = 0;
  const push = (z, i) => { let k = hn++; while (k) { const p = (k - 1) >> 2; if (hz[p] <= z) break; hz[k] = hz[p]; hi[k] = hi[p]; k = p; } hz[k] = z; hi[k] = i; };
  const pop = () => { const top = hi[0], z = hz[--hn], e = hi[hn]; let k = 0; for (;;) { const c = 4 * k + 1; if (c >= hn) break; let m = c; const end = Math.min(c + 4, hn); for (let j = c + 1; j < end; j++) if (hz[j] < hz[m]) m = j; if (hz[m] >= z) break; hz[k] = hz[m]; hi[k] = hi[m]; k = m; } hz[k] = z; hi[k] = e; return top; };
  function route(z, up, cell, seed) {
    seen.fill(0); hn = 0; let on = 0;
    for (let i = 0; i < M; i++) if (up[i] <= 0) { seen[i] = 1; fill[i] = z[i]; rcv[i] = i; push(z[i], i); }
    while (hn) {
      const i = pop(), h = fill[i]; ord[on++] = i;
      for (let k = 0; k < 8; k++) { const j = nb[i * 8 + k]; if (j < 0 || seen[j]) continue; seen[j] = 1; fill[j] = Math.max(z[j], h + 1e-3); rcv[j] = i; dir[j] = k; push(fill[j], j); }
    }
    // najstromszy spadek z odrobiną losu — bez niego doliny układają się w osiem kierunków siatki
    for (let i = 0; i < M; i++) { if (rcv[i] === i) continue; let best = 0; for (let k = 0; k < 8; k++) { const j = nb[i * 8 + k]; if (j < 0) continue; let s = (fill[i] - fill[j]) * INV[k]; if (s <= 0) continue; if (seed !== null) s *= 0.55 + 0.9 * hash(i, k, seed); if (s > best) { best = s; rcv[i] = j; dir[i] = k; } } }
    area.fill(cell * cell); for (let q = on - 1; q >= 0; q--) { const i = ord[q]; if (rcv[i] !== i) area[rcv[i]] += area[i]; }
    return on;
  }
  return { nb, ord, rcv, dir, area, fill, route };
}
// średnia z kwadratów k × k
function coarse(a, N, k) { if (k === 1) return Float64Array.from(a); const n = N / k, r = new Float64Array(n * n); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) r[((y / k) | 0) * n + ((x / k) | 0)] += a[y * N + x] / (k * k); return r; }
// łagodny szum −1…1, który powtarza się co P oczek (mapa zawijana)
function bend(x, y, P, s) { const a = Math.floor(x), b = Math.floor(y), u = smooth(x - a), v = smooth(y - b), h = (i, j) => hash((((j % P) + P) % P) * P + (((i % P) + P) % P), 3, s); return ((h(a, b) * (1 - u) + h(a + 1, b) * u) * (1 - v) + (h(a, b + 1) * (1 - u) + h(a + 1, b + 1) * u) * v) * 2 - 1; }
// dwa razy gęstsza siatka (dwuliniowo, środki komórek); warp — ziarno wygięcia: proste odcinki z ośmiu kierunków rzadkiej siatki stają się
// krzywe, zanim rzeki pogłębią je na gęstszej (0 — bez wygięcia)
function finer(z, n, wrap, warp = 0) {
  const m = n * 2, r = new Float64Array(m * m), at = wrap ? (i) => (i + n) % n : (i) => Math.max(0, Math.min(n - 1, i));
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { let u = x * 0.5 - 0.25, v = y * 0.5 - 0.25; if (warp) { const P = Math.max(3, Math.round(n / 7)), q = P / m; u += 1.6 * bend(x * q, y * q, P, warp) + 0.7 * bend(x * q * 2, y * q * 2, P * 2, warp + 2); v += 1.6 * bend(x * q, y * q, P, warp + 1) + 0.7 * bend(x * q * 2, y * q * 2, P * 2, warp + 3); } const a = Math.floor(u), b = Math.floor(v), p = u - a, q = v - b, x0 = at(a), x1 = at(a + 1), y0 = at(b) * n, y1 = at(b + 1) * n; r[y * m + x] = (z[y0 + x0] * (1 - p) + z[y0 + x1] * p) * (1 - q) + (z[y1 + x0] * (1 - p) + z[y1 + x1] * p) * q; }
  return r;
}

// wygięcie gotowej mapy: proste odcinki i kąty z ośmiu kierunków siatki stają się krzywe (mapy z drobną rzeźbą, relief.js — tam oczko ma 50–100 m i kanty
// byłyby długie na kilometr); przy morzu bez wygięcia, na końcu znów bez dołków
function twisted(z, U, n, wrap, seed) {
  const at = wrap ? (i) => ((i % n) + n) % n : (i) => Math.max(0, Math.min(n - 1, i)), r = new Float64Array(n * n), P = 2 * Math.max(2, Math.round(n / 18)), q = P / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x; if (U[i] <= 0) continue; let low = z[i]; for (let b = -2; b <= 2; b += 2) for (let a = -2; a <= 2; a += 2) low = Math.min(low, z[at(y + b) * n + at(x + a)]);
    const k = smooth(low / 25), a0 = x + k * (2.1 * bend(x * q, y * q, P, seed) + 1.1 * bend(x * q * 2.5, y * q * 2.5, P * 2.5, seed + 2)), b0 = y + k * (2.1 * bend(x * q, y * q, P, seed + 1) + 1.1 * bend(x * q * 2.5, y * q * 2.5, P * 2.5, seed + 3));
    // średnia z sąsiedztwa oczka (trójkątna) — łagodzi schodki
    const a = Math.round(a0), b = Math.round(b0), fx = a0 - a, fz = b0 - b, wx = [(0.5 - fx) ** 2 / 2, 0.75 - fx * fx, (0.5 + fx) ** 2 / 2], wz = [(0.5 - fz) ** 2 / 2, 0.75 - fz * fz, (0.5 + fz) ** 2 / 2];
    let v = 0; for (let m = -1; m <= 1; m++) for (let l = -1; l <= 1; l++) v += z[at(b + m) * n + at(a + l)] * wx[l + 1] * wz[m + 1]; r[i] = v;
  }
  return r;
}

export function carveRivers({ N, size, up, z0, hard, relief, age = 1, steep = 0.8, hills = false, wrap = true, seed = 0, twist = false }) {
  let levels = 1; while (levels < 4 && N % 2 ** levels === 0 && N / 2 ** levels >= 48) levels++;
  let z = null, lift = 1;   // lift — podnoszenie na jednostkę czasu, dobrane na rzadkiej siatce do wysokości szczytu
  for (let l = levels - 1; l >= 0; l--) {
    const k = 2 ** l, n = N / k, cell = size / n, M = n * n, U = coarse(up, N, k), S = coarse(z0, N, k), Q = coarse(hard, N, k);
    if (k > 1) { const full = coarse(up.map((v) => (v > 0 ? 1 : 0)), N, k); let least = 1; for (let i = 0; i < M; i++) if (full[i] < least) least = full[i];
      const sea = Math.max(0.5, least + 1e-9); for (let i = 0; i < M; i++) if (full[i] < sea) U[i] = 0; }   // komórka w większości morska jest morzem (a gdy takiej nie ma — ta, w której wody jest najwięcej)
    if (z) { z = finer(z, n / 2, wrap, seed + 7919 * (l + 1)); const f = finer(coarse(z0, N, k * 2), n / 2, wrap); for (let i = 0; i < M; i++) z[i] = U[i] > 0 ? Math.max(0.01, z[i] + (S[i] - f[i]) * relief * (1 - age * 0.7)) : 0; }
    else { z = new Float64Array(M); for (let i = 0; i < M; i++) z[i] = U[i] > 0 ? 0.01 + S[i] * relief : 0; }
    const steps = Math.round((hills ? [16, 50, 160, 500] : [12, 22, 34, 60])[l] * age); if (!steps) continue;
    const net = network(n, wrap), { ord, rcv, dir, area, nb } = net;
    const dt = hills ? [0.17, 0.38, 0.72, 1][l] : 60 * (cell / 480) ** 0.43, m = hills ? 0.8 : 0.5;
    const crit = hills ? 0 : Math.min(2e4, 4 * cell * cell);   // mniejsza zlewnia nie ma potoku: tam jest sam stok
    const K = new Float64Array(M); for (let i = 0; i < M; i++) K[i] = (hills ? 1.7e-3 : 0.0165) * (1 - 0.45 * Q[i]);
    // stok graniczny: w górach ostry, na nizinie łagodny (tam stoki są z luźnego materiału, a doliny szerokie)
    const top = new Float64Array(M); for (let i = 0; i < M; i++) top[i] = steep * (0.06 + 0.94 * U[i]) * (1 + 0.35 * Q[i]);
    const D = hills ? 90 : 0, sub = D ? Math.ceil(dt * D / (cell * cell * 0.2)) : 0, tmp = D ? new Float64Array(M) : null;
    const run = (count, first) => {
      for (let t = 0; t < count; t++) {
        const on = net.route(z, U, cell, seed + first + t);
        for (let q = 0; q < on; q++) {
          const i = ord[q], r = rcv[i]; if (r === i) continue;
          const d = cell / INV[dir[i]], a = z[i] + U[i] * lift * dt, A = area[i] - crit, F = A > 0 ? K[i] * dt * (hills ? A ** m : Math.sqrt(A)) / d : 0, zr = z[r];
          let v = a < zr ? a : (a + F * zr) / (1 + F); const max = zr + top[i] * d; if (v > max) v += (max - v) * 0.7; z[i] = v;
        }
        for (let s = 0; s < sub; s++) { const c = dt / sub * D / (cell * cell); for (let i = 0; i < M; i++) { if (U[i] <= 0) { tmp[i] = z[i]; continue; } let e = 0; for (let k2 = 0; k2 < 4; k2++) { const j = nb[i * 8 + k2]; if (j >= 0) e += z[j] - z[i]; } tmp[i] = z[i] + c * e; } z.set(tmp); }
      }
    };
    const peak = () => { let h = 1e-6; for (let i = 0; i < M; i++) if (z[i] > h) h = z[i]; return h; };
    if (l === levels - 1) { for (let p = 0; p < 3; p++) { run(Math.ceil(steps / 3), 1000 * l + p * 100); const c = relief / peak(); lift *= c; for (let i = 0; i < M; i++) z[i] *= c; } } else run(steps, 1000 * l);
    // na końcu bez dołków: pełzanie gleby zasypuje miejscami koryta — każdy punkt ma drogę w dół aż do morza
    if (!l && twist) z = twisted(z, U, n, wrap, seed + 331);
    if (!l) { const on = net.route(z, U, cell, seed); for (let q = 0; q < on; q++) { const i = ord[q], r = rcv[i]; if (r !== i && z[i] < z[r] + 2e-3) z[i] = z[r] + 2e-3; } }
  }
  let h = 1e-6; for (let i = 0; i < z.length; i++) if (z[i] > h) h = z[i];
  const out = new Float32Array(N * N); for (let i = 0; i < out.length; i++) out[i] = up[i] > 0 ? Math.max(0, z[i]) * relief / h : 0;
  return out;
}
