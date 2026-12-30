// Planeta — laboratoria chemiczne (js/start/globe/models/glassware.js): szkło z barwnymi cieczami i bąblami. Wymyślone, kształty jak w laboratorium.
//   kind: 'lab' — kolba stożkowa, zlewka i probówki · 'play' — biureta nad kolbą, kapie i zmienia barwę · 'distil' — destylacja z chłodnicą
import { THREE, kit, rnd } from './parts.js';
import { ground, TOP } from './ground.js';

const glass = () => new THREE.MeshPhysicalMaterial({ color: '#e6f4f4', transparent: true, opacity: 0.24, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
const lathe = (P, m) => new THREE.Mesh(new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r, y)), 48), m);
const liquid = (c) => new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: 0.86, roughness: 0.1, clearcoat: 1 });
const SHAPE = {
  flask: [[0, 0], [0.26, 0], [0.28, 0.03], [0.085, 0.42], [0.085, 0.58], [0.1, 0.6]],
  beaker: [[0, 0], [0.19, 0], [0.205, 0.02], [0.205, 0.46], [0.22, 0.48]],
  round: [[0, 0], ...Array.from({ length: 16 }, (_, i) => { const a = i / 15 * 2.76; return [0.24 * Math.sin(a), 0.24 - 0.24 * Math.cos(a)]; }), [0.082, 0.62], [0.095, 0.64]],
  tube: [[0, 0], [0.03, 0.01], [0.042, 0.04], [0.042, 0.38], [0.05, 0.39]],
  burette: [[0, 0], [0.012, 0], [0.014, 0.08], [0.04, 0.14], [0.04, 0.7], [0.048, 0.71]],
};
/** naczynie z cieczą do wysokości level (profil cieczy to profil naczynia trochę do środka) */
function vessel(G, kind, [x, y, z], tone, level) {
  const P = SHAPE[kind], g = new THREE.Group(), v = lathe(P, glass()), L = []; v.renderOrder = 8; v.castShadow = true; g.add(v); let fill = null;
  if (tone) { for (let i = 0; i < P.length; i++) { const [r, h] = P[i]; if (h <= level) { L.push([Math.max(0, r - 0.012), h + 0.006]); continue; } const [r0, h0] = P[i - 1]; L.push([r0 + (r - r0) * (level - h0) / (h - h0) - 0.012, level]); break; } L.push([0, level]); fill = lathe(L, liquid(tone)); fill.renderOrder = 6; fill.castShadow = true; g.add(fill); }
  g.position.set(x, y, z); G.add(g); return { g, fill };
}
function bubbles(G, n, r, y0, y1) {
  const o = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, roughness: 0.1 }), n), M = new THREE.Matrix4(), S = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion(); o.renderOrder = 7; o.frustumCulled = false; G.add(o);
  return (x, z, t) => { for (let i = 0; i < n; i++) { const f = (rnd(i, 1) + t * (0.12 + 0.18 * rnd(i, 2))) % 1, a = rnd(i, 3) * 6.283, q = r * Math.sqrt(rnd(i, 4)) * (1 - 0.6 * f); o.setMatrixAt(i, M.compose(P.set(x + Math.cos(a) * q, y0 + (y1 - y0) * f, z + Math.sin(a) * q), Q, S.setScalar(0.006 + 0.01 * rnd(i, 5)))); } o.instanceMatrix.needsUpdate = true; };
}
const STEEL = '#aab2b8';
const BUILD = {
  lab(G, k, y) {
    vessel(G, 'flask', [-0.26, y, 0.05], '#2f7fe0', 0.27); vessel(G, 'beaker', [0.36, y, 0.24], '#35b46a', 0.26);
    k.box(0.62, 0.03, 0.17, '#a9764a', [0.28, y + 0.34, -0.32]).box(0.62, 0.03, 0.17, '#a9764a', [0.28, y + 0.03, -0.32]); for (const s of [-1, 1]) k.box(0.03, 0.34, 0.17, '#8c5f39', [0.28 + s * 0.3, y + 0.17, -0.32]);
    [['#e2503a', 0.2], ['#f2b632', 0.27], ['#a04fc4', 0.16], ['#38c0c9', 0.24]].forEach(([c, l], i) => vessel(G, 'tube', [0.07 + i * 0.14, y + 0.06, -0.32], c, l));
    const b = bubbles(G, 26, 0.17, y + 0.03, y + 0.25); return [(t) => b(-0.26, 0.05, t), 0.66];
  },
  play(G, k, y) {
    k.box(0.5, 0.035, 0.36, '#3c444b', [-0.12, y + 0.018, -0.08]).cyl(0.016, 0.016, 1.3, STEEL, [-0.3, y + 0.65, -0.18]).box(0.4, 0.024, 0.03, STEEL, [-0.12, y + 1.08, -0.18]).box(0.03, 0.024, 0.2, STEEL, [0.06, y + 1.08, -0.09]).cyl(0.052, 0.052, 0.05, '#c23b2c', [0.06, y + 1.08, 0]).box(0.09, 0.02, 0.02, '#2f6fd0', [0.06, y + 0.72, 0.03]);
    vessel(G, 'burette', [0.06, y + 0.62, 0], '#7fb4e8', 0.55); const f = vessel(G, 'flask', [0.06, y + 0.04, 0], '#f4f4f0', 0.2).fill; k.box(0.44, 0.03, 0.44, '#f2f0ea', [0.06, y + 0.02, 0]);
    // pierścień czynności jak w trybie gry
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.017, 10, 60, 4.4), new THREE.MeshBasicMaterial({ color: '#ff9a4a' })); ring.rotation.x = -Math.PI / 2; ring.position.set(0.06, y + 0.05, 0); G.add(ring);
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), liquid('#7fb4e8')); G.add(drop); const pink = new THREE.Color('#e84a9a'), clear = new THREE.Color('#f4f1ee');
    return [(t) => { const s = t % 0.9 / 0.9; drop.position.set(0.06, y + 0.61 - 0.36 * s * s, 0); f.material.color.copy(clear).lerp(pink, Math.max(0, Math.min(1, ((t * 0.11) % 1 - 0.45) * 3))); ring.rotation.z = -t * 0.5; }, 1.35];
  },
  distil(G, k, y) {
    vessel(G, 'round', [-0.42, y + 0.27, 0], '#c2622a', 0.2); vessel(G, 'flask', [0.6, y, 0.06], '#f0dba0', 0.1);
    for (const [x, h] of [[-0.66, 1.05], [0.3, 0.85]]) k.box(0.2, 0.025, 0.3, '#3c444b', [x, y + 0.013, -0.1]).cyl(0.013, 0.013, h, STEEL, [x, y + h / 2, -0.16]); k.box(0.24, 0.02, 0.02, STEEL, [-0.54, y + 0.84, -0.1]).box(0.02, 0.02, 0.14, STEEL, [0.3, y + 0.7, -0.1]);
    // palnik z płomieniem, chłodnica z wężami
    k.cyl(0.09, 0.1, 0.02, '#3c444b', [-0.42, y + 0.01, 0]).cyl(0.02, 0.024, 0.12, '#c99f4e', [-0.42, y + 0.07, 0]); const flame = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.13, 16), new THREE.MeshBasicMaterial({ color: '#5fa8ff', transparent: true, opacity: 0.85 })); flame.position.set(-0.42, y + 0.195, 0); G.add(flame);
    const A = new THREE.Vector3(-0.42, y + 0.98, 0), B = new THREE.Vector3(0.6, y + 0.62, 0.06), tube = (p, r, m) => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 60, r, 14), m); o.renderOrder = 8; o.castShadow = true; G.add(o); };
    tube([new THREE.Vector3(-0.42, y + 0.86, 0), A.clone().add(new THREE.Vector3(0.01, 0.03, 0)), A.clone().lerp(B, 0.14), A.clone().lerp(B, 0.5), A.clone().lerp(B, 0.93), B.clone().add(new THREE.Vector3(0.0, -0.05, 0))], 0.028, glass()); tube([A.clone().lerp(B, 0.24), A.clone().lerp(B, 0.82)], 0.07, glass());
    const coil = Array.from({ length: 90 }, (_, i) => A.clone().lerp(B, 0.26 + 0.54 * i / 89).add(new THREE.Vector3(0, Math.cos(i * 0.8) * 0.045, Math.sin(i * 0.8) * 0.045))); tube(coil, 0.009, liquid('#5fb4e8')); k.cyl(0.03, 0.03, 0.06, '#e2503a', [-0.42, y + 1.02, 0]);
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 10), liquid('#f0dba0')); G.add(drop); const b = bubbles(G, 18, 0.13, y + 0.31, y + 0.46);
    return [(t) => { const s = t % 1.1 / 1.1; drop.position.set(0.6, y + 0.55 - 0.44 * s * s, 0.06); flame.scale.y = 1 + 0.12 * Math.sin(t * 13) * Math.sin(t * 7); b(-0.42, 0, t); }, 1.08];
  },
};
export async function build({ R, kind = 'lab' }) {
  const G = new THREE.Group(), k = kit(); G.add(ground('stone', R)); k.cyl(0.85, 0.87, 0.04, '#e9edef', [0, TOP + 0.015, 0], undefined, 64); const y = TOP + 0.036, [move, height] = BUILD[kind](G, k, y); G.add(k.mesh({ roughness: 0.55 }));
  let t = 2; move(t); return { group: G, height: y + height, step(dt) { t += dt; move(t); } };
}
