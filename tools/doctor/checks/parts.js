// Model doctor — what the checks share: which pieces count, their names, triangles in the model's frame, closed shapes,
// overlaps of flat triangles, a tree of a piece's triangles for rays. v0…n are scratch vectors (one check uses them at a time).
import * as THREE from '../../../vendor/three/three.module.js';

export const CLOSED = new Set(['BoxGeometry', 'SphereGeometry', 'IcosahedronGeometry', 'OctahedronGeometry', 'DodecahedronGeometry',
  'TetrahedronGeometry', 'TorusGeometry', 'TorusKnotGeometry', 'ExtrudeGeometry', 'CapsuleGeometry']);
export const SOLID_MATS = ['isMeshStandardMaterial', 'isMeshPhysicalMaterial', 'isMeshLambertMaterial', 'isMeshPhongMaterial', 'isMeshBasicMaterial'];

export const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
export const matsOf = (o) => (Array.isArray(o.material) ? o.material : [o.material]);
// drawn without writing depth (glass drawn in two passes, see-through covers): such a piece never fights another one
// in depth — the drawing order decides what is on top
export const noDepth = (o) => matsOf(o).every((x) => x && x.depthWrite === false);
// see-through: what is inside it can be seen (glass, a clear cover) — transparent and not writing depth, faint, or
// transmitting light
export const clearPiece = (o) => matsOf(o).some((x) => x && (x.transmission > 0 || (x.transparent && (x.opacity < 0.95 || x.depthWrite === false))));

export function visibleInTree(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
// a mesh with several materials is examined only when all of them are solid: one transparent group drops the whole mesh
// (its solid triangles too) — no model has such a mesh yet (docs/tools/doctor.md)
export function isSolid(o) {
  if (!(o.layers.mask & 1)) return false;   // not on the layer cameras draw (collision solids, js/core/layers.js)
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !visibleInTree(o) || o.userData.doctorSkip) return false;   // doctorSkip: kształt z shadera (np. włosy) — geometria nic nie mówi
  return matsOf(o).every((m) => m && m.visible !== false && !m.wireframe && SOLID_MATS.some((k) => m[k]) && !(m.transparent && m.opacity < 0.95)
    && m.blending !== THREE.AdditiveBlending);
}
export function partName(o, i = 0) {
  const path = [];
  for (let p = o.parent; p; p = p.parent) if (p.userData && p.userData.part && p.name) path.unshift(p.name);
  let own = o.name;
  if (!own) {
    // no name: what it is, its size and colour — copies of one part get one name, so their findings group as ×n
    const m = matsOf(o)[0], g = o.geometry, kind = (!g || g.type === 'BufferGeometry' ? 'mesh' : g.type.replace('Geometry', '').toLowerCase());
    let size = '';
    if (g && g.attributes && g.attributes.position) {
      if (!g.boundingBox) g.computeBoundingBox();
      const s = g.boundingBox.getSize(new THREE.Vector3()).multiply(o.scale);
      size = ' ' + [s.x, s.y, s.z].map((v) => +Math.abs(v).toFixed(2)).join('×');
    }
    own = kind + size + (m && m.color ? ' #' + m.color.getHexString() : '');
  }
  return [...path, own].join(' › ');
}
export function allowed(o, check) {
  for (let p = o; p; p = p.parent) {
    const ok = p.userData && p.userData.doctorOk;
    if (ok && (ok === check || ok === '*' || (Array.isArray(ok) && ok.includes(check)))) return true;
  }
  return false;
}
export function closedShape(g) {
  if (g.userData && g.userData.closed) return true;
  if (typeKnownClosed(g)) return true;
  let r = SEALED.get(g); if (r === undefined) SEALED.set(g, r = sealed(g)); return r;
}
// a closed, consistently wound shape found from the triangles alone (lathes closed on themselves, merged or hand-made
// geometry): with vertices at the same place joined, every edge is used as often one way as the other. Its signed volume
// then says for sure whether it is inside-out, so it does not need the ray test for open surfaces
export const SEALED = new WeakMap();
export function sealed(g) {
  const pos = g.attributes.position, idx = g.index ? g.index.array : null, count = idx ? idx.length : pos ? pos.count : 0;
  if (count < 12 || count > 900000) return false;
  if (g.drawRange && (g.drawRange.start > 0 || g.drawRange.count < count)) return false;
  if (!g.boundingBox) g.computeBoundingBox();
  const q = g.boundingBox.getSize(new THREE.Vector3()).length() * 1e-5; if (!(q > 0)) return false;
  const ids = new Map(), at = new Int32Array(pos.count), b = g.boundingBox.min;
  for (let i = 0; i < pos.count; i++) { const k = Math.round((pos.getX(i) - b.x) / q) + ',' + Math.round((pos.getY(i) - b.y) / q) + ',' + Math.round((pos.getZ(i) - b.z) / q); let j = ids.get(k); if (j === undefined) ids.set(k, j = ids.size); at[i] = j; }
  const N = ids.size, edges = new Map();
  for (let k = 0; k + 2 < count; k += 3) {
    const t = [0, 1, 2].map((c) => at[idx ? idx[k + c] : k + c]); if (t[0] === t[1] || t[1] === t[2] || t[2] === t[0]) continue;
    for (let c = 0; c < 3; c++) { const a = t[c], d = t[(c + 1) % 3], key = Math.min(a, d) * N + Math.max(a, d); const n = (edges.get(key) || 0) + (a < d ? 1 : -1); if (n) edges.set(key, n); else edges.delete(key); }
  }
  return edges.size === 0;
}
export function typeKnownClosed(g) {
  if (!CLOSED.has(g.type)) return g.type === 'CylinderGeometry' && g.parameters && !g.parameters.openEnded && (g.parameters.thetaLength == null || g.parameters.thetaLength >= Math.PI * 2 - 1e-6);
  const p = g.parameters || {};
  if (g.type === 'SphereGeometry') return (p.phiLength == null || p.phiLength >= Math.PI * 2 - 1e-6) && (p.thetaLength == null || p.thetaLength >= Math.PI - 1e-6);
  if (g.type === 'TorusGeometry') return p.arc == null || p.arc >= Math.PI * 2 - 1e-6;
  return true;
}
// thin pieces (rails, wires, ladders) do not stop a shell and are skipped as obstacles in "arc"
export function thin(m, L) {
  const p = m.g.parameters;
  if (m.g.type === 'CylinderGeometry' && p && Math.max(p.radiusTop, p.radiusBottom) < 0.0012 * L) return true;
  const s = m.box.getSize(new THREE.Vector3()).toArray().sort((a, b) => a - b); return s[1] < 0.0025 * L;
}
// a rod (cylinder much longer than thick): its long side triangles are needles by nature and harmless
export function rod(g) { const p = g.parameters; return g.type === 'CylinderGeometry' && p && p.height > 30 * Math.max(p.radiusTop, p.radiusBottom); }

// world-space triangles of one mesh (relative to the examined root), and its box
export function collect(o, i, toRoot) {
  const g = o.geometry, pos = g.attributes.position;
  if (!pos) return null;
  const idx = g.index ? g.index.array : null, count = idx ? idx.length : pos.count;
  const W = new Float32Array(pos.count * 3), box = new THREE.Box3(), mw = new THREE.Matrix4().multiplyMatrices(toRoot, o.matrixWorld);
  let nan = false;
  for (let k = 0; k < pos.count; k++) {
    v0.fromBufferAttribute(pos, k).applyMatrix4(mw);
    if (!isFinite(v0.x) || !isFinite(v0.y) || !isFinite(v0.z)) { nan = true; continue; }
    W[k * 3] = v0.x; W[k * 3 + 1] = v0.y; W[k * 3 + 2] = v0.z; box.expandByPoint(v0);
  }
  // mirrored (negative scale): three.js draws it with the winding reversed, so its triangles' facing is read reversed too
  const mirrored = mw.determinant() < 0;
  return { o, g, W, idx, tris: Math.floor(count / 3), box, nan, mirrored, name: partName(o, i), src: o.userData.src || g.userData?.src || '' };
}
export function triVerts(m, t, a, b, c) {
  const i0 = m.idx ? m.idx[t * 3] : t * 3, i1 = m.idx ? m.idx[t * 3 + 1] : t * 3 + 1, i2 = m.idx ? m.idx[t * 3 + 2] : t * 3 + 2;
  a.fromArray(m.W, i0 * 3);
  if (m.mirrored) { c.fromArray(m.W, i1 * 3); b.fromArray(m.W, i2 * 3); } else { b.fromArray(m.W, i1 * 3); c.fromArray(m.W, i2 * 3); }
}
// signed volume in the geometry's own space (three.js corrects mirrored objects itself, not mirrored geometry)
export function signedVolume(g) {
  const pos = g.attributes.position, idx = g.index ? g.index.array : null, count = idx ? idx.length : pos.count;
  let vol = 0;
  for (let k = 0; k < count; k += 3) {
    v0.fromBufferAttribute(pos, idx ? idx[k] : k); v1.fromBufferAttribute(pos, idx ? idx[k + 1] : k + 1); v2.fromBufferAttribute(pos, idx ? idx[k + 2] : k + 2);
    vol += v0.dot(e1.crossVectors(v1, v2)) / 6;
  }
  return vol;
}
// 2D triangles overlap (separating axes), each shrunk a little so faces sharing only an edge don't count
export function overlap2D(A, B) {
  const shrink = (T) => { const cx = (T[0] + T[2] + T[4]) / 3, cy = (T[1] + T[3] + T[5]) / 3; return T.map((v, i) => (i % 2 ? cy : cx) + (v - (i % 2 ? cy : cx)) * 0.9); };
  const a = shrink(A), b = shrink(B);
  for (const T of [a, b]) for (let i = 0; i < 3; i++) {
    const x1 = T[i * 2], y1 = T[i * 2 + 1], x2 = T[((i + 1) % 3) * 2], y2 = T[((i + 1) % 3) * 2 + 1];
    const nx = y1 - y2, ny = x2 - x1;
    let aMin = Infinity, aMax = -Infinity, bMin = Infinity, bMax = -Infinity;
    for (let k = 0; k < 3; k++) {
      const pa = a[k * 2] * nx + a[k * 2 + 1] * ny; aMin = Math.min(aMin, pa); aMax = Math.max(aMax, pa);
      const pb = b[k * 2] * nx + b[k * 2 + 1] * ny; bMin = Math.min(bMin, pb); bMax = Math.max(bMax, pb);
    }
    if (aMax <= bMin || bMax <= aMin) return false;
  }
  return true;
}
// the overlap of two 2D triangles (B clipped by convex A): its centroid, or null
export function overlapCentroid(A, B) {
  let poly = [[B[0], B[1]], [B[2], B[3]], [B[4], B[5]]];
  const area = (T) => (T[2] - T[0]) * (T[5] - T[1]) - (T[4] - T[0]) * (T[3] - T[1]), sgn = area(A) >= 0 ? 1 : -1;
  for (let i = 0; i < 3 && poly.length; i++) {
    const x1 = A[i * 2], y1 = A[i * 2 + 1], x2 = A[((i + 1) % 3) * 2], y2 = A[((i + 1) % 3) * 2 + 1];
    const side = (p) => sgn * ((x2 - x1) * (p[1] - y1) - (y2 - y1) * (p[0] - x1));
    const out = [];
    for (let k = 0; k < poly.length; k++) {
      const P = poly[k], Q = poly[(k + 1) % poly.length], sp = side(P), sq = side(Q);
      if (sp >= 0) out.push(P);
      if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
    }
    poly = out;
  }
  if (poly.length < 3) return null;
  let cx = 0, cy = 0; for (const p of poly) { cx += p[0]; cy += p[1]; }
  return [cx / poly.length, cy / poly.length];
}
export const inTree = (o, root) => { for (; o; o = o.parent) if (o === root) return true; return false; };

// A bounding-volume tree over a mesh's triangles in world space (instances included) for fast first hits: hit(ray, far)
// returns { t, normal (the face's normal in the geometry's own space, as THREE's raycast gives it), mat } or null.
export function triTree(o) {
  const g = o.geometry, pos = g.attributes.position, idx = g.index, mats = [];
  // what is drawn: the draw range; its groups only with a list of materials (one material draws the whole range)
  const r0 = g.drawRange.start, r1 = Math.min(idx ? idx.count : pos.count, r0 + g.drawRange.count);
  const ranges = Array.isArray(o.material) && g.groups && g.groups.length ? g.groups.map((gr) => [Math.max(r0, gr.start), Math.min(r1, gr.start + gr.count), gr.materialIndex || 0]) : [[r0, r1, 0]];
  // a morphed mesh in its present pose
  const morphed = !!(g.morphAttributes.position && o.morphTargetInfluences && o.morphTargetInfluences.some(Boolean)), at = (v, i) => (morphed ? o.getVertexPosition(i, v) : v.fromBufferAttribute(pos, i));
  const insts = o.isInstancedMesh ? Array.from({ length: o.count }, (_, k) => { const m = new THREE.Matrix4(); o.getMatrixAt(k, m); return m.premultiply(o.matrixWorld); }) : [o.matrixWorld];
  const P = [], N = [], va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (const mw of insts) for (const [s0, s1, mi] of ranges) {
    const end = Math.min(s1, idx ? idx.count : pos.count);
    for (let k = s0; k + 2 < end + 0.5 && k + 2 < (idx ? idx.count : pos.count); k += 3) {
      const ia = idx ? idx.getX(k) : k, ib = idx ? idx.getX(k + 1) : k + 1, ic = idx ? idx.getX(k + 2) : k + 2;
      at(va, ia); at(vb, ib); at(vc, ic);
      e1.subVectors(vc, vb); e2.subVectors(va, vb); const n = e1.cross(e2); const l = n.length(); if (l > 0) n.divideScalar(l);
      N.push(n.x, n.y, n.z); mats.push(mi);
      va.applyMatrix4(mw); vb.applyMatrix4(mw); vc.applyMatrix4(mw);
      P.push(va.x, va.y, va.z, vb.x, vb.y, vb.z, vc.x, vc.y, vc.z);
    }
  }
  const T = mats.length, ids = new Uint32Array(T); for (let i = 0; i < T; i++) ids[i] = i;
  const cen = new Float32Array(T * 3); for (let i = 0; i < T; i++) for (let a = 0; a < 3; a++) cen[i * 3 + a] = (P[i * 9 + a] + P[i * 9 + 3 + a] + P[i * 9 + 6 + a]) / 3;
  const nodes = [];   // [minx,miny,minz,maxx,maxy,maxz,left,right,start,count]
  function build(st, cnt) {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = st; i < st + cnt; i++) { const t = ids[i] * 9; for (let v = 0; v < 9; v += 3) for (let a = 0; a < 3; a++) { const x = P[t + v + a]; if (x < mn[a]) mn[a] = x; if (x > mx[a]) mx[a] = x; } }
    const id = nodes.length; nodes.push([mn[0], mn[1], mn[2], mx[0], mx[1], mx[2], -1, -1, st, cnt]);
    if (cnt <= 6) return id;
    const ax = mx[0] - mn[0] > mx[1] - mn[1] ? (mx[0] - mn[0] > mx[2] - mn[2] ? 0 : 2) : (mx[1] - mn[1] > mx[2] - mn[2] ? 1 : 2);
    const sub = Array.from(ids.subarray(st, st + cnt)).sort((p, q) => cen[p * 3 + ax] - cen[q * 3 + ax]); ids.set(sub, st);
    const h = cnt >> 1, L = build(st, h), R = build(st + h, cnt - h);
    nodes[id][6] = L; nodes[id][7] = R; return id;
  }
  if (T) build(0, T);
  const box = T ? new THREE.Box3(new THREE.Vector3(nodes[0][0], nodes[0][1], nodes[0][2]), new THREE.Vector3(nodes[0][3], nodes[0][4], nodes[0][5])) : new THREE.Box3();
  const slab = (nd, ox, oy, oz, ix, iy, iz, far) => {
    let t0 = ((ix >= 0 ? nd[0] : nd[3]) - ox) * ix, t1 = ((ix >= 0 ? nd[3] : nd[0]) - ox) * ix;
    const ty0 = ((iy >= 0 ? nd[1] : nd[4]) - oy) * iy, ty1 = ((iy >= 0 ? nd[4] : nd[1]) - oy) * iy;
    if (t0 > ty1 || ty0 > t1) return false; if (ty0 > t0) t0 = ty0; if (ty1 < t1) t1 = ty1;
    const tz0 = ((iz >= 0 ? nd[2] : nd[5]) - oz) * iz, tz1 = ((iz >= 0 ? nd[5] : nd[2]) - oz) * iz;
    if (t0 > tz1 || tz0 > t1) return false; if (tz0 > t0) t0 = tz0; if (tz1 < t1) t1 = tz1;
    return t1 >= 0 && t0 <= far;
  };
  function hit(r, far) {
    if (!T) return null;
    const ox = r.origin.x, oy = r.origin.y, oz = r.origin.z, dx = r.direction.x, dy = r.direction.y, dz = r.direction.z;
    const ix = 1 / (dx || 1e-30), iy = 1 / (dy || 1e-30), iz = 1 / (dz || 1e-30);   // promień wzdłuż osi po ścianie pudełka: 0 · ∞ to NaN i pudełko by przepadło
    let best = far, bi = -1; const stack = [0];
    while (stack.length) {
      const nd = nodes[stack.pop()];
      if (!slab(nd, ox, oy, oz, ix, iy, iz, best)) continue;
      if (nd[6] < 0) {
        for (let i = nd[8]; i < nd[8] + nd[9]; i++) {
          const t = ids[i] * 9;
          const ax = P[t], ay = P[t + 1], az = P[t + 2];
          const e1x = P[t + 3] - ax, e1y = P[t + 4] - ay, e1z = P[t + 5] - az, e2x = P[t + 6] - ax, e2y = P[t + 7] - ay, e2z = P[t + 8] - az;
          const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
          if (det * det <= 1e-20 * (e1x * e1x + e1y * e1y + e1z * e1z) * (e2x * e2x + e2y * e2y + e2z * e2z)) continue;   // along the triangle's plane — by its own size, not in metres
          const inv = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) * inv;
          if (u < 0 || u > 1) continue;
          const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) * inv;
          if (v < 0 || u + v > 1) continue;
          const tt = (e2x * qx + e2y * qy + e2z * qz) * inv;
          if (tt >= 0 && tt < best) { best = tt; bi = ids[i]; }
        }
      } else stack.push(nd[6], nd[7]);
    }
    if (bi < 0) return null;
    return { t: best, normal: new THREE.Vector3(N[bi * 3], N[bi * 3 + 1], N[bi * 3 + 2]), mat: mats[bi] };
  }
  return { box, hit };
}
