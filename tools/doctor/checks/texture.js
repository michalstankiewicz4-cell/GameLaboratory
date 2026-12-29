// Model doctor — textures read through UVs: squeezed, pulled out or smeared.
import * as THREE from '../../../vendor/three/three.module.js';
import { v0, v1, v2, e1, e2, n, matsOf } from './parts.js';

// uvstretch: the texture channels the piece's maps read (texture.channel → 'uv', 'uv1'…), each with the triangles whose
// material reads it (null — all of them); empty without a UV texture
function texChannels(o, tris) {
  const mats = matsOf(o), use = new Map();
  mats.forEach((mat, i) => { if (mat) for (const k of Object.keys(mat)) {
    const t = mat[k];
    if (t && t.isTexture && !t.isCubeTexture && k !== 'envMap' && t.mapping === THREE.UVMapping) { const ch = t.channel || 0; if (!use.has(ch)) use.set(ch, new Set()); use.get(ch).add(i); }
  } });
  const groups = o.geometry.groups;
  return [...use].map(([ch, set]) => {
    if (!Array.isArray(o.material) || !groups.length || mats.every((_, i) => set.has(i))) return { ch, on: null };
    const on = new Uint8Array(tris);
    for (const g of groups) if (set.has(g.materialIndex || 0)) on.fill(1, Math.floor(g.start / 3), Math.min(tris, Math.floor((g.start + g.count) / 3)));
    return { ch, on };
  });
}
// per triangle: the map from the surface (in its own plane, metres) to UV, A = D·P⁻¹; its singular values σ1 ≥ σ2;
// density √(σ1σ2) = √(UV area / area), one-way stretch σ1 / σ2. Squeezed / stretched against the area-weighted median
// of its UV island (one continuous textured surface, at least UV_ISLAND triangles)
const UV_DENSE = 3, UV_ANISO = 4, UV_AREA = 0.005, UV_ISLAND = 8;
function uvStretch(m, L, { ch, on }) {
  const uv = m.g.attributes[ch ? 'uv' + ch : 'uv']; if (!uv) return null;
  const T = m.tris, area = new Float64Array(T), rho = new Float64Array(T), ani = new Float64Array(T);
  const u = new Float32Array(6); let tot = 0, uvTot = 0;
  for (let k = 0; k < T; k++) {
    if (on && !on[k]) continue;   // another material: this channel is not read here
    const i0 = m.idx ? m.idx[k * 3] : k * 3, i1 = m.idx ? m.idx[k * 3 + 1] : k * 3 + 1, i2 = m.idx ? m.idx[k * 3 + 2] : k * 3 + 2;
    v0.fromArray(m.W, i0 * 3); v1.fromArray(m.W, i1 * 3); v2.fromArray(m.W, i2 * 3);
    e1.subVectors(v1, v0); e2.subVectors(v2, v0); n.crossVectors(e1, e2);
    const a2 = n.length(), l1 = e1.length(); if (!(a2 > 0) || !(l1 > 0)) continue;
    // the triangle in its own plane: x along e1, y across it
    const px1 = l1, px2 = e1.dot(e2) / l1, py2 = a2 / l1;
    u[0] = uv.getX(i0); u[1] = uv.getY(i0); u[2] = uv.getX(i1); u[3] = uv.getY(i1); u[4] = uv.getX(i2); u[5] = uv.getY(i2);
    const du1 = u[2] - u[0], dv1 = u[3] - u[1], du2 = u[4] - u[0], dv2 = u[5] - u[1];
    // A = D · P⁻¹, P = [[px1, px2], [0, py2]]
    const a = du1 / px1, b = (du2 - a * px2) / py2, c = dv1 / px1, d = (dv2 - c * px2) / py2;
    const S = a * a + b * b + c * c + d * d, det = Math.abs(a * d - b * c), q = Math.sqrt(Math.max(0, S * S - 4 * det * det));
    const s1 = Math.sqrt((S + q) / 2), s2 = Math.sqrt(Math.max(0, (S - q) / 2));
    area[k] = a2 / 2; rho[k] = Math.sqrt(det); ani[k] = s2 > 1e-12 * s1 ? s1 / s2 : Infinity;
    tot += area[k]; uvTot += det * area[k];
  }
  if (!(tot > 0) || !(uvTot > 1e-12 * tot)) return null;   // the UVs cover nothing: the maps are not read through them
  // the area-weighted median of val over the triangles ks — what the surface "normally" has
  const wmed = (val, ks, all) => { const o = ks.filter((k) => area[k] > 0).sort((x, y) => val[x] - val[y]); let acc = 0; for (const k of o) { acc += area[k]; if (acc >= all / 2) return val[k]; } return 0; };
  const allK = [...area.keys()], medA = wmed(ani, allK, tot);
  // UV islands: triangles joined through shared EDGES (both ends in the same place AND with the same UV) — one
  // continuous textured surface (a sphere, a lathe, a polar disc). A box's faces or a cylinder's caps are islands of
  // their own (a corner they happen to share with the same UV does not join them): each is mapped on its own, so it
  // is compared only with itself (a texture converging or pulled out inside one surface is the glitch; a different
  // density on another face is a separate question — uvsmear)
  const eps = 1e-5 * L, key = (i) => `${Math.round(m.W[i * 3] / eps)},${Math.round(m.W[i * 3 + 1] / eps)},${Math.round(m.W[i * 3 + 2] / eps)},${Math.round(uv.getX(i) * 1e5)},${Math.round(uv.getY(i) * 1e5)}`;
  const ids = new Map(), vid = (i) => { const k = key(i); let v = ids.get(k); if (v === undefined) { v = ids.size; ids.set(k, v); } return v; };
  const up = Int32Array.from({ length: T }, (_, k) => k), root = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  const edges = new Map();
  for (let k = 0; k < T; k++) {
    const c = [0, 1, 2].map((j) => vid(m.idx ? m.idx[k * 3 + j] : k * 3 + j));
    for (let j = 0; j < 3; j++) {
      const a = c[j], b = c[(j + 1) % 3], e = a < b ? a * 4294967296 + b : b * 4294967296 + a, o = edges.get(e);
      if (o === undefined) edges.set(e, k); else up[root(k)] = root(o);
    }
  }
  const islands = new Map(); for (let k = 0; k < T; k++) { const r = root(k); let l = islands.get(r); if (!l) islands.set(r, (l = [])); l.push(k); }
  let sq = 0, st = 0, sm = 0, nBad = 0, maxSq = 1, maxSt = 1, maxSm = 1, worst = -1, worstV = 0;
  for (const ks of islands.values()) {
    if (ks.length < UV_ISLAND) continue;   // a face or two: mapped evenly on its own
    let isl = 0; for (const k of ks) isl += area[k];
    const med = wmed(rho, ks, isl), mA = wmed(ani, ks, isl); if (!(med > 0)) continue;
    for (const k of ks) {
      const A = area[k]; if (!(A > 0)) continue;
      const r = rho[k] / med, sA = ani[k] / Math.max(1, mA);
      let bad = 0;
      if (r > UV_DENSE) { sq += A; maxSq = Math.max(maxSq, r); bad = r; }
      else if (r < 1 / UV_DENSE) { st += A; maxSt = Math.max(maxSt, r > 0 ? 1 / r : Infinity); bad = r > 0 ? 1 / r : 1e9; }
      else if (sA > UV_ANISO) { sm += A; maxSm = Math.max(maxSm, sA); bad = sA; }
      if (bad) { nBad++; if (bad * A > worstV) { worstV = bad * A; worst = k; } }
    }
  }
  const pc = (x) => (x / tot * 100).toFixed(x / tot < 0.1 ? 1 : 0) + ' %', x = (v) => (v === Infinity ? '∞' : v.toFixed(v < 10 ? 1 : 0));
  let local = null, at = null;
  if (sq + st + sm >= UV_AREA * tot && nBad >= 3) {
    const parts = [];
    if (sq) parts.push(`squeezed on ${pc(sq)} of the surface (up to ×${x(maxSq)} denser)`);
    if (st) parts.push(`stretched on ${pc(st)} (up to ×${x(maxSt)} sparser)`);
    if (sm) parts.push(`smeared one way on ${pc(sm)} (×${x(maxSm)} more than the rest)`);
    if (worst >= 0) { const i0 = m.idx ? m.idx[worst * 3] : worst * 3; at = [m.W[i0 * 3], m.W[i0 * 3 + 1], m.W[i0 * 3 + 2]].map((v) => +v.toFixed(3)); }
    local = `texture ${parts.join(', ')} — ${nBad} of ${T} triangles` + (at ? `, worst near (${at.join(', ')})` : '');
  }
  const smear = medA > UV_ANISO ? `the whole piece's texture is stretched one way ×${x(medA)} (UVs not in metres)` : null;
  return local || smear ? { local, smear, extra: { at, squeezed: sq / tot, stretched: st / tot, smeared: sm / tot, smearAll: medA } } : null;
}

// uvstretch and uvsmear are found together: `run` says which of them to report
export function uvstretch({ meshes, add, L, run }) {
  meshes.forEach((m) => {
    if (m.box.getSize(v0).length() < 0.01 * L) return;   // a piece under 1 % of the model: its texture is not seen
    for (const c of texChannels(m.o, m.tris)) {
      const r = uvStretch(m, L, c), at = c.ch ? ` [uv${c.ch}]` : ''; if (!r) continue;
      r.extra.channel = c.ch;
      if (r.local && run.has('uvstretch')) add('uvstretch', [m], r.local + at, r.extra);
      if (r.smear && run.has('uvsmear')) add('uvsmear', [m], r.smear + at, r.extra);
    }
  });
}
