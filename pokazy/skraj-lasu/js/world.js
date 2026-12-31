// Układ świata: rzeźba terenu, linia lasu, ścieżka, koleiny, miejsce domku i auta.
// Mapa świata jest oknem 360 × 360 m zawijanym wokół gracza: teren liczy się kafelkami tam, dokąd idzie, i nie ma końca.
import * as THREE from 'three/webgpu';
import { noise, fbm, smooth, clamp, lerp, rng } from './util.js';

export const SIZE = 360;           // bok okna mapy w metrach
export const MAP = 1024;           // rozdzielczość mapy świata
export const HOUSE = { x: 50, z: -14, rot: -0.6435, y: 0, w: 8, d: 6 };
export const CAR = { x: 38.5, z: 5.5, rot: 0.5, y: 0 };
export const SPAWN = { x: -21, z: 9.5, yaw: -1.2 };
// murek na skraju łąki, ławka przy ścieżce i drogowskaz; clear = promień bez drzew i głazów
export const PROPS = {
  wall: { x: 7.5, z: -3.6, rot: -0.12, clear: 5.2 },
  bench: { x: -7.6, z: 2.5, rot: 0.12, clear: 1.7 },
  sign: { x: -14.7, z: 4.35, rot: -0.395, clear: 1.5 },
};
export const nearProp = (x, z, m = 0) => Object.values(PROPS).some(p => Math.hypot(x - p.x, z - p.z) < p.clear + m);
// kierunek światła, zmieniany w miejscu przez cykl dnia (pogoda.js)
export const SUN = new THREE.Vector3(0.42, 0.66, 0.62).normalize();

const edge = z => 4 * Math.sin(z * 0.045) + 2.4 * Math.sin(z * 0.13 + 1);
// > 0 w lesie, < 0 na łące (przybliżona odległość od skraju)
export function forestDist(x, z) {
  return Math.max(
    edge(z) - x,
    x - (112 + 7 * Math.sin(z * 0.06) + 3 * Math.sin(z * 0.19)),
    Math.abs(z) - (92 + 6 * Math.sin(x * 0.07 + (z > 0 ? 0 : 2)) + 3 * Math.sin(x * 0.17)));
}

const facade = { x: Math.sin(HOUSE.rot), z: Math.cos(HOUSE.rot) };
export const DOOR = { x: HOUSE.x + facade.x * 4.9, z: HOUSE.z + facade.z * 4.9 };
const curve = pts => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1]))).getSpacedPoints(240);
export const PATH = curve([[-95, 40], [-64, 30], [-42, 23], [-26, 11.5], [-12, 5], [2, 6], [15, 3.5], [27, -1.5], [38, -6.5], [DOOR.x, DOOR.z]]);
export const TRACK = curve([[36.5, 7], [44, 3.2], [56, 4], [72, 14], [92, 34], [118, 50], [170, 70]]);
function distTo(poly, x, z) {
  let best = 1e9, k = 0;
  for (let i = 0; i < poly.length; i += 4) { const d = (poly[i].x - x) ** 2 + (poly[i].z - z) ** 2; if (d < best) { best = d; k = i; } }
  if (best > 400) return Math.sqrt(best);
  best = 1e9;
  for (let i = Math.max(0, k - 5); i < Math.min(poly.length - 1, k + 5); i++) {
    const a = poly[i], b = poly[i + 1], vx = b.x - a.x, vz = b.z - a.z;
    const t = clamp(((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz));
    best = Math.min(best, (a.x + vx * t - x) ** 2 + (a.z + vz * t - z) ** 2);
  }
  return Math.sqrt(best);
}
// na zachód od bramy ścieżkę prowadzi już las bez końca (sciezki.js)
export const GATE = PATH.reduce((a, p) => Math.abs(p.x + 60) < Math.abs(a.x + 60) ? p : a);
const HOMEPATH = PATH.slice(PATH.indexOf(GATE));
export const firstPath = (x, z) => distTo(PATH, x, z); // cała pierwotna ścieżka: od niej zależy układ lasu na skraju
export const homeDist = (x, z) => distTo(HOMEPATH, x, z);
let trails = null; export const setTrails = f => { trails = f; };
export const pathDist = (x, z) => Math.min(x < -75 ? 1e3 : homeDist(x, z), trails ? trails(x, z) : 1e3);
export const trackDist = (x, z) => distTo(TRACK, x, z);

function toHouse(x, z) {
  const dx = x - HOUSE.x, dz = z - HOUSE.z, c = Math.cos(HOUSE.rot), s = Math.sin(HOUSE.rot);
  return [dx * c - dz * s, dx * s + dz * c];
}
export function houseDist(x, z) {
  const [lx, lz] = toHouse(x, z);
  return Math.hypot(Math.max(0, Math.abs(lx) - HOUSE.w / 2), Math.max(0, Math.abs(lz) - HOUSE.d / 2));
}
function rawHeight(x, z) {
  const f = smooth(-4, 14, forestDist(x, z));
  let h = 5.2 * (fbm(x * 0.011 + 40, z * 0.011 + 9, 3) - 0.5) + 0.9 * (noise(x * 0.055 + 3, z * 0.055 + 70) - 0.5);
  h += f * (0.75 * (fbm(x * 0.13 + 8, z * 0.13 + 4, 3) - 0.5) + 0.8);
  h += 15 * smooth(100, 172, Math.hypot(x - 14, z * 1.12)) * lerp(1, 0.16, smooth(-10, -80, x)); // zalesione wzgórza zamykają horyzont; w stronę lasu bez końca prawie ich nie ma
  h += 0.09 * (noise(x * 0.7 + 11, z * 0.7) - 0.5);
  return h;
}
// --- woda w głębi lasu ---
// Rzeczka płynie wzdłuż poziomicy szumu: [odległość od środka nurtu, pół szerokości]. Bagno to nieregularna plama w kratce co 95 m.
const flow = (x, z) => { const a = x + 9 * Math.sin(z * 0.043) + 4 * Math.sin(z * 0.11 + 2), b = z + 8 * Math.sin(x * 0.051 + 1); return noise(a * 0.0085 + 60, b * 0.0085 + 17) + 0.35 * noise(a * 0.021 + 5, b * 0.021 + 90) - 0.70; };
export function river(x, z) {
  const near = smooth(-104, -126, x); if (near <= 0) return [1e3, 0]; const e = 0.8, f = flow(x, z), gx = (flow(x + e, z) - f) / e, gz = (flow(x, z + e) - f) / e, g = Math.hypot(gx, gz);
  return [Math.abs(f) / Math.max(g, 0.0035), (0.6 + 0.55 * noise(x * 0.03 + 7, z * 0.03)) * near];
}
const bogs = new Map(), BOG = 95;
function bogCell(i, j) {
  const k = `${i},${j}`; let b = bogs.get(k); if (b !== undefined) return b; const q = rng((i * 92821) ^ (j * 689287) ^ 5), x = (i + q.range(0.25, 0.75)) * BOG, z = (j + q.range(0.25, 0.75)) * BOG;
  b = q() < 0.5 && x < -150 ? { x, z, r: q.range(13, 22), y: rawHeight(x, z) - 0.35, ph: q() * 6.28 } : null; if (b) for (let a = 0; a < 17 && b; a++) { const d = a ? b.r * (a % 2 ? 0.7 : 1.35) : 0, t = river(x + Math.cos(a * 0.785) * d, z + Math.sin(a * 0.785) * d); if (t[0] < t[1] + 5) b = null; } bogs.set(k, b); return b;
}
// 0 = sucho, 1 = środek bagna
export function bogAt(x, z, out) {
  if (x > -115) return 0; let best = 0; const i = Math.floor(x / BOG), j = Math.floor(z / BOG);
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const c = bogCell(i + a, j + b); if (!c) continue; const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); if (d > c.r * 1.6) continue; const an = Math.atan2(dz, dx), R = c.r * (1 + 0.22 * Math.sin(an * 3 + c.ph) + 0.14 * Math.sin(an * 5 + c.ph * 2)), m = smooth(R * 1.25, R * 0.72, d); if (m > best) { best = m; if (out) out.y = c.y; } }
  return best;
}
// mostki i brody: [x, z, kierunek ścieżki, pół długości, poziom desek albo null dla brodu]
export const CROSS = [];
export const bankAt = (x, z) => 5.2 * (fbm(x * 0.011 + 40, z * 0.011 + 9, 3) - 0.5) + 0.8 + 2.4 * smooth(100, 172, Math.hypot(x - 14, z * 1.12)); // wysokość brzegu; woda 0,34 m niżej
const crossAt = (x, z, f) => { for (const c of CROSS) { const dx = x - c.x, dz = z - c.z; if (Math.abs(dx) < 6 && Math.abs(dz) < 6) { const u = dx * c.ux + dz * c.uz, v = -dx * c.uz + dz * c.ux; const r = f(c, u, v); if (r != null) return r; } } return null; };
// po czym się chodzi: ziemia albo deski mostka
export const floorAt = (x, z) => { const h = height(x, z), b = crossAt(x, z, (c, u, v) => c.y != null && Math.abs(v) < 0.75 && Math.abs(u) < c.half ? c.y + 0.10 * (1 - (u / c.half) ** 2) : null); return b == null ? h : Math.max(h, b); };
export const onBridge = (x, z) => crossAt(x, z, (c, u, v) => c.y != null && Math.abs(v) < 0.75 && Math.abs(u) < c.half ? 1 : null) === 1;
HOUSE.y = rawHeight(HOUSE.x, HOUSE.z) + 0.25;
CAR.y = lerp(rawHeight(CAR.x, CAR.z), HOUSE.y, 0.6);

const N = MAP, TL = 32, TN = N / TL, STEP = SIZE / N; // kafelek = 32 × 32 próbki = 11,25 m
export const TILE = TL * STEP;
const H = new Float32Array(N * N), G = new Float32Array(N * N), W = new Float32Array(N * N), A = new Float32Array(N * N), L = new Float32Array(N * N); // wysokość, korony, wydeptanie, trawa, lustro wody
const data = new Uint16Array(N * N * 4), hf = THREE.DataUtils.toHalfFloat, out = [0, 0, 0, 0, 0, 0], data2 = new Uint16Array(N * N * 2), bog = { y: 0 };
const mod = (a, n) => ((a % n) + n) % n;
function ground(x, z) {
  const deep = x < -90, fd = forestDist(x, z), pd = pathDist(x, z), td = deep ? 1e3 : trackDist(x, z), hd = deep ? 1e3 : houseDist(x, z);
  const n1 = noise(x * 0.9 + 5, z * 0.9 + 2), n2 = fbm(x * 0.07, z * 0.07, 3), cd = Math.hypot(x - CAR.x, z - CAR.z);
  let h = rawHeight(x, z);
  if (!deep) { h = lerp(h, HOUSE.y - 0.02, smooth(9, 1.2, hd)); h = lerp(h, CAR.y, smooth(7, 2.4, cd)); }
  // wydeptana ścieżka i dwie koleiny
  const pw = smooth(lerp(0.95, 1.25, smooth(-60, -85, x)), 0.25, pd + (n1 - 0.5) * 0.55);
  const rut = Math.abs(td - 0.72), rw = smooth(0.5, 0.1, rut + (n1 - 0.5) * 0.3) * smooth(170, 60, x);
  const yard = smooth(3.4, 0.4, hd + (n1 - 0.5) * 2.2) * 0.8;
  // koryto rzeczki i bagno; lustro wody leży pod ziemią wszędzie tam, gdzie wody nie ma
  let water = -1e3, wet = 0, run = 0;
  if (x < -100) {
    const [rd, rw2] = river(x, z), b = bogAt(x, z, bog);
    if (b > 0) { const y = lerp(h, bog.y - 0.16 + 0.42 * (fbm(x * 0.33 + 3, z * 0.33, 2) - 0.42), Math.min(1, b * 1.6)); h = y; if (b > 0.3) water = bog.y; wet = b; }
    if (rw2 > 0 && rd < rw2 + 10) h = lerp(h, bankAt(x, z), 0.8 * smooth(rw2 + 10, rw2 + 2.5, rd)); // brzeg łagodnieje
    if (rw2 > 0 && rd < rw2 + 3.2) { const s = bankAt(x, z) - 0.34, bed = s - 0.42 * smooth(rw2, rw2 * 0.25, rd), k = smooth(rw2 + 2.6, rw2 * 0.8, rd); const ford = crossAt(x, z, (c, u, v) => c.y == null && Math.abs(v) < 1.4 ? smooth(1.4, 0.7, Math.abs(v)) : null) || 0; h = lerp(h, lerp(bed, s - 0.05, ford), k); if (rd < rw2 + 1.8) water = Math.max(water, s); wet = Math.max(wet, k); run = k > 0.02 ? 1 : 0; }
  }
  h -= 0.075 * pw * (1 - wet) + 0.07 * rw;
  const wear = Math.max(pw, rw, yard);
  const canopy = smooth(-3.5, 7, fd);
  let grass = lerp(1, 0.16 + 0.35 * smooth(0.5, 0.75, n2), smooth(-1, 6, fd));
  grass *= smooth(0.35, 1.7, pd + (n1 - 0.5) * 0.5) * lerp(0.35, 1, smooth(0.8, 2.6, pd));
  if (!deep) {
    grass *= smooth(0.12, 0.42, rut) * lerp(0.4, 1, smooth(0.6, 2.4, td));
    grass *= lerp(0.0, 1, smooth(0.1, 1.2, hd)) * lerp(0.4, 1, smooth(1, 6, hd));
    grass *= lerp(0.45, 1, smooth(1.2, 3.4, cd));
  }
  if (water < -900) water = h - 1.5;
  if (wet > 0) { const dry = smooth(-0.02, 0.14, h - water); grass = lerp(grass, 1.05 * dry * smooth(0.3, 1.5, pd), wet); } // turzyca na brzegach i kępach
  out[0] = h; out[1] = canopy * (1 - 0.35 * wet); out[2] = wear * (1 - wet * 0.8); out[3] = clamp(grass); out[4] = water; out[5] = run;
}
// kafelek o globalnych numerach (tx, tz) trafia w swoje miejsce zawiniętej mapy
function bakeTile(tx, tz) {
  const i0 = mod(tx, TN) * TL, j0 = mod(tz, TN) * TL;
  for (let j = 0; j < TL; j++) for (let i = 0; i < TL; i++) {
    ground((tx * TL + i + 0.5) * STEP - SIZE / 2, (tz * TL + j + 0.5) * STEP - SIZE / 2);
    const k = (j0 + j) * N + i0 + i, q = k * 4;
    H[k] = out[0]; G[k] = out[1]; W[k] = out[2]; A[k] = out[3]; L[k] = out[4]; data2[k * 2] = hf(out[4]); data2[k * 2 + 1] = hf(out[5]);
    data[q] = hf(out[0]); data[q + 1] = hf(out[1]); data[q + 2] = hf(out[2]); data[q + 3] = hf(out[3]);
  }
}
const have = new Array(TN * TN).fill(null), dirty = new Set(); let tex, tex2;
export const tileOf = v => Math.floor((v + SIZE / 2) / TILE);
export function bake() {
  for (let z = 0; z < TN; z++) for (let x = 0; x < TN; x++) { bakeTile(x, z); have[z * TN + x] = [x, z]; }
  tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.needsUpdate = true;
  tex2 = new THREE.DataTexture(data2, N, N, THREE.RGFormat, THREE.HalfFloatType); tex2.minFilter = tex2.magFilter = THREE.LinearFilter; tex2.wrapS = tex2.wrapT = THREE.RepeatWrapping; tex2.needsUpdate = true;
  return [tex, tex2];
}
// ścieżka się zmieniła: kafelki wokół punktu trzeba policzyć od nowa
export function touchMap(x, z, r = 2.5) { for (let a = tileOf(x - r); a <= tileOf(x + r); a++) for (let b = tileOf(z - r); b <= tileOf(z + r); b++) dirty.add(`${a},${b}`); }
export const mapBusy = () => dirty.size;
const away = (tx, tz, hidden) => { const x = tx * TILE - SIZE / 2, z = tz * TILE - SIZE / 2; return hidden(x, z) && hidden(x + TILE, z) && hidden(x, z + TILE) && hidden(x + TILE, z + TILE) && hidden(x + TILE / 2, z + TILE / 2); };
// dokłada brakujące kafelki wokół gracza, najbliższe pierwsze, w granicach budżetu czasu (ms)
export function streamMap(renderer, x, z, budget, hidden) {
  const cx = tileOf(x), cz = tileOf(z), todo = [], t0 = performance.now(); let n = 0;
  for (let b = 0; b < TN; b++) for (let a = 0; a < TN; a++) {
    const tx = cx + mod(a - cx + TN / 2, TN) - TN / 2, tz = cz + mod(b - cz + TN / 2, TN) - TN / 2, h = have[b * TN + a], stale = h[0] !== tx || h[1] !== tz;
    if (stale || (dirty.size && dirty.has(`${tx},${tz}`) && (!hidden || away(tx, tz, hidden)))) todo.push([Math.max(Math.abs(tx - cx), Math.abs(tz - cz)) - (stale ? 0 : 0.5), tx, tz, b * TN + a]);
  }
  if (!todo.length) { if (!hidden) dirty.clear(); else for (const k of dirty) { const [a, b] = k.split(',').map(Number); if (Math.abs(a - cx) > TN / 2 || Math.abs(b - cz) > TN / 2) dirty.delete(k); } return 0; }
  todo.sort((p, q) => p[0] - q[0]);
  const gpu = renderer?.backend.get(tex)?.texture, gpu2 = renderer?.backend.get(tex2)?.texture, dev = renderer?.backend.device;
  for (const [, tx, tz, s] of todo) {
    if (n && performance.now() - t0 > budget) break;
    bakeTile(tx, tz); have[s] = [tx, tz]; dirty.delete(`${tx},${tz}`); n++;
    if (gpu) { const i0 = mod(tx, TN) * TL, j0 = mod(tz, TN) * TL; dev.queue.writeTexture({ texture: gpu, origin: [i0, j0] }, data, { offset: (j0 * N + i0) * 8, bytesPerRow: N * 8 }, [TL, TL]); if (gpu2) dev.queue.writeTexture({ texture: gpu2, origin: [i0, j0] }, data2, { offset: (j0 * N + i0) * 4, bytesPerRow: N * 4 }, [TL, TL]); }
  }
  return todo.length - n;
}
function sample(arr, x, z) {
  const u = (x / SIZE + 0.5) * N - 0.5, v = (z / SIZE + 0.5) * N - 0.5, iu = Math.floor(u), iv = Math.floor(v), a = u - iu, b = v - iv;
  const i = mod(iu, N), j = mod(iv, N) * N, i1 = i + 1 === N ? 0 : i + 1, j1 = mod(iv + 1, N) * N;
  return (arr[j + i] * (1 - a) + arr[j + i1] * a) * (1 - b) + (arr[j1 + i] * (1 - a) + arr[j1 + i1] * a) * b;
}
export const height = (x, z) => sample(H, x, z);
export const canopyAt = (x, z) => sample(G, x, z);
// głębokość wody (ujemna na lądzie)
export const waterAt = (x, z) => x > -100 ? -1 : sample(L, x, z) - sample(H, x, z);
export const wearAt = (x, z) => sample(W, x, z);
