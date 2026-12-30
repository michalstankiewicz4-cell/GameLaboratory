// Planeta — laboratorium efektów na lądzie (js/start/globe/models/campfire.js): ognisko z płomieniami, iskrami i dymem. Wymyślone, na wzór FireKit.
import { THREE, kit, rnd, spruce } from './parts.js';
import { ground, TOP } from './ground.js';

const F = 30, SPARKS = 34, SMOKE = 14;
export async function build({ R }) {
  const G = new THREE.Group(), k = kit(), y = TOP; G.add(ground('grass', R));
  for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283; k.ball(0.06 + 0.02 * rnd(i, 1), i % 2 ? '#8a867e' : '#6e6a63', [Math.cos(a) * 0.36, y + 0.02, Math.sin(a) * 0.36], [1, 0.8, 1], 9); }
  k.cyl(0.32, 0.32, 0.01, '#2b2623', [0, y + 0.008, 0], undefined, 30); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; k.cyl(0.035, 0.042, 0.52, i % 2 ? '#5a3d28' : '#33241a', [Math.cos(a) * 0.12, y + 0.17, Math.sin(a) * 0.12], [Math.sin(a) * -0.75, 0, Math.cos(a) * 0.75], 9); }
  k.cyl(0.075, 0.075, 0.5, '#7a5638', [0.16, y + 0.075, 0.6], [0, 0.2, Math.PI / 2], 14); for (const s of [-1, 1]) k.cyl(0.066, 0.066, 0.004, '#c99f6a', [0.16 + s * 0.252 * Math.cos(0.2), y + 0.075, 0.6 - s * 0.252 * Math.sin(0.2)], [0, 0.2, Math.PI / 2], 14);
  spruce(k, -0.6, y, -0.3, 0.52, 1); spruce(k, 0.62, y, -0.22, 0.42, 5); spruce(k, -0.12, y, -0.7, 0.6, 8); G.add(k.mesh());
  const cloud = (n, g, o) => { const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, ...o }), n); m.frustumCulled = false; G.add(m); return m; }, flame = new THREE.SphereGeometry(1, 14, 12), p = flame.attributes.position; for (let i = 0; i < p.count; i++) { const h = p.getY(i) * 0.5 + 0.5, w = Math.sqrt(Math.max(0, h)) * (1 - h) * 1.9 + 0.02; p.setXYZ(i, p.getX(i) / Math.max(0.05, Math.hypot(p.getX(i), p.getZ(i))) * w * 0.5, h, p.getZ(i) / Math.max(0.05, Math.hypot(p.getX(i), p.getZ(i))) * w * 0.5); }
  const fire = cloud(F, flame, { blending: THREE.AdditiveBlending, opacity: 0.55 }), sparks = cloud(SPARKS, new THREE.OctahedronGeometry(0.007), { color: '#ffb54a' }), smoke = cloud(SMOKE, new THREE.IcosahedronGeometry(1, 2), { color: '#8a8a90', opacity: 0.16 }); smoke.renderOrder = 7; fire.renderOrder = 6;
  const glow = new THREE.PointLight('#ff8a3a', 1.6, 1.6, 1.6); glow.position.set(0, y + 0.32, 0); G.add(glow);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), c = new THREE.Color(), hot = new THREE.Color('#ffe9a0'), red = new THREE.Color('#ff4d12'); let t = 3;
  const step = (dt) => { t += dt; for (let i = 0; i < F; i++) { const a = i * 2.4, q = 0.17 * Math.sqrt((i + 0.5) / F), n = 0.75 + 0.25 * Math.sin(t * (7 + i % 5) + i * 1.9) + 0.18 * Math.sin(t * 15 + i * 3.7), h = (0.62 - q * 1.9) * n; fire.setMatrixAt(i, M.compose(P.set(Math.cos(a) * q, y + 0.07, Math.sin(a) * q), Q.setFromEuler(E.set(0.12 * Math.sin(t * 3 + i), a, 0.12 * Math.cos(t * 2.6 + i))), S.set(0.16, h, 0.16))); fire.setColorAt(i, c.copy(red).lerp(hot, 0.75 * (1 - q / 0.17) + 0.1)); }
    for (let i = 0; i < SPARKS; i++) { const f = (rnd(i, 1) + t * (0.3 + 0.3 * rnd(i, 2))) % 1, a = rnd(i, 3) * 6.283 + f * 3; sparks.setMatrixAt(i, M.compose(P.set(Math.cos(a) * (0.06 + 0.2 * f), y + 0.2 + 1.05 * f, Math.sin(a) * (0.06 + 0.2 * f)), Q.identity(), S.setScalar(1 - f))); }
    for (let i = 0; i < SMOKE; i++) { const f = (i / SMOKE + t * 0.13) % 1; smoke.setMatrixAt(i, M.compose(P.set(0.12 * f + 0.05 * Math.sin(i * 4 + t), y + 0.55 + 0.85 * f, 0.06 * Math.cos(i * 3 + t * 0.7)), Q.identity(), S.setScalar(Math.sin(Math.PI * f) * (0.07 + 0.13 * f) + 1e-4))); }
    fire.instanceMatrix.needsUpdate = fire.instanceColor.needsUpdate = sparks.instanceMatrix.needsUpdate = smoke.instanceMatrix.needsUpdate = true; glow.intensity = 1.5 + 0.4 * Math.sin(t * 11) * Math.sin(t * 5.3); };
  step(0); return { group: G, height: y + 1.2, step };
}
