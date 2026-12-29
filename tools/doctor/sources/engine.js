// Model doctor — silnik spalinowy (z Tornado.io, tools/doctor/sources.js).
import * as THREE from '../../../vendor/three/three.module.js';
import { countDraw } from './common.js';
import { buildEngine } from '../../../js/models/engine/engine-mesh.js';
import { createEngine } from '../../../js/behaviors/land/engine/engine.js';

const done = (root, opts = {}) => { root.updateMatrixWorld(true); return { root, measured: countDraw(root), opts: { planeEps: 0.01, ...opts } }; };
const group = (o) => { const g = new THREE.Group(); g.add(o); return g; };

export const models = [];

// silnik spalinowy (js/models/engine/): każda część osobno i cały silnik w czterech położeniach wału
const EN_PARTS = ['block', 'crank', 'piston', 'rings', 'cap', 'tappets', 'cam', 'cover', 'gasket', 'head', 'valves', 'headBolts', 'pushrods', 'rockers', 'rcover', 'plug', 'flywheel', 'coil', 'shroud', 'carb', 'filter', 'muffler'];
// solidy zebrane z brył, które mają się przenikać (żebra w cylindrze, śruby w gniazdach) — jak spawane i odlane w całości
for (const id of EN_PARTS) models.push({ id: `engine/${id}`, label: `Silnik: ${id}`, sub: 'land · EngineKit', family: 'engine', build: () => { const k = buildEngine(), n = k.byId[id].node; n.removeFromParent(); return done(group(n), { planeEps: 0.0001 }); } });
for (const deg of [8, 100, 250, 470]) models.push({ id: `engine/all-${deg}`, label: `Silnik złożony, ${deg}° cyklu`, sub: 'land · EngineKit', family: 'engine', build: () => { const k = buildEngine(), e = createEngine(); Object.assign(e.S, { th: deg * Math.PI / 180, cyc: deg * Math.PI / 180, cycAbs: deg * Math.PI / 180 }); e.place(); e.advance(0.02, 1e9); k.pose(e); return done(group(k.root), { planeEps: 0.0001 }); } });
