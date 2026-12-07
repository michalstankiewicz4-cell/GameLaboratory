// ShipKit transformer: turns a lab ship (hundreds of pieces, ~100 draw calls) into a game-ready one.
//  - three levels of detail in a THREE.LOD: LOD0 full detail merged per material, LOD1 lower segment counts without
//    rails, rigging and small pieces, LOD2 a primitive proxy (low hull + boxes); turrets and guns stay separate groups
//    on every level (they train and elevate) and are driven together through aim().
//  - many hitboxes for procedural destruction: the hull cut into compartments (length × side × bottom/belt/upper),
//    superstructure, funnel, masts and platforms in a 3 m grid, one box per mount and one per gun; each knows its
//    neighbours, volume and hit points; ray tests against the current pose.
//  - every vertex of every level carries the id of its hitbox (attribute aHit); a damage texture drives the
//    materials (scorching, dents in the hull, collapse of superstructure), so damage costs no extra draw calls.
// Units: the ShipKit ones (metres, +z bow, y = 0 waterline).
import * as THREE from '../../../vendor/three/three.module.js';
import { KIT } from './geom.js';
import { SHIPS } from './index.js';
import { loftHull, sideAt } from './hull.js';
// część ogólna (kratka hitboxów, sklejanie, uszkodzenia w shaderze) — wspólna z innymi rodzinami: js/models/shared/transform.js
import { inTree, thinPiece, gridHitboxes, finishHitboxes, hitFinder as finder, raycastBoxes, mergeByMaterial, boxGeo, damageSystem, patchMaterial } from '../shared/transform.js';

export const LOD_SPECS = [
  { name: 'LOD0', detail: 1, minSize: 0, dropThin: false, proxy: false, distance: 0 },
  { name: 'LOD1', detail: 0.5, minSize: 0.5, dropThin: true, proxy: false, distance: 170, staticSmallMounts: true,
    remap: { glass: 'dark', canvas: 'paint', bronze: 'metal', rope: 'metal', red: 'paint', lamp: 'white', wood: 'wooddeck' } },
  // far: boxes in two materials; only the main battery still trains (guns merged into their mounts)
  { name: 'LOD2', detail: 0.25, minSize: 2.2, dropThin: true, proxy: true, distance: 650, staticSmallMounts: true, flatMounts: true,
    remap: { '*': 'paint', hull: 'hull', deck: 'deck', wooddeck: 'deck' } },
];
export const KINDS = ['hull', 'superstructure', 'funnel', 'mast', 'platform', 'fitting', 'mount', 'gun'];
const REMOVABLE = new Set(['superstructure', 'funnel', 'mast', 'platform', 'fitting']);
const KIND_OF_PART = { superstructure: 'superstructure', funnel: 'funnel', masts: 'mast', antiAircraft: 'platform', fittings: 'fitting', torpedoes: 'platform', mainBattery: 'platform', hull: 'hull' };
const HP_PER_M3 = { hull: 60, superstructure: 25, funnel: 20, mast: 40, platform: 30, fitting: 20, mount: 90, gun: 120 };

const box3 = () => new THREE.Box3();
const topPart = (o, root) => { let p = o; while (p.parent && p.parent !== root) p = p.parent; return p.parent === root ? p.name : ''; };

/* ---------------- hitboxes ---------------- */
function hullCells(lines, step = 4) {
  const out = [];
  for (let z0 = lines.zStern; z0 < lines.zBow - 0.5; z0 += step) {
    const z1 = Math.min(lines.zBow, z0 + step), zs = [z0, (z0 + z1) / 2, z1];
    const T = Math.max(...zs.map((z) => lines.T(z))), deck = Math.max(...zs.map((z) => lines.deck(z)));
    const layers = [['bottom', -Math.max(T, 0.5), -1.2], ['belt', -1.2, 1.2], ['upper', 1.2, deck]];
    for (const [layer, y0, y1] of layers) {
      if (y1 - y0 < 0.2 || (layer === 'bottom' && T < 1.3)) continue;
      let hw = 0;
      for (const z of zs) for (const y of [y0, (y0 + y1) / 2, y1]) hw = Math.max(hw, sideAt(lines, z, Math.min(y, lines.deck(z))));
      if (hw < 0.3) continue;
      for (const s of [-1, 1]) out.push({ kind: 'hull', layer, side: s, box: new THREE.Box3(new THREE.Vector3(s > 0 ? 0 : -hw, y0, z0), new THREE.Vector3(s > 0 ? hw : 0, y1, z1)) });
    }
  }
  return out;
}

// One build of the ship, unmerged: hitboxes in ship space plus the piece lists the levels are merged from.
function analyse(id, detail) {
  KIT.unmerged = true;
  let b; try { b = SHIPS[id].build({ detail }); } finally { KIT.unmerged = false; }
  b.group.updateMatrixWorld(true);
  return b;
}

function makeHitboxes(b) {
  const root = b.group, boxes = [];
  for (const c of hullCells(b.lines)) boxes.push({ ...c, node: 'ship' });
  // mounts: one box per mount (swept around its training axis) and one per gun
  b.mounts.forEach((mt, i) => {
    const bb = box3().setFromObject(mt.group), c = new THREE.Vector3().setFromMatrixPosition(mt.group.matrixWorld);
    const r = Math.max(Math.abs(bb.min.x - c.x), Math.abs(bb.max.x - c.x), Math.abs(bb.min.z - c.z), Math.abs(bb.max.z - c.z)) * (mt.torp ? 1 : 0.85);
    boxes.push({ kind: 'mount', mount: i, name: mt.name, node: 'ship', box: new THREE.Box3(new THREE.Vector3(c.x - r, bb.min.y, c.z - r), new THREE.Vector3(c.x + r, bb.max.y, c.z + r)) });
    mt.guns.forEach((g, j) => {
      const gb = box3(), inv = g.matrixWorld.clone().invert();
      g.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); gb.union(o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld))); } });
      if (!gb.isEmpty()) boxes.push({ kind: 'gun', mount: i, gun: j, name: `${mt.name} gun ${j + 1}`, node: `gun:${i}:${j}`, box: gb });
    });
  });
  // superstructure, funnel, masts, platforms, fittings: the pieces clipped into a 3 m grid, one box per part and cell
  const mountGroups = b.mounts.map((m) => m.group);
  boxes.push(...gridHitboxes(root, {
    cell: new THREE.Vector3(3, 2.5, 3),
    frameOf: (o) => (mountGroups.some((g) => inTree(o, g)) ? null : root),
    kindOf: (o) => { const kind = KIND_OF_PART[topPart(o, root)] || 'fitting'; return kind === 'hull' || o.name === 'ensign' || o.name === 'sternName' || o.userData.decal || thinPiece(o) ? null : kind; },
    partOf: (o) => topPart(o, root),
  }).map(({ frame, ...h }) => h));
  // ids, size, hit points, neighbours (across nodes only through mounts)
  finishHitboxes(boxes, { hpPerM3: HP_PER_M3, removable: REMOVABLE, linked: (x, y) => x.node === y.node || x.kind === 'mount' || y.kind === 'mount' });
  return boxes;
}

// the hitbox of a ship-space point (boxes in ship space only)
const hitFinder = (boxes) => finder(boxes.filter((h) => h.node === 'ship'));

/* ---------------- the transformer ---------------- */
export function transformShip(id, opt = {}) {
  const t0 = performance.now();
  const specs = opt.levels || LOD_SPECS;
  const base = analyse(id, 1);
  const boxes = makeHitboxes(base);
  const find = hitFinder(boxes);
  const hullKind = (h) => h.kind === 'hull', notHull = (h) => h.kind !== 'hull';
  const damage = damageSystem(boxes);
  const mats = base.materials, keyOf = new Map(Object.entries(mats).map(([k, m]) => [m, k]));
  Object.values(mats).forEach((m) => { m.name = keyOf.get(m); if (m.isMeshStandardMaterial || m.isMeshBasicMaterial) patchMaterial(m, damage.uniforms); });

  const lod = new THREE.LOD(); lod.name = `${id} (LOD)`;
  const levels = [], mountsAll = base.mounts.map((m) => ({ name: m.name, yaw0: m.yaw0, arc: m.arc, torp: !!m.torp, aa: !!m.aa, trains: [], guns: [] }));
  for (const spec of specs) {
    const t1 = performance.now();
    const b = spec.detail === 1 ? base : analyse(id, spec.detail);
    const root = b.group, bMats = b.materials, bKey = new Map(Object.entries(bMats).map(([k, m]) => [m, k]));
    const remap = spec.remap || {};
    const matOf = (mesh) => {
      if (!bKey.has(mesh.material)) return mesh.material;
      const k = bKey.get(mesh.material);
      return mats[remap[k] || (remap['*'] && !(k in remap) ? remap['*'] : k)];
    };
    const rotates = (mt) => !spec.staticSmallMounts || (!mt.aa && !mt.torp);      // far away AA and tubes do not visibly train
    const level = new THREE.Group(); level.name = spec.name;
    const statics = [], extras = [];
    const mountGroups = b.mounts.map((m) => m.group);
    const shipInv = root.matrixWorld.clone().invert();
    root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.name === 'ensign' || o.name === 'sternName' || o.userData.decal) { if (!spec.proxy) extras.push(o); return; }
      if (b.mounts.some((m) => rotates(m) && inTree(o, m.train))) return;          // handled with its mount below
      const part = topPart(o, root);
      if (spec.dropThin && thinPiece(o) && !(spec.proxy && part === 'masts')) return;
      o.geometry.computeBoundingBox();
      const diag = o.geometry.boundingBox.getSize(new THREE.Vector3()).length();
      if (spec.minSize && diag < spec.minSize && (part !== 'hull' || spec.proxy) && o.name !== 'hull' && o.name !== 'decks') return;
      if (spec.proxy && part === 'masts') { const s = o.geometry.boundingBox.getSize(new THREE.Vector3()).toArray().sort((a, b2) => a - b2); if (s[1] > 0.6) return; }
      const geo = spec.proxy && o.name !== 'hull' && o.name !== 'decks' ? boxGeo(o.geometry) : o.geometry;
      const toShip = shipInv.clone().multiply(o.matrixWorld);
      const mi = mountGroups.findIndex((g) => inTree(o, g));
      const mountBox = mi >= 0 ? boxes.find((h) => h.kind === 'mount' && h.mount === mi).id : -1;
      // long thin pieces (rigging, rails) are not torn between boxes: they stay as they are
      let hit = mountBox >= 0 ? mountBox : (part === 'hull' ? (p) => find(p, hullKind) : (p) => find(p, notHull));
      if (mountBox < 0 && thinPiece(o) && diag > 4) hit = boxes.length;                  // the inert texel
      statics.push({ mesh: o, geo, toShip, toSpace: toShip, hit });
    });
    for (const m of mergeByMaterial(statics, matOf)) level.add(m);
    for (const e of extras) { const c = e.clone(); c.applyMatrix4(shipInv.clone().multiply(e.parent.matrixWorld)); level.add(c); }
    // mounts: the train group (rotates) and each gun group (elevates) keep their own merged meshes
    b.mounts.forEach((mt, i) => {
      if (!rotates(mt)) return;
      const mBox = boxes.find((h) => h.kind === 'mount' && h.mount === i).id;
      const pivot = new THREE.Group(); pivot.name = mt.name;
      const tw = mt.train.matrixWorld, rel = shipInv.clone().multiply(tw);
      rel.decompose(pivot.position, pivot.quaternion, pivot.scale);
      const trainItems = [], gunGroups = [];
      const tInv = tw.clone().invert();
      mt.train.traverse((o) => {
        if (!o.isMesh || (!spec.flatMounts && mt.guns.some((g) => inTree(o, g)))) return;
        if (spec.dropThin && thinPiece(o)) return;
        o.geometry.computeBoundingBox(); if (spec.minSize && o.geometry.boundingBox.getSize(new THREE.Vector3()).length() < spec.minSize * 0.5) return;
        trainItems.push({ mesh: o, geo: spec.proxy ? boxGeo(o.geometry) : o.geometry, toShip: shipInv.clone().multiply(o.matrixWorld), toSpace: tInv.clone().multiply(o.matrixWorld), hit: mBox });
      });
      for (const m of mergeByMaterial(trainItems, matOf)) pivot.add(m);
      if (!spec.flatMounts) mt.guns.forEach((g, j) => {
        const gBox = boxes.find((h) => h.kind === 'gun' && h.mount === i && h.gun === j);
        const gp = new THREE.Group(); gp.name = 'gun ' + (j + 1);
        tInv.clone().multiply(g.matrixWorld).decompose(gp.position, gp.quaternion, gp.scale);
        const gInv = g.matrixWorld.clone().invert(), items = [];
        g.traverse((o) => { if (o.isMesh && !(spec.proxy && o.material === bMats.canvas)) items.push({ mesh: o, geo: spec.proxy ? boxGeo(o.geometry) : o.geometry, toShip: shipInv.clone().multiply(o.matrixWorld), toSpace: gInv.clone().multiply(o.matrixWorld), hit: gBox ? gBox.id : mBox }); });
        for (const m of mergeByMaterial(items, matOf)) gp.add(m);
        pivot.add(gp); gunGroups.push(gp);
      });
      level.add(pivot);
      mountsAll[i].trains.push(pivot); mountsAll[i].guns.push(gunGroups);
      pivot.userData.yaw0 = pivot.quaternion.clone();
    });
    // stats
    let tris = 0, calls = 0; const used = new Set();
    level.traverse((o) => { if (o.isMesh) { calls++; used.add(o.material); tris += o.geometry.attributes.position.count / 3; } });
    levels.push({ ...spec, group: level, triangles: Math.round(tris), drawCalls: calls, materials: used.size, ms: Math.round(performance.now() - t1) });
    lod.addLevel(level, spec.distance);
  }
  // the original lab build, merged the lab's way, for comparison
  const lab = SHIPS[id].build({ detail: 1 });
  let lt = 0, lc = 0; lab.group.traverse((o) => { if (o.isMesh) { lc++; lt += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });

  // hit test against the current pose: boxes live in ship space or in a gun's space (level 0 nodes stand for all)
  function nodeOf(h) { if (h.node === 'ship' || h.kind === 'mount') return lod; const [, i, j] = h.node.split(':').map(Number); return mountsAll[i].guns[0][j]; }
  function raycast(worldRay) { lod.updateMatrixWorld(true); return raycastBoxes(boxes, worldRay, (h) => nodeOf(h).matrixWorld); }
  function aim(i, yaw, elev) {
    const m = mountsAll[i]; if (!m) return;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    m.trains.forEach((p) => { p.quaternion.copy(p.userData.yaw0).multiply(q); });
    m.guns.forEach((list) => list.forEach((g) => { g.rotation.x = -elev; }));
  }
  return {
    lod, levels, hitboxes: boxes, damage, mounts: mountsAll, raycast, aim, info: base.info, lines: base.lines,
    original: { group: lab.group, triangles: Math.round(lt), drawCalls: lc },
    ms: Math.round(performance.now() - t0),
  };
}
