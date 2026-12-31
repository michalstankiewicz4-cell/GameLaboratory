// Plac budowy (środowisko ląd; BuildKit, js/models/building/): wspólne dla laboratorium materiałów budowlanych
// (labs/building-materials.html) i sceny (zachowanie „budowanie”, js/scene/building.js). Wskazywanie promieniem (element,
// lico z tynkiem, płyta fundamentowa), duch elementu na kursorze, lica muru z warstwami wykończenia (tynk gipsowy, farba —
// createFinish) i narzędzia na nich, schnięcie w czasie (behaviors/building/curing.js przez finish.js). Wszystko
// w układzie grupy placu (group — wierzch płyty na y = 0); promień podaje się w tym układzie.
//   createSite({ group, slab, builder }) → {
//     pick(ray, withFinish) → { point, normal, el, fin } | null     trafienie: element, lico z tynkiem albo płyta
//     ghost(sel | null), showGhost(kandydat)                        duch elementu (zielony — można, czerwony — nie)
//     surfaces (Map lico → { f, used: { kg, l }, … }), surfaceFor(cegła, N), remove(element) — zdjęcie razem z jego tynkiem, tool(trafienie, dt, narzędzie, { thick, rgb }) → { why, s }
//     endStroke(), tick(dtSim), finishArea() → { plaster, paint, wet, kg, l }, clearFinish() }
//   sel: { kind: 'brick', type, fmt, rot } | { kind: 'board', species, t, w, L, rot, edge } | { kind: 'floor', type, rot }
import * as THREE from '../../../../vendor/three/three.module.js';
import * as BK from '../../../models/building/index.js';

export const ENVIRONMENTS = ['land'];
const axisN = (n) => (Math.abs(n.x) > Math.abs(n.z) ? new THREE.Vector3(Math.sign(n.x), 0, 0) : new THREE.Vector3(0, 0, Math.sign(n.z)));
const faceOf = (e, N) => { const b = e.box; return N.x > 0.5 ? b.max.x : N.x < -0.5 ? b.min.x : N.z > 0.5 ? b.max.z : b.min.z; };

export function createSite({ group, slab, builder: B }) {
  const SURF = new Map();
  const _inv = new THREE.Matrix3();

  /* ---------------- duch elementu na kursorze ---------------- */
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0x55dd77, transparent: true, opacity: 0.45, depthWrite: false, emissive: 0x113311 });
  let ghostObj = null;
  function ghost(sel) {
    if (ghostObj) { group.remove(ghostObj); BK.releaseBoard(ghostObj); ghostObj = null; }
    if (!sel) return;
    const g = sel.kind === 'brick' ? new THREE.Mesh(BK.brickGeometry(sel.type, sel.fmt), ghostMat) : sel.kind === 'board' ? new THREE.Mesh(BK.board(sel.species, sel.t, sel.w, sel.L).geometry, ghostMat) : BK.floorTile(sel.type);
    g.traverse((o) => { if (o.isMesh) { o.material = ghostMat; o.castShadow = false; o.raycast = () => {}; } });
    g.visible = false; ghostObj = g; group.add(g);
  }
  function showGhost(c) {
    if (!ghostObj) return;
    if (!c || !c.box) { ghostObj.visible = false; return; }
    ghostObj.visible = true; ghostMat.color.set(c.ok ? 0x55dd77 : 0xdd5544); ghostMat.emissive.set(c.ok ? 0x113311 : 0x331111);
    if (c.kind === 'brick') { const g = BK.brickGeometry(c.type, c.fmt); if (ghostObj.geometry !== g) ghostObj.geometry = g; ghostObj.position.copy(c.box.getCenter(new THREE.Vector3())); ghostObj.rotation.set(0, c.rot % 2 ? Math.PI / 2 : 0, 0); }   // podpowiedź może zmienić format
    else if (c.kind === 'board') { ghostObj.rotation.order = 'YXZ'; ghostObj.rotation.set(c.edge ? Math.PI / 2 : 0, c.rot % 2 ? Math.PI / 2 : 0, 0); ghostObj.position.copy(c.pos); }
    else { ghostObj.position.copy(c.pos); ghostObj.rotation.set(0, c.rot % 2 ? Math.PI / 2 : 0, 0); }
  }

  /* ---------------- wskazywanie ---------------- */
  const ray = new THREE.Raycaster();
  // trafienie: element (cegła, deska, posadzka), lico z tynkiem albo płyta; punkt i normalna w układzie grupy placu
  function pick(r, withFinish = false) {
    ray.ray.copy(r);
    group.updateMatrixWorld(true);
    const toLocal = group.matrixWorld.clone().invert();
    ray.ray.applyMatrix4(group.matrixWorld);   // promień w układzie grupy → świat (siatki liczą trafienie w świecie)
    const objs = [...B.els.map((e) => e.mesh), slab, ...(withFinish ? [...SURF.values()].map((s) => s.f.mesh) : [])];
    const hits = ray.intersectObjects([...objs, B.mortarMesh], true);
    for (const h of hits) { h.point.applyMatrix4(toLocal); }
    let h = hits[0];
    const normalOf = (q) => (q.face ? q.face.normal.clone().applyMatrix3(_inv.getNormalMatrix(toLocal.clone().multiply(q.object.matrixWorld))).normalize() : new THREE.Vector3(0, 1, 0));
    if (h && h.object === B.mortarMesh) {   // spoina: przy licu (cofnięta 3 mm) — to lico muru; inaczej — co jest za nią
      const n = normalOf(h), N = axisN(n);
      if (withFinish && Math.abs(n.y) < 0.5) { const c = N.x ? h.point.x : h.point.z, e = B.els.find((q) => q.kind === 'brick' && Math.abs(faceOf(q, N) - c) < 0.0045 * 1.01 + 0.0001); if (e) return { point: h.point.clone().addScaledVector(N, Math.abs(faceOf(e, N) - c)), normal: N, el: e, fin: null }; }
      h = hits.find((q) => q.object !== B.mortarMesh);
    }
    if (!h) return null;
    const n = normalOf(h);
    let el2 = null; for (let o = h.object; o && !el2; o = o.parent) el2 = o.userData && o.userData.el ? o.userData.el : null;
    let fin = null; for (let o = h.object; o && !fin; o = o.parent) if (o.userData && o.userData.finish) fin = [...SURF.values()].find((s) => s.f.mesh === o);
    return { point: h.point.clone(), normal: n, el: el2, fin };
  }

  /* ---------------- wykończenie: lica muru ---------------- */
  // lico = płaszczyzna pionowa (oś x albo z, zwrot, położenie) — prostokąty podkładu z cegieł, których ściana na niej leży
  function surfaceFor(e, N) {
    const c = faceOf(e, N), key = `${N.x}:${N.z}:${c.toFixed(3)}`;
    const on = B.els.filter((q) => q.kind === 'brick' && Math.abs(faceOf(q, N) - c) < 0.002);
    const V = new THREE.Vector3(0, 1, 0), U = new THREE.Vector3().crossVectors(V, N);   // U × V = N: U w prawo, patrząc na lico
    const uOf = (p) => p.clone().dot(U), j = 0.005;
    const rects = on.map((q) => { const a = uOf(q.box.min), b = uOf(q.box.max); return [Math.min(a, b) - j, q.box.min.y - j, Math.max(a, b) + j, q.box.max.y + j]; });
    const u0 = Math.min(...rects.map((r) => r[0])), u1 = Math.max(...rects.map((r) => r[2])), v0 = Math.max(0, Math.min(...rects.map((r) => r[1]))), v1 = Math.max(...rects.map((r) => r[3]));
    // podpis: wszystkie prostokąty podłoża (przełożone cegły o tej samej liczbie i obwiedni — nowa maska podparcia)
    const sig = rects.map((r) => r.map((x) => x.toFixed(3)).join(',')).sort().join(';');
    const old = SURF.get(key); if (old && old.sig === sig) return old;
    const origin = U.clone().multiplyScalar(u0).add(new THREE.Vector3(0, v0, 0)).setComponent(N.x ? 0 : 2, c);   // róg lica: u0, v0 na płaszczyźnie
    const f = BK.createFinish({ origin, U, V, N, W: u1 - u0, H: v1 - v0, rects: rects.map((r) => [r[0] - u0, r[1] - v0, r[2] - u0, r[3] - v0]) });
    if (old) {   // ściana zmieniła się: przepisz tynk i farbę ze starego lica (po położeniu w świecie), tylko tam, gdzie jest podłoże
      const o = old.f, F = f.fields, O = o.fields, du = old.u0 - u0, dv = old.v0 - v0;
      for (let jj = 0; jj < f.nv; jj++) for (let ii = 0; ii < f.nu; ii++) { const ui = Math.round(ii - du / 0.005), vj = Math.round(jj - dv / 0.005); if (ui < 0 || vj < 0 || ui >= o.nu || vj >= o.nv) continue; const k = jj * f.nu + ii, ko = vj * o.nu + ui; if (!F.back[k]) continue; for (const a of ['t', 'rh', 'w', 'age', 'c', 'pr', 'pg', 'pb', 'pw']) F[a][k] = O[a][ko]; }
      group.remove(o.mesh); o.dispose(); f.refresh(); if (o.wet) f.wake();
    }
    group.add(f.mesh);
    const s = { key, sig, f, u0, v0, U, V, N, used: { kg: 0, l: 0 } }; if (old) s.used = old.used; SURF.set(key, s); return s;
  }
  // element (i cegły, które straciły podparcie) zdjęty z muru razem z tynkiem i farbą na jego licu: lica, na których leżał, dostają nową maskę podłoża,
  // a lico bez cegieł znika (tynk nad pozostałymi cegłami zostaje)
  function remove(e) {
    const gone = B.remove(e).filter((q) => q.kind === 'brick');
    const hit = [...SURF.values()].filter((s) => gone.some((q) => Math.abs(faceOf(q, s.N) - (s.N.x ? s.f.origin.x : s.f.origin.z)) < 0.002));
    for (const s of hit) {
      const c = s.N.x ? s.f.origin.x : s.f.origin.z, q = B.els.find((x) => x.kind === 'brick' && Math.abs(faceOf(x, s.N) - c) < 0.002);
      if (stroke && stroke.s === s) stroke = null;
      if (q) surfaceFor(q, s.N); else { group.remove(s.f.mesh); s.f.dispose(); SURF.delete(s.key); }
    }
  }
  // narzędzie w trafieniu (pociągnięcie: kierunek z poprzedniego punktu); why — dlaczego nie działa (po polsku, jak finish.js)
  let stroke = null;
  function tool(h, dt, name, { thick = 0.01, rgb = [239, 233, 220] } = {}) {
    if (!h) return { why: '' };
    let s = h.fin;
    if (!s) { if (!h.el || h.el.kind !== 'brick' || Math.abs(h.normal.y) > 0.5) return { why: 'Narzędzia działają na licu muru z cegieł.' }; s = surfaceFor(h.el, axisN(h.normal)); }
    const rel = h.point.clone().sub(s.f.origin), u = rel.dot(s.U), v = rel.dot(s.V);
    const du = stroke && stroke.s === s ? u - stroke.u : 0, dv = stroke && stroke.s === s ? v - stroke.v : 0;
    const r = s.f.brush(name, u, v, du || 0.001, dv, dt, { thick, rgb });
    s.used.kg += r.kg; s.used.l += r.l; stroke = { s, u, v };
    s.f.refresh();
    return { why: r.why || '', s };
  }
  function tick(sdt) { for (const s of SURF.values()) if (s.f.wet) { s.f.tick(sdt); s.f.refresh(); } }
  function finishArea() {
    let plaster = 0, paint = 0, wet = 0, kg = 0, l = 0;
    for (const s of SURF.values()) { const a = s.f.area(); plaster += a.plaster; paint += a.paint; wet += a.wet; kg += s.used.kg; l += s.used.l; }
    return { plaster, paint, wet, kg, l };
  }
  function clearFinish() { for (const s of SURF.values()) { group.remove(s.f.mesh); s.f.dispose(); } SURF.clear(); }
  return { pick, ghost, showGhost, surfaces: SURF, surfaceFor, remove, tool, endStroke: () => { stroke = null; }, tick, finishArea, clearFinish, axisN, faceOf };
}
