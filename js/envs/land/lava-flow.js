// Lawa płynąca z wulkanu (właściciel, 2027-01-02): ile jej jest, jak gorąca i jak szybko płynie w każdym miejscu zbocza. Same dane:
// bez Three.js, bez rysowania, działa w node. Obraz i grunt — lava.js, liczby i założenia — docs/labs/land.md, „Volcano”.
// Lawa to ciecz Binghama: rusza dopiero, gdy jest dość gruba na danym spadku, a stygnąc gęstnieje i staje (wzór strumienia jak
// w MAGFLOW / GPUFLOW, ciepło i lepkość jak we FLOWGO). Zastygła zostaje skałą, a następna spływa po niej.
//
// volcanoes(T) → [{ x, z, r — promień stożka, crater — promień krateru, top [m] }] — stożki biomu wulkanów, od najwyższego
// createLavaFlow(T, V, { rate m³/s, seed }) → {
//   step(s) — o tyle sekund dalej (stałe kroki DT, więc ten sam czas daje ten sam wynik), time, volume [m³], reach — najdalej od otworu [m]
//   at(x, z) → { rise — o ile podniósł się grunt [m], depth — płynnej [m], temp °C, skin °C — skorupa, speed m/s, flow [x, z] } albo null
//   map, N, cell, x0, z0 — siatka: rise, vx, vz, skin (Float32Array N × N); lake { x, z, r, y }; vent { x, z }; sea — komórki, w których wpada do wody; version
// }
import { sampleHeight } from './landkit.js';
import { volcanoCones } from './regionkit.js';

// stałe: bazalt Etny
export const LAVA = {
  rho: 2600, erupt: 1360, solid: 1143,   // kg/m³, K, K — gęstość, temperatura wypływu i krzepnięcia (GPUFLOW, lawy a’a)
  heat: 1225, latent: 3.5e5,             // J/(kg·K) — bazalt (FLOWGO); J/kg — ciepło krystalizacji
  emissivity: 0.95, water: 0.05,         // FLOWGO; % wagi wody w stopie (GPUFLOW)
  phi: 0.15, pack: 1 / 1.51,             // udział kryształów na wypływie (założenie) i najgęstsze upakowanie (FLOWGO)
  crust: 0.9, tear: 0.16,                // skorupa zakrywa 0,9·e^(−0,16·v) powierzchni (FLOWGO)
};
const G = 9.81, SIGMA = 5.67e-8, AIR = 288, CELL = 10, MOST = 640, DT = 5;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// skorupa: temperatura [°C] po t godzinach (Hon i in. 1994, Kilauea)
export const skinTemp = (hours) => clamp(303 - 60.8 * Math.log(Math.max(hours, 2e-6)), 15, LAVA.erupt - 273);
const phiOf = (T) => clamp(LAVA.phi + (LAVA.pack - LAVA.phi) * 0.98 * (LAVA.erupt - T) / (LAVA.erupt - LAVA.solid), LAVA.phi, LAVA.pack * 0.98);
// lepkość stopu (Giordano i Dingwell 2003, Etna) razy wpływ kryształów (Einstein–Roscoe) [Pa·s]; granica płynięcia (Dragoni 1989, FLOWGO) [Pa]
export const viscosity = (T) => 10 ** (-4.643 + (5812.44 - 427.04 * LAVA.water) / (T - 499.31 + 28.74 * Math.log(LAVA.water))) * (1 - phiOf(T) / LAVA.pack) ** -2.5;
export const yieldStress = (T) => 6500 * phiOf(T) ** 2.85 + 0.01 * (Math.exp(0.08 * (LAVA.erupt - T)) - 1);
// tablice co 1 K: te same wzory, szybciej
const TAB = LAVA.erupt - LAVA.solid + 2, ETA = Float64Array.from({ length: TAB }, (_, i) => viscosity(LAVA.solid + i)), TAU = Float64Array.from({ length: TAB }, (_, i) => yieldStress(LAVA.solid + i));

export function volcanoes(T) {
  if (!T || !T.biomes || T.shape === 'planet') return [];
  return volcanoCones(T).map((v) => ({ ...v, top: sampleHeight(T, v.x, v.z) })).filter((v) => v.top > 60).sort((a, b) => b.top - a.top);
}

export function createLavaFlow(T, V, { rate = 10, seed = T.seed | 0 } = {}) {
  if (!(Number.isFinite(rate) && rate > 0 && rate <= 1000)) throw new Error('lava: rate — cubic metres a second, above 0 and at most 1000');
  const L = T.size, N = Math.min(MOST, Math.floor(L / CELL)), M = N * N, x0 = V.x - N * CELL / 2, z0 = V.z - N * CELL / 2, w = (v) => (T.wrap ? ((v % L) + L) % L : v);
  const F = () => new Float32Array(M), bed = F(), deep = F(), temp = F(), age = F(), rock = F(), was = F(), vx = F(), vz = F(), rise = F(), skin = F();
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { was[k] = bed[k] = sampleHeight(T, w(x0 + (i + 0.5) * CELL), w(z0 + (j + 0.5) * CELL)); skin[k] = 15; }
  const at = (x, z) => { const d = (v, c) => { const q = v - c; return T.wrap ? q - Math.round(q / L) * L : q; }, i = Math.floor((d(x, V.x) + N * CELL / 2) / CELL), j = Math.floor((d(z, V.z) + N * CELL / 2) / CELL); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
  // krater: jezioro lawy do jednej czwartej głębokości; otwór — na zboczu tuż pod najniższym miejscem wału (założenia)
  let rim = Infinity, dir = 0; const floor = sampleHeight(T, w(V.x), w(V.z));
  for (let a = 0; a < 48; a++) { const t = (a + 0.37 * ((seed * 7) % 5)) / 48 * 2 * Math.PI, h = sampleHeight(T, w(V.x + Math.cos(t) * V.crater), w(V.z + Math.sin(t) * V.crater)); if (h < rim) { rim = h; dir = t; } }
  const lake = { x: V.x, z: V.z, y: floor + Math.max(2, 0.25 * (rim - floor)), r: 0 }, vent = { x: V.x + Math.cos(dir) * V.crater * 2, z: V.z + Math.sin(dir) * V.crater * 2 };
  const inLake = new Uint8Array(M); { const c = at(V.x, V.z), todo = [c]; if (c >= 0) inLake[c] = 1; for (let q = 0; q < todo.length; q++) { const k = todo[q]; lake.r = Math.max(lake.r, Math.hypot(k % N - c % N, ((k / N) | 0) - ((c / N) | 0)) * CELL); for (const o of [k - 1, k + 1, k - N, k + N]) if (o >= 0 && o < M && !inLake[o] && bed[o] < lake.y && Math.hypot(o % N - c % N, ((o / N) | 0) - ((c / N) | 0)) * CELL < V.crater * 1.5) { inLake[o] = 1; todo.push(o); } } }
  for (let k = 0; k < M; k++) if (inLake[k]) { rise[k] = lake.y - bed[k]; skin[k] = 620; bed[k] = lake.y; was[k] = lake.y - rise[k]; rock[k] = rise[k]; }
  const src = []; { const c = at(vent.x, vent.z), ci = c % N, cj = (c / N) | 0; for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) src.push((cj + e) * N + ci + a); }
  // komórki z płynną lawą
  let live = new Int32Array(4096), n = 0, time = 0, left = 0, reach = 0, version = 0; const on = new Uint8Array(M), isSrc = new Uint8Array(M), sea = new Map();
  for (const k of src) isSrc[k] = 1;
  const wake = (k) => { if (on[k]) return; on[k] = 1; if (n === live.length) { const b = new Int32Array(n * 2); b.set(live); live = b; } live[n++] = k; };
  for (const k of src) wake(k);
  // ściany między komórkami: b = a + 1 (x) albo a + N (z); strumień [m²/s], dodatni — z a do b
  let fa = new Int32Array(8192), fq = new Float64Array(8192), nf = 0; const out = F(), K1 = LAVA.rho * G, PER = DT / CELL;
  // Bingham: q = ρ g S h³ / 3η · (1 − 3/2·hc/h + 1/2·(hc/h)³), hc = τ / (ρ g S); S — spadek powierzchni w obu kierunkach
  function face(a, step, side) {
    const b = a + step, Ha = bed[a] + deep[a], Hb = bed[b] + deep[b], d = Ha - Hb, up = d > 0 ? a : b, h = deep[up]; if (h < 1e-3 || d === 0) return;
    const sn = d / CELL, st = (bed[a - side] + deep[a - side] + bed[b - side] + deep[b - side] - bed[a + side] - deep[a + side] - bed[b + side] - deep[b + side]) / (4 * CELL), S = Math.sqrt(sn * sn + st * st), i = Math.max(0, Math.min(TAB - 1, Math.round(temp[up] - LAVA.solid))), r = TAU[i] / (K1 * S * h); if (r >= 1) return;
    let q = K1 * S * h * h * h / (3 * ETA[i]) * (1 - 1.5 * r + 0.5 * r * r * r) * (d > 0 ? d : -d) / CELL / S;
    const most = (d > 0 ? d : -d) / 4 / PER; if (q > most) q = most;   // krok nie przelewa więcej, niż wyrównałoby powierzchnię
    if (nf === fa.length) { const x = new Int32Array(nf * 2), y = new Float64Array(nf * 2); x.set(fa); y.set(fq); fa = x; fq = y; }
    out[up] += q; fa[nf] = step === 1 ? a : -a; fq[nf++] = d > 0 ? q : -q;
  }
  const dh = new Float64Array(M), dq = new Float64Array(M), da = new Float64Array(M);
  const COOL = 4, CAP = LAVA.rho * (LAVA.heat + LAVA.latent * (LAVA.pack * 0.98 - LAVA.phi) / (LAVA.erupt - LAVA.solid)); let beat = 0;   // stygnięcie co czwarty krok
  function tick() {
    nf = 0; const m = n; for (let q = 0; q < m; q++) { const k = live[q]; vx[k] = vz[k] = out[k] = 0; }
    for (let q = 0; q < m; q++) {
      const k = live[q], i = k % N; if (i < 2 || i > N - 3 || k < 2 * N || k >= M - 2 * N) continue;
      face(k, 1, N); face(k, N, 1); if (!on[k - 1]) face(k - 1, 1, N); if (!on[k - N]) face(k - N, N, 1);
    }
    for (let q = 0; q < nf; q++) {
      const ax = fa[q] >= 0, a = ax ? fa[q] : -fa[q], b = ax ? a + 1 : a + N, f = fq[q], up = f > 0 ? a : b, dn = f > 0 ? b : a, h = deep[up], lim = h / PER;   // z komórki wypływa najwyżej tyle, ile w niej jest
      const Q = (f > 0 ? f : -f) * (out[up] > lim ? lim / out[up] : 1), m1 = Q * PER; if (!on[dn]) { wake(dn); vx[dn] = vz[dn] = out[dn] = 0; }
      dh[up] -= m1; dh[dn] += m1; dq[up] -= m1 * temp[up]; dq[dn] += m1 * temp[up]; da[up] -= m1 * age[up]; da[dn] += m1 * age[up];
      const v = (f > 0 ? Q : -Q) / h * 0.5; if (ax) { vx[a] += v; vx[b] += v; } else { vz[a] += v; vz[b] += v; }
    }
    const pour = rate * DT / (src.length * CELL * CELL); for (const k of src) { dh[k] += pour; dq[k] += pour * LAVA.erupt; }
    const cold = ++beat % COOL === 0, dt = DT * COOL; let z = 0;
    for (let q = 0; q < n; q++) {
      const k = live[q], h = deep[k], g = h + dh[k];
      if (g > 1e-5) { let K = (h * temp[k] + dq[k]) / g; temp[k] = K > LAVA.erupt ? LAVA.erupt : K; const A = (h * age[k] + da[k]) / g; age[k] = (A > 0 ? A : 0) + DT; deep[k] = g; } else deep[k] = 0;
      dh[k] = 0; dq[k] = 0; da[k] = 0; const H = deep[k]; if (H === 0 && !isSrc[k]) { on[k] = 0; vx[k] = vz[k] = 0; continue; }
      if (cold && H > 0) {
        // promieniują gorące szczeliny i skorupa (FLOWGO); pod wodą szybciej (założenie: 50 razy)
        const v = Math.sqrt(vx[k] * vx[k] + vz[k] * vz[k]), f = LAVA.crust * Math.exp(-LAVA.tear * v), Ts = skinTemp(age[k] / 3600) + 273, K = temp[k], a2 = Ts * Ts, b2 = K * K;
        let Q = LAVA.emissivity * SIGMA * (f * a2 * a2 + (1 - f) * b2 * b2 - AIR ** 4); if (bed[k] < 0) { Q *= 50; if (v > 0.01) sea.set(k, time); }
        temp[k] = K - Q * dt / (CAP * H); skin[k] = Ts - 273;
        if (temp[k] <= LAVA.solid && !isSrc[k]) { rock[k] += H; bed[k] += H; deep[k] = 0; on[k] = 0; vx[k] = vz[k] = 0; rise[k] = bed[k] - was[k]; continue; }
        if (H > 0.2) { const dx = (k % N + 0.5) * CELL + x0 - vent.x, dz = (((k / N) | 0) + 0.5) * CELL + z0 - vent.z, d = dx * dx + dz * dz; if (d > reach * reach) reach = Math.sqrt(d); }
      }
      rise[k] = bed[k] + H - was[k]; live[z++] = k;
    }
    n = z; time += DT; version++;
  }
  // skorupa skały, która już stanęła, stygnie dalej
  let cooled = 0; function cool() { const s = time - cooled; if (s < 60) return; cooled = time; for (let k = 0; k < M; k++) if (rock[k] > 0 && !on[k] && !inLake[k]) { age[k] += s; skin[k] = skinTemp(age[k] / 3600); } for (const [k, t] of sea) if (time - t > 600) sea.delete(k); }
  return {
    N, cell: CELL, x0, z0, map: { rise, vx, vz, skin }, lake, vent, inLake, volcano: V, rate,
    get time() { return time; }, get volume() { let s = 0; for (let k = 0; k < M; k++) if (!inLake[k]) s += rise[k]; return s * CELL * CELL; }, get reach() { return reach; }, get live() { return n; }, get version() { return version; },
    get sea() { return [...sea.keys()].map((k) => ({ x: x0 + (k % N + 0.5) * CELL, z: z0 + (((k / N) | 0) + 0.5) * CELL })); },
    step(s) { left += Number.isFinite(s) && s > 0 ? s : 0; let did = false; while (left >= DT) { left -= DT; tick(); did = true; if (time % 60 === 0) cool(); } return did; },
    at(x, z) {
      if (!Number.isFinite(x) || !Number.isFinite(z)) return null; const k = at(x, z); if (k < 0 || !(rise[k] > 0.02)) return null;
      return { rise: rise[k], depth: inLake[k] ? rise[k] : deep[k], temp: inLake[k] ? LAVA.erupt - 273 : deep[k] > 0 ? temp[k] - 273 : skin[k], skin: skin[k], speed: Math.hypot(vx[k], vz[k]), flow: [vx[k], vz[k]] };
    },
  };
}
