// Model doctor — skały (RockKit, js/models/rocks/rockkit.js): każdy rodzaj skały w każdym kształcie (ziarno 1, wielkość
// domyślna, pełny szczegół) jako jedna siatka z materiałem rodzaju (trójpłaszczyznowym). Przecięty agat (AgateKit,
// js/models/rocks/agate.js — laboratorium minerałów): każda odmiana, dwa kamienie (ziarna) i szczegóły 1 i 0,6; połówka
// to prawdziwa geometria (skorupa, przekrój, ściana pustki, kryształy), bez płaszczyzn przycinania.
import * as THREE from '../../../vendor/three/three.module.js';
import { countDraw } from './common.js';
import { ROCK_KINDS, ROCK_SHAPES, rockGeometry, rockMaterial } from '../../../js/models/rocks/rockkit.js';
import { AGATE_KINDS, makeAgate } from '../../../js/models/rocks/agate.js';

const rockModels = Object.keys(ROCK_KINDS).flatMap((kind) => Object.keys(ROCK_SHAPES).map((shape) => ({
  id: `rocks/${kind}-${shape}`, label: `${ROCK_KINDS[kind].name} ${ROCK_SHAPES[shape].name.toLowerCase()}`, sub: 'land · RockKit', family: 'rocks',
  build: () => {
    const root = new THREE.Group(); root.name = `${kind} ${shape}`;
    const m = new THREE.Mesh(rockGeometry({ kind, shape, seed: 1 }), rockMaterial(kind)); m.name = 'rock'; root.add(m);
    return { root, measured: countDraw(root), opts: {} };
  },
})));

const agateModels = Object.keys(AGATE_KINDS).flatMap((k) => [[7, 1], [123, 1], [7, 0.6]].map(([seed, detail]) => ({
  id: `rocks/agate-${k}-${seed}${detail !== 1 ? '-d' + detail : ''}`, label: `${AGATE_KINDS[k].name} (stone ${seed}, detail ${detail})`, sub: 'minerals · AgateKit', family: 'rocks',
  build: () => { const a = makeAgate({ kind: k, seed, detail }), root = a.group; return { root, dispose: () => a.dispose(), measured: countDraw(root), opts: { planeEps: 0.0002 } }; },
})));

export const models = rockModels.concat(agateModels);
