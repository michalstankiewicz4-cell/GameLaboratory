// LandKit: procedural land and sea for the labs and, later, the game. Units: metres; y = 0 is sea level.
//  generateTerrain(opt)   heightmap (Float32Array res×res, metres) from periodic noise, so the map can wrap around
//                         (a torus: sail out of one side, in at the other) without a seam; or a bounded map with a
//                         barrier. Shapes: islands, archipelago, coast (a continent on one side), fjords, highlands, and
//                         land carved by rivers (rivers — mountains, hills — rolling hills; fluvial.js).
//                         The land share is exact (the sea level is set at the quantile), from 0 % to 100 % land.
//                         Droplet erosion carves valleys and fans; the sea floor gets a shelf near the coast.
//  heightTexture(t)       half-float texture of the heights (repeat for a torus, clamp for a bounded map).
//  terrainMeshes(t, tex)  two camera-centred grids snapped to the heightmap's texels (a fine one near the camera and a
//                         coarse one to the horizon) displaced in the vertex shader, shaded by height and slope (sand,
//                         wet sand, grass, scrub, rock, snow; sea floor from sand to mud). One draw call each.
//  sampleHeight(t, x, z)  the same height in JS (bilinear, wrap or clamp) for ships, grounding and cameras.
//  skyTexture(t)          how much of the sky each texel sees (0…1, horizon in 8 directions out to ~70 texels): valleys,
//                         hollows and the foot of slopes see less sky and get less of its light — the relief reads even
//                         under a high sun that casts no shadows. The terrain also takes its normal per pixel from the
//                         heightmap and a fine relief of the ground close up (grass tufts, stones, rock cracks, ripples).
//                         The ground: scree and gravel at the foot of rock faces, mud in patches on flat shores, sand with
//                         wind ripples close up, forest litter (needles, leaves, moss) under the vegetation's forests
//                         (setForest — the forest cover from js/models/plants/vegetation.js).
import * as THREE from '../../../vendor/three/three.module.js';
import { carveRivers } from './fluvial.js';
import { GLSL_COVER, coverUniforms } from './cover.js';
import { GLSL_CUT, cutUniforms } from './bedcut.js';
import { mapHeight } from './relief.js';
import { GLSL_FINE, RINGS, MESH_CELLS, ringStep, ringLevel, createFineGround } from './fineground.js';
import { GLSL_LAVA, lavaUniforms } from './lava.js';

/* ---------------- noise (periodic: every octave repeats across the map) ---------------- */
function hash2(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// gradient noise with integer period P (in lattice cells): x, y in lattice units; returns about -1..1.
// The direction of a lattice corner is kept in a small table (the sine and cosine cost the most, and neighbours ask for the same corners);
// the values are exactly those computed afresh
const GN = 1 << 16, gKey = new Float64Array(GN * 3).fill(NaN), gDir = new Float64Array(GN * 2);
function corner(ix, iy, P, seed) {
  ix = ((ix % P) + P) % P; iy = ((iy % P) + P) % P;
  const k = (Math.imul(ix, 73856093) ^ Math.imul(iy, 19349663) ^ Math.imul(seed, 83492791)) >>> 16, q = k * 3;
  if (gKey[q] !== ix || gKey[q + 1] !== iy || gKey[q + 2] !== seed) { const a = hash2(ix, iy, seed) * Math.PI * 2; gKey[q] = ix; gKey[q + 1] = iy; gKey[q + 2] = seed; gDir[k * 2] = Math.cos(a); gDir[k * 2 + 1] = Math.sin(a); }
  return k * 2;
}
function pnoise(x, y, P, seed) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const g = (ix, iy, dx, dy) => { const k = corner(ix, iy, P, seed); return gDir[k] * dx + gDir[k + 1] * dy; };
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const n00 = g(x0, y0, fx, fy), n10 = g(x0 + 1, y0, fx - 1, fy), n01 = g(x0, y0 + 1, fx, fy - 1), n11 = g(x0 + 1, y0 + 1, fx - 1, fy - 1);
  return 1.41 * ((n00 + (n10 - n00) * u) + ((n01 + (n11 - n01) * u) - (n00 + (n10 - n00) * u)) * v);
}
// fbm over the unit square (u, v in 0..1), base frequency F cells, octaves, persistence; ridged = sharp crests
export function fbm(u, v, F, oct, pers, seed, ridged = false) {
  let s = 0, a = 1, norm = 0, f = F, prev = 1;
  for (let i = 0; i < oct; i++) {
    let n = pnoise(u * f, v * f, f, seed + i * 101);
    if (ridged) { n = 1 - Math.abs(n); n = n * n * prev; prev = Math.min(1, n * 1.6); n = n * 2 - 0.6; }
    s += n * a; norm += a; a *= pers; f *= 2;
  }
  return s / norm;
}

export const SHAPES = {
  islands: { label: 'Islands', F: 4, ridge: 0, warp: 0.06 },
  archipelago: { label: 'Archipelago', F: 9, ridge: 0, warp: 0.04 },
  coast: { label: 'Coast (land on one side)', F: 3, ridge: 0.15, warp: 0.08, continent: 1 },
  fjords: { label: 'Fjords', F: 3, ridge: 0.85, warp: 0.05 },
  highlands: { label: 'Highlands', F: 2, ridge: 0.6, warp: 0.07 },
  rivers: { label: 'Mountains carved by rivers', F: 3, ridge: 0, warp: 0.07, fluvial: 'mountains' },
  hills: { label: 'Rolling hills carved by rivers', F: 3, ridge: 0, warp: 0.07, fluvial: 'hills' },
};
export const TERRAIN_DEFAULTS = { seed: 1939, res: 512, size: 8000, land: 0.35, shape: 'islands', relief: 380, depth: 70, rough: 0.5, erosion: 0.5, wrap: true, barrier: 'buoys' };

/* ---------------- hydraulic erosion (water droplets) ---------------- */
function erode(H, N, drops, wrap, seed) {
  let s = seed >>> 0; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const at = (x, y) => (wrap ? H[(((y % N) + N) % N) * N + (((x % N) + N) % N)] : H[Math.min(N - 1, Math.max(0, y)) * N + Math.min(N - 1, Math.max(0, x))]);
  const add = (x, y, v) => { if (wrap) { x = ((x % N) + N) % N; y = ((y % N) + N) % N; } else if (x < 0 || y < 0 || x >= N || y >= N) return; H[y * N + x] += v; };
  const grad = (px, py) => {
    const x = Math.floor(px), y = Math.floor(py), u = px - x, v = py - y;
    const a = at(x, y), b = at(x + 1, y), c = at(x, y + 1), d = at(x + 1, y + 1);
    return [(b - a) * (1 - v) + (d - c) * v, (c - a) * (1 - u) + (d - b) * u, a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v];
  };
  const inertia = 0.05, capK = 4, minCap = 0.01, dep = 0.3, ero = 0.3, evap = 0.02, gravity = 4;
  for (let i = 0; i < drops; i++) {
    let px = rnd() * N, py = rnd() * N, dx = 0, dy = 0, sp = 1, water = 1, sed = 0;
    for (let k = 0; k < 40; k++) {
      const x = Math.floor(px), y = Math.floor(py), u = px - x, v = py - y;
      const [gx, gy, h0] = grad(px, py);
      dx = dx * inertia - gx * (1 - inertia); dy = dy * inertia - gy * (1 - inertia);
      const l = Math.hypot(dx, dy); if (l < 1e-9) break; dx /= l; dy /= l;
      px += dx; py += dy;
      if (!wrap && (px < 0 || py < 0 || px >= N - 1 || py >= N - 1)) break;
      const h1 = grad(px, py)[2], dh = h1 - h0;
      const cap = Math.max(-dh * sp * water * capK, minCap);
      if (sed > cap || dh > 0) {                            // deposit (or fill the pit it is climbing out of)
        const amt = dh > 0 ? Math.min(dh, sed) : (sed - cap) * dep; sed -= amt;
        add(x, y, amt * (1 - u) * (1 - v)); add(x + 1, y, amt * u * (1 - v)); add(x, y + 1, amt * (1 - u) * v); add(x + 1, y + 1, amt * u * v);
      } else {                                              // erode (a little around the spot)
        const amt = Math.min((cap - sed) * ero, -dh); sed += amt;
        add(x, y, -amt * (1 - u) * (1 - v)); add(x + 1, y, -amt * u * (1 - v)); add(x, y + 1, -amt * (1 - u) * v); add(x + 1, y + 1, -amt * u * v);
      }
      sp = Math.sqrt(Math.max(0, sp * sp + dh * -gravity)); water *= 1 - evap;
    }
  }
}

// a mountain range along the edge of a bounded map (relief, depth, seed of the map) — also for RegionKit's layouts
export function mountainEdge(h, N, { relief, depth, seed = 0 }) {
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const e = Math.min(i, j, N - 1 - i, N - 1 - j) / N, k = j * N + i; if (e >= 0.05) continue;
    const ridge = (0.75 + 0.25 * fbm((i + 0.5) / N, (j + 0.5) / N, 16, 4, 0.5, (seed | 0) + 5)) * Math.max(relief, 250) * 1.15;
    h[k] = Math.max(h[k], -depth + (ridge + depth) * sm(0.05, 0.0, e));
  }
}
// the land of a river-carved shape (js/envs/land/fluvial.js): the noise only says where the land is, how fast it rises (ranges
// inland, plains at the coast) and how hard its rock is; the valleys come from the water. The sea floor stays as it was.
function riverRelief(h, raw, thr, hi, o, kind) {
  const N = o.res, seed = o.seed | 0, up = new Float32Array(N * N), z0 = new Float32Array(N * N), hard = new Float32Array(N * N), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i; if (raw[k] < thr) continue;
    const u = (i + 0.5) / N, v = (j + 0.5) / N, t = (raw[k] - thr) / Math.max(1e-6, hi - thr), range = sm(-0.2, 0.5, fbm(u, v, 2, 4, 0.5, seed + 41));
    up[k] = 0.01 + 0.99 * (kind === 'hills' ? sm(0, 0.4, t) * (0.4 + 0.6 * range) : sm(0.02, 0.7, t) ** 1.3 * (0.05 + 0.95 * range));
    z0[k] = up[k] * 0.6 * (0.75 + 0.5 * fbm(u, v, 12, 4, 0.55, seed + 43)); hard[k] = Math.max(-1, Math.min(1, 1.6 * fbm(u, v, 5, 4, 0.5, seed + 47)));
  }
  if (o.land >= 1) { const s = Float32Array.from(raw).sort(), low = s[Math.floor(s.length * 0.004)]; for (let k = 0; k < raw.length; k++) if (raw[k] <= low) up[k] = 0; }   // no sea: the lowest hollow takes the water
  const z = carveRivers({ N, size: o.size, up, z0, hard, relief: o.relief, age: o.erosion, steep: 0.45 + 0.6 * o.rough, hills: kind === 'hills', wrap: o.wrap, seed, twist: !!o.fine });
  for (let k = 0; k < h.length; k++) if (raw[k] >= thr) h[k] = 0.4 + z[k];
}
export function generateTerrain(opt = {}) {
  const o = { ...TERRAIN_DEFAULTS, ...opt }, t0 = performance.now();
  const N = o.res | 0, S = SHAPES[o.shape] || SHAPES.islands, seed = o.seed | 0;
  if (!(N >= 2)) throw new Error(`terrain: res — at least 2 texels a side (got ${o.res})`);
  const raw = new Float32Array(N * N);
  const oct = Math.max(3, Math.min(9, Math.round(Math.log2(N / S.F)) - 1)), pers = 0.4 + o.rough * 0.22;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let u = (i + 0.5) / N, v = (j + 0.5) / N;
    // domain warp (periodic too) for natural, wandering coastlines
    u += fbm(u, v, 2, 3, 0.5, seed + 7) * S.warp; v += fbm(u + 0.37, v + 0.71, 2, 3, 0.5, seed + 11) * S.warp;
    let n = fbm(u, v, S.F, oct, pers, seed);
    if (S.ridge) n = n * (1 - S.ridge) + fbm(u, v, S.F, oct, pers, seed + 31, true) * S.ridge;
    if (S.continent) n += 0.55 * Math.cos(2 * Math.PI * (u - 0.25));    // a continent on one side, open sea on the other (periodic)
    raw[j * N + i] = n;
  }
  // normalise to 0..1, erode, normalise again
  let mn = Infinity, mx = -Infinity; for (const v of raw) { if (v < mn) mn = v; if (v > mx) mx = v; }
  for (let k = 0; k < raw.length; k++) raw[k] = (raw[k] - mn) / (mx - mn || 1);
  const drops = S.fluvial ? 0 : Math.round(o.erosion * N * N * 0.35);
  if (drops > 0) erode(raw, N, drops, o.wrap, seed + 99);
  // sea level at the quantile that gives the requested land share
  const sorted = Float32Array.from(raw).sort();
  const land = Math.min(1, Math.max(0, o.land));
  const lo = sorted[0], hi = sorted[sorted.length - 1];
  const thr = land >= 1 ? lo - 1e-6 : land <= 0 ? hi + 1e-6 : sorted[Math.min(sorted.length - 1, Math.floor((1 - land) * sorted.length))];
  const h = new Float32Array(N * N), expo = 1.7 - o.rough * 0.5;
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let k = 0; k < raw.length; k++) {
    const v = raw[k];
    if (v >= thr) {
      const t = (v - thr) / Math.max(1e-6, hi - thr);
      h[k] = 0.4 + o.relief * Math.pow(t, expo) + 6 * sm(0, 0.03, t);            // beaches stay low, the rest climbs
    } else {
      const s = (thr - v) / Math.max(1e-6, thr - lo);
      h[k] = -(o.depth * (0.18 * sm(0, 0.08, s) + 0.82 * sm(0.08, 0.6, s)) + 0.3); // shelf near the coast, then the deep
    }
  }
  if (S.fluvial) riverRelief(h, raw, thr, hi, o, S.fluvial);
  // bounded map with a mountain barrier: a range along the edge
  if (!o.wrap && o.barrier === 'mountains') mountainEdge(h, N, o);
  let nLand = 0, maxH = -Infinity, minH = Infinity; for (const v of h) { if (v > 0) nLand++; if (v > maxH) maxH = v; if (v < minH) minH = v; }
  return { ...o, h, res: N, cell: o.size / N, landShare: nLand / h.length, maxH, minH, ms: Math.round(performance.now() - t0) };
}

/* ---------------- waterways: a channel along z for fjords, lakes and rivers ---------------- */
// A wrap-around strip map with a channel running along z (repeating, so a ship can sail it forever): width (m) of the
// water, height of the walls or banks, how steep they rise, water depth, a gentle meander. Same height format as
// generateTerrain, so the same texture, terrain meshes and sea shallows work.
export const WATERWAY_DEFAULTS = { seed: 7, res: 512, size: 4096, width: 600, wall: 500, steep: 0.7, depth: 120, meander: 0.12, rough: 0.55 };
export function generateWaterway(opt = {}) {
  const o = { ...WATERWAY_DEFAULTS, ...opt }, t0 = performance.now(), N = o.res | 0, seed = o.seed | 0;
  const h = new Float32Array(N * N), c = o.size / N, half = o.width / 2;
  const rise = Math.max(30, (1 - o.steep) * 900 + 40);             // metres over which the banks climb to the wall height
  for (let j = 0; j < N; j++) {
    const v = (j + 0.5) / N;
    const xc = o.size / 2 + o.meander * o.width * (Math.sin(2 * Math.PI * v) * 0.7 + Math.sin(4 * Math.PI * v + 1.3) * 0.3);
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N, x = (i + 0.5) * c, d = Math.abs(x - xc) - half * (1 + 0.28 * fbm(u, v, 7, 4, 0.5, seed + 3));
      const n = fbm(u, v, 5, 7, 0.4 + o.rough * 0.2, seed), r = fbm(u, v, 3, 6, 0.5, seed + 17, true);
      let y;
      if (d < 0) {                                                    // under water: a U-shaped bed, shallower near the banks
        const t = Math.min(1, -d / Math.max(20, half * 0.6));
        y = -(1.5 + (o.depth - 1.5) * Math.pow(t, 0.6)) + n * 1.5;
      } else {
        const t = Math.min(1, d / rise), k = t * t * (3 - 2 * t);
        const side = 0.55 + 0.45 * Math.max(0, Math.min(1, r * 0.8 + 0.5));      // side valleys and spurs cut into the walls
        y = 2.6 + d * 0.035 + o.wall * k * side * (0.7 + 0.3 * (n * 0.5 + 0.5)) + o.wall * 0.25 * Math.max(0, n) * k;
      }
      h[j * N + i] = y;
    }
  }
  let nLand = 0, maxH = -Infinity, minH = Infinity; for (const y of h) { if (y > 0) nLand++; if (y > maxH) maxH = y; if (y < minH) minH = y; }
  return { ...o, h, res: N, cell: c, wrap: true, barrier: 'none', relief: o.wall, landShare: nLand / h.length, maxH, minH, ms: Math.round(performance.now() - t0) };
}

/* ---------------- sampling (JS twin of the shader) ---------------- */
// texel i covers [i·cell, (i+1)·cell); its value sits at its centre, as in the shader. T.grain (relief.js) — fine relief between the map's texels
export const sampleHeight = (T, x, z) => (T.grain ? mapHeight(T, x, z) + T.grain(x, z) : mapHeight(T, x, z));

/* ---------------- sky visibility (ambient occlusion of the relief) ---------------- */
// For each texel: in 8 directions the highest horizon out to ~70 texels (steps growing ×1.6), sky seen = mean of
// 1 − sin(horizon angle). A flat plain sees all of it (1); a valley floor between ridges ~0.6–0.8. Kept on T (T.sky).
export function skyVisibility(T) {
  if (T.sky && T.sky.length === T.res * T.res) return T.sky;
  const N = T.res, c = T.cell, H = T.h, out = new Float32Array(N * N);
  const DIRS = [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]];
  const OFF = [];   // [di, dj, 1 / distance (m)] for every direction and step
  for (const [dx, dz] of DIRS) { const row = []; for (let d = 1; d < 72; d *= 1.6) row.push([Math.round(dx * d), Math.round(dz * d), 1 / (d * c)]); OFF.push(row); }
  const pow2 = (N & (N - 1)) === 0, M = N - 1;
  const wrapI = T.wrap ? (pow2 ? (i) => i & M : (i) => ((i % N) + N) % N) : (i) => (i < 0 ? 0 : i > M ? M : i);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const h0 = Math.max(H[j * N + i], 0);   // under the sea: from the water's surface (the sea floor is not lit by the sky this way)
    let sum = 0;
    for (let k = 0; k < 8; k++) {
      const row = OFF[k]; let t = 0;
      for (let s = 0; s < row.length; s++) { const o = row[s], g = (H[wrapI(j + o[1]) * N + wrapI(i + o[0])] - h0) * o[2]; if (g > t) t = g; }
      sum += 1 - t / Math.sqrt(1 + t * t);
    }
    out[j * N + i] = sum / 8;
  }
  T.sky = out;
  return out;
}
export function skyTexture(T) {
  const N = T.res, v = skyVisibility(T), data = new Uint8Array(N * N);
  for (let k = 0; k < data.length; k++) data[k] = Math.round(Math.min(1, Math.max(0, v[k])) * 255);
  const tex = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = T.wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  return tex;
}

/* ---------------- GPU ---------------- */
export function heightTexture(T) {
  const N = T.res, data = new Uint16Array(N * N);
  for (let k = 0; k < data.length; k++) data[k] = THREE.DataUtils.toHalfFloat(T.h[k]);
  const tex = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType);
  tex.wrapS = tex.wrapT = T.wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  return tex;
}

// shared GLSL: the height at a world xz (wrap or clamp + outside), used by the terrain and the sea.
// uLandOff shifts the map under the world (map = world + offset): a scene that keeps its ship at the origin streams
// the land past it by moving the offset (the Water Lab does).
export const GLSL_LAND = /* glsl */`
uniform sampler2D tLand; uniform vec4 uLand;      // map size (m), texels, wrap (1/0), barrier height outside (m)
uniform float uLandDepth; uniform vec2 uLandOff;
float landH(vec2 xz) {
  vec2 uv = (xz + uLandOff) / uLand.x;
  if (uLand.z < 0.5) {
    vec2 c = clamp(uv, vec2(0.5 / uLand.y), vec2(1.0 - 0.5 / uLand.y));
    float off = length((uv - c) * uLand.x);
    float e = texture2D(tLand, c).r;
    return off > 0.0 ? mix(e, uLand.w, min(1.0, off / 300.0)) : e;
  }
  return texture2D(tLand, uv).r;
}
`;

export function landUniforms(T, tex) {
  return {
    tLand: { value: tex }, uLandDepth: { value: T.depth }, uLandOff: { value: new THREE.Vector2() },
    uLand: { value: new THREE.Vector4(T.size, T.res, T.wrap ? 1 : 0, T.barrier === 'mountains' ? Math.max(T.relief, 250) * 1.2 : -T.depth) },
  };
}
export function setLand(u, T, tex) {
  u.tLand.value = tex; u.uLandDepth.value = T.depth;
  u.uLand.value.set(T.size, T.res, T.wrap ? 1 : 0, T.barrier === 'mountains' ? Math.max(T.relief, 250) * 1.2 : -T.depth);
}

// wysokość wierzchołka: teren, wcięte koryto potoku (bedcut.js), zaspa. uSnap — gęsta siatka: środek, pół boku [m], oczko siatki
// wokół niej; jej brzeg leży na prostych krawędziach tamtej siatki, więc nie ma szpar
const GLSL_RISE = /* glsl */`
uniform vec4 uSnap;
float landY(vec2 xz, float h, vec2 cut) { float lava = lavaAt(xz + uLandOff).r, free = 1.0 - smoothstep(0.0, 0.5, lava); return h + lava + (cvLift(xz + uLandOff, h) * smoothstep(0.5, 4.0, cut.g) - cut.r) * free; }   // lawa zalewa koryto, śniegu na niej nie ma
float landY(vec2 xz) { return landY(xz, landH(xz), cutAt(xz + uLandOff)); }
float landRise(vec2 xz, float h, vec2 cut) {
  vec2 d = abs(xz - uSnap.xy);
  if (uSnap.w > 0.0 && max(d.x, d.y) > uSnap.z - 0.01) {
    vec2 e = d.x > d.y ? vec2(0.0, uSnap.w) : vec2(uSnap.w, 0.0), m = (xz + uLandOff) / uSnap.w;
    float f = fract((d.x > d.y ? m.y : m.x) + 1e-4); vec2 a = xz - e * f;
    return mix(landY(a), landY(a + e), f);
  }
  return landY(xz, h, cut);
}
`;
const TERRAIN_VERT_HEAD = /* glsl */`
${GLSL_LAND}
${GLSL_COVER}
${GLSL_CUT}
${GLSL_LAVA}
uniform float uDrop;                               // the far grid sits a little lower, so the fine grid wins where they overlap
${GLSL_RISE}
varying vec3 vLandP; varying vec3 vLandN; varying vec2 vLandQ;
`;
const TERRAIN_VERT_NORMAL = /* glsl */`
  vec2 lxz = (modelMatrix * vec4(position, 1.0)).xz;
  float e = uLand.x / uLand.y;
  float lh = landH(lxz);
  vec3 objectNormal = normalize(vec3(landH(lxz - vec2(e, 0.0)) - landH(lxz + vec2(e, 0.0)), 2.0 * e, landH(lxz - vec2(0.0, e)) - landH(lxz + vec2(0.0, e))));
  vLandQ = lxz + uLandOff; vec2 lcut = cutAt(vLandQ);
  if (lcut.r > 0.0) objectNormal = normalize(objectNormal / objectNormal.y + vec3(cutAt(vLandQ + vec2(0.5, 0.0)).r - cutAt(vLandQ - vec2(0.5, 0.0)).r, 0.0, cutAt(vLandQ + vec2(0.0, 0.5)).r - cutAt(vLandQ - vec2(0.0, 0.5)).r));
  float lavaUp = lavaAt(vLandQ).r;
  if (lavaUp > 0.0) objectNormal = normalize(objectNormal / objectNormal.y + vec3(lavaAt(vLandQ - vec2(5.0, 0.0)).r - lavaAt(vLandQ + vec2(5.0, 0.0)).r, 0.0, lavaAt(vLandQ - vec2(0.0, 5.0)).r - lavaAt(vLandQ + vec2(0.0, 5.0)).r) / 10.0);
  vLandN = objectNormal; vLandP = vec3(lxz.x, lh - lcut.r + lavaUp, lxz.y);
`;
const TERRAIN_FRAG_HEAD = /* glsl */`
${GLSL_LAND}
${GLSL_COVER}
${GLSL_CUT}
${GLSL_LAVA}
uniform vec3 uHole; uniform float uRelief, uTime;
uniform sampler2D tSky; uniform float uSkyOcc;     // sky visibility (skyTexture) and how strongly it darkens the sky's light
uniform sampler2D tForest; uniform float uForestOn, uSeason;   // forest cover (r) and its conifer share (g) — litter under the trees
uniform sampler2D tBiome; uniform float uBiomeOn; uniform vec4 uGround;   // biome weights over the map (RegionKit BIOME_ORDER): temperate, plains, desert, taiga
uniform sampler2D tBiome2, tBiome3;                                        // tundra, alpine, steppe, savanna · wetland, tropical, volcanic, -
varying vec3 vLandP; varying vec3 vLandN; varying vec2 vLandQ;
float lnHash(vec2 p) { p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
// the lattice wraps every 289 cells before hashing: far from the origin (thousands of metres × the frequency) the hash
// lost precision and drew stripes; wrapping integer corners keeps the noise continuous
float lnNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); i = mod(i, 289.0);
  vec2 j = mod(i + 1.0, 289.0);
  return mix(mix(lnHash(i), lnHash(vec2(j.x, i.y)), f.x), mix(lnHash(vec2(i.x, j.y)), lnHash(j), f.x), f.y); }
float lnFbm(vec2 p) { return lnNoise(p) * 0.5 + lnNoise(p * 2.1 + 3.1) * 0.3 + lnNoise(p * 4.3 + 7.7) * 0.2; }
`;
const TERRAIN_FRAG_COLOR = /* glsl */`
  if (uHole.z > 0.0 && abs(vLandP.x - uHole.x) < uHole.z && abs(vLandP.z - uHole.y) < uHole.z) discard;
  float hh = vLandP.y, up = normalize(vLandN).y;
  vec2 q = vLandQ;                                       // map coordinates: the ground's texture moves with the ground
  float rk = 0.5;                                        // how rocky the ground is here (the fine relief below)
  float sd = 0.0, soft = 0.0;                            // how sandy (ripples close up), how soft (litter, mud: a gentler relief)
  // detail noise fades out with distance before it gets finer than a pixel (no shimmering, no moiré)
  float fd = length(cameraPosition - vLandP);
  float n0 = lnFbm(q * 0.006), n1 = lnFbm(q * 0.035);
  float n2 = mix(0.5, lnFbm(q * 0.31), (1.0 - smoothstep(900.0, 3500.0, fd))), n3 = mix(0.5, lnNoise(q * 2.3), (1.0 - smoothstep(60.0, 320.0, fd)));
  float rel = hh / max(uRelief, 1.0);
  vec3 sand = vec3(0.72, 0.64, 0.48) * (0.9 + 0.2 * n2), wetSand = vec3(0.42, 0.37, 0.29);
  // muted northern vegetation: grass, heather and dry patches, mottled at three scales
  vec3 grass = mix(vec3(0.17, 0.21, 0.1), vec3(0.27, 0.28, 0.15), n1);
  grass = mix(grass, vec3(0.3, 0.26, 0.17), smoothstep(0.55, 0.8, n0) * 0.6);         // dry, brownish areas
  grass = mix(grass, vec3(0.22, 0.17, 0.16), smoothstep(0.6, 0.85, n2) * 0.35);        // heather
  grass *= 0.75 + 0.35 * n2 * (0.7 + 0.3 * n3);
  vec3 scrub = mix(vec3(0.27, 0.25, 0.18), vec3(0.2, 0.2, 0.14), n2) * (0.8 + 0.3 * n3);
  vec3 rock = mix(vec3(0.18, 0.18, 0.17), vec3(0.3, 0.28, 0.25), n1) * (0.8 + 0.3 * n3) * (0.85 + 0.3 * n2);
  vec3 snow = vec3(0.92, 0.94, 0.97);
  vec3 bed = mix(vec3(0.55, 0.5, 0.38), vec3(0.2, 0.22, 0.2), (1.0 - smoothstep(-40.0, -4.0, hh)));
  float rough = 0.95;
  vec3 c;
  if (hh < 0.0) { c = mix(bed, rock * 0.6, (1.0 - smoothstep(0.55, 0.75, up)) * 0.6); rough = 0.85; }
  else {
    float beach = smoothstep(4.5 + n2 * 2.5, 1.5, hh) * smoothstep(0.82, 0.93, up);
    float veg = smoothstep(0.7, 0.86, up + (n1 - 0.5) * 0.12) * (1.0 - smoothstep(0.45, 0.75, rel + n1 * 0.12));
    float snowy = smoothstep(0.62, 0.8, rel + n1 * 0.15) * smoothstep(0.55, 0.75, up) * smoothstep(280.0, 420.0, hh);   // only on real heights
    rk = (1.0 - veg) * (1.0 - snowy);
    c = rock;
    c = mix(c, mix(scrub, grass, (1.0 - smoothstep(0.2, 0.5, rel))), veg);
    c = mix(c, snow, snowy);
    c = mix(c, sand, beach);
    float wet = (1.0 - smoothstep(0.3, 1.4, hh)) * beach;
    c = mix(c, wetSand, wet); rough = mix(0.95, 0.35, wet);
    sd = beach * (1.0 - wet * 0.5);
    // scree and gravel at the foot of rock faces: moderately steep ground below the cliffs, patchy
    float scree = smoothstep(0.6, 0.72, up) * (1.0 - smoothstep(0.82, 0.92, up)) * smoothstep(0.3, 0.55, n2 + (n1 - 0.5) * 0.4) * (1.0 - snowy) * (1.0 - beach);
    vec3 gravel = mix(vec3(0.33, 0.32, 0.3), vec3(0.47, 0.45, 0.42), n3) * (0.8 + 0.3 * lnNoise(q * 4.7));
    c = mix(c, gravel, scree * 0.75); rk = max(rk, scree * 0.85);
    // mud on flat shores of the north (not every shore is a beach): dark, wet, in patches along the water
    float mud = (1.0 - smoothstep(0.4, 2.2, hh)) * smoothstep(0.86, 0.95, up) * smoothstep(0.42, 0.62, lnNoise(q * 0.018 + 2.7));
    c = mix(c, vec3(0.2, 0.17, 0.13) * (0.85 + 0.3 * n3), mud * 0.85); rough = mix(rough, 0.45, mud); sd *= 1.0 - mud; soft = max(soft, mud);
    c *= 0.82 + 0.18 * smoothstep(0.5, 0.95, up);                                     // steeper ground reads darker (soil, shadowed gullies)
    vec4 bw = uBiomeOn > 0.5 ? texture2D(tBiome, q / uLand.x) : vec4(1.0, 0.0, 0.0, 0.0);
    vec4 bw2 = uBiomeOn > 0.5 ? texture2D(tBiome2, q / uLand.x) : vec4(0.0);
    vec4 bw3 = uBiomeOn > 0.5 ? texture2D(tBiome3, q / uLand.x) : vec4(0.0);
    if (bw.g + bw.b + bw.a + bw2.r + bw2.g + bw2.b + bw2.a + bw3.r + bw3.g + bw3.b > 0.004) {
      vec3 cp = c, cd = c, ct = c, cu = c, ca = c, cs = c, cv = c, cw = c, cr = c, co = c; float beachP = 0.0, roughW = rough, sdR = 0.0;
      if (bw.g + bw.b > 0.004) {
      // plains: lush lowland meadow, and farmland — fields of wheat, stubble, ploughland and pasture on the flat ground
      vec3 meadow = mix(vec3(0.2, 0.27, 0.1), vec3(0.32, 0.35, 0.15), n1) * (0.8 + 0.3 * n2 * (0.7 + 0.3 * n3));
      vec2 fq = q + (vec2(lnNoise(q * 0.004), lnNoise(q * 0.004 + 9.1)) - 0.5) * 140.0;   // fields follow the land a little, not a ruler grid
      vec2 FS = vec2(320.0, 110.0);                                                       // long strips, as farmland is divided
      vec2 fc = floor(fq / FS); float fh = lnHash(fc + 0.37);
      vec3 field = fh < 0.14 ? vec3(0.5, 0.45, 0.27) : fh < 0.24 ? vec3(0.4, 0.35, 0.23) : fh < 0.32 ? vec3(0.3, 0.25, 0.18) : mix(meadow, vec3(0.25, 0.32, 0.12), lnHash(fc + 3.1));
      field = mix(meadow, field, 0.8);
      vec2 fe = abs(fract(fq / FS) - 0.5);
      float hedge = smoothstep(0.47, 0.495, max(fe.x, fe.y)) * (1.0 - smoothstep(400.0, 2500.0, fd));   // hedges and tracks between the fields
      field = mix(field * (0.92 + 0.12 * n2), vec3(0.14, 0.18, 0.08), hedge * 0.6);
      float farm = smoothstep(0.96, 0.99, up) * smoothstep(3.0, 6.0, hh) * smoothstep(0.3, 0.55, lnNoise(q * 0.0011 + 4.0));
      cp = mix(meadow, field, farm);
      cp = mix(cp, rock * 1.1, (1.0 - smoothstep(0.6, 0.8, up)) * 0.6);
      beachP = smoothstep(2.4 + n2 * 1.2, 0.9, hh) * smoothstep(0.82, 0.93, up);       // lowland: only a narrow beach at the water
      cp = mix(cp, sand, beachP); cp = mix(cp, wetSand, (1.0 - smoothstep(0.3, 1.4, hh)) * beachP);
      // desert: warm sand with wind ripples, dark desert varnish on the flat stony plateaus, red-brown rock on cliffs
      vec3 sandD = mix(vec3(0.6, 0.43, 0.26), vec3(0.7, 0.53, 0.33), n1) * (0.88 + 0.16 * n2);
      sandD *= 0.85 + 0.15 * smoothstep(0.75, 0.97, up);                                   // slip faces a little darker
      sandD *= 1.0 + 0.05 * sin(dot(q, vec2(0.83, 0.55)) * 2.6 + n2 * 9.0) * (1.0 - smoothstep(30.0, 160.0, fd));   // ripples, only close up
      vec3 rockD = mix(vec3(0.46, 0.3, 0.2), vec3(0.6, 0.42, 0.28), n1) * (0.8 + 0.3 * n3) * (0.85 + 0.3 * n2);
      vec3 varnish = mix(vec3(0.38, 0.28, 0.2), vec3(0.3, 0.22, 0.16), n2);
      cd = mix(sandD, varnish, smoothstep(0.25, 0.4, rel) * smoothstep(0.9, 0.97, up) * 0.75);
      cd = mix(cd, rockD, (1.0 - smoothstep(0.62, 0.85, up)));
      cd = mix(cd, wetSand * vec3(1.05, 0.98, 0.9), wet);
      }
      // taiga: moss and needles on the forest floor, pale lichen in patches, rock on steep ground, snow from a lower line
      if (bw.a > 0.004) {
        vec3 moss = mix(vec3(0.12, 0.16, 0.07), vec3(0.2, 0.23, 0.1), n1);
        vec3 needleF = mix(vec3(0.16, 0.11, 0.06), vec3(0.23, 0.15, 0.08), n2);
        ct = mix(moss, needleF, smoothstep(0.4, 0.7, n2) * 0.7);
        ct = mix(ct, vec3(0.56, 0.56, 0.47), smoothstep(0.72, 0.88, n0) * 0.45);
        ct *= 0.8 + 0.3 * n3;
        ct = mix(rock * 0.95, ct, smoothstep(0.66, 0.84, up));
        ct = mix(ct, snow, smoothstep(0.55, 0.72, rel + n1 * 0.15) * smoothstep(0.55, 0.75, up) * smoothstep(150.0, 260.0, hh));
        ct = mix(ct, sand * 0.9, beach); ct = mix(ct, wetSand, wet);
      }
      // tundra: olive-brown dwarf shrubs, grey-green lichen, rusty bearberry, bare gravel; frost polygons close up and
      // snow lingering in patches
      if (bw2.r > 0.004) {
        cu = mix(vec3(0.3, 0.29, 0.18), vec3(0.38, 0.35, 0.22), n1) * (0.85 + 0.25 * n2);
        cu = mix(cu, vec3(0.5, 0.52, 0.42), smoothstep(0.55, 0.8, n0) * 0.5);
        cu = mix(cu, vec3(0.42, 0.22, 0.13), smoothstep(0.7, 0.86, n2) * 0.45);
        cu = mix(cu, gravel, smoothstep(0.78, 0.9, n3 * 0.5 + n1 * 0.5) * 0.6);
        vec2 pq = q / 9.0 + (vec2(lnNoise(q * 0.21), lnNoise(q * 0.21 + 4.0)) - 0.5) * 0.6;
        vec2 pf = abs(fract(pq) - 0.5);
        cu *= 1.0 - 0.28 * smoothstep(0.42, 0.5, max(pf.x, pf.y)) * (1.0 - smoothstep(25.0, 160.0, fd));   // the troughs between the polygons
        cu = mix(rock, cu, smoothstep(0.62, 0.8, up));
        cu = mix(cu, snow, smoothstep(0.7, 0.84, n0 + n2 * 0.25) * smoothstep(0.75, 0.9, up) * 0.85);
        cu = mix(cu, sand * 0.85, beach); cu = mix(cu, wetSand, wet);
      }
      // mountains: alpine meadows with flowers low down, scree and rock higher, snow from a lower line
      if (bw2.g > 0.004) {
        vec3 meadowA = mix(vec3(0.2, 0.3, 0.1), vec3(0.32, 0.4, 0.15), n1) * (0.8 + 0.3 * n2);
        meadowA = mix(meadowA, vec3(0.62, 0.56, 0.32), smoothstep(0.86, 0.96, lnNoise(q * 3.1)) * (1.0 - smoothstep(10.0, 80.0, fd)) * 0.35);
        float vegA = smoothstep(0.72, 0.86, up) * (1.0 - smoothstep(0.35, 0.55, rel + n1 * 0.1));
        ca = mix(mix(rock, gravel, 0.5 * smoothstep(0.3, 0.6, n2)), meadowA, vegA);
        ca = mix(ca, snow, smoothstep(0.5, 0.65, rel + n1 * 0.12) * smoothstep(0.5, 0.72, up) * smoothstep(120.0, 220.0, hh));
        ca = mix(ca, sand * 0.9, beach); ca = mix(ca, wetSand, wet);
      }
      // steppe: golden dry grass, greener hollows, dark bare soil in patches and on the walls of the gullies
      if (bw2.b > 0.004) {
        cs = mix(vec3(0.5, 0.43, 0.24), vec3(0.42, 0.4, 0.2), n1) * (0.85 + 0.25 * n2);
        cs = mix(cs, vec3(0.3, 0.33, 0.15), smoothstep(0.6, 0.8, n0) * 0.45);
        cs = mix(cs, vec3(0.3, 0.24, 0.17), smoothstep(0.7, 0.86, n2) * 0.35);
        cs = mix(cs, vec3(0.38, 0.3, 0.2), (1.0 - smoothstep(0.76, 0.92, up)) * 0.7);
        float bS = smoothstep(2.4 + n2 * 1.2, 0.9, hh) * smoothstep(0.82, 0.93, up);
        cs = mix(cs, sand, bS); cs = mix(cs, wetSand, (1.0 - smoothstep(0.3, 1.4, hh)) * bS);
      }
      // savanna: tall tan grass, red laterite soil in patches and tracks, pinkish-grey granite on the domes
      if (bw2.a > 0.004) {
        cv = mix(vec3(0.58, 0.48, 0.26), vec3(0.5, 0.44, 0.22), n1) * (0.85 + 0.25 * n2);
        cv = mix(cv, mix(vec3(0.52, 0.27, 0.15), vec3(0.62, 0.35, 0.2), n3), smoothstep(0.66, 0.82, n2 + (n1 - 0.5) * 0.3) * 0.7);
        vec3 rockV = mix(vec3(0.45, 0.4, 0.36), vec3(0.58, 0.52, 0.47), n1) * (0.8 + 0.3 * n3);
        cv = mix(cv, rockV, (1.0 - smoothstep(0.65, 0.85, up)));
        cv = mix(cv, sand, beach * 0.8); cv = mix(cv, wetSand, wet);
      }
      // wetlands: sedges, brown peat, bright sphagnum moss and standing water in pools (dark, glossy)
      if (bw3.r > 0.004) {
        cw = mix(vec3(0.16, 0.22, 0.08), vec3(0.24, 0.27, 0.11), n1);
        cw = mix(cw, vec3(0.17, 0.12, 0.08) * (0.85 + 0.3 * n3), smoothstep(0.55, 0.75, n2) * 0.6);
        cw = mix(cw, vec3(0.32, 0.38, 0.12), smoothstep(0.75, 0.9, n0) * 0.4);
        cw *= 0.85 + 0.25 * n3;
        float pool = smoothstep(0.58, 0.66, lnNoise(q * 0.02 + 1.3) * 0.7 + lnNoise(q * 0.09) * 0.3) * smoothstep(0.9, 0.97, up);
        cw = mix(cw, vec3(0.05, 0.07, 0.07), pool * 0.9);
        roughW = mix(0.9, 0.08, pool); soft = max(soft, 1.0 - pool * 0.5);
      }
      // tropics: deep lush green, darker in the damp hollows, red laterite where the ground is bare, dark wet rock on
      // the steep hillsides, pale coral sand on the beaches
      if (bw3.g > 0.004) {
        cr = mix(vec3(0.07, 0.17, 0.04), vec3(0.15, 0.27, 0.06), n1) * (0.8 + 0.3 * n2);
        cr = mix(cr, vec3(0.2, 0.3, 0.07), smoothstep(0.65, 0.85, n0) * 0.4);
        cr = mix(cr, mix(vec3(0.48, 0.2, 0.1), vec3(0.58, 0.28, 0.14), n3), smoothstep(0.76, 0.9, n2 + (n1 - 0.5) * 0.3) * 0.65);
        cr = mix(rock * vec3(0.75, 0.82, 0.7), cr, smoothstep(0.32, 0.5, up));                // the forest holds even steep slopes: rock only on cliffs
        float bR = smoothstep(3.0 + n2 * 1.5, 1.0, hh) * smoothstep(0.82, 0.93, up);
        cr = mix(cr, vec3(0.86, 0.82, 0.7) * (0.92 + 0.12 * n2), bR); cr = mix(cr, vec3(0.56, 0.52, 0.42), (1.0 - smoothstep(0.3, 1.2, hh)) * bR);
        sdR = bR;
      }
      // volcanoes: black cinder and ash, red-brown scoria in patches, dark lava fields with a ropy surface close up,
      // grey ash on the steep flanks, a little green on the old low ground, snow on the high summits
      if (bw3.b > 0.004) {
        vec3 ash = mix(vec3(0.07, 0.065, 0.065), vec3(0.16, 0.15, 0.14), n1) * (0.85 + 0.3 * n3);
        float flow = smoothstep(0.5, 0.62, lnNoise(q * 0.004 + 6.1) * 0.7 + lnNoise(q * 0.02) * 0.3);   // lobes of younger lava
        vec3 lava = mix(vec3(0.05, 0.05, 0.055), vec3(0.11, 0.1, 0.1), n2) * (1.0 + 0.25 * sin(dot(q, vec2(0.7, 0.4)) * 3.0 + n2 * 12.0) * (1.0 - smoothstep(20.0, 120.0, fd)));
        co = mix(ash, lava, flow * smoothstep(0.85, 0.95, up));
        co = mix(co, mix(vec3(0.3, 0.13, 0.08), vec3(0.42, 0.2, 0.12), n3), smoothstep(0.72, 0.88, n2 + (n0 - 0.5) * 0.4) * 0.6);
        co = mix(co, vec3(0.3, 0.29, 0.27) * (0.8 + 0.3 * n1), (1.0 - smoothstep(0.7, 0.85, up)) * 0.6);
        co = mix(co, vec3(0.14, 0.2, 0.07) * (0.8 + 0.4 * n2), smoothstep(0.62, 0.8, n0) * (1.0 - smoothstep(0.04, 0.12, rel)) * (1.0 - flow) * 0.7);
        co = mix(co, snow, smoothstep(0.75, 0.9, rel + n1 * 0.1) * smoothstep(0.55, 0.75, up) * smoothstep(300.0, 450.0, hh));
        co = mix(co, vec3(0.12, 0.11, 0.1), beach * 0.8);                                  // black sand
      }
      float bs = bw.r + bw.g + bw.b + bw.a + bw2.r + bw2.g + bw2.b + bw2.a + bw3.r + bw3.g + bw3.b + 1e-4;
      c = (c * bw.r + cp * bw.g + cd * bw.b + ct * bw.a + cu * bw2.r + ca * bw2.g + cs * bw2.b + cv * bw2.a + cw * bw3.r + cr * bw3.g + co * bw3.b) / bs;
      float sdD = smoothstep(0.62, 0.85, up) * (1.0 - smoothstep(0.25, 0.4, rel) * smoothstep(0.9, 0.97, up) * 0.75);
      sd = (sd * (bw.r + bw.a + bw2.r + bw2.g + bw2.b + bw2.a + bw3.b) + beachP * bw.g + sdD * bw.b + sdR * bw3.g) / bs;
      rough = (rough * (bs - bw3.r) + roughW * bw3.r) / bs;
    }
    // forest litter under the trees (the vegetation's forest cover, js/models/plants/vegetation.js): needles under
    // conifers, leaves under broadleaf trees (more colour in autumn), moss in patches; ragged edges
    if (uForestOn > 0.5) {
      vec4 fo = texture2D(tForest, q / uLand.x);
      float lit = smoothstep(0.12, 0.55, fo.r + (n1 - 0.5) * 0.3 + (n3 - 0.5) * 0.08) * veg * (1.0 - snowy) * (1.0 - beach);
      vec3 needles = mix(vec3(0.17, 0.1, 0.055), vec3(0.27, 0.16, 0.085), n2) * (0.85 + 0.25 * n3);
      vec3 leaves = mix(vec3(0.21, 0.15, 0.075), vec3(0.3, 0.2, 0.095), n2) * (0.85 + 0.25 * n3);
      leaves = mix(leaves, vec3(0.45, 0.26, 0.07), uSeason * 0.6 * smoothstep(0.4, 0.8, n3));
      vec3 litter = mix(leaves, needles, fo.g);
      // close up: single needles, leaves and twigs as a fine speckle (fades out by ~40 m)
      float sp = mix(0.5, lnNoise(q * 13.0) * 0.6 + lnNoise(q * 37.0 + 3.3) * 0.4, (1.0 - smoothstep(5.0, 40.0, fd)));
      litter *= 0.7 + 0.6 * sp;
      litter = mix(litter, mix(vec3(0.12, 0.19, 0.06), vec3(0.2, 0.26, 0.09), n1) * (0.8 + 0.4 * sp), smoothstep(0.55, 0.8, n2) * 0.5);
      c = mix(c, litter, lit * 0.9); soft = max(soft, lit); rk *= 1.0 - lit * 0.6;
    }
  }
  // grunt innej planety (T.ground): barwa jej skały (regolit, rdza, bazalt) w miejsce ziemskiej, ta sama jasność i wzór
  if (uGround.w > 0.0) c = mix(c, uGround.rgb * dot(c, vec3(0.3, 0.59, 0.11)) / 0.42, uGround.w);
  vec4 cvS = vec4(0.0);                                  // mokra ziemia, kałuże, śnieg (js/envs/land/cover.js)
  if (uCvOn > 0.5 && hh > 0.05) cvS = cvGround(c, q, hh, up, fd, rk);
  rough = cvRough(rough, cvS);
  // koryto potoku: żwir i otoczaki na dnie i tuż przy wodzie, mokre do ok. 20 cm od brzegu
  vec2 brook = cutAt(q); float inBed = 1.0 - smoothstep(0.1, 0.9, brook.y + (n3 - 0.5) * 0.9);
  // skarpa wcięta przez wodę: niżej ziemia, wysoko w górach skała; rysunek także w pionie, więc ściana progu się nie rozmazuje
  vec2 cutG = vec2(0.0); if (brook.x > 0.0) cutG = vec2(cutAt(q + vec2(0.5, 0.0)).r - cutAt(q - vec2(0.5, 0.0)).r, cutAt(q + vec2(0.0, 0.5)).r - cutAt(q - vec2(0.0, 0.5)).r);
  float upC = 1.0 / sqrt(1.0 + dot(cutG, cutG)), cutK = smoothstep(0.03, 0.25, brook.x) * (1.0 - smoothstep(0.78, 0.92, upC)) * (1.0 - smoothstep(60.0, 110.0, fd));
  if (cutK > 0.0) {
    vec2 wall = vec2(q.x - q.y * 0.7, q.y + hh * 1.6); float w1 = cvNoise(wall * 1.7), w2 = cvNoise(wall * 6.3 + 2.0), w3 = cvNoise(wall * 19.0 + 5.0);
    vec3 earth = mix(vec3(0.125, 0.1, 0.075), vec3(0.215, 0.18, 0.14), w1 * 0.6 + w2 * 0.4) * (0.75 + 0.5 * w3), stoneW = rock * (0.55 + 0.5 * w1 + 0.35 * w2) * (0.8 + 0.4 * w3);
    c = mix(c, mix(earth, stoneW, max(smoothstep(0.2, 0.45, rel + (w1 - 0.5) * 0.15), 1.0 - smoothstep(0.42, 0.62, upC + (w2 - 0.5) * 0.2))), cutK * (1.0 - cvS.x)); rk = mix(rk, 0.7, cutK);
  }
  if (inBed > 0.0) {
    float s1 = cvNoise(q * 5.5), s2 = cvNoise(q * 13.0 + 3.1), stone = smoothstep(0.3, 0.7, s1 * 0.6 + s2 * 0.4);
    vec3 cob = mix(vec3(0.16, 0.14, 0.115), mix(vec3(0.28, 0.26, 0.23), vec3(0.38, 0.345, 0.29), cvNoise(q * 3.1 + 8.0)), stone);
    cob = mix(cob, rock, 1.0 - smoothstep(0.55, 0.8, up));
    c = mix(c, cob, inBed); float wetB = 1.0 - smoothstep(0.0, 0.35, brook.y + (s1 - 0.5) * 0.4);
    c *= 1.0 - 0.45 * wetB; rough = mix(rough, mix(0.85, 0.25, wetB), inBed); rk = mix(rk, 0.8, inBed); cvS *= 1.0 - inBed;
  }
  vec4 lavaE = lavaGround(c, rough, q, fd); cvS *= 1.0 - lavaE.a; rk = mix(rk, 1.0, lavaE.a); soft *= 1.0 - lavaE.a; sd *= 1.0 - lavaE.a;   // lawa: żar i skorupa (lava.js)
  diffuseColor.rgb = c;
  // the normal per pixel from the heightmap (the vertex grid is 4 texels wide far away) and, close up, a fine relief of
  // the ground — tufts and stones, stronger and sharper on rock — so the shape of the ground reads under any light
  float le = uLand.x / uLand.y;
  vec3 lnN = normalize(vec3(landH(vLandP.xz - vec2(le, 0.0)) - landH(vLandP.xz + vec2(le, 0.0)), 2.0 * le, landH(vLandP.xz - vec2(0.0, le)) - landH(vLandP.xz + vec2(0.0, le))));
  lnN = normalize(lnN + vec3(cutG.x, 0.0, cutG.y) * lnN.y);
  if (lavaE.a > 0.0) lnN = normalize(lnN + vec3(lavaAt(q - vec2(4.0, 0.0)).r - lavaAt(q + vec2(4.0, 0.0)).r, 0.0, lavaAt(q - vec2(0.0, 4.0)).r - lavaAt(q + vec2(0.0, 4.0)).r) / 8.0 * lnN.y);
  vec3 lnB = lnN;
  if (cvS.x > 0.0) {   // the drifts' own slopes
    vec4 dh = vec4(cvLift(q - vec2(le, 0.0), hh), cvLift(q + vec2(le, 0.0), hh), cvLift(q - vec2(0.0, le), hh), cvLift(q + vec2(0.0, le), hh));
    lnB = normalize(lnN + vec3(dh.x - dh.y, 0.0, dh.z - dh.w) / (2.0 * le) * lnN.y); lnN = lnB;
  }
  float mk = (1.0 - smoothstep(30.0, 260.0, fd));
  if (mk > 0.0) {
    float amp = mix(0.35, 1.2, rk) * mk * (1.0 - 0.5 * soft) * (1.0 - 0.6 * sd);
    #define LN_MICRO(p) ((lnFbm((p) * 0.18) * 0.9 + lnFbm((p) * 0.7 + 5.3) * 0.3 + lnNoise((p) * 2.6) * mix(0.05, 0.12, rk)) * amp)
    float m0 = LN_MICRO(q), mx = LN_MICRO(q + vec2(0.2, 0.0)), mz = LN_MICRO(q + vec2(0.0, 0.2));
    lnN = normalize(lnN + vec3(m0 - mx, 0.0, m0 - mz) / 0.2);
    // sand: wind ripples ~12 cm apart across a west-south-west wind and grains — the slope of the ripples directly
    // (too fine for the differences above), only within ~35 m
    float rs = sd * (1.0 - smoothstep(6.0, 35.0, fd));
    if (rs > 0.0) {
      // sinuous, breaking crests: the phase wanders at two scales, the ripples fade in and out in patches
      vec2 rd = vec2(0.83, 0.55); float ph = dot(q, rd) * 52.0 + lnNoise(q * 0.9) * 6.0 + lnNoise(q * 3.1 + 1.7) * 2.5;
      float ra = 0.2 * smoothstep(0.25, 0.7, lnNoise(q * 0.35 + 4.4)) * (0.6 + 0.4 * lnNoise(q * 1.7));
      lnN = normalize(lnN + vec3(rd.x, 0.0, rd.y) * (ra * cos(ph) * rs) + vec3(lnNoise(q * 31.0) - 0.5, 0.0, lnNoise(q * 31.0 + 7.0) - 0.5) * 0.25 * rs);
    }
  }
  if (uCvOn > 0.5) lnN = cvNormal(lnN, lnB, q, fd, cvS);
  float lnSky = mix(1.0, pow(texture2D(tSky, q / uLand.x).r, 2.0), uSkyOcc);
`;

// teren z drobną rzeźbą (T.grain): te same shadery, tylko wysokość i nachylenie z poziomów szczegółu (fineground.js) zamiast z samej mapy
const swap = (text, ...pairs) => { for (const [a, b] of pairs) { if (!text.includes(a)) throw new Error('landkit: fine relief — no such place in the shader: ' + a.slice(0, 60)); text = text.replace(a, b); } return text; };
const onFine = (text) => GLSL_LAND + GLSL_FINE + text.replace(GLSL_LAND, '').replace(/\blandH\(/g, 'gndH(');
const FINE_NORMAL = [/* glsl */`float lh = landH(lxz);
  vec3 objectNormal = normalize(vec3(landH(lxz - vec2(e, 0.0)) - landH(lxz + vec2(e, 0.0)), 2.0 * e, landH(lxz - vec2(0.0, e)) - landH(lxz + vec2(0.0, e))));`, 'vec3 lg = gnd(lxz); float lh = lg.x; vec3 objectNormal = normalize(vec3(-lg.y, 1.0, -lg.z));'];
const FINE_PIXEL = [
  ['float hh = vLandP.y, up = normalize(vLandN).y;', 'float hh = vLandP.y; vec3 lg = gnd(vLandP.xz); float up = 1.0 / sqrt(1.0 + dot(lg.yz, lg.yz));'],
  ['float le = uLand.x / uLand.y;', 'float le = max(1.0, gndStep(vLandP.xz));'],
  ['vec3 lnN = normalize(vec3(landH(vLandP.xz - vec2(le, 0.0)) - landH(vLandP.xz + vec2(le, 0.0)), 2.0 * le, landH(vLandP.xz - vec2(0.0, le)) - landH(vLandP.xz + vec2(0.0, le))));', 'vec3 lnN = normalize(vec3(-lg.y, 1.0, -lg.z));'],
];
function terrainMaterial(lu, extra, fine) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
  const u = { ...lu, ...extra };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = (fine ? onFine(TERRAIN_VERT_HEAD) : TERRAIN_VERT_HEAD) + sh.vertexShader
      .replace('#include <beginnormal_vertex>', fine ? swap(TERRAIN_VERT_NORMAL, FINE_NORMAL) : TERRAIN_VERT_NORMAL)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, landRise(lxz, lh, lcut) - uDrop, position.z);');
    sh.fragmentShader = (fine ? onFine(TERRAIN_FRAG_HEAD) : TERRAIN_FRAG_HEAD) + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (fine ? swap(TERRAIN_FRAG_COLOR, ...FINE_PIXEL) : TERRAIN_FRAG_COLOR))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = rough;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= 1.0 - 0.85 * lavaE.a; material.specularColorBlended *= 1.0 - 0.85 * lavaE.a; material.specularF90 *= 1.0 - 0.85 * lavaE.a;')   // gruz skorupy sam się zasłania: prawie bez odbicia nieba
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lavaE.rgb;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(lnN, 0.0)).xyz);')
      // the sky's light (and its reflection) by how much sky the ground sees; the sun a little too (cavities and the
      // floors of gullies are lit by less of it — they also hide in their own small shadows), so the relief reads at noon
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
reflectedLight.indirectDiffuse *= lnSky;
reflectedLight.directDiffuse *= mix(1.0, lnSky, 0.45);
#if defined( USE_ENVMAP ) && defined( STANDARD )
  reflectedLight.indirectSpecular *= computeSpecularOcclusion(saturate(dot(geometryNormal, geometryViewDir)), lnSky, material.roughness);
#endif`);
  };
  m.customProgramCacheKey = () => 'landkit-terrain' + (fine ? '-fine' : '');
  return m;
}
function terrainDepthMaterial(lu, extra, fine) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  const u = { ...lu, ...extra };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    const head = GLSL_LAND + GLSL_COVER + GLSL_CUT + GLSL_LAVA + 'uniform float uDrop;\n' + GLSL_RISE, h = fine ? 'gndH' : 'landH';
    sh.vertexShader = (fine ? onFine(head) : head) + sh.vertexShader.replace('#include <begin_vertex>',
      'vec2 lxz = (modelMatrix * vec4(position, 1.0)).xz; float lh = ' + h + '(lxz); vec3 transformed = vec3(position.x, landRise(lxz, lh, cutAt(lxz + uLandOff)) - uDrop, position.z);');
  };
  m.customProgramCacheKey = () => 'landkit-depth' + (fine ? '-fine' : '');
  return m;
}

let _noBiome = null;
const NO_BIOME = () => _noBiome || (_noBiome = Object.assign(new THREE.DataTexture(new Uint8Array([255, 0, 0, 0]), 1, 1), { needsUpdate: true }));
let _zeroBiome = null;   // tekstury dalszych biomów, gdy ich nie ma: zero wszędzie
const ZERO_BIOME = () => _zeroBiome || (_zeroBiome = Object.assign(new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1), { needsUpdate: true }));
// tekstury wag biomów do mundurów: pierwsza z RegionKit biomeTexture, kolejne z jej userData.more
export const biomeLayers = (bt) => [bt || NO_BIOME(), (bt && bt.userData.more && bt.userData.more[0]) || ZERO_BIOME(), (bt && bt.userData.more && bt.userData.more[1]) || ZERO_BIOME()];

// Fine grid (texel cells, n×n) and far grid (4-texel cells, n×n) around the camera, snapped to their cells.
export function terrainMeshes(T, tex, opt = {}) {
  const n = opt.n || 256, nf = opt.nFar || 192;
  const lu = opt.uniforms || landUniforms(T, tex);      // pass the sea's land uniforms to share them
  if (opt.uniforms) setLand(lu, T, tex);
  Object.assign(lu, opt.cover || coverUniforms());      // pokrycie pogodą: od sceny bazowej albo wyłączone
  const cut = opt.cut || null; Object.assign(lu, cut ? cut.uniforms : cutUniforms());   // koryta potoków (bedcut.js): od sceny bazowej albo wyłączone
  let fineG = null, fineNow = false, rings = [];   // drobna rzeźba (T.grain): poziomy szczegółu i ich siatki
  let hot = null; Object.assign(lu, lavaUniforms());   // lawa (setLava): jej uniformy przepisuje się do wspólnych
  const groundV = (T2) => (T2.ground ? new THREE.Vector4(...T2.ground) : new THREE.Vector4(0, 0, 0, 0));   // T.ground [r, g, b, ile] — grunt innej planety
  const common = { tSky: { value: skyTexture(T) }, uSkyOcc: { value: opt.skyOcc ?? 1 }, tForest: { value: NO_BIOME() }, uForestOn: { value: 0 }, uSeason: { value: 0 }, uRelief: { value: T.relief }, uTime: { value: 0 }, tBiome: { value: biomeLayers(opt.biome)[0] }, tBiome2: { value: biomeLayers(opt.biome)[1] }, tBiome3: { value: biomeLayers(opt.biome)[2] }, uBiomeOn: { value: opt.biome ? 1 : 0 }, uGround: { value: groundV(T) } };
  const mk = (cells, cell, drop, hole) => {
    const g = new THREE.PlaneGeometry(cells * cell, cells * cell, cells, cells); g.rotateX(-Math.PI / 2);
    const extra = { ...common, uDrop: { value: drop }, uHole: { value: hole }, uSnap: { value: new THREE.Vector4(0, 0, 1, 0) } };
    const mesh = new THREE.Mesh(g, terrainMaterial(lu, extra, !!fineG));
    mesh.customDepthMaterial = terrainDepthMaterial(lu, extra, !!fineG);
    mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = false;   // ships cast on the land; the land does not shadow itself (acne on steep faces at this grid)
    mesh.userData.cell = cell; mesh.userData.extra = extra;
    return mesh;
  };
  const group = new THREE.Group(); group.name = 'terrain';
  let fine, far, close = null;   // close — gęste siatki przy kamerze (oczko ok. 1 m i 0,5 m), tylko przy korytach potoków
  const CLOSE = 124;              // m — najwyżej tyle od środka do brzegu gęstszej siatki (okno koryt ma 128)
  function buildClose() {
    const c = T.size / T.res, k = Math.floor(CLOSE / c); if (!k) return [];   // oczko większe niż okno — bez gęstych siatek
    const ratio = 2 * Math.ceil(c / 2), n1 = 2 * k * ratio, s = c / ratio;
    return [mk(n1, s, 0, new THREE.Vector3()), mk(n1, s / 2, 0, new THREE.Vector3())].map((m, i) => { m.userData.half = n1 * s / 2 / (i + 1); m.userData.extra.uSnap.value.w = i ? s : c; m.userData.snap = i ? 4 * s : c; group.add(m); return m; });
  }
  // gęste siatki i okno koryt za kamerą; bez potoków w pobliżu, z wysoka i na rzadkiej siatce — schowane
  // siatka poziomu w dziewięciu kawałkach o wspólnym materiale: poza kadrem karta ich nie dostaje, środkowy chowa się pod gęstszym poziomem
  const PART = [0, 72, MESH_CELLS - 72, MESH_CELLS];
  function ringOf(k) {
    const s = ringStep(k), half = MESH_CELLS / 2 * s, extra = { ...common, uDrop: { value: 0 }, uHole: { value: new THREE.Vector3() }, uSnap: { value: new THREE.Vector4(0, 0, 1, 0) } }, mat = terrainMaterial(lu, extra, true), dep = terrainDepthMaterial(lu, extra, true), ring = new THREE.Group();
    for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) {
      const w = PART[a + 1] - PART[a], d = PART[b + 1] - PART[b], cx = (PART[a] + w / 2) * s - half, cz = (PART[b] + d / 2) * s - half, g = new THREE.PlaneGeometry(w * s, d * s, w, d); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
      const m = new THREE.Mesh(g, mat); m.customDepthMaterial = dep; m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(); m.userData = { extra, cx, cz, hw: w * s / 2, hd: d * s / 2, r: Math.hypot(w, d) * s / 2 }; ring.add(m);
    }
    ring.userData = { extra, half, core: (MESH_CELLS / 2 - 72) * s, at: '' }; ring.visible = false; return ring;
  }
  const dropMesh = (m) => { for (const q of m.isGroup ? m.children : [m]) { q.geometry.dispose(); q.material.dispose(); q.customDepthMaterial.dispose(); } };
  // poziomy szczegółu za kamerą: siatka poziomu stoi tam, gdzie jego okno; w rzadszym poziomie — dziura pod gęstszym (z zakładką jak wyżej)
  function updateRings(camera) {
    const ox = lu.uLandOff.value.x, oz = lu.uLandOff.value.y, x = camera.position.x + ox, z = camera.position.z + oz; fineG.update(x, z, camera.position.y - Math.max(0, sampleHeight(T, T.wrap ? wrapM(x) : x, T.wrap ? wrapM(z) : z)), fineNow);
    let inner = null; rings.forEach((m, k) => {
      const q = ringLevel(k), L = fineG.levels[q], on = fineG.uniforms.uFine.value[q].w > 0.5; m.visible = on; if (!on) return;
      m.position.set(L.x - ox, 0, L.z - oz); hole(m, inner, ringStep(k));
      const H = m.userData.extra.uHole.value, D = m.userData, key = L.x + ',' + L.z; m.children[4].visible = !(H.z > 0 && Math.max(Math.abs(H.x - m.position.x), Math.abs(H.y - m.position.z)) + D.core <= H.z);
      if (D.at !== key) { D.at = key; for (const p of m.children) { const u = p.userData, [lo, hi] = fineG.range(q, L.x + u.cx - u.hw, L.z + u.cz - u.hd, L.x + u.cx + u.hw, L.z + u.cz + u.hd), y = (hi - lo) / 2 + 40 + 12 * L.step; p.boundingSphere.set(new THREE.Vector3(u.cx, (lo + hi) / 2, u.cz), Math.hypot(u.r, y)); } }   // 40 m — na lawę i zaspy
      inner = m;
    });
    hole(fine, inner, T.size / T.res * 0.7);
    if (cut && cut.beds) { const A = rings[1]; if (A.visible && camera.position.y < 1e4 && cut.beds.around(x, z, 150).length) cut.place(A.position.x + ox, A.position.z + oz, CLOSE); else cut.off(); }
  }
  const hole = (m, inner, step) => { const h = m.userData.extra.uHole.value; if (inner) h.set(inner.position.x, inner.position.z, inner.userData.half - Math.max(3, step * 2)); else h.z = 0; };
  function updateClose(camera) {
    if (fineG) { updateRings(camera); return; }
    const x = camera.position.x, z = camera.position.z, ox = lu.uLandOff.value.x, oz = lu.uLandOff.value.y, low = ((cut && cut.beds) || hot) && camera.position.y - Math.max(0, sampleHeight(T, T.wrap ? wrapM(x + ox) : x + ox, T.wrap ? wrapM(z + oz) : z + oz)) < 160, on = low && ((hot && hot.near(x + ox, z + oz, 150)) || (cut && cut.beds && cut.beds.around(x + ox, z + oz, 150).length > 0));
    if (on && !close) close = buildClose();
    const show = !!(on && close.length); if (close) for (const m of close) m.visible = show;
    if (!show) { if (cut) cut.off(); fine.userData.extra.uHole.value.z = 0; return; }
    for (const m of close) { const g = m.userData.snap; m.position.set(Math.round((x + ox) / g) * g - ox, 0, Math.round((z + oz) / g) * g - oz); m.userData.extra.uSnap.value.set(m.position.x, m.position.z, m.userData.half, m.userData.extra.uSnap.value.w); }
    const [a, b] = close; fine.userData.extra.uHole.value.set(a.position.x, a.position.z, a.userData.half - 5.0); a.userData.extra.uHole.value.set(b.position.x, b.position.z, b.userData.half - 3.0);   // zakładka: przy wygładzaniu krawędzi (MSAA) piksel patrzony pod małym kątem obejmuje kilka metrów gruntu, bez niej prześwitywało niebo
    if (cut && cut.beds) cut.place(a.position.x + ox, a.position.z + oz, a.userData.half);
  }
  const wrapM = (v) => ((v % T.size) + T.size) % T.size;
  function build(T2) {
    for (const m of group.children) dropMesh(m);
    group.clear(); close = null; rings = []; if (fineG) { fineG.dispose(); fineG = null; for (const k of ['tFine', 'uFine', 'uFineAt']) delete lu[k]; }
    if (T2.grain) { fineG = createFineGround(T2); Object.assign(lu, fineG.uniforms); }
    const c = T2.size / T2.res;
    fine = mk(n, c, 0, new THREE.Vector3(0, 0, 0));
    far = mk(nf, c * 4, 0.6, new THREE.Vector3(0, 0, (n / 2 - 6) * c));
    group.add(fine, far);
    if (fineG) for (let k = 0; k < RINGS; k++) { const m = ringOf(k); rings.push(m); group.add(m); }
    common.uRelief.value = T2.relief; common.uGround.value = groundV(T2);
    if (T2 !== T) { common.tSky.value.dispose(); common.tSky.value = skyTexture(T2); T = T2; }
  }
  build(T);
  return {
    group, uniforms: lu,
    set(T2, tex2) { setLand(lu, T2, tex2); build(T2); },
    // biome weights texture (RegionKit biomeTexture) or null: one temperate palette everywhere
    setBiome(bt) { const L = biomeLayers(bt); common.tBiome.value = L[0]; common.tBiome2.value = L[1]; common.tBiome3.value = L[2]; common.uBiomeOn.value = bt ? 1 : 0; },
    // snap each grid so its vertices sit on the map's lattice (map = world + offset): the land never swims
    update(camera) {
      const ox = lu.uLandOff.value.x, oz = lu.uLandOff.value.y;
      for (const m of [fine, far]) {
        const c = m.userData.cell;
        m.position.set(Math.round((camera.position.x + ox) / c) * c - ox, 0, Math.round((camera.position.z + oz) / c) * c - oz);
      }
      far.userData.extra.uHole.value.set(fine.position.x, fine.position.z, far.userData.extra.uHole.value.z);
      updateClose(camera);
    },
    // lawa terenu (js/envs/land/lava.js) albo null
    setLava(l) { hot = l || null; const u = hot ? hot.uniforms : lavaUniforms(); lu.tLava.value = u.tLava.value; lu.uLava4.value.copy(u.uLava4.value); lu.uLavaT.value = u.uLavaT.value; },
    set fineNow(on) { fineNow = !!on; },   // true — poziomy liczone od razu, bez wątku (testy, zrzuty)
    get fine() { return fineG; },   // poziomy szczegółu (fineground.js) albo null
    dispose() { if (fineG) fineG.dispose(); fineG = null; },
    get triangles() { return (n * n + nf * nf + rings.filter((m) => m.visible).length * MESH_CELLS ** 2) * 2 + (close && close.length && close[0].visible ? 4 * close[0].geometry.parameters.widthSegments ** 2 : 0); },
    // forest cover texture (vegetation.js forestTexture: r — cover, g — conifer share) for the litter under the trees, or
    // null — no litter; season 0 summer … 1 autumn (the leaf litter's colour)
    setForest(tex, season = 0) { common.tForest.value = tex || NO_BIOME(); common.uForestOn.value = tex ? 1 : 0; common.uSeason.value = season; },
    // how strongly the sky visibility darkens the sky's light on the ground (0 — off, 1 — full)
    set skyOcc(k) { common.uSkyOcc.value = Math.max(0, Math.min(1, +k || 0)); }, get skyOcc() { return common.uSkyOcc.value; },
  };
}

// Barrier buoys along the edge of a bounded map (one instanced draw call): red and black, every `spacing` metres.
// A map too small for the line (under 120 m + one spacing) has none.
export function barrierBuoys(T, spacing = 80) {
  if (!(Number.isFinite(spacing) && spacing > 0)) throw new Error(`barrierBuoys: spacing (m) above 0, got ${spacing}`);
  const inset = 60, L = T.size - inset * 2, per = Math.max(0, Math.floor(L / spacing)), count = per * 4;
  const g = new THREE.CylinderGeometry(0.35, 0.9, 3.2, 10); g.translate(0, 1.0, 0);
  const top = new THREE.SphereGeometry(0.45, 10, 6); top.translate(0, 2.9, 0);
  const merged = new THREE.BufferGeometry();
  const geos = [g.toNonIndexed(), top.toNonIndexed()];
  const pos = [], nor = [], col = [];
  geos.forEach((q, gi) => { pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) col.push(...(gi ? [0.05, 0.05, 0.05] : [0.7, 0.08, 0.06])); });
  merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); merged.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); merged.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mesh = new THREE.InstancedMesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), count);
  const m = new THREE.Matrix4(); let k = 0;
  for (let side = 0; side < 4; side++) for (let i = 0; i < per; i++) {
    const t = inset + (i + 0.5) * spacing, x = side === 0 ? t : side === 1 ? T.size - inset : side === 2 ? T.size - t : inset, z = side === 0 ? inset : side === 1 ? t : side === 2 ? T.size - inset : T.size - t;
    m.makeTranslation(x, 0, z); mesh.setMatrixAt(k++, m);
  }
  mesh.instanceMatrix.needsUpdate = true; mesh.castShadow = true; mesh.name = 'barrier buoys';
  mesh.userData.inset = inset;
  return mesh;
}
