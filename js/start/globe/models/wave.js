// Planeta — laboratorium wody (js/start/globe/models/wave.js): kawałek morza z falami i ślizgaczem z laboratorium pojazdów (assets/globe/skimmer.bin).
import { THREE } from './parts.js';
import { mesh } from './baked.js';

const NR = 46, NA = 120, RAD = 0.95, W = [[1, 0.35, 0.052, 6, 1.7], [0.6, 0.8, 0.024, 10.5, 2.3], [-0.3, 0.95, 0.012, 18, 3.1]];   // kierunek, wysokość, liczba falowa, prędkość
const swell = (x, z, t) => { let h = 0; for (const [a, b, A, k, w] of W) { const q = Math.sin((x * a + z * b) * k - w * t); h += A * (q + 0.35 * q * q * q); } return h; };
export async function build() {
  const G = new THREE.Group(), n = (NR + 1) * NA, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = [], g = new THREE.BufferGeometry(), deep = new THREE.Color('#0b5a86'), top = new THREE.Color('#3fb0c4'), foam = new THREE.Color('#f4fbff'), c = new THREE.Color();
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * NA + i, b = j * NA + (i + 1) % NA; idx.push(a, b, b + NA, a, b + NA, a + NA); }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sea = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.15, side: THREE.DoubleSide })); sea.castShadow = sea.receiveShadow = true; sea.frustumCulled = false; G.add(sea);
  const boat = await mesh('skimmer'), holder = new THREE.Group(); holder.add(boat); boat.scale.setScalar(0.62); G.add(holder); let t = 3;
  function step(dt) {
    t += dt;
    for (let j = 0; j <= NR; j++) for (let i = 0; i < NA; i++) {
      const q = RAD * j / NR, a = i / NA * Math.PI * 2, x = Math.cos(a) * q, z = Math.sin(a) * q, e = Math.max(0, (j / NR - 0.8) / 0.2), h = swell(x, z, t) * (1 - e * e), k = (j * NA + i) * 3, y = 0.1 * (1 - e * e) + h - 0.03 * e * e;
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
      const s = Math.max(0, Math.min(1, h * 7 + 0.4)), f = Math.max(0, Math.min(1, (h - 0.062) * 30)) * (0.55 + 0.45 * Math.sin(x * 60 + z * 47)) + e ** 4 * 0.5; c.copy(deep).lerp(top, s).lerp(foam, Math.min(1, f)); c.toArray(col, k);
    }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; g.computeVertexNormals();
    const h = swell(0, 0, t), dx = (swell(0.12, 0, t) - swell(-0.12, 0, t)) / 0.24, dz = (swell(0, 0.12, t) - swell(0, -0.12, t)) / 0.24; holder.position.set(0, 0.1 + h - 0.015, 0); holder.rotation.set(dz * 0.7, 0.9, -dx * 0.7, 'XZY');
  }
  step(0); return { group: G, height: 0.6, step };
}
