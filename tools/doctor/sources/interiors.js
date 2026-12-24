// Model doctor — wnętrza (js/models/interiors/): pokój z kafelkami, laboratorium akceleratora, studio filmowe. Ogląda się je
// od środka, a ściany mają jedną stronę, więc doktor szuka dziur z wnętrza (opts.interior).
import { countDraw } from './common.js';
import { buildTiledRoom } from '../../../js/models/interiors/tiled-room.js';
import { buildAcceleratorLab } from '../../../js/models/interiors/accelerator-lab.js';
import { buildFilmStudio } from '../../../js/models/interiors/film-studio.js';

const done = (root) => { root.updateMatrixWorld(true); return { root, measured: countDraw(root), opts: { planeEps: 0.0004, interior: true } }; };
const m = (id, label, build) => ({ id: 'interiors/' + id, label, sub: 'land · interiors', family: 'interiors', build: () => done(build().group) });
export const models = [m('tiled-room', 'Tiled room', buildTiledRoom), m('accelerator-lab', 'Accelerator laboratory', buildAcceleratorLab), m('film-studio', 'Film studio', buildFilmStudio)];
