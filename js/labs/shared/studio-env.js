// Studio z prostokątnych lamp jako mapa otoczenia (z Tornado.io, js/labs/engine/shop.js): metal i szkło wyglądają tak, jak to, co się
// w nich odbija, więc lampy stoją tam, gdzie w studiu fotograficznym. Liczone raz:
//   studioEnv(renderer) → tekstura do scene.environment
import * as THREE from '../../../vendor/three/three.module.js';
import { pmremFor } from '../../render/pmrem.js';

export function studioEnv(renderer) {
  const s = new THREE.Scene(), room = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 9), new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: 0x15181b })), p = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; s.add(room);
  p(3.4, 1.5, -1.2, 2.3, 1.2, 0xfff4e6, 9); p(0.7, 2.8, 3.9, 0.7, 1.4, 0xe8f1ff, 8); p(0.5, 2.6, -4.0, 0.4, 1.8, 0xfff0dc, 7); p(2.6, 0.5, 0.6, 1.9, -4.0, 0xffe2c0, 5); p(1.6, 1.1, 1.4, 0.7, 4.2, 0xdfe9f2, 1.6); p(9, 9, 0, -2.4, 0, 0x4a4239, 0.5);
  const pm = pmremFor(renderer), rt = pm.fromScene(s, 0.012, 0.05, 30); pm.dispose(); return rt.texture;
}
