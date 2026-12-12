// Silnik GameLaboratory · rysowanie jednakowych modeli sceny instancjami (jak przedmioty w grze Złomowisko, repo Trash):
// prefabrykat z `instanced: true` daje obiektom kopie jednego modelu ze wspólną geometrią i materiałami, a świat rysuje
// każdą parę (geometria, materiał) wszystkich obiektów jednym InstancedMesh — setki przedmiotów w kilkudziesięciu
// wywołaniach rysowania, z cieniami.
// Obiekt zostaje sobą: jego siatki są w drzewie sceny (ukryte), więc zachowania ruszają nim jak zwykle, wskazywanie
// myszą i obrysy działają, a macierz instancji to macierz świata ukrytej siatki (położenie, obrót, skala, wersja bliska
// i daleka — co klatkę). Siatka, która przestała być wspólna (inny materiał — pole „materials”, żarzenie; inna
// geometria — zgniecenie DeformKit), rysuje się sama; gdy wróci do wspólnej, znowu jest instancją.
//   createInstancing(scene) → { add(group), remove(group), update(), has(group, mesh), keys(group), stats(), dispose() }
//     add(group) — siatki grupy (model bliski albo daleki obiektu) do instancji; remove(group) — z powrotem
//     update() — raz na klatkę przed rysowaniem: macierze świata obiektów i instancje
import * as THREE from '../../vendor/three/three.module.js';

export function createInstancing(scene) {
  const members = new Map();   // grupa → [{ m, geo, mat, key }]
  const buckets = new Map();   // klucz pary → { im, cap, n }
  const holder = new THREE.Group(); holder.name = 'instances'; scene.add(holder);   // poza korzeniem obiektów: myszka wskazuje obiekty, nie instancje
  const keyOf = (geo, mat) => geo.uuid + '|' + mat.uuid;

  function add(group) {
    if (!group || members.has(group)) return;
    const list = [];
    group.traverse((m) => {
      // tylko zwykłe siatki z jednym materiałem, widoczne z założenia (część ukryta przez model zostaje sobą)
      if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || Array.isArray(m.material) || !m.visible) return;
      list.push({ m, geo: m.geometry, mat: m.material, key: keyOf(m.geometry, m.material) });
      m.visible = false;
    });
    members.set(group, list);
  }
  function remove(group) {
    const list = members.get(group); if (!list) return;
    for (const x of list) x.m.visible = true;
    members.delete(group);
    // kubełki, których nikt już nie używa — zdjęte i zwolnione (bez tego zostają do końca świata)
    const used = new Set(); for (const l of members.values()) for (const x of l) used.add(x.key);
    for (const x of list) { const b = buckets.get(x.key); if (b && !used.has(x.key)) { holder.remove(b.im); b.im.dispose(); buckets.delete(x.key); } }
  }
  // instancje jednej pary; pojemność rośnie skokami (nowe InstancedMesh, stare zwolnione — geometria i materiał są wspólne)
  function bucket(x, need) {
    let b = buckets.get(x.key);
    if (b && b.cap >= need) return b;
    const cap = Math.max(16, need * 2), im = new THREE.InstancedMesh(x.geo, x.mat, cap);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = true; im.castShadow = x.m.userData.castShadow !== false; im.receiveShadow = true; im.name = 'instances ' + (x.m.name || x.geo.type);   // castShadow: wyjątek modelu (para geometria + materiał — jedna część)
    if (b) { holder.remove(b.im); b.im.dispose(); }
    holder.add(im);
    b = { im, cap, n: 0 }; buckets.set(x.key, b); return b;
  }
  // widoczna w scenie: siatka podpięta do sceny i wszyscy jej przodkowie widoczni (wersja bliska / daleka, ukryty obiekt)
  function shown(m) {
    for (let p = m.parent; p; p = p.parent) { if (p === scene) return true; if (!p.visible) return false; }
    return false;
  }
  const count = new Map();
  function update() {
    scene.updateMatrixWorld();
    count.clear();
    // najpierw liczba instancji każdej pary (pojemność), potem macierze
    for (const list of members.values()) for (const x of list) {
      const own = x.m.geometry === x.geo && x.m.material === x.mat;
      x.m.visible = !own;   // przestała być wspólna — rysuje się sama
      x.on = own && shown(x.m);
      if (x.on) count.set(x.key, (count.get(x.key) || 0) + 1);
    }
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
    // siatka grupy, którą rysuje instancja (ukryta przez instancje — kopia modelu ma ją pokazać)
    has: (group, m) => (members.get(group) || []).some((x) => x.m === m),
    // liczba par (geometria, materiał) grupy — tyle wywołań rysowania dokłada pierwszy obiekt danego modelu
    keys: (group) => new Set((members.get(group) || []).map((x) => x.key)),
    stats: () => ({ objects: members.size, draws: [...buckets.values()].filter((b) => b.n).length, instances: [...buckets.values()].reduce((s, b) => s + b.n, 0) }),
    dispose() {
      for (const g of [...members.keys()]) remove(g);
      for (const b of buckets.values()) { holder.remove(b.im); b.im.dispose(); }
      buckets.clear(); scene.remove(holder);
    },
  };
}
