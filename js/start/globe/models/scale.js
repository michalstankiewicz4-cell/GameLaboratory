// Planeta — laboratorium skali (js/start/globe/models/scale.js): miarka, a przy niej człowiek, dom, drzewo, wieżowiec i rakieta — umowne sylwetki.
import { THREE, kit, prism, spruce } from './parts.js';
import { ground, TOP } from './ground.js';

export async function build({ R }) {
  const G = new THREE.Group(), k = kit(), y = TOP, H = 1.3; G.add(ground('stone', R, { round: true }));
  // pionowa miarka z podziałką
  k.box(0.13, H, 0.035, '#f3c945', [-0.66, y + H / 2, -0.12], [0, 0.35, 0]);
  for (let i = 1; i < 26; i++) { const w = i % 5 ? 0.05 : 0.1; k.box(w, 0.011, 0.004, '#2b2a28', [-0.66 + 0.0225 - (0.065 - w / 2) * 0.94 + 0.0, y + i * H / 26, -0.099], [0, 0.35, 0]); }
  // człowiek
  { const x = -0.42, z = 0.18; k.cyl(0.018, 0.022, 0.07, '#c2493a', [x, y + 0.095, z]).ball(0.019, '#d9a37e', [x, y + 0.152, z], 1, 12).cyl(0.009, 0.009, 0.062, '#2f3f63', [x - 0.01, y + 0.03, z]).cyl(0.009, 0.009, 0.062, '#2f3f63', [x + 0.01, y + 0.03, z]); }
  // dom
  { const x = -0.18, z = 0.1; k.box(0.24, 0.17, 0.2, '#e6dcc4', [x, y + 0.085, z]).add(prism([[-0.12, 0.17], [0.12, 0.17], [0, 0.29]], 0.27), '#a4452f', [x, y, z]).box(0.05, 0.09, 0.006, '#5a3a22', [x, y + 0.045, z + 0.1]); for (const u of [-0.08, 0.08]) k.box(0.045, 0.05, 0.006, '#39536b', [x + u, y + 0.1, z + 0.1]); }
  spruce(k, 0.1, y, 0.16, 0.5, 3);
  // wieżowiec
  { const x = 0.33, z = -0.02, h = 0.82; k.box(0.2, h, 0.2, '#6f93ad', [x, y + h / 2, z]); for (let i = 0; i < 16; i++) k.box(0.206, 0.01, 0.206, '#dfe6ea', [x, y + 0.03 + i * h / 16, z]); for (const u of [-1, 1]) for (const w of [-1, 1]) k.box(0.014, h, 0.014, '#dfe6ea', [x + u * 0.1, y + h / 2, z + w * 0.1]); k.cyl(0.004, 0.004, 0.13, '#c6ccd0', [x, y + h + 0.065, z], undefined, 6); }
  // rakieta
  { const x = 0.68, z = -0.06, h = 1.0; k.cyl(0.05, 0.05, h, '#f2f1ec', [x, y + h / 2 + 0.05, z], undefined, 24).cone(0.05, 0.17, '#c93f2c', [x, y + h + 0.135, z], undefined, 24).cyl(0.051, 0.051, 0.05, '#26292d', [x, y + 0.45, z], undefined, 24).cyl(0.051, 0.051, 0.05, '#26292d', [x, y + 0.82, z], undefined, 24).cone(0.045, 0.07, '#5a5f63', [x, y + 0.05, z], undefined, 20); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; k.box(0.075, 0.13, 0.008, '#c93f2c', [x + Math.cos(a) * 0.075, y + 0.115, z - Math.sin(a) * 0.075], [0, a, 0]); } }
  G.add(k.mesh({ roughness: 0.7 })); return { group: G, height: y + H };
}
