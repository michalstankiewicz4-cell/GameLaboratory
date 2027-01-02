// Koryta potoków (właściciel, 2027-01-01): z biegu potoków (streams.js) wychodzi kształt koryta i lustro wody co metr — z progami,
// wodospadami i rozlewiskami. Teren tylko się wcina, nigdy nie podnosi: koryto = min(teren, dno i brzegi). Te same liczby czyta
// obraz (bedcut.js, js/envs/water/streamwater.js) i fizyka (stage.terrainAt, waterAt). Bez Three.js, bez DOM, działa w node.
// Skąd liczby i co jest założeniem: docs/labs/land.md, „Water in the streams”.
//
// createBeds(T, S) → {
//   at(x, z)        najbliższe koryto: { edge — m od brzegu wody (ujemne — w wodzie), y — lustro, cut — jak w cut(), foam, speed, flow, dir } albo null
//   cut(x, z, h)    o ile koryto obniża teren w miejscu mapy [m] (h — wysokość terenu, gdy już znana)
//   level(x, z)     lustro wody w potoku albo rozlewisku [m] albo null
//   around(x, z, r) koryta w promieniu r [m] (liczone przy pierwszym pytaniu) — [{ bed, dx, dz }], dx, dz — przesunięcie mapy zawijanej
//   height(x, z)    teren bez koryta; carve, across — niżej (dla okna przy kamerze, bedcut.js)
//   ponds           [{ y — lustro, spill, depth, cells }]
// }
// bed: { id, n, s, x, z, y, hw, bank, depth, free, steep, tx, tz, speed, foam, flow, falls: [{ i, drop, v0 }], pond } — tablice co ok. 1 m, od źródła do ujścia;
//   hw — pół szerokości wody, bank — pół szerokości koryta, free — brzeg nad wodą, steep — nachylenie skarpy (m na m), wide — na ilu metrach skarpa przechodzi w zbocze, i — punkt tuż przed progiem
import { channel } from './streams.js';
import { sampleHeight } from './landkit.js';

// progi: od spadku 4 % (Montgomery i Buffington 1997: step-pool i kaskady), co 1–4 szerokości koryta; najwyższy próg — założenie
export const STEPS = { slope: 0.04, near: 1, far: 4, least: 0.15, most: 10 };
const G = 9.81, BIN = 16, REACH = 14;   // REACH — najdalej od potoku sięga skarpa [m]
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const roll = (a, b) => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export function createBeds(T, S) {
  const L = T.size, N = T.res, cell = T.cell, wrap = T.wrap, beds = new Array(S.streams.length).fill(null), w = (v) => (wrap ? ((v % L) + L) % L : v);
  const nb = Math.max(1, Math.floor(L / BIN)), bin = L / nb, bi = (v) => Math.floor(v / bin), m = (k) => (wrap ? ((k % nb) + nb) % nb : k), bins = new Map();
  const ponds = S.ponds.map((p) => ({ y: p.y - 0.1, spill: p.y, depth: p.depth, cells: p.cells, set: false }));
  const hAt = (x, z) => sampleHeight(T, w(x), w(z));
  // spis punktów potoków w dużych kratkach: skąd wiadomo, które koryta liczyć
  const FAR = 200, nf = Math.max(1, Math.floor(L / FAR)), fb = L / nf, far = new Map();
  for (const s of S.streams) for (let i = 0; i < s.n; i++) { const k = Math.floor(w(s.x[i]) / fb) + ',' + Math.floor(w(s.z[i]) / fb); let a = far.get(k); if (!a) far.set(k, a = new Set()); a.add(s.id); }

  function build(id) {
    if (beds[id]) return beds[id];
    const s = S.streams[id], main = s.to !== null ? build(s.to) : null;   // dopływ kończy się na lustrze większego potoku
    // droga: krzywa przez punkty biegu (Catmull–Rom), próbka co ok. 1 m
    const P = [], at = (i) => clamp(i, 0, s.n - 1);
    for (let i = 0; i + 1 < s.n; i++) {
      const a = at(i - 1), c = at(i + 1), d = at(i + 2), k = Math.max(1, Math.round(Math.hypot(s.x[c] - s.x[i], s.z[c] - s.z[i])));
      for (let q = 0; q < k; q++) {
        const t = q / k, t2 = t * t, t3 = t2 * t, A = -0.5 * t3 + t2 - 0.5 * t, B = 1.5 * t3 - 2.5 * t2 + 1, C = -1.5 * t3 + 2 * t2 + 0.5 * t, D = 0.5 * t3 - 0.5 * t2;
        P.push([A * s.x[a] + B * s.x[i] + C * s.x[c] + D * s.x[d], A * s.z[a] + B * s.z[i] + C * s.z[c] + D * s.z[d], i, t]);
      }
    }
    P.push([s.x[s.n - 1], s.z[s.n - 1], Math.max(0, s.n - 2), 1]);
    meander(s, P, main);
    const n = P.length, F = () => new Float32Array(n), b = { id, n, s: F(), x: new Float64Array(n), z: new Float64Array(n), y: F(), hw: F(), bank: F(), depth: F(), free: F(), steep: F(), wide: F(), tx: F(), tz: F(), speed: F(), foam: F(), flow: F(), falls: [], pond: new Int32Array(n).fill(-1) };
    beds[id] = b;
    for (let j = 0; j < n; j++) { b.x[j] = P[j][0]; b.z[j] = P[j][1]; if (j) b.s[j] = b.s[j - 1] + Math.hypot(b.x[j] - b.x[j - 1], b.z[j] - b.z[j - 1]); }
    for (let j = 0; j < n; j++) { const a = Math.max(0, j - 2), c = Math.min(n - 1, j + 2), dx = b.x[c] - b.x[a], dz = b.z[c] - b.z[a], l = Math.hypot(dx, dz) || 1; b.tx[j] = dx / l; b.tz[j] = dz / l; }
    // lustro: poniżej najniższego gruntu w poprzek koryta, tyle pod brzegiem, ile brakuje do pełnego koryta; nigdy w górę
    let low = Infinity; const base = F(), dry = F();
    for (let j = 0; j < n; j++) {
      const i = P[j][2], t = P[j][3], i1 = Math.min(s.n - 1, i + 1), mix = (k) => s[k][i] + (s[k][i1] - s[k][i]) * t, full = channel(mix('area'), 1e9, 0.05).full;
      b.hw[j] = mix('width') / 2; b.bank[j] = Math.max(b.hw[j] + 0.1, full.width / 2); b.depth[j] = mix('depth') * 1.5; b.free[j] = Math.max(0.05, full.depth - mix('depth')); b.speed[j] = mix('speed'); b.flow[j] = mix('flow');
      if (s.pond[i] >= 0 && s.pond[i] === s.pond[i1]) b.pond[j] = s.pond[i];
      let g = Infinity; const r = b.hw[j] + 0.5; for (const k of [-1, -0.5, 0, 0.5, 1]) g = Math.min(g, hAt(b.x[j] - b.tz[j] * k * r, b.z[j] + b.tx[j] * k * r));
      dry[j] = Math.max(0, g - b.free[j]);
    }
    // odpływ rozlewiska: dopiero za najwyższym miejscem progu, do niego sięga stojąca woda
    for (let j = 0; j + 1 < n; j++) { const p = b.pond[j]; if (p < 0 || b.pond[j + 1] >= 0) continue; let c = j + 1; for (let q = j + 1; q < n && b.s[q] - b.s[j] < 2.5 * cell && b.pond[q] < 0; q++) if (dry[q] > dry[c]) c = q; for (let q = j + 1; q < c; q++) b.pond[q] = p; if (!ponds[p].set) { ponds[p].set = true; ponds[p].y = Math.min(ponds[p].spill - 0.02, dry[c]); } j = c; }
    for (let j = 0; j < n; j++) { if (b.pond[j] < 0) low = Math.min(low, dry[j]); base[j] = low; }
    const sink = main ? main.y[nearest(main, b.x[n - 1], b.z[n - 1])] : s.pond[s.n - 1] >= 0 ? ponds[s.pond[s.n - 1]].y : 0;
    for (let j = 0; j < n; j++) base[j] = Math.max(base[j], sink);
    // rozlewiska: lustro na poziomie odpływu; kto pierwszy je policzy (potok główny — przed dopływami), ten ustala
    for (let j = n - 1; j >= 0; j--) {
      const p = b.pond[j]; if (p < 0) continue; base[j] = ponds[p].y; if (j && b.pond[j - 1] >= 0) continue;
      for (let q = j - 1, wet = true; q >= 0; q--) { if (wet && b.pond[q] < 0 && dry[q] < ponds[p].y) b.pond[q] = p; else wet = false; base[q] = Math.max(base[q], ponds[p].y); }
    }
    if (main) base[n - 1] = sink;
    b.y.set(base);
    // progi: stromy odcinek to prawie poziome stopnie i spadki między nimi; stopień leży na wysokości swojego dolnego końca
    for (let j = 0; j < n - 1;) {
      if (b.pond[j] >= 0) { j++; continue; }
      const W = 2 * b.bank[j], e = ahead(b, j, Math.max(8, 4 * W)), S0 = (base[j] - base[e]) / Math.max(1, b.s[e] - b.s[j]);
      if (S0 < STEPS.slope) { j++; continue; }
      let c = ahead(b, j, Math.min(W * (STEPS.near + (STEPS.far - STEPS.near) * roll(id, j)), STEPS.most / S0)); while (c > j + 1 && (base[j] - base[c] > STEPS.most || b.pond[c] >= 0)) c--;
      const above = j ? b.y[j - 1] : base[j], drop = above - base[c];
      if (drop < STEPS.least) { j++; continue; }
      for (let q = j; q <= c; q++) b.y[q] = base[c];
      if (j) b.falls.push({ i: j - 1, drop, v0: Math.sqrt(G * Math.cbrt((b.flow[j] / (2 * b.hw[j])) ** 2 / G)) });   // nad progiem woda ma prędkość krytyczną
      j = c + 1;
    }
    for (let j = 1; j < n; j++) b.y[j] = Math.min(b.y[j], b.y[j - 1]);
    // skarpy, piana i głębsza woda pod progami
    for (let j = 0; j < n; j++) { const e = ahead(b, j, 20), a = Math.max(0, j - (e - j)); b.steep[j] = 0.8 + 1.4 * smooth(0.1, 0.6, (base[a] - base[e]) / Math.max(1, b.s[e] - b.s[a])); }
    for (let j = 0; j < n; j++) { let d = 0; for (let q = Math.max(0, j - 2); q <= Math.min(n - 1, j + 2); q++) d = Math.max(d, hAt(b.x[q], b.z[q]) - b.y[q]); b.wide[j] = clamp(3 + 1.4 * d, 4, REACH - b.bank[j] - 0.5); }
    for (const f of b.falls) {
      const k = clamp(f.drop / 0.6), len = 1.2 + 0.9 * f.drop, dig = Math.min(1.5, 0.35 * f.drop);
      for (let j = f.i + 1; j < n && b.s[j] - b.s[f.i] < 5 * len; j++) { const d = b.s[j] - b.s[f.i + 1]; b.foam[j] = Math.max(b.foam[j], k * Math.exp(-d / len)); b.depth[j] += dig * Math.exp(-((d / (2.5 * b.bank[j])) ** 2)); }
      b.foam[f.i] = Math.max(b.foam[f.i], 0.35 * k);
    }
    for (let j = 1; j < n - 1; j++) { const a = Math.max(0, j - 3), e = Math.min(n - 1, j + 3); b.foam[j] = Math.max(b.foam[j], 0.5 * smooth(0.02, 0.2, (b.y[a] - b.y[e]) / Math.max(1, b.s[e] - b.s[a]))); }
    for (let j = 0; j < n; j++) { const k = bi(w(b.x[j])) + ',' + bi(w(b.z[j])); let a = bins.get(k); if (!a) bins.set(k, a = []); a.push(b, j); }
    return b;
  }
  // zakola: fala o długości 10,9·W i pas 2,7·W^1,1 (Leopold i Wolman 1960; W — szerokość koryta) na łagodnym biegu, na stromym
  // (od 4 %) prawie prosto; nieregularność — z ziarna. Źródło, ujście i rozlewiska zostają na miejscu, dopływ trafia w zakole
  function meander(s, P, main) {
    const n = P.length, off = new Float32Array(n), d = new Float64Array(n); let ph = roll(s.id, 3) * 6.283, len = 0;
    for (let j = 1; j < n; j++) d[j] = d[j - 1] + Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]);
    len = d[n - 1];
    for (let j = 1; j < n; j++) {
      const i = P[j][2], W = 2.7 * s.area[i] ** 0.352, wave = 10.9 * W, a = Math.max(0, i - 3), c = Math.min(s.n - 1, i + 4); let run = 0; for (let k = a; k < c; k++) run += Math.hypot(s.x[k + 1] - s.x[k], s.z[k + 1] - s.z[k]);
      ph += (d[j] - d[j - 1]) * 6.283 / wave * (1 + 0.45 * Math.sin(d[j] / wave * 2.1 + s.id) + 0.25 * Math.sin(d[j] / wave * 5.3 + 2 * s.id));
      const steep = smooth(0.01, 0.04, run ? (s.y[a] - s.y[c]) / run : 0), pond = s.pond[i] >= 0 || s.pond[Math.min(s.n - 1, i + 1)] >= 0 || s.pond[Math.max(0, i - 1)] >= 0;
      off[j] = pond ? 0 : 1.35 * W ** 1.1 * (1 - 0.8 * steep) * Math.sin(ph) * smooth(0, wave, d[j]) * smooth(0, wave, len - d[j]);
    }
    // wygładzone (przy rozlewiskach i zmianach spadku odchylenie narasta, nie skacze), prostopadle do biegu
    for (let q = 0; q < 2; q++) { const o = Float32Array.from(off); let sum = 0; const R = 4; for (let j = -R; j < n; j++) { if (j + R < n) sum += o[j + R]; if (j - R - 1 >= 0) sum -= o[j - R - 1]; if (j >= 0) off[j] = sum / (Math.min(n - 1, j + R) - Math.max(0, j - R) + 1); } }
    const X = P.map((p) => p[0]), Z = P.map((p) => p[1]); let ex = 0, ez = 0;
    if (main) {   // dopływ wpada tam, gdzie lustro większego potoku jest już nie wyżej niż jego własna dolina (najwyżej 150 m dalej)
      let k = nearest(main, X[n - 1], Z[n - 1]), lowest = Infinity; const s0 = main.s[k]; for (let j = Math.max(0, n - 90); j < n - 5; j++) lowest = Math.min(lowest, hAt(X[j], Z[j]) - 0.3);
      while (k < main.n - 2 && main.y[k] > lowest && main.s[k] - s0 < 150) k++; ex = near(main.x[k] - X[n - 1]); ez = near(main.z[k] - Z[n - 1]);
    }
    const reach = Math.max(40, 1.6 * Math.hypot(ex, ez));
    for (let j = 0; j < n; j++) { const a = Math.max(0, j - 4), c = Math.min(n - 1, j + 4), dx = X[c] - X[a], dz = Z[c] - Z[a], l = Math.hypot(dx, dz) || 1, e = 1 - smooth(0, reach, len - d[j]); P[j][0] -= dz / l * off[j] - ex * e; P[j][1] += dx / l * off[j] + ez * e; }
  }
  function ahead(b, j, d) { let e = j + 1; while (e < b.n - 1 && b.s[e] - b.s[j] < d) e++; return Math.min(e, b.n - 1); }
  const near = (d) => (wrap ? d - Math.round(d / L) * L : d);
  function nearest(b, x, z) { let k = 0, v = Infinity; for (let j = 0; j < b.n; j++) { const d = near(b.x[j] - x) ** 2 + near(b.z[j] - z) ** 2; if (d < v) { v = d; k = j; } } return k; }

  // koryta, których bieg przechodzi w kwadracie o boku 2r
  const ready = new Set();
  function need(x, z, r) {
    const out = new Set(), R = Math.min(Math.ceil((r + cell) / fb), nf), ix = Math.floor(x / fb), iz = Math.floor(z / fb), mf = (k) => (wrap ? ((k % nf) + nf) % nf : k);
    for (let a = -R; a <= R; a++) for (let c = -R; c <= R; c++) { const l = far.get(mf(ix + a) + ',' + mf(iz + c)); if (l) for (const id of l) out.add(id); }
    return out;
  }
  function prepare(x, z) { const k = Math.floor(w(x) / fb) + ',' + Math.floor(w(z) / fb); if (ready.has(k)) return; ready.add(k); for (const id of need(w(x), w(z), REACH)) build(id); }

  // najbliższy punkt koryta i odległość od osi; sąsiednie punkty dzieli prostopadła do biegu, więc próg jest ścianą w poprzek
  const hit = { b: null, j: 0, d: 0 };
  function find(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    prepare(x, z); const px = w(x), pz = w(z), ix = bi(px), iz = bi(pz); let best = null, bj = 0, v = REACH * REACH;
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
      const list = bins.get(m(ix + a) + ',' + m(iz + c)); if (!list) continue;
      for (let q = 0; q < list.length; q += 2) { const b = list[q], j = list[q + 1], dx = near(px - b.x[j]), dz = near(pz - b.z[j]), d = dx * dx + dz * dz; if (d < v) { v = d; best = b; bj = j; } }
    }
    if (!best) return null;
    hit.b = best; hit.j = bj; hit.d = across(best, bj, near(px - best.x[bj]), near(pz - best.z[bj])); return hit;
  }
  const api = {
    ponds, height: hAt, across, carve, get built() { return beds.filter(Boolean).length; },
    build,
    around(x, z, r) {
      const out = []; if (!Number.isFinite(x) || !Number.isFinite(z)) return out;
      for (const id of need(wrap ? w(x) : x, wrap ? w(z) : z, r)) out.push(build(id));
      return out;
    },
    at(x, z) {
      const f = find(x, z); if (!f || f.b.pond[f.j] >= 0) return null; const { b, j, d } = f;
      return { edge: d - b.hw[j], y: b.y[j], cut: carve(b, j, d, hAt(x, z)), foam: b.foam[j], speed: b.speed[j], flow: b.flow[j], dir: [b.tx[j], b.tz[j]] };
    },
    cut(x, z, h) { const f = find(x, z); return f && f.b.pond[f.j] < 0 ? carve(f.b, f.j, f.d, h ?? hAt(x, z)) : 0; },
    pondAt(x, z) {
      if (!ponds.length || !Number.isFinite(x) || !Number.isFinite(z)) return null; const i = Math.floor(w(x) / cell), j = Math.floor(w(z) / cell); if (i < 0 || j < 0 || i >= N || j >= N) return null;
      for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const q = wrap ? ((j + c + N) % N) * N + (i + a + N) % N : j + c < 0 || j + c >= N || i + a < 0 || i + a >= N ? -1 : (j + c) * N + i + a, p = q < 0 ? -1 : S.pondOf[q]; if (p >= 0 && ((!a && !c) || T.h[j * N + i] >= ponds[p].y)) return ponds[p]; }
      return null;
    },
    level(x, z) {
      const f = find(x, z); if (f && f.b.pond[f.j] < 0 && f.d < f.b.hw[f.j]) return f.b.y[f.j];
      const p = api.pondAt(x, z); if (!p) return null; settle(p); return hAt(x, z) < p.y ? p.y : null;
    },
  };
  // lustro rozlewiska ustala koryto, które z niego wypływa
  function settle(p) { if (p.set) return; const c = p.cells[0]; for (const id of need((c % N + 0.5) * cell, (((c / N) | 0) + 0.5) * cell, fb)) build(id); p.set = true; }
  api.settle = settle;
  return api;
}

// odległość od osi koryta: w pasie punktu — w poprzek biegu, poza nim — zwykła
export function across(b, j, dx, dz) { const a = Math.abs(dx * b.tx[j] + dz * b.tz[j]); return a < 0.6 ? Math.abs(dx * b.tz[j] - dz * b.tx[j]) : Math.hypot(dx, dz); }
// najwyższy możliwy grunt d metrów od osi: dno (parabola), brzeg do pełnego koryta, dalej skarpa
export function profile(b, j, d) {
  const hw = b.hw[j], B = b.bank[j], y = b.y[j];
  if (d < hw) return y - b.depth[j] * (1 - (d / hw) ** 2);
  return d < B ? y + b.free[j] * (d - hw) / (B - hw) : y + b.free[j] + (d - B) * b.steep[j];
}
// o ile obniżyć grunt o wysokości h: na zboczu stromszym niż skarpa wcięcie gaśnie z odległością, zamiast ciąć je w nieskończoność
export function carve(b, j, d, h) {
  let c = h - profile(b, j, d); const e = b.bank[j] + 0.5, r = 0.5 * smooth(b.hw[j], e, d); if (c < r) c = c > -r ? (c + r) ** 2 / (4 * r) : 0;   // krawędź skarpy zaokrąglona (pół metra)
  return c > 0 ? c * (1 - smooth(e, e + b.wide[j], d)) : 0;
}
