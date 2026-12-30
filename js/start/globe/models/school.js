// Planeta — „Szkoła: jeden dzień” (js/start/globe/models/school.js): budynek z gry w jej proporcjach (63 × 16,5 m, trzy kondygnacje i sala
// gimnastyczna 28 × 18 m), przed nim boisko, brama, drzewa i uczniowie idący na pierwszą lekcję.
import { THREE, kit, rnd } from './parts.js';
import { ground, TOP } from './ground.js';

const S = 0.0158, CX = 17.5, CZ = 16; // jednostki na metr i środek działki w metrach gry

export async function build({ R }) {
  const G = new THREE.Group(), k = kit(), y = TOP; G.add(ground('grass', R, { tufts: false }));
  const X = (x) => (x - CX) * S, Z = (z) => (z - CZ) * S, box = (x0, y0, z0, x1, y1, z1, c) => k.box((x1 - x0) * S, (y1 - y0) * S, (z1 - z0) * S, c, [X((x0 + x1) / 2), y + (y0 + y1) / 2 * S, Z((z0 + z1) / 2)]);
  box(0, -0.6, 0, 63, 11, 16.5, '#e6d6b2'); box(-0.5, 11, -0.5, 63.5, 11.7, 17, '#f3ecdb'); box(-0.3, -0.6, -0.3, 63.3, 0.7, 16.8, '#9b5a44'); box(-28, -0.6, -1, 0, 7.8, 17, '#ddcba4'); box(-28.4, 7.8, -1.4, 0.2, 8.4, 17.4, '#6b6e70');
  for (let l = 0; l < 3; l++) for (let i = 0; i < 20; i++) { const x = 1.6 + i * 3.1; if (l === 0 && x > 27 && x < 36) continue; for (const [a, b] of [[16.45, 16.62], [-0.12, 0.05]]) { box(x - 0.15, 0.95 + l * 3.6, a, x + 2.35, 3.05 + l * 3.6, b, '#f4f1e8'); box(x, 1.1 + l * 3.6, a - 0.04, x + 2.2, 2.9 + l * 3.6, b + 0.04, (i * 7 + l * 3) % 5 ? '#34505e' : '#e9c877'); } }
  for (let i = 0; i < 7; i++) for (const [a, b] of [[16.95, 17.12], [-1.12, -0.95]]) box(-26.9 + i * 3.87, 4.3, a, -24.3 + i * 3.87, 6.9, b, '#34505e');
  box(28.2, 3.2, 16.5, 34.8, 3.7, 19.6, '#f3ecdb'); for (const x of [28.6, 34.4]) box(x - 0.2, 0, 19, x + 0.2, 3.2, 19.4, '#f3ecdb'); box(30.2, 0, 16.5, 32.8, 2.5, 16.75, '#2f3f3a');
  box(26, -0.2, 16.6, 37, 0.12, 44, '#b7b1a5'); box(-31.5, -0.2, 22.5, -0.5, 0.14, 42.5, '#4c7d58'); for (const [a, b, c, d] of [[-30, 24, -2, 24.35], [-30, 40.7, -2, 41], [-30, 24, -29.7, 41], [-2.3, 24, -2, 41], [-16.2, 24, -15.8, 41]]) box(a, 0.1, b, c, 0.24, d, '#f2f0e6'); for (const x of [-30, -2]) box(x - 0.15, 0, 31, x + 0.15, 2.1, 34, '#f2f0e6');
  for (const [a, b] of [[-24, 28.8], [34.2, 57]]) { box(a, 1.2, 44, b, 1.45, 44.2, '#2f4a3e'); for (let x = a; x <= b; x += 2.4) box(x, 0, 44, x + 0.18, 1.6, 44.2, '#2f4a3e'); } for (const x of [28.9, 33.9]) box(x - 0.45, 0, 43.6, x + 0.45, 2.3, 44.5, '#a0573f'); k.cyl(0.003, 0.004, 0.17, '#d9dcdd', [X(40), y + 0.085, Z(28)], undefined, 6).box(0.032, 0.01, 0.002, '#f4f3f0', [X(41), y + 0.163, Z(28)]).box(0.032, 0.01, 0.002, '#c8152d', [X(41), y + 0.153, Z(28)]);
  const tree = (x, z, i) => { const h = 5 + 2 * rnd(i, 1); k.cyl(0.004, 0.006, h * 0.5 * S, '#5b4a3a', [X(x), y + h * 0.25 * S, Z(z)], undefined, 6); for (let q = 0; q < 5; q++) k.ball(2 * S * (0.7 + 0.5 * rnd(i, q + 3)), ['#c98a2e', '#b9562a', '#8a8f35', '#d6a83a', '#6f8436'][(i + (q > 3)) % 5], [X(x + (rnd(i, q + 9) - 0.5) * 2.6), y + (h * 0.72 + (rnd(i, q + 14) - 0.5) * 2) * S, Z(z + (rnd(i, q + 19) - 0.5) * 2.6)], 1, 9); };
  for (let i = 0; i < 7; i++) { tree(22.5, 22 + i * 3.1, i); tree(41, 21 + i * 3.4, i + 20); } for (let i = 0; i < 12; i++) tree(-22 + i * 7 + 3 * rnd(i, 7), -7 - 5 * rnd(i, 8), i + 40);
  for (let i = 0; i < 15; i++) { const x = 28 + 7 * rnd(i, 31), z = 19 + 23 * rnd(i, 32); k.cyl(0.28 * S, 0.32 * S, 1.45 * S, ['#2c3e57', '#7a2f36', '#b98d4c', '#c9c4b6', '#3f5f4a'][i % 5], [X(x), y + 0.75 * S, Z(z)], undefined, 7).ball(0.2 * S, '#d9a37e', [X(x), y + 1.68 * S, Z(z)], 1, 8).box(0.42 * S, 0.6 * S, 0.3 * S, ['#8a3f6a', '#3d6d8f', '#c9682c'][i % 3], [X(x), y + 1.15 * S, Z(z) + 0.3 * S]); }
  G.add(k.mesh({ roughness: 0.8 })); return { group: G, height: y + 12 * S };
}
