// BuildKit — układanie elementów i przyciąganie (snapowanie); używa go laboratorium materiałów budowlanych
// (labs/building-materials.html) i scena (prefabrykat building/masonry, js/scene/prefabs.js):
//   cegły: siatka murarska 65 mm w planie (cegła NF zajmuje 4 × 2 pola: 250 + spoina 10 = 260 = 4 × 65, 120 + 10 = 2 × 65),
//     warstwy co 75 mm (65 + spoina wsporna 10); kursor na wierzchu cegły — warstwa wyżej, na boku — ta sama warstwa obok,
//     na płycie — warstwa 0; cegła musi stać choć jednym polem na cegle niżej. Zaprawa: spoina wsporna pod każdą cegłą
//     (do połowy spoiny w stronę sąsiada, cofnięta 3 mm od lica tam, gdzie lico jest odkryte) i spoiny czołowe między
//     sąsiadami w warstwie (cofnięte 3 mm) — jedna bryła przeliczana po każdej zmianie;
//   deski: siatka 10 mm, leżą na tym, w co celuje kursor (płyta, cegła, inna deska), płasko albo na sztorc; deska z zapisu
//     też musi na czymś leżeć, a po usunięciu ostatniej podpory znika tak jak cegła;
//   posadzki: na płycie, siatka modułu (element + fuga), deski i panele z przesunięciem o 1/3 długości.
// Kolizje: prostopadłościany obrysów (bez stykających się ścian). createBuilder({ group }) → { candidate, place, remove, … }
// Zapis jako dane (lista elementów, zasób „masonry” — mur pod nazwą): encodeElements(els) → lista, placeElements(B, lista),
// exampleWall() → lista ściany przykładowej, buildMasonry(lista) → { group, builder } — model bez laboratorium.
import * as THREE from '../../../vendor/three/three.module.js';
import * as MAT from './materials.js';
import * as ELS from './elements.js';

const BK = { ...MAT, ...ELS };   // dane i bryły BuildKit (bez index.js — on eksportuje ten plik)

const { MODULE: M, COURSE, JOINT } = BK;
const key = (i, j, k) => `${i},${j},${k}`;

export function createBuilder({ group }) {
  const els = [], cells = new Map();   // pole (i, j, warstwa) → cegła
  const mortarMesh = new THREE.Mesh(new THREE.BufferGeometry(), BK.mortarMat()); mortarMesh.castShadow = mortarMesh.receiveShadow = true; mortarMesh.userData.mortar = true; group.add(mortarMesh);
  let mortarL = 0, seq = 0;
  // obrys cegły w polach: rot 0 — długość wzdłuż x
  const footprint = (fmt, rot) => { const n = BK.FORMATS[fmt].cells; return rot % 2 ? [2, n] : [n, 2]; };
  const brickBox = (e) => { const x0 = e.i * M + JOINT / 2, z0 = e.j * M + JOINT / 2, y0 = e.k * COURSE + JOINT; return new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x0 + e.nx * M - JOINT, y0 + BK.BRICK.H, z0 + e.nz * M - JOINT)); };
  const overlaps = (box, skip) => els.some((e) => e !== skip && e.box.clone().expandByScalar(-0.0008).intersectsBox(box.clone().expandByScalar(-0.0008)));
  const axisN = (n) => { const a = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)], m = Math.max(...a); return a[0] === m ? new THREE.Vector3(Math.sign(n.x), 0, 0) : a[1] === m ? new THREE.Vector3(0, Math.sign(n.y), 0) : new THREE.Vector3(0, 0, Math.sign(n.z)); };

  /* ---------------- kandydat do postawienia ---------------- */
  // hit: { point, normal (świat), el (element albo null — płyta) }; sel: { kind, type, fmt, rot, … }
  function candidate(hit, sel) {
    if (!hit) return null;
    if (sel.kind === 'brick') return brickCand(hit, sel);
    if (sel.kind === 'board') return boardCand(hit, sel);
    if (sel.kind === 'floor') return floorCand(hit, sel);
    return null;
  }
  function brickCand(hit, sel) {
    const [nx, nz] = footprint(sel.fmt, sel.rot), n = axisN(hit.normal), P = hit.point;
    let k = 0, i0, j0;
    const center = (v, cnt) => Math.round(v / M - cnt / 2);
    if (hit.el && hit.el.kind === 'brick') {
      const e = hit.el;
      if (n.y > 0.5) { k = e.k + 1; i0 = center(P.x, nx); j0 = center(P.z, nz); }
      else if (n.y < -0.5) { k = e.k - 1; i0 = center(P.x, nx); j0 = center(P.z, nz); }
      else {
        k = e.k;
        if (n.x > 0.5) { i0 = e.i + e.nx; j0 = center(P.z, nz); } else if (n.x < -0.5) { i0 = e.i - nx; j0 = center(P.z, nz); }
        else if (n.z > 0.5) { j0 = e.j + e.nz; i0 = center(P.x, nx); } else { j0 = e.j - nz; i0 = center(P.x, nx); }
      }
    } else if (!hit.el) { i0 = center(P.x, nx); j0 = center(P.z, nz); }
    else return { ok: false, why: 'Cegły układa się na płycie fundamentowej albo na cegłach.' };
    return validate({ kind: 'brick', type: sel.type, fmt: sel.fmt, rot: sel.rot, i: i0, j: j0, k, nx, nz });
  }
  // sprawdzenie cegły w polach (i, j, k): wolne pola, podparcie, kolizje — także dla podpowiedzi wzoru wiązania
  function validate(c) {
    const { i: i0, j: j0, k, nx, nz } = c;
    c.box = brickBox(c);
    if (k < 0) return { ...c, ok: false, why: 'Pod płytą nie da się murować.' };
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) if (cells.has(key(i0 + a, j0 + b, k))) return { ...c, ok: false, why: 'Tu już leży cegła.' };
    if (k > 0) { let sup = 0; for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) if (cells.has(key(i0 + a, j0 + b, k - 1))) sup++; if (!sup) return { ...c, ok: false, unsupported: true, why: 'Cegła nie ma podparcia — pod nią musi być cegła niższej warstwy.' }; c.support = sup / (nx * nz); }
    if (overlaps(c.box)) return { ...c, ok: false, why: 'Koliduje z innym elementem.' };
    return { ...c, ok: true };
  }
  function boardCand(hit, sel) {
    const [t, w, L] = [sel.t, sel.w, sel.L], dims = sel.edge ? [L, w, t] : [L, t, w], sx = sel.rot % 2 ? dims[2] : dims[0], sz = sel.rot % 2 ? dims[0] : dims[2], sy = dims[1];
    const n = axisN(hit.normal); if (n.y < 0.5) return { kind: 'board', ok: false, why: 'Deskę kładzie się na poziomej powierzchni (wierzch płyty, cegły, deski).', box: null };
    const snap = (v) => Math.round(v / 0.01) * 0.01, cx = snap(hit.point.x), cz = snap(hit.point.z), y0 = hit.point.y;
    const box = new THREE.Box3(new THREE.Vector3(cx - sx / 2, y0, cz - sz / 2), new THREE.Vector3(cx + sx / 2, y0 + sy, cz + sz / 2));
    const c = { kind: 'board', species: sel.species, t, w, L, rot: sel.rot, edge: !!sel.edge, box, pos: new THREE.Vector3(cx, y0 + sy / 2, cz) };
    return checkBoard(c);
  }
  // czy deska na czymś leży: spód na płycie albo na wierzchu innego elementu (choć częścią)
  const rests = (box, skip) => box.min.y < 0.005 || els.some((q) => q !== skip && Math.abs(q.box.max.y - box.min.y) < 0.005 && q.box.min.x < box.max.x - 1e-4 && q.box.max.x > box.min.x + 1e-4 && q.box.min.z < box.max.z - 1e-4 && q.box.max.z > box.min.z + 1e-4);
  // deska i posadzka na swoim miejscu: kolizje i wysokość (ręką i z zapisu)
  function checkBoard(c) {
    if (c.box.min.y < -0.001) return { ...c, ok: false, why: 'Deska nie leży pod płytą.' };
    if (!rests(c.box)) return { ...c, ok: false, unsupported: true, why: 'Deska nie ma na czym leżeć.' };
    if (overlaps(c.box)) return { ...c, ok: false, why: 'Koliduje z innym elementem.' };
    return { ...c, ok: true };
  }
  function checkFloor(c) {
    const F = BK.FLOORS[c.type];
    if (Math.abs(c.pos.y) > 0.001) return { ...c, ok: false, why: 'Posadzkę układa się na płycie.' };
    if (overlaps(c.box.clone().expandByScalar(Math.max(0, F.joint / 2 - 0.0002)))) return { ...c, ok: false, why: 'Koliduje z innym elementem (z fugą).' };
    return { ...c, ok: true };
  }
  function floorCand(hit, sel) {
    const F = BK.FLOORS[sel.type], n = axisN(hit.normal);
    if (hit.el || n.y < 0.5) return { kind: 'floor', ok: false, why: 'Posadzkę układa się na płycie.', box: null };
    const along = F.L + F.joint, across = F.W + F.joint, rx = sel.rot % 2, mx = rx ? across : along, mz = rx ? along : across;
    const stx = !rx && F.stagger ? mx / 3 : mx, stz = rx && F.stagger ? mz / 3 : mz;
    const cx = (Math.floor(hit.point.x / stx) + 0.5) * stx, cz = (Math.floor(hit.point.z / stz) + 0.5) * stz;
    const sx = rx ? F.W : F.L, sz = rx ? F.L : F.W;
    const box = new THREE.Box3(new THREE.Vector3(cx - sx / 2, 0, cz - sz / 2), new THREE.Vector3(cx + sx / 2, F.t, cz + sz / 2));
    const c = { kind: 'floor', type: sel.type, rot: sel.rot, box, pos: new THREE.Vector3(cx, 0, cz) };
    return checkFloor(c);
  }

  /* ---------------- stawianie i usuwanie ---------------- */
  // kandydat sprawdzony jeszcze raz w chwili stawiania (mógł być użyty albo coś stanęło na jego miejscu); fresh — sprawdzony przed chwilą
  function place(c, { variant, fresh = false } = {}) {
    if (!c || !c.ok) return null;
    if (!fresh && !(c.kind === 'brick' ? validate(c) : c.kind === 'board' ? checkBoard(c) : checkFloor(c)).ok) return null;
    let mesh, e;
    if (c.kind === 'brick') {
      mesh = BK.brick(c.type, c.fmt, variant ?? (seq * 7 + c.i * 3 + c.j * 5 + c.k * 11) % 5);
      const C = c.box.getCenter(new THREE.Vector3()); mesh.position.copy(C); mesh.rotation.y = c.rot % 2 ? Math.PI / 2 : 0;
      e = { kind: 'brick', type: c.type, fmt: c.fmt, rot: c.rot, i: c.i, j: c.j, k: c.k, nx: c.nx, nz: c.nz, box: c.box, mass: mesh.userData.brick.mass };
      for (let a = 0; a < c.nx; a++) for (let b = 0; b < c.nz; b++) cells.set(key(c.i + a, c.j + b, c.k), e);
    } else if (c.kind === 'board') {
      mesh = BK.board(c.species, c.t, c.w, c.L);
      if (c.edge) mesh.rotation.x = Math.PI / 2;
      mesh.rotation.y = c.rot % 2 ? Math.PI / 2 : 0; mesh.rotation.order = 'YXZ'; mesh.position.copy(c.pos);
      e = { kind: 'board', species: c.species, t: c.t, w: c.w, L: c.L, rot: c.rot, edge: c.edge, box: c.box, mass: mesh.userData.board.mass, pos: c.pos.clone() };
    } else {
      mesh = BK.floorTile(c.type); mesh.position.copy(c.pos); mesh.rotation.y = c.rot % 2 ? Math.PI / 2 : 0;
      e = { kind: 'floor', type: c.type, rot: c.rot, box: c.box, mass: mesh.userData.floor.mass, pos: c.pos.clone() };
    }
    e.mesh = mesh; e.id = ++seq; mesh.traverse((o) => { o.userData.el = e; }); group.add(mesh); els.push(e);
    if (e.kind === 'brick') rebuildMortar();
    return e;
  }
  // usuwa element; cegły i deski wyżej, które straciły całe podparcie (ta sama zasada co validate i checkBoard), znikają razem z nim
  // → lista usuniętych (pierwszy — e)
  function remove(e) {
    const i = els.indexOf(e); if (i < 0) return [];
    const out = [];
    const drop = (q) => {
      const n = els.indexOf(q); if (n < 0) return;
      els.splice(n, 1); group.remove(q.mesh); if (q.kind === 'board') BK.releaseBoard(q.mesh); out.push(q);
      for (const u of els.filter((x) => x.kind === 'board' && Math.abs(x.box.min.y - q.box.max.y) < 0.005 && !rests(x.box, x))) drop(u);   // deski, które leżały tylko na nim
      if (q.kind !== 'brick') return;
      for (let a = 0; a < q.nx; a++) for (let b = 0; b < q.nz; b++) { const f = key(q.i + a, q.j + b, q.k); if (cells.get(f) === q) cells.delete(f); }
      const above = new Set();
      for (let a = 0; a < q.nx; a++) for (let b = 0; b < q.nz; b++) { const u = cells.get(key(q.i + a, q.j + b, q.k + 1)); if (u) above.add(u); }
      for (const u of above) {
        let sup = 0; for (let a = 0; a < u.nx; a++) for (let b = 0; b < u.nz; b++) if (cells.has(key(u.i + a, u.j + b, u.k - 1))) sup++;
        if (!sup) drop(u);
      }
    };
    drop(e);
    if (out.some((q) => q.kind === 'brick')) rebuildMortar();
    return out;
  }
  function clear() { for (const e of [...els]) { group.remove(e.mesh); if (e.kind === 'board') BK.releaseBoard(e.mesh); } els.length = 0; cells.clear(); rebuildMortar(); }
  // spoiny: wsporna pod każdą cegłą i czołowe między sąsiadami w warstwie
  function rebuildMortar() {
    const boxes = [], R = 0.003, H = JOINT / 2;
    const has = (i, j, k) => cells.has(key(i, j, k));
    const sideNeighbor = (e, side) => {   // czy po tej stronie (−x, +x, −z, +z) jest choć jedna cegła w warstwie
      if (side === 0) { for (let b = 0; b < e.nz; b++) if (has(e.i - 1, e.j + b, e.k)) return true; return false; }
      if (side === 1) { for (let b = 0; b < e.nz; b++) if (has(e.i + e.nx, e.j + b, e.k)) return true; return false; }
      if (side === 2) { for (let a = 0; a < e.nx; a++) if (has(e.i + a, e.j - 1, e.k)) return true; return false; }
      for (let a = 0; a < e.nx; a++) if (has(e.i + a, e.j + e.nz, e.k)) return true; return false;
    };
    for (const e of els) if (e.kind === 'brick') {
      const b = e.box, ext = [0, 1, 2, 3].map((s) => (sideNeighbor(e, s) ? H : -R));
      const x0 = b.min.x - ext[0], x1 = b.max.x + ext[1], z0 = b.min.z - ext[2], z1 = b.max.z + ext[3], y0 = e.k * COURSE;
      boxes.push([(x0 + x1) / 2, y0 + JOINT / 2, (z0 + z1) / 2, x1 - x0, JOINT, z1 - z0]);
      // czołowe: w stronę +x i +z, dla każdej sąsiedniej cegły — na długości wspólnej części, cofnięte na końcach
      const done = new Set();
      for (let b2 = 0; b2 < e.nz; b2++) { const o = cells.get(key(e.i + e.nx, e.j + b2, e.k)); if (o && !done.has(o)) { done.add(o); const za = Math.max(b.min.z, o.box.min.z) + R, zb = Math.min(b.max.z, o.box.max.z) - R; if (zb > za) boxes.push([b.max.x + JOINT / 2, y0 + JOINT + BK.BRICK.H / 2, (za + zb) / 2, JOINT, BK.BRICK.H, zb - za]); } }
      for (let a2 = 0; a2 < e.nx; a2++) { const o = cells.get(key(e.i + a2, e.j + e.nz, e.k)); if (o && !done.has(o)) { done.add(o); const xa = Math.max(b.min.x, o.box.min.x) + R, xb = Math.min(b.max.x, o.box.max.x) - R; if (xb > xa) boxes.push([(xa + xb) / 2, y0 + JOINT + BK.BRICK.H / 2, b.max.z + JOINT / 2, xb - xa, BK.BRICK.H, JOINT]); } }
    }
    mortarMesh.geometry.dispose(); mortarMesh.geometry = BK.boxesGeometry(boxes);
    mortarL = boxes.reduce((s, q) => s + q[3] * q[4] * q[5], 0) * 1000;
  }
  // zestawienie materiałów
  function quantities() {
    const q = { bricks: {}, brickMass: 0, mortarL, boards: 0, boardM3: 0, boardMass: 0, floors: {}, floorM2: 0, floorMass: 0 };
    for (const e of els) {
      if (e.kind === 'brick') { q.bricks[e.type] = (q.bricks[e.type] || 0) + (e.fmt === 1 ? 1 : e.fmt); q.brickMass += e.mass; }
      else if (e.kind === 'board') { q.boards++; q.boardM3 += e.t * e.w * e.L; q.boardMass += e.mass; }
      else { const F = BK.FLOORS[e.type]; q.floors[e.type] = (q.floors[e.type] || 0) + 1; q.floorM2 += F.L * F.W; q.floorMass += e.mass; }
    }
    q.mortarKg = mortarL * BK.MORTAR.dryKgPerL; q.mortarMass = mortarL / 1000 * BK.MORTAR.rho;
    return q;
  }
  return { candidate, validate, checkBoard, checkFloor, place, remove, clear, quantities, rebuildMortar, els, cells, mortarMesh, brickBox, footprint };
}

/* ---------------- dane: lista elementów (zapis w laboratorium, zasób „masonry”, prefabrykat sceny) ---------------- */
// element jako dane: cegła { k:'b', type, fmt, rot, i, j, c (warstwa) }, deska { k:'d', species, t, w, L, rot, edge, p },
// posadzka { k:'f', type, rot, p } (p — środek w metrach względem płyty, wierzch płyty na y = 0)
export function encodeElements(els) {
  return els.map((e) => (e.kind === 'brick' ? { k: 'b', type: e.type, fmt: e.fmt, rot: e.rot, i: e.i, j: e.j, c: e.k }
    : e.kind === 'board' ? { k: 'd', species: e.species, t: e.t, w: e.w, L: e.L, rot: e.rot, edge: e.edge, p: e.pos.toArray() }
      : { k: 'f', type: e.type, rot: e.rot, p: e.pos.toArray() }));
}
// element z zapisu jest poprawny: znany rodzaj, typ ze słownika (własny klucz), liczby skończone, obrót 0–3
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), fin = (v) => typeof v === 'number' && Number.isFinite(v);
const fmtOk = (f) => typeof f === 'number' && Object.hasOwn(BK.FORMATS, String(f));   // format cegły to liczba (1, 0.75, 0.5, 0.25), klucze FORMATS — jej zapis
const rotOk = (r) => Number.isInteger(r) && r >= 0 && r <= 3, posOk = (p) => Array.isArray(p) && p.length === 3 && Array.from(p).every((v) => fin(v) && Math.abs(v) < 100);
export function elementOk(q) {
  if (!q || typeof q !== 'object') return false;
  if (q.k === 'b') return own(BK.BRICKS, q.type) && fmtOk(q.fmt) && rotOk(q.rot) && [q.i, q.j, q.c].every((v) => Number.isInteger(v) && Math.abs(v) < 1e4);
  if (q.k === 'd') return own(BK.WOODS, q.species) && posOk(q.p) && rotOk(q.rot) && [q.t, q.w, q.L].every((v) => fin(v) && v > 0 && v < 20);
  if (q.k === 'f') return own(BK.FLOORS, q.type) && posOk(q.p) && rotOk(q.rot);
  return false;
}
// stawia elementy z listy (niepoprawne pomija — elementOk); zwraca liczbę postawionych
// te same zasady co przy układaniu ręką: bez kolizji, posadzka na wierzchu płyty (z fugą), deska nie pod płytą; cegła, której
// (deska), której podpora stoi na liście dalej, czeka na nią (na końcu, od dołu)
export function placeElements(B, list) {
  let n = 0; const later = [];
  const all = Array.isArray(list) ? list : [], low = (q) => (q.k === 'b' ? q.c * COURSE : q.p[1] - (q.edge ? q.w : q.t) / 2);
  for (let i = 0; i < all.length + later.length; i++) {
    if (i === all.length) later.sort((a, b) => low(a) - low(b));
    const q = i < all.length ? all[i] : later[i - all.length];
    if (!elementOk(q)) continue;
    if (q.k === 'b') {
      // ta sama kontrola co przy murowaniu ręką (nad płytą, wolne pole, podparcie, bez kolizji) — zły zapis nie postawi cegły w powietrzu
      const [nx, nz] = B.footprint(q.fmt, q.rot), c = B.validate({ kind: 'brick', type: q.type, fmt: q.fmt, rot: q.rot, i: q.i, j: q.j, k: q.c, nx, nz });
      if (c.ok) { if (B.place(c, { fresh: true })) n++; } else if (c.unsupported && i < all.length) later.push(q);
    } else if (q.k === 'd') {
      const dims = q.edge ? [q.L, q.w, q.t] : [q.L, q.t, q.w], sx = q.rot % 2 ? dims[2] : dims[0], sz = q.rot % 2 ? dims[0] : dims[2], p = new THREE.Vector3().fromArray(q.p);
      const c = B.checkBoard({ kind: 'board', species: q.species, t: q.t, w: q.w, L: q.L, rot: q.rot, edge: !!q.edge, pos: p, box: new THREE.Box3(new THREE.Vector3(p.x - sx / 2, p.y - dims[1] / 2, p.z - sz / 2), new THREE.Vector3(p.x + sx / 2, p.y + dims[1] / 2, p.z + sz / 2)) });
      if (c.ok) { if (B.place(c, { fresh: true })) n++; } else if (c.unsupported && i < all.length) later.push(q);
    } else if (q.k === 'f') {
      const F = BK.FLOORS[q.type], p = new THREE.Vector3().fromArray(q.p), sx = q.rot % 2 ? F.W : F.L, sz = q.rot % 2 ? F.L : F.W;
      const c = B.checkFloor({ kind: 'floor', type: q.type, rot: q.rot, pos: p, box: new THREE.Box3(new THREE.Vector3(p.x - sx / 2, 0, p.z - sz / 2), new THREE.Vector3(p.x + sx / 2, F.t, p.z + sz / 2)) });
      if (c.ok && B.place(c, { fresh: true })) n++;
    }
  }
  return n;
}
// ściana 1,3 m z cegły pełnej w wiązaniu wozówkowym (pół cegły grubości), co druga warstwa przesunięta o połowę — połówki
// na końcach (przykład laboratorium i mur domyślny w scenie)
export function exampleWall() {
  const list = [], courses = 12, n = 5;
  for (let k = 0; k < courses; k++) {
    const odd = k % 2, row = odd ? [[0.5, 0], ...Array.from({ length: n - 1 }, (_, q) => [1, 2 + q * 4]), [0.5, 2 + (n - 1) * 4]] : Array.from({ length: n }, (_, q) => [1, q * 4]);
    for (const [fmt, i] of row) list.push({ k: 'b', type: 'full', fmt, rot: 0, i: i - 10, j: -1, c: k });
  }
  return list;
}
// mur jako model (bez laboratorium): elementy z listy na zaprawie; bez listy — ściana przykładowa
export function buildMasonry(list) {
  const group = new THREE.Group(), builder = createBuilder({ group });
  placeElements(builder, list && list.length ? list : exampleWall());
  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { group, builder, quantities: () => builder.quantities() };
}
