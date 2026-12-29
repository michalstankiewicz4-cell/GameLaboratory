// Model doctor — what holds the pieces: a piece that touches nothing, a brace hanging by one end.
import * as THREE from '../../../vendor/three/three.module.js';
import { v0, v1, v2, matsOf, visibleInTree, isSolid, allowed, closedShape, collect, triVerts } from './parts.js';

// floating: pieces whose boxes (grown by the tolerance) reach nothing of the main body
export function floating({ root, opts, meshes, add, L, tol, toRoot }) {
  // instanced pieces (posts, bars, steps drawn as one InstancedMesh) are not examined themselves, but they connect
  // what they touch: their instance boxes join the sweep and are never reported
  const ibox = [];
  root.traverse((o) => {
    if (!o.isInstancedMesh || !visibleInTree(o) || !o.count || o.userData.doctorSkip) return;   // doctorSkip: macierze kopii nic nie mówią
    o.geometry.computeBoundingBox(); const m = new THREE.Matrix4();
    for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, m); m.premultiply(o.matrixWorld); ibox.push(o.geometry.boundingBox.clone().applyMatrix4(m)); }
  });
  // see-through solids hold what touches them (a cap on a cut-away housing, a contact under a clear cover) — like
  // instances they join the sweep and are never reported. Only closed shapes that are things: not rod-like (a beam,
  // a jet: both cross sizes alike and the middle one under 1/8 of the longest), not additive glows, not faint volumes (opacity under 0.2)
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !visibleInTree(o) || isSolid(o) || !o.geometry || !o.geometry.attributes.position) return;
    if (!closedShape(o.geometry) || matsOf(o).some((x) => !x || x.visible === false || x.blending === THREE.AdditiveBlending || (x.transparent && x.opacity < 0.2))) return;
    o.geometry.computeBoundingBox();
    const bb = o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, o.matrixWorld)), s = bb.getSize(v0).toArray().sort((a, b) => a - b);
    if (s[1] < s[2] / 8 && s[0] > s[1] / 8) return;   // a rod has two small sizes; a thin wide sheet (a glass shelf) is a thing
    ibox.push(bb);
  });
  const boxes = meshes.map((m) => m.box).concat(ibox), grown = boxes.map((b) => b.clone().expandByScalar(tol));
  const comp = boxes.map((_, i) => i), find = (i) => { while (comp[i] !== i) { comp[i] = comp[comp[i]]; i = comp[i]; } return i; };   // pętla ze skracaniem ścieżki — tysiące kopii o tym samym pudełku nie przepełniają stosu (z Tornado.io)
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[a].min.x - boxes[b].min.x);   // sweep along x
  for (let ii = 0; ii < order.length; ii++) {
    const i = order[ii];
    for (let jj = ii + 1; jj < order.length; jj++) {
      const j = order[jj];
      if (grown[j].min.x > grown[i].max.x) break;
      if (grown[i].intersectsBox(grown[j])) comp[find(i)] = find(j);
    }
  }
  const groups = new Map();
  meshes.forEach((m, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(m); });
  // the instances of a group count towards its size (a body of many instanced posts is still the main body)
  const itris = new Map(); ibox.forEach((_, k) => { const r = find(meshes.length + k); itris.set(r, (itris.get(r) || 0) + 1); });
  for (const [r, g] of groups) g.itris = itris.get(r) || 0;
  const sorted = [...groups.values()].sort((x, y) => (y.reduce((s, m) => s + m.tris, 0) + y.itris * 12) - (x.reduce((s, m) => s + m.tris, 0) + x.itris * 12));
  // the main body: the largest group that is not declared separate (doctorOk = 'floating' on all its pieces — a second
  // device standing beside the model is not what the model is measured against)
  const separate = (g) => !opts.ignoreAllow && g.every((m) => allowed(m.o, 'floating'));
  const main = sorted.find((g) => !separate(g)) || sorted[0];
  sorted.filter((g) => g !== main).forEach((g) => {
    let gap = Infinity;
    const gb = new THREE.Box3(); g.forEach((m) => gb.union(m.box));
    // standing on the ground by itself (a control cabinet beside its machine): held, not floating
    if (opts.ground != null && gb.min.y <= opts.ground + Math.max(0.002, tol * 0.25)) return;
    main.forEach((m) => { gap = Math.min(gap, gb.distanceToPoint(m.box.clampPoint(gb.getCenter(v0), v1))); });
    add('floating', g, 'touches nothing of the main body (gap ≈ ' + (gap < 1 ? (gap * 100).toFixed(0) + ' cm' : gap.toFixed(2) + ' m') + ', ' + (gap / L * 100).toFixed(2) + ' % of the model)');
  });
}

// dangling: slanted rods (cylinders at least 8× longer than thick, 10°…80° from the vertical) — braces, struts, logs.
// Points along the axis: one is held when another piece's surface (or the ground, opts.ground) is within the rod's
// radius plus the tolerance, or the point lies inside another closed piece. A rod held in one unbroken stretch from one
// end, shorter than half of it, and nowhere else is reported: a brace is meant to connect two things. Its body
// crossing another piece (logs leaning together) is a second hold. Only a free end LOWER than the held one is reported
// (it hangs); a free end up is a mast, a boom or an antenna. See-through pieces (glass) hold too. Instanced pieces
// are not seen (allow-list: doctorOk = 'dangling').
export function dangling({ root, opts, meshes, add, tol, toRoot }) {
  const tri = new THREE.Triangle(), cp = new THREE.Vector3(), mw = new THREE.Matrix4(), pa = new THREE.Vector3(), pb = new THREE.Vector3(), pr = new THREE.Vector3();
  const dray = new THREE.Raycaster(), ddir = new THREE.Vector3(0.3113, 0.8271, 0.4679).normalize(), dw = new THREE.Vector3();
  const inside = (pt, other) => {   // ray parity, the piece made two-sided for the cast
    const mats = matsOf(other.o), sides = mats.map((x) => x.side);
    mats.forEach((x) => { x.side = THREE.DoubleSide; });
    dray.set(dw.copy(pt).applyMatrix4(root.matrixWorld), ddir);
    let hits = 0, last = -1;
    for (const h of dray.intersectObject(other.o, false)) { if (h.distance - last > 1e-5) hits++; last = h.distance; }
    mats.forEach((x, i) => { x.side = sides[i]; });
    return hits % 2 === 1;
  };
  const near = (pt, reach, other) => {
    if (other.box.distanceToPoint(pt) > reach) return false;
    if (closedShape(other.g) && other.box.containsPoint(pt) && inside(pt, other)) return true;
    const r2 = reach * reach;
    for (let k = 0; k < other.tris; k++) {
      triVerts(other, k, v0, v1, v2); tri.set(v0, v1, v2); tri.closestPointToPoint(pt, cp);
      if (cp.distanceToSquared(pt) <= r2) return true;
    }
    return false;
  };
  // see-through pieces (glass, a windscreen) hold too: a frame stands on its glass
  const clear = [];
  root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && visibleInTree(o) && !isSolid(o) && o.geometry && o.geometry.attributes.position) { const c = collect(o, 0, toRoot); if (c && c.tris) clear.push(c); } });
  const N = 21;
  for (const m of meshes) {
    const p = m.g.parameters;
    if (m.nan || m.g.type !== 'CylinderGeometry' || !p) continue;
    mw.multiplyMatrices(toRoot, m.o.matrixWorld);
    // oś walca: y z parametrów, chyba że geometrię obrócono po zbudowaniu (rotateX / rotateZ w geometrii) — wtedy oś to
    // ta, wzdłuż której obrys geometrii ma długość walca (środek obrysu — środek walca)
    if (!m.g.boundingBox) m.g.computeBoundingBox();
    const gb = m.g.boundingBox, ext = [gb.max.x - gb.min.x, gb.max.y - gb.min.y, gb.max.z - gb.min.z], gc = gb.getCenter(new THREE.Vector3());
    let ax = 1; if (Math.abs(ext[1] - p.height) > 0.01 * p.height) { const k = ext.findIndex((e) => Math.abs(e - p.height) <= 0.01 * p.height); if (k >= 0) ax = k; }
    const h2 = [0, 0, 0]; h2[ax] = p.height / 2;
    pa.set(gc.x - h2[0], gc.y - h2[1], gc.z - h2[2]).applyMatrix4(mw); pb.set(gc.x + h2[0], gc.y + h2[1], gc.z + h2[2]).applyMatrix4(mw);
    const len = pa.distanceTo(pb), rad = Math.max(p.radiusTop, p.radiusBottom) * new THREE.Vector3().setFromMatrixColumn(mw, 0).length();
    if (!(len > 8 * rad) || len < 4 * tol) continue;
    const tilt = Math.acos(Math.min(1, Math.abs(pb.y - pa.y) / len)) * 180 / Math.PI;
    if (tilt < 10 || tilt > 80) continue;
    const reach = rad + tol, others = meshes.concat(clear).filter((x) => x !== m && !x.nan && x.box.distanceToPoint(pa) <= len + reach);
    const held = [];
    for (let i = 0; i < N; i++) {
      pr.lerpVectors(pa, pb, i / (N - 1));
      held.push((opts.ground != null && pr.y <= opts.ground + reach) || others.some((x) => near(pr, reach, x)));
    }
    const at = held.map((h, i) => (h ? i : -1)).filter((i) => i >= 0);
    if (!at.length) continue;                                     // held nowhere: that is "floating"
    // one unbroken run of held points from one end, shorter than half the rod, the other end free
    const end = N - 1, run1 = at[at.length - 1] - at[0] === at.length - 1;
    const oneEnd = run1 && at.length - 1 < end / 2 && (at[0] === 0 || at[at.length - 1] === end);
    if (!oneEnd) continue;
    const freeEnd = at[0] === 0 ? pb : pa, heldEnd = at[0] === 0 ? pa : pb;
    if (freeEnd.y >= heldEnd.y) continue;                         // the free end up: a mast, a boom, an antenna
    add('dangling', [m], `slanted rod (${tilt.toFixed(0)}° from vertical, ${len.toFixed(2)} m) held at one end only; the other end hangs free at ${freeEnd.x.toFixed(2)}, ${freeEnd.y.toFixed(2)}, ${freeEnd.z.toFixed(2)}`);
  }
}
