// Laboratorium chemiczne — meble: dygestorium i powietrze w pracowni, szafa na odczynniki, szafki, statywy na probówki.
// Część laboratorium (chemistry.js): kontekst C (context.js) — nazwy innych części rozpakowane na początku,
// a te, które powstają później albo się zmieniają, jako C.nazwa; swoje udostępnia przez share.
import * as THREE from '../../../vendor/three/three.module.js';
import { glassware } from '../../models/chem/glassware.js';
import { mergeStatic } from '../../render/merge-static.js';
import { hood as makeHood, cabinet as makeCabinet, rack as makeRack } from '../../models/chem/furniture.js';
import { createAir, captureEff } from '../../behaviors/land/chem/air.js';
import { T, num } from '../building-materials/lang.js';
import { share } from './context.js';

export function createFurniture(C) {
  const { $, S, TOP, bench, el, makeVessel, save, scene } = C;
  share(C, { slotPos: () => slotPos, CAB: () => CAB, CAB_X: () => CAB_X, CAB_Z: () => CAB_Z, HOOD: () => HOOD, HOOD_X: () => HOOD_X,
    MERGED: () => MERGED, addRack: () => addRack, air: () => air, airStats: () => airStats, cabHold: () => cabHold,
    emit: () => emit, faceV: () => faceV, freeSlotNear: () => freeSlotNear, fromCupboard: () => fromCupboard,
    hoodFan: () => hoodFan, hoodUI: () => hoodUI, onSurface: () => onSurface, pickRack: () => pickRack,
    putInRack: () => putInRack, racks: () => racks, removeRack: () => removeRack, stepAir: () => stepAir, unrack: () => unrack },
    { cabHold: (v) => { cabHold = v; }, hoodFan: (v) => { hoodFan = v; } });

  /* ---------------- meble: dygestorium, szafa na odczynniki, szafki pod blatem, stojaki na probówki ---------------- */
  // dygestorium stoi na prawo od stołu, szafa na odczynniki — na lewo, przy ścianie
  const HOOD = makeHood(), HOOD_X = bench.size[0] / 2 + 0.04 + 0.6; HOOD.group.position.set(HOOD_X, 0, 0); scene.add(HOOD.group);
  const CAB = makeCabinet(), CAB_X = -bench.size[0] / 2 - 0.05 - CAB.width / 2, CAB_Z = -bench.size[1] / 2 - 0.12 + CAB.depth / 2 + 0.005;
  CAB.group.position.set(CAB_X, 0, CAB_Z); scene.add(CAB.group);
  let cabHold = 0, hoodFan = S.hoodFan ?? true;
  HOOD.setSash(S.sash ?? 0.45);
  // powierzchnie robocze: blat stołu i blat w komorze dygestorium (marginesy: tył stołu — słupki półek)
  const SURF = [
    { x0: -bench.size[0] / 2, x1: bench.size[0] / 2, z0: -bench.size[1] / 2 + 0.17, z1: bench.size[1] / 2 },
    { x0: HOOD_X + HOOD.work.x0, x1: HOOD_X + HOOD.work.x1, z0: HOOD.work.z0, z1: HOOD.work.z1, hood: true },
  ];
  function onSurface(p, mx = 0.08, mz0 = 0.08, mz1 = 0.06) {
    let best = null, bd = Infinity;
    for (const s of SURF) {
      const x = Math.max(s.x0 + mx, Math.min(s.x1 - mx, p.x)), z = Math.max(s.z0 + (s.hood ? 0.01 : mz0), Math.min(s.z1 - (s.hood ? 0.01 : mz1), p.z)), d = Math.hypot(x - p.x, z - p.z);
      if (d < bd) { bd = d; best = new THREE.Vector3(x, TOP, z); }
    }
    return best;
  }
  const inHood = (v) => v.pos.x > HOOD_X + HOOD.work.x0 - 0.02 && v.pos.x < HOOD_X + HOOD.work.x1 + 0.02 && v.pos.z < HOOD.work.z1 + 0.05 && v.pos.y < TOP + HOOD.height;
  // powietrze w pracowni: emisje z naczyń (część w dygestorium zabiera wyciąg)
  const air = createAir({ V: 60, ach: 2 });
  const faceV = () => (HOOD.sash < 0.02 ? Infinity : HOOD.Q / (HOOD.open.w * HOOD.sash));
  function emit(v, k, mol) { air.add(k, mol, inHood(v) && hoodFan ? captureEff(faceV()) : 0); }
  function stepAir(cdt, dt) {
    air.step(cdt, hoodFan ? HOOD.Q : 0);
    cabHold = Math.max(0, cabHold - dt); const want = S.cabOpen || cabHold > 0 ? 1 : 0; if (CAB.open !== want) CAB.setOpen(CAB.open + Math.sign(want - CAB.open) * Math.min(Math.abs(want - CAB.open), dt * 1.5));
    for (const cb of bench.cupboards) { cb.hold = Math.max(0, (cb.hold || 0) - dt); const w = cb.hold > 0 ? 1 : 0; if (cb.open !== w) cb.setOpen(cb.open + Math.sign(w - cb.open) * Math.min(Math.abs(w - cb.open), dt * 1.8)); }
    // probówka w gnieździe stoi w nim i jedzie ze stojakiem. W ruchu (przelewanie, przeciąganie) gniazdo zostaje jej;
    // po ruchu, który skończył się gdzie indziej (np. nad palnikiem), zwalnia się z obu stron
    for (const r of racks) for (const [i, vid] of [...r.tubes]) {
      const v = C.byId(vid); if (!v || !v.inRack || v.inRack.r !== r || v.inRack.i !== i) { r.tubes.delete(i); continue; }
      if (v.heldBy) { unrack(v); continue; }
      if (v.anim) { v.inRack.moved = true; continue; }
      if (C.drag && C.drag.v === v) continue;
      const q = slotPos(r, i); if (v.inRack.moved) { v.inRack.moved = false; if (v.pos.distanceTo(q) > 0.02) { unrack(v); continue; } }
      v.pos.copy(q); v.home.copy(v.pos);
    }
  }
  // zapas szkła w szafkach pod blatem (dekoracja) i wyjmowanie nowego naczynia z najbliższej szafki
  for (const cb of bench.cupboards) {
    [['beaker250', -0.15], ['flask250', 0.02], ['beaker100', 0.17]].forEach(([gid, dx]) => { const g = glassware(gid); g.group.position.set(cb.x + dx * (cb.inner.w / 0.55), cb.y + cb.floors[0], cb.z - 0.08); g.group.traverse((o) => { if (o.isMesh) o.castShadow = false; }); scene.add(g.group); });
  }
  // nieruchome części mebli scalone w jedną siatkę na materiał (drzwiczki, okno dygestorium i zawór zostają osobno)
  const MERGED = [bench.group, HOOD.group, CAB.group].map((g) => mergeStatic(g));
  function fromCupboard(v, spot) {
    const cb = bench.cupboards.reduce((a, c) => (Math.abs(c.x - spot.x) < Math.abs(a.x - spot.x) ? c : a), bench.cupboards[0]); cb.hold = 2.2;
    v.pos.set(cb.x, cb.y + cb.floors[0], cb.z + 0.12); v.home.copy(v.pos); v.group.position.copy(v.pos);
    // drzwiczki otwierają się 0,35 s, potem lot; to jedna czynność od początku (zapis czeka, a wymuszony bierze cel)
    C.flight(v, spot, new THREE.Quaternion(), 1.0, () => { v.home.copy(spot); }, 0.35); v.anim.dest = spot.clone();
  }
  // stojaki na probówki: gniazda (lokalnie), probówki trzymane w gniazdach
  const racks = []; let nextR = 1;
  function addRack(pos, nTubes = 0) {
    const o = makeRack(), r = { id: nextR++, pos: pos.clone().setY(TOP), obj: o, tubes: new Map() };
    o.group.position.copy(r.pos); o.group.traverse((x) => { if (x.isMesh) x.userData.rackId = r.id; }); scene.add(o.group); racks.push(r);
    for (let i = 0; i < nTubes; i++) { const v = makeVessel('tube', { pos: slotPos(r, i) }); putInRack(v, r, i); }
    return r;
  }
  const slotPos = (r, i) => new THREE.Vector3(r.pos.x + r.obj.slots[i].x, r.pos.y + r.obj.base, r.pos.z + r.obj.slots[i].z);
  // wyjęcie z gniazda: wpis stojaka znika tylko wtedy, gdy należy do tej probówki
  function unrack(v) { if (!v.inRack) return; const { r, i } = v.inRack; if (r.tubes.get(i) === v.id) r.tubes.delete(i); v.inRack = null; }
  function putInRack(v, r, i) { unrack(v); v.inRack = { r, i }; r.tubes.set(i, v.id); v.pos.copy(slotPos(r, i)); v.home.copy(v.pos); v.onBurner = false; }
  function freeSlotNear(p, v) { let best = null, bd = 0.018; for (const r of racks) r.obj.slots.forEach((s, i) => { const q = slotPos(r, i), d = Math.hypot(q.x - p.x, q.z - p.z); const occ = r.tubes.get(i); if (d < bd && (!occ || occ === v.id)) { bd = d; best = { r, i }; } }); return best; }
  function pickRack() { const hits = C.ray.intersectObjects(racks.map((r) => r.obj.group), true); for (const h of hits) { const r = racks.find((x) => x.id === h.object.userData.rackId); if (r) return r; } return null; }
  function removeRack(r) { for (const [, vid] of r.tubes) { const v = C.byId(vid); if (v) v.inRack = null; } scene.remove(r.obj.group); racks.splice(racks.indexOf(r), 1); }
  function hoodUI() {
    const box = $('hoodBox'); if (!box) return;
    const kids = [], fan = el('button', { type: 'button', textContent: hoodFan ? T('Wyłącz wyciąg', 'Turn the extraction off') : T('Włącz wyciąg', 'Turn the extraction on') }); fan.onclick = () => { hoodFan = !hoodFan; S.hoodFan = hoodFan; save(); hoodUI(); };
    const ss = el('input', { type: 'range', min: 0, max: 0.75, step: 0.01, value: HOOD.sash }), so = el('output', { textContent: `${Math.round(HOOD.sash * 100)} cm` }); ss.oninput = () => { HOOD.setSash(+ss.value); S.sash = HOOD.sash; so.textContent = `${Math.round(HOOD.sash * 100)} cm`; save(); };
    const cab = el('button', { type: 'button', textContent: S.cabOpen ? T('Zamknij szafę z odczynnikami', 'Close the reagent cabinet') : T('Otwórz szafę z odczynnikami', 'Open the reagent cabinet') }); cab.onclick = () => { S.cabOpen = !S.cabOpen; save(); hoodUI(); };
    kids.push(el('h3', { className: 'chemH', textContent: T('Dygestorium', 'Fume hood') }), el('div', { className: 'btns' }, fan), el('div', { className: 'chemRow' }, el('span', { textContent: T('Okno', 'Sash') }), ss, so), el('div', { id: 'hoodStats' }));
    kids.push(el('h3', { className: 'chemH', textContent: T('Szafa na odczynniki', 'Reagent cabinet') }), el('div', { className: 'btns' }, cab));
    kids.push(el('h3', { className: 'chemH', textContent: T('Powietrze w pracowni (60 m³)', 'Air in the lab (60 m³)') }), el('div', { id: 'airStats' }));
    kids.push(el('p', { className: 'note', textContent: T('Gazy i pary z otwartych naczyń trafiają do powietrza pracowni; z naczyń w dygestorium zabiera je wyciąg (900 m³/h), jeśli prędkość w otworze okna wystarcza (ok. 0,4 m/s). Wentylacja wymienia powietrze ok. 2 razy na godzinę, wyciąg dygestorium dużo szybciej. NDS — najwyższe dopuszczalne stężenie (8 h), NDSCh — chwilowe (15 min).', 'Gases and vapours from open vessels go into the lab air; from vessels in the fume hood the extraction (900 m³/h) takes them away if the air speed in the sash opening is high enough (about 0.4 m/s). Ventilation changes the air about twice an hour, the hood much faster. OEL — 8-hour limit, STEL — 15-minute limit.') }));
    box.replaceChildren(...kids); airStats();
  }
  function airStats() {
    const hs = $('hoodStats'), as = $('airStats'); if (!hs || !as) return;
    const vf = faceV(); hs.replaceChildren(C.statRows([[T('Prędkość w otworze', 'Face velocity'), hoodFan ? (vf === Infinity ? T('okno zamknięte', 'sash closed') : `${num(vf, 2)} m/s`) : T('wyciąg wyłączony', 'extraction off')], [T('Wychwyt oparów', 'Capture'), hoodFan ? `${Math.round(captureEff(vf) * 100)} %` : '0 %']]));
    const rows = air.rows().filter((q) => q.c > 1e-6 || q.k === 'Cl2' || q.k === 'Hg');
    as.replaceChildren(C.statRows(rows.map((q) => [`${q.f} (${T(q.name, q.nameEn)})`, `${num(q.c, q.c < 0.1 ? 3 : 1)} mg/m³ · ${T('NDS', 'OEL')} ${q.nds}${q.frac > 1 ? T(' — PRZEKROCZONE!', ' — EXCEEDED!') : ''}`])));
  }
}
