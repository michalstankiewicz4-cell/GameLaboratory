// Stanowisko chemiczne w scenie (prefabrykat chem/setup, zasób „chemistry” z laboratorium chemicznego) i wspólna budowa
// naczyń dla laboratorium (labs/chemistry.html) i sceny:
//   vesselShell(gid, { reagent, T })  szkło ChemKit z obrazem cieczy; odczynnik z półki: korek i etykieta
//   newMixture(g)                      zawartość naczynia (js/behaviors/land/chem/chem.js) dla danego szkła
//   restoreMix(mix, q)                 zawartość z zapisu laboratorium (strefy, warstwy organiczne, temperatura, sumy)
//   cleanBench(D) → zapis | null       zapis stanowiska sprawdzony przed odtworzeniem (localStorage, zasób, scena): znane
//                                      szkło, położenia z trzech liczb, ilości skończone i nieujemne, gatunki i ciała
//                                      stałe z listy chemii, odnośniki — liczby całkowite (zła pozycja — pominięta);
//                                      także warstwy organiczne, szkiełko, kawałki metali, statywy na probówki
//   restingLook(v)                     obraz cieczy w spoczynku (równowaga jednym krótkim krokiem, barwa z pochłaniania,
//                                      osad, zawiesina) — raz
//   shelfReagents(bench)               butelki (dolna półka) i wkraplacze (górna) kategoriami: [[szkło, odczynnik, położenie]]
//                                      (słoiki z ciałami stałymi i pierwiastki stoją w laboratorium w szafie)
//   buildChemSetup(D)                  całe stanowisko z zapisu laboratorium (snapshot: naczynia z zawartością, statywy
//                                      z łapami, termometry, korki z rurkami, chłodnice, mieszadła; stół z półkami i palnik)
//                                      jako model — stoi; reakcje, grzanie i przelewanie zostają w laboratorium
// Stół bez pomieszczenia (createBench({ room: false })): w scenie stoi na gruncie, punkt obiektu pod środkiem stołu.
import * as THREE from '../../vendor/three/three.module.js';
import { glassware, stopper, labelTex, label, GLASS } from '../models/chem/glassware.js';
import { createBurner, hose } from '../models/chem/burner.js';
import { createBench } from '../models/chem/bench.js';
import { stirrer as makeStirrer } from '../models/chem/instruments.js';
import { corkRing, buildDistill, filterPaper } from '../models/chem/distill.js';
import { createVesselVisual } from '../render/chem/vessel-liquid.js';
import { Mixture, REAGENTS, SOLIDS, SPECIES, ORG, REAGENT_CATS, reagentCat } from '../behaviors/land/chem/chem.js';
import { METALS } from '../behaviors/land/chem/metals.js';
import { ATTACH } from '../models/chem/stand.js';
import { createRigs } from '../behaviors/land/chem/rigs.js';

const UP = new THREE.Vector3(0, 1, 0);
const pageLang = () => (typeof window !== 'undefined' && window.LabMenu && window.LabMenu.LANG) || (typeof document !== 'undefined' && document.documentElement.lang) || 'en';
const defaultT = (pl, en) => (pageLang() === 'pl' ? pl : en);
// palnik na blacie (x, z względem środka stołu)
export const BURNER_AT = [0.62, 0.06];

// szkło z obrazem cieczy; odczynnik: butelka (korek szklany albo zakrętka i etykieta), wkraplacz, słoik
export function vesselShell(gid, { reagent = null, T = defaultT } = {}) {
  const R = reagent ? REAGENTS[reagent] : null;
  const amber = !!(R && R.amber), gkind = R ? (R.solid ? 'jar' : R.drops ? 'dropper' : 'bottle') : gid;
  const g = glassware(gkind, { amber: amber && gkind !== 'jar' }), group = new THREE.Group();
  group.add(g.group);
  const vis = createVesselVisual(g); g.group.add(vis.group);
  let cap = null;
  if (R) {
    if (gkind === 'bottle') { cap = stopper(g, R.plastic ? 'cap' : 'glass'); g.group.add(cap); g.group.add(label(g, labelTex({ title: T(R.name, R.nameEn), formula: R.f, sub: R.comp && Object.keys(R.comp).length ? 'cz.d.a. · 250 ml' : '250 ml', hazard: R.hazard, band: R.amber ? '#8a4b12' : '#2d5ea8' }), { y0: 0.02, h: 0.06, arc: 1.7 })); }
    else if (gkind === 'dropper') { cap = stopper(g, 'dropper'); g.group.add(cap); g.group.add(label(g, labelTex({ title: T(R.name, R.nameEn), formula: R.f, sub: '50 ml', band: '#6b4fa8' }), { y0: 0.012, h: 0.035, arc: 1.8 })); }
    else { cap = stopper(g, 'cap'); cap.children[0].scale.set(1.05, 0.7, 1.05); g.group.add(cap); g.group.add(label(g, labelTex({ title: T(R.name, R.nameEn), formula: R.f, sub: R.solid === 'Mg' ? '25 g' : '500 g', band: '#3b7d4a' }), { y0: 0.015, h: 0.045, arc: 1.6 })); }
  }
  return { g, gkind, R, group, vis, cap };
}
export const newMixture = (g) => new Mixture({ glassKg: g.glassKg, area: Math.PI * (g.def.D / 2) * (g.def.D / 2) + Math.PI * g.def.D * g.def.H, path: (g.def.D - 2 * g.def.t) * 100 });
// sprawdzanie zapisu: ilości (mol, ml, kg) skończone i ≥ 0, słowniki tylko ze znanymi kluczami, położenie — trzy liczby
const amt = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? v : d);
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
const ref = (v) => (Number.isInteger(v) && v >= 0 ? v : -1);
const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : null);
const amounts = (o, known) => { const out = {}; if (obj(o)) for (const [k, v] of Object.entries(o)) if (Object.hasOwn(known, k) && Number.isFinite(v) && v > 0) out[k] = v; return out; };
const vec3 = (a) => (Array.isArray(a) && a.length === 3 && a.every(Number.isFinite) ? a.slice() : null);
const list = (a, max) => (Array.isArray(a) ? a.slice(0, max) : []);
const GASES = { O2: 1, H2: 1, CO2: 1, SO2: 1, Cl2: 1 }, TOTALS = { CO2: 1, O2: 1, H2: 1, vapor: 1 }, COND = ['distill', 'reflux', 'column'];
// kawałek metalu z zapisu: znany pierwiastek, masa > 0, liczby skończone i w zakresie; reszta pól — z restorePiece
const PIECE = { m: [0, 10], mi: [0, 10], T: [-273.15, 5000], liq: [0, 1], ox: [0, Infinity], x: [-1, 1], z: [-1, 1], coat: [0, 1] };
function cleanPiece(p) {
  if (!obj(p) || typeof p.sym !== 'string' || !Object.hasOwn(METALS, p.sym) || !(Number.isFinite(p.m) && p.m > 0 && p.m <= 10)) return null;
  const o = { sym: p.sym };
  for (const [k, [lo, hi]] of Object.entries(PIECE)) if (Number.isFinite(p[k])) o[k] = Math.max(lo, Math.min(hi, p[k]));
  if (typeof p.nuc === 'boolean') o.nuc = p.nuc;
  if (p.form === 'ribbon') o.form = 'ribbon';
  const am = amounts(p.am, METALS), tree = amounts(p.tree, SOLIDS);
  if (Object.keys(am).length) o.am = am;
  if (Object.keys(tree).length) o.tree = tree;
  if (p.treeK === 'needle' || p.treeK === 'plate') o.treeK = p.treeK;
  if (typeof p.coatCol === 'string' && Object.hasOwn(SOLIDS, p.coatCol)) o.coatCol = p.coatCol;
  return o;
}
const ORG_N = { ...SPECIES, ...ORG };   // warstwa organiczna: rozpuszczalniki i rozpuszczone (jod)
// najwyżej tyle sprzętu mieści zapis (laboratorium nie dokłada więcej i nie zapisuje ponad to); do tego 64 strefy w naczyniu
export const BENCH_MAX = { vessels: 64, stands: 32, holders: 8, thermos: 32, stirrers: 32, racks: 16 };
const HOLD_H = [0.03, 0.58];   // wysokość uchwytu na pręcie statywu (m), jak suwak laboratorium
export const benchCount = (D) => (D ? { vessels: list(D.v, Infinity).filter(Boolean).length, stands: list(D.st, Infinity).length, holders: list(D.st, Infinity).reduce((a, s) => a + list(s && s.atts, Infinity).length, 0), thermos: list(D.th, Infinity).length, stirrers: list(D.stir, Infinity).length, racks: list(D.racks, Infinity).length } : null);
// ile sprzętu z zapisu przepadnie przy wczytaniu (zły wpis albo ponad limit)
export function benchLost(D, clean = cleanBench(D)) { const a = benchCount(D), b = benchCount(clean); return a && b ? Object.keys(a).reduce((s, k) => s + a[k] - b[k], 0) : 0; }
export function cleanBench(D) {
  if (!obj(D) || !Array.isArray(D.v)) return null;
  const v = list(D.v, BENCH_MAX.vessels).map((q) => {
    if (!obj(q) || typeof q.gid !== 'string' || !Object.hasOwn(GLASS, q.gid) || !vec3(q.pos)) return null;
    const st = obj(q.stopper), cond = obj(q.cond), head = obj(q.head);
    return {
      gid: q.gid, pos: vec3(q.pos), onBurner: q.onBurner === true, T: Number.isFinite(q.T) && q.T > -273.15 ? q.T : 20,
      zones: list(q.zones, 64).filter(obj).map((z) => ({ V: amt(z.V), n: amounts(z.n, SPECIES), s: amounts(z.s, SOLIDS), sed: amounts(z.sed, SOLIDS) })),
      total: Object.fromEntries(Object.keys(TOTALS).map((k) => [k, amt(obj(q.total) ? q.total[k] : 0)])), mgN0: amt(q.mgN0), foamV: amt(q.foamV),
      stopper: st && typeof st.kind === 'string' ? { kind: st.kind, to: ref(st.to), n: amt(st.n) } : null,
      open: q.open === true ? 1 : Number.isFinite(q.open) ? Math.max(0, Math.min(1, q.open)) : 0,
      cake: obj(q.cake) ? amounts(q.cake, SOLIDS) : null, onV: ref(q.onV),
      cond: cond && COND.includes(cond.mode) ? { mode: cond.mode, to: ref(cond.to), water: cond.water !== false } : null,
      head: head ? Object.fromEntries(Object.keys(GASES).map((k) => [k, Math.max(0, Math.min(1, amt(head[k])))])) : null,
      cover: q.cover === true,
      orgs: [...list(q.orgs, 8), ...(obj(q.org) ? [q.org] : [])].filter(obj).map((b) => ({ V: amt(b.V), n: amounts(b.n, ORG_N) })).filter((b) => b.V > 0),
      metals: list(q.metals, 64).map(cleanPiece).filter(Boolean), ash: amounts(q.ash, METALS), hgVap: amt(q.hgVap),
    };
  });
  return {
    v,
    st: list(D.st, BENCH_MAX.stands).filter((s0) => obj(s0) && vec3(s0.pos)).map((s0) => ({ pos: vec3(s0.pos), yaw: num(s0.yaw),
      atts: list(s0.atts, Infinity).filter((a) => obj(a) && typeof a.kind === 'string' && Object.hasOwn(ATTACH, a.kind)).slice(0, BENCH_MAX.holders).map((a) => ({ kind: a.kind, h: Number.isFinite(a.h) ? Math.max(HOLD_H[0], Math.min(HOLD_H[1], a.h)) : 0.3, yaw: num(a.yaw), holds: ref(a.holds) })) })),
    th: list(D.th, BENCH_MAX.thermos).filter((t) => obj(t) && vec3(t.pos)).map((t) => ({ pos: vec3(t.pos), T: Number.isFinite(t.T) && t.T > -273.15 ? t.T : 20, in: ref(t.in) })),
    stir: list(D.stir, BENCH_MAX.stirrers).filter((m) => obj(m) && vec3(m.pos)).map((m) => ({ pos: vec3(m.pos), speed: Math.min(1, amt(m.speed)), heat: Math.min(1, amt(m.heat)) })),
    racks: list(D.racks, BENCH_MAX.racks).filter((r) => obj(r) && vec3(r.pos)).map((r) => ({ pos: vec3(r.pos),
      tubes: list(r.tubes, 64).filter((t) => Array.isArray(t) && Number.isInteger(t[0]) && t[0] >= 0 && t[0] < 64 && ref(t[1]) >= 0).map((t) => [t[0], t[1]]) })),
    burner: D.burner === true, demo: typeof D.demo === 'string' ? D.demo : '',
  };
}
// zawartość z zapisu laboratorium (snapshot.v[i], po cleanBench)
export function restoreMix(mix, q) {
  mix.T = Number.isFinite(q.T) ? q.T : 20;
  mix.zones = (q.zones || []).map((z) => ({ V: amt(z.V), n: amounts(z.n, SPECIES), s: amounts(z.s, SOLIDS), sed: amounts(z.sed, SOLIDS), h: 1e-7, oh: 1e-7, pH: 7, a0: 0, a2: 0, hac: 0 }));
  if (!mix.zones.length) mix.empty();
  for (const k of Object.keys(TOTALS)) mix.total[k] = amt(obj(q.total) ? q.total[k] : 0); mix.mgN0 = amt(q.mgN0);
  mix.orgs = (q.orgs || []).map((b) => ({ V: b.V, n: { ...b.n } })); if (mix.orgs.length) mix.normalize();
}
// ciała stałe w naczyniu do obrazu cieczy (zawiesina i osad)
export function solidsOf(mix) {
  const rep = mix.totals();
  return Object.keys({ ...rep.s, ...rep.sed }).map((k) => { const s = SOLIDS[k]; return { k, susp: rep.s[k] || 0, sedVol: (rep.sed[k] || 0) * s.M / 1000 / s.rho, g: ((rep.s[k] || 0) + (rep.sed[k] || 0)) * s.M, col: s.col, gel: s.gel, glitter: s.glitter, settle: s.settle, metal: s.metal }; });
}
// obraz cieczy w spoczynku: lustro poziome, barwa i zawiesina z zawartości, bez bąbli i piany
export function restingLook(v) {
  if (v.mix.V > 0) v.mix.step(1e-3, { heatW: 0, stir: 0 });   // równowaga (pH, jony) jak po pierwszej klatce laboratorium — zapis jej nie trzyma
  const V = v.mix.V, lk = v.mix.look(v.mix.main);
  return v.vis.update(0, { V: V / 1000, up: UP, look: { A: lk, B: null, frac: 0, age: 1e6 }, solids: solidsOf(v.mix), gasRate: 0, boil: false, hot: 0, foamV: 0, foamCol: [1, 1, 1], stir: 0, vortex: 0, bubbleSrc: null });
}
// odczynniki na półkach kategoriami (REAGENT_CATS), od lewej, odstęp z szerokości naczyń: butelki (dolna), wkraplacze (górna)
export function shelfReagents(bench) {
  const out = [], keys = Object.keys(REAGENTS), byCat = (ks) => REAGENT_CATS.flatMap(([c]) => ks.filter((k) => reagentCat(k) === c));
  const W = bench.size[0] / 2 - 0.06, row = (gid, ks, y) => {
    const D = GLASS[gid].D, gap = Math.min(0.04, Math.max(0.006, (2 * W - D * ks.length) / Math.max(1, ks.length - 1))); let x = -W;
    for (const k of ks) { out.push([gid, k, new THREE.Vector3(x + D / 2, y, bench.shelfZ)]); x += D + gap; }
  };
  row('bottle', byCat(keys.filter((k) => !REAGENTS[k].solid && !REAGENTS[k].drops)), bench.shelves[0]);
  row('dropper', byCat(keys.filter((k) => !REAGENTS[k].solid && REAGENTS[k].drops)), bench.shelves[1]);
  return out;
}
// odczynnik na półce: pełna butelka (0,2 l), wkraplacz (0,04 l); stały — bez cieczy
export function refillMix(mix, reagent) {
  const R = REAGENTS[reagent]; if (!R) return; mix.empty();
  if (!R.solid) mix.add(reagent, R.drops ? 0.04 : 0.2);
}

// stanowisko z zapisu laboratorium jako model (bez zapisu — sam stół z półkami i palnikiem)
export function buildChemSetup(D, { T = defaultT } = {}) {
  const group = new THREE.Group(), bench = createBench({ room: false }), TOP = bench.top;
  group.add(bench.group);
  const burner = createBurner(), BP = new THREE.Vector3(BURNER_AT[0], TOP, BURNER_AT[1]);
  burner.group.position.copy(BP); group.add(burner.group, hose(BP.clone().add(burner.nozzle), bench.tap));
  burner.update(0, { gas: 0, air: 0.8, salt: null, saltK: 0, covered: false });   // zgaszony (jak w laboratorium po otwarciu)
  const vessels = []; let nextId = 1;
  const byId = (id) => vessels.find((v) => v.id === id);
  const rigs = createRigs({ scene: group, TOP, vessels, byId, falling: { add() {} }, status() {}, T });
  const vessel = (gid, pos, reagent = null) => {
    const sh = vesselShell(gid, { reagent, T }), v = { id: nextId++, ...sh, gid: sh.gkind, reagent, mix: newMixture(sh.g), pos: pos.clone(), home: pos.clone(), quat: new THREE.Quaternion(), heldBy: null };
    sh.group.position.copy(pos); group.add(sh.group); vessels.push(v); return v;
  };
  for (const [gid, reagent, pos] of shelfReagents(bench)) { const v = vessel(gid, pos, reagent); refillMix(v.mix, reagent); }
  const data = cleanBench(D) || { v: [], st: [], th: [], stir: [] }, V = [];
  for (const q of data.v) {
    if (!q || !GLASS[q.gid] || !Array.isArray(q.pos)) { V.push(null); continue; }
    const v = vessel(q.gid, new THREE.Vector3(...q.pos)); restoreMix(v.mix, q); V.push(v);
    if (v.gid === 'burette') rigs.makeBurette(v);
    if (v.gid === 'rbf250') { v.cork = corkRing(); v.g.group.add(v.cork); }
    if (v.gid === 'funnel') { const pf = filterPaper(0.0455, 0.0755); pf.position.y = v.g.y0 + 0.077; v.g.group.add(pf); }
  }
  data.v.forEach((q, i) => { const v = V[i]; if (v && q.stopper) rigs.setStopper(v, q.stopper.kind, q.stopper.to >= 0 && V[q.stopper.to] ? V[q.stopper.to].id : null); });
  for (const s0 of data.st || []) {
    if (!Array.isArray(s0.pos)) continue;
    const st = rigs.addStand(new THREE.Vector3(...s0.pos), s0.yaw || 0);
    for (const a0 of s0.atts || []) { const a = rigs.addAtt(st, a0.kind, { h: a0.h, yaw: a0.yaw }); if (a0.holds >= 0 && V[a0.holds]) rigs.hold(st, a, V[a0.holds]); }
  }
  for (const t0 of data.th || []) { if (!Array.isArray(t0.pos)) continue; const th = rigs.addThermo(new THREE.Vector3(...t0.pos)); th.T = +t0.T || 20; if (t0.in >= 0 && V[t0.in]) rigs.insert(th, V[t0.in]); th.set(th.T); }
  for (const m0 of data.stir || []) { if (!Array.isArray(m0.pos)) continue; const o = makeStirrer(); o.group.position.copy(new THREE.Vector3(...m0.pos).setY(TOP)); group.add(o.group); }
  // naczynia na miejscach (trzymane w łapach — tam, gdzie je ustawił statyw), korek kolby tylko na blacie
  for (const v of vessels) { v.group.position.copy(v.pos); if (v.cork) v.cork.visible = !v.heldBy && Math.abs(v.pos.y - TOP) < 0.002; }
  for (const st of rigs.stands) rigs.place(st);
  // chłodnice (destylacja, chłodnica zwrotna): nasadka na szyjce, kierunek do odbieralnika
  data.v.forEach((q, i) => {
    const v = V[i]; if (!v || !q.cond || !q.cond.mode) return;
    const dst = q.cond.to >= 0 ? V[q.cond.to] : null, neck = new THREE.Vector3(0, v.g.rim.y, 0).add(v.pos);
    const dir = dst ? new THREE.Vector3(dst.pos.x - neck.x, 0, dst.pos.z - neck.z) : new THREE.Vector3(1, 0, 0.3); if (dir.lengthSq() < 1e-6) dir.set(1, 0, 0);
    group.add(buildDistill({ neck, dir: dir.normalize(), mode: q.cond.mode, water: q.cond.water !== false }).group);
  });
  for (const v of vessels) { if (v.stopper && v.stopper.kind === 'tube') rigs.updateTube(v); restingLook(v); }
  group.traverse((o) => { if (o.isMesh && !(o.material && o.material.transparent)) { o.castShadow = true; o.receiveShadow = true; } });
  return { group, bench, top: TOP, vessels: vessels.length };
}
