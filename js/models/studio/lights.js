// Światła studia: softbox na statywie, reflektor Fresnela na uchwycie i neon z rurek. Każde światło zna wielkość swojej
// świecącej powierzchni (userData.lampSize, m) — od niej zależy miękkość cienia (js/render/lamp-shadows.js).
import * as THREE from '../../../vendor/three/three.module.js';
import { materials, mesh, rbox, rod, glow, DAY, WARM } from './common.js';

const setOnOf = (mats, light, full) => (k) => { const v = Math.max(0, Math.min(1, +k || 0)); for (const m of mats) m.emissiveIntensity = m.userData.full * v; light.intensity = full * v; light.visible = v > 0; };

// softbox: czasza z czarnej tkaniny, dyfuzor size × size, lampa w tylnym pierścieniu, statyw trójnożny wysokości h;
// tilt — pochylenie w dół (rad)
export function softbox({ size = 0.9, h = 2.3, tilt = 0.45, power = 26, color = DAY } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = 'softbox';
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI / 6, c = Math.cos(a), s = Math.sin(a); g.add(rod([c * 0.028, 0.62, s * 0.028], [c * 0.5, 0.016, s * 0.5], 0.011, M.black)); g.add(rod([c * 0.028, 0.2, s * 0.028], [c * 0.27, 0.303, s * 0.27], 0.007, M.black)); g.add(mesh(new THREE.SphereGeometry(0.018, 16, 12), M.rubber, c * 0.5, 0.018, s * 0.5)); }
  g.add(mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.07, 24), M.black, 0, 0.62, 0), mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 24), M.black, 0, 0.2, 0));
  const y1 = h - 0.1; g.add(rod([0, 0.14, 0], [0, 1.15, 0], 0.0175, M.steel), rod([0, 1.12, 0], [0, y1, 0], 0.0135, M.alu)); g.add(mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.07, 24), M.black, 0, 1.15, 0));
  g.add(mesh(rbox(0.05, 0.07, 0.05, 0.008), M.black, 0, y1 + 0.02, 0));
  const head = new THREE.Group(); head.name = 'head'; head.position.set(0, h, 0); head.rotation.x = tilt; g.add(head);
  head.add(mesh(rbox(0.04, 0.06, 0.1, 0.006), M.black, 0, -0.015, 0));
  const body = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.26, 40).rotateX(Math.PI / 2), M.grey, 0, 0.09, -0.04); head.add(body);
  head.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.025, 40).rotateX(Math.PI / 2), M.black, 0, 0.09, 0.1025));
  // czasza: ścięty ostrosłup z tkaniny o grubości 3 mm, pręty w narożnikach
  const z0 = 0.11, z1 = 0.52, a0 = 0.085, a1 = size / 2, y = 0.09;
  const wall = (o) => { const P = []; for (const [z, a] of [[z0, a0 + o], [z1, a1 + o]]) for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push([sx * a, sy * a + y, z]); return P; };
  const A = wall(0.003), B = wall(0), pos = [], quad = (p, q, r, s) => pos.push(...p, ...q, ...r, ...p, ...r, ...s);
  for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; quad(A[k], A[n], A[n + 4], A[k + 4]); quad(B[n], B[k], B[k + 4], B[n + 4]); quad(A[k + 4], A[n + 4], B[n + 4], B[k + 4]); quad(A[n], A[k], B[k], B[n]); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.computeVertexNormals(); const cloth = M.cloth; head.add(mesh(G, cloth));
  const dm = glow(color, 5); dm.name = 'diffuser'; const dif = mesh(rbox(size - 0.004, size - 0.004, 0.004, 0.0015, 1), dm, 0, y, z1 - 0.02, false); dif.userData.own = true; head.add(dif);
  const L = new THREE.SpotLight(color, power, 0, 0.95, 0.75, 2); L.name = 'lamp'; L.position.set(0, y, z1 + 0.01); L.target.position.set(0, y, z1 + 3); L.userData.lampSize = size * 0.5; head.add(L, L.target);
  return { group: g, light: L, head, setOn: setOnOf([dm], L, power), aim(x, yy, z) { aimHead(g, head, x, yy, z, y); } };
}
// obrót całego modelu ku punktowi i pochylenie głowicy (układ rodzica modelu); up — o ile lampa jest nad osią obrotu
// głowicy: oś światła, a nie oś obrotu, ma trafić w punkt
function aimHead(g, head, x, y, z, up = 0) {
  const dx = x - g.position.x, dz = z - g.position.z, r = Math.hypot(dx, dz), v = g.position.y + head.position.y - y;
  g.rotation.y = Math.atan2(dx, dz); head.rotation.x = Math.atan2(v, r) + Math.asin(Math.min(1, up / Math.max(1e-6, Math.hypot(r, v))));
}

// reflektor Fresnela 200 mm: obudowa, soczewka schodkowa, skrzydełka, kabłąk; wisi na zacisku rury Ø 48 mm (początek
// układu — oś rury)
export function fresnel({ power = 34, color = WARM, tilt = 0.7, spread = 0.42 } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = 'Fresnel spotlight';
  const ring = new THREE.Shape(); ring.absarc(0, 0, 0.036, 0, Math.PI * 2); const hole = new THREE.Path(); hole.absarc(0, 0, 0.0245, 0, Math.PI * 2, true); ring.holes.push(hole);
  g.add(mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.05, bevelEnabled: false, curveSegments: 32 }).rotateY(Math.PI / 2), M.alu, -0.025, 0, 0));
  g.add(rod([0, -0.034, 0], [0, -0.1, 0], 0.008, M.steel));
  const yoke = 0.17, hy = -0.36; g.add(mesh(rbox(yoke * 2 + 0.012, 0.012, 0.04, 0.003), M.black, 0, -0.105, 0)); for (const s of [-1, 1]) { g.add(mesh(rbox(0.008, 0.27, 0.04, 0.003), M.black, s * yoke, -0.236, 0)); g.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 20).rotateZ(Math.PI / 2), M.black, s * (yoke + 0.017), hy, 0)); }
  const head = new THREE.Group(); head.name = 'head'; head.position.y = hy; head.rotation.x = tilt; g.add(head);
  head.add(mesh(rbox(0.27, 0.27, 0.27, 0.03, 4), M.grey, 0, 0, -0.02)); for (const s of [-1, 1]) head.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.045, 16).rotateZ(Math.PI / 2), M.steel, s * 0.15, 0, 0));
  for (let i = 0; i < 6; i++) head.add(mesh(rbox(0.2, 0.008, 0.012, 0.002, 1), M.black, 0, 0.142, -0.12 + i * 0.036));
  head.add(mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.03, 48).rotateX(Math.PI / 2), M.black, 0, 0, 0.13));
  // soczewka: koncentryczne schodki
  const pr = [[0, 0.012]]; for (let i = 1; i <= 7; i++) { const r = i * 0.0143; pr.push([r - 0.001, 0.006], [r, 0.012]); } pr[pr.length - 1] = [0.1, 0.004]; pr.push([0.1, 0], [0, 0]);
  const lm = glow(color, 6); lm.name = 'Fresnel lens'; const lens = mesh(new THREE.LatheGeometry(pr.reverse().map(([a, b]) => new THREE.Vector2(a, b)), 48).rotateX(Math.PI / 2), lm, 0, 0, 0.1455, false); lens.userData.own = true; head.add(lens);
  for (const [k, w] of [[0, 0.22], [1, 0.16], [2, 0.22], [3, 0.16]]) { const f = new THREE.Group(); f.rotation.z = k * Math.PI / 2; head.add(f); const b = mesh(rbox(w, 0.15, 0.002, 0.0008, 1), M.black, 0, 0.0755, 0); const p = new THREE.Group(); p.position.set(0, 0.121, 0.147); p.rotation.x = 0.95; p.add(b); f.add(p); }
  const L = new THREE.SpotLight(color, power, 0, spread, 0.6, 2); L.name = 'lamp'; L.position.set(0, 0, 0.17); L.target.position.set(0, 0, 3); L.userData.lampSize = 0.08; head.add(L, L.target);
  return { group: g, light: L, head, setOn: setOnOf([lm], L, power), aim(x, y, z) { aimHead(g, head, x, y, z); } };
}

/* ---------------- neon ---------------- */
// litery z rurek: łamane w siatce 4 × 6 (x 0…4, y 0…6), narożniki zaokrąglone; znaki: A–Z, cyfry, polskie litery, spacja, kropka, myślnik
const LET = {
  A: [[0, 0, 2, 6, 4, 0], [0.8, 2.2, 3.2, 2.2]], B: [[0, 0, 0, 6, 3, 6, 3.6, 4.6, 3, 3.2, 0, 3.2], [2.8, 3.2, 4, 1.6, 3.2, 0, 0, 0]], C: [[4, 5, 2.8, 6, 1, 6, 0, 4.8, 0, 1.2, 1, 0, 2.8, 0, 4, 1]], D: [[0, 0, 0, 6, 2.4, 6, 4, 4.4, 4, 1.6, 2.4, 0, 0, 0]],
  E: [[4, 6, 0, 6, 0, 0, 4, 0], [0, 3.1, 3, 3.1]], F: [[4, 6, 0, 6, 0, 0], [0, 3.1, 3, 3.1]], G: [[4, 5, 2.8, 6, 1, 6, 0, 4.8, 0, 1.2, 1, 0, 3, 0, 4, 1, 4, 2.8, 2.4, 2.8]], H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]], I: [[2, 0, 2, 6]],
  J: [[3.4, 6, 3.4, 1.2, 2.4, 0, 1.2, 0, 0.3, 1.2]], K: [[0, 0, 0, 6], [4, 6, 0.2, 2.6], [1.5, 3.8, 4, 0]], L: [[0, 6, 0, 0, 3.8, 0]], M: [[0, 0, 0, 6, 2, 2.4, 4, 6, 4, 0]], N: [[0, 0, 0, 6, 4, 0, 4, 6]], O: [[1.2, 0, 0, 1.4, 0, 4.6, 1.2, 6, 2.8, 6, 4, 4.6, 4, 1.4, 2.8, 0, 1.2, 0]],
  P: [[0, 0, 0, 6, 3, 6, 4, 4.7, 3, 3, 0, 3]], Q: [[1.2, 0, 0, 1.4, 0, 4.6, 1.2, 6, 2.8, 6, 4, 4.6, 4, 1.4, 2.8, 0, 1.2, 0], [2.6, 1.6, 4.2, -0.4]], R: [[0, 0, 0, 6, 3, 6, 4, 4.7, 3, 3.1, 0, 3.1], [2.2, 3.1, 4, 0]], S: [[4, 5, 3, 6, 1, 6, 0, 4.8, 1, 3.3, 3, 2.8, 4, 1.4, 3, 0, 1, 0, 0, 1]],
  T: [[0, 6, 4, 6], [2, 6, 2, 0]], U: [[0, 6, 0, 1.3, 1.2, 0, 2.8, 0, 4, 1.3, 4, 6]], V: [[0, 6, 2, 0, 4, 6]], W: [[0, 6, 1, 0, 2, 3.8, 3, 0, 4, 6]], X: [[0, 0, 4, 6], [0, 6, 4, 0]], Y: [[0, 6, 2, 3, 4, 6], [2, 3, 2, 0]], Z: [[0, 6, 4, 6, 0, 0, 4, 0]],
  0: [[1.2, 0, 0, 1.4, 0, 4.6, 1.2, 6, 2.8, 6, 4, 4.6, 4, 1.4, 2.8, 0, 1.2, 0]], 1: [[0.8, 4.6, 2.2, 6, 2.2, 0]], 2: [[0, 4.8, 1.2, 6, 3, 6, 4, 4.6, 0, 0, 4, 0]], 3: [[0, 6, 4, 6, 1.8, 3.5, 3.4, 3.3, 4, 1.6, 2.8, 0, 1, 0, 0, 1]], 4: [[3, 0, 3, 6, 0, 1.8, 4, 1.8]], 5: [[4, 6, 0.4, 6, 0.2, 3.4, 3, 3.6, 4, 1.8, 2.8, 0, 0.8, 0, 0, 0.8]],
  6: [[3.6, 5.6, 2, 6, 0, 3, 0, 1.4, 1.2, 0, 2.8, 0, 4, 1.5, 3, 3.2, 0.6, 3]], 7: [[0, 6, 4, 6, 1.4, 0]], 8: [[2, 3.1, 0.4, 4.5, 1.2, 6, 2.8, 6, 3.6, 4.5, 2, 3.1, 0, 1.5, 1.2, 0, 2.8, 0, 4, 1.5, 2, 3.1]], 9: [[0.4, 0.4, 2, 0, 4, 3, 4, 4.6, 2.8, 6, 1.2, 6, 0, 4.5, 1, 2.8, 3.4, 3]],
  '.': [[1, 0, 1, 0.5]], '-': [[0.6, 3, 3.4, 3]],
};
const MARK = { ogonek: [[3.4, 0, 3, -0.8, 3.8, -1.2]], acute: [[1.8, 6.9, 2.7, 7.8]], dot: [[2, 7, 2, 7.4]], slash: [[-0.8, 2.4, 1.8, 4]] };
const PLS = { Ą: ['A', 'ogonek'], Ć: ['C', 'acute'], Ę: ['E', 'ogonek'], Ł: ['L', 'slash'], Ń: ['N', 'acute'], Ó: ['O', 'acute'], Ś: ['S', 'acute'], Ź: ['Z', 'acute'], Ż: ['Z', 'dot'] };
const strokes = (ch) => (Object.hasOwn(LET, ch) ? LET[ch] : Object.hasOwn(PLS, ch) ? [...LET[PLS[ch][0]], ...MARK[PLS[ch][1]]] : null);
function tubePath(pts, r) {   // odcinki proste, narożniki łukiem o promieniu do r
  const P = []; for (let i = 0; i < pts.length; i += 2) P.push(new THREE.Vector3(pts[i], pts[i + 1], 0));
  const closed = P.length > 3 && P[0].distanceTo(P[P.length - 1]) < 1e-6; if (closed) P.pop();
  const path = new THREE.CurvePath(), n = P.length, cut = (i, j) => { const d = P[j].clone().sub(P[i]), L = d.length(); return P[i].clone().addScaledVector(d, Math.min(r, L * 0.45) / L); };
  const corner = (i) => new THREE.QuadraticBezierCurve3(cut(i, (i + n - 1) % n), P[i].clone(), cut(i, (i + 1) % n));
  const segs = closed ? n : n - 1; for (let i = 0; i < segs; i++) { const j = (i + 1) % n; const a = closed || i > 0 ? cut(i, j) : P[i], b = closed || j < n - 1 ? cut(j, i) : P[j]; path.add(new THREE.LineCurve3(a, b)); if (closed || j < n - 1) path.add(corner(j)); }
  return { path, closed };
}
export const neonText = (t) => { if (typeof t !== 'string' || !t.trim() || t.length > 24) throw new Error('neon: a text of 1–24 characters'); const s = t.toUpperCase(); for (const c of s) if (c !== ' ' && !strokes(c)) throw new Error(`neon: no tube letter "${c}" (A–Z, 0–9, Polish letters, space, dot, hyphen)`); return s; };
// napis: height — wysokość liter [m]; rurka Ø 8 mm przed płytą z czarnego akrylu, na uchwytach; światło własne bez cienia
export function neon({ text = 'GAMELAB', height = 0.24, color = 0xff7a3c, plate = true } = {}) {
  const T = neonText(text), M = materials(), g = new THREE.Group(); g.name = 'neon sign';
  const u = height / 6, adv = 5.6 * u, W = T.length * adv - 1.6 * u, r = 0.004, m = glow(color, 4.5); m.name = 'neon tube';
  const geos = [], feet = []; let x = -W / 2;
  for (const ch of T) { if (ch !== ' ') for (const st of strokes(ch)) { const { path, closed } = tubePath(st, 0.7), L = path.getLength() * u; path.autoClose = false;
    const c = { getPoint: (t, o = new THREE.Vector3()) => { const p = path.getPoint(Math.min(1, Math.max(0, t))); return o.set(x + p.x * u, p.y * u, 0); } }, curve = new THREE.Curve(); curve.getPoint = c.getPoint;
    const tb = new THREE.TubeGeometry(curve, Math.max(6, Math.ceil(L / 0.008)), r, 10, closed); geos.push(tb);
    if (!closed) for (const t of [0, 1]) { const p = curve.getPoint(t); geos.push(new THREE.SphereGeometry(r, 10, 8).translate(p.x, p.y, 0)); }
    const p = curve.getPoint(0); feet.push([p.x, p.y]); } x += adv; }
  const tubes = new THREE.Group(); tubes.name = 'tubes'; tubes.position.z = 0.03; for (const q of geos) { const o = mesh(q, m, 0, 0, 0, false); tubes.add(o); } g.add(tubes); if (tubes.children[0]) tubes.children[0].userData.own = true;
  for (const [fx, fy] of feet) g.add(mesh(new THREE.CylinderGeometry(0.0025, 0.0035, 0.024, 10).rotateX(Math.PI / 2), M.alu, fx, fy, 0.013));
  if (plate) g.add(mesh(rbox(W + 0.12, height * 1.55, 0.006, 0.002, 2), M.black, 0, height * 0.52, -0.002));
  // rurka świeci na całej długości: lampy bez cienia rozłożone wzdłuż napisu, razem 1,6 cd na metr
  const nl = Math.max(1, Math.min(3, Math.round(W / 0.4))), full = 1.6 * W, Ls = Array.from({ length: nl }, (_, i) => { const l = new THREE.PointLight(color, full / nl, 5, 2); l.name = 'neon light'; l.position.set(((i + 0.5) / nl - 0.5) * W, height / 2, 0.3); l.userData.noShadow = true; g.add(l); return l; });
  const set = Ls.map((l) => setOnOf([m], l, full / nl));
  return { group: g, lights: Ls, width: W, setOn: (k) => { for (const f of set) f(k); } };
}
