// Planeta — miasto i jego części (js/start/globe/models/city.js). Wymyślone, budynki umowne.
//   kind: 'city' — wieżowce i pałac z iglicą, światła okien · 'street' — skrzyżowanie z domami, pasami i jadącymi autami
import { THREE, kit, prism, rnd } from './parts.js';
import { ground, TOP } from './ground.js';

/** pałac z iglicą, wysokość h (też w ./tornado.js) */
export function palace(k, x, y, z, h) {
  const c = '#cbb994', d = '#a8946c', b = (w, a, e, t = c) => k.box(w * h, a * h, w * h, t, [x, y + e * h + a * h / 2, z]);
  k.box(0.62 * h, 0.13 * h, 0.4 * h, c, [x, y + 0.065 * h, z]).box(0.36 * h, 0.17 * h, 0.52 * h, c, [x, y + 0.085 * h, z]); b(0.26, 0.4, 0.13); b(0.2, 0.12, 0.53); b(0.15, 0.07, 0.65); b(0.1, 0.05, 0.72, d); k.cone(0.035 * h, 0.24 * h, '#8f8a78', [x, y + 0.89 * h, z], undefined, 8);
  for (const u of [-1, 1]) for (const w of [-1, 1]) k.box(0.05 * h, 0.09 * h, 0.05 * h, d, [x + u * 0.11 * h, y + 0.56 * h, z + w * 0.11 * h]).cone(0.03 * h, 0.05 * h, d, [x + u * 0.11 * h, y + 0.63 * h, z + w * 0.11 * h], [0, 0.785, 0], 4).box(0.07 * h, 0.11 * h, 0.07 * h, d, [x + u * 0.27 * h, y + 0.17 * h, z + w * 0.16 * h]);
  for (let s = 0; s < 4; s++) for (let i = 0; i < 6; i++) { const a = s * Math.PI / 2, u = (i - 2.5) * 0.04 * h, r = 0.131 * h; k.box(0.014 * h, 0.36 * h, 0.006 * h, '#5f6470', [x + Math.cos(a) * u + Math.sin(a) * r, y + 0.34 * h, z - Math.sin(a) * u + Math.cos(a) * r], [0, a, 0]); }
}
/** wieżowiec: szkło w pasach albo mur z oknami */
function tower(k, x, z, w, d, h, turn, i, y) {
  const c = Math.cos(turn), s = Math.sin(turn), at = (u, v, e) => [x + u * c + e * s, y + v, z - u * s + e * c], r = [0, turn, 0], glass = ['#6f97b4', '#4f7c98', '#87a9b8', '#5d6f8c'][i % 4], stone = ['#d9cdb6', '#c2a684', '#b5705a', '#cfd3d4'][i % 4];
  if (i % 3) { k.box(w, h, d, glass, at(0, h / 2, 0), r); const n = Math.round(h / 0.045); for (let q = 0; q <= n; q++) k.box(w + 0.006, 0.007, d + 0.006, '#e4eaee', at(0, q * h / n, 0), r); if (i % 2) for (const u of [-0.5, 0, 0.5]) for (const e of [-1, 1]) k.box(0.009, h, 0.009, '#e4eaee', at(u * w, h / 2, e * d / 2), r); }
  else { k.box(w, h, d, stone, at(0, h / 2, 0), r); const nx = Math.max(2, Math.round(w / 0.045)), nd = Math.max(2, Math.round(d / 0.045)), ny = Math.max(2, Math.round(h / 0.058)); for (let q = 0; q < ny; q++) { for (let u = 0; u < nx; u++) for (const e of [-1, 1]) k.box(0.022, 0.032, 0.005, rnd(q * 9 + u, i) > 0.8 ? '#ffd98a' : '#3d5063', at((u + 0.5 - nx / 2) * w / nx, (q + 0.55) * h / ny, e * d / 2), r); for (let u = 0; u < nd; u++) for (const e of [-1, 1]) k.box(0.005, 0.032, 0.022, rnd(q * 7 + u, i + 3) > 0.8 ? '#ffd98a' : '#3d5063', at(e * w / 2, (q + 0.55) * h / ny, (u + 0.5 - nd / 2) * d / nd), r); } }
  k.box(w * 0.5, 0.03, d * 0.5, '#8b9198', at(0.05 * w, h + 0.015, 0), r); if (h > 0.7) k.cyl(0.004, 0.004, 0.14, '#c9ced2', at(0, h + 0.08, 0), undefined, 6);
}
const car = (c) => { const k = kit(); k.box(0.115, 0.026, 0.052, c, [0, 0.024, 0]).box(0.06, 0.024, 0.046, '#2c3846', [-0.006, 0.048, 0]).box(0.05, 0.004, 0.044, c, [-0.006, 0.061, 0]).box(0.003, 0.008, 0.04, '#fff2c0', [0.058, 0.026, 0]).box(0.003, 0.008, 0.04, '#d8301f', [-0.058, 0.026, 0]); for (const u of [-1, 1]) for (const w of [-1, 1]) k.cyl(0.013, 0.013, 0.009, '#1d1f22', [u * 0.036, 0.013, w * 0.024], [Math.PI / 2, 0, 0], 12); return k.mesh({ roughness: 0.4 }); };
const BUILD = {
  city(G, k, y) {
    k.cyl(0.84, 0.84, 0.012, '#70757a', [0, y + 0.004, 0], undefined, 60); for (const a of [-0.28, 0.3]) k.box(1.6, 0.004, 0.08, '#3f4347', [0, y + 0.013, a]).box(0.08, 0.004, 1.6, '#3f4347', [a, y + 0.0135, 0]); palace(k, 0, y + 0.01, 0.01, 1.28);
    [[-0.52, -0.5, 0.2, 0.2, 0.92, 1], [0.54, -0.46, 0.22, 0.18, 1.08, 2], [0.02, -0.56, 0.3, 0.17, 0.52, 3], [-0.58, 0.02, 0.2, 0.26, 0.6, 5], [0.58, 0.02, 0.19, 0.24, 0.74, 7], [-0.5, 0.52, 0.22, 0.2, 0.34, 6], [0.02, 0.6, 0.32, 0.16, 0.22, 9], [0.52, 0.5, 0.2, 0.22, 0.42, 4]].forEach(([x, z, w, d, h, i]) => tower(k, x, z, w, d, h, 0, i, y + 0.01));
    return [null, 1.3];
  },
  street(G, k, y) {
    k.cyl(0.88, 0.88, 0.014, '#b9b4aa', [0, y + 0.004, 0], undefined, 60).box(1.72, 0.006, 0.34, '#45494d', [0, y + 0.012, 0]).box(0.34, 0.006, 1.72, '#45494d', [0, y + 0.0125, 0]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), at = (u, w, v = 0.0165) => [u * c + w * s, y + v, -u * s + w * c]; for (let q = 0; q < 6; q++) k.box(0.09, 0.003, 0.026, '#f4f3ee', at(0.24, (q - 2.5) * 0.054), [0, a, 0]); for (let q = 0; q < 5; q++) k.box(0.07, 0.003, 0.009, '#f4f3ee', at(0.36 + q * 0.115, 0), [0, a, 0]); k.cyl(0.006, 0.006, 0.2, '#33373c', at(0.21, 0.21, 0.11), undefined, 8).box(0.024, 0.058, 0.02, '#23262a', at(0.21, 0.21, 0.225), [0, a, 0]); [['#ff4a35', 0.018], ['#f2b632', 0], ['#46c06a', -0.018]].forEach(([t, v]) => k.ball(0.0075, t, at(0.222, 0.21, 0.225 + v), 1, 8)); }
    // kamienice na rogach
    [[-0.42, -0.42, '#d9b98a', 0.42], [0.43, -0.42, '#c97f5e', 0.5], [-0.43, 0.43, '#a9bf9a', 0.34], [0.43, 0.43, '#d8d0bc', 0.28]].forEach(([x, z, c, h], i) => { const w = 0.34, m = h - 0.07; k.box(w, h, w, c, [x, y + h / 2, z]).box(w + 0.03, 0.018, w + 0.03, '#f1ead9', [x, y + h, z]).add(prism([[-w / 2, 0], [w / 2, 0], [0, 0.13]], w), '#8f4a38', [x, y + h + 0.008, z], [0, i % 2 ? Math.PI / 2 : 0, 0]); const n = Math.round(m / 0.095); for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, q = Math.cos(a), e = Math.sin(a), at = (u, v) => [x + u * q + (w / 2 + 0.001) * e, y + v, z - u * e + (w / 2 + 0.001) * q]; k.box(w - 0.02, 0.06, 0.006, ['#5a3a2e', '#2f4a42', '#4a3f5e', '#3d4a5c'][i], at(0, 0.036), [0, a, 0]); for (let r = 0; r < n; r++) for (let u = 0; u < 4; u++) k.box(0.042, 0.06, 0.005, rnd(r * 4 + u, i * 5 + s) > 0.82 ? '#ffd98a' : '#40566a', at((u - 1.5) * 0.078, 0.12 + r * 0.095), [0, a, 0]).box(0.05, 0.007, 0.012, '#f1ead9', at((u - 1.5) * 0.078, 0.085 + r * 0.095), [0, a, 0]); } });
    const cars = ['#c9362c', '#f2b632', '#2f63c9', '#f4f2ec', '#3c8a5a'].map((c, i) => { const m = car(c); G.add(m); return [m, i % 2, i % 4 < 2 ? 1 : -1, i / 5]; });
    // auta jadą prawą stroną; na zmianę jedna i druga ulica
    return [(t) => { const T = t % 12, open = [T < 5.5, T > 6 && T < 11.5]; for (const q of cars) { const [m, road, dir] = q; q.u ??= q[3] * 1.7 - 0.85; const before = q.u * dir, wait = !open[road] && before > -0.42 && before < -0.3; if (!wait) q.u += dir * 0.0065; if (q.u * dir > 0.85) q.u = -0.85 * dir; const e = Math.min(1, (0.85 - Math.abs(q.u)) * 14); m.scale.setScalar(Math.max(0.001, e)); if (road) { m.position.set(-dir * 0.085, y + 0.015, q.u); m.rotation.y = -dir * Math.PI / 2; } else { m.position.set(q.u, y + 0.015, dir * 0.085); m.rotation.y = dir > 0 ? 0 : Math.PI; } } }, 0.7];
  },
};
export async function build({ R, kind = 'city' }) { const G = new THREE.Group(), k = kit(); G.add(ground('grass', R)); const [move, h] = BUILD[kind](G, k, TOP); G.add(k.mesh({ roughness: 0.75 })); let t = 1; if (!move) return { group: G, height: TOP + h }; move(t); return { group: G, height: TOP + h, step(dt) { t += dt; if (dt) move(t); } }; }
