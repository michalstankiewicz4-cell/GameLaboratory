// Przepisy modeli planety (tools/globe/recipes.js): co stoi w miejscu na stronie startowej, złożone z prawdziwych modeli silnika.
// Wypieka je ./bake.mjs. Wpis: { options (ustawienia z ./bake.mjs), build() → Promise<{ root, skip?, only?, puff? }> }, metry, y w górę.
// Nowy model z prefabrykatów to sama lista: scene([[prefabrykat, x, z, obrót w stopniach, skala, wysokość, ustawienia], …], options).
import * as THREE from '../../vendor/three/three.module.js';
import { prefab } from '../../js/scene/prefabs.js';

const frames = (n = 2) => new Promise((ok) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); });
/** jeden prefabrykat; fit — największy wymiar w metrach zamiast skali */
async function one(id, o = {}) {
  const p = prefab(id); if (!p) throw new Error(`nie ma prefabrykatu ${id}`);
  if (p.needs === 'space') { const { loadSpace } = await import('../../js/scene/space.js'); await loadSpace(); }
  const b = await p.build({ detail: 1, ...o }); if (b.ready) await b.ready; if (b.tick) b.tick(o.time ?? 1, 1 / 60, {}); b.root.updateMatrixWorld(true); return b.root;
}
function put(group, root, x = 0, z = 0, turn = 0, scale = 1, y = 0) {
  const h = new THREE.Group(), k = typeof scale === 'number' ? scale : scale.fit / Math.max(...new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).toArray());
  h.add(root); h.scale.setScalar(k); h.rotation.y = turn * Math.PI / 180; h.position.set(x, y, z); group.add(h); return h;
}
async function settle() { const { texturesReady } = await import('../../js/render/materials/matkit.js'); await texturesReady(); await new Promise((r) => setTimeout(r, 1500)); await frames(); }
/** część większa niż max metrów (stół, podłoga) */
const large = (o, max) => { const s = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); return Math.max(s.x, s.y, s.z) > max; };
/** część, która zaczyna się niżej niż h (nogi stołu) */
const below = (o, h) => new THREE.Box3().setFromObject(o).min.y < h;
/** drzewo z GrowKit w ostatnim roku wzrostu; season 0…1 — pora roku; pick(gatunki, dna) → opis gatunku */
async function tree(pick, season, seed = 3) {
  const [G, S, D, M] = await Promise.all(['grow', 'species', 'dna', 'mesh'].map((f) => import(`../../js/models/plants/growkit/${f}.js`))), sp = pick(S, D);
  const t = G.growTree(sp, { years: sp.years || 50, seed, apical: [sp.apical[0], sp.apical[1]], alpha: sp.alpha, shed: sp.shed, leonardo: sp.leonardo, light: 1, gravity: 1, angle: sp.angle, cuts: [], maxNodes: 500000 }); t.sp = sp; const v = M.createTreeView(t); v.update(t.years - 1 + season, { leaves: true }); v.bark.name = 'bark'; v.leaves.name = 'leaves';
  const root = new THREE.Group(); root.add(v.group || v.bark); if (!v.group) root.add(v.leaves); await settle(); return { root };
}
const scene = (items, options = {}, extra = {}) => ({ options, async build() { const root = new THREE.Group(); for (const [id, x, z, turn, scale, y, o] of items) put(root, await one(id, o), x, z, turn, scale, y); await settle(); return { root, ...extra }; } });

export const RECIPES = {
  // pojazdy
  codewing: scene([['base/pad', 0, 0, 0, { fit: 13 }], ['space/codewing', 0, 0, 30, { fit: 9 }, 2.2]], { tri: 14000 }),
  blyskawica: scene([['sea/blyskawica', 0, 0, 60]], { tri: 14000, r: 0.93, floor: false, edge: 0.05 }),
  polonez: scene([['road/polonez', 0, 0, 40]], { tri: 14000, r: 0.8 }),
  // kosmos
  base: scene([['base/hab', -6, -3, 20], ['base/solar', 7, -5, -20], ['base/drill', 5, 6, 0], ['base/depot', -5, 7, 60]], { tri: 16000, r: 0.86 }),
  // świat
  scout: scene([['rovers/scout', 0, 0, 40], ['rocks/basalt', 3.2, 1.6, 0, 0.7], ['rocks/basalt', -2.6, -2.4, 80, 0.9], ['rocks/basalt', -2.2, 2.4, 160, 0.45]], { tri: 14000 }),
  super300: scene([['structures/super300', 0, 0, 30]], { tri: 16000, r: 0.7, h: 1.5, floor: false, edge: 0.06 }),
  plants: scene([['plants/palm', -1.2, -1.2, 0, 0.8], ['plants/banana', 3.4, -0.6, 40, 1.5], ['plants/treefern', -3.6, 2.2, 0, 1.5], ['plants/saguaro', 1.2, -4.2, 0, 1], ['plants/opuntia', 1.6, 3.4, 0, 2.4]], { tri: 16000, r: 0.86, cull: false, crease: 0, gain: 2.2 }),
  rocks: scene([['rocks/basalt', -1.4, -0.9, 0, 1.1], ['rocks/granite', 1.3, -0.8, 60, 1], ['rocks/limestone', -0.9, 1.3, 120, 0.8], ['rocks/sandstone', 1.4, 1.2, 0, 0.75]], { tri: 14000, crease: 0.9, edge: 0.05, r: 0.86 }),
  items: scene([['junkyard/tire-car', -0.35, -0.2, 0, 1, 0], ['junkyard/tire-car', -0.3, -0.24, 0, 1, 0.19], ['junkyard/barrel', 0.45, -0.35, 0], ['junkyard/box', 0.35, 0.42, 25], ['junkyard/pot', -0.35, 0.5, 0], ['junkyard/can', 0.0, 0.62, 0, 1.3]], { tri: 14000 }),
  // maszyny
  // życie
  strider: scene([['creatures/strider', 0, 0, 40]], { tri: 14000, crease: 0, edge: 0.05 }),
  hosts: scene([['characters/robot-watchmaker', -0.42, 0, 12], ['characters/studio-robot', 0.4, 0.1, -12]], { tri: 26000, h: 1.35 }),
  bust: scene([['humans/humanBust', 0, 0, 20]], { tri: 16000, crease: 0, edge: 0.03 }),
  lantern: scene([['gear/lantern', -0.05, 0, 0], ['gear/flashlight', 0.17, 0.06, 60, 1, 0.03]], { tri: 14000 }),
  // materiały
  masonry: scene([['building/masonry', 0, 0, 20]], { tri: 14000, edge: 0.09 }),
  // film
  camera: scene([['studio/camera-tripod', 0, 0, 150]], { tri: 16000 }),
  studio: scene([['studio/talk-table', 0, 0, 0], ['studio/chair-rust', -0.75, -0.75, 20], ['studio/chair-teal', 0.75, -0.75, -20], ['studio/softbox', -1.6, 0.5, 60], ['studio/softbox', 1.6, 0.5, -60], ['studio/wall-screen', 0, -1.7, 0, 1, 0.4]], { tri: 20000, r: 0.88 }),
  // sceny edytora
  strandbeest: scene([['mech/strandbeest', 0, 0, 30]], { tri: 22000, r: 0.9, edge: 0.12 }),
  pascaline: scene([['mech/pascaline', 0, 0, 20]], { tri: 16000, r: 0.72, edge: 0.05 }, { skip: (o) => large(o, 0.75) || below(o, 0.3) }),   // sama maszyna, bez stołu
  'stone-saw': scene([['workshop/stone-cut', 0, 0, 20]], { tri: 20000 }, { skip: (o) => (o.isInstancedMesh && o.count > 500) || o.material.transparent || large(o, 1) || below(o, 0.5) || !below(o, 1.5) }),   // sama piła: bez stołu, pokoju i kropel wody
  accelerator: { options: { tri: 20000, r: 0.92, edge: 0.05 }, async build() { const root = await one('mech/accelerator-line'), b = new THREE.Box3().setFromObject(root), box = new THREE.Box3(), to = b.min.x + (b.max.x - b.min.x) * 0.5; await settle(); return { root, skip: (o) => box.setFromObject(o).max.x > to }; } },   // pół linii: źródło jonów i pierwsze magnesy
  junkyard: scene([['junkyard/grapple-truck', 0, 0, 40], ['junkyard/can-crusher', -4.5, 3.5, 20]], { tri: 20000, r: 0.9 }),
  garbage: scene([['road/garbage', 0, 1, 40], ...[['tire-car', 4.6, 2.2, 0, 1.6], ['tire-car', 5.4, 1.2, 70, 1.6, 0.3], ['barrel', 5.2, 3.2, 20, 1.5], ['box', 4.2, 3.6, 40, 2], ['box', 3.6, 4.4, 10, 1.6], ['barrel', 3.0, 5.0, 60, 1.5], ['tire-tractor', 6.0, 2.4, 30, 1.2]].map(([id, ...at]) => ['junkyard/' + id, ...at])], { tri: 16000, r: 0.88 }),
  skimmer: scene([['marine/skimmer', 0, 0, 0]], { tri: 9000, r: 0.62 }),
  // rośliny z GrowKit: brzoza (laboratorium biologiczne) i mieszanka genów (scena Genetyka)
  birch: { options: { tri: 9000, h: 1.45, r: 0.9, leaves: 8000, leaf: 1.7, gain: 3, cull: false, crease: 0, edge: 0.12 }, build: () => tree((sp) => sp.SPECIES.birch, 0.6) },
  'dna-plants': { options: { tri: 9000, h: 1.4, r: 0.9, leaves: 8000, leaf: 1.7, gain: 3, cull: false, crease: 0, edge: 0.12 }, build: () => tree((sp, dna) => dna.fromDNA(dna.fixDNA(dna.parseCode('D---BDR-D'))), 0.5) },
  // dwie połówki agatu
  agate: { options: { tri: 14000, r: 0.86, edge: 0.018, crease: 0.5 }, async build() {
    const { makeAgate } = await import('../../js/models/rocks/agate.js'), root = new THREE.Group(), half = (o, x, z, turn, lean) => { const a = makeAgate(o), g = new THREE.Group(); a.group.rotation.x = lean; g.add(a.group); put(root, g, x, z, turn); g.updateMatrixWorld(true); g.parent.position.y -= new THREE.Box3().setFromObject(g).min.y; };
    half({ kind: 'superior', seed: 7 }, -0.062, 0, 18, -0.32); half({ kind: 'amethyst', seed: 21, size: 0.09 }, 0.058, 0.012, -22, -0.32); await settle(); return { root };
  } },
  // mechanizm zegarka stoi pod kątem, widać mostki i balans
  watch: { options: { tri: 24000, r: 0.8, edge: 0.06, crease: 0.5, fine: 'balance|escape|pallet|jewel', keep: 0.5 }, async build() {
    const { buildMovement } = await import('../../js/models/watch/parts.js'), m = buildMovement(), root = new THREE.Group(), tilt = new THREE.Group(); tilt.add(m.root); tilt.rotation.x = -1.0; root.add(tilt); const hide = /dial|hand|case|crystal|bezel|glass|back/i; for (const p of m.parts) if (hide.test(p.id)) p.obj.visible = false; await settle(); return { root };
  } },
  // układ silnika: początek długiego łoża z silnikiem i przekładnią; samo łoże dołożone tutaj, bo prawdziwe ma kilka metrów więcej
  'engine-layout': { options: { tri: 22000, r: 0.92, edge: 0.05 }, async build() {
    const root = await one('mech/machine'), b = new THREE.Box3().setFromObject(root), box = new THREE.Box3(), from = b.min.x, to = from + (b.max.x - b.min.x) * 0.3, mid = (b.min.z + b.max.z) / 2; await settle();
    const bed = new THREE.Mesh(new THREE.BoxGeometry(to - from, 0.62, 0.5), new THREE.MeshStandardMaterial({ color: '#4f6b5c' })); bed.name = 'bed'; let top = 0; root.traverse((o) => { if (o.isMesh) { box.setFromObject(o); if (box.max.x - box.min.x > 3 && box.max.y - box.min.y < 0.4 && box.max.y > top && box.max.y < 1.2) top = box.max.y; } }); bed.position.set((from + to) / 2, (top || 0.75) - 0.32, mid); root.add(bed);
    return { root, skip: (o) => { if (o.name === 'bed') return false; box.setFromObject(o); return box.max.x > to || box.min.y < 0.2 || box.max.x - box.min.x > 1.6; } };
  } },
  // kule z biblioteki materiałów
  'material-balls': { options: { tri: 26000, r: 0.8, edge: 0.016, crease: 0, cull: false }, async build() {
    const { makeMaterial, PRESETS } = await import('../../js/render/materials/matkit.js'), root = new THREE.Group(), geo = new THREE.SphereGeometry(0.5, 48, 32); geo.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? 0.8 : 1.6); });
    [['brick', -1.1, 0.55, 0], ['planks', 0, 0.75, 0], ['copper', 1.1, 0.55, 0], ['rusty', -0.55, -0.4, 0], ['granite', 0.55, -0.4, 0], ['tiles', 0, 0.1, 0.86]].forEach(([id, x, z, y]) => { const m = makeMaterial(PRESETS[id], { res: 1024 }).material; for (const t of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap, m.bumpMap]) if (t) t.repeat?.set(1, 1); const o = new THREE.Mesh(geo, m); o.name = id; o.position.set(x, 0.5 + y, z); root.add(o); }); await settle(); return { root };
  } },
};
