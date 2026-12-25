// Meble studia: stół prowadzących i fotel obrotowy.
import * as THREE from '../../../vendor/three/three.module.js';
import { materials, mesh, rbox, rod } from './common.js';
import { metricUV } from '../../render/materials/metric-uv.js';

// stół: blat z zaokrąglonymi końcami (stadion lekko wygięty ku widzom), dwie kolumny na płytach, z przodu osłona z listew
export function talkTable({ w = 2.4, d = 0.9, h = 0.75 } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = 'talk table';
  const s = new THREE.Shape(), a = w / 2, b = d / 2, bow = 0.08, r = b * 0.8;
  s.moveTo(-a + r, -b); s.quadraticCurveTo(0, -b + bow, a - r, -b); s.bezierCurveTo(a - r * 0.35, -b, a, -b * 0.55, a, 0); s.bezierCurveTo(a, b * 0.55, a - r * 0.35, b, a - r, b);
  s.quadraticCurveTo(0, b + bow, -a + r, b); s.bezierCurveTo(-a + r * 0.35, b, -a, b * 0.55, -a, 0); s.bezierCurveTo(-a, -b * 0.55, -a + r * 0.35, -b, -a + r, -b);
  // kształt w płaszczyźnie (x, −z): po obrocie wygięcie wychodzi ku +z (do kamer)
  const top = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.032, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 3, curveSegments: 40 }).rotateX(Math.PI / 2), M.walnut, 0, h - 0.004, 0); top.name = 'top'; g.add(top);
  for (const x of [-w * 0.3, w * 0.3]) {
    // mały kołnierz przykręcony do podłogi: pod stołem jest miejsce na nogi prowadzących
    g.add(mesh(new THREE.CylinderGeometry(0.115, 0.12, 0.018, 48), M.black, x, 0.009, 0)); for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 6), M.steel, x + Math.cos(a) * 0.088, 0.021, Math.sin(a) * 0.088)); } g.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, h - 0.07, 32), M.black, x, 0.018 + (h - 0.07) / 2, 0));
    g.add(mesh(rbox(0.36, 0.012, 0.5, 0.004), M.black, x, h - 0.046, 0));
  }
  // osłona: listwy orzechowe na łuku, na dwóch poziomych szynach przykręconych pod blatem
  const n = 34, half = w * 0.36, zf = (x) => b * 0.62 + bow * 0.8 * (1 - (x / half) ** 2), Hs = 0.42, yc = h - 0.052 - Hs / 2, sg = rbox(0.03, Hs, 0.018, 0.003, 2); sg.userData.grain = 'y';
  const sl = new THREE.InstancedMesh(sg, M.slat, n), m4 = new THREE.Matrix4(); sl.name = 'slats'; sl.castShadow = sl.receiveShadow = true;
  for (let i = 0; i < n; i++) { const x = -half + 2 * half * i / (n - 1), ang = Math.atan2(-bow * 1.6 * x / (half * half), 1); sl.setMatrixAt(i, m4.makeRotationY(-ang).setPosition(x, yc, zf(x))); }
  g.add(sl);
  const rail = (y) => { const c = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const x = -half + 2 * half * i / 8; return new THREE.Vector3(x, y, zf(x) - 0.0155); })); for (const e of [0, 1]) g.add(mesh(new THREE.SphereGeometry(0.009, 12, 8), M.black, ...c.getPoint(e).toArray())); return mesh(new THREE.TubeGeometry(c, 40, 0.009, 10), M.black); };
  g.add(rail(yc + Hs * 0.36), rail(yc - Hs * 0.36));
  for (const x of [-w * 0.3, w * 0.3]) g.add(rod([x, h - 0.05, zf(x) - 0.024], [x, yc - Hs * 0.36 - 0.006, zf(x) - 0.024], 0.008, M.black));
  metricUV(g);
  g.userData.info = { size: [w, h, d], top: h };
  return { group: g };
}

// fotel obrotowy: siedzisko i oparcie-skorupa w tkaninie, kolumna i pięcioramienna podstawa na stopkach
export function studioChair({ color = 'rust', seat = 0.47 } = {}) {
  const M = materials(), F = color === 'teal' ? M.fabricB : M.fabricA, g = new THREE.Group(); g.name = 'studio chair';
  for (let i = 0; i < 5; i++) { const t = i / 5 * Math.PI * 2 + 0.3, c = Math.cos(t), s = Math.sin(t); g.add(rod([c * 0.03, 0.075, s * 0.03], [c * 0.3, 0.03, s * 0.3], 0.016, M.chrome, 14, 0.011)); g.add(mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.024, 16), M.rubber, c * 0.3, 0.012, s * 0.3)); }
  g.add(mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.05, 24), M.chrome, 0, 0.08, 0)); g.add(mesh(new THREE.CylinderGeometry(0.026, 0.026, seat - 0.2, 24), M.chrome, 0, 0.1 + (seat - 0.2) / 2, 0));
  const turn = new THREE.Group(); turn.name = 'swivel'; g.add(turn);
  turn.add(mesh(rbox(0.26, 0.02, 0.26, 0.006), M.black, 0, seat - 0.108, 0));
  const pad = rbox(0.52, 0.1, 0.5, 0.045, 5); turn.add(mesh(pad, F, 0, seat - 0.05, 0.02));
  // skorupa: łuk 210° wokół siedziska, wyższy z tyłu niż przy podłokietnikach
  const N = 48, K = 14, P = [], I = [], th = 0.055, prof = [];
  for (let k = 0; k < K; k++) { const a = k / K * Math.PI * 2; prof.push([Math.cos(a), Math.sin(a)]); }
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = (-15 + 210 * u) * Math.PI / 180 + Math.PI, back = Math.sin(u * Math.PI) ** 1.6, R = 0.285, y0 = seat - 0.09, y1 = seat + 0.17 + 0.24 * back, ym = (y0 + y1) / 2, hh = (y1 - y0) / 2, lean = 0.06 * back, e = Math.min(1, Math.min(u, 1 - u) * 14 + 0.25);
    for (const [c, s] of prof) { const sy = Math.sign(s) * Math.abs(s) ** 0.45, yy = ym + sy * hh * (0.75 + 0.25 * e), rr = R + Math.sign(c) * Math.abs(c) ** 0.7 * th / 2 * e + lean * (yy - y0) / (y1 - y0); P.push(Math.cos(a) * rr, yy, Math.sin(a) * rr + 0.01); }
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const p = i * K + k, q = i * K + (k + 1) % K; I.push(p, p + K, q, q, p + K, q + K); }
  for (const [i, dir] of [[0, 1], [N, -1]]) { const c = P.length / 3, m = [0, 0, 0]; for (let k = 0; k < K; k++) for (let j = 0; j < 3; j++) m[j] += P[(i * K + k) * 3 + j] / K; P.push(...m); for (let k = 0; k < K; k++) { const p = i * K + k, q = i * K + (k + 1) % K; dir > 0 ? I.push(c, p, q) : I.push(c, q, p); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals();
  { const pos = G.attributes.position, nr = G.attributes.normal; let out = 0; for (let i = 0; i < (N + 1) * K; i++) { if (i % K === 0) out += nr.getX(i) * pos.getX(i) + nr.getZ(i) * pos.getZ(i); } if (out < 0) { const ix = G.index; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); } G.computeVertexNormals(); } }
  const shell = mesh(G, F); shell.name = 'shell'; turn.add(shell);
  metricUV(g);
  g.userData.info = { seat };
  return { group: g, turn: (a) => { turn.rotation.y = a; } };
}
