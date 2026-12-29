// Model doctor — drawn for nothing or badly: pieces inside others, specks, needle triangles.
import * as THREE from '../../../vendor/three/three.module.js';
import { v0, v1, v2, e1, e2, n, matsOf, clearPiece, closedShape, thin, rod, triVerts } from './parts.js';

// hidden: every sampled vertex inside another closed piece
export function hidden({ root, meshes, add }) {
  const ray = new THREE.Raycaster(), dir = new THREE.Vector3(0.3113, 0.8271, 0.4679).normalize(), p = new THREE.Vector3();   // an odd direction: rays through a shared edge are rare
  // a see-through piece hides nothing: what is inside it shows through (a scale inside a thermometer's glass)
  const closed = meshes.filter((m) => closedShape(m.g) && !m.nan && !clearPiece(m.o));
  const inside = (pt, other) => {
    const mats = matsOf(other.o), sides = mats.map((x) => x.side);
    mats.forEach((x) => { x.side = THREE.DoubleSide; });
    ray.set(pt.clone().applyMatrix4(root.matrixWorld), dir);
    let hits = 0, last = -1;
    for (const h of ray.intersectObject(other.o, false)) { if (h.distance - last > 1e-5) hits++; last = h.distance; }   // a hit on a shared edge counts once
    mats.forEach((x, i) => { x.side = sides[i]; });
    return hits % 2 === 1;
  };
  meshes.forEach((m) => {
    for (const other of closed) {
      if (other === m || !other.box.containsBox(m.box)) continue;
      const nv = m.W.length / 3, step = Math.max(1, Math.floor(nv / 16));
      let every = true;
      for (let i = 0; i < nv && every; i += step) { p.fromArray(m.W, i * 3); if (!inside(p, other)) every = false; }
      if (every) { add('hidden', [m, other], 'entirely inside ' + other.name); break; }
    }
  });
}

// speck: a piece under 0.3 % of the model
export function speck({ meshes, add, L }) {
  meshes.forEach((m) => { const s = m.box.getSize(v0).length(); if (s < 0.003 * L) add('speck', [m], 'size ' + (s < 1 ? (s * 100).toFixed(1) + ' cm' : s.toFixed(2)) + ' (' + (s / L * 100).toFixed(2) + ' % of the model)'); });
}

// sliver: a piece with many triangles far longer than wide
export function sliver({ meshes, add, L }) {
  meshes.forEach((m) => {
    if (rod(m.g) || thin(m, L) || (closedShape(m.g) && m.tris <= 12)) return;   // a box's needles only come from it being a wire
    let bad = 0;
    for (let k = 0; k < m.tris; k++) {
      triVerts(m, k, v0, v1, v2);
      const area = n.crossVectors(e1.subVectors(v1, v0), e2.subVectors(v2, v0)).length() / 2;
      const longest = Math.max(v0.distanceToSquared(v1), v1.distanceToSquared(v2), v2.distanceToSquared(v0));
      if (area > 1e-10 * L * L && area / longest < 0.002) bad++;
    }
    if (bad > Math.max(4, m.tris * 0.05)) add('sliver', [m], bad + ' of ' + m.tris + ' triangles are needles');
  });
}
