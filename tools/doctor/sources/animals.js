// Model doctor — zwierzęta LifeKit (js/models/life/creatures/, laboratoria ptaków, gryzoni, gadów i żab) i zwierzęta z DNA
// (GeneKit): zginana bryła zamrożona w pozie jako zwykła siatka. Warstwy sierści to shader na tej samej bryle — pomijane;
// pióra pokrywowe to blaszki na bryle. Z Tornado.io (tools/doctor/sources.js). planeEps 0,2 mm — cienkie części.
import * as THREE from '../../../vendor/three/three.module.js';
import { countDraw } from './common.js';
import { LifeKit } from '../../../js/models/life/lifekit.js';
import '../../../js/models/life/creatures/hamster.js';
import '../../../js/models/life/creatures/squirrel.js';
import '../../../js/models/life/creatures/pigeon.js';
import '../../../js/models/life/creatures/hen.js';
import '../../../js/models/life/creatures/mallard.js';
import '../../../js/models/life/creatures/sand-lizard.js';
import '../../../js/models/life/creatures/slow-worm.js';
import '../../../js/models/life/creatures/common-frog.js';
import '../../../js/models/life/creatures/tree-frog.js';
import '../../../js/models/life/creatures/chameleon.js';
import '../../../js/models/life/genekit.js';

function frozen(c) {
  c.group.updateMatrixWorld(true);
  for (const src of [c.meshes[0], ...c.meshes.slice(1).filter((m) => m.name === 'bare')]) {   // u zwierzęcia z DNA także naga skóra stóp i oczodołów
    const g = src.geometry.clone(), p = g.attributes.position, v = src.position.clone(); src.skeleton.update();
    for (let i = 0; i < p.count; i++) { src.getVertexPosition(i, v); p.setXYZ(i, v.x, v.y, v.z); }
    for (const a of ['skinIndex', 'skinWeight']) g.deleteAttribute(a);
    g.computeVertexNormals();
    const skin = new THREE.Mesh(g, src.material); skin.name = src.name || 'skin'; skin.userData.doctorOk = src.userData.doctorOk; c.group.remove(src); c.group.add(skin);
  }
  c.group.updateMatrixWorld(true);
  return { root: c.group, measured: countDraw(c.group), opts: { ground: 0, planeEps: 0.0002 } };
}
const pose = (c, st, sec, h = 1 / 120) => { for (let t = 0; t < sec; t += h) c.animate(t, h, st); return c; };
const bald = (c) => { c.group.children.filter((o) => o.name === 'fur' || (c.shells || []).includes(o)).forEach((o) => c.group.remove(o)); return c; };

// [gatunek, nazwa, poza, stan ruchu, sekundy]
const POSES = [
  ['hamster', 'Syrian hamster', 'stand', { speed: 0 }, 3],
  ['hamster', 'Syrian hamster', 'walk', { speed: 0.12, curv: 2.2 }, 3],
  ['hamster', 'Syrian hamster', 'run', { speed: 0.6, curv: 2.2 }, 3],
  ['hamster', 'Syrian hamster', 'sleep', { speed: 0, sleep: 1 }, 3],
  ['pigeon', 'Rock dove', 'stand', { act: 'stand' }, 1],
  ['pigeon', 'Rock dove', 'walk', { act: 'walk', speed: 0.3, curv: 0.4 }, 2.1],
  ['pigeon', 'Rock dove', 'peck', { act: 'peck' }, 2.4],
  ['pigeon', 'Rock dove', 'fly', { act: 'fly', speed: 11 }, 4.02],
  ['pigeon', 'Rock dove', 'glide', { act: 'glide', speed: 14 }, 5],
  ['hen', 'Green-legged hen', 'stand', { act: 'stand' }, 1], ['hen', 'Green-legged hen', 'walk', { act: 'walk', speed: 0.4, curv: 0.4 }, 2.1], ['hen', 'Green-legged hen', 'peck', { act: 'peck' }, 2.4],
  ['mallard', 'Mallard', 'stand', { act: 'stand' }, 1], ['mallard', 'Mallard', 'walk', { act: 'walk', speed: 0.35, curv: 0.4 }, 2.1], ['mallard', 'Mallard', 'swim', { act: 'swim', speed: 0.3, curv: 0.4 }, 3], ['mallard', 'Mallard', 'fly', { act: 'fly', speed: 14 }, 4.02],
  ['squirrel', 'Red squirrel', 'sit', { act: 'sit' }, 3], ['squirrel', 'Red squirrel', 'stand', { act: 'stand' }, 1], ['squirrel', 'Red squirrel', 'run', { act: 'run', speed: 1.5, curv: 0.45 }, 2.1],
  ['sand-lizard', 'Sand lizard', 'stand', { act: 'stand' }, 1], ['sand-lizard', 'Sand lizard', 'run', { act: 'run', speed: 0.4, curv: 1.1 }, 1.3],
  ['slow-worm', 'Slow worm', 'crawl', { act: 'walk', speed: 0.08 }, 2],
  ['common-frog', 'Common frog', 'sit', { act: 'sit' }, 1], ['common-frog', 'Common frog', 'push', { act: 'hop', speed: 0.45 }, 0.95], ['common-frog', 'Common frog', 'fly', { act: 'hop', speed: 0.45 }, 1.03], ['common-frog', 'Common frog', 'land', { act: 'hop', speed: 0.45 }, 1.3],
  ['tree-frog', 'Tree frog', 'sit', { act: 'sit' }, 1], ['tree-frog', 'Tree frog', 'fly', { act: 'hop', speed: 0.35 }, 1.0],
  ['chameleon', 'Panther chameleon', 'stand', { act: 'stand' }, 4], ['chameleon', 'Panther chameleon', 'walk', { act: 'walk', speed: 0.05 }, 2],
];
// czyste DNA czterech gatunków i mieszanki — każde pokrycie, dwunożne, beznogie, w locie: [DNA, nazwa, stan ruchu, sekundy]
const MIXES = [
  ['CCCCCCCCC', 'hamster', { act: 'stand' }, 1], ['KKKKKKKKK', 'hen', { act: 'stand' }, 1], ['ZZZZZZZZZ', 'sand lizard', { act: 'go', speed: 0.4 }, 1.3], ['TTTTTTTTT', 'common frog', { act: 'stand' }, 1],
  ['WGWWWWRWW', 'winged squirrel', { act: 'fly', speed: 0.4 }, 3], ['KZZLZLZZK', 'lizard hen', { act: 'go', speed: 0.4 }, 1.4], ['LGKKDKKKL', 'feathered chameleon', { act: 'stand' }, 1], ['DTTDDDDTD', 'duck on frog legs', { act: 'stand' }, 1],
  ['RKKWDCTGR', 'tree frog on hen legs', { act: 'go', speed: 0.5 }, 1.4], ['PCWWWWWCP', 'long squirrel', { act: 'stand' }, 1], ['P--CWZLPC', 'crawling hamster', { act: 'go', speed: 0.5 }, 1.4], ['GWWGWGWCG', 'pigeon on squirrel legs', { act: 'stand' }, 1],
];
export const models = [
  ...POSES.map(([kind, name, id, st, sec]) => ({ id: `animals/${kind}-${id}`, label: `${name} (${id})`, sub: 'land · animals', family: 'animals',
    build: () => frozen(bald(pose(LifeKit.build(kind, kind === 'hamster' ? { shells: 8, morph: 1, seed: 1 } : kind === 'squirrel' ? { seed: 1, shells: 8 } : { seed: 1 }), st, sec, kind === 'hamster' ? 1 / 60 : 1 / 120))) })),
  ...MIXES.map(([dna, name, st, sec]) => ({ id: `animals/dna-${dna.replace(/-/g, '0')}`, label: `DNA ${dna} (${name})`, sub: 'land · animals from DNA', family: 'animals',
    build: () => frozen(bald(pose(LifeKit.build('gene-animal', { dna, seed: 1, shells: 8 }), st, sec))) })),
];
