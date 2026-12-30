// Planeta — laboratorium ciał niebieskich (js/start/globe/models/saturn.js): planeta z pasami chmur i pierścieniem oraz jej księżyc. Wymyślone.
import { THREE, kit, rnd } from './parts.js';
import { ground, TOP } from './ground.js';

const BANDS = ['#e8d3a2', '#d9b77e', '#f0e0b8', '#c79a63', '#e3c58f', '#efdcae', '#cfa56c', '#e6cb98'];
export async function build({ R }) {
  const G = new THREE.Group(), body = new THREE.Group(), r = 0.42, y = TOP + 0.82; G.add(ground('night', R));
  const g = new THREE.SphereGeometry(r, 72, 72), p = g.attributes.position, col = [], c = new THREE.Color(), d = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = (p.getY(i) / r * 0.5 + 0.5) * 15 + 0.12 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 5 + p.getY(i) * 30) * Math.max(0, 1 - (p.getY(i) / r) ** 4), k = Math.floor(h), f = h - k;
    c.set(BANDS[(k + 8) % 8]).lerp(d.set(BANDS[(k + 9) % 8]), Math.max(0, (f - 0.75) * 4)); c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const ball = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })); ball.scale.y = 0.93; ball.castShadow = ball.receiveShadow = true;
  const rings = new THREE.Group();
  for (const [a, b, tone] of [[0.52, 0.6, '#a58c66'], [0.605, 0.72, '#dcc79b'], [0.74, 0.79, '#b89f76'], [0.795, 0.83, '#8f7b5c']]) {
    const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 96, 1), new THREE.MeshStandardMaterial({ color: tone, roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.94 }));
    m.rotation.x = Math.PI / 2; m.castShadow = m.receiveShadow = true; rings.add(m);
  }
  body.add(ball, rings); body.position.y = y; body.rotation.set(0.32, 0, -0.38); G.add(body);
  const k = kit(), moon = new THREE.Group(); k.ball(0.085, '#bdbab4', [0, 0, 0]);
  for (let i = 0; i < 9; i++) { const a = rnd(i, 1) * 6.28, u = 2 * rnd(i, 2) - 1, q = Math.sqrt(1 - u * u); k.ball(0.014 + 0.012 * rnd(i, 3), '#8f8c86', [Math.cos(a) * q * 0.078, u * 0.078, Math.sin(a) * q * 0.078], 1, 8); }
  moon.add(k.mesh()); G.add(moon); let t = 1;
  const step = (dt) => { t += dt; ball.rotation.y += dt * 0.35; moon.position.set(Math.cos(t * 0.4) * 0.72, y + 0.42 + 0.12 * Math.sin(t * 0.4), Math.sin(t * 0.4) * 0.5); }; step(0);
  return { group: G, height: y + 0.6, step };
}
