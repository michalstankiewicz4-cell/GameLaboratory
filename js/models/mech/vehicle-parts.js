// Części pojazdów jako osobne modele (laboratorium mechaniki — tryb Przedmioty, kategoria „Części pojazdów”; scena —
// prefabrykaty mech/truck-wheel i mech/tele-ram). Jeden przepis z parametrami — bez kopii: pojazdy RoadKit budują się z tych
// samych funkcji (koło: truckWheel z js/models/road/geom.js — śmieciarka, autobus; siłownik: teleRam — śmieciarka),
// a część stojąca osobno dostaje parametry z ustawień laboratorium (zapis pod nazwą — zasób „mechpart”, js/scene/assets.js).
//   PARTS[id] = { name, namePl, params: [{ key, label, labelPl, type, options | min max step, def }], build(p) → { group, info, spin? , setExtension? } }
//   partParams(id, p) — parametry sprawdzone (zły albo brak — domyślny)
import * as THREE from '../../../vendor/three/three.module.js';
import { truckWheel, teleRam, tyreSize } from '../road/geom.js';
import { roadMaterials, sidewallMap, ROAD_MATKIT, roadMatkit } from '../road/materials.js';
import { layStages } from '../../scripts/piston.js';

const TYRES = ['275/70 R22.5', '295/80 R22.5', '315/80 R22.5', '385/65 R22.5', '315/70 R22.5'];
export const PARTS = {
  truckWheel: {
    name: 'Truck wheel', namePl: 'Koło ciężarowe',
    params: [
      { key: 'tyre', label: 'Tyre size', labelPl: 'Rozmiar opony', type: 'select', options: TYRES.map((t) => [t, t]), def: '315/80 R22.5' },
      { key: 'dual', label: 'Twin tyres', labelPl: 'Opony bliźniacze', type: 'check', def: false },
      { key: 'nuts', label: 'Wheel nuts', labelPl: 'Nakrętki', type: 'select', options: [[8, '8'], [10, '10']], def: 10 },
    ],
    build(p) {
      const s = tyreSize(p.tyre), M = roadMaterials(0x888888);
      M.sidewall = new THREE.MeshStandardMaterial({ map: sidewallMap(s.code + '  156/150L'), roughness: 0.85 });
      // koło stoi samo: widać też jego wnętrze (strona felgi od osi, wnętrze opony) — materiały tej części dwustronne
      for (const k of ['tyre', 'sidewall', 'steel']) M[k].side = THREE.DoubleSide;
      const twin = s.W / 2 + 0.005;   // opony bliźniacze: szczelina 1 cm
      const spin = truckWheel(M, { R: s.R, W: s.W, rim: s.rim, side: 1, dual: p.dual, twin,
        hub: { r0: 0.14, r1: 0.16, len: 0.12, x: p.dual ? twin * 2 + 0.01 : s.W / 2 + 0.01 }, nut: { r: 0.015, len: 0.045, x: p.dual ? twin * 2 + 0.04 : s.W / 2 + 0.04, n: p.nuts } });
      const group = new THREE.Group(); group.name = 'truck wheel'; group.add(spin); group.userData.spin = spin;
      return { group, spin, info: [['Tyre', 'Opona', s.code], ['Outer diameter', 'Średnica zewnętrzna', `${Math.round(s.R * 2000)} mm`], ['Width', 'Szerokość', `${Math.round(s.W * 1000)} mm`], ['Rim', 'Felga', `${(s.rim * 2 / 0.0254).toFixed(1)}″`], ['Tyres', 'Opony', p.dual ? '2 (twin)' : '1', p.dual ? '2 (bliźniacze)' : '1']] };
    },
  },
  teleRam: {
    name: 'Telescopic ram', namePl: 'Siłownik teleskopowy',
    params: [
      { key: 'stages', label: 'Stages', labelPl: 'Stopnie', type: 'range', min: 2, max: 6, step: 1, def: 5 },
      { key: 'r', label: 'Barrel radius', labelPl: 'Promień cylindra', type: 'range', min: 0.03, max: 0.14, step: 0.005, def: 0.1 },
      { key: 'closed', label: 'Closed length', labelPl: 'Długość złożonego', type: 'range', min: 0.3, max: 1.6, step: 0.05, def: 1.2 },
      { key: 'ext', label: 'Extension', labelPl: 'Wysuw', type: 'range', min: 0, max: 1, step: 0.05, def: 0.5 },
    ],
    build(p) {
      const g = teleRam({ stages: p.stages, r: p.r, barrel: roadMatkit(ROAD_MATKIT.chassis()), rod: roadMaterials(0x888888).chrome, eye: roadMaterials(0x888888).steel, name: 'telescopic ram' });
      const max = p.closed * p.stages / 1.2;   // najdłużej (layStages)
      const setExtension = (e) => { layStages(g.userData.stages, p.closed + Math.max(0, Math.min(1, e)) * (max - p.closed), p.closed); };
      setExtension(p.ext);
      const group = new THREE.Group(); group.name = 'telescopic ram'; group.add(g);
      return { group, setExtension, info: [['Stages', 'Stopnie', String(p.stages)], ['Closed', 'Złożony', `${Math.round(p.closed * 1000)} mm`], ['Fully extended', 'Wysunięty', `${Math.round(max * 1000)} mm`], ['Stroke', 'Skok', `${Math.round((max - p.closed) * 1000)} mm`], ['Barrel Ø', 'Ø cylindra', `${Math.round(p.r * 2000)} mm`]] };
    },
  },
};

export function partParams(id, p = {}) {
  const def = PARTS[id], out = {};
  for (const q of def.params) {
    const v = p && Object.hasOwn(p, q.key) ? p[q.key] : undefined;
    const ok = q.type === 'select' ? q.options.some((o) => o[0] === v) : q.type === 'check' ? typeof v === 'boolean' : Number.isFinite(v) && v >= q.min && v <= q.max;
    out[q.key] = ok ? v : q.def;
  }
  return out;
}
