// Model doctor — terrarium w słoiku (z Tornado.io, tools/doctor/sources.js).
import { countDraw } from './common.js';
import { createTerrarium, stepTerrarium } from '../../../js/behaviors/land/terrarium/terrarium.js';
import { createTerrariumMesh } from '../../../js/models/terrarium/terrarium-mesh.js';

const done = (root, opts = {}) => { root.updateMatrixWorld(true); return { root, measured: countDraw(root), opts: { planeEps: 0.01, ...opts } }; };

export const models = [];

// terrarium w słoiku (js/models/terrarium/terrarium-mesh.js, zwierzęta js/models/terrarium/fauna.js) w stanach symulacji (js/behaviors/land/terrarium/terrarium.js):
// świeżo założone, po 60 dniach, po roku, otwarte (zakrętka na stole), słoik 3 l z równonogami i bez separatora
// (+ dżdżownice i ślimaki — w dzień schowane, nocą żerują; mały słoik po roku z lampą — liście opierają się o szkło)
const TERR = {
  fresh: [{ worms: 2, snails: 2 }, 0], 'day60': [{ worms: 2, snails: 2 }, 60], year: [{ worms: 2, snails: 2 }, 365],
  'night-fauna': [{ worms: 2, snails: 2 }, 15 / 24], open: [{ lid: 'open', worms: 1, snails: 1 }, 20],
  'jar3-isopods': [{ jar: 'jar3', isopods: 6, separator: false, plants: { moss: 0.7, fern: 2, fittonia: 2 }, rocks: 3, worms: 4, snails: 2 }, 90],
  'jar05-wall': [{ jar: 'jar05', plants: { moss: 0.5, fern: 1, fittonia: 2 }, light: { kind: 'lamp', ppfd: 200, hours: 14 }, worms: 1, snails: 1 }, 365],
};
for (const [id, [o, days]] of Object.entries(TERR)) models.push({
  id: `terrarium/${id}`, label: `Terrarium w słoiku (${id})`, sub: 'land · TerrariumKit', family: 'terrarium',
  build: () => { const T = createTerrarium(o); if (days) stepTerrarium(T, days * 86400); const m = createTerrariumMesh(T); return done(m.group, { ground: 0, planeEps: 0.0002 }); },
});
