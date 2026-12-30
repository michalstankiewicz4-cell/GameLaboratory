// Planeta — laboratorium lądu (js/start/globe/models/mountain.js): góra z grzbietami, śniegiem, jeziorem i świerkami. Wymyślona.
import { THREE, kit, rnd, spruce } from './parts.js';

const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, sm = (t) => t * t * (3 - 2 * t);
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
const ridge = (x, y) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 5; i++) { s += a * (1 - Math.abs(noise(x * f + i * 7, y * f + i * 3) * 2 - 1)); a *= 0.5; f *= 2.1; } return s; };
const LAKE = [0.38, 0.42, 0.22];
function land(x, z) {
  const q = Math.hypot(x, z), peak = Math.max(0, 1 - Math.hypot(x + 0.12, z + 0.16) / 0.72), side = Math.max(0, 1 - Math.hypot(x - 0.42, z + 0.34) / 0.42), k = Math.max(0, (q - 0.8) / 0.15), lake = Math.max(0, 1 - Math.hypot(x - LAKE[0], z - LAKE[1]) / (LAKE[2] * 1.5));
  return (0.05 + peak ** 1.35 * (0.55 + 0.75 * ridge(x * 2.6 + 4, z * 2.6)) + side ** 1.5 * 0.5 * ridge(x * 3 + 9, z * 3) + 0.05 * noise(x * 6, z * 6) - 0.1 * sm(Math.min(1, lake * 1.4))) * (1 - k * k) - 0.05 * k * k;
}
export async function build() {
  const G = new THREE.Group(), NA = 168, NR = 84, pos = [], col = [], idx = [], c = new THREE.Color(), d = new THREE.Color();
  for (let j = 0; j <= NR; j++) for (let i = 0; i < NA; i++) { const a = i / NA * Math.PI * 2, q = 0.95 * (j / NR) * (0.93 + 0.07 * noise(Math.cos(a) * 2 + 5, Math.sin(a) * 2 + 5)), x = Math.cos(a) * q, z = Math.sin(a) * q; pos.push(x, land(x, z), z); }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * NA + i, b = j * NA + (i + 1) % NA; idx.push(a, b, b + NA, a, b + NA, a + NA); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal;
  for (let i = 0; i < pos.length / 3; i++) {   // trawa, skała na stromiznach, śnieg na górze
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], n = noise(x * 16, z * 16), up = Math.abs(N.getY(i)); c.set('#6d8a3a').lerp(d.set('#4c6a2c'), n); c.lerp(d.set('#7f7a72').multiplyScalar(0.8 + 0.4 * n), Math.max(0, Math.min(1, (0.86 - up) * 6 + (y - 0.35) * 3)));
    c.lerp(d.set('#f6fafc'), Math.max(0, Math.min(1, (y - 0.62 + 0.12 * n) * 9)) * Math.max(0, Math.min(1, (up - 0.35) * 5))); if (Math.hypot(x, z) > 0.84) c.lerp(d.set('#cdb27c'), Math.min(1, (Math.hypot(x, z) - 0.84) * 16)); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; G.add(m);
  const water = new THREE.Mesh(new THREE.CircleGeometry(LAKE[2] * 1.1, 48).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#2f8fb8', roughness: 0.08, clearcoat: 1 })); water.position.set(LAKE[0], 0.045, LAKE[1]); water.receiveShadow = true; G.add(water);
  const k = kit(); for (let i = 0, n = 0; n < 34 && i < 300; i++) { const a = rnd(i, 1) * 6.283, q = 0.42 + 0.4 * rnd(i, 2), x = Math.cos(a) * q, z = Math.sin(a) * q, y = land(x, z); if (y < 0.05 || y > 0.3 || Math.hypot(x - LAKE[0], z - LAKE[1]) < LAKE[2] * 1.15) continue; spruce(k, x, y - 0.01, z, 0.12 + 0.08 * rnd(i, 3), i); n++; }
  G.add(k.mesh()); return { group: G, height: 1.05 };
}
