// Warsztat — części, połączenia i maszyna z zapisu (model, bez interfejsu): wspólne dla Warsztatu laboratorium mechaniki
// (js/labs/mechanics/workshop/workshop.js) i maszyny w scenie (prefabrykat mech/workshop — js/scene/workshop.js, zasób „machine”).
//   WS                                  stół warsztatowy: środek C0, wymiary BW × BD, wysokość blatu TOP
//   buildTable(M)                       blat z rowkami teowymi i nogi (MechKit: materials())
//   makePart(type, params, n)           część z katalogu (catalog.js): { id, n, type, def, params, b, pivot, rot }
//   axisDir, axisLocal, axisPt, setAxisPt, sliderPin   oś części na stole (rot — co 90°)
//   linkVisual(l)                       obrys połączenia: łańcuch, pas (MechKit loopPath), korbowód — { visual, rod, phaseK }
//   poseCrank(l, a, sl)                 korbowód przy kącie korby a i przesunięciu suwaka sl (zerowe: korba w górze)
//   buildMachine(data, { table })       cała maszyna z zapisu Warsztatu ({ parts, links, rpm, brake }): części, łańcuchy,
//                                       pasy, korbowody, kable i węże (links.js) — model, stoi
import * as THREE from '../../../../vendor/three/three.module.js';
import * as MK from '../mechkit.js';
import { partDef } from './catalog.js';
import { layLinks } from './links.js';

const TAU = Math.PI * 2, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
export const WS = { C0: new THREE.Vector3(0, 0, 3.4), BW: 2.4, BD: 1.0, TOP: 0.75 };

// stół warsztatowy: blat z rowkami teowymi, nogi
export function buildTable(M) {
  const { C0, BW, BD, TOP } = WS, group = new THREE.Group();
  const bg = new THREE.BoxGeometry(BW, 0.06, BD), uv = bg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * BW / 1.2, uv.getY(i) * BD / 1.2);
  const b = new THREE.Mesh(bg, M.bed); b.position.set(C0.x, TOP - 0.03, C0.z); b.castShadow = b.receiveShadow = true; group.add(b);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, TOP - 0.06, 0.08), M.iron); l.position.set(C0.x + sx * (BW / 2 - 0.1), (TOP - 0.06) / 2, C0.z + sz * (BD / 2 - 0.1)); l.castShadow = l.receiveShadow = true; group.add(l); }
  for (const z of [-0.3, 0, 0.3]) { const s = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.1, 0.0002, 0.018), M.black); s.position.set(C0.x, TOP + 0.0001, C0.z + z); group.add(s); }
  return group;
}

// część z katalogu (parametry: zapisane albo domyślne)
export function makePart(type, params, n) {
  const def = partDef(type); if (!def) return null;
  const p = {}; for (const q of def.params) p[q.key] = (params || {})[q.key] ?? q.def;
  const b = def.build(p), pivot = new THREE.Group(); pivot.add(b.group);
  const part = { id: `w${n}`, n, type, def, params: p, b, pivot, rot: 0 };
  pivot.traverse((o) => { o.userData.wsPart = part; });
  return part;
}
const role = (pt) => pt.def.role;
export const axisDir = (pt) => X.clone().applyAxisAngle(Y, pt.rot * Math.PI / 2);
export const axisLocal = (pt) => (pt.b.refLocal ? pt.b.refLocal.clone() : role(pt) === 'motor' || role(pt) === 'support' ? new THREE.Vector3(0, pt.b.axisY, 0) : new THREE.Vector3());   // przesuwne: punkt odniesienia ruchu
export const axisPt = (pt) => axisLocal(pt).applyAxisAngle(Y, pt.rot * Math.PI / 2).add(pt.pivot.position);
export const setAxisPt = (pt, P) => { pt.pivot.position.copy(P).sub(axisLocal(pt).applyAxisAngle(Y, pt.rot * Math.PI / 2)); };
// sworzeń suwaka (przy położeniu 0) — punkt odniesienia mechanizmu korbowego; dla innych części przesuwnych punkt osi
export const sliderPin = (pt) => (pt.b.pinLat ? axisPt(pt).addScaledVector(new THREE.Vector3(0, 0, 1).applyAxisAngle(Y, pt.rot * Math.PI / 2), pt.b.pinLat) : axisPt(pt));

// obrys połączenia: łańcuch i pas — w płaszczyźnie prostopadłej do osi (układ lokalny części a — oś x); korbowód
export function linkVisual(l) {
  if (l.kind === 'crank') { const w = new THREE.Group(), rod = MK.conRod({ l: l.a.b.l }); w.add(rod); return { visual: w, rod }; }
  if (l.kind !== 'chain' && l.kind !== 'belt') return { visual: null };   // kable i węże układają electric.js i fluid.js
  const t = l.a, s = l.b, w = new THREE.Group(); w.rotation.y = t.rot * Math.PI / 2; w.updateMatrixWorld(true);
  const inv = w.matrixWorld.clone().invert(), Pt = axisPt(t).applyMatrix4(inv), Ps = axisPt(s).applyMatrix4(inv);
  if (l.kind === 'chain') {
    const path = MK.loopPath({ y: Pt.y, z: Pt.z, r: t.b.R, k: t.b.z / TAU }, { y: Ps.y, z: Ps.z, r: s.b.R, k: s.b.z / TAU }, 0.0127), N0 = Math.round(path.L), N = N0 % 2 ? (path.L > N0 ? N0 + 1 : N0 - 1) : N0;   // parzysta liczba ogniw (płytki wewnętrzne i zewnętrzne na zmianę), najbliższa obwodowi
    w.add(MK.chainLoop(path, N, { x: Pt.x })); return { visual: w, phaseK: t.b.z / TAU };
  }
  const path = MK.loopPath({ y: Pt.y, z: Pt.z, r: t.b.d / 2, k: t.b.d / 2 }, { y: Ps.y, z: Ps.z, r: s.b.d / 2, k: s.b.d / 2 }, 1);
  w.add(MK.beltLoop(path, { x: Pt.x, label: `SPA ${Math.round(path.L * 1000)} Lw` })); return { visual: w, phaseK: t.b.d / 2 };
}
// korbowód przy kącie korby a i przesunięciu suwaka sl (położenie zerowe: a = 0, sl = 0)
export function poseCrank(l, a = 0, sl = 0) {
  if (!l.rod) return;
  const C = axisPt(l.a), ax = axisDir(l.a), zz = ax.clone().cross(Y);
  const P = C.addScaledVector(ax, l.a.b.pinX).addScaledVector(Y, l.a.b.r * Math.cos(a)).addScaledVector(zz, l.a.b.r * Math.sin(a));
  l.rod.userData.pose(P, sliderPin(l.b).addScaledVector(axisDir(l.b), sl), ax);
}

// zapis maszyny sprawdzony przed budową (zasób „machine”, scena, Warsztat): znane części, położenie z 3 skończonych liczb,
// obrót 0–3, numer całkowity bez powtórzeń, parametry z katalogu (zakres suwaka albo pozycja listy — inaczej domyślny),
// połączenia między istniejącymi częściami; najwyżej 400 części i 800 połączeń. Zły zapis — błąd z opisem.
//   cleanMachine(data) → { parts, links, rpm, brake }
export function cleanMachine(data) {
  if (!data || typeof data !== 'object') throw new Error('machine: not an object');
  const P = Array.isArray(data.parts) ? data.parts : null, L = data.links == null ? [] : Array.isArray(data.links) ? data.links : null;
  if (!P || P.length > 400) throw new Error('machine.parts: a list (up to 400)');
  if (!L || L.length > 800) throw new Error('machine.links: a list (up to 800)');
  const fin = (v) => typeof v === 'number' && Number.isFinite(v), seen = new Set();
  const parts = P.map((q, i) => {
    const def = q && partDef(q.type);
    if (!def) throw new Error(`machine.parts[${i}]: unknown part "${q && q.type}"`);
    if (!Array.isArray(q.pos) || q.pos.length !== 3 || !q.pos.every((v) => fin(v) && Math.abs(v) < 50)) throw new Error(`machine.parts[${i}].pos: three numbers`);
    if (!(Number.isInteger(q.n) && q.n > 0 && q.n < 1e6) || seen.has(q.n)) throw new Error(`machine.parts[${i}].n: a whole number, not repeated`);
    seen.add(q.n);
    const rot = q.rot == null ? 0 : q.rot; if (!(Number.isInteger(rot) && rot >= 0 && rot <= 3)) throw new Error(`machine.parts[${i}].rot: 0–3`);
    const params = {};
    for (const d of def.params) {
      const v = q.params && typeof q.params === 'object' && Object.hasOwn(q.params, d.key) ? q.params[d.key] : d.def;
      const ok = d.type === 'select' ? (d.options || []).some((o) => o[0] === v) : typeof v === typeof d.def && (!fin(d.def) || (fin(v) && (d.min == null || v >= d.min) && (d.max == null || v <= d.max)));
      params[d.key] = ok ? v : d.def;
    }
    return { type: q.type, n: q.n, pos: q.pos.slice(), rot, params };
  });
  const ref = (r) => Array.isArray(r) && r.length === 2 && seen.has(r[0]) && typeof r[1] === 'string';
  const links = L.map((q, i) => {
    if (!q || !seen.has(q.a) || !seen.has(q.b) || q.a === q.b || !LINK_KINDS.includes(q.kind)) throw new Error(`machine.links[${i}]: a, b — numbers of two parts, kind — one of ${LINK_KINDS.join(', ')}`);
    const l = { a: q.a, b: q.b, kind: q.kind };
    if (q.up != null || q.dn != null) {
      // przyłącza węża: końce węża to te same dwie części co a i b
      if (q.kind !== 'hose' || !ref(q.up) || !ref(q.dn) || ![q.a, q.b].includes(q.up[0]) || ![q.a, q.b].includes(q.dn[0]) || q.up[0] === q.dn[0]) throw new Error(`machine.links[${i}].up/dn: [part number, port] of the hose's two parts`);
      l.up = q.up.slice(); l.dn = q.dn.slice();
    } else if (q.kind === 'hose') throw new Error(`machine.links[${i}]: a hose needs up and dn`);
    return l;
  });
  const num = (v, lo, hi) => (fin(v) && v >= lo && v <= hi ? v : undefined);
  return { parts, links, rpm: num(data.rpm, 0, 6000), brake: num(data.brake, 0, 1e4) };
}

// rodzaje połączeń Warsztatu (te same nazwy co w laboratorium mechaniki)
export const LINK_KINDS = ['mount', 'support', 'mesh', 'chain', 'belt', 'rack', 'screw', 'crank', 'ctl', 'pwr', 'mot', 'hose', 'pour'];

// maszyna z zapisu Warsztatu jako model; table: z blatem i nogami stołu
export function buildMachine(data0, { table = true } = {}) {
  const group = new THREE.Group(), M = MK.materials(), parts = [], links = [];
  if (table) group.add(buildTable(M));
  const data = data0 == null ? { parts: [], links: [] } : cleanMachine(data0);   // bez zapisu — pusty stół
  for (const q of data.parts) {
    if (!q || !Array.isArray(q.pos)) continue;
    const p = makePart(q.type, q.params, q.n); if (!p) continue;
    p.rot = q.rot || 0; p.pivot.rotation.y = p.rot * Math.PI / 2; p.pivot.position.fromArray(q.pos); group.add(p.pivot); parts.push(p);
  }
  group.updateMatrixWorld(true);
  for (const q of (data && data.links) || []) {
    const a = parts.find((p) => p.n === q.a), b = parts.find((p) => p.n === q.b); if (!a || !b) continue;
    const l = { a, b, kind: q.kind };
    if (q.up && q.dn) {
      // port musi istnieć w części (katalog); inaczej wąż bez przyłączy — pomijany
      const P = (r) => [parts.find((p) => p.n === r[0]), r[1]], has = ([pt, k]) => pt && pt.b && pt.b.ports && Object.hasOwn(pt.b.ports, k);
      l.up = P(q.up); l.dn = P(q.dn);
      if (!has(l.up) || !has(l.dn)) { console.warn(`machine: hose ${q.a}–${q.b} names a port the part does not have`); continue; }
    }
    links.push(l);
    const v = linkVisual(l); if (v.visual) { l.visual = v.visual; l.rod = v.rod; l.phaseK = v.phaseK; group.add(v.visual); }
  }
  for (const l of links) poseCrank(l);
  // kable i węże: te same układy co w Warsztacie (po blacie, od dławika do dławika, wąż od przyłącza do przyłącza);
  // obwód, przepływ i strumień z dyszy — zachowania (js/behaviors/land/mech/workshop/), gdy maszyna działa
  layLinks(parts, links, { group, TOP: WS.TOP });
  group.traverse((o) => { if (o.isMesh && !(o.material && o.material.transparent)) { o.castShadow = true; o.receiveShadow = true; } });
  return { group, parts, links };
}
