// Planeta — laboratorium układów (js/start/globe/models/orrery.js): mosiężne planetarium, planety krążą z prawdziwym stosunkiem okresów. Wymyślone.
import { THREE, kit } from './parts.js';
import { ground, TOP } from './ground.js';

// promień orbity, wielkość, barwa, okres (lata ziemskie), pierścień
const PLANETS = [[0.24, 0.026, '#b09a86', 0.24], [0.34, 0.04, '#e6c98d', 0.62], [0.45, 0.044, '#3f86c9', 1], [0.55, 0.033, '#c2603a', 1.88], [0.69, 0.082, '#d9ab78', 11.86], [0.86, 0.066, '#e3cf9c', 29.46, true]];
export async function build({ R }) {
  const G = new THREE.Group(), y = TOP + 0.5, k = kit(), brass = '#c99f4e'; G.add(ground('wood', R));
  k.cyl(0.3, 0.34, 0.05, '#5a3a22', [0, TOP + 0.025, 0], undefined, 48).cyl(0.2, 0.24, 0.04, '#6b4729', [0, TOP + 0.07, 0], undefined, 48).cyl(0.02, 0.05, y - TOP - 0.08, brass, [0, (y + TOP) / 2 + 0.03, 0]);
  G.add(k.mesh({ roughness: 0.4, metalness: 0.35 }));
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.135, 40, 28), new THREE.MeshBasicMaterial({ color: '#ffc65a' })); sun.position.y = y; G.add(sun);
  const arms = PLANETS.map(([r, s, tone, , ring], i) => {
    const a = new THREE.Group(), q = kit(), h = -0.045 + i * 0.013;
    q.cyl(0.007, 0.007, r, brass, [r / 2, h, 0], [0, 0, Math.PI / 2], 8).cyl(0.005, 0.005, Math.abs(h) + 0.001, brass, [r, h / 2, 0], undefined, 8).ball(s, tone, [r, 0, 0]);
    if (ring) q.add(new THREE.RingGeometry(s * 1.3, s * 2, 40), '#cdb78c', [r, 0, 0], [Math.PI / 2 + 0.35, 0, 0]);
    if (i === 2) q.ball(0.013, '#c9c6c0', [r + 0.07, 0.02, 0], 1, 12);
    q.add(new THREE.TorusGeometry(0.15 + i * 0.004, 0.006, 6, 40), brass, [0, h, 0], [Math.PI / 2, 0, 0]);
    const m = q.mesh({ roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide }); a.add(m); a.position.y = y; a.rotation.y = i * 2.1; G.add(a); return a;
  });
  return { group: G, height: y + 0.2, step(dt) { arms.forEach((a, i) => { a.rotation.y += dt * 0.9 / PLANETS[i][3] ** 0.6; }); sun.rotation.y += dt; } };
}
