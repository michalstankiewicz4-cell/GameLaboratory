// Planeta — laboratorium wyglądu (js/start/globe/models/weather.js): cztery pory roku wokół drzewa, a nad nimi słońce i chmura z deszczem. Wymyślone.
import { THREE, kit, rnd } from './parts.js';
import { ground, TOP } from './ground.js';

const SEASON = [['#8fb04a', '#f2b6cf', '#e58fb3'], ['#6f9a35', '#3f7d2c', '#5b9a37'], ['#b48a3e', '#d9772b', '#b8401f'], ['#eef4f8', '#dfe9ef', '#c4d3dc']], DROPS = 90;
export async function build({ R }) {
  const G = new THREE.Group(), k = kit(), y = TOP; G.add(ground('grass', R, { tufts: false, round: true }));
  SEASON.forEach(([soil, a, b], s) => {
    const from = s * Math.PI / 2 + 0.03, disc = new THREE.CylinderGeometry(0.86, 0.86, 0.02, 24, 1, false, from, Math.PI / 2 - 0.06); k.add(disc, soil, [0, y + 0.012, 0]);
    const mid = from + Math.PI / 4, x = Math.sin(mid) * 0.5, z = Math.cos(mid) * 0.5; k.cyl(0.022, 0.034, 0.3, '#6b4a33', [x, y + 0.16, z], undefined, 9);
    for (let i = 0; i < 5; i++) k.cyl(0.006, 0.013, 0.2, '#6b4a33', [x + Math.sin(i * 1.26) * 0.06, y + 0.34, z + Math.cos(i * 1.26) * 0.06], [Math.cos(i * 1.26) * 0.7, 0, -Math.sin(i * 1.26) * 0.7], 7);
    if (s < 3) for (let i = 0; i < 26; i++) { const t = rnd(i, s) * 6.283, u = rnd(i, s + 5), q = 0.15 * Math.sqrt(1 - (u * 2 - 1) ** 2); k.ball(0.05 + 0.03 * rnd(i, s + 9), i % 2 ? a : b, [x + Math.cos(t) * q, y + 0.36 + 0.24 * u, z + Math.sin(t) * q], 1, 9); }
    else for (let i = 0; i < 5; i++) k.ball(0.03, '#ffffff', [x + Math.sin(i * 1.26) * 0.11, y + 0.43, z + Math.cos(i * 1.26) * 0.11], [1, 0.5, 1], 9);
    if (s === 2) for (let i = 0; i < 26; i++) k.box(0.022, 0.003, 0.016, i % 2 ? a : b, [x + (rnd(i, 1) - 0.5) * 0.36, y + 0.026, z + (rnd(i, 2) - 0.5) * 0.36], [0, i, 0]);
    if (s === 3) k.ball(0.055, '#ffffff', [x * 1.38, y + 0.06, z * 0.95]).ball(0.036, '#ffffff', [x * 1.38, y + 0.14, z * 0.95]).cone(0.008, 0.035, '#e8792b', [x * 1.38, y + 0.143, z * 0.95 + 0.05], [Math.PI / 2, 0, 0], 8);
  });
  G.add(k.mesh());
  const cloud = kit(), C = new THREE.Group(); for (let i = 0; i < 15; i++) cloud.ball(0.1 + 0.07 * rnd(i, 1), i % 3 ? '#e4e9ee' : '#c3ccd6', [(rnd(i, 2) - 0.5) * 0.5, (rnd(i, 3) - 0.35) * 0.09, (rnd(i, 4) - 0.5) * 0.24], [1, 0.8, 1], 16); C.add(cloud.mesh({ roughness: 1 })); G.add(C);
  const sun = kit(), S = new THREE.Group(); sun.ball(0.12, '#ffcf4a'); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; sun.cone(0.022, 0.09, '#ffb52e', [Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0], [0, 0, a - Math.PI / 2], 8); } const disc = sun.mesh({ emissive: '#ffb52e', emissiveIntensity: 0.7 }); disc.castShadow = false; S.add(disc); S.position.set(0.36, y + 1.18, -0.3); G.add(S);
  const rain = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.06, 5), new THREE.MeshStandardMaterial({ color: '#8fd0f5', roughness: 0.2 }), DROPS), M = new THREE.Matrix4(); rain.frustumCulled = false; G.add(rain); let t = 2;
  const step = (dt) => { t += dt; const cx = -0.12 + 0.2 * Math.sin(t * 0.3), cz = 0.08 * Math.cos(t * 0.23), cy = y + 1.0; C.position.set(cx, cy, cz); S.rotation.z = t * 0.2; for (let i = 0; i < DROPS; i++) { const f = (rnd(i, 1) + t * 0.9) % 1; rain.setMatrixAt(i, M.makeTranslation(cx + (rnd(i, 2) - 0.5) * 0.46, cy - 0.06 - f * (cy - y - 0.06), cz + (rnd(i, 3) - 0.5) * 0.24)); } rain.instanceMatrix.needsUpdate = true; };
  step(0); return { group: G, height: y + 1.4, step };
}
