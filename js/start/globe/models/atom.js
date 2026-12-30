// Planeta — laboratorium atomowe (js/start/globe/models/atom.js): atom tlenu z laboratorium (AtomKit), elektrony krążą po powłokach.
import { THREE } from './parts.js';
import { ground, TOP } from './ground.js';
import { buildAtom } from '../../../models/atoms/atom.js';

export async function build({ R }) {
  const G = new THREE.Group(), a = buildAtom({ Z: 8, style: 'bohr', scale: 1, seed: 3 }); G.add(ground('night', R));
  const ring = new THREE.MeshStandardMaterial({ color: '#7fc4ff', emissive: '#2a6fb0', roughness: 0.4 }), big = a.group.children.find((o) => o.isInstancedMesh); if (big) big.geometry = new THREE.SphereGeometry(0.06, 16, 12);
  const b = new THREE.Box3().setFromObject(a.group), size = Math.max(...b.getSize(new THREE.Vector3()).toArray()), k = 1.35 / size; a.group.scale.setScalar(k); a.group.position.y = TOP + 0.12 + 1.35 / 2; a.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (o.geometry.type === 'TorusGeometry') { const p = o.geometry.parameters; o.geometry = new THREE.TorusGeometry(p.radius, 0.014, 8, 90); o.material = ring; } } }); G.add(a.group);
  const nucleus = a.group.getObjectByName('nucleus'); if (nucleus) nucleus.scale.setScalar(2.1); let t = 0;
  return { group: G, height: TOP + 1.45, step(dt) { t += dt; a.update(t); a.group.rotation.y += dt * 0.15; } };
}
