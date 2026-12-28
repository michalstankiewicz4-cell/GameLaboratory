// Laboratorium chemiczne. Stół laboratoryjny z szkłem (ChemKit: zlewki, kolby, menzurka), odczynniki na półkach
// (butelki z etykietami, wkraplacze, słoiki), palnik Bunsena z trójnogiem i siatką.
// - Naczynie ma zawartość (chem.js: jony w molach, pH z bilansu ładunków, osady, reakcje, ciepło) i jej obraz
//   (render/chem/liquid.js: ciecz z załamaniem i barwą z pochłaniania, smugi świeżo wlanego roztworu, bąble, zawiesina,
//   osad, piana); piana ponad pojemność wypływa z szyjki (effects.js), gorąca ciecz paruje.
// - Przelewanie: naczynie unosi się nad cel, obraca wokół dzióbka i przechyla, aż ciecz sięgnie krawędzi; wydatek
//   z przelewu przez krawędź Q = Cd·⅔·b·√(2g)·h^1,5 (h — wysokość cieczy nad dzióbkiem), struga po torze balistycznym
//   (LiquidKit) trafia w otwór celu. Butelki z półki przelewają tak samo, wkraplacz daje krople po 0,05 ml, słoik
//   z sodą sypie proszek, wstążka magnezu wpada do naczynia.
// - Palnik: gaz i powietrze (płomień niebieski albo świecący), moc grzania naczynia na siatce, próba płomieniowa.
// - Pokazy: pasta do zębów dla słonia (scena startowa), wulkan, złoty deszcz, wodorotlenek miedzi, krew z żelaza,
//   miareczkowanie z fenoloftaleiną, magnez w kwasie, chlorek srebra, tęcza wskaźnika uniwersalnego.
// - Pierwiastki (okno Pierwiastki): lit, sód i potas w słoikach pod olejem parafinowym, gal w słoiku, rtęć
//   w grubościennej butelce; przekładanie pęsetą (kawałki) albo pipetą Pasteura (ciekła rtęć, stopiony gal) do probówek
//   i innych naczyń, także z naczynia do naczynia; zachowanie z metals.js (reakcje z wodą i etanolem, topnienie,
//   pływanie, zapłon, spalanie, parowanie rtęci, przechłodzony gal), obraz z render/chem/metal-pieces.js.
// Części (ten folder), tworzone w kolejności tego pliku i połączone kontekstem C (context.js):
//   furniture.js       meble: dygestorium i powietrze w pracowni, szafa na odczynniki, szafki, statywy na probówki
//   pouring.js         ruch naczyń: lot, przelewanie strugą, krople, sypanie, palnik, mieszanie, łyżeczka
//   metal-transfer.js  przekładanie metali pęsetą i pipetą, kawałki w naczyniach (krok i obraz)
//   input.js           wskazywanie i przeciąganie myszą, klawisze, kamera
//   windows.js         okna: Sprzęt, statywy, Naczynie, mieszadło, palnik, próba płomieniowa, termostat
//   demos.js           pokazy (scenariusze doświadczeń krok po kroku)
//   bench-save.js      zapis stołu, czyszczenie, warunki pracowni, stanowisko pod nazwą, zaznaczenie
//   elements.js        tablica pierwiastków i okno Pierwiastki
//   apparatus.js       lejek z sączkiem, chłodnica, gaz nad cieczą i skraplanie, szkiełko, łuczywko
//   fire.js            płonąca ciecz i wyrzut cieczy spod gorącej warstwy organicznej
//   electrochem.js     elektrochemia: ogniwo i elektroliza
//   thermal-uv.js      kamera termowizyjna i lampa UV
//   api.js             ChemApi — dla AI i testów
//   scope.js, scope-field.js  mikroskop (osobny moduł, createScope)
// Tu: ustawienia i zapis ustawień, scena i stół, palnik, naczynia i półki, symulacja, cienie, pętla, start.
// Dla AI i testów: ChemApi (api.js).
import * as THREE from '../../../vendor/three/three.module.js';
import { createLabStage as createStage } from '../shared/lab-stage.js';
import { tickLiquids } from '../../render/fluid/liquid.js';
import { stopper, label, labelTex, GLASS, isGlassMat } from '../../models/chem/glassware.js';
import { createBurner, hose } from '../../models/chem/burner.js';
import { createBench } from '../../models/chem/bench.js';
import { createScope } from './scope.js';
import { fluoOf } from '../../behaviors/land/chem/fluo.js';
import { ENV } from '../../behaviors/land/chem/env.js';
import { createFoam, createSteam, createFalling } from '../../render/chem/effects.js';
import { SOLIDS, Mixture, REAGENTS, REAGENT_CATS, reagentCat, gasVolume, bubble, ORG, VOLATILE } from '../../behaviors/land/chem/chem.js';
import { METALS, SHELF } from '../../behaviors/land/chem/metals.js';
import { jarContents, createMetalVisual } from '../../render/chem/metal-pieces.js';
import { createSparks } from '../../render/chem/sparks.js';
import { loadState } from '../shared/saved.js';
import { createRigs } from '../../behaviors/land/chem/rigs.js';
import { BURNER_AT, vesselShell, newMixture, refillMix, shelfReagents, solidsOf, BENCH_MAX } from '../../scene/chemistry.js';
import { disposeObject } from '../../render/dispose.js';
import { spatula as makeSpatula, tweezers as makeTweezers, pasteur as makePasteur, stirrer as makeStirrer, STIRRER, stirBar } from '../../models/chem/instruments.js';
import { corkRing, filterPaper } from '../../models/chem/distill.js';
import { translateDom, T, num } from '../building-materials/lang.js';
import { share } from './context.js';
import { createFurniture } from './furniture.js';
import { createPouring } from './pouring.js';
import { createMetalTransfer } from './metal-transfer.js';
import { createInput } from './input.js';
import { createWindows } from './windows.js';
import { createDemos } from './demos.js';
import { createBenchSave } from './bench-save.js';
import { createElements } from './elements.js';
import { createApparatus } from './apparatus.js';
import { createFire } from './fire.js';
import { createElectrochem } from './electrochem.js';
import { createThermalUv } from './thermal-uv.js';
import { createApi } from './api.js';

const C = {};   // kontekst laboratorium: części widzą nawzajem swoje nazwy (context.js)
share(C, { $: () => $, BURNER_POS: () => BURNER_POS, KEY: () => KEY, PIP_REST: () => PIP_REST, PLAY: () => PLAY,
    S: () => S, SPAT_REST: () => SPAT_REST, TOP: () => TOP, TRIPOD: () => TRIPOD, TWZ_REST: () => TWZ_REST,
    UP: () => UP, addGlass: () => addGlass, addStirrer: () => addStirrer, bench: () => bench, burner: () => burner,
    burnerOn: () => burnerOn, byId: () => byId, camera: () => camera, dropGlass: () => dropGlass, el: () => el, falling: () => falling,
    flameSalt: () => flameSalt, flameTest: () => flameTest, foam: () => foam, freeSpot: () => freeSpot,
    glassOf: () => glassOf, heldMat: () => heldMat, heldPiece: () => heldPiece, hooks: () => hooks, lit: () => lit,
    makeVessel: () => makeVessel, metalJar: () => metalJar, onStirrer: () => onStirrer, pip: () => pip,
    qLie: () => qLie, qWork: () => qWork, radiusOf: () => radiusOf, refill: () => refill,
    removeStirrer: () => removeStirrer, removeVessel: () => removeVessel, rigs: () => rigs, ring: () => ring,
    save: () => save, scene: () => scene, scope: () => scope, selStand: () => selStand, selected: () => selected,
    shadow: () => shadow, shelfV: () => shelfV, simStep: () => simStep, simT: () => simT, spat: () => spat,
    spatAnim: () => spatAnim, sprinkleFilings: () => sprinkleFilings, stage: () => stage, status: () => status,
    steam: () => steam, stirrers: () => stirrers, thermoCut: () => thermoCut, toolAnim: () => toolAnim, twz: () => twz,
    vessels: () => vessels, world: () => world },
  { burnerOn: (v) => { burnerOn = v; }, flameSalt: (v) => { flameSalt = v; }, flameTest: (v) => { flameTest = v; },
    scope: (v) => { scope = v; }, selStand: (v) => { selStand = v; }, selected: (v) => { selected = v; },
    simT: (v) => { simT = v; }, spatAnim: (v) => { spatAnim = v; }, thermoCut: (v) => { thermoCut = v; },
    toolAnim: (v) => { toolAnim = v; } });
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
// tryb gry (labs/chem-play.html): sama scena z nakładką (play.js) zamiast okien; osobny zapis stołu i ustawień
const PLAY = document.body.classList.contains('chemPlay');
const hooks = {};   // play.js: placed(v) — nowe naczynie z szuflady trafia na stół jako duch za kursorem
const KEY = PLAY ? 'gameLab.chemistry.play.v1' : 'gameLab.chemistry.v1';
const S = loadState(KEY, { speed: 1, demo: 'elephant', gas: 0.7, air: 0.8, salt: 'NaCl', envT: 20, envP: 1, tsOn: false, tsT: 80 },
  { speed: [1, 5, 20, 60], demo: (v) => typeof v === 'string', gas: (v) => v >= 0 && v <= 1, air: (v) => v >= 0 && v <= 1, salt: (v) => typeof v === 'string', envT: (v) => v >= -50 && v <= 100, envP: (v) => v >= 0.05 && v <= 10, tsOn: (v) => typeof v === 'boolean', tsT: (v) => v >= 0 && v <= 500 });
// warunki w pracowni (temperatura powietrza, ciśnienie) — przed utworzeniem naczyń (nowe ciecze mają temperaturę pracowni)
ENV.T = S.envT; ENV.P = S.envP;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
const status = (t) => { $('status').textContent = t || ''; };
translateDom();

const stage = createStage($('view'), { far: 400, shadow: 2048, surface: 'none' });   // wnętrze: podłoga z modelu stołu (bench.js)
const { scene, camera } = stage;
stage.renderer.localClippingEnabled = true;   // warstwa heksanu nad wodą (liquid.js)
camera.near = 0.02; camera.updateProjectionMatrix();
const bench = createBench(); scene.add(bench.group);
const TOP = bench.top, UP = new THREE.Vector3(0, 1, 0);
// oprawy świetlówkowe nad stołem (ok. 4000 K): ciepłe światło wnętrza obok dziennego z okna
for (const x of [-0.8, 0.8]) { const l = new THREE.SpotLight(0xfff1de, 6, 4, 1.0, 0.8, 2); l.position.set(x, TOP + 1.5, 0.35); l.target.position.set(x * 0.6, TOP, 0.05); scene.add(l, l.target); }

/* ---------------- meble: dygestorium i powietrze w pracowni, szafa na odczynniki, szafki, statywy na probówki (furniture.js) ---------------- */
createFurniture(C);
const { CAB, CAB_X, CAB_Z, airStats, emit, hoodUI, stepAir } = C;

/* ---------------- palnik ---------------- */
const burner = createBurner(), BURNER_POS = new THREE.Vector3(BURNER_AT[0], TOP, BURNER_AT[1]);
burner.group.position.copy(BURNER_POS); scene.add(burner.group);
scene.add(hose(BURNER_POS.clone().add(burner.nozzle), bench.tap));
const TRIPOD = BURNER_POS.clone().setY(TOP + burner.tripodTop);
// iskry z opiłków żelaza: pole płomienia — w stożku gaz ok. 1500 °C (otwarte powietrze; świecący płomień chłodniejszy)
// i 2–3 m/s w górę, nad płomieniem słabnący pióropusz gorącego powietrza
const sparks = createSparks(scene);
function flameGas(p) {
  const on = lit(), lum = Math.max(0, 1 - S.air / 0.35), H = 0.06 + S.gas * 0.06 + lum * 0.07, R0 = 0.009 * (0.75 + S.gas * 0.35) * (1 + lum * 0.15);
  const y = p.y - (TOP + 0.1365), r = Math.hypot(p.x - BURNER_POS.x, p.z - BURNER_POS.z);
  if (!on || y < 0) return { T: ENV.T, vy: 0 };
  const Tf = 1500 - 500 * lum, inR = R0 * Math.sqrt(Math.max(0, 1 - y / H));
  if (y < H && r < inR) return { T: Tf, vy: 1.5 + S.gas * 1.5 };
  const yy = Math.max(0, y - H * 0.7), f = Math.exp(-yy / 0.06) * Math.exp(-((r / (R0 + yy * 0.25)) ** 2));
  return { T: ENV.T + (Tf - ENV.T) * 0.6 * f, vy: (1 + S.gas) * f };
}
function sprinkleFilings(grams = 0.3) {
  if (!burnerOn) { burnerOn = true; burnerUI(); }
  const lum = Math.max(0, 1 - S.air / 0.35), H = 0.06 + S.gas * 0.06 + lum * 0.07;
  sparks.sprinkle(new THREE.Vector3(BURNER_POS.x - 0.004, TOP + 0.1365 + H * 0.75, BURNER_POS.z), grams);
}
let burnerOn = false, flameTest = 0, flameSalt = null;
// termostat palnika: czujnik w naczyniu na palniku (termometr, jeśli włożony — inaczej temperatura cieczy); przy
// temperaturze docelowej zawór gazu się zamyka, 1 °C niżej palnik zapala się znowu (zapalarka) — burnerOn to zamiar
// użytkownika, lit() — czy płomień naprawdę się pali
let thermoCut = false;
let scope = null;   // mikroskop, szkiełko, pipeta (scope.js) — tworzony po scenie
const lit = () => burnerOn && !thermoCut;

/* ---------------- naczynia ---------------- */
const vessels = []; let nextId = 1, selected = null;
const world = new THREE.Group(); scene.add(world);
const foam = createFoam(), steam = createSteam(), falling = createFalling();
scene.add(foam.mesh, steam.points, falling.mesh);
const rigs = createRigs({ scene, TOP, vessels, byId: (id) => byId(id), falling, status, T });
let selStand = null;
// mieszadła magnetyczne z grzaniem i szpatułka (leży na blacie, gdy nie pracuje)
const stirrers = []; let nextM = 1;
function addStirrer(pos) { const o = makeStirrer(), m = { id: nextM++, pos: pos.clone().setY(TOP), obj: o, speed: 0, heat: 0, T: ENV.T }; o.group.position.copy(m.pos); o.group.traverse((x) => { if (x.isMesh) x.userData.stirId = m.id; }); scene.add(o.group); stirrers.push(m); stirUI(); return m; }
function removeStirrer(m) { scene.remove(m.obj.group); stirrers.splice(stirrers.indexOf(m), 1); stirUI(); }
const onStirrer = (v) => (v.anim || v.heldBy || v.reagent ? null : stirrers.find((m) => Math.hypot(v.pos.x - m.pos.x, v.pos.z - m.pos.z) < 0.03 && Math.abs(v.pos.y - (m.pos.y + STIRRER.top)) < 0.004) || null);
const SPAT_REST = new THREE.Vector3(-0.55, TOP + 0.0025, 0.33);
const spat = makeSpatula(); spat.position.copy(SPAT_REST); spat.rotation.set(0, 0.4, Math.PI / 2); scene.add(spat);
let spatAnim = null;
// pęseta i pipeta Pasteura (przekładanie metali) leżą na blacie obok szpatułki
const TWZ_REST = new THREE.Vector3(-0.47, TOP + 0.0035, 0.36), PIP_REST = new THREE.Vector3(-0.4, TOP + 0.0045, 0.36);
const qLie = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.35, Math.PI / 2)), qWork = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, 0.08));
const twz = makeTweezers(), pip = makePasteur();
twz.position.copy(TWZ_REST); twz.quaternion.copy(qLie); pip.position.copy(PIP_REST); pip.quaternion.copy(qLie); scene.add(twz, pip);
const heldMat = new THREE.MeshStandardMaterial({ color: 0xd0d0cc, metalness: 1, roughness: 0.15 }), heldPiece = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), heldMat); heldPiece.visible = false; heldPiece.userData.doctorOk = "clash"; scene.add(heldPiece);
let toolAnim = null;
const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb648, transparent: true, opacity: 0.85, depthWrite: false })); ring.visible = false; ring.renderOrder = 5; scene.add(ring);

function makeVessel(gid, { pos, reagent = null, name = null, metal = null } = {}) {
  if (metal) { reagent = 'metal:' + metal; const D = METALS[metal]; name = name || T(`${D.name[0].toUpperCase() + D.name.slice(1)} (${metal})`, `${D.nameEn} (${metal})`); }
  const sh = vesselShell(gid, { reagent: metal ? null : reagent, T }), { g, gkind, R } = sh;   // szkło, obraz cieczy, korek i etykieta odczynnika (js/scene/chemistry.js)
  const v = { id: nextId++, g, gid: gkind, reagent, name: name || (R ? T(R.name, R.nameEn) : T(g.def.name, g.def.nameEn)), mix: newMixture(g),
    group: sh.group, home: pos.clone(), pos: pos.clone(), quat: new THREE.Quaternion(), anim: null, foamV: 0, stir: 0, onBurner: false, ev: null, hist: [], rod: null, cap: sh.cap, vis: sh.vis };
  v.mix.Vmax = g.volMax * 1000;   // L — do wyrzutu cieczy
  if (R) refill(v);
  if (metal) {
    // słoik z metalem: zawartość (pod olejem, sztabka, rtęć), nakrętka i etykieta
    const D = METALS[metal]; v.metalJar = metal; v.stockG = D.stock; g.group.add(jarContents(g, metal));
    v.cap = stopper(g, 'cap'); v.cap.children[0].scale.set(1.05, 0.7, 1.05); g.group.add(v.cap);
    const sub = D.store === 'oil' ? T(`${D.stock} g · pod olejem parafinowym`, `${D.stock} g · under paraffin oil`) : `${D.stock} g`;
    // etykieta obrócona w bok — z przodu widać przez szkło zawartość
    const lb = label(g, labelTex({ title: T(D.name, D.nameEn), formula: metal, sub, hazard: D.alkali ? 'water' : metal === 'Hg' ? 'tox' : 'corr', band: '#5b5f66' }), D.store === 'vial' ? { y0: 0.006, h: 0.024, arc: 1.6 } : { y0: 0.008, h: 0.03, arc: 1.4 }); lb.rotation.y = 1.25; g.group.add(lb);
  }
  if (!reagent) { v.metals = []; v.ash = {}; v.mvis = createMetalVisual(g); g.group.add(v.mvis.group); }
  if (gkind === 'burette' || gkind === 'sep250') rigs.makeBurette(v);   // rozdzielacz ma taki sam kurek
  if (gkind === 'sep250') v.sep = true;
  if (gkind === 'rbf250') { v.cork = corkRing(); g.group.add(v.cork); }
  if (gkind === 'funnel') { const pf = filterPaper(0.0455, 0.0755); pf.position.y = g.y0 + 0.077; g.group.add(pf); v.cake = {}; v.cakeMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })); v.cakeMesh.position.y = g.y0 + 0.0775; v.cakeMesh.visible = false; g.group.add(v.cakeMesh); v.cakeH = -1; }
  if (!R && gkind !== 'burette' && gkind !== 'tube' && gkind !== 'cylinder') { v.bar = stirBar(); v.bar.visible = false; v.bar.position.y = g.y0 + 0.0032; g.group.add(v.bar); v.barA = 0; }
  v.group.traverse((o) => { if (o.isMesh) o.userData.vid = v.id; }); v.group.userData.vid = v.id;
  v.group.position.copy(pos); world.add(v.group); vessels.push(v);
  return v;
}
function refill(v) {
  const R = REAGENTS[v.reagent]; if (!R) return; v.calm = 0; refillMix(v.mix, v.reagent);
  if (R.solid) v.stock = R.solid === 'Mg' ? 25 : 500;
}
const glassOf = () => vessels.filter((v) => !v.reagent);
const byId = (id) => vessels.find((v) => v.id === id);
// model naczynia zdjęty ze stołu: geometrie i bufory instancji zwolnione (materiały są wspólne, poza sączkiem)
function dropGlass(v) { if (v.cakeMesh) v.cakeMesh.material.dispose(); world.remove(v.group); disposeObject(v.group, { materials: false }); vessels.splice(vessels.indexOf(v), 1); }
function removeVessel(v) { rigs.release(v); setCondenser(v, null); for (const o of vessels) { if (o.onV === v.id) o.onV = null; if (o.cond && o.cond.to === v.id) o.cond.to = null; } for (const th of rigs.thermos) if (th.in === v.id) rigs.lay(th); rigs.setStopper(v, null); for (const o of vessels) if (o.stopper && o.stopper.to === v.id) o.stopper.to = null; dropGlass(v); if (selected === v) select(null); vesselUI(); }

// półki: butelki (dolna), wkraplacze i słoiki (górna)
const shelfV = [];
{
  // butelki i wkraplacze na półkach stołu kategoriami (js/scene/chemistry.js — wspólne ze sceną)
  for (const [gid, reagent, pos] of shelfReagents(bench)) shelfV.push(makeVessel(gid, { reagent, pos }));
  const solidKeys = REAGENT_CATS.flatMap(([c]) => Object.keys(REAGENTS).filter((k) => REAGENTS[k].solid && reagentCat(k) === c));
  // szafa na odczynniki: ciała stałe (słoiki) i pierwiastki (litowce pod olejem, rtęć w grubościennej butelce)
  const cabRow = (items, y) => { const W2 = CAB.width / 2 - 0.05, D = items.map(([g]) => GLASS[g].D), gap = Math.max(0.004, (2 * W2 - D.reduce((a, d) => a + d, 0)) / Math.max(1, items.length - 1)); let x = CAB_X - W2; items.forEach(([g, o], i) => { const v = makeVessel(g, { ...o, pos: new THREE.Vector3(x + D[i] / 2, y, CAB_Z + 0.01) }); v.inCab = true; shelfV.push(v); x += D[i] + gap; }); };
  cabRow(solidKeys.map((k) => ['jar', { reagent: k }]), CAB.shelves[2]);
  cabRow(SHELF.map((sym) => [METALS[sym].store === 'vial' ? 'vial' : 'jarS', { metal: sym }]), CAB.shelves[3]);
}
const metalJar = (sym) => shelfV.find((v) => v.metalJar === sym);
// szkło butelek i słoików z półek i szafy (ścianki, korki szklane, pipety — wspólne materiały szkła): jedna siatka
// z instancjami na rodzaj części zamiast ok. 280 osobnych; oryginały zostają w grupach naczyń (warstwa 1 — nie są
// rysowane, ale łapie je promień wybierania), instancje idą za nimi, gdy naczynie się rusza albo znika
const shelfGlass = (() => {
  scene.updateMatrixWorld(true); const by = new Map();
  for (const v of shelfV) { let i = 0; v.group.traverse((o) => { if (!o.isMesh || Array.isArray(o.material) || !isGlassMat(o.material)) return; const key = `${v.g.id}|${i++}|${o.geometry.attributes.position.count}|${o.material.uuid}`; if (!by.has(key)) by.set(key, []); by.get(key).push(o); }); }
  const items = [];
  for (const list of by.values()) {
    const f = list[0], im = new THREE.InstancedMesh(f.geometry, f.material, list.length); im.renderOrder = f.renderOrder; im.frustumCulled = false; im.userData.doctorOk = ['clash', 'seethrough', 'zfight']; scene.add(im);
    list.forEach((o, k) => { o.layers.set(1); items.push({ o, im, k, last: new Float32Array(16).fill(NaN), vis: null }); });
  }
  return items;
})();
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
function syncShelfGlass() {
  const dirty = new Set();
  for (const it of shelfGlass) {
    let vis = it.o.visible, p = it.o; for (; vis && p.parent; p = p.parent) vis = p.parent.visible; vis = vis && p === scene;
    const e = it.o.matrixWorld.elements; let same = vis === it.vis; if (same && vis) for (let j = 0; j < 16; j++) if (e[j] !== it.last[j]) { same = false; break; }
    if (same) continue;
    it.vis = vis; it.last.set(e); it.im.setMatrixAt(it.k, vis ? it.o.matrixWorld : ZERO); dirty.add(it.im);
  }
  for (const im of dirty) im.instanceMatrix.needsUpdate = true;
}

/* ---------------- miejsce na stole ---------------- */
const radiusOf = (v) => v.g.def.D / 2 + (v.g.def.kind === 'cylinder' ? 0.01 : 0);
function freeSpot(r) {
  for (let z of [0.12, 0.0, 0.24, -0.08]) for (let x = -0.9; x <= 0.9; x += 0.04) {
    const p = new THREE.Vector3(x, TOP, z); if (p.distanceTo(BURNER_POS) < 0.17) continue;
    if (vessels.every((o) => o.reagent || o.heldBy || o.pos.distanceTo(p) > r + radiusOf(o) + 0.02) && stirrers.every((m) => Math.hypot(m.pos.x - p.x, m.pos.z - p.z) > 0.16 + r) && rigs.stands.every((st) => Math.hypot(st.pos.x - p.x, st.pos.z + 0.02 - p.z) > 0.1 + r)) return p;
  }
  return new THREE.Vector3(0, TOP, 0.3);
}
function addGlass(gid, pos) { if (glassOf().length >= BENCH_MAX.vessels) throw new Error(T(`Na stole mieści się najwyżej ${BENCH_MAX.vessels} naczyń.`, `The bench holds at most ${BENCH_MAX.vessels} vessels.`)); const v = makeVessel(gid, { pos: pos || freeSpot(GLASS[gid].D / 2) }); select(v); return v; }

/* ---------------- ruch naczyń: lot, przelewanie strugą, krople, sypanie, palnik, mieszanie, łyżeczka (pouring.js) ---------------- */
createPouring(C);
const { buretteJet } = C;

/* ---------------- przekładanie metali pęsetą i pipetą, kawałki w naczyniach (krok i obraz) (metal-transfer.js) ---------------- */
createMetalTransfer(C);
const { metalBottomVol, metalLight, metalsVis, stepVesselMetals } = C;

/* ---------------- wskazywanie i przeciąganie myszą, klawisze, kamera (input.js) ---------------- */
createInput(C);
const { cv, moveKeys, orbit } = C;

/* ---------------- okna: Sprzęt, statywy, Naczynie, mieszadło, palnik, próba płomieniowa, termostat (windows.js) ---------------- */
createWindows(C);
const { FLAME_Y, burnerUI, glassUI, heatFor, loop, standUI, stepThermostat, stirUI, thermoNote, uiInUse, vesselNumbers,
    vesselUI } = C;

/* ---------------- pokazy (scenariusze doświadczeń krok po kroku) (demos.js) ---------------- */
createDemos(C);
const { DEMOS } = C;

/* ---------------- zapis stołu, czyszczenie, warunki pracowni, stanowisko pod nazwą, zaznaczenie (bench-save.js) ---------------- */
createBenchSave(C);
const { persist, prepDemo, restore, select } = C;

/* ---------------- tablica pierwiastków i okno Pierwiastki (elements.js) ---------------- */
createElements(C);
const { elemUI, ptUI } = C;

/* ---------------- lejek z sączkiem, chłodnica, gaz nad cieczą i skraplanie, szkiełko, łuczywko (apparatus.js) ---------------- */
createApparatus(C);
const { setCondenser, splint, stepCondenser, stepFunnel, stepHead, stepWet } = C;

/* ---------------- symulacja ---------------- */
const qInv = new THREE.Quaternion(), tmpV = new THREE.Vector3();
let simT = 0;
function simStep(dt) {
  const cdt = dt * S.speed;
  simT += cdt; C.lightBest = 0; stepThermostat();
  for (const v of vessels) {
    // butelka z odczynnikiem w spoczynku (zakorkowana na półce, chemia ustalona): bez kroku chemii i obrazu — 5 s po ruchu
    // albo uzupełnieniu liczy się normalnie; wcześniej każda z ~60 butelek liczyła się w każdej klatce
    if (v.reagent) { if (v.anim || v.heldBy) v.calm = 0; else if ((v.calm = (v.calm || 0) + dt) > 5) continue; }
    if (v.anim) v.anim.step(dt);
    else if (v.heldBy) { const p = rigs.heldPose(v); if (p) { v.pos.copy(p); v.quat.identity(); v.home.copy(p); } }
    v.group.position.copy(v.pos); v.group.quaternion.copy(v.quat); v.group.updateMatrixWorld(true);
    if (v.reagent) { v.surfW = undefined; }
    // chemia
    const V = v.mix.Vtot, y = V > 0 ? v.g.yAt(V / 1000) : 0; v.mix.area0 = Math.PI * v.g.rAt(Math.max(0.001, y)) ** 2;
    if (v.stirT > 0) { v.stirT -= dt; v.stir = 1; } else v.stir = Math.max(0, v.stir - dt * 0.5);
    const ms = onStirrer(v); let hw = heatFor(v);
    if (ms) { v.stir = Math.max(v.stir, ms.speed); hw += Math.max(0, ms.T - v.mix.T) * 1.1; if (v.bar) { v.bar.visible = true; v.barA += Math.min(ms.speed * STIRRER.rpmMax / 60, 11.7) * Math.PI * 2 * dt; v.bar.rotation.y = v.barA; } }
    else if (v.bar) v.bar.visible = false;
    v.vortex = ms && v.mix.V > 0 ? 0.014 * ms.speed * ms.speed * (v.g.rAt(0.01) / 0.035) : 0;
    if (!v.reagent || v.mix.Vtot > 0) v.ev = v.mix.step(cdt, { heatW: hw, stir: v.stir });
    // gradient temperatury w cieczy grzanej od dołu (palnik, płyta): przy dnie warstwa przyścienna gorętsza o q/(A·h)
    // — h ≈ 800 W/(m²·K) w konwekcji swobodnej, do ok. 4800 przy mieszaniu (szacunki rzędu wielkości); dno nie
    // przegrzewa się ponad wrzenie o więcej niż ok. 8 °C (wrzenie pęcherzykowe — pęcherzyki przy dnie zapadają się
    // w chłodniejszej cieczy, zanim cała zawrze); u góry zbiera się ciepła ciecz z prądów konwekcyjnych (do ok. 4 °C).
    // Mieszanie wyrównuje temperaturę; po zgaszeniu gradient zanika w kilka sekund. Średnia = temperatura cieczy.
    if (!v.reagent) {
      const g = v.grad || (v.grad = { b: 0, t: 0, tb: 100, tT: 0 });
      if ((g.tT -= cdt) <= 0 && v.mix.V > 1e-7) { g.tT = 0.5; const sv = v.mix.solvent(); g.tb = bubble(sv.xe, sv.xs).T; }
      const A = Math.PI * Math.max(0.005, v.g.rAt(0.001)) ** 2, st = Math.min(1, v.stir), on = hw > 0 && v.mix.V > 1e-7;
      const dB = on ? Math.min(v.mix.T + hw / (A * (800 + 4000 * st)), g.tb + 8) - v.mix.T : 0, dT = on ? Math.min(4, hw / 150) * (1 - st) : 0, k = Math.min(1, cdt / (2 + 6 * (1 - st)));
      g.b += (Math.max(0, dB) - g.b) * k; g.t += (dT - g.t) * k;
    }
    if (v.metals && (v.metals.length || Object.keys(v.ash).length)) stepVesselMetals(v, cdt, dt); else if (v.metals) v.bubbleAt = null;
    // gazy z elektrod (elektroliza, ogniwo): do gazu nad cieczą i do bąbli przy elektrodach
    if (v.extGasMol && v.ev) { let s = 0; for (const k in v.extGasMol) { const r = v.extGasMol[k] / Math.max(1e-6, cdt); v.ev.gasMol[k] = (v.ev.gasMol[k] || 0) + r; s += r; v.mix.total[k] = (v.mix.total[k] || 0) + v.extGasMol[k]; } v.ev.gas += s; v.ev.metalGas = (v.ev.metalGas || 0) + s; v.bubbleAt = (v.bubbleAt || []).concat(v.elecBub || []); v.extGasMol = null; }
    if (v.stopper && v.ev) rigs.stopperGas(v, v.ev, cdt, dt);
    if (v.burette) { rigs.stepBurette(v, dt, buretteJet); if (v.until && rigs.buretteReading(v) >= v.until) { v.burette.open = 0; v.until = null; } if (v.drainAq && (v.drainBot ? !v.mix.layers().bot : v.mix.V < 2e-6)) { v.burette.open = 0; v.drainAq = false; status(T('Dolna warstwa spuszczona — kurek zamknięty.', 'Bottom layer drained — stopcock closed.')); } }
    if (v.cake) stepFunnel(v, dt, cdt);
    if (v.cond) stepCondenser(v, dt, cdt);
    if (v.cork) v.cork.visible = !v.heldBy && !v.anim && Math.abs(v.pos.y - TOP) < 0.002;
    if (!v.reagent) stepHead(v, cdt);
    if (!v.reagent && !v.cond && !v.burette && v.g.def.kind !== 'funnel') stepWet(v, cdt, hw);
    // gaz → piana albo bąble
    const ev = v.ev || { gasMol: {}, gas: 0, vapor: 0 }, T0 = v.mix.T, gasV = gasVolume(ev.gas || 0, T0), vapV = (ev.vapor || 0) / 18.015e-3 * gasVolume(1, 100) * 0.02;
    const n = v.mix.totals().n, surf = V > 0 ? ((n.surf || 0) + (n['Ole-'] || 0)) / V : 0, foamy = surf > 3e-4;   // detergent albo mydło (oleinian)
    const gen = (gasV + vapV * (foamy ? 1 : 0)) * (foamy ? 1.1 : 0.04), tau = foamy ? 140 : 1.5;
    v.foamV += gen * cdt - v.foamV * Math.min(1, cdt / tau);
    const free = Math.max(0, v.g.volMax - V / 1000);
    if (v.burst) { if (foamy) v.foamV += v.burst * 1.1; v.burst = 0; }
    let over = 0; if (v.foamV > free) { over = v.stopper ? 0 : (v.foamV - free) / Math.max(1e-3, dt); v.foamV = free; }
    const lk = v.mix.look(v.mix.main), fcol = lk.T.map((x, i) => (0.35 + 0.65 * Math.max(1e-9, x) ** 0.06) * (lk.turb > 0.2 ? 0.5 + 0.5 * lk.tcol[i] : 1));   // piana: cienkie błonki cieczy — barwa łagodniejsza niż w głębi
    const mouth = v.g.spout.clone().setX(0).add(new THREE.Vector3(0, 0.004, 0)).applyQuaternion(v.quat).add(v.pos);
    foam.emit(v.id, mouth, Math.min(v.g.rim.r * 0.95, 0.03), over, fcol, dt);
    // obraz cieczy
    qInv.copy(v.quat).invert(); const upL = tmpV.copy(UP).applyQuaternion(qInv).normalize();
    const fr = v.mix.fresh, look = { A: lk, B: fr ? v.mix.look(fr) : null, frac: fr ? fr.V / Math.max(1e-9, V) : 0, age: v.mix.mixAge };
    const solids = solidsOf(v.mix);
    const mV = v.metals && V > 0 ? metalBottomVol(v) : 0, mg = ev.metalGas ? gasVolume(ev.metalGas, T0) : 0;
    let fvV = 0; for (const so of solids) if (so.foam) fvV += so.sedVol / 0.3;   // ciecz wsiąka w porowaty węgiel
    const vr = v.vis.update(dt, { ice: v.mix.iceV, fog: v.fog, org: v.mix.lookOrg(), V: Math.max(0, V / 1000 + mV - fvV), bubbleAt: v.bubbleAt, bubbleAtFrac: gasV > 0 ? mg / gasV : 0, up: upL, look, solids, gasRate: gasV + (v.extGas || 0), boil: ev.boil, hot: v.grad ? Math.max(0, Math.min(2, (T0 + v.grad.b - (v.grad.tb - 15)) / 15)) : T0 > 85 ? (T0 - 85) / 15 : 0,   /* pęcherzyki przy gorącym dnie — także przed zawrzeniem całej cieczy */ foamV: v.foamV, foamCol: fcol, stir: v.stir, vortex: v.vortex, bubbleSrc: ev.gasMol && ev.gasMol.H2 > 0 ? 'ribbon' : null });
    v.extGas = 0;
    // sztywna piana (porowaty węgiel z cukru): objętość ponad pojemność naczynia rośnie słupem z otworu
    { let fv = 0; for (const so of solids) if (so.foam) fv += so.sedVol / 0.3; const over = fv - v.g.volMax,   /* kwas wsiąka w pory */ Qc = Math.max(0, over - (v.foamOut || 0)) / Math.max(1e-3, dt);
      if (Qc > 0) { const fc = solids.filter((so) => so.foam), cc = fc.length ? fc[0].col : [0.05, 0.05, 0.05]; foam.emit(v.id + ':s', mouth, Math.min(v.g.rim.r * 0.92, 0.04), Qc, cc, dt, { stiff: 1 }); v.foamOut = (v.foamOut || 0) + Qc * dt; }
      else foam.emit(v.id + ':s', mouth, 0.01, 0, [0, 0, 0], dt, { stiff: 1 }); }
    if (v.mvis) metalsVis(v, dt, V > 0 ? vr.d : 0);
    // wysokość lustra w świecie (do przelewania i strug)
    if (V > 0) { const p = upL.clone().multiplyScalar(vr.d).add(new THREE.Vector3(0, v.g.y0, 0)).applyQuaternion(v.quat).add(v.pos); v.surfW = p.y; } else v.surfW = undefined;
    // para nad gorącą cieczą
    if (V > 0 && T0 > 60 && !v.reagent && !v.cond && !v.stopper && !v.cover) steam.emit(mouth, v.g.rim.r * 0.7, (T0 - 60) / 40 * 18 + (ev.boil ? 50 : 0) + (ev.vapor || 0) * 2e5, dt);
    // bagietka
    if (v.useSpat && v.stirT > 0) { const a = simT * 4, r = v.g.rAt(0.01) * 0.45; spat.position.set(v.pos.x + Math.sin(a) * r, v.pos.y + v.g.y0 + 0.004, v.pos.z + Math.cos(a) * r); spat.rotation.set(Math.cos(a) * 0.15, a, -Math.sin(a) * 0.15); if (v.stirT - dt <= 0) { v.useSpat = false; spat.position.copy(SPAT_REST); spat.rotation.set(0, 0.4, Math.PI / 2); } }
    if (v.rod) { v.rod.visible = v.stirT > 0 && !v.useSpat; if (v.rod.visible) { const a = simT * 5, r = v.g.rAt(0.01) * 0.5; v.rod.position.set(Math.sin(a) * r, v.g.y0 + 0.125 - 0.002, Math.cos(a) * r); v.rod.rotation.set(Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12); } }
    // historia do wykresu
    if (!v.reagent && V > 0 && (!v.hist.length || simT - v.hist[v.hist.length - 1].t > Math.max(0.25, cdt))) { v.hist.push({ t: simT, T: v.mix.T, pH: v.mix.pH() }); if (v.hist.length > 240) v.hist.shift(); }
  }
  metalLight.intensity = C.lightBest > 0 ? Math.min(0.035, C.lightBest) * (0.85 + 0.15 * Math.sin(simT * 31)) : 0;
  stepElectro(cdt, dt);
  // pary rozpuszczalników z otwartych naczyń (bez chłodnicy) do powietrza; spaliny z płonących cieczy
  for (const v of vessels) if (!v.reagent && v.ev && !v.cond && !v.stopper) { if (v.wet && v.wetOutE != null) { if (v.wetOutE > 0) emit(v, 'EtOH', v.wetOutE); v.wetOutE = 0; } else if (v.ev.vapE) emit(v, 'EtOH', v.ev.vapE * cdt); for (const k in v.ev.vapO) if (ORG[k].air) emit(v, ORG[k].air, v.ev.vapO[k] * cdt); if (v.ev.vapS) for (const X of VOLATILE) if (v.ev.vapS[X.k]) emit(v, X.air, v.ev.vapS[X.k] * cdt); }
  stepAir(cdt, dt);
  for (const v of vessels) { stepFire(v, cdt, dt); if (v.ev && v.ev.eject) { ejectOil(v, v.ev.eject); v.ev.eject = null; } }
  stepSpatter(dt);
  rigs.step(dt);
  for (const m of stirrers) m.T = m.obj.set(cdt, m.speed, m.heat, ENV.T);
  if (spatAnim) spatAnim(dt);
  if (toolAnim) toolAnim(dt);
  if (C.splAnim) C.splAnim(dt);
  splint.group.updateMatrixWorld(true); splint.upright(); splint.update(dt, C.splState, C.splBoost);
  // pierścień nad palnikiem żarzy się jak siatka trójnogu
  for (const st of rigs.stands) for (const a of st.atts) if (a.obj.group.userData.ceramic) { const f = rigs.attFrame(st, a); a.obj.group.userData.ceramic.material.emissiveIntensity = Math.hypot(f.grip.x - BURNER_POS.x, f.grip.z - BURNER_POS.z) < 0.05 && f.grip.y - FLAME_Y < 0.12 ? burner.glow() ** 2 * 1.4 : 0; }
  // palnik i próba płomieniowa
  flameTest = Math.max(0, flameTest - dt);
  const covered = vessels.some((v) => v.onBurner);
  burner.update(dt, { gas: lit() ? S.gas : 0, air: S.air, salt: flameSalt && flameSalt.col, saltK: Math.min(1, flameTest * 1.5) * (flameTest > 0 ? 1 : 0), covered });
  loop.visible = flameTest > 0; if (loop.visible) { const k = Math.min(1, (5 - flameTest) * 2, flameTest * 2); loop.position.set(BURNER_POS.x + 0.004 - 0.12 * (1 - k), TOP + 0.175, BURNER_POS.z); }
  bench.lever.rotation.y = burnerOn ? -Math.PI / 2 : 0;
  // efekty
  { const r = sparks.update(dt, flameGas, TOP, (p) => p.y > TRIPOD.y - 0.002 && Math.hypot(p.x - TRIPOD.x, p.z - TRIPOD.z) < 0.055); S.sparks = r; }
  foam.update(dt, TOP, vessels.filter((v) => !v.reagent).map((v) => ({ c: v.pos, r: radiusOf(v), h: v.g.rim.y })).concat([{ c: BURNER_POS, r: 0.09, h: burner.tripodTop }]));
  steam.update(dt, stage.size().h);
  falling.update(dt);
  tickLiquids(dt);
  ring.visible = !!selected && !selected.reagent && !selected.heldBy && !selected.burette && !selected.anim;
  if (selected && ring.visible) { ring.position.set(selected.pos.x, selected.pos.y + 0.0015, selected.pos.z); ring.scale.setScalar(radiusOf(selected) + 0.012); }
}

/* ---------------- płonąca ciecz i wyrzut cieczy spod gorącej warstwy organicznej (fire.js) ---------------- */
createFire(C);
const { ejectOil, stepFire, stepSpatter } = C;

/* ---------------- elektrochemia: ogniwo i elektroliza (electrochem.js) ---------------- */
createElectrochem(C);
const { elecStats, elecUI, stepElectro } = C;

/* ---------------- kamera termowizyjna i lampa UV (thermal-uv.js) ---------------- */
createThermalUv(C);
const { stepUV, thermal, uv } = C;

/* ---------------- cienie tylko po zmianie ---------------- */
// mapy cieni liczą się na nowo tylko wtedy, gdy coś rzucającego cień się poruszyło, pojawiło, zmieniło kształt albo
// gdy ruszyło się światło z cieniem (latarka UV); podpis sceny po każdej klatce — różnica: cienie w następnej klatce
stage.renderer.shadowMap.autoUpdate = false; stage.renderer.shadowMap.needsUpdate = true;
const shadow = { list: [], t: 0, sig: NaN, n: 0 };
function shadowWatch(dt) {
  if ((shadow.t -= dt) <= 0) { shadow.t = 0.25; shadow.list = []; scene.traverse((o) => { if (o.castShadow && (o.isMesh || o.isLight)) shadow.list.push(o); }); }
  let s = 0, i = 1;
  for (const o of shadow.list) {
    let vis = o.visible, p = o; for (; vis && p.parent; p = p.parent) vis = p.parent.visible; vis = vis && p === scene;
    const m = o.matrixWorld.elements; let k = m[12] * 1.31 + m[13] * 1.77 + m[14] * 2.03 + m[0] * 0.71 + m[1] * 0.29 + m[4] * 0.53 + m[9] * 0.37 + (vis ? 3.1 : 0);
    if (o.isLight) { if (o.target) { const t = o.target.matrixWorld.elements; k += t[12] * 0.61 + t[13] * 0.83 + t[14] * 0.97; } k += o.intensity * 0.17; }
    else { const g = o.geometry; k += g.id * 0.013 + (g.attributes.position ? g.attributes.position.version * 0.37 : 0) + (o.isInstancedMesh ? o.count * 0.01 + o.instanceMatrix.version * 0.11 : 0) + (g.drawRange.count === Infinity ? 0 : g.drawRange.count * 0.003); }
    s += k * (1 + (i++ % 97) * 0.01);
  }
  if (s !== shadow.sig) { shadow.sig = s; shadow.n++; stage.renderer.shadowMap.needsUpdate = true; }
}

/* ---------------- pętla ---------------- */
let last = performance.now(), statT = 0;
function loopFrame(now) {
  const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now;
  simStep(dt);
  if (scope) scope.step(dt, dt * S.speed);
  if ((C.saveT += dt) > 3) { C.saveT = 0; persist(); }
  if ((statT += dt) > 0.4) { statT = 0; if (!uiInUse('#elecBox')) elecStats(); if (!uiInUse('#hoodBox')) airStats(); if ($('tsNote')) $('tsNote').textContent = thermoNote(); $('clock').textContent = `${Math.floor(simT / 60)}:${String(Math.floor(simT % 60)).padStart(2, '0')}`; if (selected) { const a = document.activeElement; if (!a || !a.closest('#vessel')) vesselUI(); else if (a.tagName !== 'SELECT') vesselNumbers(); } if (window.LabPerf) window.LabPerf.modelRows([[T('Naczynia', 'Vessels'), String(glassOf().length)], [T('Kulki piany', 'Foam blobs'), String(foam.count)]]); }
  moveKeys(dt);
  const c = Math.cos(orbit.pitch);
  camera.position.set(orbit.target.x + Math.sin(orbit.yaw) * c * orbit.dist, orbit.target.y + Math.sin(orbit.pitch) * orbit.dist, orbit.target.z + Math.cos(orbit.yaw) * c * orbit.dist);
  camera.lookAt(orbit.target);
  stage.follow(new THREE.Vector3(0, TOP, 0), 2.2);
  stepUV(dt);
  thermal.update(dt);
  syncShelfGlass();
  stage.render();
  shadowWatch(dt);
  thermal.end();
  requestAnimationFrame(loopFrame);
}

/* ---------------- ChemApi — dla AI i testów (api.js) ---------------- */
createApi(C);


stage.setSky({ weather: 'broken', sunEl: 58, sunAz: 200 });   // światło dzienne z góry (okna laboratorium), miękkie
glassUI(); burnerUI();
if (window.LabWindows) for (const w of ['vessel', 'burner', 'glass', 'stand', 'stirrer', 'elements', 'ptable', 'electro', 'hood']) window.LabWindows.show(w, true);
standUI(); stirUI(); elemUI(); ptUI(); elecUI(); hoodUI();
if (!restore()) prepDemo(DEMOS[S.demo] ? S.demo : 'elephant');
scope = createScope({ THREE, scene, camera, cv, TOP, T, num, el, status, SOLIDS, Mixture, ENV, fluoOf, uvLam: () => uv.lam, vesselUI: () => vesselUI() });
addEventListener('pagehide', () => persist(true));
requestAnimationFrame(loopFrame);
// ekran ładowania: kompilacja shaderów (asynchroniczna, gdy przeglądarka to umie) i kilka klatek rozgrzewki — bez tego
// pierwsze sekundy klatkują, bo materiały kompilują się przy pierwszym rysowaniu
(async () => {
  const L = window.LabLoad; if (!L) return;
  try {
    await L.step(T('Kompilacja shaderów', 'Compiling shaders'), 0.9);
    await stage.renderer.compileAsync(scene, camera);
    await L.step(T('Pierwsze klatki', 'First frames'), 0.97);
    const t0 = performance.now(); let n = 0, prev = t0;
    // rozgrzewka: do 12 kolejnych równych klatek (poniżej 50 ms) albo najwyżej 4 s
    await new Promise((res) => { const f = (t) => { n = t - prev < 50 ? n + 1 : 0; prev = t; if (n >= 12 || t - t0 > 4000) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
  } catch (e) { console.warn(e); }
  L.done();
})();
// tryb gry (labs/chem-play.html): nakładka na scenę (play.js — widżety UI gry, zaznaczanie, przenoszenie z duchem,
// przelewanie przeciąganiem, pierścień czynności); nazwy laboratorium bierze z kontekstu C
if (PLAY) import('./play.js').then((m) => m.mountPlay(C));

