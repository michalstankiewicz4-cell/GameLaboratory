// PlantKit: geometry builder — tapered tubes, foliage cards, tufts and curved limbs, each vertex with its wind
import * as THREE from '../../../../vendor/three/three.module.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* ---------------- geometry builder ---------------- */
class Geo {
  constructor() { this.p = []; this.n = []; this.uv = []; this.w = []; this.i = []; }
  get count() { return this.p.length / 3; }
  vert(p, n, u, v, w) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.uv.push(u, v); this.w.push(w[0], w[1], w[2]); return this.count - 1; }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aWind', new THREE.Float32BufferAttribute(this.w, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}
// A tapered tube along a polyline (parallel-transport frames); wind(t 0..1 along it) → [sway, flutter, phase]
// ribs: n ribs along the tube, depth (share of the radius) — cacti
function tube(G, pts, rads, segs, wind, texW = 0.6, texH = 1.6, ribs = 0, ribDepth = 0) {
  const n = pts.length, T = [];
  for (let i = 0; i < n; i++) T.push(pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize());
  let N = Math.abs(T[0].y) < 0.9 ? V(0, 1, 0).cross(T[0]).normalize() : V(1, 0, 0).cross(T[0]).normalize();
  const reps = Math.max(1, Math.round(2 * Math.PI * rads[0] / texW)); let len = 0, wEnd = null;
  const base = G.count;
  for (let i = 0; i < n; i++) {
    if (i > 0) { const ax = T[i - 1].clone().cross(T[i]); if (ax.lengthSq() > 1e-10) N.applyAxisAngle(ax.normalize(), Math.acos(Math.min(1, Math.max(-1, T[i - 1].dot(T[i]))))); len += pts[i].distanceTo(pts[i - 1]); }
    const Bn = T[i].clone().cross(N).normalize(), w = wEnd = wind(i / (n - 1));
    for (let s = 0; s <= segs; s++) {
      const a = s / segs * Math.PI * 2, d = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(Bn, Math.sin(a));
      const rr = ribs ? rads[i] * (1 - ribDepth * (0.5 - 0.5 * Math.cos(a * ribs))) : rads[i];
      G.vert(pts[i].clone().addScaledVector(d, rr), d, s / segs * reps, len / texH, w);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < segs; s++) {
    const a = base + i * (segs + 1) + s, b = a + 1, c = a + segs + 1, d = c + 1;
    G.i.push(a, b, c, b, d, c);   // na zewnątrz (normalna ściany zgodna z normalną wierzchołka — doktor: facing)
  }
  // gruby koniec (czubek kaktusa, pień pod koroną) domknięty niską kopułką — z góry nie widać wnętrza; cienkie gałązki nie
  const re = rads[n - 1]; if (re < 0.03) return;
  const c = G.count; G.vert(pts[n - 1].clone().addScaledVector(T[n - 1], re * 0.35), T[n - 1], 0.5 * reps, (len + re) / texH, wEnd);   // bez wind(1): losuje, a drzewa z ziarna mają zostać te same
  for (let s = 0; s < segs; s++) { const a = base + (n - 1) * (segs + 1) + s; G.i.push(a, a + 1, c); }
}
// A foliage card: base at c, extends along ax by h, across side by w; nrm is the shading normal (outward from the crown)
function card(G, c, ax, side, w, h, nrm, wind, uv = [0, 0, 1, 1]) {
  const [u0, v0, u1, v1] = uv, b = G.count;
  const p = (sx, t) => c.clone().addScaledVector(side, sx * w / 2).addScaledVector(ax, t * h);
  G.vert(p(-1, 0), nrm, u0, v0, wind); G.vert(p(1, 0), nrm, u1, v0, wind); G.vert(p(-1, 1), nrm, u0, v1, wind); G.vert(p(1, 1), nrm, u1, v1, wind);
  G.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
}
// a tuft: three crossed cards around c in a random orientation — reads as a volume of leaves from any side
function tuft(G, c, size, nrm, wind, r) {
  const a = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), b = perp(a), e = a.clone().cross(b).normalize();
  for (const [ax, sd] of [[a, b], [b, e], [e, a]]) card(G, c.clone().addScaledVector(ax, -size / 2), ax, sd, size, size, nrm, wind);
}
const perp = (d) => (Math.abs(d.y) < 0.95 ? V(0, 1, 0).cross(d) : V(1, 0, 0).cross(d)).normalize();
const dirAt = (yaw, pitch) => V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
// a curved limb: from p0 along d, length L, bending by `bend` per unit length towards `pull` (gravity or light)
function limb(p0, d, L, n, pull, bend) {
  const pts = [p0.clone()], dir = d.clone(); let p = p0.clone();
  for (let i = 1; i <= n; i++) { dir.addScaledVector(pull, bend * L / n).normalize(); p = p.clone().addScaledVector(dir, L / n); pts.push(p); }
  return pts;
}

export { Geo, V, card, dirAt, limb, perp, tube, tuft };
