// Silnik GameLaboratory · zbieranie i odtwarzanie stanu gry (moduł Save/Load; format i magazyn: js/scene/save.js, opis:
// docs/scene/save.md). Woła go gra (js/engine/play.js): collectSave(g) → zapis, applySave(zapis, g) → ostrzeżenia.
// Odtwarzanie idzie na świeżo uruchomionej grze (start bez reguł „start”): zachowania mają stan ze sceny i dostają swój
// z zapisu — fizyka zostaje prawdziwa (ustawiany jest stan symulacji, nie warunki).
//   g: { scene, runs, me, rules, items, destruct, weather, volcano (scena bazowa z erupcją: volcano, seekVolcano), ui, camera, orbit, time, phase, kit (JUNK_KIT), root (scena 3D
//        na przedmioty powstałe w grze) }
//   Kolejność odtwarzania: świat przedmiotów (indeksy dla trzymanych przedmiotów), świat zniszczeń, zachowania, reguły,
//   pogoda, drzewka UI gry, kamera.
import * as THREE from '../../vendor/three/three.module.js';
import { FORMAT, VERSION, oldKeysOf, sameHash, sceneHash, sceneKey } from '../scene/save.js';
import { plain, assignInto } from '../core/plain.js';
import { pick as pickPath, place } from '../gameui/dom.js';

const arr = (v) => plain(v);

/* ---------------- świat przedmiotów złomowiska (land/items.js) ---------------- */
// przedmioty ze sceny (po id obiektu) i powstałe w grze (rodzaj, wariant, masa) — położenie, obrót, prędkości, zgniecenie,
// ciepło, sen, trzymanie przez chwytak (układ względem chwytaka)
function itemsSave(items, runs) {
  const objOf = new Map(runs.filter((r) => r.id === 'item').map((r) => [r.run.state, r.obj.id]));
  const list = [], index = new Map();
  for (const it of items.list) {
    const o = objOf.get(it) || null; if (!o && !it.spawned) continue;
    index.set(it, list.length);
    list.push({ o, ...(o ? {} : { kind: it.kind, variant: it.variant || 0, mass: it.mass }), p: arr(it.p), q: arr(it.q), v: arr(it.v), w: arr(it.w),
      ...(it.scale ? { scale: it.scale.slice() } : {}), heat: +(it.heat || 0).toFixed(4), temp: +(Number.isFinite(it.temp) ? it.temp : 20).toFixed(2), ...(it.burnT ? { burnT: +it.burnT.toFixed(3) } : {}), ...(it.sleep2 ? { sleep: 1 } : {}),
      ...(it.held && it.local ? { local: arr(it.local), qRel: arr(it.qRel) } : {}) });
  }
  const gone = [...objOf].filter(([it]) => it.removed).map(([, id]) => id);
  return { data: { list, gone }, index };
}
function itemsLoad(d, items, runs, kit, root, warn) {
  const byObj = new Map(runs.filter((r) => r.id === 'item').map((r) => [r.obj.id, r.run.state]));
  for (const id of d.gone || []) { const it = byObj.get(id); if (it && !it.removed) items.remove(it); }
  const map = [];
  (d.list || []).forEach((s, i) => {
    if (!s) { warn.push(`item no. ${i + 1}: damaged entry in the save — skipped`); return; }
    let it = s.o ? byObj.get(s.o) : null;
    if (s.o && !it) { warn.push(`item ${s.o}: not in the scene any more`); return; }
    if (!it) {
      if (!kit || !kit.mods || !Object.hasOwn(kit.mods, s.kind)) { warn.push(`item "${s.kind}": unknown kind`); return; }
      it = kit.spawn(items, s.kind, { at: s.p, q: new THREE.Quaternion().fromArray(s.q), variant: s.variant || 0, mass: s.mass, parent: root, scale: s.scale || [1, 1, 1] });
    } else if (s.scale) items.setScale(it, s.scale);
    it.p.fromArray(s.p); it.q.fromArray(s.q); it.v.fromArray(s.v); it.w.fromArray(s.w);
    it.heat = Number.isFinite(+s.heat) ? +s.heat : 0; it.temp = Number.isFinite(+s.temp) ? +s.temp : 20; it.burnT = Number.isFinite(s.burnT) && s.burnT > 0 ? s.burnT : 0; it.sleep2 = !!s.sleep; it.sleep = 0;   // burnT — postęp spalania w piecu
    if (s.local) { it.local = new THREE.Vector3().fromArray(s.local); it.qRel = new THREE.Quaternion().fromArray(s.qRel); }
    map[i] = it;
  });
  items.sync();
  return map;
}

/* ---------------- zbieranie ---------------- */
export function collectSave(g, { slot = '', label = '' } = {}) {
  const S = { format: FORMAT, version: VERSION, scene: { name: g.scene.name, key: sceneKey(g.scene), hash: sceneHash(g.scene) },
    slot: String(slot), label, savedAt: new Date().toISOString(), phase: g.phase === 'ended' ? 'ended' : 'playing', time: +g.time.toFixed(3),
    player: g.me ? g.me.obj.id : null, camera: { pos: arr(g.camera.position), target: arr(g.orbit.target) }, objects: {}, worlds: {}, ui: {} };
  let ctx = { indexOf: () => -1 };
  if (g.items) { const r = itemsSave(g.items, g.runs); S.worlds.items = r.data; ctx = { indexOf: (it) => (r.index.has(it) ? r.index.get(it) : -1) }; }
  // bryły świata zniszczeń (chwytak trzyma też gruz): numer z literą „d”, żeby nie pomylić z przedmiotem
  if (g.destruct) {
    const index = new Map(), items = ctx.indexOf; S.worlds.destruct = g.destruct.world.save({ index });
    ctx = { indexOf: (it) => (index.has(it) ? 'd' + index.get(it) : items(it)) };
  }
  for (const r of g.runs) {
    let st = null;
    try { st = r.run.save ? r.run.save(ctx) : r.run.state && Object.keys(r.run.state).length ? { state: plain(r.run.state) } : null; }
    catch (e) { throw new Error(`${r.obj.name}: ${e.message}`); }   // zapis bez stanu obiektu byłby niepełny: błąd całego zapisu, slot zostaje, jaki był
    if (st != null) S.objects[r.obj.id] = { behavior: r.id, state: st };
  }
  if (g.rules) S.rules = g.rules.save();
  if (g.weather && (g.weather.on || g.weather.conditions)) S.weather = g.weather.save();
  if (g.volcano && g.volcano.volcano) S.volcano = { time: g.volcano.volcano.time };   // lawa: sam czas — z niego wychodzi ta sama
  if (g.ui) {
    const trees = {}, points = {};
    for (const b of g.ui.def.windows.flatMap((w) => w.body || [])) {
      if (b.type !== 'tree') continue;
      if (!trees[b.tree]) { const t = g.ui.tree(b.tree); if (t) trees[b.tree] = t.toJSON(); }
      if (b.points) points[b.points] = pickPath(g.ui.state, b.points);
    }
    if (Object.keys(trees).length) S.ui = { trees, points };
  }
  return S;
}

/* ---------------- odtwarzanie ---------------- */
// zapis gotowej sceny sprzed stałych id (do 0.239 jej obiekty dostawały nowe id przy każdym otwarciu): gdy zachowania w zapisie
// są po kolei te same co w grze, obiekt nr n z zapisu to obiekt nr n sceny — id zamienione wszędzie w zapisie; inaczej bez zmian
function adoptIds(S, g) {
  if (!oldKeysOf(g.scene).includes(S.scene.key)) return S;
  const was = Object.entries(S.objects), has = new Set(g.scene.objects.map((o) => o.id));
  if (!was.length || was.some(([id]) => has.has(id))) return S;
  const runs = g.runs.filter((r) => r.run.save || (r.run.state && Object.keys(r.run.state).length));
  if (runs.length !== was.length || !was.every(([, o], i) => o && o.behavior === runs[i].id)) return S;
  const ids = new Map(was.map(([id], i) => [id, runs[i].obj.id]));
  const swap = (v) => (typeof v === 'string' ? ids.get(v) ?? v : Array.isArray(v) ? v.map(swap) : v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype ? Object.fromEntries(Object.entries(v).map(([k, x]) => [ids.get(k) ?? k, swap(x)])) : v);
  return swap(S);
}
// zapis już sprawdzony (normalizeSave); gra świeżo uruchomiona. → [ostrzeżenia] (scena zmieniona od zapisu, pominięte części)
export function applySave(S, g) {
  S = adoptIds(S, g);
  const warn = [], sameScene = sameHash(g.scene, S.scene.hash);
  if (!sameScene) warn.push('the scene changed since the save — what no longer matches is skipped');
  let ctx = { item: () => null, sameScene };
  if (S.worlds.items) {
    if (g.items) { const map = itemsLoad(S.worlds.items, g.items, g.runs, g.kit, g.root, warn); ctx = { ...ctx, item: (i) => map[i] || null }; }
    else warn.push('the junkyard items: no items world in this scene');
  }
  if (S.worlds.destruct) {
    const index = [], item = ctx.item;
    ctx = { ...ctx, item: (i) => (typeof i === 'string' && i[0] === 'd' ? index[+i.slice(1)] || null : item(i)) };
    if (!g.destruct || !g.destruct.world.load(S.worlds.destruct, { sameScene, skip: (t) => warn.push(t), index })) warn.push('the destruction: the buildings differ from the save, or the save is damaged');
  }
  for (const [id, o] of Object.entries(S.objects)) {
    const r = g.runs.find((x) => x.obj.id === id);
    if (!r) { warn.push(`object ${id}: not in the game any more`); continue; }
    if (!o) { warn.push(`${r.obj.name}: damaged entry in the save — skipped`); continue; }
    if (r.id !== o.behavior) { warn.push(`${r.obj.name}: the behaviour changed (${o.behavior} → ${r.id})`); continue; }
    try { if (r.run.load) r.run.load(o.state, ctx); else if (o.state && o.state.state && r.run.state) assignInto(r.run.state, o.state.state); }
    // wyjątek w odtwarzaniu stanu zachowania zostawiłby obiekt w połowie — błąd całego wczytania (gra staje, docs/scene/save.md);
    // zmieniona scena (brak obiektu, inne zachowanie) to ostrzeżenia wyżej
    catch (e) { throw new Error(`${r.obj.name}: ${e.message}`); }
  }
  if (S.rules && g.rules) warn.push(...g.rules.load(S.rules, { sameScene }));
  if (S.weather && g.weather) g.weather.restore(S.weather);
  if (S.volcano && g.volcano && g.volcano.volcano) g.volcano.seekVolcano(S.volcano.time);
  const plainObj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
  if (S.ui.trees && typeof S.ui.trees === 'object' && g.ui) {
    for (const [name, t] of Object.entries(S.ui.trees)) { const ts = g.ui.tree(name); if (!t || typeof t !== 'object' || Array.isArray(t)) warn.push(`game UI tree "${name}": damaged entry in the save — skipped`); else if (ts) ts.load(t); else warn.push(`game UI tree "${name}": not in the game UI`); }
    for (const [path, v] of Object.entries(plainObj(S.ui.points))) if (v != null) g.ui.set((s) => place(s, path, v));
  }
  if (S.camera) { g.camera.position.fromArray(S.camera.pos); g.orbit.target.fromArray(S.camera.target); }
  return warn;
}
