// Drobna rzeźba (relief.js) na karcie: poziomy szczegółu wokół kamery. Każdy poziom to okno LEVEL_N × LEVEL_N punktów, pierwszy co 0,5 m, każdy następny
// dwa razy rzadszy i dwa razy szerszy; dalej jest sama mapa. Przy ruchu dolicza się tylko nowy brzeg okna (pamięć zawija się w kółko), w osobnym wątku.
// Brzeg poziomu przechodzi płynnie w następny, więc siatki poziomów pasują do siebie bez szpar i bez skoku szczegółu.
//   createFineGround(T) → { uniforms, levels: [{ step, half, x, z, on }] (środek na mapie), update(x, z, up, now) — true, gdy coś się zmieniło; up — jak wysoko
//                           nad gruntem jest kamera (z wysoka gęste poziomy są niepotrzebne), now — liczyć od razu, bez wątku
//                           range(k, x0, z0, x1, z1) — najniżej i najwyżej w prostokącie, ready, dispose() }
//   GLSL_FINE           vec3 gnd(vec2 xz) — wysokość i jej pochodne po x i z w miejscu świata; float gndH(vec2 xz); float gndStep(vec2 xz) — oczko poziomu [m]
// Wymaga GLSL_LAND (landkit.js). Opis: docs/labs/land.md, „Fine relief”.
import * as THREE from '../../../vendor/three/three.module.js';
import { fineRelief } from './relief.js';
import { patch } from './finepatch.js';

export const LEVEL_N = 512, LEVELS = 7, MESH_CELLS = LEVEL_N / 2 - 8;   // MESH_CELLS — bok siatki poziomu, oczko co drugi punkt okna; brzeg leży już w całości na rzadszym poziomie
const STEP = 0.5, SNAP = 16, BLEND = [0.72, 0.94];
export const levelStep = (k) => STEP * 2 ** k, RINGS = LEVELS + 1;   // siatek o jedną więcej: pierwsza, co 0,5 m, leży w środku pierwszego okna
export const ringStep = (r) => STEP * 2 ** r, ringLevel = (r) => Math.max(0, r - 1);

export const GLSL_FINE = /* glsl */`
uniform highp sampler2DArray tFine; uniform vec4 uFine[${LEVELS}]; uniform vec2 uFineAt[${LEVELS}];   // środek na mapie, pół boku [m], włączony; miejsce środka w pamięci
vec3 fineLevel(int k, vec2 q) {
  vec2 p = (q - uFine[k].xy) / uFine[k].z * ${(LEVEL_N / 2).toFixed(1)}, i = floor(p + 1e-3), f = clamp(p - i, 0.0, 1.0);
  ivec2 a = ivec2(mod(i + uFineAt[k] + 0.5, ${LEVEL_N.toFixed(1)})), b = ivec2(mod(i + uFineAt[k] + 1.5, ${LEVEL_N.toFixed(1)}));
  return mix(mix(texelFetch(tFine, ivec3(a.x, a.y, k), 0).rgb, texelFetch(tFine, ivec3(b.x, a.y, k), 0).rgb, f.x), mix(texelFetch(tFine, ivec3(a.x, b.y, k), 0).rgb, texelFetch(tFine, ivec3(b.x, b.y, k), 0).rgb, f.x), f.y);
}
vec3 gnd(vec2 xz) {
  vec2 q = xz + uLandOff; vec3 r = vec3(0.0); float left = 1.0;
  for (int k = 0; k < ${LEVELS}; k++) {
    if (uFine[k].w < 0.5) continue;
    vec2 d = abs(q - uFine[k].xy) / uFine[k].z; float w = left * (1.0 - clamp((max(d.x, d.y) - ${BLEND[0]}) / ${(BLEND[1] - BLEND[0]).toFixed(2)}, 0.0, 1.0));
    if (w > 0.0) { r += w * fineLevel(k, q); left -= w; if (left < 0.001) break; }
  }
  if (left > 0.001) { float e = uLand.x / uLand.y; r += left * vec3(landH(xz), (landH(xz + vec2(e, 0.0)) - landH(xz - vec2(e, 0.0))) / (2.0 * e), (landH(xz + vec2(0.0, e)) - landH(xz - vec2(0.0, e))) / (2.0 * e)); }
  return r;
}
float gndH(vec2 xz) { return gnd(xz).x; }
float gndStep(vec2 xz) {
  vec2 q = xz + uLandOff;
  for (int k = 0; k < ${LEVELS}; k++) { vec2 d = abs(q - uFine[k].xy); if (uFine[k].w > 0.5 && max(d.x, d.y) < ${BLEND[1]} * uFine[k].z) return uFine[k].z / ${(LEVEL_N / 2).toFixed(1)}; }
  return uLand.x / uLand.y;
}
`;

const plain = (T) => ({ h: T.h, res: T.res, size: T.size, cell: T.cell, wrap: T.wrap, seed: T.seed, relief: T.relief, depth: T.depth, barrier: T.barrier, calm: T.calm || null });

export function createFineGround(T) {
  const N = LEVEL_N, M = N / 2, data = new Float32Array(N * N * 4 * LEVELS), tex = new THREE.DataArrayTexture(data, N, N, LEVELS);
  tex.format = THREE.RGBAFormat; tex.type = THREE.FloatType; tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const uniforms = { tFine: { value: tex }, uFine: { value: Array.from({ length: LEVELS }, () => new THREE.Vector4(0, 0, 1, 0)) }, uFineAt: { value: Array.from({ length: LEVELS }, () => new THREE.Vector2()) } };
  const levels = Array.from({ length: LEVELS }, (_, k) => ({ k, step: levelStep(k), half: M * levelStep(k), x: 0, z: 0, i: 0, j: 0, on: false, busy: false })), m = (v) => ((v % N) + N) % N;
  const fine = T.grain || fineRelief(T); let worker = null, job = 0, dead = false; const jobs = new Map();
  // brakujące prostokąty okna o środku (i, j): całe okno albo dwa brzegi
  function missing(L, i, j) {
    const dx = i - L.i, dz = j - L.j; if (!L.on || Math.abs(dx) >= N || Math.abs(dz) >= N) return [[i - M, j - M, N, N]];
    const out = []; if (dz) out.push([i - M, dz > 0 ? j + M - dz : j - M, N, Math.abs(dz)]);
    if (dx) { const z0 = dz > 0 ? j - M : j - M - dz, d = N - Math.abs(dz); if (d > 0) out.push([dx > 0 ? i + M - dx : i - M, z0, Math.abs(dx), d]); }
    return out;
  }
  function accept(L, i, j, rects, parts) {
    const base = L.k * N * N * 4;
    rects.forEach(([x, z, w, d], r) => { const p = parts[r]; for (let b = 0; b < d; b++) { const row = base + m(z + b) * N * 4; for (let a = 0; a < w; a++) { const o = row + m(x + a) * 4, q = (b * w + a) * 4; data[o] = p[q]; data[o + 1] = p[q + 1]; data[o + 2] = p[q + 2]; } } });
    Object.assign(L, { i, j, x: i * L.step, z: j * L.step, on: true }); uniforms.uFine.value[L.k].set(L.x, L.z, L.half, 1); uniforms.uFineAt.value[L.k].set(m(i), m(j));
    tex.addLayerUpdate(L.k); tex.needsUpdate = true;
  }
  function start() {
    if (worker || typeof Worker === 'undefined') return;
    try { worker = new Worker(new URL('./fine-worker.js', import.meta.url), { type: 'module' }); } catch { return; }
    worker.onmessage = (e) => { const q = jobs.get(e.data.id); if (!q || dead) return; jobs.delete(e.data.id); q.L.busy = false; accept(q.L, q.i, q.j, q.rects, e.data.parts); changed = true; };
    worker.onerror = () => { worker.terminate(); worker = null; for (const q of jobs.values()) q.L.busy = false; jobs.clear(); broken = true; };   // bez wątku — liczenie na miejscu
    worker.postMessage({ T: plain(T) });
  }
  let changed = false, broken = false;
  return {
    uniforms, levels, texture: tex,
    get ready() { return levels.every((L) => !L.busy) && levels[LEVELS - 1].on; },
    update(x, z, up = 0, now = false) {
      for (let k = LEVELS - 1; k >= 0; k--) {   // od najszerszego
        const L = levels[k], g = SNAP * L.step, i = Math.round(x / g) * SNAP, j = Math.round(z / g) * SNAP;
        const far = up > L.half * 1.6, see = L.on && !far && Math.max(Math.abs(x - L.x), Math.abs(z - L.z)) < L.half * 0.6 ? 1 : 0;   // kamera wysoko albo uciekła z okna — rzadszy poziom
        if (uniforms.uFine.value[k].w !== see) { uniforms.uFine.value[k].w = see; changed = true; }
        if (far || L.busy || (L.on && L.i === i && L.j === j)) continue;
        const rects = missing(L, i, j);
        if (now || broken || typeof Worker === 'undefined') { accept(L, i, j, rects, rects.map((r) => patch(T, fine, L.step, ...r))); changed = true; continue; }
        start(); if (!worker) { broken = true; continue; }
        L.busy = true; const id = ++job; jobs.set(id, { L, i, j, rects }); worker.postMessage({ id, step: L.step, rects });
      }
      const c = changed; changed = false; return c;
    },
    // najniższy i najwyższy grunt poziomu k w prostokącie mapy (co 16 punktów) — do pomijania kawałków siatki poza kadrem
    range(k, x0, z0, x1, z1) {
      const s = levels[k].step, base = k * N * N * 4; let lo = Infinity, hi = -Infinity;
      for (let j = Math.round(z0 / s), e = Math.round(z1 / s); j <= e; j += 16) for (let i = Math.round(x0 / s), f = Math.round(x1 / s); i <= f; i += 16) { const h = data[base + (m(j) * N + m(i)) * 4]; if (h < lo) lo = h; if (h > hi) hi = h; }
      return [lo, hi];
    },
    dispose() { dead = true; if (worker) worker.terminate(); worker = null; jobs.clear(); tex.dispose(); },
  };
}
