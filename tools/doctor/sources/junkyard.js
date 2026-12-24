// Model doctor — złomowisko (JunkKit, js/models/junkyard, z gry Złomowisko): przedmioty, maszyny, otoczenie i pojazd,
// budowane bez scalania (każda część ma nazwę), LOD 0; ustawienia doktora z info.doctor modelu (jak w tools/doctor.mjs gry).
// Zderzacze modelu (colliders() — maszyny i otoczenie) idą do testu „pierce” jako prostopadłościany (opts.colliders).
import { countDraw } from './common.js';
import { MODELS } from '../../../js/models/junkyard/registry.js';
import { colliderBoxes } from '../../../js/behaviors/land/machines/statics.js';

// jeden model, który się nie wczyta, nie blokuje listy doktora: jego budowa rzuca błąd wczytania (rekord błędu tego id)
const mods = await Promise.all(MODELS.map((m) => m.load().catch((e) => ({ loadError: e }))));
export const models = MODELS.map((m, i) => ({
  id: 'junkyard/' + m.id, label: m.name, sub: `land · JunkKit · ${m.group}`, family: 'junkyard',
  build: () => { if (mods[i].loadError) throw new Error(`could not load: ${mods[i].loadError.message}`); const root = mods[i].build(0); root.updateMatrixWorld(true); 
    const opts = { ...(mods[i].info?.doctor || {}) };
    if (m.group !== 'items' && opts.ground === undefined) opts.ground = 0;   // maszyny, otoczenie i pojazd stoją na gruncie
    if (mods[i].colliders) opts.colliders = colliderBoxes(mods[i].colliders());
    return { root, measured: countDraw(root), opts };
  },
}));
