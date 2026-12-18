// Laboratorium chemiczne — wskazywanie i przeciąganie myszą, klawisze, kamera.
// Część laboratorium (chemistry.js): kontekst C (context.js) — nazwy innych części rozpakowane na początku,
// a te, które powstają później albo się zmieniają, jako C.nazwa; swoje udostępnia przez share.
import * as THREE from '../../../vendor/three/three.module.js';
import { STIRRER } from '../../models/chem/instruments.js';
import { ATTACH } from '../../models/chem/stand.js';
import { T } from '../building-materials/lang.js';
import { onGestureEnd, onFocusLoss } from '../../core/gesture.js';
import { share } from './context.js';

export function createInput(C) {
  const { $, BURNER_POS, CAB_X, CAB_Z, HOOD_X, PLAY, TOP, TRIPOD, UP, byId, camera, el, freeSlotNear, glassOf,
    onStirrer, onSurface, pickRack, putInRack, racks, radiusOf, removeVessel, rigs, stage, status, stirrers, vessels,
    world } = C;
  share(C, { benchPoint: () => benchPoint, pickStand: () => pickStand, pickVessel: () => pickVessel, pointer: () => pointer, CAMS: () => CAMS, cv: () => cv, drag: () => drag, moveKeys: () => moveKeys, orbit: () => orbit,
    ray: () => ray, setCam: () => setCam },
    { drag: (v) => { drag = v; } });

  /* ---------------- wskazywanie i przeciąganie ---------------- */
  const cv = stage.renderer.domElement, ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  ray.layers.enable(1);   // szkło butelek z półek (oryginały pod instancjami — shelfGlass)
  function pointer(e) { const r = cv.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera); }
  // raycaster trafia też w niewidoczne siatki (pusta ciecz, schowana wstążka) — liczą się tylko widoczne
  const shown = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  function pickVessel() { const hits = ray.intersectObjects(world.children, true); for (const h of hits) { if (!shown(h.object) || h.object.isInstancedMesh) continue; const v = byId(h.object.userData.vid); if (v) return v; } return null; }
  function pickStand() { const hits = ray.intersectObjects(rigs.root.children, true); for (const h of hits) { if (!shown(h.object)) continue; const st = rigs.stands.find((x) => x.id === h.object.userData.standId); if (st) return { st, d: h.distance }; const th = rigs.thermos.find((x) => x.id === h.object.userData.thermoId); if (th) return { th, d: h.distance }; } const hs = ray.intersectObjects(stirrers.map((m) => m.obj.group), true); for (const h of hs) { const m = stirrers.find((x) => x.id === h.object.userData.stirId); if (m) return { m }; } return null; }
  function benchPoint() { const p = new THREE.Vector3(); return ray.ray.intersectPlane(new THREE.Plane(UP, -TOP), p) ? p : null; }
  let drag = null;
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => {
    if (PLAY) return;   // tryb gry: obsługa myszy w play.js
    cv.setPointerCapture(e.pointerId); pointer(e);
    const v = e.button === 0 ? pickVessel() : null, o = e.button === 0 && !v ? pickStand() : null, rk = e.button === 0 && !v && !o ? pickRack() : null;
    drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, v, st: o && o.st, m: o && o.m, rk, moved: false };
    if (v) C.select(v); else if (o && o.st) C.selectStand(o.st); else if (o && o.th && o.th.in) C.select(byId(o.th.in));
  });
  cv.addEventListener('pointermove', (e) => {
    if (PLAY) return;
    pointer(e); if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4) drag.moved = true;
    if (!drag.moved) return;
    if (drag.m) {
      const p0 = benchPoint(); if (!p0) return; const q0 = onSurface(p0, 0.1, 0.03, 0.15), m = drag.m, nx = q0.x, nz = q0.z, dx = nx - m.pos.x, dz = nz - m.pos.z;
      for (const v of vessels) if (onStirrer(v) === m) { v.pos.x += dx; v.pos.z += dz; v.home.copy(v.pos); }
      m.pos.set(nx, TOP, nz); m.obj.group.position.copy(m.pos); return;
    }
    if (drag.st) {
      const p = benchPoint(); if (!p) return; drag.st.pos.copy(onSurface(p, 0.1, 0.03, 0.1)); return;
    }
    if (drag.rk) {
      const p = benchPoint(); if (!p) return; const q = onSurface(p, 0.1, 0.08, 0.06); drag.rk.pos.copy(q); drag.rk.obj.group.position.copy(q); return;
    }
    if (drag.v && !drag.v.reagent && !drag.v.anim && !drag.v.burette) {
      if (drag.v.heldBy) { rigs.release(drag.v); C.vesselUI(); }
      drag.v.onV = null;
      const p0 = benchPoint(); if (!p0) return; const p = onSurface(p0, 0.08, 0.08, 0.06);
      // probówka nad wolnym gniazdem stojaka — wchodzi do niego
      if (drag.v.gid === 'tube') { const s = freeSlotNear(p, drag.v); if (s) { putInRack(drag.v, s.r, s.i); return; } if (drag.v.inRack) { drag.v.inRack.r.tubes.delete(drag.v.inRack.i); drag.v.inRack = null; } }
      if (racks.some((r) => Math.abs(p.x - r.pos.x) < 0.1 + radiusOf(drag.v) && Math.abs(p.z - r.pos.z) < 0.05 + radiusOf(drag.v))) return;
      const nearB = Math.hypot(p.x - TRIPOD.x, p.z - TRIPOD.z) < 0.09, ms = stirrers.find((m) => Math.hypot(p.x - m.pos.x, p.z - m.pos.z) < 0.07);
      const q = nearB ? TRIPOD.clone() : ms ? ms.pos.clone().setY(ms.pos.y + STIRRER.top) : p.setY(TOP); if (!nearB && q.distanceTo(BURNER_POS) < 0.13) return;
      if (!ms && stirrers.some((m) => Math.hypot(q.x - m.pos.x, q.z - m.pos.z) < 0.14 + radiusOf(drag.v))) return;
      if (drag.v.g.def.kind !== 'funnel' && vessels.some((o) => o !== drag.v && !o.reagent && !o.heldBy && !o.burette && !o.onV && Math.hypot(o.pos.x - q.x, o.pos.z - q.z) < radiusOf(o) + radiusOf(drag.v) + 0.005)) return;
      if (nearB && vessels.some((o) => o !== drag.v && o.onBurner)) return;
      drag.v.pos.copy(q); drag.v.onBurner = nearB; drag.v.home.copy(q);
      return;
    }
    orbit.yaw -= dx * 0.005; orbit.pitch = Math.max(0.02, Math.min(1.45, orbit.pitch + dy * 0.004));
  });
  onGestureEnd(cv, () => { drag = null; }, { up: false });   // gest przerwany: naczynie zostaje, gdzie jest
  cv.addEventListener('pointerup', () => {
    if (PLAY) return;
    // naczynie upuszczone przy wolnym uchwycie statywu — chwyta je
    const d = drag; drag = null;
    if (d && d.v && d.moved && d.v.g.def.kind === 'funnel') { const o = glassOf().find((x) => x !== d.v && !x.burette && x.g.def.kind !== 'funnel' && Math.hypot(x.pos.x - d.v.pos.x, x.pos.z - d.v.pos.z) < x.g.rim.r + 0.02); if (o) { rigs.release(d.v); d.v.onV = o.id; C.vesselUI(); return; } }
    if (d && d.v && d.moved && !d.v.reagent) { const n = rigs.nearAtt(d.v.pos, d.v); if (n && rigs.hold(n.st, n.a, d.v)) { status(T(`${d.v.name} w uchwycie: ${T(ATTACH[n.a.kind].name, ATTACH[n.a.kind].nameEn).toLowerCase()}.`, `${d.v.name} in the ${ATTACH[n.a.kind].nameEn.toLowerCase()}.`)); C.vesselUI(); C.standUI(); } }
  });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.min(6, Math.max(0.12, orbit.dist * Math.exp(e.deltaY * 0.0011))); }, { passive: false });
  const held = new Set();
  addEventListener('keyup', (e) => held.delete(e.code)); onFocusLoss(() => held.clear());
  addEventListener('keydown', (e) => {
    if (e.target.closest('input,select,textarea')) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) held.add(e.code);
    if ((e.code === 'Delete' || e.code === 'Backspace') && C.selected && !C.selected.reagent && !C.selected.anim) removeVessel(C.selected);
    if (e.code === 'KeyH') document.querySelectorAll('[data-window]').forEach((p) => p.classList.toggle('hidden-panel'));
  });

  /* ---------------- kamera ---------------- */
  const orbit = { target: new THREE.Vector3(0.1, TOP + 0.12, 0.05), dist: 1.15, yaw: 0.18, pitch: 0.3 };
  const CAMS = { [T('Stół', 'Bench')]: { yaw: 0.18, pitch: 0.3, dist: 1.15, t: [0.1, TOP + 0.12, 0.05] }, [T('Palnik', 'Burner')]: { yaw: 0.25, pitch: 0.22, dist: 0.6, t: [BURNER_POS.x, TOP + 0.17, BURNER_POS.z] }, [T('Dygestorium', 'Fume hood')]: { yaw: 0, pitch: 0.2, dist: 1.5, t: [HOOD_X, TOP + 0.4, 0] }, [T('Szafa', 'Cabinet')]: { yaw: 0, pitch: 0.12, dist: 1.8, t: [CAB_X, 1.0, CAB_Z] }, [T('Półki', 'Shelves')]: { yaw: 0, pitch: 0.12, dist: 1.9, t: [0, TOP + 0.45, -0.2] }, [T('Naczynie', 'Vessel')]: 'sel' };
  const setCam = (v) => { if (v === 'sel') { if (!C.selected) return; orbit.target.copy(C.selected.pos).add(new THREE.Vector3(0, C.selected.g.def.H * 0.5, 0)); orbit.dist = Math.max(0.22, C.selected.g.def.H * 3.2); orbit.pitch = 0.18; return; } Object.assign(orbit, { yaw: v.yaw, pitch: v.pitch, dist: v.dist }); orbit.target.set(...v.t); };
  $('cams').replaceChildren(...Object.entries(CAMS).map(([k, v]) => { const b = el('button', { type: 'button', textContent: k }); b.onclick = () => setCam(v); return b; }));
  const fwd = new THREE.Vector3(), side = new THREE.Vector3();
  function moveKeys(dt) { const f = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0), s = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0); if (!f && !s) return; fwd.set(-Math.sin(orbit.yaw), 0, -Math.cos(orbit.yaw)); side.set(-fwd.z, 0, fwd.x); const v = Math.max(0.3, orbit.dist) * 0.7 * dt; orbit.target.addScaledVector(fwd, f * v).addScaledVector(side, s * v); }
}
