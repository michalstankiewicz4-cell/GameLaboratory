// Warsztat — kable i węże między częściami na stole (sam wygląd; obwód i przepływ liczą zachowania
// js/behaviors/land/mech/workshop/electric.js i fluid.js). Wspólne dla Warsztatu laboratorium mechaniki i maszyny w scenie.
//   ELEC_KINDS, FLUID_KINDS        rodzaje połączeń: kable 'ctl' (sterowanie), 'pwr' (zasilanie), 'mot' (silnik); wąż 'hose',
//                                  dysza nad wiadrem 'pour'
//   elOf(pt)                       rola elektryczna części (pompa blokowa ma własny silnik — jak silnik)
//   specOf(l)                      kabel połączenia: żyły, przekrój, barwa, nazwa
//   layCable(l, { group, TOP })    kabel po blacie: od dławika do dławika, zejście na blat (ControlKit cable) — dodany do group
//   portWorld(pt, port)            przyłącze części w świecie: { p, n }
//   layHose(l, { group })          wąż przezroczysty od przyłącza do przyłącza (FluidKit clearHose) — dodany do group
//   fitPour(l, setPos)             dysza nad środkiem wiadra (przesunięcie stojaka dyszy)
//   layLinks(parts, links, { group, TOP })   wszystkie kable i węże maszyny (maszyna z zapisu, js/models/mech/workshop/parts.js)
import { disposeObject } from '../../../render/dispose.js';
import * as THREE from '../../../../vendor/three/three.module.js';
import * as CK from '../controls.js';
import * as FK from '../fluid/index.js';

export const ELEC_KINDS = ['ctl', 'pwr', 'mot'];
export const FLUID_KINDS = ['hose', 'pour'];
export const HOSE_DI = 0.012;   // średnica wewnętrzna węża (12 × 3)

export const elOf = (pt) => (pt.def.role === 'motor' || pt.b.el === 'pump' ? 'motor' : pt.b.el);   // pompa blokowa ma własny silnik — zasilana jak silnik
const SPEC = {
  ctl: { cores: 3, mm2: 1, color: 'grey', name: 'przewód sterowniczy 3 × 1 mm²' },
  pwr: { cores: 5, mm2: 2.5, color: 'black', name: 'przewód zasilający 5G2,5' },
  motV: { cores: 4, mm2: 1.5, color: 'orange', name: 'przewód silnikowy 4G1,5 (ekranowany)' },
  motD: { cores: 4, mm2: 2.5, color: 'black', name: 'przewód silnikowy 4G2,5' },
};
export const specOf = (l) => SPEC[l.kind === 'mot' ? ([l.a, l.b].some((p) => elOf(p) === 'vfd') ? 'motV' : 'motD') : l.kind];

// kabel po blacie: dławik na ściance urządzenia zwróconej do drugiego, zejście na blat, środek leży na blacie
function cablePort(pt, toward, TOP) {
  if (pt.def.role === 'motor' && !pt.b.portAt) {   // silnik: dławik skrzynki zaciskowej (bok skrzynki, jak w Fizyce), wymiary skalowane wzrostem osi
    const m = pt.b.group.children[0], k = m.userData.H / 0.09; m.updateWorldMatrix(true, false);
    return { p: m.localToWorld(new THREE.Vector3(-0.15 * k, m.userData.H + 0.11 * k, 0.052 * k)), n: new THREE.Vector3(0, 0, 1).applyQuaternion(pt.pivot.quaternion), out: 0.16 * k };   // zejście na blat za łapami silnika
  }
  const b = new THREE.Box3().setFromObject(pt.pivot), C = b.getCenter(new THREE.Vector3()), d = toward.clone().sub(C);
  const n = Math.abs(d.x) > Math.abs(d.z) ? new THREE.Vector3(Math.sign(d.x) || 1, 0, 0) : new THREE.Vector3(0, 0, Math.sign(d.z) || 1);
  const p = new THREE.Vector3(n.x ? (n.x > 0 ? b.max.x : b.min.x) + n.x * 0.002 : C.x, Math.min(b.max.y - 0.01, TOP + 0.03), n.z ? (n.z > 0 ? b.max.z : b.min.z) + n.z * 0.002 : C.z);
  return { p, n, out: 0.05 };
}
// kabel, wąż albo inny obrys połączenia schodzi ze stołu: geometria i jego własne materiały (userData.own); wspólne zostają
export function dropVisual(g) {
  if (!g) return;
  g.removeFromParent(); disposeObject(g, { materials: false });
  for (const r of g.userData.own || []) r.dispose();
}
export function layCable(l, { group, TOP }) {
  const s = specOf(l), Ca = new THREE.Box3().setFromObject(l.a.pivot).getCenter(new THREE.Vector3()), Cb = new THREE.Box3().setFromObject(l.b.pivot).getCenter(new THREE.Vector3());
  const A = cablePort(l.a, Cb, TOP), B = cablePort(l.b, Ca, TOP), D0 = 0.012, a1 = A.p.clone().addScaledVector(A.n, A.out), b1 = B.p.clone().addScaledVector(B.n, B.out);
  a1.y = b1.y = TOP + D0 / 2; const mid = a1.clone().lerp(b1, 0.5);
  const pts = [A.p, A.p.clone().addScaledVector(A.n, A.out * 0.6).setY(A.p.y * 0.4 + a1.y * 0.6), a1, mid, b1, B.p.clone().addScaledVector(B.n, B.out * 0.6).setY(B.p.y * 0.4 + b1.y * 0.6), B.p];
  const g = CK.cable({ points: pts, cores: s.cores, mm2: s.mm2, color: s.color, name: s.name }); group.add(g); l.visual = g; return g;
}

export const portWorld = (pt, k) => { const q = pt.b.ports[k]; pt.b.group.updateWorldMatrix(true, false); return { p: pt.b.group.localToWorld(q.p.clone()), n: q.n.clone().transformDirection(pt.b.group.matrixWorld) }; };
// wąż od przyłącza do przyłącza (długość z łuku)
export function layHose(l, { group }) {
  const A = portWorld(l.up[0], l.up[1]), B = portWorld(l.dn[0], l.dn[1]);
  const h = FK.clearHose({ a: A.p, da: A.n, b: B.p, db: B.n.clone().negate(), di: HOSE_DI, wall: 0.003, fluid: 'water', reach: Math.max(0.08, A.p.distanceTo(B.p) * 0.45) });
  group.add(h); l.visual = h; return h;
}
// dysza nad wiadrem — przesunięcie stojaka dyszy nad środek wiadra
export function fitPour(l, setPos) {
  const bk = l.a, nz = l.b; bk.pivot.updateWorldMatrix(true, true); nz.pivot.updateWorldMatrix(true, true);
  const C = new THREE.Vector3(); bk.b.group.getWorldPosition(C); const tip = nz.b.group.localToWorld(nz.b.tip.clone());
  setPos(nz, nz.pivot.position.clone().add(new THREE.Vector3(C.x - tip.x, 0, C.z - tip.z)));
}

// wszystkie kable i węże maszyny (te same układy co w Warsztacie)
export function layLinks(parts, links, { group, TOP }) {
  for (const l of links) {
    if (ELEC_KINDS.includes(l.kind)) layCable(l, { group, TOP });
    else if (l.kind === 'hose' && l.up && l.dn) layHose(l, { group });
  }
}
