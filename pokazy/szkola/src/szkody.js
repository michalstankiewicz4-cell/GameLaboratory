// Zapis zniszczeń: szyby, drzwi, szyldy, meble, mur, dołki w trawniku i gruz. Zapisuje tylko to, co różni się od całego budynku,
// a po wczytaniu gry odtwarza to po cichu: bez huku, rachunków i świadków.
import { THREE, clamp } from './rdzen.js';
import { ITEMS, PANES, WALLS, SIGNS, solids, ustawOkno } from './budynek.js';
import { DOORS, dirty } from './plan.js';
import * as Z from './zniszczenia.js';
import { dropSolid } from './rece.js';
import * as DM from './dym.js';
import * as DV from './dywany.js';
import * as SP from './spray.js';
import * as PR from './prad.js';
const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), Q = new THREE.Quaternion(), s1 = new THREE.Vector3(), c0 = new THREE.Color(), CZARNY = new THREE.Color('#0d0b0a');
const cm = (x) => Math.round(x * 100) / 100, ty = (x) => Math.round(x * 1000) / 1000, START = new Map(); let odcisk = 0;
/** woła się raz, gdy budynek stoi cały: zapamiętuje miejsca mebli i odcisk planu. Zapis z innego planu się nie przyda, bo numery znaczyłyby co innego */
export function start() {
  let h = 7; const d = (x) => { h = Math.imul(h ^ Math.round(x * 100), 16777619) >>> 0; };
  for (const o of ITEMS) { const m = new THREE.Matrix4(); o.parts[0].getMatrixAt(o.i, m); const bryly = o.solid ? [o.solid] : solids[o.lv].filter((s) => !s.door && !s.wall && !s.mur && s.x1 - s.x0 < 2.4 && s.z1 - s.z0 < 2.4 && Math.abs((s.x0 + s.x1) / 2 - o.x) < .3 && Math.abs((s.z0 + s.z1) / 2 - o.z) < .3 && !Z.cudza(o, s)); START.set(o, { x: o.x, y: o.y, z: o.z, hp: o.hp, lv: o.lv, box: [...o.box], m, solid: o.solid, bryly }); d(o.x); d(o.y); d(o.z); for (const c of o.kind) d(c.charCodeAt(0)); }
  for (const L of [PANES, DOORS, SIGNS]) { d(L.length); for (const o of L) { d(o.x); d(o.y); d(o.z); } } for (const w of WALLS) for (const x of [w.c, w.a0, w.a1, w.y0, w.y1, w.holes.length]) d(x); odcisk = h;
}
const mebel = (o) => o.kind !== 'coat' && !o.held;
export const poczatek = (o) => START.get(o), ruszony = (o) => { const s = START.get(o); return !!s && !o.fly && Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z) > .15; }, przypalony = (o) => o.left < o.fuel * .96 && !o.fire; export { mebel };
/** mebel wraca cały na swoje miejsce */
export function postaw(o) {
  const s = START.get(o); if (!s) return; const L = solids[o.lv]; if (o.solid) { const i = L.indexOf(o.solid); if (i >= 0) L.splice(i, 1); }
  Object.assign(o, { x: s.x, y: s.y, z: s.z, lv: s.lv, hp: s.hp, box: [...s.box], dead: false, lezy: false, lot: null, heat: 0, fire: 0, left: o.fuel, solid: s.solid }); c0.set(o.col || '#ffffff'); for (const I of o.parts) { I.setMatrixAt(o.i, s.m); I.instanceMatrix.needsUpdate = true; I.setColorAt(o.i, c0); I.instanceColor.needsUpdate = true; }
  for (const b of s.bryly) if (!solids[s.lv].includes(b)) solids[s.lv].push(b); dirty[s.lv] = dirty[o.lv] = true; Z.on.zajete(...s.box);
}
/** macierz mebla jako położenie i obrót */
const poza = (o) => { o.parts[0].getMatrixAt(o.i, m4); m4.decompose(v, Q, s1); return [...v.toArray().map(ty), ...Q.toArray().map(ty)]; };
export function zapisz() {
  const numery = (L, f) => L.reduce((a, o, i) => { if (f(o)) a.push(i); return a; }, []), o = { v: 1, plan: odcisk, szyby: numery(PANES, (p) => p.hp <= 0), okna: numery(PANES, (p) => p.otw), dym: DM.zapisz(), dywany: DV.zapisz(), farba: SP.zapisz(), prad: PR.zapisz(), szyldy: numery(SIGNS, (s) => s.dead), drzwi: numery(DOORS, (d) => d.broken), drzwiHp: DOORS.flatMap((d, i) => !d.broken && d.hp < 5 ? [[i, d.hp]] : []), rozbite: numery(ITEMS, (i) => i.dead && mebel(i)), meble: [], mur: [], ziemia: [], gruz: [] };
  ITEMS.forEach((i, n) => { const s = START.get(i); if (i.dead || !mebel(i) || !s) return; const ruszony = Math.hypot(i.x - s.x, i.y - s.y, i.z - s.z) > .02, zar = i.left < i.fuel ? ty(1 - clamp(i.left / i.fuel)) : 0; if (!ruszony && !i.lezy && !zar && i.hp === s.hp) return; o.meble.push({ n, hp: cm(i.hp), ...(zar && { zar }), ...((ruszony || i.lezy) && { poza: poza(i), box: i.box.map(cm), lv: i.lv, w: [i.x, i.y, i.z].map(ty) }), ...(i.lezy && { lezy: [i.solid.x0, i.solid.x1, i.solid.z0, i.solid.z1, i.solid.h].map(cm) }) }); });
  WALLS.forEach((w, n) => { if (!w.cells) return; const L = [], pelne = w.th > .3 ? 4 : 2; let p = 0; w.cells.forEach((c, i) => { if (c.s === 3) return; const k = (c.s === 2 ? 4 : 0) + (c.f[0] ? 1 : 0) + (c.f[1] ? 2 : 0) + 8 * Math.max(0, pelne - c.hp); if (k) { L.push(i - p, k); p = i; } }); if (L.length) o.mur.push([n, w.cells.length, L]); });
  o.ziemia = Z.dolki(); o.gruz = Z.gruz(); return o;
}
const calk = (n, L) => Number.isInteger(n) && n >= 0 && n < L.length, liczby = (a, n) => Array.isArray(a) && a.length === n && Array.from(a).every(Number.isFinite), lista = (x) => Array.isArray(x) ? x : [];
/** odtwarza zniszczenia; zwraca false, gdy zapisu nie da się użyć */
export function wczytaj(o) {
  if (!o || o.v !== 1 || o.plan !== odcisk) return false;
  for (const n of lista(o.szyby)) if (calk(n, PANES)) Z.bezSzyby(PANES[n]);
  for (const n of lista(o.okna)) if (calk(n, PANES)) { const p = PANES[n]; p.otw = true; p.o = 1; ustawOkno(p); }
  DM.wczytaj(o.dym); DV.wczytaj(o.dywany);
  for (const n of lista(o.szyldy)) if (calk(n, SIGNS)) { SIGNS[n].dead = true; SIGNS[n].m.visible = false; }
  for (const n of lista(o.drzwi)) if (calk(n, DOORS) && DOORS[n].leaves) Z.bezDrzwi(DOORS[n]);
  for (const p of lista(o.drzwiHp)) if (liczby(p, 2) && calk(p[0], DOORS)) DOORS[p[0]].hp = clamp(p[1], .1, 5);
  for (const n of lista(o.rozbite)) if (calk(n, ITEMS) && !ITEMS[n].dead) Z.bezMebla(ITEMS[n]);
  for (const e of lista(o.meble)) { const i = calk(e?.n, ITEMS) && ITEMS[e.n]; if (!i || i.dead || i.kind === 'coat') continue; if (Number.isFinite(e.hp)) i.hp = clamp(e.hp, .1, 99);
    if (e.zar > 0 && i.fuel) { const k = clamp(e.zar, 0, .98); i.left = i.fuel * (1 - k); c0.set(i.col || '#ffffff').lerp(CZARNY, Math.min(1, k * 1.7)); for (const I of i.parts) { I.setColorAt(i.i, c0); I.instanceColor.needsUpdate = true; } }
    if (!liczby(e.poza, 7) || !liczby(e.box, 6) || !liczby(e.w, 3) || !calk(e.lv, solids)) continue;
    const lezy = liczby(e.lezy, 5); if (lezy) Z.bezBryly(i); else dropSolid(i);
    m4.compose(v.fromArray(e.poza), Q.fromArray(e.poza, 3).normalize(), s1.set(1, 1, 1)); for (const I of i.parts) { I.setMatrixAt(i.i, m4); I.instanceMatrix.needsUpdate = true; I.frustumCulled = false; }
    [i.x, i.y, i.z] = e.w; i.box = [...e.box]; i.lv = e.lv; if (lezy) { const [x0, x1, z0, z1, h] = e.lezy; i.lezy = true; i.solid = { x0, x1, z0, z1, h, low: true, lezy: true }; solids[i.lv].push(i.solid); } }
  for (const m of lista(o.mur)) { const w = calk(m?.[0], WALLS) && WALLS[m[0]]; if (!w || !Array.isArray(m[2])) continue; Z.naCegly(w); if (w.cells.length !== m[1]) continue; const pelne = w.th > .3 ? 4 : 2; let p = 0; for (let i = 0; i + 1 < m[2].length; i += 2) { p += m[2][i]; const c = w.cells[p], k = m[2][i + 1]; if (!c || c.s === 3 || !Number.isInteger(k)) continue; if (k & 4) c.s = 2; c.f = [k & 1, k >> 1 & 1]; c.hp = pelne - (k >> 3); } Z.murOdNowa(w); }
  SP.wczytaj(o.farba); PR.wczytaj(o.prad); Z.wkop(lista(o.ziemia)); Z.wysyp(lista(o.gruz)); for (let i = 0; i < 4; i++) dirty[i] = true; return true;
}
