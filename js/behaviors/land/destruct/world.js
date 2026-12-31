// DestructKit — świat zniszczeń (zachowanie „zniszczenie”, środowisko ląd; z Tornado.io): budynki z części (HouseKit,
// js/models/houses/), które pękają tak, jak są zbudowane (wzór z materiału części, patterns.js), statyka (część stoi,
// dopóki stoi to, na czym się opiera; kawałki pękniętej ściany trzymają się, dopóki łączą się z podporą — statics.js),
// odłamki jako bryły sztywne we wspólnym świecie brył lądu (js/behaviors/land/items.js — bryły wypukłe W.addHull), uderzenia, wiatr i zderzenia rzuconych przedmiotów z częściami
// (impacts.js). Rysowanie: BatchedMesh na materiał (batches.js). Opis: docs/behaviors/destruct.md.
//
// createWorld(scene, { ground(x, z), wind?(x, y, z, out), maxFragments, chips, items, debris }) → world:
//   opts.items: wspólny świat brył (createItems — scena z przedmiotami, js/engine/play.js): odłamki są w nim bryłami jak
//     przedmioty (zderzają się z nimi, z maszynami, chwytak je łapie), krok liczy właściciel świata przed update();
//     bez niego świat zniszczeń ma własny (krok 1/60 s), liczony w update(). Bryły świata zniszczeń są w grupie 'debris'
//     — między sobą się nie zderzają (jak dotąd), z resztą tak.
//   addHouse(house, { x, y, z, rot, quat, hidden }) → building   quat — pełny obrót [x, y, z, w] (obiekt sceny pochylony) zamiast rot;
//     house z buildHouse (js/models/houses/housekit.js); y — podstawa (brak — grunt)
//   addObject(obj3d, { m, pts, r, A, size, kind, sleep }) → body   przedmiot z własną siatką (beczka, opona…)
//   hit(point, J, { radius })                           uderzenie: punkt [Vector3], impuls [Vector3, N·s]
//   windDamage(x, z, R, speedAt(x, y, z), dt)           wiatr niszczy części w promieniu R (szyby pierwsze)
//   tornadoDamage(T, windAt(x, y, z, out), dt)         trąba T { x, z, rc }: windDamage w promieniu 3 rdzeni i budzenie gruzu
//   collide(bryła { p, v, m, r, kind })                szybka bryła spoza świata (przedmiot) uderza w część: niszczy albo odbija się
//   update(dt)                                          fizyka (własny świat brył), zderzenia z częściami, statyka, rysowanie
//   setDebris({ solidSize, solidMass, all })            gruz na gruzie (też opts.debris; 0 — wyłączone, domyślnie wszystko):
//     odłamki o promieniu ≥ solidSize [m] albo masie ≥ solidMass [kg] zderzają się ze sobą (drobnica nie), a gdy
//     czynnych odłamków jest mniej niż all — cały gruz; w dużych zawaleniach drożej (TODO.md, „Gruz na gruzie”)
//   Budynki ukryte (hidden) trafiają na kartę dopiero przy odsłonięciu (pierwsze uszkodzenie, ogień).
//   opts.chips (domyślnie tak): drobny gruz tylko na karcie (chips.js) przy pękaniu części i rozbiciu spadającej —
//     do oglądania, poza fizyką.
//   bodies (Set), buildings, items (świat brył), removeBody(b), stats(), clear(), dispose() (clear i gruz ze sceny), onBreak(fn), onFragment(fn), onReveal(fn)
//   save() → stan budynków i brył (zapis gry, js/scene/save.js), load(stan, { sameScene, skip(tekst) }) → true / false (inne budynki; skip — pominięty budynek)
// Body — bryła świata brył (items.js) z polami świata zniszczeń: { p, q, v, w, m (= mass), r, A, size, age, state 'active' |
//   'sleep' | 'held' | 'static' (= held, sleep2, fixed bryły), kind 'frag' | 'part' | 'item' | 'tree', mat, shrink (skala
//   wyglądu — zjadanie przez trąbę) }
import * as THREE from '../../../../vendor/three/three.module.js';
import { extrude } from '../../../models/houses/extrude.js';
import { MATS, takesTint, tileOf } from '../../../models/houses/materials.js';
import { createBatches } from './batches.js';
import { createChips } from './chips.js';
import { createItems } from '../items.js';
import { convexFromPoints } from '../convex.js';
import { bounds, area } from '../../../models/houses/geom2d.js';
import { createStatics } from './statics.js';
import { createImpacts } from './impacts.js';
import { fracture } from './patterns.js';
export const ENVIRONMENTS = ['land'];

const _m = new THREE.Matrix4(), _mf = new THREE.Matrix4(), _mt = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _v = new THREE.Vector3();
const CELL = 4;
// bryła świata zniszczeń: stan i masa jako pola wyliczane z bryły świata brył (items.js)
const BODY = {
  get state() { return this.held ? 'held' : this.fixed ? 'static' : this.sleep2 ? 'sleep' : 'active'; },
  set state(st) {
    this.held = st === 'held'; this.fixed = st === 'static';
    if (st === 'sleep') { this.sleep2 = true; this.v.set(0, 0, 0); this.w.set(0, 0, 0); } else { this.sleep2 = false; this.sleep = 0; }
  },
  get m() { return this.mass; },
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const REFRAC_SHARE = 0.8;   // ponowne pękanie odłamków — do tej części limitu maxFragments

export function createWorld(scene, opts = {}) {
  const ground = opts.ground || (() => 0);
  const batches = createBatches(scene);
  const bodies = new Set(), buildings = [], grid = new Map(), queue = new Set();
  const listeners = { break: [], frag: [], reveal: [] };
  const fragLimit = (n) => { if (!(typeof n === 'number' && Number.isFinite(n) && n >= 0)) throw new Error('maxFragments: liczba ≥ 0'); return n; };
  let maxFrag = fragLimit(opts.maxFragments ?? 2500), fragCount = 0, debSet = false;   // debSet — ten świat ustawiał limit gruzu wspólnego świata brył
  const env = { ground, wind: opts.wind || null };
  // świat brył: wspólny (scena z przedmiotami) albo własny
  const own = !opts.items;
  const W = opts.items || createItems({ ground: { height: ground }, wind: opts.wind || null, step: 1 / 60 });
  // gruz na gruzie (właściciel, 2026-12-21: opcja sceny, domyślnie wyłączona): duże odłamki zderzają się ze sobą,
  // a przy małej liczbie czynnych — cały gruz; koszt w dużych zawaleniach — TODO.md, „Gruz na gruzie”
  const deb = { solidSize: 0, solidMass: 0, all: 0 };
  const isSolid = (m, r) => (deb.solidSize > 0 && r >= deb.solidSize) || (deb.solidMass > 0 && m >= deb.solidMass);
  function setDebris(o = {}) {
    if (!o || typeof o !== 'object') throw new Error('setDebris: obiekt { solidSize, solidMass, all }');
    const next = { ...deb };   // najpierw wszystkie pola sprawdzone, potem zmiana — zły argument nic nie zmienia
    for (const k of ['solidSize', 'solidMass', 'all']) {
      if (!Object.hasOwn(o, k)) continue;
      const v = o[k]; if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) throw new Error(`setDebris: ${k} — liczba ≥ 0 (0 — wyłączone)`);
      next[k] = v;
    }
    Object.assign(deb, next);
    W.groupLimit('debris', Math.round(deb.all)); debSet = true;
    for (const b of bodies) b.solid = isSolid(b.m, b.r);
  }
  if (opts.debris) setDebris(opts.debris);
  const chips = opts.chips === false ? null : createChips(scene, { ground });
  // wspólny stan dla pękania i statyki (statics.js), uderzeń i wiatru (impacts.js)
  const C = { batches, chips, bodies, queue, listeners, env, simT: 0, frame: 0 };
  // bryła świata zniszczeń w świecie brył: otoczka narożników pts (odbicie i tarcie jak dotąd: 0,25 / 0,6)
  // pola świata zniszczeń od początku (jeden kształt obiektu dla wszystkich brył — szybki dostęp w kroku)
  const extra = (pts, r) => ({ pts, r, age: 0, owner: C, kind: 'frag', mat: null, size: 0, vol: 0, handle: null, from: null, poly: null, born: 0, char: 0, part: null, geo: null, local: null, qRel: null, from0: null, seen: -1,
    obj: null, onSync: null, tree: null, eatSize: null, thrown: false, cool: 0, dead: false, drawn: false, moved: false, shrink: null });
  function makeBody({ p, q, v, m, pts, r, A, restitution = 0.25, friction = 0.6 }) {
    return W.addHull({ pts, mass: m, p, q, v, A: A || r * r, rest: restitution, mu: friction, group: 'debris', solid: isSolid(m, r), tumble: true, onRemove: forget, proto: BODY, extra: extra(pts, r), coarseStep: 1 / 60 });
  }
  const wake = (b) => { if (b.sleep2) W.wake(b); };
  C.makeBody = makeBody; C.wake = wake;
  // barwa okruchów: średnia z tekstury materiału (szkło jasne, zielonkawe), z odcieniem budynku i zwęgleniem
  const chipCol = new Map();
  C.chipColor = (part) => {
    let c = chipCol.get(part.mat);
    if (!c) {
      const D = MATS[part.mat], t = D.tex || {};
      c = D.glass ? new THREE.Color(0.78, 0.86, 0.88) : t.color ? new THREE.Color(t.color).lerp(new THREE.Color(t.color2 || t.color), 0.5) : new THREE.Color(D.color || 0x8a8580);
      chipCol.set(part.mat, c);
    }
    const tn = tintOf(part); return tn ? c.clone().multiply(tn) : c;
  };
  C.chipSize = (mat) => (MATS[mat].glass ? 0.035 : MATS[mat].pattern === 'planks' || MATS[mat].pattern === 'beam' ? 0.045 : 0.06);

  /* ---------------- siatka przestrzenna części ---------------- */
  function gridAdd(part) {
    const [x0, , z0, x1, , z1] = part.aabb;
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      const k = i * 73856093 ^ j * 19349663; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(part);
    }
  }
  function query(x, z, r, out = new Set()) {
    if (!(Math.abs(x) + Math.abs(z) + r < 1e7)) return out;   // poza światem (także NaN): przy ogromnych liczbach i++ nic nie zmienia
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
      const a = grid.get(i * 73856093 ^ j * 19349663); if (!a) continue;
      for (const p of a) if (p.state === 'intact' || p.state === 'broken') {
        const b = p.aabb; if (x + r >= b[0] && x - r <= b[3] && z + r >= b[2] && z - r <= b[5]) out.add(p);
      }
    }
    return out;
  }
  C.query = query;

  /* ---------------- budynki ---------------- */
  // hidden: części niewidoczne, dopóki budynek nie dostanie pierwszego uszkodzenia (gra pokazuje do tego czasu model
  // z laboratorium miasta; onReveal mówi, kiedy go schować)
  function addHouse(house, { x = 0, y = null, z = 0, rot = 0, quat = null, hidden = false, id = null } = {}) {   // y: podstawa budynku; null — grunt pod x, z; id — obiekt sceny (zapis gry)
    // podpory i materiały sprawdzone, zanim cokolwiek trafi do świata
    house.parts.forEach((sp, i) => {
      if (!Object.hasOwn(MATS, sp.mat)) throw new Error(`addHouse: część ${i} — nieznany materiał „${sp.mat}”`);
      if (!sp.supports.every((s) => Number.isInteger(s) && s >= -1 && s < house.parts.length && s !== i)) throw new Error(`addHouse: część ${i} — podpora spoza budynku (${sp.supports.join(', ')})`);
    });
    const bM = new THREE.Matrix4().compose(new THREE.Vector3(x, Number.isFinite(y) ? y : ground(x, z), z), quat ? new THREE.Quaternion().fromArray(quat).normalize() : new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), _s);
    const bld = { id, house, x, z, rot, M: bM, parts: [], tint: house.tint ? new THREE.Color(house.tint) : null, vol0: 0, volGone: 0, hidden };
    for (const sp0 of house.parts) {
      const sp = area(sp0.poly) < 0 ? { ...sp0, poly: sp0.poly.slice().reverse() } : sp0;   // wielokąty świata zawsze przeciwnie do wskazówek (inside)
      const M = new THREE.Matrix4().compose(new THREE.Vector3(...sp.pos), new THREE.Quaternion(...sp.quat), _s).premultiply(bM);
      const a = Math.abs(area(sp.poly)), D = MATS[sp.mat];
      const part = { spec: sp, bld, id: sp.id, mat: sp.mat, poly: sp.poly, t: sp.t, M, Minv: M.clone().invert(), a, vol: a * sp.t,
        hpMax: D.hp * Math.sqrt(Math.max(0.15, a)) * 0.75 * clamp(sp.t / 0.25, 0.35, 1.6), state: 'intact', cells: null, handle: null,
        need: sp.need, anchor: sp.anchor, fixed: !!sp.fixed, supports: [], dependents: [], ground: sp.supports.includes(-1) };
      part.hp = part.hpMax;
      part.aabb = aabbOf(part);
      // ukryty budynek: siatki części na kartę dopiero przy odsłonięciu (reveal) — do tego czasu nie zajmują pamięci GPU
      if (!hidden) part.handle = addPartMesh(part, part.poly, colorOf(part)).h;
      else batches.prepare(part.mat);   // materiał (tekstury) gotowy od razu — odsłonięcie tylko kopiuje siatki
      if (!part.fixed) bld.vol0 += part.vol;
      bld.parts.push(part);
      gridAdd(part);
    }
    for (const part of bld.parts) for (const s of part.spec.supports) if (s >= 0) { part.supports.push(bld.parts[s]); bld.parts[s].dependents.push(part); }
    buildings.push(bld);
    return bld;
  }
  function reveal(bld) {
    if (!bld.hidden) return;
    bld.hidden = false;
    // siatki części na kartę po kawałku (budżet czasu na klatkę) — duży budynek nie zatrzymuje gry; do końca części
    // są niewidoczne, a gra pokazuje dalej model z laboratorium miasta, potem zamiana naraz (onReveal)
    bld.pending = bld.parts.filter((p) => p.state === 'intact' && !p.handle);
    bld.shown = [];
    revealing.add(bld);
  }
  const revealing = new Set(), REVEAL_MS = 5;
  function revealStep() {
    const t0 = performance.now();
    for (const bld of revealing) {
      while (bld.pending.length) {
        const p = bld.pending.pop();
        if (p.state === 'intact' && !p.handle) { p.handle = addPartMesh(p, p.poly, colorOf(p)).h; batches.visible(p.handle, false); bld.shown.push(p); }
        if (performance.now() - t0 > REVEAL_MS) return;
      }
      for (const p of bld.shown) if (p.handle) batches.visible(p.handle, true);
      bld.shown = null; bld.pending = null; revealing.delete(bld);
      for (const f of listeners.reveal) f(bld);
    }
  }
  // barwa części: odcień budynku (tynk, płyta) i zwęglenie od ognia (char 0…1 — ciemnieje)
  function tintOf(part, char = part.char) {   // char — kawałek może być zwęglony inaczej niż część, z której jest
    const base = part.bld.tint && takesTint(part.mat) ? part.bld.tint : null;
    if (!char) return base;
    return (base ? base.clone() : new THREE.Color(1, 1, 1)).multiplyScalar(1 - 0.88 * char);
  }
  // barwa całej części: tintOf, a uszkodzona ciemnieje (rysy) — lekka podpowiedź, że zaraz pęknie; jedno miejsce dla
  // uderzeń, odsłonięcia, ognia i zapisu gry
  function colorOf(part) {
    const k = clamp(part.hp / part.hpMax, 0, 1), base = tintOf(part);
    if (k >= 1) return base;
    return (base ? base.clone() : new THREE.Color(1, 1, 1)).multiplyScalar(0.72 + 0.28 * k);
  }
  // barwy części i jej kawałków ze stanu (po podglądzie, który je zmienił)
  function recolor(part) {
    if (part.handle) batches.color(part.handle, colorOf(part));
    if (part.cells) { const c = tintOf(part); for (const cl of part.cells) if (cl.on) batches.color(cl.h, c); }
  }
  function setChar(part, k) {
    part.char = Math.max(part.char || 0, Math.min(1, k));
    recolor(part);
  }
  function sizeOf(poly, t) { const g = bounds(poly); return Math.max(g[2] - g[0], g[3] - g[1], t); }
  function geoOf(part, poly) { return extrude(poly, { t: part.t, orig: part.poly, tile: tileOf(part.mat), frac: MATS[part.mat].frac }); }
  // macierz kawałka: układ części przesunięty do środka wielokąta (extrude centruje siatkę na środku ciężkości)
  // (M — układ, w którym leży wielokąt: część w budynku albo kawałek po upadku)
  function cellMatrix(part, c, geo, M = part.M) {
    const cc = geo ? geo.userData.c : null;
    return new THREE.Matrix4().makeTranslation(cc ? cc[0] : c[0], cc ? cc[1] : c[1], 0).premultiply(M);
  }
  function aabbOf(part) {
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (const q of part.poly) for (const z of [-part.t / 2, part.t / 2]) {
      _p.set(q[0], q[1], z).applyMatrix4(part.M);
      b[0] = Math.min(b[0], _p.x); b[1] = Math.min(b[1], _p.y); b[2] = Math.min(b[2], _p.z); b[3] = Math.max(b[3], _p.x); b[4] = Math.max(b[4], _p.y); b[5] = Math.max(b[5], _p.z);
    }
    return b;
  }
  // geometria w addHouse liczona przez extrude ma środek ciężkości; macierz musi go użyć — poprawka po dodaniu
  function addPartMesh(part, poly, color) { const g = geoOf(part, poly); return { g, h: batches.add(g, part.mat, cellMatrix(part, null, g), color) }; }

  /* ---------------- odłamki ---------------- */
  // opts2: spin; M — układ kawałka (domyślnie część); char — zwęglenie (domyślnie jak część); quiet — bez zgłoszenia
  // (onFragment): przy pękaniu odłamka słuchacze dowiadują się dopiero, gdy są wszystkie kawałki
  function spawnFragment(part, poly, vel, opts2 = {}) {
    const g = geoOf(part, poly), D = MATS[part.mat], char = opts2.char ?? part.char ?? 0;
    const M = cellMatrix(part, null, g, opts2.M); M.decompose(_p, _q, _v);
    const a = g.userData.a, m = Math.max(0.05, a * part.t * D.density * (D.solidFactor || 1));
    const [x0, y0, x1, y1] = bounds(poly), size = Math.max(x1 - x0, y1 - y0, part.t);
    const b = makeBody({ p: _p, q: _q, v: vel, m, pts: g.userData.pts, r: g.userData.r, A: Math.max(a * 0.6, part.t * size) });
    b.w.set((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4).multiplyScalar(opts2.spin ?? 1);
    Object.assign(b, { kind: 'frag', mat: part.mat, size, vol: a * part.t, handle: batches.add(g, part.mat, M, tintOf(part, char)), from: part, poly, born: C.simT, char });   // poly — zapis gry
    b.onLand = refracture;
    bodies.add(b); fragCount++;
    part.bld.volGone += a * part.t;
    if (!opts2.quiet) for (const f of listeners.frag) f(b);
    return b;
  }
  // ponowne pękanie odłamka przy uderzeniu o grunt (właściciel, 2026-12-21, propozycja A): ta sama miara wytrzymałości
  // co dla części budynku (hp materiału × √pole × grubość — hpMax w addHouse) wobec impulsu uderzenia m·v; kawałek
  // dzieli się wzorem swojego materiału od najniższego narożnika, jak spadająca część (statics.js, shatterBody).
  // Małe kawałki są mocniejsze od pędu, który niosą — pękanie samo wygasa. Tylko do 80 % limitu odłamków: reszta
  // zostaje na gruz z kolejnych części (po przekroczeniu limitu najstarszy leżący gruz znika).
  function refracture(b, speed) {
    if (b.dead || b.kind !== 'frag' || !b.from || !b.poly || fragCount >= REFRAC_SHARE * maxFrag) return;
    const part = b.from, D = MATS[part.mat], a = b.vol / part.t;
    const hp = D.hp * Math.sqrt(Math.max(0.15, a)) * 0.75 * clamp(part.t / 0.25, 0.35, 1.6), J = b.m * speed;
    if (J < hp) return;
    // układ kawałka po uderzeniu: macierz bryły minus przesunięcie do środka wielokąta (jak w spawnFragment)
    const g = geoOf(part, b.poly), c = g.userData.c; g.dispose();
    _mf.compose(b.p, b.q, _s).multiply(_mt.makeTranslation(-c[0], -c[1], 0));
    let low = b.poly[0], ly = Infinity;
    for (const q of b.poly) { _p.set(q[0], q[1], 0).applyMatrix4(_mf); if (_p.y < ly) { ly = _p.y; low = q; } }
    const power = clamp((J - hp) / hp + 0.35, 0.25, 1);
    const cells = fracture({ poly: b.poly, pattern: D.pattern, pat: { ...(D.pat || {}), ...(part.spec.pat || {}) }, seed: part.spec.seed + 13 }, low, power, Math.floor(C.simT * 1000));
    if (cells.length < 2 || fragCount - 1 + cells.length > REFRAC_SHARE * maxFrag) return;
    const v = b.v.clone(), at = b.p.clone(), M = _mf.clone(), out = [];
    b.dead = true; removeBody(b); part.bld.volGone -= b.vol;   // kawałki dopiszą swoją objętość
    for (const cl of cells) out.push(spawnFragment(part, cl.poly, v.clone().add(_v.set(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).multiplyScalar(1.5 * power)), { spin: 0.8, M, char: b.char, quiet: true }));
    if (chips) chips.burst(at, v.multiplyScalar(0.2), { n: clamp(Math.round(a * 10 * power), 4, 60), color: C.chipColor(part), size: C.chipSize(part.mat), spread: 2 * power, up: 2 * power, radius: Math.min(1.2, b.r * 0.6) });
    for (const n of out) for (const f of listeners.frag) f(n);
  }
  // usunięcie z obu światów: removeBody → W.remove → forget; bryłę może też zabrać świat brył (piec, zjedzenie) — forget
  function removeBody(b) { if (bodies.has(b)) W.remove(b); }
  function forget(b) {
    if (!bodies.delete(b)) return;
    if (b.handle) batches.remove(b.handle);
    if (b.obj && b.obj.parent) b.obj.parent.remove(b.obj);
    if (b.kind === 'frag') fragCount--;
    // spadająca część zabrana w całości (trąba, piec) — już jej nie ma; rozbita ma stan 'gone' wcześniej (shatterBody),
    // a jej objętość dopisują kawałki
    if (b.kind === 'part' && b.part && b.part.state === 'falling') { b.part.state = 'gone'; b.part.bld.volGone += b.part.vol; }
  }
  // obj: Object3D (rysowany sam) albo { position, quaternion } z onSync(b) — np. instancja w InstancedMesh
  function addObject(obj, { m, pts, r, A, size, vol, kind = 'item', sleep = true, name = '', onSync = null }) {
    const b = makeBody({ p: obj.position, q: obj.quaternion, m, pts, r, A });
    Object.assign(b, { kind, obj: obj.isObject3D ? obj : null, onSync, size: size || r * 2, name, vol: vol ?? (size || r) ** 3 * 0.3, born: C.simT, moved: true });
    b.state = sleep ? 'sleep' : 'active';
    bodies.add(b);
    return b;
  }
  Object.assign(C, { reveal, tintOf, colorOf, geoOf, cellMatrix, addPartMesh, spawnFragment, removeBody, sizeOf });

  const S = createStatics(C), I = createImpacts(C, S);

  /* ---------------- krok ---------------- */
  // szybki przedmiot świata brył spoza świata zniszczeń (rzucony, niesiony wiatrem) uderza w część budynku: niszczy ją
  // albo się odbija (collide — ten sam rachunek co dla odłamków: impuls z pędu, odbicie od ściany)
  const proxy = new WeakMap();
  const floor = W.groundAt;   // grunt fizyki (z dnem i nasypami) — ground sceny może być ograniczony od dołu
  function update(dt) {
    if (!(dt >= 0)) return;   // ujemny albo NaN cofnąłby zegar
    dt = Math.min(dt, 1 / 20); C.simT += dt; C.frame++;
    if (own) W.step(dt);   // wspólny świat liczy jego właściciel
    for (const b of bodies) {
      // część, która spadła łagodnie i zasnęła, już się nie poruszy — rozpada się na miejscu, jak ta, która uderzyła szybciej
      if (b.kind === 'part' && b.state === 'sleep' && b.part && b.part.state === 'falling') { S.shatterBody(b, 0); continue; }
      if (b.state !== 'active') continue;
      b.age += dt;
      I.collide(b, dt);
      if (bodies.has(b) && b.p.y < floor(b.p.x, b.p.z) - 30) removeBody(b);
    }
    if (!own) for (const it of W.list) {
      if (it.owner === C || it.held || it.sleep2 || it.v.lengthSq() < 49) continue;
      let pr = proxy.get(it);
      if (!pr) proxy.set(it, pr = { p: it.p, v: it.v, m: 0, r: 0, kind: 'item', thrown: true, cool: 0 });
      pr.m = it.mass; pr.r = Math.hypot(...it.half);   // wymiary na teraz (prasa zmienia przedmiot)
      I.collide(pr, dt);
    }
    S.processQueue();
    if (revealing.size) revealStep();
    if (chips) chips.update(C.simT);
    // za dużo odłamków: najstarsze leżące najmniejsze znikają (pył)
    if (fragCount > maxFrag) {
      const sleeping = [...bodies].filter((b) => b.kind === 'frag' && b.state === 'sleep').sort((a, c) => a.vol - c.vol || a.born - c.born);
      for (let i = 0; i < sleeping.length && fragCount > maxFrag * 0.9; i++) removeBody(sleeping[i]);
    }
    sync();
  }
  function sync() {
    // skala wyglądu: zgniecenie (it.scale — maszyny świata brył) razy zjadanie (shrink)
    for (const b of bodies) {
      if (b.sleep2 && b.drawn && !b.moved && !b.held) continue;
      b.moved = false; b.drawn = b.sleep2;
      const k = b.shrink ?? 1, s = b.scale, scaled = k !== 1 || s[0] !== 1 || s[1] !== 1 || s[2] !== 1;
      if (scaled) _v.set(s[0] * k, s[1] * k, s[2] * k);
      if (b.handle) { _m.compose(b.p, b.q, scaled ? _v : _s); batches.set(b.handle, _m); }
      else if (b.onSync) b.onSync(b);
      else if (b.obj) { b.obj.position.copy(b.p); b.obj.quaternion.copy(b.q); if (scaled) b.obj.scale.copy(_v); }
    }
  }

  function stats() {
    let parts = 0, intact = 0, active = 0, sleep = 0, held = 0, vol0 = 0, volGone = 0;
    for (const bl of buildings) { vol0 += bl.vol0; volGone += Math.min(bl.vol0, bl.volGone); for (const p of bl.parts) { parts++; if (p.state === 'intact') intact++; } }
    for (const b of bodies) { if (b.state === 'active') active++; else if (b.state === 'sleep') sleep++; else if (b.state === 'held') held++; }
    return { parts, intact, fragments: fragCount, active, sleep, held, destroyed: vol0 ? volGone / vol0 : 0, ...batches.stats() };
  }
  function clear() {
    for (const b of [...bodies]) removeBody(b);
    // odsłanianie porcjami przerwane: budynki z kolejki należą do starego świata
    for (const bld of revealing) { bld.shown = null; bld.pending = null; } revealing.clear();
    batches.clear(); buildings.length = 0; grid.clear(); queue.clear(); fragCount = 0; if (chips) chips.clear();
  }
  // koniec świata (scena po Stop): wszystko jak clear() i drobny gruz zdjęty ze sceny
  // trąba / tornado T ({ x, z, rc }): wiatr windAt(x, y, z, out) niszczy części w promieniu trzech rdzeni (szyby
  // pierwsze), uśpiony gruz w tym zasięgu się budzi (laboratorium miasta, scena — js/scene/destruct.js)
  const W3 = [0, 0, 0];
  function tornadoDamage(T, windAt, dt) {
    if (!T || !(dt > 0)) return;
    const R = T.rc * 3;
    I.windDamage(T.x, T.z, R, (x, y, z) => { windAt(x, y, z, W3); return Math.hypot(W3[0], W3[1], W3[2]); }, dt);
    for (const b of bodies) if (b.state === 'sleep' && Math.hypot(b.p.x - T.x, b.p.z - T.z) < R) wake(b);
  }
  function dispose() { clear(); if (!own && debSet) W.groupLimit('debris', 0);   // tylko limit ustawiony przez ten świat
    if (chips) chips.dispose(); }

  /* ---------------- zapis gry (js/scene/save.js) ---------------- */
  // stan budynków (części: stoi / pęknięta z kawałkami / spada / nie ma, wytrzymałość, zwęglenie) i bryły odłamków
  // i spadających części (położenie, obrót, prędkości); drobny gruz (chips) — tylko do oglądania, bez zapisu
  const r4 = (x) => Math.round(x * 1e4) / 1e4, arr = (v) => v.toArray().map(r4), poly4 = (pl) => pl.map((q) => [r4(q[0]), r4(q[1])]);
  // skrót projektu budynku (materiał, wielokąt i miejsce każdej części po kolei, FNV-1a): zapis trafia do części po numerze
  // tylko wtedy, gdy numery znaczą to samo
  const designs = new WeakMap();
  function designOf(bl) {
    let k = designs.get(bl.house); if (k) return k;
    let h = 0x811c9dc5; const put = (s) => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } };
    for (const sp of bl.house.parts) put(`${sp.mat}|${sp.poly.map((q) => q.map((v) => v.toFixed(3))).join()}|${sp.pos.map((v) => v.toFixed(3)).join()};`);
    designs.set(bl.house, k = h.toString(16)); return k;
  }
  // index (Map) — do wypełnienia: bryła → jej numer w zapisie (kto ją trzyma, zapisuje ten numer — game-save.js)
  function save({ maxBodies = 3000, index = null } = {}) {
    const bi = new Map(buildings.map((b, i) => [b, i])), pi = new Map();
    for (const bl of buildings) bl.parts.forEach((p, i) => pi.set(p, i));
    const ref = (part) => (part && bi.has(part.bld) ? [bi.get(part.bld), pi.get(part)] : null);
    const b = buildings.map((bl) => ({ ...(bl.id != null ? { o: String(bl.id) } : {}), k: designOf(bl), h: !!bl.hidden && !revealing.has(bl), g: r4(bl.volGone), p: bl.parts.map((p) => (p.state === 'intact' && !p.char && p.hp >= p.hpMax ? 0
      : { s: p.state, hp: r4(p.hp), ...(p.char ? { ch: r4(p.char) } : {}), ...(p.state === 'broken' ? { c: p.cells.map((c) => ({ poly: poly4(c.poly), c: c.c.map(r4), a: r4(c.a), hp: r4(c.hp), on: c.on && solidPoly(poly4(c.poly), p.t) })) } : {}) })) }));
    const f = [];
    for (const bd of bodies) {
      if (f.length >= maxBodies) break;
      if (bd.kind !== 'frag' && bd.kind !== 'part') continue;
      const r = ref(bd.kind === 'frag' ? bd.from : bd.part); if (!r) continue;
      if (bd.kind === 'frag' && !solidPoly(poly4(bd.poly), bd.from.t)) continue;   // okruch cieńszy niż dokładność zapisu
      if (index) index.set(bd, f.length);
      f.push({ k: bd.kind, r, ...(bd.kind === 'frag' ? { poly: poly4(bd.poly) } : {}), p: arr(bd.p), q: arr(bd.q), v: arr(bd.v), w: arr(bd.w), s: bd.state === 'sleep' ? 1 : 0, age: r4(bd.age || 0), ...(bd.char ? { ch: bd.char } : {}),
        ...(bd.held && bd.local ? { local: arr(bd.local), qRel: bd.qRel.toArray() } : {}) });   // w chwytaku: układ względem niego
    }
    return { t: r4(C.simT), b, f };
  }
  // odtworzenie w świecie świeżo zbudowanym z tych samych budynków (gra: start, potem load); false — inne budynki
  // kształt zapisu sprawdzony przed pierwszą zmianą świata: zły — nic nie zmienia, wynik false
  const fin = (x) => typeof x === 'number' && Number.isFinite(x);
  const vec = (a, n) => Array.isArray(a) && a.length === n && a.every(fin);
  const poly = (pl) => Array.isArray(pl) && pl.length >= 3 && pl.length <= 256 && pl.every((q) => vec(q, 2));
  // z wielokąta da się zrobić bryłę: do 32 wierzchołków (dwie warstwy narożników, granica otoczki — convex.js) i niezerowe
  // pole; wąskie sprawdza sama otoczka
  function solidPoly(pl, t) {
    if (pl.length > 32) return false;
    const [x0, y0, x1, y1] = bounds(pl), s = Math.max(x1 - x0, y1 - y0, t), a = Math.abs(area(pl));
    if (!(s < 1e4) || !(a > 0)) return false;
    if (a > 1e-3 * s * s) return true;
    const pts = []; for (const q of pl) pts.push(q[0] - x0, q[1] - y0, t / 2, q[0] - x0, q[1] - y0, -t / 2);
    try { convexFromPoints(pts, 1); return true; } catch { return false; }
  }
  const shapesOk = (d, of) => d.b.every((sb, i) => !of[i] || sb.p.every((sp, j) => !sp || sp.s !== 'broken' || (sp.c || []).every((c) => !c.on || solidPoly(c.poly, of[i].parts[j].t))))
    && (d.f || []).every((sb) => { const bl = of[sb.r[0]], part = bl && bl.parts[sb.r[1]]; return !part || sb.k !== 'frag' || solidPoly(sb.poly, part.t); });
  const STATES = ['intact', 'broken', 'falling', 'gone'];   // stany części w zapisie
  function validSave(d) {
    if (!d || !Array.isArray(d.b) || (d.f != null && !Array.isArray(d.f)) || (d.t != null && !(fin(d.t) && d.t >= 0))) return false;
    const partOk = (sp) => !sp || (typeof sp === 'object' && STATES.includes(sp.s) && (sp.hp == null || fin(sp.hp)) && (sp.ch == null || fin(sp.ch))
      && (sp.s !== 'broken' || sp.c == null || (Array.isArray(sp.c) && sp.c.every((c) => c && poly(c.poly) && vec(c.c, 2) && fin(c.a) && fin(c.hp)))));
    if (!d.b.every((sb) => !sb || (typeof sb === 'object' && (sb.g == null || fin(sb.g)) && (!Array.isArray(sb.p) || sb.p.every(partOk))))) return false;
    return (d.f || []).every((sb) => sb && Array.isArray(sb.r) && sb.r.length === 2 && sb.r.every(Number.isInteger)
      && vec(sb.p, 3) && vec(sb.q, 4) && vec(sb.v, 3) && vec(sb.w, 3) && (sb.k !== 'frag' || poly(sb.poly)) && (sb.age == null || fin(sb.age))
      && (sb.ch == null || fin(sb.ch)) && (sb.local == null || (vec(sb.local, 3) && vec(sb.qRel, 4))));
  }
  // budynek z zapisu → budynek świata: po id obiektu sceny (kolejność obiektów mogła się zmienić). Zapis bez id (starszy)
  // pasuje tylko do tej samej sceny i tej samej liczby budynków. Inna liczba części — to już inny budynek
  function matchSave(d, sameScene, skip) {
    const byId = d.b.every((sb) => !sb || typeof sb.o === 'string') && buildings.every((b) => b.id != null), out = [];
    if (!byId && (!sameScene || d.b.length !== buildings.length)) return null;
    d.b.forEach((sb, i) => {
      if (!sb || !Array.isArray(sb.p)) return;
      const bl = byId ? buildings.find((b) => String(b.id) === sb.o) : buildings[i];
      if (!bl) skip(`building ${sb.o}: not in the scene any more`);
      else if (sb.p.length !== bl.parts.length) skip(`building ${sb.o ?? i + 1}: ${bl.parts.length} parts now, ${sb.p.length} in the save — left undamaged`);
      else if (typeof sb.k === 'string' ? sb.k !== designOf(bl) : !sameScene) skip(`building ${sb.o ?? i + 1}: its parts are not the ones in the save — left undamaged`);   // k — od 0.240; starszy zapis tylko w tej samej scenie
      else out[i] = bl;
    });
    return out;
  }
  // index (tablica) — do wypełnienia: numer w zapisie → bryła
  function load(d, { sameScene = true, skip = () => {}, index = null } = {}) {
    if (!validSave(d)) return false;
    const of = matchSave(d, sameScene, skip); if (!of || !shapesOk(d, of)) return false;
    C.simT = +d.t || 0;
    const falling = [];
    d.b.forEach((sb, i) => {
      const bl = of[i]; if (!bl) return;
      sb.p.forEach((sp, j) => {
        if (!sp) return;
        const part = bl.parts[j];
        part.hp = Number.isFinite(sp.hp) ? sp.hp : part.hp; if (sp.ch) part.char = sp.ch;
        if (sp.s === 'intact') { if (part.handle) batches.color(part.handle, colorOf(part)); return; }
        if (sp.s === 'falling') { falling.push(part); return; }
        if (part.handle) { batches.remove(part.handle); part.handle = null; }
        part.state = sp.s === 'broken' ? 'broken' : 'gone';
        if (part.state === 'broken') part.cells = (sp.c || []).map((c) => ({ poly: c.poly, c: c.c, a: c.a, hp: c.hp, on: !!c.on, h: c.on ? addPartMesh(part, c.poly, tintOf(part)).h : null }));
      });
    });
    for (const part of falling) { if (!part.handle) part.handle = addPartMesh(part, part.poly, colorOf(part)).h; S.drop(part); }
    for (const [n, sb] of (d.f || []).entries()) {
      const bl = of[sb.r[0]], part = bl && bl.parts[sb.r[1]]; if (!part) continue;
      let bd = null;
      if (sb.k === 'frag' && Array.isArray(sb.poly)) bd = spawnFragment(part, sb.poly, new THREE.Vector3(), { char: sb.ch || 0 });
      else if (sb.k === 'part') bd = [...bodies].find((x) => x.part === part && x.kind === 'part') || null;
      if (!bd) { if (sb.k !== 'frag' && sb.k !== 'part') skip(`debris no. ${n + 1}: unknown kind "${String(sb.k)}"`); continue; }
      bd.p.fromArray(sb.p); bd.q.fromArray(sb.q); bd.v.fromArray(sb.v); bd.w.fromArray(sb.w);
      bd.state = sb.s ? 'sleep' : 'active'; bd.age = sb.age || 0; bd.moved = true;
      if (sb.local) { bd.local = new THREE.Vector3().fromArray(sb.local); bd.qRel = new THREE.Quaternion().fromArray(sb.qRel); }
      if (index) index[n] = bd;
    }
    d.b.forEach((sb, i) => { const bl = of[i]; if (!bl) return; bl.volGone = clamp(sb.g || 0, 0, bl.vol0); if (!sb.h) reveal(bl); });
    sync();
    return true;
  }

  return {
    save, load, setDebris, addHouse, addObject, hit: I.hit, windDamage: I.windDamage, collide: I.collide, tornadoDamage, update, removeBody, stats, clear, dispose, query, breakPart: S.breakPart, drop: S.drop, sync,
    bodies, buildings, env, batches, wake, items: W,
    get maxFragments() { return maxFrag; }, set maxFragments(n) { maxFrag = fragLimit(n); },
    onBreak(f) { listeners.break.push(f); }, onReveal(f) { listeners.reveal.push(f); }, reveal, setChar, recolor, onFragment(f) { listeners.frag.push(f); },
    get time() { return C.simT; },
    chips,
  };
}
