// Model doctor — surfaces: shapes built inside-out, faces pointing inward, holes seen from outside (or from inside a room).
import * as THREE from '../../../vendor/three/three.module.js';
import { v0, v1, v2, e1, e2, matsOf, closedShape, triVerts, signedVolume } from './parts.js';

// inverted: a closed one-sided shape with a negative volume
export function inverted({ meshes, add }) {
  meshes.forEach((m) => {
    if (!closedShape(m.g) || matsOf(m.o).some((x) => x.side === THREE.DoubleSide)) return;
    const vol = signedVolume(m.g);
    if (vol < 0) add('inverted', [m], m.g.type === 'ExtrudeGeometry' ? 'extrusion wound the wrong way (the outline goes clockwise, or it was mirrored)' : 'built inside-out (volume ' + vol.toExponential(1) + '; a mirrored scale or rotation baked into the geometry?)');
  });
}

// facing: for open one-sided surfaces, cast a ray from each sampled face along its normal and one against it;
// a face whose front is boxed in by the model while its back looks out to open space points inward
export function facing({ root, opts, meshes, add, L, tree }) {
  if (opts.interior) return;   // a room's shell faces inward by design; seethrough looks at it from inside
  const solidAll = meshes.filter((m) => !m.nan);
  const cand = solidAll.filter((m) => !closedShape(m.g) && m.tris >= 20 && matsOf(m.o).every((x) => x.side === THREE.FrontSide));
  if (cand.length) {
    const trees = solidAll.map((m) => tree(m.o)), at = new THREE.Vector3();
    const ray = new THREE.Raycaster(), c = new THREE.Vector3(), nn = new THREE.Vector3(), o = new THREE.Vector3();
    const nmat = new THREE.Matrix3().getNormalMatrix(root.matrixWorld);   // wierzchołki w układzie korzenia, promienie w świecie
    // does a ray meet anything (both sides of every face)? yes or no is enough, so the first piece hit ends the search
    const gy = opts.ground, hits = (from, dir) => {
      if (gy != null && dir.y < -1e-6 && from.y >= gy - 1e-4) return true;   // the ground stops a ray going down
      ray.set(from, dir); return trees.some((t) => (t.box.containsPoint(from) || ray.ray.intersectBox(t.box, at)) && t.hit(ray.ray, L * 2));
    };
    for (const m of cand) {
      const step = Math.max(1, Math.floor(m.tris / 48));
      const off = Math.max(1e-5 * L, Math.min(0.002 * L, 0.01, 0.005 * m.box.getSize(v0).length()));
      let inward = 0, outward = 0;
      for (let k = 0; k < m.tris; k += step) {
        triVerts(m, k, v0, v1, v2);
        nn.crossVectors(e1.subVectors(v1, v0), e2.subVectors(v2, v0)); if (nn.lengthSq() < 1e-12 * L * L) continue;
        nn.applyMatrix3(nmat).normalize(); c.copy(v0).add(v1).add(v2).divideScalar(3).applyMatrix4(root.matrixWorld);
        // rays start just off the face: 0.2 % of the model, at most 1 cm and 0.5 % of the piece — a thin part (a kerb on
        // a 40 m street, the wall of a bottle on a laboratory bench) must not be stepped over — nor a hair: at most half
        // the triangle's shortest edge
        const s = Math.max(1e-5 * L, Math.min(off, 0.5 * Math.min(e1.length(), e2.length(), v1.distanceTo(v2))));
        const front = hits(o.copy(c).addScaledVector(nn, s), nn), back = hits(o.copy(c).addScaledVector(nn, -s), nn.clone().negate());
        if (front && !back) inward++; else if (!front && back) outward++;
      }
      if (inward >= 5 && inward > outward * 2) add('facing', [m], `${inward} of ${inward + outward} sampled faces point inward (reverse the triangle winding)`);
    }
  }
}

// seethrough: look at the model from 26 directions; a first hit on the back of a one-sided face is a hole
export function seethrough({ root, opts, meshes, add, all, L, tree }) {
  const solidAll = meshes.filter((m) => !m.nan), objs = solidAll.map((m) => m.o);
  const ray = new THREE.Raycaster(), ctr = all.getCenter(new THREE.Vector3()).applyMatrix4(root.matrixWorld), dir = new THREE.Vector3(), from = new THREE.Vector3(), nw = new THREE.Vector3();
  const dirs = [];
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) dirs.push(new THREE.Vector3(x, y, z).normalize());
  const back = new Map(), front = new Map(), sides = new Map(), normalMats = new Map();
  objs.forEach((o) => matsOf(o).forEach((x) => { if (!sides.has(x)) sides.set(x, x.side); x.side = THREE.DoubleSide; }));   // so backs are hit too
  // the first hit, the same as intersectObjects(objs)[0] (both sides of every face, as the check sets them), found
  // through a bounding-volume tree of each piece's triangles in world space instead of testing every triangle
  const trees = objs.map(tree), entry = new THREE.Vector3(), order = [];
  const firstHit = () => {
    order.length = 0;
    for (let i = 0; i < trees.length; i++) {
      const b = trees[i].box;
      if (b.containsPoint(ray.ray.origin)) { order.push([0, i]); continue; }
      if (ray.ray.intersectBox(b, entry)) { const d = entry.distanceTo(ray.ray.origin); if (d <= ray.far) order.push([d, i]); }
    }
    order.sort((p, q) => p[0] - q[0]);
    let best = null;
    for (const [d, i] of order) {
      if (best && best.distance < d) break;
      const h = trees[i].hit(ray.ray, best ? best.distance : ray.far);
      if (h) best = { distance: h.t, object: objs[i], face: { normal: h.normal, materialIndex: h.mat } };
    }
    return best;
  };
  // an orthographic grid of rays per view direction, over the model's bounding sphere
  const G = opts.seeGrid || 96, R = L / 2, uu = new THREE.Vector3(), vv = new THREE.Vector3();
  const see = (minRay = 0) => {
    const h = firstHit();
    if (!h || !h.face || h.distance < minRay) return null;
    const mats = matsOf(h.object), mat = Array.isArray(h.object.material) ? h.object.material[h.face.materialIndex || 0] : h.object.material;
    if (!mats.length || sides.get(mat) !== THREE.FrontSide) return null;
    // the normal matrix (inverse transpose), not the matrix itself: under a non-uniform scale the matrix tilts a
    // normal off its face; for a mirrored piece this is already the drawn side (the face normal goes through the mirror too)
    let nm = normalMats.get(h.object); if (!nm) normalMats.set(h.object, nm = new THREE.Matrix3().getNormalMatrix(h.object.matrixWorld));
    nw.copy(h.face.normal).applyMatrix3(nm).normalize();
    return { o: h.object, back: nw.dot(dir) > 0.05 };
  };
  const count = (s) => { const map = s.back ? back : front; map.set(s.o, (map.get(s.o) || 0) + 1); };
  // a room (opts.interior): it is looked at from inside, its walls have one side — the rays go out in all directions
  // from a grid of points in it. A point that is not in the room — inside a piece or behind a wall, where back sides are all around — is skipped
  if (opts.interior) {
    const S = all.getSize(new THREE.Vector3()), lo = all.min, NR = opts.seeRays || 1500, NX = 6, NY = 3;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NX; k++) {
      from.set(lo.x + S.x * (i + 0.5) / NX, lo.y + S.y * (j + 0.5) / NY, lo.z + S.z * (k + 0.5) / NX).applyMatrix4(root.matrixWorld);
      const seen = []; let bad = 0;   // bad: back sides seen
      for (let q = 0; q < NR; q++) {   // even directions over the sphere (golden spiral)
        const y = 1 - (q + 0.5) / NR * 2, r = Math.sqrt(1 - y * y), a = q * Math.PI * (3 - Math.sqrt(5)); dir.set(Math.cos(a) * r, y, Math.sin(a) * r); ray.set(from, dir); ray.far = L * 3;
        const s = see(1e-4); if (!s) continue; seen.push(s); if (s.back) bad++;
      }
      if (bad > seen.length * 0.25) continue;
      for (const s of seen) count(s);
    }
  } else for (const d0 of dirs) {
    uu.set(0, 1, 0); if (Math.abs(d0.y) > 0.9) uu.set(1, 0, 0);
    uu.sub(vv.copy(d0).multiplyScalar(uu.dot(d0))).normalize(); vv.crossVectors(d0, uu);
    dir.copy(d0).negate();
    for (let a = 0; a < G; a++) for (let b = 0; b < G; b++) {
    from.copy(ctr).addScaledVector(d0, L * 1.5).addScaledVector(uu, ((a + 0.5) / G * 2 - 1) * R).addScaledVector(vv, ((b + 0.5) / G * 2 - 1) * R);
    ray.set(from, dir); ray.far = L * 3;
    if (opts.ground != null) {   // a viewpoint under the ground sees nothing; a ray reaching the ground stops there
      if (from.y < opts.ground) continue;
      if (dir.y < -1e-6) ray.far = Math.min(ray.far, (from.y - opts.ground) / -dir.y);
    }
    const s = see(); if (s) count(s);
    }
  }
  sides.forEach((side, x) => { x.side = side; });
  back.forEach((n, o) => {
    const f = front.get(o) || 0, m = meshes.find((q) => q.o === o);
    if (m && n >= 5) add('seethrough', [m], `${n} of ${n + f} ${opts.interior ? 'inside' : 'outside'} views of this piece look at its back side: a hole or a missing cap`);
  });
}
