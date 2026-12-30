// Planeta — laboratorium powierzchni ciała (js/start/globe/models/skin.js): cztery „jaja” pokryte łuskami, piórami, sierścią i skórą. Wymyślone.
import { THREE, kit, rnd } from './parts.js';
import { ground, TOP } from './ground.js';

/** kopie bryły rozłożone na jajku, dachówkowo od dołu: n — ile, lean — odchylenie od powierzchni */
function cover(G, [x, z, a, h], geo, n, size, lean, tone, mat = {}) {
  const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide, ...mat }), n), M = new THREE.Matrix4(), N = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), S = new THREE.Vector3(), X = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const u = 1 - 1.94 * (i + 0.5) / n, f = i * 2.39996, q = Math.sqrt(1 - u * u); P.set(Math.cos(f) * q * a, h + u * h, Math.sin(f) * q * a); N.set(Math.cos(f) * q / a, u / h, Math.sin(f) * q / a).normalize(); D.set(0, -1, 0).addScaledVector(N, N.y).normalize().addScaledVector(N, lean).normalize(); X.crossVectors(D, N).normalize(); S.crossVectors(X, D).normalize(); const k = size * (0.85 + 0.3 * rnd(i, 1)) * (0.7 + 0.3 * q); M.makeBasis(X.multiplyScalar(k), D.multiplyScalar(k), S.multiplyScalar(k)); M.setPosition(x + P.x, TOP + P.y, z + P.z); m.setMatrixAt(i, M); m.setColorAt(i, c.set(tone(i, u, f))); }
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m);
}
export async function build({ R }) {
  const G = new THREE.Group(), k = kit(), egg = ([x, z, a, h], c) => k.add(new THREE.SphereGeometry(1, 40, 28), c, [x, TOP + h, z], [0, 0, 0], [a, h, a]); G.add(ground('sand', R));
  const A = [-0.36, -0.2, 0.3, 0.44], B = [0.36, -0.28, 0.29, 0.42], C = [-0.24, 0.48, 0.23, 0.29], D = [0.4, 0.38, 0.24, 0.31]; egg(A, '#2f5a34'); egg(B, '#2c4a7a'); egg(C, '#8a5a34'); egg(D, '#e0ab8c');
  const scale = new THREE.SphereGeometry(1, 7, 3, 0, 6.283, 0, 1.571).scale(0.62, 0.22, 1).rotateX(Math.PI / 2).translate(0, 0.4, 0); cover(G, A, scale, 560, 0.043, 0.12, (i, u, f) => (Math.sin(f * 3 + u * 7) > 0.45 ? '#c9b04a' : i % 3 ? '#4d8a45' : '#3a7238'), { roughness: 0.35 });
  const q = new THREE.PlaneGeometry(1, 1, 4, 4), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 0.5, w = p.getX(i) * 0.72 * Math.sqrt(Math.max(0.02, Math.sin(Math.PI * Math.min(0.96, v * 0.86 + 0.14)))); p.setXYZ(i, w, v * 1.5, -0.7 * w * w - 0.12 * v * v); } q.computeVertexNormals(); cover(G, B, q, 420, 0.085, 0.16, (i, u) => (u > 0.55 ? '#2fa3a8' : u > 0.1 ? (i % 4 ? '#2f63c9' : '#5a9fe0') : i % 5 ? '#3a4fa8' : '#f2b632'));
  cover(G, C, new THREE.ConeGeometry(0.045, 1, 4, 1, true).translate(0, 0.5, 0), 3400, 0.075, 0.75, (i, u, f) => (Math.sin(f * 2 + Math.sin(u * 9) * 1.4) > 0.55 ? '#3a2418' : i % 2 ? '#c98a4a' : '#b8763a'), { roughness: 0.9 });
  for (let i = 0; i < 46; i++) { const u = 1 - 2 * rnd(i, 1), f = rnd(i, 2) * 6.283, s = Math.sqrt(1 - u * u); k.ball(0.006 + 0.006 * rnd(i, 3), i % 3 ? '#b8714c' : '#c98666', [D[0] + Math.cos(f) * s * D[2], TOP + D[3] + u * D[3], D[1] + Math.sin(f) * s * D[2]], [1, 1, 1], 6); }
  G.add(k.mesh({ roughness: 0.55 })); return { group: G, height: TOP + 0.9 };
}
