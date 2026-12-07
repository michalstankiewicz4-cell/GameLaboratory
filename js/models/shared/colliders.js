// Bryły zderzeń modelu jako dane modelu (nie fizyki). Jeden format dla wszystkich rodzin — jak zderzacze gry Złomowisko:
//   { kind: 'box', at: [x, y, z], half: [hx, hy, hz], rot?: [rx, ry, rz] }   prostopadłościan (środek, półwymiary, obrót)
//   { kind: 'cyl', at, r, h }                                                 walec pionowy (prostopadłościan opisany)
//   { kind: 'hull', points: [x, y, z, …] }                                     bryła wypukła (prostopadłościan wokół punktów)
// Pola dodatkowe dla modeli z ruchomymi częściami (pojazdy: skrzynia, klapa, koła):
//   name — nazwa bryły (podgląd w Transformatorze, labs/transform.html)
//   part — nazwa części (Object3D w drzewie modelu), w której układzie są `at` i `rot` — bryła jedzie z częścią; bez — korzeń
//   where — { klucz: wartość } z userData części, gdy części o tej nazwie jest kilka (koła: { steer: true })
// Model wystawia listę (np. COLLIDERS w js/models/road/trucks/garbage.js, kit.colliders), zachowanie ją czyta.
import * as THREE from '../../../vendor/three/three.module.js';

/** Opis zderzaczy → [{ at, half, rot }] w układzie modelu (albo części). */
export function colliderBoxes(colliders) {
  const out = [];
  for (const c of colliders) {
    if (c.kind === 'box') out.push({ at: c.at, half: c.half, rot: c.rot || null });
    else if (c.kind === 'cyl') out.push({ at: c.at, half: [c.r, c.h / 2, c.r], rot: null });
    else if (c.kind === 'hull') {
      const p = c.points, n = p.length / 3;
      let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += p[i * 3]; cz += p[i * 3 + 2]; }
      cx /= n; cz /= n;
      const a = Math.atan2(cx, cz), ca = Math.cos(a), sa = Math.sin(a);   // obrót wokół y: lokalne z w stronę środka bryły
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < n; i++) {
        const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], l = [x * ca - z * sa, y, x * sa + z * ca];
        for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], l[k]); hi[k] = Math.max(hi[k], l[k]); }
      }
      const m = lo.map((v, k) => (v + hi[k]) / 2), half = lo.map((v, k) => (hi[k] - v) / 2);
      const at = new THREE.Vector3(...m).applyAxisAngle(new THREE.Vector3(0, 1, 0), a).toArray();
      out.push({ at, half, rot: [0, a, 0] });
    }
  }
  return out;
}

/** Zderzacze modelu z częściami → [{ name, part, object, at, half, rot }]: każda bryła przy swojej części (wszystkie części
 *  o tej nazwie, które pasują do `where`); bryła bez części — przy korzeniu. Brak części o podanej nazwie — błąd z opisem. */
export function resolveColliders(root, list = []) {
  const byName = new Map();
  root.traverse((o) => { if (o.name) { if (!byName.has(o.name)) byName.set(o.name, []); byName.get(o.name).push(o); } });
  const out = [];
  list.forEach((c, i) => {
    const objs = c.part ? (byName.get(c.part) || []).filter((o) => !c.where || Object.entries(c.where).every(([k, v]) => o.userData[k] === v)) : [root];
    if (!objs.length) throw new Error(`collider ${c.name || i}: no part "${c.part}"${c.where ? ' with ' + JSON.stringify(c.where) : ''} in the model`);
    const [b] = colliderBoxes([c]);
    for (const object of objs) out.push({ name: c.name || c.part || 'collider', part: c.part || '', object, at: b.at, half: b.half, rot: b.rot });
  });
  return out;
}
