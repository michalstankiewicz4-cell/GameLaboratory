// AccelKit — części linii wiązki: kołnierze CF (ConFlat) z nożem uszczelniającym i otworami, pierścień śrub złącza
// (łby z podkładkami po jednej stronie, nakrętki z wystającym gwintem po drugiej), rura próżniowa ze stali nierdzewnej,
// mieszek kompensacyjny, króciec z kołnierzem, podpora (stopa z regulacją, słup, głowica z obejmą).
// Oś wiązki — oś x, środek rury w y = 0, z w poprzek. Wymiary kołnierzy wg normy CF (cale → mm).
import * as THREE from '../../../vendor/three/three.module.js';
import { materials } from './materials.js';
import { TAU, mesh, latheX, cylX, cylY, cylZ, merge, at, box } from './geo.js';

// rozmiary CF: średnica zewnętrzna kołnierza, grubość, średnica rury, ścianka, śruby (liczba, średnica, koło podziałowe)
export const CF = {
  40: { od: 0.070, t: 0.013, pipe: 0.042, wall: 0.002, n: 6, bolt: 0.006, bc: 0.0587, name: 'CF40 (2¾″)' },
  63: { od: 0.114, t: 0.0175, pipe: 0.070, wall: 0.002, n: 8, bolt: 0.008, bc: 0.0921, name: 'CF63 (4½″)' },
  100: { od: 0.152, t: 0.020, pipe: 0.104, wall: 0.002, n: 16, bolt: 0.008, bc: 0.1303, name: 'CF100 (6″)' },
  160: { od: 0.203, t: 0.022, pipe: 0.168, wall: 0.003, n: 20, bolt: 0.008, bc: 0.1810, name: 'CF160 (8″)' },
};
export const cf = (dn) => CF[dn] || CF[63];

// kołnierz: płyta z fazami, szyjka spawana do rury; od strony złącza (−x → +x: twarz w x = 0, płyta ku −x)
const FLANGE = new Map();
export function flangeGeometry(dn) {
  if (FLANGE.has(dn)) return FLANGE.get(dn);
  const c = cf(dn), R = c.od / 2, ch = 0.0012, r0 = c.pipe / 2 - c.wall, neck = c.pipe / 2 + 0.004;
  const g = latheX([[r0, 0], [R - ch, 0], [R, -ch], [R, -c.t + ch], [R - ch, -c.t], [neck + 0.003, -c.t], [neck, -c.t - 0.006], [c.pipe / 2, -c.t - 0.012], [r0, -c.t - 0.012], [r0, 0]], 56);
  // otwory na śruby: walce w ciemnej stali (widać otwór od zewnątrz jako ciemne kółko)
  g.userData.shared = true; FLANGE.set(dn, g); return g;
}
// śruba złącza: łeb sześciokątny z podkładką (po stronie −x), trzpień, nakrętka z podkładką i wystający gwint (+x)
const BOLTS = new Map();
function boltGeometry(d, grip) {
  const key = d + ':' + grip.toFixed(4); if (BOLTS.has(key)) return BOLTS.get(key);
  const s = d * 1.6, k = d * 0.68, wt = d * 0.2, wr = d * 1.05, R = s / Math.sqrt(3);
  const hex = (h) => { const g = new THREE.CylinderGeometry(R, R, h, 6).rotateY(Math.PI / 6); return g.rotateZ(-Math.PI / 2); };
  const cham = (h) => latheX([[0, 0], [R * 0.92, 0], [R * 0.92, h], [0, h]], 6).rotateX(Math.PI / 6);
  const parts = [
    [cylX(wr, wt, 20), at(-wt / 2, 0, 0)], [hex(k), at(-wt - k / 2, 0, 0)], [cham(0.0008), at(-wt - k - 0.0008, 0, 0)],
    [cylX(d * 0.48, grip + 2 * wt + 0.8 * d + 0.004, 12), at((grip) / 2 + 0.002, 0, 0)],
    [cylX(wr, wt, 20), at(grip + wt / 2, 0, 0)], [hex(0.8 * d), at(grip + wt + 0.4 * d, 0, 0)],
  ];
  const g = merge(parts); g.userData.shared = true; BOLTS.set(key, g); return g;
}
// pierścień śrub złącza dwóch kołnierzy w x = 0 (twarze stykają się; uszczelka miedziana między nimi)
export function boltRing(dn, { phase = 0 } = {}) {
  const c = cf(dn), M = materials(), list = [], g = new THREE.Group();
  const grip = 2 * c.t + 0.0006, b = boltGeometry(c.bolt, grip);
  for (let i = 0; i < c.n; i++) { const a = phase + (i + 0.5) / c.n * TAU; list.push([b, at(-c.t - 0.0003, Math.cos(a) * c.bc / 2, Math.sin(a) * c.bc / 2)]); }
  const bolts = mesh(merge(list), M.bolt); bolts.name = 'bolts'; g.add(bolts);
  const gasket = mesh(latheX([[c.pipe / 2 - c.wall, -0.0004], [c.bc / 2 - c.bolt, -0.0004], [c.bc / 2 - c.bolt, 0.0004], [c.pipe / 2 - c.wall, 0.0004]], 40), M.copper); gasket.name = 'copper gasket'; g.add(gasket);
  return g;
}
// rura z kołnierzami na obu końcach: od x = 0 do x = L
export function pipe({ dn = 63, L = 1, flanges = true } = {}) {
  const c = cf(dn), M = materials(), g = new THREE.Group(); g.name = `Beam pipe ${c.name} × ${L.toFixed(2)} m`;
  const ft = flanges ? c.t + 0.012 : 0;
  const tube = mesh(latheX([[c.pipe / 2 - c.wall, ft], [c.pipe / 2, ft], [c.pipe / 2, L - ft], [c.pipe / 2 - c.wall, L - ft]], 40), M.stainless); g.add(tube);
  if (flanges) {
    const f = flangeGeometry(dn), a = mesh(f, M.stainless); a.rotation.y = Math.PI; g.add(a);   // twarz w x = 0, płyta ku +x
    const b = mesh(f, M.stainless); b.position.x = L; g.add(b);
  }
  g.userData.joint = { dn, L };
  return g;
}
// mieszek kompensacyjny: fałdy z blachy, kołnierze; od x = 0 do x = L
export function bellows({ dn = 63, L = 0.12 } = {}) {
  const c = cf(dn), M = materials(), g = new THREE.Group(); g.name = `Bellows ${c.name}`;
  const ft = c.t + 0.012, n = Math.max(4, Math.round((L - 2 * ft) / 0.007)), pts = [];
  const r1 = c.pipe / 2, r2 = c.pipe / 2 + 0.014;
  pts.push([r1 - c.wall, ft], [r1, ft]);
  for (let i = 0; i < n; i++) { const x0 = ft + (L - 2 * ft) * i / n, dx = (L - 2 * ft) / n; pts.push([r1, x0 + dx * 0.1], [r2, x0 + dx * 0.35], [r2, x0 + dx * 0.55], [r1, x0 + dx * 0.9]); }
  pts.push([r1, L - ft], [r1 - c.wall, L - ft]);
  g.add(mesh(latheX(pts, 40), M.stainless));
  const f = flangeGeometry(dn), a = mesh(f, M.stainless); a.rotation.y = Math.PI; g.add(a);
  const b = mesh(f, M.stainless); b.position.x = L; g.add(b);
  return g;
}
// króciec z kołnierzem: z boku rury (kierunek dir w płaszczyźnie yz), długość len, CF40 domyślnie
export function port({ dn = 40, len = 0.1, dir = [0, 1, 0], at: x = 0, from = 0.035 } = {}) {
  const c = cf(dn), M = materials(), g = new THREE.Group(), d = new THREE.Vector3(...dir).normalize();
  const tube = mesh(cylY(c.pipe / 2, len - c.t, 24), M.stainless); tube.position.y = from + (len - c.t) / 2; g.add(tube);
  const f = mesh(flangeGeometry(dn), M.stainless); f.rotation.z = Math.PI / 2; f.position.y = from + len; g.add(f);
  // zaślepka z kołnierzem i śruby
  const blank = mesh(cylY(c.od / 2 - 0.001, c.t * 0.8, 40), M.stainless); blank.position.y = from + len + c.t * 0.4; g.add(blank);
  const ring = boltRing(dn); ring.rotation.z = Math.PI / 2; ring.position.y = from + len; g.add(ring);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.position.x = x;
  return g;
}
// podpora: płyta kotwiona do posadzki, słup (profil zamknięty), głowica z regulacją i obejma; oś wiązki na wysokości h
export function stand({ h = 1.2, w = 0.32, clampR = 0.04, kind = 'post' } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = 'Stand';
  const base = mesh(box(w, 0.016, w, 0.003), M.stand); base.position.y = -h + 0.008; g.add(base);
  const anchors = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) anchors.push([cylY(0.008, 0.02, 6), at(sx * (w / 2 - 0.03), -h + 0.026, sz * (w / 2 - 0.03))]);
  g.add(mesh(merge(anchors), M.bolt));
  const postH = h - clampR - 0.11;
  const post = mesh(box(0.12, postH, 0.12, 0.006), M.stand); post.position.y = -h + 0.016 + postH / 2; g.add(post);
  const ribs = []; for (const r of [0, 1, 2, 3]) ribs.push([new THREE.BoxGeometry(0.008, 0.08, 0.06), at(Math.cos(r * Math.PI / 2) * 0.09, -h + 0.056, Math.sin(r * Math.PI / 2) * 0.09, 0, -r * Math.PI / 2, 0)]);
  g.add(mesh(merge(ribs), M.stand));
  // głowica: płyta z trzema śrubami regulacyjnymi (wysokość i boki), siodło i obejma
  const top = -clampR - 0.07;
  const plate = mesh(box(0.2, 0.014, 0.18, 0.003), M.alu); plate.position.y = top; g.add(plate);
  const screws = []; for (const [x, z] of [[-0.07, -0.06], [0.07, -0.06], [0, 0.065]]) { screws.push([cylY(0.006, 0.05, 10), at(x, top - 0.02, z)], [cylY(0.0095, 0.008, 6), at(x, top - 0.012, z)]); }
  g.add(mesh(merge(screws), M.bolt));
  const saddle = mesh(box(0.06, 0.05, 0.12, 0.004), M.alu); saddle.position.y = top + 0.03; g.add(saddle);
  const strap = mesh(new THREE.TorusGeometry(clampR + 0.004, 0.006, 8, 32, Math.PI).rotateY(Math.PI / 2), M.stainlessDull); g.add(strap);
  return g;
}
// pierścień kotwiący na podłodze: żółto-czarne oznaczenie? — nie; podkład pod podporę (blacha)
export function cableTie(r, M = materials()) { return mesh(new THREE.TorusGeometry(r + 0.002, 0.0016, 4, 18).rotateY(Math.PI / 2), M.black); }
export { CF as CF_SIZES };
export const pipeRadius = (dn) => cf(dn).pipe / 2;
export const flangeRadius = (dn) => cf(dn).od / 2;
export const flangeT = (dn) => cf(dn).t + 0.012;
export { cylZ };
