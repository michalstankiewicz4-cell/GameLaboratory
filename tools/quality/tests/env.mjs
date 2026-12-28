// Próby naprawionych błędów — środowisko prób bez przeglądarki: atrapy document, localStorage i Worker (tyle, ile
// potrzebują moduły silnika przy imporcie), losowość z ziarnem (ta sama próba daje zawsze ten sam wynik) i wspólne
// klocki prób: ściana, budynek, bryła.
//   createEnv(root) → { root, imp(ścieżka), THREE, V3(x, y, z), quiet(fn) }
//   part(i, y, podpory, zmiany) — część budynku (kwadrat 2 × 2 m, cegła, 10 cm); square(h), ring(n, r) — wielokąty;
//   cube(h) — narożniki sześcianu; copy(x) — jak po zapisie do JSON
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const square = (h) => [[-h, -h], [h, -h], [h, h], [-h, h]];
export const ring = (n, r) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 2 * Math.PI), r * Math.sin((i / n) * 2 * Math.PI)]);
export const cube = (h) => { const p = []; for (const x of [-h, h]) for (const y of [-h, h]) for (const z of [-h, h]) p.push(x, y, z); return new Float32Array(p); };
export const part = (i, y, supports, more = {}) => ({ id: 'p' + i, mat: 'brick', poly: square(1), t: 0.1, pos: [0, y, 0], quat: [0, 0, 0, 1], supports, need: 0.5, anchor: false, seed: 1, ...more });
export const copy = (x) => JSON.parse(JSON.stringify(x));

export async function createEnv(root) {
  let s = 12345; Math.random = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const mem = new Map();
  globalThis.window = globalThis; globalThis.addEventListener ||= () => {}; globalThis.removeEventListener ||= () => {};
  globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
  // płótno: rysowanie nic nie robi, odczyt obrazu oddaje puste piksele
  const ctx = () => new Proxy({}, { get: (_, k) => (k === 'canvas' ? {} : (...a) => (/create|get/.test(String(k)) ? { data: new Uint8ClampedArray(4 * Math.max(1, a[2] || a[0] || 1) * Math.max(1, a[3] || a[1] || 1)), addColorStop() {} } : undefined)) });
  const el = () => ({ getContext: ctx, width: 1, height: 1, style: {}, addEventListener() {} });
  globalThis.document ||= { createElement: el, createElementNS: el, addEventListener() {}, removeEventListener() {} };
  const imp = (p) => import(pathToFileURL(join(root, p)).href);
  const THREE = await imp('vendor/three/three.module.js');
  // błędy konsoli, których próba oczekuje, nie zaśmiecają wyniku
  const quiet = async (fn) => { const e = console.error; console.error = () => {}; try { return await fn(); } finally { console.error = e; } };
  return { root, imp, THREE, V3: (...a) => new THREE.Vector3(...a), quiet };
}
