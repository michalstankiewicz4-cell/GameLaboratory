// Model doctor — scena cięcia kamienia (z Tornado.io; js/scene/stone-cut.js): piła do kamienia na mokro
// (js/models/workshop/stone-saw.js), imadło do piły rozwarte i zaciśnięte (saw-vise.js) i dłoń z przegubami
// (js/models/human/fps-hands.js) w kilku ułożeniach — „upieczona” funkcją bakeHand (doktor nie bada skóry na kościach).
// Jak na poligonie: planeEps 0,4 mm (piła, imadło), 1 cm (dłoń).
import * as THREE from '../../../vendor/three/three.module.js';
import { countDraw } from './common.js';
import { makeStoneSaw } from '../../../js/models/workshop/stone-saw.js';
import { makeSawVise } from '../../../js/models/workshop/saw-vise.js';
import { makeHand, bakeHand, POSES as HAND_POSES } from '../../../js/models/human/fps-hands.js';

const done = (root, opts = {}) => { root.updateMatrixWorld(true); return { root, measured: countDraw(root), opts: { planeEps: 0.01, ...opts } }; };

export const models = [
  { id: 'workshop/stone-saw', label: 'Piła do kamienia na mokro (tarcza 250 mm)', sub: 'land · SawKit', family: 'workshop', build: () => done(makeStoneSaw().group, { planeEps: 0.0004 }) },
  ...[['open', 0.008], ['closed', -0.0012]].map(([nm, d]) => ({ id: `workshop/saw-vise-${nm}`, label: `Imadło do piły (${nm})`, sub: 'land · SawKit', family: 'workshop',
    build: () => { const v = makeSawVise({ halfW: 0.045, cy: 0.04 }); v.setOpen(d); return done(v.group, { planeEps: 0.0004 }); } })),
  ...Object.keys(HAND_POSES).map((p) => ({ id: `human/fps-hand-${p}`, label: `Dłoń z przegubami (${p})`, sub: 'land · HandKit', family: 'human',
    build: () => { const h = makeHand({ skin: new THREE.MeshStandardMaterial({ color: 0xc58c63 }), nail: new THREE.MeshStandardMaterial({ color: 0xe6b9a8 }) }); h.pose(HAND_POSES[p]); h.root.updateMatrixWorld(true); return done(bakeHand(h)); } })),
];
