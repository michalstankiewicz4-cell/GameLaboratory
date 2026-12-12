// Zwalnianie zasobów karty graficznej obiektu, który właśnie odpada (przebudowa modelu, zmiana podglądu): geometrie,
// materiały (także tablice materiałów), bufory InstancedMesh, pomocniki (SkeletonHelper, linie). Tekstury — tylko na
// życzenie (bywają wspólne: mapy z pamięci podręcznej kitów, MatKit). Materiał wspólny z innym, wciąż widocznym
// obiektem po zwolnieniu nic nie psuje — renderer przygotuje go od nowa przy następnym rysowaniu (koszt jednej klatki).
//   disposeObject(root, { geometry = true, materials = true, textures = false, keep = null }) → liczba zwolnionych
//     keep — Set materiałów lub geometrii, których nie ruszać (współdzielone na stałe)
//   disposeMaterial(m, textures = false)
export function disposeMaterial(m, textures = false) {
  if (!m) return;
  if (textures) {
    for (const k of Object.keys(m)) { const t = m[k]; if (t && t.isTexture) t.dispose(); }
    if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) u.value.dispose();   // własne shadery: tekstury w mundurach
  }
  m.dispose();
}

export function disposeObject(root, { geometry = true, materials = true, textures = false, keep = null } = {}) {
  if (!root) return 0;
  let n = 0;
  const seen = new Set();
  root.traverse((o) => {
    if (o.isInstancedMesh && typeof o.dispose === 'function') { o.dispose(); n++; }
    if (geometry && o.geometry && !seen.has(o.geometry) && !(keep && keep.has(o.geometry))) { seen.add(o.geometry); o.geometry.dispose(); n++; }
    if (materials && o.material) {
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m || seen.has(m) || (keep && keep.has(m))) continue;
        seen.add(m); disposeMaterial(m, textures); n++;
      }
    }
  });
  return n;
}
