// Warsztat (etap 6, czwarty tryb laboratorium mechaniki): pusty stół, na który wstawia się części napędu obrotowego z katalogu
// (js/models/mech/workshop/catalog.js), ustawia je i łączy portami klikając. Łączenie dopasowuje położenie części do fizyki połączenia:
//   piasta na wale (koło, sprzęgło, tarcza) — współosiowo, w zasięgu wału; wał w sprzęgle — w wolnej piaście; łożysko pod wałem —
//   wysokość oprawy z osi; koło do koła — odległość osi m·(z₁ + z₂)/2; łańcuch — odległość z parzystej liczby ogniw; pas — w jednej
//   płaszczyźnie. Przesuwana jest część klikana jako pierwsza razem ze wszystkim, co jest na niej osadzone.
// Ruch liczy ten sam silnik napędu co Maszyna (behaviors/mech/drive.js): graf od silnika, przełożenia z połączeń, bezwładność
// zredukowana, moment silnika z poślizgu, hamulec na wyjściu. Ostrzeżenia: część niepołączona, zakleszczenie, wał bez podparcia.
// Prąd (js/behaviors/land/mech/workshop/electric.js; kable — js/models/mech/workshop/links.js): kable między urządzeniami, obwód co klatkę, zasilanie silnika z falownika albo przez stycznik.
// Edycja: parametry wybranej części (przebudowa, połączenia dopasowane na nowo), lista części na stole z usuwaniem.
// Części obok: links.js — połączenia, store.js — zapis, examples.js — gotowe maszyny, pointer.js — mysz i klawisze, panel.js — okno.
// Zapis w przeglądarce (localStorage), przykład do obejrzenia. createWorkshop(ctx) → { group, setActive, step, onPointer, cancelPointer, onKey, api }
import { num, int, found, isObj } from '../../shared/args.js';
import * as THREE from '../../../../vendor/three/three.module.js';
import { WS_PARTS } from '../../../models/mech/workshop/catalog.js';
import { WS, buildTable, makePart, axisPt, setAxisPt } from '../../../models/mech/workshop/parts.js';   // części i maszyna bez interfejsu (też w scenie)
import { ELEC_KINDS } from '../../../behaviors/land/mech/workshop/electric.js';   // rodzaje kabli
import { createWorkshopSim } from '../../../behaviors/land/mech/workshop/machine.js';   // maszyna w ruchu: napęd, prąd, płyn, światło (też w scenie)
import { tr } from '../lang.js';
import { listAssets } from '../../../scene/assets.js';   // maszyna pod nazwą (zasób „machine”)
import { workshopLinks } from './links.js';
import { workshopStore } from './store.js';
import { workshopExamples } from './examples.js';
import { workshopPointer } from './pointer.js';
import { workshopPanel } from './panel.js';
import { KEY, TAU } from './grid.js';

export function createWorkshop({ scene, camera, dom, M, fmt, el, view }) {
  // stan wspólny z częściami (workshop/)
  const shop = {
    nextId: undefined, sel: undefined, place: undefined, linkFrom: undefined, dragging: undefined, msg: undefined, running: undefined,
    rpm: undefined, brake: undefined, dirty: undefined, savedName: undefined, pressing: undefined, drive: undefined, solved: undefined,
    KIND: undefined,
  };
  const group = new THREE.Group(); group.visible = false; scene.add(group);
  // stół warsztatowy: blat z rowkami teowymi, nogi (parts.js), lampa nad stołem
  const { C0, TOP } = WS;
  group.add(buildTable(M));
  { const L = new THREE.SpotLight(0xffe2b8, 16, 8, 0.8, 0.6, 1.6); L.position.set(C0.x, 3.2, C0.z + 1.2); L.target.position.set(C0.x, TOP, C0.z); group.add(L, L.target); }
  const parts = [], links = [];
  shop.nextId = 1; shop.sel = null; shop.place = null; shop.linkFrom = null; shop.dragging = null; shop.msg = ''; shop.drive = null; shop.solved = null; shop.running = false; shop.rpm = 1000; shop.brake = 5; shop.dirty = true;
  const selBox = new THREE.BoxHelper(new THREE.Object3D(), 0xf0c040); selBox.visible = false; group.add(selBox);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP), hit = new THREE.Vector3();

  /* ---------------- części ---------------- */
  function make(type, params, id = shop.nextId++) {
    const part = makePart(type, params, id); group.add(part.pivot);
    shop.nextId = Math.max(shop.nextId, id + 1);
    return part;
  }
  const role = (pt) => pt.def.role;
  const setRot = (pt, r) => { const P = axisPt(pt); pt.rot = ((r % 4) + 4) % 4; pt.pivot.rotation.y = pt.rot * Math.PI / 2; setAxisPt(pt, P); };
  // zasięg wzdłuż osi (od punktu osi) w świecie: [s0, s1] po kierunku axisDir
  const span = (pt) => (pt.b.ext ? pt.b.ext : role(pt) === 'motor' ? [-0.3, pt.b.shaftEnd] : [-0.02, 0.02]);
  const dist = (pt) => role(pt) === 'motor' || role(pt) === 'support' || role(pt) === 'lin' || role(pt) === 'elec' || role(pt) === 'fluid' || role(pt) === 'optic';   // stoją na blacie
  const isElec = (l) => ELEC_KINDS.includes(l.kind);
  const isSoft = (l) => isElec(l) || l.kind === 'hose';   // kable i węże idą za częściami
  const mechLinked = (pt) => links.some((l) => (l.a === pt || l.b === pt) && !isSoft(l));
  const name = (pt) => `${tr(pt.def.name)} #${pt.n}`;
  const SIM = createWorkshopSim({ group, TOP, C0, parts, links, name }), { ELC, FLU, OPT } = SIM;
  const setYawPt = (pt, rad) => { pt.params.yaw = Math.round(rad * 1800 / Math.PI) / 10; pt.b.setYaw(pt.params.yaw * Math.PI / 180); };   // kąt na stole (°, co 0,1°)
  const { buildVisual, dropLink, forget, rebuild, link, remove } = workshopLinks({ shop, TOP, dist, links, role, group, parts, span, setRot, name, FLU, OPT, setYawPt });

  /* ---------------- napęd z grafu połączeń ---------------- */
  function rebuildDrive() { shop.dirty = false; SIM.rebuild(); shop.drive = SIM.drive; shop.solved = SIM.solved; }   // js/behaviors/land/mech/workshop/machine.js
  function step(dt) {
    if (!group.visible) return;
    if (shop.dirty) rebuildDrive();
    const ctl = { running: shop.running, rpm: shop.rpm, brake: shop.brake }, m = SIM.step(dt, ctl);   // obwód, płyn, światło, napęd (machine.js)
    if (m || ctl.running !== shop.running) { shop.running = ctl.running; shop.msg = m; buildUI(); }   // obwód albo krańcówka zatrzymały silnik
    if (shop.sel) { selBox.setFromObject(shop.sel.pivot); selBox.visible = true; } else selBox.visible = false;
    if ((uiT += dt) > 0.25) { uiT = 0; renderStats(); }
  }
  let uiT = 0;
  const { save, clear, dropPlace, saveAs, loadAs, load, dataOf } = workshopStore({ shop, parts, links, make, buildVisual, buildUI: (...a) => buildUI(...a), group, ELC, FLU, OPT, dropLink, forget });
  const { exampleLin, exampleElec, exampleLight, exampleFluid, example } = workshopExamples({ shop, C0, TOP, parts, make, setRot, rebuild, link, save, clear, buildUI: (...a) => buildUI(...a) });
  const { pressDev, rotateSel, startLink, onPointer, cancelPointer, onKey } = workshopPointer({
    camera, dom, ray, ndc, parts, shop, TOP, links, plane, hit, dist, isSoft, mechLinked, link, save, buildUI: (...a) => buildUI(...a), remove,
    dropPlace, SIM, setRot, name,
  });
  const { buildUI, renderStats, editPart } = workshopPanel({
    el, shop, links, isSoft, name, rebuild, dropLink, link, save, fmt, parts, make, ELC, FLU, OPT, remove, saveAs, loadAs, dropPlace, clear,
    exampleLin, exampleElec, exampleLight, exampleFluid, example, pressDev, rotateSel, startLink,
  });
  function setActive(on) {
    const was = group.visible; group.visible = on; document.body.classList.toggle('ws', on);
    if (on !== was && window.LabWindows) window.LabWindows.show('workshop', on);   // okno warsztatu tylko w tym trybie
    if (on) { if (!parts.length) { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.parts && d.parts.length) load(d); } catch (e) { /* pusty stół */ } } buildUI(); view([C0.x, TOP + 0.1, C0.z], 2.6, 0.0, 0.55); }
  }
  return { group, setActive, step, onPointer, cancelPointer, onKey,
    api: { saved: () => listAssets('machine'), saveAs: (n) => { const r = saveAs(n); buildUI(); return r; }, load: (n) => { const r = loadAs(n); buildUI(); return r; }, data: () => dataOf(),
      part: (id) => parts.find((q) => q.id === id), press: (id, down = true) => { const p = parts.find((q) => q.id === id); return p ? pressDev(p, down) : false; }, edit: (id, key, v) => { const p = parts.find((q) => q.id === id); if (p) editPart(p, key, v); return shop.msg; }, remove: (id) => { const p = parts.find((q) => q.id === id); if (p) { remove(p); save(); buildUI(); } }, exampleElec, exampleFluid, exampleLight, optics: () => { if (shop.dirty) rebuildDrive(); OPT.tick(0); return { rows: OPT.stats(), warn: OPT.warn }; }, fluid: () => { if (shop.dirty) rebuildDrive(); return { flow: FLU.flow, rows: FLU.stats(), warn: FLU.warn }; }, elec: () => { if (shop.dirty) rebuildDrive(); return { feed: ELC.feed && ELC.feed.mode, rows: ELC.stats(shop.drive ? shop.drive.state : {}, shop.solved && shop.solved.motor ? shop.solved.motor.b : null), warn: ELC.warn }; }, drive: () => shop.drive, tick: (dt = 0.05, n = 20) => { dt = num(dt, 'ws.tick dt', 1 / 1000, 1); n = int(n, 'ws.tick n', 0, 10000); const out = []; for (let i = 0; i < n; i++) { step(dt); out.push(Math.round(shop.drive.state.omega * 60 / TAU)); } return out; }, example, exampleLin, clear: () => clear(true), add: (type, params, x = 0, z = 0) => { found(WS_PARTS.find((d) => d.type === type), `ws.add: part "${typeof type === 'string' ? type : typeof type}"`); if (params != null && !isObj(params)) throw new Error('ws.add: params — an object'); x = num(x, 'ws.add x', -2, 2); z = num(z, 'ws.add z', -2, 2); const p = make(type, params); p.pivot.position.set(C0.x + x, TOP, C0.z + z); if (!dist(p)) p.pivot.position.y = TOP + 0.09; parts.push(p); shop.dirty = true; return p.id; }, link: (a, b) => { const A = parts.find((p) => p.id === a), B = parts.find((p) => p.id === b); return A && B ? link(A, B) : 'brak'; }, run: (on = true) => { shop.running = on; buildUI(); },
      state: () => { if (shop.dirty) rebuildDrive(); return { parts: parts.map((p) => p.id + ':' + p.type), links: links.map((l) => `${l.b.id}→${l.a.id}:${l.kind}`), warn: shop.solved ? shop.solved.warn : [], motorRpm: shop.drive ? shop.drive.state.omega * 60 / TAU : 0, Tm: shop.drive ? shop.drive.state.Tm : 0, Jeff: shop.drive ? shop.drive.state.Jeff : 0, msg: shop.msg, lin: shop.drive ? parts.filter((p) => role(p) === 'lin').map((p) => { const e = shop.drive.els.get(p.id); return e ? `${p.id} x=${(e.theta * 1000).toFixed(1)}mm` : p.id; }) : [], out: shop.solved && shop.solved.brakeP && shop.drive ? shop.drive.els.get(shop.solved.brakeP.id).omega * 60 / TAU : null }; } } };
}
