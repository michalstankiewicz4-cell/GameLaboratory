// Laboratorium zegarmistrza: mechanizm ETA/Unitas 6497-1 rozłożony na macie (WatchKit — js/models/watch/), składanie
// część po części w kolejności z karty serwisowej ETA (podświetlona część — kliknięcie, część sama wchodzi na miejsce;
// mechanizm obraca się tarczą albo mostkami do góry, jak wymaga krok), po złożeniu prawdziwa fizyka całego zegarka
// (js/behaviors/land/mech/watch.js: sprężyna, przekładnia, wychwyt kotwicowy, balans) i naciąg koronką; prześwietlenie
// (płyta, mostki, tarcza, koperta i bęben przezroczyste). Scena — wspólna scena bazowa laboratoriów (lab-stage.js).
// Dla AI: WatchmakerApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { createLabStage as createStage } from '../shared/lab-stage.js';
import { createOrbit } from '../shared/orbit.js';
import { onGestureEnd } from '../../core/gesture.js';
import { num as argNum, oneOf, vec, text } from '../shared/args.js';
import { loadState } from '../shared/saved.js';
import { T, translateDom, num } from '../building-materials/lang.js';
import { buildMovement, massProps, watchMaterials } from '../../models/watch/parts.js';
import { watchBench } from '../../models/watch/bench.js';
import { MM, PARTS, STEPS, MOVEMENT, MAINSPRING } from '../../models/watch/data.js';
import { createWatch } from '../../behaviors/land/mech/watch.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'gameLab.watchmaker.v1';
const SPEEDS = [1, 0.1, 0.01];
const S = loadState(KEY, { placed: 0, xray: false, speed: 1 }, {
  placed: (v) => Number.isInteger(v) && v >= 0 && v <= PARTS.length, xray: (v) => typeof v === 'boolean', speed: (v) => SPEEDS.includes(v),
});
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
const status = (t) => { $('status').textContent = t || ''; };
translateDom();
const LOAD = window.LabLoad;
if (LOAD) LOAD.step(T('Scena', 'Scene'), 0.1);

/* ---------------- scena ---------------- */
const stage = createStage($('view'), { far: 60, near: 0.0004, surface: 'none' });
const { scene, camera, renderer } = stage;
stage.setSky({ weather: 'fair', sunEl: 35, sunAz: 140 });
const bench = watchBench(); scene.add(bench.group);
const TOP = bench.top, H = bench.holder;
{ const lamp = new THREE.SpotLight(0xfff0dc, 5, 2.2, 0.32, 0.6, 1.6); lamp.position.set(-0.25, TOP + 0.75, 0.35); lamp.target.position.set(0, TOP, 0.08); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.00002; lamp.shadow.camera.near = 0.2; lamp.shadow.camera.far = 1.5; scene.add(lamp, lamp.target); }

/* ---------------- mechanizm i części ---------------- */
if (LOAD) LOAD.step(T('Części mechanizmu', 'Movement parts'), 0.35);
const mv = buildMovement(), WM = watchMaterials();
const root = mv.root; scene.add(root);   // mechanizm w podstawce (oś z części — pion)
const partName = (p) => T(p.def.pl, p.def.en);
// bezwładności z modelu (siatki części, gęstości materiałów) → fizyka
const J = { escape: massProps(mv.byId.escape.spin).J, fork: massProps(mv.byId.fork.spin).J, balance: massProps(mv.byId.balance.spin).J,
  train: { fourth: massProps(mv.byId.fourth.spin).J, third: massProps(mv.byId.third.spin).J, centre: massProps(mv.byId.centre.spin).J } };
let watch = null;

// zasięg części poza otworem podstawki: wysokości z wierzchołków na promieniu półki i poza pierścieniem (na czym leży mechanizm)
const LEDGE = 16.8 * MM;
for (const p of mv.parts) {
  const ext = { ledge: [Infinity, -Infinity], ring: [Infinity, -Infinity] }, v = new THREE.Vector3();
  p.obj.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  p.obj.traverse((o) => {
    if (!o.isMesh) return; const pa = o.geometry.attributes.position, m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < pa.count; i += 3) { v.fromBufferAttribute(pa, i).applyMatrix4(m); const r = Math.hypot(v.x, v.y), z = r > H.rIn ? ext.ring : r > LEDGE ? ext.ledge : null; if (z) { z[0] = Math.min(z[0], v.z); z[1] = Math.max(z[1], v.z); } }
  });
  p.ext = ext;
}

// prześwietlenie: płyta, mostki, mostek balansu, tarcza, koperta, ściany i pokrywa bębna — własne kopie materiałów
const XRAY = new Set(['mainplate', 'trainBridge', 'barrelBridge', 'palletBridge', 'balanceCock', 'dial', 'case']);
const xrayMats = [];
for (const p of mv.parts) p.obj.traverse((o) => {
  if (!o.isMesh) return;
  const hit = XRAY.has(p.id) ? !['jewel', 'screw'].includes(o.name) && o.material !== WM.ruby && o.material !== WM.sapphire : ['barrel wall', 'barrel cover'].includes(o.name);
  if (!hit) return;
  o.material = o.material.clone(); xrayMats.push(o.material);
});
function setXray(on) {
  S.xray = !!on; save(); $('xray').checked = S.xray;
  for (const m of xrayMats) { m.transparent = S.xray; m.opacity = S.xray ? 0.22 : 1; m.depthWrite = !S.xray; m.needsUpdate = true; }
}

// części tak, jak wyszły z budowy: obroty i przesunięcia wewnątrz nich (koła, wskazówki, sprężyny) przed pierwszym ruchem
const fresh = mv.parts.flatMap((p) => { const L = []; p.obj.traverse((o) => { if (o !== p.obj) L.push([o, o.position.clone(), o.quaternion.clone()]); }); return L; });
function relax() { for (const [o, p, q] of fresh) { o.position.copy(p); o.quaternion.copy(q); } mv.rig.hairspring.update(0); mv.rig.barrel.coil.setWind(0); shownWind = -1; crownSpin.a = 0; }

/* ---------------- mata: części rozłożone w kolejności kroków ---------------- */
const benchRoot = new THREE.Group(); scene.add(benchRoot);
const slots = new Map();
{
  // rzędy po krokach (od tyłu maty), w rzędzie od lewej; część leży stroną, którą zakłada się do mechanizmu, do góry
  const rows = Object.keys(STEPS), x0 = -0.2, z0 = -0.085, rowD = 0.042;
  const tmp = new THREE.Box3();
  rows.forEach((step, ri) => {
    let x = x0;
    for (const p of mv.parts.filter((q) => q.def.step === step && q.id !== 'mainplate')) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.side === 'dial' ? Math.PI / 2 : -Math.PI / 2, 0, 0));
      p.obj.position.set(0, 0, 0); p.obj.quaternion.copy(p.home.quaternion).premultiply(q); p.obj.updateMatrixWorld(true);
      tmp.setFromObject(p.obj); const sz = tmp.getSize(new THREE.Vector3()), c = tmp.getCenter(new THREE.Vector3());
      const w = Math.max(sz.x, 0.012);
      const pos = new THREE.Vector3(x + w / 2 - c.x, TOP - tmp.min.y + 0.0002, z0 + ri * rowD - c.z);
      // poza matą (długi rząd) — następny rząd w tym samym kroku
      slots.set(p.id, { position: pos, quaternion: p.obj.quaternion.clone(), size: sz });
      x += w + 0.008;
    }
  });
  // płyta główna — pierwsza część, z boku podstawki
  const p = mv.byId.mainplate, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  p.obj.position.set(0, 0, 0); p.obj.quaternion.copy(q); p.obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(p.obj);
  slots.set('mainplate', { position: new THREE.Vector3(0.075 - (b.min.x + b.max.x) / 2, TOP - b.min.y + 0.0002, 0.075 - (b.min.z + b.max.z) / 2), quaternion: q.clone(), size: b.getSize(new THREE.Vector3()) });
}

/* ---------------- położenie mechanizmu ---------------- */
// strona do góry: 'top' — mostki, 'dial' — tarcza; mechanizm leży na półce podstawki albo (w kopercie) na pierścieniu
const holderTop = TOP + H.h, ledgeY = H.y;
const sideQ = (side) => new THREE.Quaternion().setFromEuler(new THREE.Euler(side === 'dial' ? Math.PI / 2 : -Math.PI / 2, 0, 0));
function restY(side) {
  let y = ledgeY;
  for (const p of mv.parts.slice(0, S.placed)) {
    const [l0, l1] = p.ext.ledge, [r0, r1] = p.ext.ring;
    if (side === 'top') { if (l0 < Infinity) y = Math.max(y, ledgeY - l0); if (r0 < Infinity) y = Math.max(y, holderTop - r0); }
    else { if (l1 > -Infinity) y = Math.max(y, ledgeY + l1); if (r1 > -Infinity) y = Math.max(y, holderTop + r1); }
  }
  return y;
}
let side = 'top';
const movePose = { from: null, to: null, t: 1 };
function poseFor(s) { return { position: new THREE.Vector3(H.x, restY(s), H.z), quaternion: sideQ(s) }; }
function setSide(s, anim = true) {
  side = s; const to = poseFor(s);
  if (!anim) { root.position.copy(to.position); root.quaternion.copy(to.quaternion); movePose.t = 1; return; }
  movePose.from = { position: root.position.clone(), quaternion: root.quaternion.clone() }; movePose.to = to; movePose.t = 0;
}
const sideOf = (p) => (p.side === 'dial' ? 'dial' : p.side === 'top' ? 'top' : null);

/* ---------------- składanie ---------------- */
const fly = [];   // części w locie: { p, from, to, t }
const homeWorld = (p) => { root.updateMatrixWorld(true); const m = new THREE.Matrix4().compose(p.home.position, p.home.quaternion, new THREE.Vector3(1, 1, 1)).premultiply(root.matrixWorld); const pos = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(pos, q, s); return { position: pos, quaternion: q }; };
function layOut() {
  // części złożone — w mechanizmie, pozostałe — na macie
  fly.length = 0;
  mv.parts.forEach((p, i) => {
    if (i < S.placed) { root.add(p.obj); p.obj.position.copy(p.home.position); p.obj.quaternion.copy(p.home.quaternion); }
    else { benchRoot.add(p.obj); const s = slots.get(p.id); p.obj.position.copy(s.position); p.obj.quaternion.copy(s.quaternion); }
  });
  const nx = mv.parts[S.placed]; side = nx ? sideOf(nx) || side : 'top';
  root.visible = S.placed > 0;
  setSide(side, false); marker(); steps(); startWatch();
}
function next() { return mv.parts[S.placed] || null; }
// kliknięta (albo z API) następna część: z maty do mechanizmu — najpierw mechanizm obraca się właściwą stroną
function place(anim = true) {
  const p = next(); if (!p) return false;
  const want = sideOf(p);
  if (want && want !== side) setSide(want, anim);
  S.placed++; save();
  if (p.id === 'mainplate') { root.visible = true; }
  const from = { position: p.obj.getWorldPosition(new THREE.Vector3()), quaternion: p.obj.getWorldQuaternion(new THREE.Quaternion()) };
  scene.attach(p.obj);
  if (anim) fly.push({ p, from, t: -(movePose.t < 1 ? 0.6 : 0) });
  else { root.add(p.obj); p.obj.position.copy(p.home.position); p.obj.quaternion.copy(p.home.quaternion); }
  if (!anim && p.id !== 'mainplate') setSide(side, false);
  marker(); steps(); startWatch();
  return true;
}
function stepFly(dt) {
  if (movePose.t < 1) {
    movePose.t = Math.min(1, movePose.t + dt / 0.9); const e = movePose.t * movePose.t * (3 - 2 * movePose.t);
    root.position.lerpVectors(movePose.from.position, movePose.to.position, e); root.position.y += Math.sin(Math.PI * e) * 0.03;
    root.quaternion.slerpQuaternions(movePose.from.quaternion, movePose.to.quaternion, e);
  }
  for (let i = fly.length - 1; i >= 0; i--) {
    const f = fly[i]; f.t += dt / 1.1; if (f.t < 0) continue;
    const e = Math.min(1, f.t), s = e * e * (3 - 2 * e), to = homeWorld(f.p);
    f.p.obj.position.lerpVectors(f.from.position, to.position, s); f.p.obj.position.y += Math.sin(Math.PI * s) * 0.05;
    f.p.obj.quaternion.slerpQuaternions(f.from.quaternion, to.quaternion, s);
    if (e >= 1) { root.add(f.p.obj); f.p.obj.position.copy(f.p.home.position); f.p.obj.quaternion.copy(f.p.home.quaternion); fly.splice(i, 1); if (!fly.length) { setSide(side, true); startWatch(); } }
  }
}
// wszystkie części naraz: bez lotu, także te, które właśnie lecą
function assembleAll() { while (next()) place(false); while (fly.length) { const { p } = fly.pop(); root.add(p.obj); p.obj.position.copy(p.home.position); p.obj.quaternion.copy(p.home.quaternion); } setSide(side, false); startWatch(); }
function reset() { S.placed = 0; save(); watch = null; side = 'top'; relax(); pull.t = pull.to = 0; document.body.classList.remove('wmSet'); $('crown').textContent = T('Wyciągnij koronkę', 'Pull crown out'); layOut(); status(T('Kliknij podświetloną część.', 'Click the highlighted part.')); }

/* ---------------- podświetlenie następnej części ---------------- */
const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf47d50, transparent: true, opacity: 0.85, depthWrite: false }));
ring.renderOrder = 3; scene.add(ring);
function marker() {
  const p = next(); ring.visible = !!p;
  if (!p) return;
  const s = slots.get(p.id), r = Math.max(s.size.x, s.size.z) * 0.62 + 0.003;
  ring.scale.setScalar(r); ring.position.set(s.position.x + (s.size ? 0 : 0), TOP + 0.0008, s.position.z);
  const b = new THREE.Box3().setFromObject(p.obj), c = b.getCenter(new THREE.Vector3()); ring.position.x = c.x; ring.position.z = c.z;
  status(T(`Następna część: ${partName(p)} (poz. ${p.def.pos}) — kliknij ją.`, `Next part: ${partName(p)} (pos. ${p.def.pos}) — click it.`));
}

/* ---------------- fizyka zegarka ---------------- */
let shownWind = -1;
function startWatch() {
  if (S.placed < PARTS.length) { watch = null; return; }
  if (fly.length) return;   // ostatnia część jeszcze leci — fizyka ruszy, gdy będzie na miejscu
  if (!watch) watch = createWatch({ G: mv.G, layout: mv.L, frame: mv.F, J, wind: 0 });
  status(T('Zegarek złożony. Nakręć go koronką (przycisk „Nakręć” albo kliknięcie koronki).', 'The watch is assembled. Wind it with the crown (the “Wind” button or click the crown).'));
}
const crownSpin = { a: 0 };
// koronka: wciśnięta (naciąg) albo wyciągnięta (nastawianie wskazówek) — wałek z koronką wysuwa się, dźwignia nastawiania
// i jarzmo obracają się na swoich śrubach, sprzęgiełko przesuwa się do koła nastawczego
const pull = { t: 0, to: 0 };
const PULL = { stem: 0.9 * MM, slide: -0.5 * MM, lever: 0.06, yoke: -0.08, leverP: [9.6 * MM, -4.0 * MM], yokeP: [10.1 * MM, 7.2 * MM] };
function setCrown(pos) {
  if (!watch) return null;
  watch.pullCrown(pos); pull.to = pos === 'set' ? 1 : 0;
  document.body.classList.toggle('wmSet', pos === 'set');
  $('crown').textContent = pos === 'set' ? T('Wciśnij koronkę', 'Push crown in') : T('Wyciągnij koronkę', 'Pull crown out');
  status(pos === 'set' ? T('Koronka wyciągnięta — obracaj nią wskazówki (◀ ▶ albo kliknięcie koronki).', 'Crown pulled out — turn it to set the hands (◀ ▶ or click the crown).') : T('Koronka wciśnięta — naciąg.', 'Crown pushed in — winding.'));
  return pos;
}
function setHands(turns) { if (!watch) return 0; return watch.setHands(turns); }
function wind(turns) {
  if (!watch) return 0;
  if (watch.state.crownPos === 'set') { status(T('Koronka wyciągnięta — wciśnij ją, żeby nakręcić.', 'The crown is pulled out — push it in to wind.')); return 0; }
  const used = watch.windCrown(turns); crownSpin.a += used * Math.PI * 2;
  if (used < turns - 1e-9) status(T('Sprężyna nakręcona do pełna — koronka dalej nie idzie.', 'The mainspring is fully wound — the crown stops.'));
  return used;
}
function pose() {
  if (!watch) return;
  const a = watch.angles(), B = mv.byId;
  B.escape.spin.rotation.z = a.escape; B.fork.spin.rotation.z = a.fork; B.balance.spin.rotation.z = a.balance; mv.rig.hairspring.update(a.balance);
  B.fourth.spin.rotation.z = a.fourth; B.third.spin.rotation.z = a.third; B.centre.spin.rotation.z = a.centre;
  mv.rig.barrel.drum.rotation.z = a.barrel; mv.rig.barrel.arbor.rotation.z = a.arbor; B.ratchet.spin.rotation.z = a.ratchet; B.crownWheel.spin.rotation.z = a.crownWheel;
  B.cannon.spin.rotation.z = a.cannon; B.minuteWheel.spin.rotation.z = a.minuteWheel; B.hourWheel.spin.rotation.z = a.hourWheel;
  B.settingWheel.spin.rotation.z = a.settingWheel; B.interSetting.spin.rotation.z = a.interSetting;
  B.hourHand.spin.rotation.z = a.hour; B.minuteHand.spin.rotation.z = a.minute; B.secondHand.spin.rotation.z = a.second;
  B.stem.obj.rotation.x = a.stem; B.crownKnob.obj.rotation.x = a.stem; B.windingPinion.obj.rotation.x = a.stem; B.slidingPinion.obj.rotation.x = a.stem;
  // wyciągnięcie koronki (położenia z części składanych w mechanizmie — tylko gdy złożony)
  const f = pull.t * pull.t * (3 - 2 * pull.t);
  B.stem.obj.position.x = B.stem.home.position.x + PULL.stem * f; B.crownKnob.obj.position.x = B.crownKnob.home.position.x + PULL.stem * f;
  B.slidingPinion.obj.position.x = B.slidingPinion.home.position.x + PULL.slide * f;
  for (const [id, aMax, P] of [['settingLever', PULL.lever, PULL.leverP], ['yoke', PULL.yoke, PULL.yokeP]]) {
    const o = B[id].obj, a = aMax * f, c = Math.cos(a), s2 = Math.sin(a);
    o.rotation.z = a; o.position.set(P[0] - (c * P[0] - s2 * P[1]), P[1] - (s2 * P[0] + c * P[1]), B[id].home.position.z);
  }
  const wf = watch.windFrac(); if (Math.abs(wf - shownWind) > 0.01) { mv.rig.barrel.coil.setWind(wf); shownWind = wf; }
}

/* ---------------- okna ---------------- */
function steps() {
  const kids = [];
  for (const [id, st] of Object.entries(STEPS)) {
    kids.push(el('h3', { textContent: T(st.pl, st.en) }));
    const ul = el('ol', { className: 'wmSteps' });
    for (const p of mv.parts.filter((q) => q.def.step === id)) {
      const i = mv.parts.indexOf(p), li = el('li', { textContent: `${partName(p)}${p.def.pos !== '—' ? ` · ${p.def.pos}` : ''}` });
      li.className = i < S.placed ? 'done' : i === S.placed ? 'now' : '';
      ul.append(li);
    }
    kids.push(ul);
  }
  $('stepList').replaceChildren(...kids);
  $('progress').textContent = `${S.placed} / ${PARTS.length}`;
}
const fmt = (v, d) => (v == null || !Number.isFinite(v) ? '—' : num(v, d));
let infoT = 0;
function info() {
  const rows = [];
  if (!watch) rows.push([T('Stan', 'State'), T('składanie — fizyka ruszy po złożeniu', 'assembling — physics starts when assembled')]);
  else {
    const s = watch.state, deg = (r) => r * 180 / Math.PI;
    rows.push([T('Amplituda balansu', 'Balance amplitude'), `${fmt(deg(s.ampl), 0)}°`]);
    rows.push([T('Okres balansu', 'Balance period'), s.period ? `${fmt(s.period, 5)} s` : '—']);
    rows.push([T('Chód', 'Rate'), s.rate != null && !s.stopped ? `${s.rate >= 0 ? '+' : ''}${fmt(s.rate, 1)} s/${T('dobę', 'day')}` : '—']);
    rows.push([T('Wychwyt', 'Escapement'), s.contact === 'entry' ? T('paleta wejściowa', 'entry pallet') : s.contact === 'exit' ? T('paleta wyjściowa', 'exit pallet') : T('koło wolne (spadek)', 'wheel free (drop)')]);
    rows.push([T('Naciąg sprężyny', 'Mainspring wind'), `${fmt(watch.windFrac() * 100, 0)} %`]);
    rows.push([T('Moment na bębnie', 'Barrel torque'), `${fmt(s.Mbarrel * 1000, 2)} mN·m`]);
    rows.push([T('Naciąg na', 'Wound for'), `${fmt(s.reserveH, 1)} h ${T('obrotu bębna', 'of barrel run')}`]);
    rows.push([T('Do pełnego naciągu', 'To full wind'), `${fmt(watch.turnsToFull(), 1)} ${T('obr. koronki', 'crown turns')}`]);
    if (s.stopped) rows.push([T('Uwaga', 'Note'), T('zegarek stoi — za mała amplituda, nakręć', 'the watch has stopped — amplitude too low, wind it')]);
  }
  rows.push([T('Mechanizm', 'Movement'), `${MOVEMENT.name} · Ø ${fmt(MOVEMENT.diameter * 1000, 1)} mm · ${MOVEMENT.jewels} ${T('kamieni', 'jewels')} · ${num(MOVEMENT.vph, 0)} A/h`]);
  $('watchInfo').replaceChildren(el('div', { className: 'stats' }, ...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })])));
}

/* ---------------- kamera i wybieranie ---------------- */
const orbit = createOrbit({ target: new THREE.Vector3(-0.02, TOP + 0.005, 0.0), dist: 0.36, yaw: 0, pitch: 0.95, distMin: 0.025, distMax: 3, pitchMin: 0.05, pitchMax: 1.52 });
orbit.watchKeys();
const cv = renderer.domElement, ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let drag = null;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, moved: 0 }; });
cv.addEventListener('pointermove', (e) => {
  if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); orbit.rotate(dx, dy); return; }
  const h = pick(e); cv.style.cursor = h ? 'pointer' : '';
});
function pick(e) {
  const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
  const nx = next();
  if (nx && !fly.length) {
    if (ray.intersectObject(nx.obj, true)[0]) return { kind: 'part' };
    // drobne części (wałek, zębniki, sprężynki) trudno trafić — liczy się też kliknięcie w pierścień wokół części
    const t = (TOP - ray.ray.origin.y) / ray.ray.direction.y;
    if (t > 0 && ring.visible) { const px = ray.ray.origin.x + ray.ray.direction.x * t, pz = ray.ray.origin.z + ray.ray.direction.z * t; if (Math.hypot(px - ring.position.x, pz - ring.position.z) <= ring.scale.x * 1.1) return { kind: 'part' }; }
  }
  if (watch) { const hit = ray.intersectObject(mv.byId.crownKnob.obj, true)[0]; if (hit) return { kind: 'crown' }; }
  return null;
}
onGestureEnd(cv, (e, { cancelled }) => {
  if (!cancelled && drag && drag.moved < 4) {
    const h = pick(e);
    if (h && h.kind === 'part') place(true);
    else if (h && h.kind === 'crown') { if (watch.state.crownPos === 'set') setHands(0.25); else wind(2); }
    else if (next()) { const hits = ray.intersectObject(benchRoot, true); if (hits.length) status(T(`Najpierw: ${partName(next())}.`, `First: ${partName(next())}.`)); }
  }
  drag = null;
});
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.zoomBy(e.deltaY); }, { passive: false });
function fit(what) {
  if (what === 'bench') { orbit.target.set(-0.02, TOP + 0.005, 0.0); orbit.dist = 0.36; orbit.pitch = 0.95; return; }
  orbit.target.set(H.x, root.position.y, H.z); orbit.dist = 0.09; orbit.pitch = 1.0;
}

/* ---------------- pętla ---------------- */
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  stepFly(dt);
  if (watch) { pull.t += Math.sign(pull.to - pull.t) * Math.min(Math.abs(pull.to - pull.t), dt / 0.35); watch.step(dt * S.speed); pose(); }
  ring.material.opacity = 0.45 + 0.4 * Math.sin(now / 260);
  orbit.moveKeys(dt, 0.02);
  orbit.place(camera);
  infoT -= dt; if (infoT <= 0) { info(); infoT = 0.25; }
  stage.follow(orbit.target, Math.max(0.05, Math.min(0.5, orbit.dist * 0.9)));
  stage.render();
  requestAnimationFrame(loop);
}

/* ---------------- kontrolki ---------------- */
$('assemble').onclick = () => { assembleAll(); fit('movement'); };
$('reset').onclick = () => reset();
$('flip').onclick = () => { if (!fly.length) setSide(side === 'top' ? 'dial' : 'top'); };
$('wind').onclick = () => wind(5);
$('windFull').onclick = () => { if (watch) wind(watch.turnsToFull() + 1); };
$('xray').onchange = () => setXray($('xray').checked);
$('crown').onclick = () => { if (watch) setCrown(watch.state.crownPos === 'set' ? 'wind' : 'set'); };
$('setBack').onclick = () => setHands(-0.25); $('setFwd').onclick = () => setHands(0.25);
$('speed').value = String(S.speed); $('speed').onchange = () => { S.speed = Number($('speed').value); save(); };
$('fitMv').onclick = () => fit('movement'); $('fitBench').onclick = () => fit('bench');

// WatchmakerApi: parts() — kolejność części z karty ETA, next() — następna, place() — następna część na miejsce,
// assemble() — wszystkie od razu, reset(), side('top' | 'dial'), xray(tak / nie), speed(1 | 0,1 | 0,01), wind(obroty
// koronki), state() — postęp i stan fizyki, view(target, dist, yaw, pitch); zły argument — błąd z opisem
window.WatchmakerApi = {
  parts: () => mv.parts.map((p) => ({ id: p.id, pos: p.def.pos, name: p.def.en, step: p.def.step })),
  next: () => { const p = next(); return p ? p.id : null; },
  place(id = null) {
    const p = next(); if (!p) throw new Error('place: the watch is already assembled (WatchmakerApi.reset())');
    if (id != null) { text(id, 'place: part id', 40); if (id !== p.id) throw new Error(`place: next part is "${p.id}", not "${id}"`); }
    place(true); return p.id;
  },
  assemble() { assembleAll(); return S.placed; },
  reset() { reset(); return 0; },
  side(s) { setSide(oneOf(s, ['top', 'dial'], 'side')); return side; },
  xray(on) { setXray(!!on); return S.xray; },
  speed(x) { const v = argNum(x, 'speed', 0.01, 1); if (!SPEEDS.includes(v)) throw new Error(`speed: one of ${SPEEDS.join(', ')}`); S.speed = v; save(); $('speed').value = String(v); return v; },
  wind(turns) { if (!watch) throw new Error('wind: assemble the watch first (WatchmakerApi.assemble())'); return wind(argNum(turns, 'wind: crown turns', 0, 100)); },
  crown(pos) { if (!watch) throw new Error('crown: assemble the watch first (WatchmakerApi.assemble())'); return setCrown(oneOf(pos, ['wind', 'set'], 'crown')); },
  setHands(turns) {
    if (!watch) throw new Error('setHands: assemble the watch first (WatchmakerApi.assemble())');
    if (watch.state.crownPos !== 'set') throw new Error("setHands: pull the crown out first (WatchmakerApi.crown('set'))");
    return setHands(argNum(turns, 'setHands: crown turns', -100, 100));
  },
  state: () => ({ placed: S.placed, total: PARTS.length, next: next() ? next().id : null, side, xray: S.xray, speed: S.speed,
    watch: watch ? { crown: watch.state.crownPos, hands: (() => { const a = watch.angles(), m = ((a.minute / (2 * Math.PI) * 60) % 60 + 60) % 60, hh = ((a.hour / (2 * Math.PI) * 12) % 12 + 12) % 12; return `${Math.floor(hh) || 12}:${String(Math.floor(m)).padStart(2, '0')}`; })(), amplitudeDeg: watch.state.ampl * 180 / Math.PI, period: watch.state.period, rate: watch.state.rate, wind: watch.windFrac(), reserveH: watch.state.reserveH, contact: watch.state.contact, stopped: watch.state.stopped, Je: watch.Je } : null }),
  view(target, dist = 0.09, yaw = 0, pitch = 1.0) {
    const t = target == null ? null : vec(target, 3, 'view: target'); dist = argNum(dist, 'view: dist', 0.025, 3); yaw = argNum(yaw, 'view: yaw'); pitch = argNum(pitch, 'view: pitch', 0.05, 1.52);
    if (t) orbit.target.set(...t); Object.assign(orbit, { dist, yaw, pitch }); return true;
  },
};

if (LOAD) LOAD.step(T('Gotowe', 'Ready'), 1);
setXray(S.xray);
layOut();
if (S.placed === 0) status(T('Kliknij podświetloną część — płytę główną.', 'Click the highlighted part — the main plate.'));
void MAINSPRING;
stage.prepare(camera);
requestAnimationFrame(loop);
