// Model doctor — postacie prowadzących (js/models/characters/): stoi, siedzi (bez fotela), rozłożona na części.
// planeEps 0,2 mm — części z cienkiej blachy i skóry; stoją na podłodze.
import { countDraw } from './common.js';
import { CHARACTERS } from '../../../js/models/characters/index.js';

const done = (r, opts = {}) => { r.group.updateMatrixWorld(true); return { root: r.group, measured: countDraw(r.group), opts: { planeEps: 0.0002, ground: 0, ...opts } }; };
export const models = CHARACTERS.flatMap((c) => [
  { id: 'characters/' + c.id, label: c.name, sub: 'land · characters', family: 'characters', build: () => done(c.build()) },
  { id: 'characters/' + c.id + '-sitting', label: c.name + ' (sitting)', sub: 'land · characters', family: 'characters', build: () => { const r = c.build(); r.animate(1, { sit: 1, gesture: 'inspect' }); return done(r); } },
]);
