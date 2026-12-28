// Trąba gracza (środowisko ląd; z gry Tornado.io, js/game/player.js): mała trąba powietrzna, którą steruje gracz. Rośnie
// z tego, co zje: promień rdzenia R = 1,2 m + 1,0 · ∛(zjedzona objętość w m³).
//   zjada     małe i średnie lekkie rzeczy: rozmiar < 0,6 R i masa < 30 R³ kg — spirala w górę, znikają, R rośnie
//   nosi      średnie ciężkie: rozmiar < 1,8 R i masa < 150 R³ kg — krążą w wirze (najwyżej 3 + 1,5 R naraz)
//   rzuca     najcięższą niesioną rzecz w cel (prędkość 20 + 2 R m/s, tor balistyczny) — uderzenie liczy świat zniszczeń
//   wiatr     wir Rankine'a (js/envs/sky/tornado.js) o prędkości 22 + 4,5 R m/s; części budynków niszczy świat zniszczeń
//             (tornadoDamage: szyby od ~28 m/s, dachówki ~48, deski ~55, mur ~85), luźne rzeczy niesie wiatr
//   drzewa    wyrywa, gdy R ≥ 0,22 wysokości drzewa (bryła świata zniszczeń); zjada, gdy R ≥ 0,58 wysokości
// Rzeczy w zasięgu: przedmioty świata przedmiotów (land/items.js — beczki, opony, puszki; trzymane: it.held) i bryły
// świata zniszczeń (land/destruct/ — odłamki, spadające części, wyrwane drzewa; trzymane: state 'held').
// Trąba (wygląd i wiatr) to trąba sceny bazowej sterowana stąd (stage.tornadoControl, js/labs/shared/stage.js) — jej wiatr
// dostają oba światy brył.
//   createTornadoPlayer({ control, groundAt, items?, destruct?, trees?, x, z }) → {
//     P (stan: x, z, vx, vz, V, R, eaten, eatenMass, thrown, time, held, eating), cap,
//     step(dt, move [x, z] −1…1, camera), throwAt(punkt) → rzecz | null, aimAt(origin, dir) → punkt (Vector3),
//     save(ctx), load(d, ctx), reset() }
//   control: { drive(wir), step(dt, [x, z], env) → T, release() }; trees: [{ root, x, z, h, R, yaw }] — drzewa sceny
//   (root — obiekt, który trąba wyrywa i chowa, gdy go zje)
import * as THREE from '../../../vendor/three/three.module.js';
import { G } from '../../core/units.js';   // stałe fizyczne silnika: js/core/units.js

export const ENVIRONMENTS = ['land'];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// granice wartości w zapisie gry: położenie (m), prędkość (m/s), zjedzona objętość (m³) i masa (kg), czas (s), liczniki
const SAVE_MAX = { x: 1e5, z: 1e5, vx: 200, vz: 200, V: 1e6, eatenMass: 1e12, time: 1e8, eaten: 1e9, thrown: 1e9 }, SIGNED = new Set(['x', 'z', 'vx', 'vz']);
export const radiusOf = (V) => 1.2 + 1.0 * Math.cbrt(Math.max(0, V));

export function createTornadoPlayer({ control, groundAt = () => 0, items = null, destruct = null, trees = [], x = 0, z = 0 }) {
  const P = { x, z, vx: 0, vz: 0, V: 0, R: radiusOf(0), held: [], eating: [], eaten: 0, eatenMass: 0, time: 0, thrown: 0 };
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _o = new THREE.Vector3();
  const meta = new WeakMap(), noPick = new WeakMap();   // rzecz → opis (źródło, masa, rozmiar); rzecz → czas, od którego wolno ją znów złapać
  const cap = () => 3 + Math.floor(P.R * 1.5);
  const canEat = (t) => t.size < 0.6 * P.R && t.m < 30 * P.R ** 3;
  const canLift = (t) => t.size < 1.8 * P.R && t.m < 150 * P.R ** 3;
  const gy = (px, pz) => { const h = groundAt(px, pz); return h == null ? 0 : h; };

  // opis rzeczy: przedmiot (półwymiary i masa z modelu) albo bryła świata zniszczeń
  function itemOf(it) {
    let t = meta.get(it); if (!t) meta.set(it, t = { src: 'item', ref: it });
    return measure(t);
  }
  // wymiary przedmiotu na teraz: prasa mogła go zgnieść, także niesionego
  function measure(t) {
    if (t.src !== 'item') return t;
    const [hx, hy, hz] = t.ref.half;
    t.m = t.ref.mass; t.size = 2 * Math.max(hx, hy, hz); t.r = Math.hypot(hx, hy, hz); t.vol = 8 * hx * hy * hz;
    return t;
  }
  function bodyOf(b) {
    let t = meta.get(b); if (t) return t;
    t = { src: 'body', ref: b, m: b.m, size: b.eatSize ?? b.size, r: b.r, vol: b.vol || 0.001 };
    meta.set(b, t); return t;
  }
  const alive = (t) => (t.src === 'item' ? !t.ref.removed : destruct && destruct.bodies.has(t.ref));
  function hold(t) {
    if (t.src === 'item') { t.ref.held = true; } else t.ref.state = 'held';
    t.ref.v.set(0, 0, 0); t.ref.w.set(0, 0, 0);
  }
  function startEat(t) {
    hold(t);
    const p = t.ref.p, dx = p.x - P.x, dz = p.z - P.z;
    t.eat = { t: 0, dur: 0.6 + Math.min(0.8, t.size * 0.25), a: Math.atan2(dz, dx), r: Math.max(0.3, Math.hypot(dx, dz)), y0: p.y - gy(P.x, P.z),
      s0: t.src === 'item' ? (t.ref.mesh ? t.ref.mesh.scale.clone() : null) : t.ref.shrink ?? 1 };
    P.eating.push(t);
  }
  function startLift(t) {
    hold(t); if (t.src === 'body') t.ref.thrown = false;
    const p = t.ref.p, dx = p.x - P.x, dz = p.z - P.z;
    const heavy = clamp(t.m / (150 * P.R ** 3), 0, 1);   // ciężkie krążą niżej i wolniej, lekkie wyżej i szybciej
    t.orbit = { a: Math.atan2(dz, dx), r: P.R * (1.0 + 0.6 * Math.random()), h: 0.8 + (1 - heavy) * P.R * 1.6 * Math.random() + t.size * 0.4, spd: (7 + P.R * 1.5) * (1 - 0.5 * heavy), wob: Math.random() * 6.28 };
    P.held.push(t);
  }
  function grow(t) { P.V += t.vol; P.R = radiusOf(P.V); P.eaten++; P.eatenMass += t.m; }
  function gone(t) {
    if (t.src === 'item') { if (!t.ref.removed) items.remove(t.ref); return; }
    const b = t.ref; if (b.tree) { b.tree.root.visible = false; b.tree.eaten = true; }
    destruct.removeBody(b);
  }
  // wyrwane drzewo: bryła świata zniszczeń (środek w 40 % wysokości — tak się obraca), model drzewa idzie za nią
  function uproot(tr) {
    tr.alive = false;
    const root = tr.root, h = tr.h, s0 = root.scale.x, at = { position: new THREE.Vector3(tr.x, root.position.y + h * 0.4, tr.z), quaternion: root.quaternion.clone() };
    const pts = [];
    for (let k = 0; k < 6; k++) { const a = k * 1.047; pts.push(Math.cos(a) * 0.4, -h * 0.4, Math.sin(a) * 0.4, Math.cos(a) * tr.R * 0.8, h * 0.3, Math.sin(a) * tr.R * 0.8); }
    pts.push(0, h * 0.6, 0);
    const b = destruct.addObject(at, { m: Math.round(3.5 * h * h), pts: new Float32Array(pts), r: h * 0.6, A: h * tr.R * 0.9, size: h, vol: h * tr.R * tr.R * 0.25, kind: 'tree', sleep: false, name: 'tree',
      onSync: (bb) => { root.quaternion.copy(bb.q); root.position.copy(_o.set(0, -h * 0.4, 0).applyQuaternion(bb.q)).add(bb.p); root.scale.setScalar(s0 * (bb.shrink ?? 1)); } });
    b.tree = tr; b.eatSize = h * 0.35; b.v.set(0, 3, 0); tr.body = b;
    return bodyOf(b);
  }

  function step(dt, move, camera) {
    P.time += dt;
    // ruch: kierunek z klawiszy (świat), prędkość rośnie z rozmiarem
    const sp = 7 + P.R * 0.8, k = 1 - Math.exp(-4 * dt);
    P.vx += (move[0] * sp - P.vx) * k; P.vz += (move[1] * sp - P.vz) * k;
    P.x += P.vx * dt; P.z += P.vz * dt;
    // wygląd i wiatr wiru na miarę
    control.drive({ strength: clamp(P.R / 12, 0.15, 1), rc: P.R, top: 30 + P.R * 11, vmax: 22 + P.R * 4.5, kind: 'land' });
    const T = control.step(dt, [P.x, P.z], { camera, groundAt: gy, isWater: () => false });
    if (!T) return;
    const g0 = gy(P.x, P.z), pull = P.R * 3 + 3, c = cap();
    // co jest w zasięgu: zjeść, podnieść albo tylko obudzić (wiatr nim rzuca)
    const consider = (t, wake) => {
      const p = t.ref.p, dx = p.x - P.x, dz = p.z - P.z;
      if (Math.abs(dx) > pull + t.r || Math.abs(dz) > pull + t.r) return;
      const d = Math.hypot(dx, dz) - t.r * 0.3;
      if (d > pull || p.y - g0 > T.top * 0.5 || (noPick.get(t.ref) || 0) > P.time) return;
      if (canEat(t)) startEat(t);
      else if (canLift(t) && d < P.R * 1.6 + 2 && P.held.length < c) startLift(t);
      else if (d < P.R * 2.2) wake();
    };
    if (items) for (const it of [...items.list]) if (!it.held && !it.fixed && !it.owner) consider(itemOf(it), () => items.wake(it));
    if (destruct) for (const b of destruct.bodies) if (b.state !== 'held' && b.state !== 'static') consider(bodyOf(b), () => destruct.wake(b));
    // drzewa: wyrwane, potem niesione albo zjedzone
    if (destruct) for (const tr of trees) {
      if (!tr.alive || Math.abs(tr.x - P.x) > P.R * 2 + 3 || Math.abs(tr.z - P.z) > P.R * 2 + 3) continue;
      if (Math.hypot(tr.x - P.x, tr.z - P.z) > P.R * 1.5 + tr.R * 0.5 || P.R < tr.h * 0.22) continue;
      const t = uproot(tr);
      if (canEat(t)) startEat(t); else if (P.held.length < c) startLift(t); else t.ref.state = 'active';
    }
    // zjadane: spirala do środka i w górę, maleją, znikają
    for (let i = P.eating.length - 1; i >= 0; i--) {
      const t = P.eating[i], e = t.eat, o = t.ref;
      if (!alive(t)) { P.eating.splice(i, 1); continue; }
      e.t += dt;
      const f = clamp(e.t / e.dur, 0, 1), r = e.r * (1 - f) + P.R * 0.3 * f;
      e.a += (5 + 6 / Math.max(0.5, r)) * dt;
      o.p.set(P.x + Math.cos(e.a) * r, g0 + e.y0 + f * f * (P.R * 3 + 6), P.z + Math.sin(e.a) * r);
      _q.setFromEuler(_e.set(dt * 7, dt * 9, dt * 5)); o.q.multiply(_q);
      if (t.src === 'item') { if (e.s0 && o.mesh) o.mesh.scale.copy(e.s0).multiplyScalar(1 - 0.85 * f); }
      else { o.shrink = e.s0 * (1 - 0.85 * f); o.moved = true; }
      if (f >= 1) { P.eating.splice(i, 1); gone(t); grow(t); }
    }
    // niesione: krążą w wirze; gdy trąba urośnie, zjada je
    for (let i = P.held.length - 1; i >= 0; i--) {
      const t = P.held[i], o = t.ref;
      if (!alive(t)) { P.held.splice(i, 1); continue; }
      if (canEat(measure(t))) { P.held.splice(i, 1); t.orbit = null; startEat(t); continue; }
      const ob = t.orbit; ob.a += ob.spd / ob.r * dt; ob.wob += dt * 2;
      const tx = P.x + Math.cos(ob.a) * ob.r, tz = P.z + Math.sin(ob.a) * ob.r, ty = g0 + ob.h + Math.sin(ob.wob) * 0.4 + t.r * 0.5;
      const kk = 1 - Math.exp(-5 * dt);
      o.v.set((tx - o.p.x) * kk / dt, (ty - o.p.y) * kk / dt, (tz - o.p.z) * kk / dt);   // prędkość do rzutu
      o.p.x += (tx - o.p.x) * kk; o.p.y += (ty - o.p.y) * kk; o.p.z += (tz - o.p.z) * kk;
      _q.setFromEuler(_e.set(dt * 1.5, dt * 2.5, dt)); o.q.multiply(_q); o.moved = true;
    }
  }

  // rzut: najcięższa niesiona rzecz leci w punkt (tor balistyczny)
  function throwAt(point) {
    if (!P.held.length) return null;
    let bi = 0; P.held.forEach((t, i) => { if (t.m > P.held[bi].m) bi = i; });
    const t = P.held.splice(bi, 1)[0], o = t.ref;
    t.orbit = null; noPick.set(o, P.time + 2.5);
    if (t.src === 'item') { o.held = false; items.wake(o); } else { o.state = 'active'; o.thrown = true; }
    const speed = 20 + P.R * 2, d = point.clone().sub(o.p), L = d.length(), tf = Math.max(0.15, L / speed);
    o.v.copy(d).divideScalar(tf); o.v.y += 0.5 * G * tf;
    o.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(4);
    P.thrown++;
    return t;
  }
  // cel z promienia (mysz): pierwsza stojąca część budynku albo grunt; do 600 m
  const parts = new Set();
  function aimAt(origin, dir) {
    const p = new THREE.Vector3();
    for (let s = 2; s < 600; s += 1) {
      p.copy(origin).addScaledVector(dir, s);
      if (p.y <= gy(p.x, p.z)) { p.y = gy(p.x, p.z); return p; }
      if (destruct) {
        parts.clear(); destruct.query(p.x, p.z, 0.5, parts);
        for (const q of parts) { const b = q.aabb; if (p.x >= b[0] && p.x <= b[3] && p.y >= b[1] && p.y <= b[4] && p.z >= b[2] && p.z <= b[5]) return p; }
      }
    }
    return p;
  }

  // zapis gry: ruch i wielkość trąby, przedmioty w wirze i zjadane (indeksy świata przedmiotów — ctx), zjedzone drzewa
  // i drzewa wyrwane (gdzie są, jak lecą, czy niesie je wir — właściciel, 2026-12-28); odłamki w wirze zostają w zapisie świata
  // zniszczeń (po wczytaniu spadają)
  function save(ctx) {
    const r6 = (v) => Math.round(v * 1e6) / 1e6;
    return { x: r6(P.x), z: r6(P.z), vx: r6(P.vx), vz: r6(P.vz), V: r6(P.V), eaten: P.eaten, eatenMass: r6(P.eatenMass), thrown: P.thrown, time: r6(P.time),
      held: P.held.filter((t) => t.src === 'item').map((t) => (ctx && ctx.indexOf ? ctx.indexOf(t.ref) : -1)).filter((i) => i >= 0),
      // zjadane w chwili zapisu: po wczytaniu zjadanie zaczyna się od nowa z miejsca, w którym są (i tak znikną)
      eating: P.eating.filter((t) => t.src === 'item').map((t) => (ctx && ctx.indexOf ? ctx.indexOf(t.ref) : -1)).filter((i) => i >= 0),
      trees: trees.map((tr, i) => (tr.eaten ? tr.id ?? i : null)).filter((x) => x != null),   // drzewo po id obiektu sceny (bez id — numer na liście)
      up: trees.map((tr, i) => (tr.alive || tr.eaten || !tr.body ? null : pose(tr, tr.id ?? i, r6))).filter(Boolean) };
  }
  // wyrwane drzewo: s — 'held' (niesione), 'eating' (zjadane), 'sleep' (leży), 'fly' (leci, toczy się), 'lost' (bryły już nie ma —
  // wypadło poza świat)
  function pose(tr, id, r6) {
    const b = tr.body, on = destruct.bodies.has(b), of = (l) => l.some((t) => t.ref === b);
    return { t: id, s: !on ? 'lost' : of(P.eating) ? 'eating' : of(P.held) ? 'held' : b.state === 'sleep' ? 'sleep' : 'fly', p: b.p.toArray().map(r6), q: b.q.toArray().map(r6), v: b.v.toArray().map(r6), w: b.w.toArray().map(r6), ...(b.thrown ? { th: 1 } : {}) };
  }
  const nums = (a, n, max) => Array.isArray(a) && a.length === n && a.every((x) => Number.isFinite(x) && Math.abs(x) <= max);
  function restore(tr, u) {
    if (!destruct || !tr.alive || !nums(u.p, 3, 1e5) || !nums(u.q, 4, 1.01) || !(Math.hypot(...u.q) > 0.5) || !nums(u.v, 3, 1e3) || !nums(u.w, 3, 1e3)) return;
    const t = uproot(tr), b = t.ref; b.p.fromArray(u.p); b.q.fromArray(u.q).normalize(); b.v.fromArray(u.v); b.w.fromArray(u.w); b.moved = true;
    if (u.s === 'lost') { tr.root.visible = false; destruct.removeBody(b); } else if (u.s === 'eating') startEat(t); else if (u.s === 'held' && P.held.length < cap()) startLift(t); else { b.state = u.s === 'sleep' ? 'sleep' : 'active'; b.thrown = !!u.th; }
  }
  function load(d, ctx) {
    if (!d) return;
    // tylko liczby w granicach gry: zapis z prędkością 1e300 wynosił trąbę poza każdą siatkę i pętla wiatru nie miała końca
    for (const k of Object.keys(SAVE_MAX)) if (typeof d[k] === 'number' && Number.isFinite(d[k])) P[k] = clamp(d[k], SIGNED.has(k) ? -SAVE_MAX[k] : 0, SAVE_MAX[k]);
    P.eaten = Math.floor(P.eaten); P.thrown = Math.floor(P.thrown); P.R = radiusOf(P.V);
    // starsze zapisy mają numery na liście drzew — znaczą to samo tylko w niezmienionej scenie
    const same = !ctx || ctx.sameScene !== false;
    const treeOf = (i) => (typeof i === 'string' ? trees.find((x) => x.id === i) : same && Number.isInteger(i) ? trees[i] : null);
    for (const i of Array.isArray(d.trees) ? d.trees : []) { const tr = treeOf(i); if (tr) { tr.alive = false; tr.eaten = true; tr.root.visible = false; } }
    for (const i of Array.isArray(d.held) ? d.held : []) { const it = ctx && ctx.item ? ctx.item(i) : null; if (it && !it.removed && P.held.length < cap()) startLift(itemOf(it)); }
    for (const i of Array.isArray(d.eating) ? d.eating : []) { const it = ctx && ctx.item ? ctx.item(i) : null; if (it && !it.removed && !it.held) startEat(itemOf(it)); }
    for (const u of Array.isArray(d.up) ? d.up : []) { const tr = u && typeof u === 'object' ? treeOf(u.t) : null; if (tr) restore(tr, u); }
  }
  // koniec gry (Stop): przedmioty puszczone, drzewa widoczne (miejsce obiektów ustawia scena), trąba znów z pogody
  function reset() {
    for (const t of [...P.held, ...P.eating]) if (t.src === 'item') t.ref.held = false;
    P.held.length = 0; P.eating.length = 0;
    for (const tr of trees) { tr.root.visible = true; tr.alive = true; tr.eaten = false; tr.body = null; }
    control.release();
  }

  Object.defineProperty(P, 'cap', { get: cap });
  return { P, get cap() { return cap(); }, step, throwAt, aimAt, save, load, reset };
}
