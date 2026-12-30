// Planeta — Pixel Studio (js/start/globe/models/pixels.js): obrazek z pikseli-klocków na siatce i ołówek, który stawia następny. Sprite wymyślony.
import { THREE, kit } from './parts.js';
import { ground, TOP } from './ground.js';

const C = { o: '#3a2436', r: '#e2503a', p: '#ff8a6a', w: '#fff3df', g: '#4bab58', d: '#2f7a4a', y: '#f7c945', b: '#5a9fe0' };
const ART = ['....dd......', '...dggd.dd..', '..dgggddggd.', '..doooodgd..', '.oorrrroodo.', 'orpprrrrrroo', 'orpwprrrryro', 'orppprryrrro', 'orrrrrrrrrro', '.orryrrrrro.', '.oorrrrryoo.', '..oorrrroo..', '....oooo....'];   // truskawka
export async function build({ R }) {
  const G = new THREE.Group(), n = 12, s = 0.092, y0 = TOP + 0.1, k = kit(), list = []; G.add(ground('night', R)); k.box(n * s + 0.14, 0.06, 0.3, '#4c5470', [0, TOP + 0.03, -0.02]).box(n * s + 0.14, ART.length * s + 0.1, 0.03, '#31364f', [0, y0 + ART.length * s / 2, -0.09]);
  for (let i = 0; i <= n; i++) k.box(0.004, ART.length * s, 0.004, '#59618a', [(i - n / 2) * s, y0 + ART.length * s / 2, -0.074]); for (let j = 0; j <= ART.length; j++) k.box(n * s, 0.004, 0.004, '#59618a', [0, y0 + j * s, -0.074]);
  ART.forEach((row, j) => [...row].forEach((c, i) => { if (C[c]) list.push([(i - n / 2 + 0.5) * s, y0 + (ART.length - j - 0.5) * s, C[c]]); })); G.add(k.mesh());
  const o = new THREE.InstancedMesh(new THREE.BoxGeometry(s * 0.94, s * 0.94, s), new THREE.MeshStandardMaterial({ roughness: 0.5 }), list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), c = new THREE.Color(); list.forEach((l, i) => o.setColorAt(i, c.set(l[2]))); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; G.add(o);
  const pen = new THREE.Group(), z = kit(); z.cone(0.032, 0.09, '#e8c69a', [0, 0.045, 0], [Math.PI, 0, 0], 6).cone(0.012, 0.034, '#2b2a28', [0, 0.016, 0], [Math.PI, 0, 0], 6).cyl(0.032, 0.032, 0.42, '#f2a72e', [0, 0.3, 0], undefined, 6).cyl(0.033, 0.033, 0.05, '#c2c8cc', [0, 0.53, 0], undefined, 12).cyl(0.032, 0.032, 0.06, '#e88a9a', [0, 0.58, 0], undefined, 12); pen.add(z.mesh()); pen.rotation.set(0.75, 0, -0.55); G.add(pen); let t = 6;
  const step = (dt) => { t += dt; const T = t % 14, m = T < 9 ? T / 9 * list.length : list.length; list.forEach(([x, y], i) => { const e = Math.max(0, Math.min(1, m - i)); o.setMatrixAt(i, M.compose(P.set(x, y, 0.1 * (1 - e)), q, S.setScalar(T > 13.4 ? Math.max(1e-4, (14 - T) / 0.6) : Math.max(1e-4, e)))); }); o.instanceMatrix.needsUpdate = true; const l = list[Math.min(list.length - 1, Math.floor(m))]; P.set(l[0], l[1], 0.055); if (T > 9) P.set(0.62, TOP + 0.35, 0.3); pen.position.lerp(P, Math.min(1, dt * 14 + (dt ? 0 : 1))); };
  step(0); return { group: G, height: y0 + ART.length * s, step };
}
