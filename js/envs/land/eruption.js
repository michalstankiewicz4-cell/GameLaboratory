// Erupcja wulkanu na terenie (właściciel, 2027-01-02): lawa z js/envs/land/lava-flow.js, jej mapa na karcie (wygląd: lava.js) i podniesiony grunt.
//   volcanoOf(T) → stożek, który wybucha (najwyższy na mapie), albo null
//   createEruption(T, V, ustawienia) → { uniforms, flow, tick(dt), lift(x, z) — o ile wyżej jest grunt [m], at(x, z), near(x, z, r), covered, time, reset(),
//     seek(s) — stan po s sekundach, steam() — miejsca, w których lawa wpada do wody, dispose() }
import * as THREE from '../../../vendor/three/three.module.js';
import { sampleHeight } from './landkit.js';
import { createLavaFlow, volcanoes } from './lava-flow.js';
import { cleanVolcano, lavaUniforms, NO_LAVA } from './lava.js';

export const volcanoOf = (T) => volcanoes(T)[0] || null;

const EVERY = 0.5;   // s — najczęściej tak odświeża się mapę na karcie
export function createEruption(T, V, opts = {}) {
  const O = cleanVolcano(opts), uniforms = lavaUniforms(); let flow = createLavaFlow(T, V, { rate: O.rate }), sent = -1, wait = 0, covered = 0;
  const N = flow.N, D = new Uint16Array(N * N * 4), tex = new THREE.DataTexture(D, N, N, THREE.RGBAFormat, THREE.HalfFloatType), H = THREE.DataUtils.toHalfFloat;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  uniforms.tLava.value = tex; uniforms.uLava4.value.set(V.x, V.z, N * flow.cell, 1); uniforms.uLavaT.value.y = T.wrap ? T.size : 0;
  // podniesienie gruntu do pokazania: w kraterze także komórki przy jeziorze mają poziom jego lustra (bywa ujemny), żeby brzeg był linią, nie schodami
  const R = new Float32Array(N * N), rim = []; { const L = flow.inLake, near = (k, r) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (L[k + b * N + a]) return true; return false; }; for (let j = 3; j < N - 3; j++) for (let i = 3; i < N - 3; i++) { const k = j * N + i; if (!L[k] && near(k, 2)) rim.push(k); } }
  const W = (v) => (T.wrap ? ((v % T.size) + T.size) % T.size : v), edge = Float32Array.from(rim, (k) => flow.lake.y - sampleHeight(T, W(flow.x0 + (k % N + 0.5) * flow.cell), W(flow.z0 + (((k / N) | 0) + 0.5) * flow.cell)));
  function send() {
    if (sent === flow.version) return; sent = flow.version; const { rise, vx, vz, skin } = flow.map; let n = 0; R.set(rise); rim.forEach((k, i) => { if (R[k] <= 0) R[k] = edge[i]; });
    for (let k = 0, q = 0; k < N * N; k++, q += 4) {
      const r = R[k]; if (r === 0) { if (D[q]) D[q] = D[q + 1] = D[q + 2] = D[q + 3] = 0; continue; } if (r > 0) n++;
      D[q] = H(r); D[q + 3] = H(r < 0 ? 0.55 : skin[k] / 1000);
      // w jeziorze lawa krąży powoli (założenie: do 0,3 m/s)
      if (flow.inLake[k]) { const a = (k % N) * 0.9 + Math.sin(((k / N) | 0) * 0.7) * 3; D[q + 1] = H(0.3 * Math.cos(a)); D[q + 2] = H(0.3 * Math.sin(a)); } else { D[q + 1] = H(vx[k]); D[q + 2] = H(vz[k]); }
    }
    covered = n; tex.needsUpdate = true;
  }
  const bilinear = (x, z) => {   // jak tekstura: wartości w środkach komórek
    const c = flow.cell, d = (v, o) => { const q = v - o; return (T.wrap ? q - Math.round(q / T.size) * T.size : q) / c + N / 2 - 0.5; }, fx = d(x, V.x), fz = d(z, V.z), i = Math.floor(fx), j = Math.floor(fz); if (!(i >= 2 && j >= 2 && i < N - 3 && j < N - 3)) return 0;
    const u = fx - i, v = fz - j, k = j * N + i, r = R; return Math.max(0, (r[k] * (1 - u) + r[k + 1] * u) * (1 - v) + (r[k + N] * (1 - u) + r[k + N + 1] * u) * v);
  };
  const start = () => { flow.step(O.hours * 3600); send(); };
  start();
  return {
    uniforms, opts: O, get flow() { return flow; }, get covered() { return covered; }, get time() { return flow.time; },
    tick(dt) { uniforms.uLavaT.value.x += dt; wait += dt; flow.step(dt * O.pace); if (wait >= EVERY) { wait = 0; send(); } },
    lift: bilinear, at: (x, z) => flow.at(x, z),
    near(x, z, r) { const d = (v, o) => { const q = v - o; return T.wrap ? q - Math.round(q / T.size) * T.size : q; }; return Math.hypot(d(x, flow.vent.x), d(z, flow.vent.z)) < flow.reach + r || Math.hypot(d(x, V.x), d(z, V.z)) < flow.lake.r + r; },
    reset() { flow = createLavaFlow(T, V, { rate: O.rate }); start(); },
    seek(s) { if (!Number.isFinite(s) || s < 0) return; s = Math.min(s, 3600 * 24 * 30); if (s < flow.time) flow = createLavaFlow(T, V, { rate: O.rate }); flow.step(s - flow.time); send(); },   // zapis gry: ten sam czas daje tę samą lawę
    // para: najwyżej dwa ogniska, tam gdzie gorącej lawy w wodzie jest najwięcej
    steam() {
      const P = flow.sea, out = []; let left = P; for (let i = 0; i < 2 && left.length > 2; i++) { let b = null, n = 0; for (let q = 0; q < left.length; q += Math.max(1, left.length >> 4)) { const c = left[q], m = left.filter((o) => Math.hypot(o.x - c.x, o.z - c.z) < 90); if (m.length > n) { n = m.length; b = m; } } if (!b) break; const x = b.reduce((a, o) => a + o.x, 0) / b.length, z = b.reduce((a, o) => a + o.z, 0) / b.length; out.push({ x, z, cells: n }); left = left.filter((o) => Math.hypot(o.x - x, o.z - z) > 200); }
      return out;
    },
    dispose() { tex.dispose(); uniforms.tLava.value = NO_LAVA(); uniforms.uLava4.value.w = 0; },
  };
}
