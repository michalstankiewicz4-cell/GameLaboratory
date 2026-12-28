// Bryła wypukła z punktów (środowisko ląd): otoczka wypukła małego zbioru narożników (odłamek budynku — wielokąt
// wyciągnięty na grubość, wyrwane drzewo, przedmiot rzucony w budynek), jej ściany i krawędzie do zderzeń (SAT,
// js/behaviors/land/items.js) i masa: objętość, tensor bezwładności jednorodnej bryły względem początku układu
// (punkty podane względem środka ciężkości — wtedy to tensor względem środka ciężkości).
//   convexFromPoints(pts, mass) → { verts: [Vector3], faces: [Vector3], edges: [Vector3], half: [hx, hy, hz], r, vol,
//     invI: Matrix3 (odwrotność tensora w układzie bryły) }
//   pts: Float32Array albo tablica [x, y, z, …] (do 64 punktów — otoczka liczona wprost, raz na bryłę)
// faces — po jednej normalnej z każdej pary równoległych ścian (bryła to przecięcie warstw między skrajnymi rzutami),
// edges — kierunki krawędzi (bez powtórzeń i bez zwrotu). Tensor: rozkład na czworościany (początek układu, trójkąt
// ściany), całki momentów drugiego rzędu wprost ze wzorów na czworościan.
import * as THREE from '../../../vendor/three/three.module.js';

const MAX_PTS = 64;

export function convexFromPoints(pts, mass) {
  if (!(pts && pts.length >= 12 && pts.length % 3 === 0)) throw new Error('convexFromPoints: pts — at least 4 points [x, y, z, …]');
  if (pts.length / 3 > MAX_PTS) throw new Error(`convexFromPoints: at most ${MAX_PTS} points`);
  if (!(Number.isFinite(mass) && mass > 0)) throw new Error('convexFromPoints: mass — a number > 0');
  // punkty bez powtórzeń
  const P = [];
  let scale = 0;
  for (let i = 0; i < pts.length; i += 3) {
    const p = new THREE.Vector3(pts[i], pts[i + 1], pts[i + 2]);
    if (![p.x, p.y, p.z].every(Number.isFinite)) throw new Error('convexFromPoints: pts — finite numbers');
    scale = Math.max(scale, Math.abs(p.x), Math.abs(p.y), Math.abs(p.z));
  }
  const tolP = Math.max(1e-9, scale * 1e-7);
  for (let i = 0; i < pts.length; i += 3) {
    const p = new THREE.Vector3(pts[i], pts[i + 1], pts[i + 2]);
    if (!P.some((q) => q.distanceToSquared(p) < tolP * tolP)) P.push(p);
  }
  const n = P.length, tol = Math.max(1e-9, scale * 1e-6);
  // płaszczyzny ścian: trójki punktów, dla których cała reszta leży po jednej stronie (liczby wprost — bez obiektów
  // w pętli; trójka leżąca w znanej już ścianie pomijana od razu)
  const X = P.map((p) => p.x), Y = P.map((p) => p.y), Z = P.map((p) => p.z);
  const planes = [];
  const addPlane = (nx, ny, nz, d) => {
    for (const pl of planes) if (pl.n.x * nx + pl.n.y * ny + pl.n.z * nz > 1 - 1e-9 && Math.abs(pl.d - d) < tol) return;
    const on = []; for (let m = 0; m < n; m++) if (Math.abs(nx * X[m] + ny * Y[m] + nz * Z[m] - d) <= tol) on.push(m);
    planes.push({ n: new THREE.Vector3(nx, ny, nz), d, on, has: new Set(on) });
  };
  const known = (i, j, k) => { for (const pl of planes) if (pl.has.has(i) && pl.has.has(j) && pl.has.has(k)) return true; return false; };
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const ax = X[j] - X[i], ay = Y[j] - Y[i], az = Z[j] - Z[i];
    for (let k = j + 1; k < n; k++) {
      const bx = X[k] - X[i], by = Y[k] - Y[i], bz = Z[k] - Z[i];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const len = Math.hypot(nx, ny, nz); if (len < tol * scale) continue;
      nx /= len; ny /= len; nz /= len;
      const d = nx * X[i] + ny * Y[i] + nz * Z[i];
      let pos = false, neg = false;
      for (let m = 0; m < n; m++) { const s = nx * X[m] + ny * Y[m] + nz * Z[m] - d; if (s > tol) { pos = true; if (neg) break; } else if (s < -tol) { neg = true; if (pos) break; } }
      if (pos && neg) continue;
      if (known(i, j, k)) continue;
      if (!pos) addPlane(nx, ny, nz, d);
      if (!neg) addPlane(-nx, -ny, -nz, -d);
    }
  }
  if (planes.length < 4) throw new Error('convexFromPoints: the points span no volume');
  // obwód ściany: otoczka jej punktów w 2D (łańcuch monotoniczny, bez punktów współliniowych), w kolejności numerów
  const corners = (pl) => {
    if (pl.on.length < 4) return pl.on;
    const ex = new THREE.Vector3(Math.abs(pl.n.x) < 0.6 ? 1 : 0, Math.abs(pl.n.x) < 0.6 ? 0 : 1, 0).cross(pl.n).normalize(), ey = new THREE.Vector3().crossVectors(pl.n, ex);
    const Q = pl.on.map((m) => ({ m, x: P[m].dot(ex), y: P[m].dot(ey) })).sort((a, b) => a.x - b.x || a.y - b.y), eps = tol * scale;
    const chain = (list) => { const h = []; for (const p of list) { while (h.length > 1) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) > eps) break; h.pop(); } h.push(p); } h.pop(); return h; };
    const keep = new Set([...chain(Q), ...chain(Q.slice().reverse())].map((q) => q.m));
    return keep.size >= 3 ? pl.on.filter((m) => keep.has(m)) : pl.on;
  };
  // ściany jako wielokąty (punkty po kolei wokół środka ściany), objętość i całki momentów z czworościanów (0, a, b, c)
  let vol = 0, xx = 0, yy = 0, zz = 0, xy = 0, xz = 0, yz = 0;
  const c = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (const pl of planes) {
    // tylko narożniki ściany: punkty w jej środku i na krawędziach nie są obwodem
    pl.on = corners(pl);
    c.set(0, 0, 0); for (const m of pl.on) c.add(P[m]); c.multiplyScalar(1 / pl.on.length);
    u.copy(P[pl.on[0]]).sub(c).normalize(); w.crossVectors(pl.n, u);
    const ring = pl.on.slice().sort((a, b) => { const pa = e1.copy(P[a]).sub(c), pb = e2.copy(P[b]).sub(c); return Math.atan2(pa.dot(w), pa.dot(u)) - Math.atan2(pb.dot(w), pb.dot(u)); });
    for (let t = 1; t + 1 < ring.length; t++) {
      const a = P[ring[0]], b = P[ring[t]], d = P[ring[t + 1]];
      const det = a.x * (b.y * d.z - b.z * d.y) - a.y * (b.x * d.z - b.z * d.x) + a.z * (b.x * d.y - b.y * d.x);   // 6 · objętość ze znakiem
      vol += det / 6;
      const sq = (p, q, r) => p * p + q * q + r * r + p * q + p * r + q * r;
      const pr = (p1, p2, q1, q2, r1, r2) => 2 * (p1 * p2 + q1 * q2 + r1 * r2) + p1 * q2 + p2 * q1 + p1 * r2 + p2 * r1 + q1 * r2 + q2 * r1;
      xx += det / 60 * sq(a.x, b.x, d.x); yy += det / 60 * sq(a.y, b.y, d.y); zz += det / 60 * sq(a.z, b.z, d.z);
      xy += det / 120 * pr(a.x, a.y, b.x, b.y, d.x, d.y); xz += det / 120 * pr(a.x, a.z, b.x, b.z, d.x, d.z); yz += det / 120 * pr(a.y, a.z, b.y, b.z, d.y, d.z);
    }
  }
  if (!(vol > 1e-15)) throw new Error('convexFromPoints: the points span no volume');
  const rho = mass / vol;
  const I = new THREE.Matrix3().set(
    rho * (yy + zz), -rho * xy, -rho * xz,
    -rho * xy, rho * (xx + zz), -rho * yz,
    -rho * xz, -rho * yz, rho * (xx + yy));
  const invI = I.clone().invert();
  // punkty otoczki, normalne ścian (bez par równoległych), kierunki krawędzi (sąsiednie ściany: dwa wspólne punkty)
  const used = new Set(); for (const pl of planes) for (const m of pl.on) used.add(m);
  const verts = [...used].sort((a, b) => a - b).map((m) => P[m].clone());
  const faces = [];
  for (const pl of planes) if (!faces.some((f) => Math.abs(f.dot(pl.n)) > 1 - 1e-9)) faces.push(pl.n.clone());
  const edges = [];
  for (let i = 0; i < planes.length; i++) for (let j = i + 1; j < planes.length; j++) {
    const A = planes[i], B = planes[j];
    let shared = 0; for (const m of A.on) if (B.has.has(m) && ++shared >= 2) break;
    if (shared < 2) continue;
    const e = new THREE.Vector3().crossVectors(A.n, B.n); if (e.lengthSq() < 1e-18) continue;
    e.normalize();
    if (!edges.some((f) => Math.abs(f.dot(e)) > 1 - 1e-9)) edges.push(e);
  }
  const half = [0, 0, 0]; let r = 0;
  for (const p of verts) { half[0] = Math.max(half[0], Math.abs(p.x)); half[1] = Math.max(half[1], Math.abs(p.y)); half[2] = Math.max(half[2], Math.abs(p.z)); r = Math.max(r, p.length()); }
  return { verts, faces, edges, half, r, vol, invI };
}
