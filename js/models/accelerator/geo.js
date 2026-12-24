// AccelKit — pomocniki geometrii: obrys obrotowy (tokarka) wzdłuż osi wiązki x, sklejanie wielu kopii jednej geometrii
// w jedną (śruby kołnierza, żeberka, uchwyty — jedna siatka zamiast dziesiątek), zaokrąglony prostokąt, rura wzdłuż
// ścieżki. Model nie wie, w jakim jest środowisku; jednostki: metry.
import * as THREE from '../../../vendor/three/three.module.js';
import { evenLathe } from '../../render/materials/metric-uv.js';

export const TAU = Math.PI * 2;
export const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
// obrys [[r, x], …] obrócony wokół osi x (oś wiązki)
// obrys zamknięty (koniec = początek albo oba końce na osi) może być podany w dowolnym kierunku: gdy objętość wychodzi
// ujemna, jest odwracany, żeby ściany patrzyły na zewnątrz
export function latheX(pts, seg = 48) {
  const a = pts[0], b = pts[pts.length - 1], closed = (a[0] === b[0] && a[1] === b[1]) || (a[0] < 1e-6 && b[0] < 1e-6);
  if (closed) { let V = 0; for (let i = 1; i < pts.length; i++) { const [r0, x0] = pts[i - 1], [r1, x1] = pts[i]; V += (r0 * r0 + r0 * r1 + r1 * r1) * (x1 - x0); } if (V < 0) pts = [...pts].reverse(); }
  const g = evenLathe(new THREE.LatheGeometry(pts.map(([r, x]) => new THREE.Vector2(Math.max(r, 1e-5), x)), seg));
  return g.rotateZ(-Math.PI / 2);   // oś y tokarki → oś x
}
export const cylX = (r, len, seg = 32, r2 = r) => new THREE.CylinderGeometry(r2, r, len, seg).rotateZ(-Math.PI / 2);   // wzdłuż +x (r na −x)
export const cylY = (r, len, seg = 32, r2 = r) => new THREE.CylinderGeometry(r2, r, len, seg);
export const cylZ = (r, len, seg = 32) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);
export function box(w, h, d, bevel = 0) {
  if (!bevel) return new THREE.BoxGeometry(w, h, d);
  const s = roundRect(w, h, bevel);
  return new THREE.ExtrudeGeometry(s, { depth: d - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.999, bevelSegments: 2, curveSegments: 4 })
    .translate(0, 0, -(d - 2 * bevel) / 2);
}
export function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2 - 1e-5, h / 2 - 1e-5);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
// zamknięta ścieżka zaokrąglonego prostokąta w płaszczyźnie (a, b) — do zwojów cewek (rura po obwodzie)
export function racetrack(a, b, r, n = 6) {
  const pts = [], c = [[a / 2 - r, b / 2 - r, 0], [-a / 2 + r, b / 2 - r, 1], [-a / 2 + r, -b / 2 + r, 2], [a / 2 - r, -b / 2 + r, 3]];
  for (const [cx, cy, q] of c) for (let i = 0; i <= n; i++) { const t = (q + i / n) * Math.PI / 2; pts.push(new THREE.Vector2(cx + r * Math.cos(t), cy + r * Math.sin(t))); }
  return pts;
}
// pierścień o przekroju prostokąta wokół zaokrąglonego prostokąta (cewka magnesu): a × b po osi, przekrój w × t
export function coilGeometry(a, b, r, w, t, n = 8) {
  const outer = new THREE.Shape(racetrack(a + 2 * w, b + 2 * w, r + w, n)), inner = new THREE.Path(racetrack(a, b, Math.max(0.002, r), n).reverse());
  outer.holes.push(inner);
  const bev = Math.min(w, t) * 0.18;
  return new THREE.ExtrudeGeometry(outer, { depth: t - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2, curveSegments: n }).translate(0, 0, -(t - 2 * bev) / 2);
}
// sklejenie: [[geometria, macierz], …] → jedna geometria (bez indeksów, te same atrybuty)
export function merge(list) {
  const parts = list.map(([g, m]) => { let x = g.index ? g.toNonIndexed() : g.clone(); if (!x.attributes.uv) x.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2)); x.applyMatrix4(m); return x; });
  let n = 0; for (const p of parts) n += p.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const p of parts) {
    const c = p.attributes.position.count;
    pos.set(p.attributes.position.array, o * 3);
    if (p.attributes.normal) nor.set(p.attributes.normal.array, o * 3);
    uv.set(p.attributes.uv.array.subarray(0, c * 2), o * 2); o += c; p.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}
export const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
// rura wzdłuż ścieżki punktów (łuki na załamaniach promieniem R)
export function tubeAlong(points, r, R = 0.05, radial = 12) {
  const P = points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p)));
  const path = new THREE.CurvePath();
  let prev = P[0];
  for (let i = 1; i < P.length; i++) {
    const cur = P[i], next = P[i + 1];
    if (!next) { path.add(new THREE.LineCurve3(prev, cur)); break; }
    const d1 = cur.clone().sub(prev), d2 = next.clone().sub(cur), l1 = d1.length(), l2 = d2.length(); d1.normalize(); d2.normalize();
    const cut = Math.min(R, l1 * 0.45, l2 * 0.45), a = cur.clone().addScaledVector(d1, -cut), b = cur.clone().addScaledVector(d2, cut);
    path.add(new THREE.LineCurve3(prev, a)); path.add(new THREE.QuadraticBezierCurve3(a, cur, b)); prev = b;
  }
  const len = path.getLength();
  return new THREE.TubeGeometry(path, Math.max(8, Math.ceil(len / 0.05)), r, radial, false);
}
