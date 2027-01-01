// Punkty (THREE.Points) na WebGPU: karta rysuje tam punkt zawsze jako 1 piksel, więc każdy punkt staje się małym kwadratem —
// instancją prostokąta z tymi samymi atrybutami. Rozmiar (gl_PointSize) i gl_PointCoord liczy tłumacz (glsl/materials.js).
// standIn(points) → Mesh do narysowania zamiast punktów: dzieli z nimi macierz i dane, zmiany atrybutów przechodzą same.
import { Mesh, InstancedBufferGeometry, InstancedBufferAttribute, BufferAttribute } from '../../../vendor/three/three.webgpu.js';

const made = new WeakMap();
export function standIn(points) {
  const g = points.geometry; let s = made.get(points);
  if (!s || s.from !== g || Object.keys(g.attributes).some((k) => !s.copies[k] || s.copies[k].array !== g.attributes[k].array)) {
    if (s) s.mesh.geometry.dispose();
    const q = new InstancedBufferGeometry(), copies = {};
    q.setAttribute('pointCorner', new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); q.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [k, a] of Object.entries(g.attributes)) { const c = copies[k] = new InstancedBufferAttribute(a.array, a.itemSize, a.normalized); c.setUsage(a.usage); c.version = a.version; q.setAttribute(k, c); }
    const mesh = new Mesh(q, points.material); mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false; mesh.matrixWorld = points.matrixWorld; mesh.isPointQuads = true; mesh.userData = points.userData;
    s = { from: g, mesh, copies }; made.set(points, s);
  }
  for (const k in s.copies) { const a = g.attributes[k]; if (s.copies[k].version !== a.version) s.copies[k].version = a.version; }
  const n = g.attributes.position.count, r = g.drawRange; s.mesh.geometry.instanceCount = Math.max(0, Math.min(n, r.count === Infinity ? n : r.start + r.count));
  s.mesh.layers.mask = points.layers.mask; s.mesh.renderOrder = points.renderOrder; s.mesh.visible = points.visible; s.mesh.material = points.material; return s.mesh;
}
