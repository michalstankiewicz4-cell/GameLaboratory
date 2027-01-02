// Bieg potoków na lądzie (właściciel, 2027-01-01): gdzie z terenu spływa woda, ile jej jest i jak szeroko płynie. Same
// dane, bez rysowania (koryto i progi — streambed.js, woda — js/envs/water/streamwater.js). Działa na każdym lądzie LandKit / RegionKit,
// także rzeźbionym przez rzeki (fluvial.js); niczego w terenie nie zmienia. Bez Three.js, bez DOM, działa w node.
// Skąd liczby i co jest założeniem: docs/labs/land.md, „Streams”.
//
// findStreams(T, { from }) → { streams, length, land, density, from, cells } — liczony raz, na żądanie (512² — ok. 0,3 s)
//   from — od jakiej zlewni [m²] zaczyna się potok
//   ponds: [{ y (próg, przez który się przelewa), depth, cells }] i pondOf (Int32Array na siatce, −1 — nie ma) — rozlewiska na
//     drodze potoku głębsze niż 0,3 m; płytsze to progi siatki, potok się przez nie wcina
//   stream: { id, order (rząd Strahlera), to (id potoku, do którego wpada, albo null), at (numer punktu na tamtym), mouth
//     ('stream' | rodzaj wody RegionKit: 'ocean', 'lake', 'river'… | 'edge' — za brzeg mapy | 'hollow' — kotlina
//     bez odpływu do morza), length [m], n,
//     x, z, y, pool, pond (numer rozlewiska albo −1), area, flow, width, depth, speed — tablice po n punktów, od źródła do ujścia }
//     x, z [m] bez zawijania (na mapie zawijanej mogą wyjść za brzeg — wtedy to ten sam punkt po drugiej stronie);
//     y — dno doliny albo lustro rozlewiska [m nad morzem], nigdy nie rośnie z biegiem; pool — głębokość rozlewiska [m];
//     area — zlewnia [km²]; flow — średni przepływ [m³/s]; width, depth [m] i speed [m/s] — woda przy średnim przepływie
// streamAt(S, x, z, max = 150) → najbliższy potok: { stream, i, dist, x, z, y, dir [x, z], area, flow, width, depth, speed } albo null
// channel(area km², flow m³/s, slope) → { width, depth, speed, full: { width, depth, speed, flow } } — koryto i woda w nim
import { network } from './fluvial.js';
import { fbm } from './landkit.js';
import { BIOME_ORDER, BODY_ORDER } from './regionkit.js';

// odpływ jednostkowy [l/s z km²]: niziny → góry, rośnie z wysokością; źródło stałego potoku — zlewnia [m²]
export const RUNOFF = { low: 5.5, high: 25, top: 800, from: 2.5e5 };
// na pustyni stałych potoków nie ma (założenie)
const DRY = { desert: 0 };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function channel(area, flow, slope) {
  // koryto pełne po brzegi z wielkości zlewni (Bieger i in. 2015), prędkość — Manning z szorstkością Jarretta (1984)
  const W = 2.7 * area ** 0.352, H = 0.3 * area ** 0.213, R = W * H / (W + 2 * H), S = clamp(slope, 2e-3, 0.5);
  const V = R ** (2 / 3) * Math.sqrt(S) / (0.32 * S ** 0.38 * R ** -0.16), Q = W * H * V;
  // mniej wody w tym samym korycie: węziej, płycej i wolniej (Leopold i Maddock 1953: 0,26 + 0,40 + 0,34 = 1)
  const r = Math.min(1, flow / Q);
  return { width: W * r ** 0.26, depth: H * r ** 0.4, speed: V * r ** 0.34, full: { width: W, depth: H, speed: V, flow: Q } };
}

const NONE = (T, from) => ({ streams: [], length: 0, land: 0, density: 0, from, cells: T.res, size: T.size, wrap: T.wrap, ponds: [], pondOf: null, bins: null });
export function findStreams(T, { from = RUNOFF.from } = {}) {
  if (!(Number.isFinite(from) && from > 0)) throw new Error('streams: from — the catchment of a spring in m², above 0');
  if (T.shape === 'planet') return NONE(T, from);   // liczby odpływu są ziemskie
  const N = T.res, M = N * N, cell = T.cell, c2 = cell * cell, h = T.h, z = Float64Array.from(h), up = new Uint8Array(M);
  let land = 0, low = 0; for (let i = 0; i < M; i++) { if (h[i] > 0) { up[i] = 1; land++; } if (h[i] < h[low]) low = i; }
  if (!land) return NONE(T, from);
  const sea = land < M;
  // mapa z brzegiem: za nim jest morze (chyba że brzegiem są góry), więc potok wypływa za mapę
  const rim = !T.wrap && T.barrier !== 'mountains'; if (rim) for (let k = 0; k < N; k++) up[k] = up[(N - 1) * N + k] = up[k * N] = up[k * N + N - 1] = 0;
  if (!sea) for (let i = 0; i < M; i++) if (h[i] <= h[low] + 1e-3) up[i] = 0;   // sam ląd: woda zbiera się w najniższych kotlinach
  // na gładkiej równinie (bez zmian spadku) woda szłaby po linii siatki: tam kierunek daje łagodne falowanie gruntu z ziarna
  // mapy, tym większe, im większy spadek (założenie). Tylko do wyboru drogi: poziomy liczą się z prawdziwych wysokości
  const net = network(N, T.wrap), { rcv, ord, nb } = net, F = Math.max(2, Math.round(T.size / 700)), swing = T.size / F / (2 * Math.PI) * 4;
  for (let i = 0; i < M; i++) {
    if (!up[i]) continue;
    const a = nb[i * 8], b = nb[i * 8 + 1], c = nb[i * 8 + 2], d = nb[i * 8 + 3]; if (a < 0 || b < 0 || c < 0 || d < 0) continue;
    const flat = 1 - (Math.abs(h[a] + h[b] - 2 * h[i]) + Math.abs(h[c] + h[d] - 2 * h[i])) / cell / 0.003; if (flat <= 0) continue;
    z[i] += flat * (0.3 + Math.hypot(h[a] - h[b], h[c] - h[d]) / (2 * cell) * swing) * fbm((i % N + 0.5) / N, (((i / N) | 0) + 0.5) / N, F, 3, 0.45, (T.seed | 0) + 61);
  }
  const on = net.route(z, up, cell, null), level = new Float32Array(M);
  for (let q = 0; q < on; q++) { const i = ord[q], r = rcv[i]; level[i] = r === i ? h[i] : Math.max(h[i], level[r]); }   // lustro wody: dno albo próg, przez który kotlina się przelewa
  // zlewnia (cała i ta, z której coś płynie) i średni przepływ — sumowane z biegiem
  const B = T.biomes && T.biomes.w, K = BIOME_ORDER.length, area = new Float64Array(M), wet = new Float64Array(M), flow = new Float64Array(M);
  for (let i = 0; i < M; i++) {
    if (!up[i]) continue;
    let d = 1; if (B) for (const b in DRY) d -= (1 - DRY[b]) * (B[i * K + BIOME_ORDER.indexOf(b)] || 0);
    area[i] = c2; wet[i] = c2 * clamp(d, 0, 1); flow[i] = wet[i] * 1e-6 * (RUNOFF.low + (RUNOFF.high - RUNOFF.low) * clamp(h[i] / RUNOFF.top, 0, 1)) / 1000;
  }
  for (let q = on - 1; q >= 0; q--) { const i = ord[q], r = rcv[i]; if (r !== i) { area[r] += area[i]; wet[r] += wet[i]; flow[r] += flow[i]; } }
  // komórki z potokiem; główny dopływ każdej (największa zlewnia) i rząd Strahlera
  const is = (i) => up[i] && wet[i] >= from, main = new Int32Array(M).fill(-1), order = new Uint8Array(M), ties = new Uint8Array(M);
  for (let q = on - 1; q >= 0; q--) {
    const i = ord[q]; if (!is(i)) continue;
    if (!order[i]) order[i] = 1; else if (ties[i] > 1) order[i]++;
    const r = rcv[i]; if (r === i || !is(r)) continue;
    if (main[r] < 0 || area[i] > area[main[r]]) main[r] = i;
    if (order[i] > order[r]) { order[r] = order[i]; ties[r] = 1; } else if (order[i] === order[r]) ties[r]++;
  }
  // od ujścia w górę głównym dopływem; pozostałe dopływy to osobne potoki
  const streams = [], where = new Int32Array(M).fill(-1), at = new Int32Array(M), todo = [];
  for (let q = 0; q < on; q++) { const i = ord[q], r = rcv[i]; if (is(i) && (r === i || !is(r))) todo.push(i); }
  const into = []; for (let q = 0; q < on; q++) { const i = ord[q], r = rcv[i]; if (is(i) && r !== i && is(r) && main[r] !== i) into.push(i); }
  const w = T.regions && T.regions.w, NB = BODY_ORDER.length;
  const mouthOf = (r) => { if (rim && h[r] > 0) return 'edge'; if (!sea) return 'hollow'; if (!w) return 'ocean'; let b = 0; for (let k = 1; k < NB; k++) if (w[r * NB + k] > w[r * NB + b]) b = k; return BODY_ORDER[b]; };
  for (const end of [...todo, ...into]) {
    const path = []; for (let i = end; i >= 0; i = main[i]) path.push(i);
    path.reverse(); const r = rcv[end], joins = is(r) && r !== end, id = streams.length;
    path.forEach((i, k) => { where[i] = id; at[i] = k; });
    if (r !== end) path.push(r);   // ostatni punkt: brzeg morza albo miejsce na większym potoku
    streams.push({ id, order: order[end], to: joins ? r : null, at: 0, mouth: joins ? 'stream' : mouthOf(r), path });
  }
  for (const s of streams) if (s.to !== null) { const r = s.to; s.to = where[r]; s.at = at[r]; }
  // rozlewiska: zalane komórki o wspólnym lustrze, przez które idzie potok
  const ponds = [], pondOf = new Int32Array(M).fill(-1);
  for (const s of streams) for (const i of s.path) {
    if (pondOf[i] !== -1 || !up[i] || level[i] - h[i] <= 0.05) continue;
    const cells = [i], lv = level[i], id = ponds.length; let deep = 0; pondOf[i] = id;
    for (let q = 0; q < cells.length; q++) { const c = cells[q]; deep = Math.max(deep, lv - h[c]); for (let k = 0; k < 8; k++) { const o = nb[c * 8 + k]; if (o >= 0 && pondOf[o] === -1 && up[o] && Math.abs(level[o] - lv) < 1e-3 && lv - h[o] > 0.02) { pondOf[o] = id; cells.push(o); } } }
    if (deep >= 0.3) ponds.push({ y: lv, depth: deep, cells: Int32Array.from(cells) }); else for (const c of cells) pondOf[c] = -2;
  }
  for (let i = 0; i < M; i++) if (pondOf[i] < 0) pondOf[i] = -1;
  // współrzędne bez zawijania, wygładzone: z siatki wychodzą schodki w ośmiu kierunkach
  const near = (d) => (T.wrap ? (d > N / 2 ? d - N : d < -N / 2 ? d + N : d) : d), KER = [1, 2, 3, 2, 1];
  const soft = (a, n) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) { let v = 0, k = 0; const m = Math.min(2, i, n - 1 - i); for (let d = -m; d <= m; d++) { v += a[i + d] * KER[d + 2]; k += KER[d + 2]; } o[i] = v / k; } return o; };
  let total = 0;
  for (const s of streams) {
    const P = s.path, n = P.length, X = new Float64Array(n), Z = new Float64Array(n), Y = new Float64Array(n);
    for (let i = 0; i < n; i++) { const px = P[i] % N, pz = (P[i] / N) | 0; X[i] = i ? X[i - 1] + near(px - P[i - 1] % N) : px; Z[i] = i ? Z[i - 1] + near(pz - ((P[i - 1] / N) | 0)) : pz; Y[i] = Math.max(0, level[P[i]]); }
    for (let i = 1; i < n; i++) Y[i] = Math.min(Y[i], Y[i - 1]);
    Object.assign(s, { n, x: soft(X, n).map((v) => (v + 0.5) * cell), z: soft(Z, n).map((v) => (v + 0.5) * cell), y: soft(Y, n) });
    for (const k of ['pool', 'area', 'flow', 'width', 'depth', 'speed']) s[k] = new Float32Array(n);
  }
  for (const s of streams) {
    const P = s.path, n = s.n; s.pond = Int32Array.from(P, (i) => pondOf[i]);
    if (s.to !== null) {   // dopływ kończy się dokładnie na (wygładzonym) większym potoku
      const o = streams[s.to], k = T.wrap ? T.size : 0, e = n - 1, fit = (a, b) => (k ? a + Math.round((b - a) / k) * k : a);
      s.x[e] = fit(o.x[s.at], s.x[e]); s.z[e] = fit(o.z[s.at], s.z[e]); s.y[e] = Math.min(o.y[s.at], n > 1 ? s.y[n - 2] : Infinity);
    }
    s.length = 0;
    for (let i = 0; i < n; i++) {
      const q = i === n - 1 && n > 1 ? P[n - 2] : P[i];   // w ujściu — tyle wody, ile doszło
      const a = Math.max(0, i - 3), b = Math.min(n - 1, i + 3); let run = 0; for (let k = a; k < b; k++) run += Math.hypot(s.x[k + 1] - s.x[k], s.z[k + 1] - s.z[k]);
      const c = channel(area[q] * 1e-6, flow[q], run > 0 ? (s.y[a] - s.y[b]) / run : 0);
      s.pool[i] = up[P[i]] ? level[P[i]] - h[P[i]] : 0; s.area[i] = area[q] * 1e-6; s.flow[i] = flow[q]; s.width[i] = c.width; s.depth[i] = c.depth; s.speed[i] = c.speed;
      if (i) s.length += Math.hypot(s.x[i] - s.x[i - 1], s.z[i] - s.z[i - 1]);
    }
    for (let i = 0; i < n; i++) if (s.pool[i] < 0.05) s.pool[i] = 0;   // drobne progi siatki to nie rozlewisko
    total += s.length; delete s.path;
  }
  return { streams, length: total, land: land * c2, density: total / (land * c2) * 1000, from, cells: N, size: T.size, wrap: T.wrap, ponds, pondOf, bins: null };
}

const BIN = 100;   // m — bok kratki spisu punktów (liczony przy pierwszym pytaniu)
export function streamAt(S, x, z, max = 150) {
  if (!S || !S.streams.length || !Number.isFinite(x) || !Number.isFinite(z) || !(max > 0)) return null;
  const L = S.size, nb = Math.max(1, Math.floor(L / BIN)), bin = L / nb, w = (v) => (S.wrap ? ((v % L) + L) % L : v), bi = (v) => Math.floor(v / bin), m = (k) => (S.wrap ? ((k % nb) + nb) % nb : k);
  if (!S.bins) { S.bins = new Map(); for (const s of S.streams) for (let i = 0; i < s.n; i++) { const k = bi(w(s.x[i])) + ',' + bi(w(s.z[i])); let a = S.bins.get(k); if (!a) S.bins.set(k, a = []); a.push(s, i); } }
  const px = w(x), pz = w(z), near = (d) => (S.wrap ? d - Math.round(d / L) * L : d), R = Math.min(Math.ceil((max + 50) / bin), S.wrap ? nb >> 1 : 1e3), ix = bi(px), iz = bi(pz), done = new Set();
  let best = null, bd = max * max;
  for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) {
    const key = m(ix + a) + ',' + m(iz + b); if (done.has(key)) continue; done.add(key);
    const list = S.bins.get(key); if (!list) continue;
    for (let q = 0; q < list.length; q += 2) for (const i of [list[q + 1] - 1, list[q + 1]]) {   // odcinki po obu stronach punktu
      const s = list[q]; if (i < 0 || i + 1 >= s.n) continue;
      const ax = near(s.x[i] - px), az = near(s.z[i] - pz), dx = s.x[i + 1] - s.x[i], dz = s.z[i + 1] - s.z[i], l2 = dx * dx + dz * dz, t = l2 ? clamp(-(ax * dx + az * dz) / l2, 0, 1) : 0, d = (ax + dx * t) ** 2 + (az + dz * t) ** 2;
      if (d < bd) { bd = d; best = { s, i, t, dx, dz, l: Math.sqrt(l2) || 1 }; }
    }
  }
  if (!best) return null;
  const { s, i, t, dx, dz, l } = best, mix = (k) => s[k][i] + (s[k][i + 1] - s[k][i]) * t;
  return { stream: s.id, i, dist: Math.sqrt(bd), x: w(s.x[i] + dx * t), z: w(s.z[i] + dz * t), y: mix('y'), dir: [dx / l, dz / l], area: mix('area'), flow: mix('flow'), width: mix('width'), depth: mix('depth'), speed: mix('speed') };
}
