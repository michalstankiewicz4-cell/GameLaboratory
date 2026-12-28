// Silnik GameLaboratory · rysowanie jednakowych modeli sceny instancjami (jak przedmioty w grze Złomowisko, repo Trash):
// prefabrykat z `instanced: true` daje obiektom kopie jednego modelu ze wspólną geometrią i materiałami, a świat rysuje
// każdą parę (geometria, materiał) wszystkich obiektów jednym InstancedMesh — setki przedmiotów w kilkudziesięciu
// wywołaniach rysowania, z cieniami. Osobny InstancedMesh mają też części z innymi warstwami albo innym cieniem.
// Obiekt zostaje sobą: jego siatki są w drzewie sceny, tylko na warstwie, której kamera i cienie nie rysują (LAYER, jak
// w js/engine/merging.js) — zachowania ruszają nim i ukrywają jego części jak zwykle (`visible` należy do modelu), promień
// trafia oryginały przez węzeł „pick” grupy, obrysy działają, a macierz instancji to macierz świata ukrytej siatki (położenie, obrót, skala, wersja bliska
// i daleka — co klatkę). Siatka, która przestała być wspólna (inny materiał — pole „materials”, żarzenie; inna
// geometria — zgniecenie DeformKit), rysuje się sama; gdy wróci do wspólnej, znowu jest instancją.
//   createInstancing(scene) → { add(group), remove(group), update(), layersOf(group, mesh), keys(group), alone(group), stats(), dispose() }
//     add(group) — siatki grupy (model bliski albo daleki obiektu) do instancji; remove(group) — z powrotem
//     update() — raz na klatkę przed rysowaniem: macierze świata obiektów i instancje
import * as THREE from '../../vendor/three/three.module.js';
import { LAYER } from './merging.js';

const HIDDEN = (1 << LAYER) >>> 0;

export function createInstancing(scene) {
  const members = new Map();   // grupa → [{ m, geo, mat, key, mask (warstwy modelu), cast, recv, own (rysuje ją instancja) }], pick — węzeł promienia
  const buckets = new Map();   // klucz pary → { im, cap, n }
  const holder = new THREE.Group(); holder.name = 'instances'; scene.add(holder);   // poza korzeniem obiektów: myszka wskazuje obiekty, nie instancje
  const castOf = (m) => m.castShadow && m.userData.castShadow !== false;   // wyjątek modelu: userData.castShadow
  const keyOf = (x) => x.geo.uuid + '|' + x.mat.uuid + '|' + x.mask + (x.cast ? 'c' : '') + (x.recv ? 'r' : '');
  const hide = (x, on) => { x.own = on; if (on) x.m.layers.set(LAYER); else x.m.layers.mask = x.mask | 0; };

  function add(group) {
    if (!group || members.has(group)) return;
    const list = [];
    group.traverse((m) => {
      // tylko zwykłe siatki z jednym materiałem, widoczne z założenia (część ukryta przez model zostaje sobą)
      if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || Array.isArray(m.material) || !m.visible) return;
      const x = { m, geo: m.geometry, mat: m.material, mask: m.layers.mask >>> 0, cast: castOf(m), recv: m.receiveShadow, own: false, on: false, key: '' };
      x.key = keyOf(x); hide(x, true); list.push(x);
    });
    list.pick = new THREE.Object3D(); list.pick.name = 'instances pick'; list.pick.raycast = (rc, hits) => { for (const x of list) if (x.own) x.m.raycast(rc, hits); };
    group.add(list.pick); members.set(group, list);
  }
  function remove(group) {
    const list = members.get(group); if (!list) return;
    for (const x of list) hide(x, false);
    list.pick.removeFromParent(); members.delete(group); sweep();
  }
  // kubełki, których nikt już nie używa — zdjęte i zwolnione (bez tego zostają do końca świata)
  function sweep() {
    const used = new Set(); for (const l of members.values()) for (const x of l) used.add(x.key);
    for (const [k, b] of buckets) if (!used.has(k)) { holder.remove(b.im); b.im.dispose(); buckets.delete(k); }
  }
  // instancje jednej pary; pojemność rośnie skokami (nowe InstancedMesh, stare zwolnione — geometria i materiał są wspólne)
  function bucket(x, need) {
    let b = buckets.get(x.key);
    if (b && b.cap >= need) return b;
    const cap = Math.max(16, need * 2), im = new THREE.InstancedMesh(x.geo, x.mat, cap);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = true; im.castShadow = x.cast; im.receiveShadow = x.recv; im.layers.mask = x.mask | 0; im.name = 'instances ' + (x.m.name || x.geo.type);   // castShadow: wyjątek modelu (para geometria + materiał — jedna część)
    if (b) { holder.remove(b.im); b.im.dispose(); }
    holder.add(im);
    b = { im, cap, n: 0 }; buckets.set(x.key, b); return b;
  }
  // widoczna w scenie: ona sama, podpięta do sceny, i wszyscy jej przodkowie (wersja bliska / daleka, ukryty obiekt)
  function shown(m) {
    for (let p = m; p; p = p.parent) { if (p === scene) return true; if (!p.visible) return false; }
    return false;
  }
  const count = new Map();
  function update() {
    scene.updateMatrixWorld();
    count.clear(); let moved = false;
    // najpierw liczba instancji każdej pary (pojemność), potem macierze
    for (const list of members.values()) for (const x of list) {
      const m = x.m, own = m.geometry === x.geo && m.material === x.mat;
      // warstwy i cień zmienione przez model (też wtedy, gdy oryginał stoi na LAYER: enable / disable — zmienione bity)
      const mask = m.layers.mask >>> 0, base = x.own ? HIDDEN : x.mask, cast = castOf(m);
      if (mask !== base || cast !== x.cast || m.receiveShadow !== x.recv) {
        if (mask !== base) { x.mask = (x.own && (mask & HIDDEN) ? x.mask ^ (mask ^ HIDDEN) : mask) >>> 0; if (x.own) m.layers.set(LAYER); }
        x.cast = cast; x.recv = m.receiveShadow; x.key = keyOf(x); moved = true;
      }
      if (own !== x.own) hide(x, own);   // przestała być wspólna — rysuje się sama
      x.on = own && shown(m);
      if (x.on) count.set(x.key, (count.get(x.key) || 0) + 1);
    }
    if (moved) sweep();
    for (const b of buckets.values()) b.n = 0;
    for (const list of members.values()) for (const x of list) {
      if (!x.on) continue;
      const b = bucket(x, count.get(x.key));
      b.im.setMatrixAt(b.n++, x.m.matrixWorld);
    }
    for (const b of buckets.values()) {
      b.im.count = b.n; b.im.visible = b.n > 0;
      if (b.n) { b.im.instanceMatrix.clearUpdateRanges(); b.im.instanceMatrix.addUpdateRange(0, b.n * 16); b.im.instanceMatrix.needsUpdate = true; b.im.computeBoundingSphere(); }   // obrys wszystkich kopii: odrzucanie poza widokiem i kaskadą cienia
    }
  }
  return {
    add, remove, update,
    // warstwy, które chce model — dla siatki, którą rysuje instancja (kopia modelu ma je dostać); null — nie jest instancją
    layersOf: (group, m) => { const x = (members.get(group) || []).find((q) => q.m === m && q.own); return x ? x.mask : null; },
    // liczba par (geometria, materiał) grupy — tyle wywołań rysowania dokłada pierwszy obiekt danego modelu
    keys: (group) => new Set((members.get(group) || []).filter((x) => x.own).map((x) => x.key)),
    alone: (group) => (members.get(group) || []).filter((x) => !x.own).length,   // części, które rysują się same (inny materiał albo geometria)
    stats: () => ({ objects: members.size, draws: [...buckets.values()].filter((b) => b.n).length, instances: [...buckets.values()].reduce((s, b) => s + b.n, 0) }),
    dispose() {
      for (const g of [...members.keys()]) remove(g);
      for (const b of buckets.values()) { holder.remove(b.im); b.im.dispose(); }
      buckets.clear(); scene.remove(holder);
    },
  };
}
