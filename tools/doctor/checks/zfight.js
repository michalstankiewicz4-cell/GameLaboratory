// Model doctor — faces of two pieces lying in one plane and overlapping: they flicker.
import * as THREE from '../../../vendor/three/three.module.js';
import { v0, v1, v2, e1, e2, n, matsOf, noDepth, visibleInTree, closedShape, triVerts, overlap2D, overlapCentroid, triTree } from './parts.js';

// zfight: faces of different pieces in the same plane, overlapping
export function zfight({ root, opts, meshes, add, L }) {
  const eps = opts.planeEps || 0.0006 * L, buckets = new Map(), qn = 120;
  const keyOf = (nx, ny, nz, d) => Math.round(nx * qn) + ',' + Math.round(ny * qn) + ',' + Math.round(nz * qn) + ',' + Math.round(d / eps);
  meshes.forEach((m, mi) => {
    if (matsOf(m.o).some((x) => x.polygonOffset)) return;
    for (let k = 0; k < m.tris; k++) {
      triVerts(m, k, v0, v1, v2);
      n.crossVectors(e1.subVectors(v1, v0), e2.subVectors(v2, v0));
      const area2 = n.length(); if (area2 < 1e-12 * L * L) continue;
      n.divideScalar(area2);
      // a face lying on the ground and facing it (the underside of something standing there) is never seen
      if (opts.ground != null && n.y < -0.999 && Math.abs(v0.y - opts.ground) <= eps) continue;
      const d = n.dot(v0), key = keyOf(n.x, n.y, n.z, d);
      let b = buckets.get(key); if (!b) buckets.set(key, b = []);
      if (b.length < 600) b.push({ mi, t: k, nx: n.x, ny: n.y, nz: n.z });
    }
  });
  const pairs = new Map(), planes = new Map(), A = [0, 0, 0, 0, 0, 0], B = [0, 0, 0, 0, 0, 0], ax = new THREE.Vector3(), ay = new THREE.Vector3(), nn = new THREE.Vector3();
  // an overlap inside a third closed piece cannot be seen (spoke ends inside a hub): it does not flicker
  const closedZ = meshes.filter((m) => closedShape(m.g) && !m.nan), zray = new THREE.Raycaster(), zdir = new THREE.Vector3(0.3113, 0.8271, 0.4679).normalize();
  const zp = new THREE.Vector3(), zw = new THREE.Vector3();
  const buried = (pt, a, b) => {
    for (const other of closedZ) {
      if (other === a || other === b || !other.box.containsPoint(pt)) continue;
      const mats = matsOf(other.o), sides = mats.map((x) => x.side);
      mats.forEach((x) => { x.side = THREE.DoubleSide; });
      zray.set(zw.copy(pt).applyMatrix4(root.matrixWorld), zdir);
      let hits = 0, last = -1;
      for (const h of zray.intersectObject(other.o, false)) { if (h.distance - last > 1e-5) hits++; last = h.distance; }
      mats.forEach((x, i) => { x.side = sides[i]; });
      if (hits % 2 === 1) return true;
    }
    return false;
  };
  // can the spot be looked at? Rays leave it over the half-space its faces look into; it counts as visible when one of
  // them gets clear of the model by 15 % of its size (0.5 m in a room). Faces pressed against another piece, or the
  // underside of something lying low over the ground, are seen by nobody. Both sides of every face stop a ray
  let zTrees = null; const zRay = new THREE.Raycaster(), zo = new THREE.Vector3(), zd = new THREE.Vector3(), ze = new THREE.Vector3(), zq = new THREE.Vector3(), zn = new THREE.Vector3(), free = opts.interior ? 0.5 : 0.15 * L;
  const ZDIRS = Array.from({ length: 26 }, (_, i) => { const y = 0.06 + 0.94 * (i + 0.5) / 26, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5)); return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  const seen = (pt, nr, u, v) => {
    if (!zTrees) { const list = meshes.map((m) => m.o); root.traverse((o) => { if (o.isInstancedMesh && visibleInTree(o) && o.count && o.count < 5000 && !o.userData.doctorSkip && (o.layers.mask & 1) && matsOf(o).every((x) => x && !(x.transparent && x.opacity < 0.95))) list.push(o); }); zTrees = list.map(triTree); }
    zn.copy(pt).addScaledVector(nr, 1e-5 * L); zo.copy(zn).applyMatrix4(root.matrixWorld);
    for (const [a, b, c] of ZDIRS) {
      zq.copy(zn).addScaledVector(u, a).addScaledVector(nr, b).addScaledVector(v, c).applyMatrix4(root.matrixWorld); zd.subVectors(zq, zo).normalize();
      zRay.set(zo, zd); let clear = true;
      if (opts.ground != null && zd.y < -1e-6 && (zo.y - opts.ground) / -zd.y < free) continue;
      for (const tr of zTrees) { if (!tr.box.containsPoint(zo)) { const h = zRay.ray.intersectBox(tr.box, ze); if (!h || ze.distanceTo(zo) > free) continue; } if (tr.hit(zRay.ray, free)) { clear = false; break; } }
      if (clear) return true;
    }
    return false;
  };
  const known = new Map();   // pair → true once one of its spots was seen, or how many spots in vain
  const flat = (m, k, out) => { triVerts(m, k, v0, v1, v2); [v0, v1, v2].forEach((p, i) => { out[i * 2] = p.dot(ax); out[i * 2 + 1] = p.dot(ay); }); };
  buckets.forEach((b) => {
    if (b.length < 2) return;
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
      const p = b[i], qq = b[j];
      if (p.mi === qq.mi) continue;
      const ma = meshes[p.mi].o.material, mb = meshes[qq.mi].o.material;
      if (ma === mb && !ma.map) continue;              // same untextured material: identical pixels, the fight is invisible
      if (noDepth(meshes[p.mi].o) && noDepth(meshes[qq.mi].o)) continue;   // neither writes depth: no depth fight, the drawing order decides
      const key = Math.min(p.mi, qq.mi) + ':' + Math.max(p.mi, qq.mi);
      if ((pairs.get(key) || 0) > 50) continue;
      nn.set(p.nx, p.ny, p.nz);
      ax.set(1, 0, 0); if (Math.abs(nn.x) > 0.9) ax.set(0, 1, 0);
      ax.sub(e1.copy(nn).multiplyScalar(ax.dot(nn))).normalize(); ay.crossVectors(nn, ax);
      flat(meshes[p.mi], p.t, A); flat(meshes[qq.mi], qq.t, B);
      if (overlap2D(A, B)) {
        const c = overlapCentroid(A, B);
        if (c) {   // back to 3D: on the plane through A's first vertex
          triVerts(meshes[p.mi], p.t, v0, v1, v2);
          const d = v0.dot(nn);
          zp.copy(nn).multiplyScalar(d).addScaledVector(ax, c[0]).addScaledVector(ay, c[1]);
          if (buried(zp, meshes[p.mi], meshes[qq.mi])) continue;
          const st = known.get(key) || 0;
          if (st !== true) { if (st >= 120) continue; if (seen(zp, nn, ax, ay)) known.set(key, true); else { known.set(key, st + 1); continue; } }
        }
        pairs.set(key, (pairs.get(key) || 0) + 1); if (!planes.has(key)) planes.set(key, [p.nx, p.ny, p.nz, meshes[p.mi].W, p, meshes[p.mi]]);
      }
    }
  });
  pairs.forEach((count, key) => {
    const [a, b] = key.split(':').map(Number);
    const [nx, ny, nz, , pp, mm] = planes.get(key); triVerts(mm, pp.t, v0, v1, v2);
    const c = v0.clone().add(v1).add(v2).divideScalar(3), f = (x) => (Math.abs(x) < 0.005 ? '0' : x.toFixed(2));
    add('zfight', [meshes[a], meshes[b]], count + (count > 50 ? '+' : '') + ` overlapping faces in one plane (normal ${f(nx)}, ${f(ny)}, ${f(nz)} near ${c.x.toFixed(2)}, ${c.y.toFixed(2)}, ${c.z.toFixed(2)})`);
  });
}
