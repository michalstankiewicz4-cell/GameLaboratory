// Transformator RoadKit: pojazd z laboratorium przygotowany do gry (część ogólna: js/models/shared/transform.js).
//   - dwa poziomy szczegółów w THREE.LOD: LOD0 — model, LOD1 — kopia daleka (bez drobiazgów poniżej 25 cm, geometria
//     uproszczona w kratce 6 cm), która przejmuje ustawienie części modelu (skrzynia, klapa, koła, siłowniki) — w scenie
//     zachowanie rusza modelem bliskim, a z daleka widać kopię w tym samym ustawieniu (js/engine/world.js);
//   - bryły zderzeń z danych modelu (kit.colliders, js/models/shared/colliders.js) — te same, które czyta fizyka;
//   - punkty oparcia podwozia o grunt z danych modelu (kit.groundPoints) — znaczniki 14 cm w układzie swojej części;
//   - strefy trafień z części: kawałki przycięte do kratki 0,6 m, każda w układzie swojej ruchomej części (jedzie z nią).
// transformVehicle(id) → { kit, lod, levels, colliders, groundPoints, hitboxes, kinds, raycast(ray, list?), distance, original, info, ms }
import * as THREE from '../../../vendor/three/three.module.js';
import { VEHICLES, buildVehicle } from './roadkit.js';
import { farCopy, gridHitboxes, finishHitboxes, raycastBoxes } from '../shared/transform.js';
import { resolveColliders } from '../shared/colliders.js';

// kopia daleka pojazdu: najmniejszy kawałek, który zostaje [m], i bok kratki upraszczania [m] (też prefabrykaty sceny)
export const ROAD_FAR = { minSize: 0.25, cell: 0.06 };
export const HIT_CELL = 0.6;
// odległość przełączania jak w świecie sceny (js/engine/world.js): co najmniej 40 m, inaczej 6 × przekątna modelu
export const lodDistance = (root) => Math.max(40, new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).length() * 6);

function cost(root) {
  let tris = 0, meshes = 0; const mats = new Set();
  root.traverse((o) => { if (o.isMesh && o.geometry) { meshes++; mats.add(o.material); const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  return { triangles: Math.round(tris), drawCalls: meshes, materials: mats.size };
}

export function transformVehicle(id, opt = {}) {
  if (!Object.hasOwn(VEHICLES, id)) throw new Error(`transformVehicle: unknown RoadKit vehicle "${id}"`);
  const t0 = performance.now();
  const kit = buildVehicle(id, {}), root = kit.group;
  root.updateMatrixWorld(true);
  const distance = lodDistance(root);
  const t1 = performance.now();
  const far = farCopy(root, opt.far || ROAD_FAR);
  const lod = new THREE.LOD(); lod.name = `${id} (LOD)`;
  lod.addLevel(root, 0); lod.addLevel(far.root, distance);
  const levels = [
    { name: 'LOD0', group: root, distance: 0, ...cost(root), ms: Math.round(t1 - t0) },
    { name: 'LOD1', group: far.root, distance, ...cost(far.root), dropped: far.dropped, ms: Math.round(performance.now() - t1) },
  ];
  // układ kawałka: najbliższa ruchoma część (userData.part) albo korzeń
  const frameOf = (o) => { for (let p = o.parent; p; p = p.parent) if (p.userData.part || p === root) return p; return root; };
  const hitboxes = finishHitboxes(gridHitboxes(root, {
    cell: new THREE.Vector3(HIT_CELL, HIT_CELL, HIT_CELL), frameOf,
    kindOf: (o) => (o.material && o.material.transparent ? null : frameOf(o) === root ? 'model' : frameOf(o).name),
    partOf: (o) => o.name, nodeOf: (f) => (f === root ? 'model' : f.name),
  }), { hpPerM3: { '*': 40 }, linked: () => true });
  const kinds = [...new Set(hitboxes.map((h) => h.kind))];
  const colliders = kit.colliders ? resolveColliders(root, kit.colliders) : [];
  const groundPoints = kit.groundPoints ? resolveColliders(root, kit.groundPoints.map((g) => ({ name: g.name, part: g.part, kind: 'box', at: g.at, half: [0.07, 0.07, 0.07] }))) : [];
  [...colliders, ...groundPoints].forEach((c) => {   // prostopadłościan w układzie części (do promienia i podglądu)
    c.box = new THREE.Box3(new THREE.Vector3(-c.half[0], -c.half[1], -c.half[2]), new THREE.Vector3(...c.half));
    c.matrix = new THREE.Matrix4().compose(new THREE.Vector3(...c.at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(c.rot || [0, 0, 0]))), new THREE.Vector3(1, 1, 1));
    c.volume = 8 * c.half[0] * c.half[1] * c.half[2];
  });
  const raycast = (worldRay, list = hitboxes) => {
    lod.updateMatrixWorld(true);
    const m = new THREE.Matrix4();
    return raycastBoxes(list, worldRay, (h) => (h.matrix ? m.multiplyMatrices(h.object.matrixWorld, h.matrix) : h.frame.matrixWorld));
  };
  const lab = buildVehicle(id, {});
  return { kit, lod, levels, colliders, groundPoints, hitboxes, kinds, raycast, distance, follow: far.follow, info: VEHICLES[id].info, original: { group: lab.group, ...cost(lab.group) }, ms: Math.round(performance.now() - t0) };
}
