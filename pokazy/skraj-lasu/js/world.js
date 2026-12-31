// Układ świata: rzeźba terenu, linia lasu, ścieżka, koleiny, miejsce domku i auta.
// Mapa świata jest oknem 360 × 360 m zawijanym wokół gracza: teren liczy się kafelkami tam, dokąd idzie, i nie ma końca.
import * as THREE from 'three/webgpu';
import { noise, fbm, smooth, clamp, lerp } from './util.js';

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
HOUSE.y = rawHeight(HOUSE.x, HOUSE.z) + 0.25;
CAR.y = lerp(rawHeight(CAR.x, CAR.z), HOUSE.y, 0.6);

const N = MAP, TL = 32, TN = N / TL, STEP = SIZE / N; // kafelek = 32 × 32 próbki = 11,25 m
export const TILE = TL * STEP;
const H = new Float32Array(N * N), G = new Float32Array(N * N), W = new Float32Array(N * N), A = new Float32Array(N * N);
const data = new Uint16Array(N * N * 4), hf = THREE.DataUtils.toHalfFloat, out = [0, 0, 0, 0];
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
  h -= 0.075 * pw + 0.07 * rw;
  const wear = Math.max(pw, rw, yard);
  const canopy = smooth(-3.5, 7, fd);
  let grass = lerp(1, 0.16 + 0.35 * smooth(0.5, 0.75, n2), smooth(-1, 6, fd));
  grass *= smooth(0.35, 1.7, pd + (n1 - 0.5) * 0.5) * lerp(0.35, 1, smooth(0.8, 2.6, pd));
  if (!deep) {
    grass *= smooth(0.12, 0.42, rut) * lerp(0.4, 1, smooth(0.6, 2.4, td));
    grass *= lerp(0.0, 1, smooth(0.1, 1.2, hd)) * lerp(0.4, 1, smooth(1, 6, hd));
    grass *= lerp(0.45, 1, smooth(1.2, 3.4, cd));
  }
  out[0] = h; out[1] = canopy; out[2] = wear; out[3] = clamp(grass);
}
// kafelek o globalnych numerach (tx, tz) trafia w swoje miejsce zawiniętej mapy
function bakeTile(tx, tz) {
  const i0 = mod(tx, TN) * TL, j0 = mod(tz, TN) * TL;
  for (let j = 0; j < TL; j++) for (let i = 0; i < TL; i++) {
    ground((tx * TL + i + 0.5) * STEP - SIZE / 2, (tz * TL + j + 0.5) * STEP - SIZE / 2);
    const k = (j0 + j) * N + i0 + i, q = k * 4;
    H[k] = out[0]; G[k] = out[1]; W[k] = out[2]; A[k] = out[3];
    data[q] = hf(out[0]); data[q + 1] = hf(out[1]); data[q + 2] = hf(out[2]); data[q + 3] = hf(out[3]);
  }
}
const have = new Array(TN * TN).fill(null), dirty = new Set(); let tex;
export const tileOf = v => Math.floor((v + SIZE / 2) / TILE);
export function bake() {
  for (let z = 0; z < TN; z++) for (let x = 0; x < TN; x++) { bakeTile(x, z); have[z * TN + x] = [x, z]; }
  tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.needsUpdate = true;
  return tex;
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
  const gpu = renderer?.backend.get(tex)?.texture, dev = renderer?.backend.device;
  for (const [, tx, tz, s] of todo) {
    if (n && performance.now() - t0 > budget) break;
    bakeTile(tx, tz); have[s] = [tx, tz]; dirty.delete(`${tx},${tz}`); n++;
    if (gpu) { const i0 = mod(tx, TN) * TL, j0 = mod(tz, TN) * TL; dev.queue.writeTexture({ texture: gpu, origin: [i0, j0] }, data, { offset: (j0 * N + i0) * 8, bytesPerRow: N * 8 }, [TL, TL]); }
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
export const wearAt = (x, z) => sample(W, x, z);
