// Model doctor — checks of a ship (they run only when its source passes their opts): line of fire, waterline, hull side, the game's budget.
import * as THREE from '../../../vendor/three/three.module.js';
import { thin, inTree } from './parts.js';

// arc: train every gun mount through its arc (5° steps, guns level) and cast its line of fire
export function arc({ opts, meshes, add, L }) {
  if (!opts.mounts) return;
  const solid = meshes.filter((m) => !thin(m, L) && !m.nan).map((m) => m.o);
  const ray = new THREE.Raycaster(), o = new THREE.Vector3(), dir = new THREE.Vector3(), q = new THREE.Quaternion(), bb = new THREE.Box3();
  for (const mt of opts.mounts) {
    if (!mt.guns || !mt.guns.length || !mt.arc) continue;
    const own = mt.group || mt.train, tr0 = mt.train.rotation.y, el0 = mt.guns.map((g) => g.rotation.x);
    mt.guns.forEach((g) => { g.rotation.x = 0; });
    const targets = solid.filter((x) => !inTree(x, own));
    const bad = [];            // [deg, piece]
    const hitMeshes = new Map();
    for (let a = -mt.arc; a <= mt.arc + 1e-6; a += 5) {
      mt.train.rotation.y = (mt.base || 0) + a * Math.PI / 180;
      own.updateMatrixWorld(true);
      for (const g of mt.guns) {
        let len = g.userData.len;
        if (!len) { bb.makeEmpty(); g.traverse((c) => { if (c.isMesh) { c.geometry.computeBoundingBox(); const b = c.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(g.matrixWorld.clone().invert(), c.matrixWorld)); bb.union(b); } }); len = Math.max(0.5, bb.max.z); g.userData.len = len; }
        o.setFromMatrixPosition(g.matrixWorld); g.getWorldQuaternion(q); dir.set(0, 0, 1).applyQuaternion(q).normalize();
        ray.set(o, dir); ray.far = len * 1.02;
        const h = ray.intersectObjects(targets, false)[0];
        if (h) { bad.push([a, h.object]); hitMeshes.set(h.object, (hitMeshes.get(h.object) || 0) + 1); break; }
      }
    }
    mt.train.rotation.y = tr0; mt.guns.forEach((g, i) => { g.rotation.x = el0[i]; }); own.updateMatrixWorld(true);
    if (bad.length) {
      // contiguous angle ranges (relative to the mount's own bow-wise zero)
      const short = (o) => { const m = meshes.find((mm) => mm.o === o); return m ? m.name.split(' › ').slice(-2).join(' › ') + (m.src ? ' [' + m.src.split(' ← ').pop() + ']' : '') : '?'; };
      const ranges = []; let cur = null;
      for (const [a, o] of bad) {
        if (cur && a - cur.b <= 5.01) { cur.b = a; cur.hits.add(short(o)); } else ranges.push(cur = { a, b: a, hits: new Set([short(o)]) });
      }
      const hitList = [...hitMeshes.keys()].map((x) => meshes.find((m) => m.o === x)).filter(Boolean);
      const gunMesh = []; own.traverse((c) => { const m = meshes.find((mm) => mm.o === c); if (m) gunMesh.push(m); });
      add('arc', [...gunMesh.slice(0, 1), ...hitList], `${mt.name}: fire blocked (arc ±${mt.arc}°) at ` + ranges.map((r) => (r.a === r.b ? r.a + '°' : r.a + '…' + r.b + '°') + ' by ' + [...r.hits].slice(0, 2).join(', ')).join('; '),
        { aa: !!mt.aa, mount: mt.name, angles: bad.map((b) => b[0]), deg: bad[Math.floor(bad.length / 2)][0] });
    }
  }
}

// waterline: pieces that are not part of the underwater body but reach below y = 0
export function waterline({ opts, meshes, add, tol }) {
  if (!opts.waterline) return;
  meshes.forEach((m) => {
    if (opts.below && opts.below(m.name)) return;
    if (m.box.min.y < -tol) add('waterline', [m], `reaches ${(-m.box.min.y).toFixed(2)} below the waterline`);
  });
}

// poke: fittings outside the hull side between the waterline and the deck edge
export function poke({ opts, meshes, add, tol }) {
  if (!opts.hullSide) return;
  meshes.forEach((m) => {
    if (opts.outboard && opts.outboard(m.name)) return;
    let worst = 0;
    for (let k = 0; k < m.W.length; k += 3) {
      const x = Math.abs(m.W[k]), y = m.W[k + 1], z = m.W[k + 2];
      if (y < 0.2 || (opts.deck && y > opts.deck(z) - 0.15)) continue;
      const side = opts.hullSide(z, y);
      if (side > 0 && x - side > worst) worst = x - side;
    }
    if (worst > Math.max(tol * 0.5, 0.05)) add('poke', [m], `sticks out ${(worst * 100).toFixed(0)} cm through the hull side`);
  });
}

// budget: the model as the game would draw it
export function budget({ opts, add }) {
  if (!opts.budget || !opts.budget.measured) return;
  const { triangles, drawCalls, measured } = opts.budget, over = [];
  if (measured.triangles > triangles) over.push(`${measured.triangles.toLocaleString('en')} triangles > ${triangles.toLocaleString('en')}`);
  if (measured.drawCalls > drawCalls) over.push(`${measured.drawCalls} draw calls > ${drawCalls}`);
  if (over.length) add('budget', [], `over the in-game ship budget: ${over.join(', ')} (needs a lower level of detail for the game)`);
}
