// AccelKit — akcelerator cząstek jako model (laboratorium atomowe: tryb Akcelerator; scena: prefabrykat linii wiązki
// i części osobno). Model nie wie, gdzie stoi; wiązka i reakcje — zachowanie js/behaviors/nuclear/.
// Pliki: geo.js (pomocniki), materials.js, parts.js (kołnierze CF, śruby, rury, mieszki, podpory), magnets.js
// (kwadrupol, dipol, korektor), equipment.js (wnęka w.cz., źródło jonów, zawory, pompy, komora tarczy, detektor,
// puszka Faradaya), beamline.js (linia z listy elementów).
import * as THREE from '../../../vendor/three/three.module.js';
import { metricUV } from '../../render/materials/metric-uv.js';
import { buildBeamline, DEFAULT_LINE, ITEMS } from './beamline.js';
import { pipe, bellows, stand, CF } from './parts.js';
import { quadrupole, dipole, steerer } from './magnets.js';
import { rfCavity, ionSource, gateValve, ionPump, turboPump, gauge, targetChamber, detector, faradayCup } from './equipment.js';
import { materials } from './materials.js';
import { disposeObject } from '../../render/dispose.js';

export { buildBeamline, DEFAULT_LINE, ITEMS, CF, materials };
// części do oglądania osobno (laboratorium): id → { name, namePl, build() → Group }
export const PARTS = {
  quadrupole: { name: 'Quadrupole magnet', namePl: 'Kwadrupol', build: () => quadrupole() },
  dipole: { name: 'Dipole magnet', namePl: 'Dipol', build: () => dipole() },
  steerer: { name: 'Steering corrector', namePl: 'Korektor', build: () => steerer() },
  rf: { name: 'RF cavity (DTL tank)', namePl: 'Wnęka w.cz. (zbiornik DTL)', build: () => rfCavity() },
  source: { name: 'Ion source', namePl: 'Źródło jonów', build: () => ionSource() },
  target: { name: 'Target chamber', namePl: 'Komora tarczy', build: () => targetChamber() },
  detector: { name: 'HPGe detector', namePl: 'Detektor germanowy', build: () => detector() },
  valve: { name: 'Gate valve', namePl: 'Zawór zasuwowy', build: () => gateValve() },
  ionPump: { name: 'Ion pump', namePl: 'Pompa jonowa', build: () => ionPump() },
  turbo: { name: 'Turbomolecular pump', namePl: 'Pompa turbomolekularna', build: () => turboPump() },
  gauge: { name: 'Vacuum gauge', namePl: 'Próżniomierz', build: () => gauge() },
  faraday: { name: 'Faraday cup', namePl: 'Puszka Faradaya', build: () => faradayCup() },
  pipe: { name: 'Beam pipe with CF flanges', namePl: 'Rura z kołnierzami CF', build: () => { const g = pipe({ dn: 63, L: 1 }); g.position.x = -0.5; const w = new THREE.Group(); w.add(g); return w; } },
  bellows: { name: 'Bellows', namePl: 'Mieszek', build: () => bellows() },
  stand: { name: 'Pipe stand', namePl: 'Podpora rury', build: () => { const s = stand(); s.position.y = 1.2; const w = new THREE.Group(); w.add(s); return w; } },
};
export function buildPart(id) {
  const p = PARTS[id]; if (!p) throw new Error('AccelKit: unknown part ' + id);
  const g = p.build(); metricUV(g); return g;
}
// cała linia z UV w metrach (MatKit)
export function buildAccelerator(opts = {}) {
  const b = buildBeamline(opts); metricUV(b.group); return b;
}
// zwolnienie: geometrie (materiały i geometrie wspólne — kołnierze, śruby — zostają w kicie)
// geometrie (bez wspólnych — userData.shared) i materiały modelu, także lokalne efektów komory tarczy; wspólny materiał
// po zwolnieniu renderer przygotuje od nowa przy następnym rysowaniu
export function disposeModel(root) {
  const keep = new Set(); root.traverse((o) => { if (o.geometry && o.geometry.userData.shared) keep.add(o.geometry); });
  disposeObject(root, { keep });
}
