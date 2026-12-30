// Planeta — laboratorium drzewek (js/start/globe/models/skill-tree.js): drzewko ulepszeń w przestrzeni, zdobyte węzły świecą po kolei. Wymyślone.
import { THREE, kit } from './parts.js';
import { ground, TOP } from './ground.js';

const BRANCH = [['#f2644a', 2.5], ['#f2b632', 1.57], ['#4bc07a', 0.64], ['#4aa8f0', 0.1]];
export async function build({ R }) {
  const G = new THREE.Group(), T = new THREE.Group(), k = kit(), nodes = [], y = TOP; G.add(ground('night', R)); k.cyl(0.2, 0.28, 0.08, '#4c5470', [0, y + 0.04, 0], undefined, 6).cyl(0.13, 0.16, 0.05, '#6a7496', [0, y + 0.1, 0], undefined, 6);
  const link = (a, b, c) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); k.cyl(0.011, 0.011, A.distanceTo(B), c, A.add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z], 8); }, node = (p, c, r) => { nodes.push([p, c, r]); return p; };
  const root = node([0, y + 0.24, 0], '#ffffff', 0.085); BRANCH.forEach(([c, a], b) => { const dir = b * 1.571 + 0.5, lean = 0.42 + 0.1 * (b % 2); let p = root; for (let i = 1; i <= 3; i++) { const s = i * 0.27, q = node([Math.cos(dir) * s * lean * 1.2, y + 0.24 + s * 1.15, Math.sin(dir) * s * lean * 1.2], c, 0.062); link(p, q, c); if (i > 1) for (const w of [-1, 1]) { const d = dir + w * 0.75, e = node([q[0] + Math.cos(d) * 0.21, q[1] + 0.13, q[2] + Math.sin(d) * 0.21], c, 0.042); link(q, e, c); } p = q; } void a; });
  T.add(k.mesh({ roughness: 0.5 })); const o = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.25, flatShading: true }), nodes.length), M = new THREE.Matrix4(), c = new THREE.Color(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; T.add(o); G.add(T); let t = 5;
  const step = (dt) => { t += dt; const n = t % 16 * 2.2; nodes.forEach(([p, tone, r], i) => { const on = Math.max(0, Math.min(1, n - i)), pop = on > 0 && on < 1 ? Math.sin(on * Math.PI) * 0.45 : 0; o.setMatrixAt(i, M.compose(P.set(...p), Q.setFromAxisAngle(S.set(0, 1, 0), t * 0.5 + i), S.setScalar(r * (1 + pop)))); o.setColorAt(i, c.set('#59617c').lerp(new THREE.Color(tone), on).multiplyScalar(1 + 0.5 * on)); }); o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; T.rotation.y = t * 0.12; };
  step(0); return { group: G, height: y + 1.4, step };
}
