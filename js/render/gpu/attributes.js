// Atrybuty geometrii ponad limit karty: WebGPU daje najwyżej 8 buforów wierzchołków na obiekt (WebGL — 16 atrybutów).
// Nasze własne atrybuty z liczb (sierść, barwy, zużycie…) idą wtedy po kilka w jednym vec4 — tłumacz czyta je stamtąd pod
// dotychczasowymi nazwami, a geometria modelu zostaje bez zmian (dochodzą do niej tylko pola gpuPack…).
//   pack(geometria) — przed rysowaniem; slot(geometria, nazwa) → { name, at, size } albo undefined
import { Float32BufferAttribute } from '../../../vendor/three/three.webgpu.js';

const LIMIT = 8, KEEP = new Set(['position', 'normal', 'uv', 'uv1', 'uv2', 'uv3', 'tangent', 'color', 'skinIndex', 'skinWeight', 'pointCorner']), DYNAMIC = 35048;
const packs = new WeakMap();
const fits = (n, a) => !KEEP.has(n) && !n.startsWith('gpuPack') && !a.isInstancedBufferAttribute && !a.isInterleavedBufferAttribute && a.array instanceof Float32Array && a.usage !== DYNAMIC && a.itemSize < 4;

export function pack(g) {
  const A = g.attributes; let p = packs.get(g);
  if (p === undefined) {
    p = null; const buffers = new Set(); for (const k in A) buffers.add(A[k].data || A[k]);
    if (buffers.size > LIMIT) {
      const list = Object.keys(A).filter((k) => fits(k, A[k])).sort((a, b) => A[b].itemSize - A[a].itemSize), bins = []; p = { slots: new Map(), bins, count: 0 };
      for (const name of list) { const size = A[name].itemSize; let b = bins.find((q) => q.used + size <= 4); if (!b) bins.push(b = { name: 'gpuPack' + bins.length, used: 0, parts: [] }); p.slots.set(name, { name: b.name, at: b.used, size }); b.parts.push({ name, at: b.used, size, from: null, version: -1 }); b.used += size; }
    }
    packs.set(g, p);
  }
  if (!p) return;
  for (const b of p.bins) for (const s of b.parts) {
    const a = A[s.name]; if (!a || (s.from === a && s.version === a.version)) continue; const n = A.position.count; let out = A[b.name];
    if (!out || out.count !== n) { out = new Float32BufferAttribute(new Float32Array(n * 4), 4); g.setAttribute(b.name, out); for (const o of b.parts) o.version = -1; }
    for (const o of b.parts) { const q = A[o.name]; if (!q || (o.from === q && o.version === q.version)) continue; for (let i = 0, c = Math.min(n, q.count); i < c; i++) for (let k = 0; k < o.size; k++) out.array[i * 4 + o.at + k] = q.array[i * o.size + k]; o.from = q; o.version = q.version; }
    out.needsUpdate = true;
  }
}
export const slot = (g, name) => { const p = g && packs.get(g); return p ? p.slots.get(name) : undefined; };
