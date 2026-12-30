// Planeta — laboratorium genetyczne (js/start/globe/models/helix.js): obracająca się podwójna helisa z czterema barwami zasad, na niej liście. Wymyślona.
import { THREE, kit, rnd } from './parts.js';
import { ground, TOP } from './ground.js';

const PAIRS = [['#e2503a', '#f2b632'], ['#f2b632', '#e2503a'], ['#3b8fd9', '#4bb35a'], ['#4bb35a', '#3b8fd9']];   // A–T, T–A, C–G, G–C
export async function build({ R }) {
  const G = new THREE.Group(), H = new THREE.Group(), k = kit(), N = 22, h = 1.2, r = 0.26; G.add(ground('meadow', R));
  const at = (i, s) => { const a = i / 10.5 * Math.PI * 2 + s * 2.4; return [Math.cos(a) * r, 0.05 + i / N * h, Math.sin(a) * r]; };
  for (const s of [0, 1]) { const c = new THREE.CatmullRomCurve3(Array.from({ length: N * 3 + 1 }, (_, i) => new THREE.Vector3(...at(i / 3, s)))); k.add(new THREE.TubeGeometry(c, 160, 0.034, 10), s ? '#dfe6ee' : '#9fb4cc'); }
  for (let i = 0; i <= N; i++) { const a = at(i, 0), b = at(i, 1), m = a.map((v, q) => (v + b[q]) / 2), p = PAIRS[Math.floor(rnd(i, 4) * 4)], A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); [[a, p[0]], [b, p[1]]].forEach(([o, c]) => k.cyl(0.017, 0.017, l / 2, c, o.map((v, q) => (v + m[q]) / 2), [e.x, e.y, e.z], 9)); }
  const leaf = new THREE.SphereGeometry(1, 14, 8); for (let i = 0; i < 9; i++) { const [x, y, z] = at(2 + i * 2.2, i % 2), a = Math.atan2(z, x); k.add(leaf, i % 2 ? '#4f9a3a' : '#79b84a', [x * 1.42, y + 0.04, z * 1.42], [0, -a, 0.5], [0.1, 0.012, 0.045]); }
  H.add(k.mesh({ roughness: 0.55 })); H.position.y = TOP; G.add(H);
  return { group: G, height: TOP + h + 0.05, step(dt) { H.rotation.y += dt * 0.45; } };
}
