// Model doctor — assemblies and physics: colliders through one another, models entering one another, bodies the game cannot build.
import * as THREE from '../../../vendor/three/three.module.js';
import { convexFromPoints } from '../../../js/behaviors/land/convex.js';
import { SEVERITY } from './list.js';
import { v0, allowed, closedShape, triTree } from './parts.js';

// pierce: collider boxes (opts.colliders). A thin box (a plate: its thinnest half-size under a fifth of the next) is
// pierced by another box when points of the other, inside the plate's face, lie clearly on both sides of it — the
// other goes through, not just up to it (a joint, a wall standing on a floor, a beam ending in a wall)
export function pierce({ opts, findings }) {
  if (!opts.colliders || opts.colliders.length < 2) return;
  const B = opts.colliders.map((c, i) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(c.rot || [0, 0, 0])));
    const ax = [0, 1, 2].map((k) => new THREE.Vector3(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0).applyQuaternion(q));
    const name = c.name || `collider ${i} (${c.half.map((h) => (2 * h).toFixed(2)).join('×')} @ ${c.at.map((x) => (+x).toFixed(2)).join(', ')})`;
    return { c: new THREE.Vector3(...c.at), ax, e: c.half, name, src: c };
  });
  const span = new THREE.Box3(); B.forEach((b) => span.expandByPoint(b.c));
  const Lc = Math.max(1e-3, span.getSize(v0).length()), d = new THREE.Vector3(), p = new THREE.Vector3(), N = 9, seen = new Set();
  for (const b of B) {
    const ord = [0, 1, 2].sort((i, j) => b.e[i] - b.e[j]), [kn, ku, kv] = ord;
    if (b.e[kn] > 0.2 * b.e[ku]) continue;                                     // not a plate
    const nrm = b.ax[kn], u = b.ax[ku], v = b.ax[kv];
    for (const a of B) {
      if (a === b) continue;
      if (a.c.distanceTo(b.c) > Math.hypot(...a.e) + Math.hypot(...b.e)) continue;
      // how far the other sticks out on each side of the plate, measured inside the plate's face; where it crosses
      // the plate's mid-plane (zero crossings between neighbouring samples)
      const clear = Math.max(4 * (Math.min(...a.e) + b.e[kn]), 0.01 * Lc);
      let front = 0, back = 0;
      const S = new Float32Array(N * N * N), U = new Float32Array(N * N * N), Vv = new Float32Array(N * N * N), IN = new Uint8Array(N * N * N), at = (i, j, k) => (i * N + j) * N + k;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
        p.copy(a.c).addScaledVector(a.ax[0], a.e[0] * (2 * i / (N - 1) - 1)).addScaledVector(a.ax[1], a.e[1] * (2 * j / (N - 1) - 1)).addScaledVector(a.ax[2], a.e[2] * (2 * k / (N - 1) - 1));
        d.copy(p).sub(b.c);
        const q = at(i, j, k), su = d.dot(u) / b.e[ku], sv = d.dot(v) / b.e[kv], sn = d.dot(nrm);
        S[q] = sn; U[q] = su; Vv[q] = sv; IN[q] = Math.abs(su) <= 0.98 && Math.abs(sv) <= 0.98 ? 1 : 0;
        if (!IN[q]) continue;
        if (sn > b.e[kn]) front = Math.max(front, sn - b.e[kn]); else if (sn < -b.e[kn]) back = Math.max(back, -sn - b.e[kn]);
      }
      if (!(front > clear && back > clear) || (opts.pierceOk && opts.pierceOk(a.src, b.src))) continue;
      // the crossing line on the plate's face: across the face — a pass-through; along an edge of the face (the outer
      // quarter) — a corner where two plates overlap (a hopper's sheets), not reported
      const cu = [], cv = [];
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
        const q = at(i, j, k);
        for (const r of [i + 1 < N ? at(i + 1, j, k) : -1, j + 1 < N ? at(i, j + 1, k) : -1, k + 1 < N ? at(i, j, k + 1) : -1]) {
          if (r < 0 || !(IN[q] && IN[r]) || S[q] * S[r] >= 0) continue;
          const f = S[q] / (S[q] - S[r]); cu.push(U[q] + (U[r] - U[q]) * f); cv.push(Vv[q] + (Vv[r] - Vv[q]) * f);
        }
      }
      if (cu.length) {
        const range = (l) => Math.max(...l) - Math.min(...l), mean = (l) => Math.abs(l.reduce((x, y) => x + y, 0) / l.length);
        const where = range(cu) < range(cv) ? mean(cu) : mean(cv);
        if (where > 0.75) continue;
      }
      const pair = [a.name, b.name].sort().join('|');
      if (seen.has(pair)) continue;
      seen.add(pair);
      const corners = (o) => { const out = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) out.push(o.c.clone().addScaledVector(o.ax[0], x * o.e[0]).addScaledVector(o.ax[1], y * o.e[1]).addScaledVector(o.ax[2], z * o.e[2]).toArray()); return out; };
      findings.push({ check: 'pierce', severity: SEVERITY.pierce, parts: [a.name, b.name], meshes: [], src: [], extra: { boxes: [corners(a), corners(b)] },   // corners in the model's frame (the page draws them)
        detail: `${a.name} passes through ${b.name} (sticks out ${(front * 100).toFixed(0)} and ${(back * 100).toFixed(0)} cm on its two sides)` });
    }
  }
}

// clash: assembly — sampled vertices of a piece deep inside a closed piece of another model (point inside, and still
// inside when moved by the depth along ±x, ±y, ±z: a point on a touching face or in a fit is not a clash)
export function clash({ root, opts, meshes, add }) {
  if (!opts.components || !opts.components.length) return;
  const comps = new Set(opts.components), depth = opts.clashDepth || 3e-4;
  const compOf = (o) => { for (let p = o; p; p = p.parent) if (comps.has(p)) return p; return null; };
  const list = meshes.filter((m) => !m.nan).map((m) => ({ m, c: compOf(m.o) })).filter((q) => q.c);
  const trees = new Map(), tree = (m) => { if (!trees.has(m)) trees.set(m, triTree(m.o)); return trees.get(m); };
  const dir = new THREE.Vector3(0.3113, 0.8271, 0.4679).normalize(), r = new THREE.Ray(), q = new THREE.Vector3(), w = new THREE.Vector3();
  const insideW = (pW, m) => {   // point in world space inside the closed mesh m: odd number of crossings
    const tr = tree(m); if (!tr.box.containsPoint(pW)) return false;
    r.origin.copy(pW); r.direction.copy(dir); let n = 0;
    for (let k = 0; k < 64; k++) { const h = tr.hit(r, 1e9); if (!h) break; n++; r.origin.addScaledVector(dir, h.t + 1e-7); }
    return n % 2 === 1;
  };
  const OFF = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const deep = (pW, m, d) => insideW(pW, m) && OFF.every(([x, y, z]) => insideW(w.set(pW.x + x * d, pW.y + y * d, pW.z + z * d), m));
  const wb = (m) => m.box.clone().applyMatrix4(root.matrixWorld);
  const boxes = new Map(list.map((x) => [x.m, wb(x.m)]));
  const nameOf = (c) => c.name || (c.userData && c.userData.part) || 'model';
  // userData.clashWith = ['.j', 'crank'] on a part (or an ancestor): it may enter only models whose name ends with one
  // of these — e.g. a crank pin in the rods' bushings; a clash with any other model is still reported (Tornado.io)
  const badWith = new Set();
  const fitsInto = (o, comp) => { const n = nameOf(comp); for (let p = o; p && p !== comp; p = p.parent) { const w = p.userData && p.userData.clashWith; if (Array.isArray(w) && w.some((x) => typeof x === 'string' && x.trim() && n.endsWith(x))) return true; } return false; };
  // an empty entry would fit every name: it allows nothing and is reported
  for (const { m } of list) { let bad = null; for (let p = m.o; p && !bad; p = p === root ? null : p.parent) { const w = p.userData && p.userData.clashWith; if (w !== undefined && (!Array.isArray(w) || w.some((x) => typeof x !== 'string' || !x.trim()))) bad = p; } if (bad && !badWith.has(bad)) { badWith.add(bad); add('clash', [m], `userData.clashWith on ${bad.name || 'a part'} — a list of names (an empty entry is ignored)`); } }
  const seen = new Set();
  for (const A of list) for (const B of list) {
    if (A.c === B.c || !closedShape(B.m.g)) continue;
    if (!opts.ignoreAllow && (allowed(A.m.o, 'clash') || allowed(B.m.o, 'clash'))) continue;   // a fit declared on the piece (bolt shank in its hole)
    const ba = boxes.get(A.m), bb = boxes.get(B.m);
    if (!ba.clone().expandByScalar(-depth).intersectsBox(bb)) continue;
    if (opts.clashOk && opts.clashOk(A.c, B.c)) continue;
    if (!opts.ignoreAllow && (fitsInto(A.m.o, B.c) || fitsInto(B.m.o, A.c))) continue;   // a pin in the bore of the named model
    const key = A.m.o.id + ':' + B.m.o.id; if (seen.has(key)) continue; seen.add(key);
    const nv = A.m.W.length / 3, step = Math.max(1, Math.floor(nv / 48));
    let worst = 0; const at = new THREE.Vector3();
    for (let i = 0; i < nv; i += step) {
      q.fromArray(A.m.W, i * 3).applyMatrix4(root.matrixWorld);
      if (!bb.containsPoint(q) || !deep(q, B.m, depth)) continue;
      let d = depth; while (d < 0.2 && deep(q, B.m, d * 2)) d *= 2;
      if (d > worst) { worst = d; at.copy(q); }
    }
    if (worst) add('clash', [A.m, B.m], `${nameOf(A.c)} enters ${nameOf(B.c)} (≥ ${(worst * 1000).toFixed(worst < 0.001 ? 1 : 0)} mm near ${at.x.toFixed(3)}, ${at.y.toFixed(3)}, ${at.z.toFixed(3)})`);
  }
}

// body: every convex body the game would make of the pieces is built for real (once per shape); one that cannot be built
// is a mistake of the model — in the game it would show only when the piece breaks off
export function body({ opts, findings }) {
  if (!opts.bodies) return;
  const known = new Map();
  for (const b of opts.bodies) {
    const p = b.pts, key = Array.from(p, (x, i) => (x - p[i % 3]).toFixed(5)).join();   // the same shape elsewhere: the same answer
    if (!known.has(key)) { let err = ''; try { convexFromPoints(p, 1); } catch (e) { err = e.message.replace(/^\w+: /, ''); } known.set(key, err); }
    const err = known.get(key); if (!err || (!opts.ignoreAllow && b.mesh && allowed(b.mesh, 'body'))) continue;
    findings.push({ check: 'body', severity: SEVERITY.body, parts: [b.name], detail: `no physics body: ${err} (it has ${p.length / 3} corners)`, meshes: b.mesh ? [b.mesh] : [], src: [] });
  }
}
