// Model doctor — laboratorium materiałów budowlanych (BuildKit, js/models/building/, z Tornado.io): każda cegła z BRICKS
// w każdym formacie (cała, ¾, ½, ¼), deska każdego gatunku z WOODS (wymiar domyślny), płytka każdej posadzki z FLOORS.
// Leżą na płycie (grunt pod spodem); planeEps 0,2 mm (skala elementów: spoiny, otwory cegieł).
import * as THREE from '../../../vendor/three/three.module.js';
import { countDraw } from './common.js';
import { BRICKS, FORMATS, WOODS, FLOORS, brick, board, floorTile } from '../../../js/models/building/index.js';

const done = (obj) => {
  const root = new THREE.Group(); root.add(obj); root.updateMatrixWorld(true);
  return { root, measured: countDraw(root), opts: { planeEps: 0.0002, ground: new THREE.Box3().setFromObject(root).min.y } };
};
const M = (id, label, build) => ({ id: `building/${id}`, label, sub: 'land · BuildKit', family: 'building', build: () => done(build()) });

export const models = [
  ...Object.keys(BRICKS).flatMap((t) => Object.keys(FORMATS).map((f) => M(`brick-${t}-${f}`, `${BRICKS[t].name} (${FORMATS[f].name})`, () => brick(t, +f)))),
  ...Object.keys(WOODS).map((s) => M(`board-${s}`, `Deska: ${WOODS[s].name}`, () => board(s))),
  ...Object.keys(FLOORS).map((t) => M(`floor-${t}`, `Posadzka: ${FLOORS[t].name}`, () => floorTile(t))),
];
