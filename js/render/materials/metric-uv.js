// UV w metrach dla materiałów MatKit (js/render/materials/matkit.js): kafelek MatKit ma `tile` metrów, więc model musi
// mieć współrzędne tekstury w metrach. Modele budowane z prymitywów (pudła, walce, scalone części) mają UV 0…1 na
// ścianę — metricUV przelicza je rzutem pudełkowym: każdy wierzchołek dostaje dwie współrzędne położenia (w metrach,
// ze skalą siatki w świecie) prostopadłe do najbardziej pionowej / poziomej osi swojej normalnej, podzielone przez
// `tile` materiału. Tylko siatki z materiałem MatKit (material.userData.matDef); geometria wspólna dla kilku siatek —
// raz. Siatka z kilkoma materiałami (grupy geometrii): wierzchołki grup bez MatKit zachowują swoje UV (np. wierzch
// lądowiska z oznakowaniem na teksturze 0…1, boki z blachy MatKit). Wołane po zbudowaniu modelu (przed dodaniem do sceny albo po — liczy z matrixWorld korzenia).
import * as THREE from '../../../vendor/three/three.module.js';

const isMatKit = (m) => !!(m && m.userData && m.userData.matDef);

export function metricUV(root) {
  const done = new WeakSet(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3();
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material], m = mats.find(isMatKit);
    if (!m) return;
    const g = o.geometry; if (done.has(g)) return; done.add(g);
    const p = g.attributes.position; if (!p) return;
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.normal, tile = m.userData.tile || 1;
    // skala siatki względem korzenia modelu (części przeskalowane w modelu: metry z tej skali)
    new THREE.Matrix4().multiplyMatrices(rootInv, o.matrixWorld).decompose(pos, quat, scl);
    const old = g.attributes.uv, uv = new Float32Array(p.count * 2);
    let keep = null;   // wierzchołki tylko z grup bez MatKit — UV bez zmian
    if (old && Array.isArray(o.material) && g.groups.length) {
      keep = new Uint8Array(p.count).fill(1); const ix = g.index;
      for (const gr of g.groups) if (isMatKit(o.material[gr.materialIndex])) for (let k = gr.start; k < gr.start + gr.count; k++) keep[ix ? ix.getX(k) : k] = 0;
    }
    for (let i = 0; i < p.count; i++) {
      if (keep && keep[i]) { uv[i * 2] = old.getX(i); uv[i * 2 + 1] = old.getY(i); continue; }
      const x = p.getX(i) * scl.x, y = p.getY(i) * scl.y, z = p.getZ(i) * scl.z;
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      let u, v;
      if (ay >= ax && ay >= az) { u = x; v = z; }        // poziome: wierzch i spód
      else if (ax >= az) { u = z; v = y; }               // ściana zwrócona w ±X
      else { u = x; v = y; }                             // ściana zwrócona w ±Z
      uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  });
  return root;
}
