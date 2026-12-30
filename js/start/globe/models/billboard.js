// Planeta — „Billboard: 365 dni zimy” (js/start/globe/models/billboard.js): zasypana autostrada ze stojącymi autami i billboard na słupie
// z drabiną. Proporcje z gry (pokazy/billboard/src/swiat.js): tablica 14,6 × 4,3 m, jej spód 24,4 m nad drogą, auta 4,5 m.
import { THREE, kit, prism, rnd } from './parts.js';
import { ground, TOP } from './ground.js';

const S = 0.043; // jednostki modelu na metr
const SNOW = '#f1f5f8', STEEL = '#59636b';

/** auto przodem do −z (w metrach): bryła, szyby, koła i czapa śniegu na dachu, masce i klapie */
function car(k, x, z, yaw, color, van) {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, TOP + 0.006, z).multiply(new THREE.Matrix4().makeScale(S, S, S)), put = (g, c) => k.add(g.applyMatrix4(m), c);
  const body = van ? [[-2.5, 0.35], [2.5, 0.35], [2.5, 2.3], [-1.3, 2.3], [-2.2, 1.25], [-2.5, 1.1]] : [[-2.25, 0.3], [2.25, 0.3], [2.25, 0.95], [-2.2, 0.85]];
  const glass = van ? [[-1.95, 1.4], [-0.5, 1.4], [-0.5, 2.12], [-1.28, 2.12]] : [[-1.05, 0.9], [1.75, 0.92], [1.05, 1.42], [-0.35, 1.42]];
  put(prism(body, 1.8), color); put(prism(glass, van ? 1.84 : 1.55), '#26333d');
  for (const a of [-1.45, 1.4]) for (const s of [-1, 1]) put(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 14).rotateZ(Math.PI / 2).translate(s * 0.82, 0.33, a), '#1d2023');
  const cap = (w, h, d, y, a) => put(new THREE.SphereGeometry(1, 16, 8, 0, 6.2832, 0, 1.5708).scale(w / 2, h, d / 2).translate(0, y, a), SNOW);
  if (van) cap(1.85, 0.42, 4.1, 2.26, 0.6); else { cap(1.6, 0.34, 1.75, 1.38, 0.35); cap(1.75, 0.22, 1.3, 0.86, -1.6); }
}

export async function build({ R }) {
  const G = new THREE.Group(), k = kit(), y = TOP; G.add(ground('snow', R));
  // jezdnia wzdłuż z, pobocza zasypane, barierka od strony billboardu
  k.box(0.4, 0.012, 1.1, '#8f9aa3', [-0.2, y, 0]); for (let i = 0; i < 9; i++) k.box(0.008, 0.002, 0.06, SNOW, [-0.2, y + 0.007, -0.49 + i * 0.122]);
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) k.ball(0.05, SNOW, [-0.2 + s * 0.205, y - 0.004, -0.52 + i * 0.0945], [0.7 + 0.5 * rnd(i, s + 2), 0.5 + 0.35 * rnd(i, s + 5), 1.5], 12);
  k.box(0.006, 0.014, 1.08, '#aab4bb', [0.035, y + 0.036, 0]); for (let i = 0; i < 10; i++) k.box(0.006, 0.04, 0.006, STEEL, [0.04, y + 0.018, -0.52 + i * 0.1155]);
  car(k, -0.3, 0.36, 0.04, '#a8452c'); car(k, -0.1, 0.27, -0.05, '#e39a1d', true); car(k, -0.31, 0.07, -0.06, '#3f5f7c'); car(k, -0.1, -0.05, 0.03, '#d9dde0'); car(k, -0.29, -0.23, 0.05, '#3c4a3b', true); car(k, -0.1, -0.33, -0.04, '#7c2f35');
  // słup, drabina i pomost
  const x = 0.36, b = y + 24.4 * S, h = 4.3 * S, w = 14.6 * S, d = 1.83 * S; k.cyl(0.034, 0.042, b - y, STEEL, [x, y + (b - y) / 2, 0], undefined, 24).cyl(0.075, 0.12, 0.03, SNOW, [x, y + 0.012, 0], undefined, 20);
  for (const s of [-1, 1]) k.box(0.004, b - y, 0.004, '#c4ccd1', [x + s * 0.013, y + (b - y) / 2, 0.052]); for (let i = 0; i < 44; i++) k.box(0.026, 0.003, 0.003, '#c4ccd1', [x, y + 0.02 + i * (b - y - 0.03) / 43, 0.052]);
  for (const s of [-1, 1]) { const z = s * (d / 2 + 0.024); k.box(w + 0.03, 0.006, 0.045, '#6b757c', [x, b - 0.004, z]).box(w + 0.03, 0.004, 0.004, '#aab4bb', [x, b + 0.045, z + s * 0.02]); for (let i = 0; i < 9; i++) k.box(0.004, 0.046, 0.004, '#aab4bb', [x - w / 2 + i * w / 8, b + 0.022, z + s * 0.02]); }
  // tablica: skrzynia z ukrytym pokojem, plakat z obu stron, śnieg na górze
  k.box(w, h, d, '#39434b', [x, b + h / 2, 0]); k.add(new THREE.SphereGeometry(1, 28, 8, 0, 6.2832, 0, 1.5708).scale(w / 2 + 0.008, 0.03, d / 2 + 0.008), SNOW, [x, b + h - 0.003, 0]);
  for (const s of [-1, 1]) { const f = s * (d / 2 + 0.002), t = (g, c, u, v, e) => k.add(g, c, [x + u, b + v, f + s * e], [0, s < 0 ? Math.PI : 0, 0]); t(new THREE.PlaneGeometry(w - 0.024, h - 0.024), '#e9b35a', 0, h / 2, 0); t(new THREE.CircleGeometry(0.042, 28), '#fff1cf', 0.12, h * 0.62, 0.001); t(new THREE.ShapeGeometry(new THREE.Shape([[-0.302, -0.08], [0.302, -0.08], [0.302, -0.035], [0.13, 0], [-0.02, -0.03], [-0.17, 0.045], [-0.302, -0.02]].map(([a, c]) => new THREE.Vector2(a, c)))), '#f4f7f9', 0, h / 2, 0.002); }
  G.add(k.mesh({ roughness: 0.75 })); return { group: G, height: b + h + 0.03 };
}
