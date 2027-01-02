// Co trzeba wczytać, zanim model stanie w scenie: pole `needs` prefabrykatu (js/scene/prefabs.js). Świat, gra i edytor pytają tylko stąd:
//   needReady(id) — można budować (bez `needs` — zawsze); loadNeed(id) → Promise, po którym można;
//   missingNeeds(obiekty) → lista `needs`, których jeszcze brakuje tym obiektom sceny
// 'space' — kity ze Space (js/scene/space.js); 'human' — Człowiek III: kod i dane z plików (ok. 6 MB, js/models/human/real.js).
import { prefab } from './prefabs.js';
import { spaceReady, loadSpace } from './space.js';

let human = false;
const NEEDS = {
  space: { ready: spaceReady, load: loadSpace },
  human: { ready: () => human, load: async () => { const m = await import('../models/human/real.js'); await m.loadReal(); human = true; } },
};
const need = (id) => { if (!Object.hasOwn(NEEDS, id)) throw new Error(`unknown need "${id}" (js/scene/needs.js)`); return NEEDS[id]; };
export const needReady = (id) => !id || need(id).ready();
export const loadNeed = (id) => (needReady(id) ? Promise.resolve() : need(id).load());
export const missingNeeds = (objects) => [...new Set(objects.map((o) => (prefab(o.prefab) || {}).needs).filter((n) => !needReady(n)))];
