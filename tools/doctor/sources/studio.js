// Model doctor — studio filmowe (StudioKit, js/models/studio/): każdy model z listy STUDIO_MODELS (całe studio:
// sources/interiors.js). planeEps 0,4 mm — części z cienkich blach i rurek.
import { countDraw } from './common.js';
import { STUDIO_MODELS } from '../../../js/models/studio/index.js';

const done = (root, opts = {}) => { root.updateMatrixWorld(true); return { root, measured: countDraw(root), opts: { planeEps: 0.0004, ...opts } }; };
export const models = [
  ...STUDIO_MODELS.map((m) => ({ id: 'studio/' + m.id, label: m.name, sub: 'land · StudioKit', family: 'studio', build: () => done(m.build().group) })),
];
