// Model doctor — rośliny (PlantKit, js/models/plants/plantkit.js): każdy gatunek (ziarno 1, pełny szczegół) jako dwie
// części — kora (pień i gałęzie, jednostronna) i liście (karty dwustronne); bez scalania z innymi.
import * as THREE from '../../../vendor/three/three.module.js';
import { countDraw } from './common.js';
import { SPECIES, SPECIES_IDS, growPlant, plantMaterials, windUniforms } from '../../../js/models/plants/plantkit.js';

export const models = SPECIES_IDS.map((id) => ({
  id: 'plants/' + id, label: SPECIES[id].name, sub: 'land · PlantKit', family: 'plants',
  build: () => {
    const p = growPlant(id, { seed: 1, size: 1, detail: 1 }), mats = plantMaterials(id, windUniforms());
    const root = new THREE.Group(); root.name = SPECIES[id].name;
    if (p.bark) { const m = new THREE.Mesh(p.bark, mats.bark); m.name = 'bark'; root.add(m); }
    if (p.leaf) { const m = new THREE.Mesh(p.leaf, mats.leaf); m.name = 'leaves'; root.add(m); }
    return { root, measured: countDraw(root), opts: { ground: 0 } };
  },
}));

// GrowKit (js/models/plants/growkit/, laboratorium biologiczne i rośliny z DNA w scenie; z Tornado.io): drzewo
// na kilku etapach rozwoju — siewka, młode, w sile wieku, stare; lato (z liśćmi) i zima (bez); dwa osobniki (ziarna)
// i drzewa po cięciach; lagerstremia, brzoza, dzika róża, wierzba płacząca, rośliny zielne (etapy sezonu) i 4 rośliny
// z DNA (te same co w scenie Genetyka). Kora: siatka widoku przycięta do tego, co jest rysowane (bufor widoku ma zapas
// na wzrost); liście i kwiaty: InstancedMesh. Te same modele i chwile co doktor poligonu (50 + 4).
import { growTree } from '../../../js/models/plants/growkit/grow.js';
import { createTreeView } from '../../../js/models/plants/growkit/mesh.js';
import { SPECIES as GROW_SPECIES } from '../../../js/models/plants/growkit/species.js';
import { fromDNA, parseCode } from '../../../js/models/plants/growkit/dna.js';

function treeModel(seed, t, cuts = [], species = 'oak') {
  const sp = typeof species === 'string' ? GROW_SPECIES[species] : species;   // obiekt — roślina z DNA (dna.js)
  const tree = growTree(sp, { years: Math.floor(t) + 1, seed, cuts }), view = createTreeView(tree);
  view.update(t);
  const src = view.bark.geometry, n = src.drawRange.count, idx = src.index.array.slice(0, n);
  let nv = 0; for (let i = 0; i < n; i++) if (idx[i] >= nv) nv = idx[i] + 1;
  const g = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(name, new THREE.BufferAttribute(src.getAttribute(name).array.slice(0, nv * size), size));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  const bark = new THREE.Mesh(g, view.bark.material); bark.name = 'kora';
  const root = new THREE.Group(); root.add(bark);
  if (view.leaves && view.leaves.count) { view.leaves.name = 'liście'; view.group.remove(view.leaves); root.add(view.leaves); }
  for (const o of [...view.group.children]) if (o.name === 'kwiaty' && o.count) { view.group.remove(o); root.add(o); }
  root.updateMatrixWorld(true);
  return { root, measured: countDraw(root), opts: { planeEps: 0.0002, ground: 0 } };
}
const grow = [];
const sub = 'biology · GrowKit';
const OAK_CUTS = [{ t: 12.1, node: 116, pos: 0.01, kind: 'bud', angle: 0 }, { t: 12.1, node: 232, pos: 0, kind: 'collar', angle: 0 }];
for (const seed of [1, 7]) for (const [t, what] of [[1.6, 'siewka, lato'], [5.6, 'młody, lato'], [12.05, 'młody, zima'], [20.6, 'w sile wieku, lato'], [40.05, 'stary, zima'], [40.6, 'stary, lato']])
  grow.push({ id: `plants/oak-${seed}-${t}`, label: `Dąb ${seed}: ${Math.floor(t)} lat (${what})`, sub, family: 'plants', build: () => treeModel(seed, t) });
grow.push({ id: 'plants/oak-7-cut-14.6', label: 'Dąb 7 po cięciach w 12. roku: 14 lat, lato (odrosty, rany)', sub, family: 'plants', build: () => treeModel(7, 14.6, OAK_CUTS) });
// lagerstremia (krzew wielopniowy, pędy kończone wiechą): lato (kwitnie) i zima (torebki); ogłowiona w 6. roku, oglądana w 7.
for (const seed of [1, 2]) for (const [t, what] of [[2.6, 'młoda, kwitnie'], [6.05, 'zima'], [12.62, 'kwitnie'], [20.62, 'kwitnie'], [20.05, 'zima']])
  grow.push({ id: `plants/crape-${seed}-${t}`, label: `Lagerstremia ${seed}: ${Math.floor(t)} lat (${what})`, sub, family: 'plants', build: () => treeModel(seed, t, [], 'crape') });
grow.push({ id: 'plants/crape-1-topped-7.6', label: 'Lagerstremia 1 ogłowiona w 6. roku: 7 lat, lato', sub, family: 'plants', build: () => {
  const T = growTree(GROW_SPECIES.crape, { years: 7, seed: 1 }), R = (n, y) => n.r[Math.max(0, Math.min(n.r.length - 1, y - n.y))];
  const cuts = T.nodes.filter((n) => n.dead > 6 && n.p0[1] <= 1.35 && n.p1[1] > 1.35 && 2 * R(n, 5) >= 0.012).map((n) => ({ t: 6.2, node: n.i, pos: 0.01, kind: 'bud', angle: 0 }));
  return treeModel(1, 7.6, cuts, 'crape');
} });
for (const [t, what] of [[2.6, 'młoda, lato'], [10.6, 'lato'], [25.05, 'zima, kotki'], [25.6, 'lato']])
  grow.push({ id: `plants/birch-1-${t}`, label: `Brzoza 1: ${Math.floor(t)} lat (${what})`, sub, family: 'plants', build: () => treeModel(1, t, [], 'birch') });
grow.push({ id: 'plants/birch-1-cut-16.6', label: 'Brzoza 1 podkrzesana w marcu 14. roku: 16 lat, lato (rany)', sub, family: 'plants', build: () => {
  const T = growTree(GROW_SPECIES.birch, { years: 15, seed: 1 });
  const cuts = T.nodes.filter((n) => n.order === 1 && n.dead > 13 && T.nodes[n.parent].order === 0 && T.nodes[n.parent].main !== n.i && n.y <= 13 && n.p0[1] < 2).map((n) => ({ t: 14.2, node: n.i, pos: 0, kind: 'collar', angle: 0 }));
  return treeModel(1, 16.6, cuts, 'birch');
} });
for (const [t, what] of [[3.47, 'kwitnie'], [9.47, 'kwitnie'], [9.75, 'owoce'], [10.05, 'zima, owoce']])
  grow.push({ id: `plants/rose-1-${t}`, label: `Róża dzika 1: ${Math.floor(t)} lat (${what})`, sub, family: 'plants', build: () => treeModel(1, t, [], 'rose') });
for (const [code, t, what] of [['D---BDR-D', 12.47, 'dąb, liście brzozy, kwiaty róży'], ['RRR-RRSRR', 6.6, 'róża z koszyczkami słonecznika'], ['S---BDT--', 0.58, 'słonecznik, liście brzozy, kwiat tulipana'], ['W-W-WWTRW', 8.36, 'wierzba z kwiatami tulipana i kolcami']])
  grow.push({ id: `plants/gmo-${code.replace(/-/g, '_')}-${t}`, label: `DNA ${code}: ${what}`, sub: 'genetics · GrowKit', family: 'plants', build: () => treeModel(1, t, [], fromDNA(parseCode(code))) });
for (const [t, what] of [[5.6, 'młoda, lato'], [10.3, 'kotki, wiosna'], [20.6, 'lato'], [20.05, 'zima']])
  grow.push({ id: `plants/willow-1-${t}`, label: `Wierzba płacząca 1: ${Math.floor(t)} lat (${what})`, sub, family: 'plants', build: () => treeModel(1, t, [], 'willow') });
grow.push({ id: 'plants/willow-1-cut-11.6', label: 'Wierzba płacząca 1 ogłowiona na 2 m w marcu 9. roku: 11 lat, lato', sub, family: 'plants', build: () => {
  const T = growTree(GROW_SPECIES.willow, { years: 10, seed: 1 }); let a = T.nodes[0];
  while (a.main >= 0 && a.p1[1] < 2) a = T.nodes[a.main];
  const cuts = [{ t: 9.15, node: a.i, pos: 0.1, kind: 'bud', angle: 0 }];
  for (const n of T.nodes) if (n.order === 1 && n.y <= 8 && n.dead > 8 && T.nodes[n.parent].order === 0 && T.nodes[n.parent].main !== n.i && n.p0[1] <= 2 && n.parent < a.i) cuts.push({ t: 9.15, node: n.i, pos: 0, kind: 'collar', angle: 0 });
  return treeModel(1, 11.6, cuts, 'willow');
} });
for (const [sp, name, stages] of [['sunflower', 'Słonecznik', [[0.45, 'liście'], [0.58, 'kwitnie'], [0.68, 'dojrzewa']]], ['wheat', 'Pszenica', [[0.4, 'strzelanie w źdźbło'], [0.46, 'kłos'], [0.53, 'dojrzała']]],
  ['tulip', 'Tulipan', [[0.25, 'pąk'], [1.32, 'kwitnie'], [2.4, 'torebka']]], ['thistle', 'Oset', [[0.7, 'rozeta'], [1.56, 'kwitnie'], [1.66, 'puch']]], ['grass', 'Życica', [[0.6, 'kępa'], [2.44, 'kłosy']]]])
  for (const [t, what] of stages) grow.push({ id: `plants/${sp}-1-${t}`, label: `${name} 1: ${what} (${t})`, sub, family: 'plants', build: () => treeModel(1, t, [], sp) });
models.push(...grow);
