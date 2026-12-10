// Katalog przedmiotów laboratorium mechaniki — części pojazdów (kategoria 7): koło ciężarowe (opona z oznaczenia,
// pojedyncze albo bliźniacze) i siłownik teleskopowy. Przepisy są w modelach (js/models/mech/vehicle-parts.js — te same
// funkcje budują śmieciarkę i autobus RoadKit); tu tylko podgląd: obrót koła, wysuw siłownika. `part` — id części:
// zapis „Do sceny” (items-mode.js) robi z ustawień zasób „mechpart” dla prefabrykatów mech/truck-wheel i mech/tele-ram.
import { PARTS } from '../../../models/mech/vehicle-parts.js';
import { T } from '../lang.js';

// ustawienia części po polsku (słownik angielski — lang-en/vehicle.js, z tych samych PARTS)
const paramsOf = (id) => PARTS[id].params.map((q) => ({ ...q, label: q.labelPl, ...(q.key === 'closed' || q.key === 'r' ? { unit: 'mm' } : {}) }));
const infoOf = (rows) => rows.map(([en, pl, v, vPl]) => [pl, vPl ? T(vPl, v) : v]);

export const VEHICLE = [
  {
    id: 'truckWheel', part: 'truckWheel', name: PARTS.truckWheel.namePl, group: 'Koła i opony', params: paramsOf('truckWheel'),
    build(p) {
      const b = PARTS.truckWheel.build(p);
      return { group: b.group, view: { yaw: 0.9, pitch: 0.25 }, info: infoOf(b.info), update(t) { b.spin.rotation.x = t; }, ports: [] };
    },
  },
  {
    id: 'teleRam', part: 'teleRam', name: PARTS.teleRam.namePl, group: 'Siłowniki', params: paramsOf('teleRam'),
    build(p) {
      const b = PARTS.teleRam.build(p);
      b.group.rotation.z = -Math.PI / 2;   // leży wzdłuż osi x na blacie
      let e = p.ext, dir = 1;
      return { group: b.group, rest: true, view: { yaw: 0.35, pitch: 0.3 }, info: infoOf(b.info), update() {}, ports: [],
        tick: (dt) => { e += dir * dt * 0.25; if (e >= 1) { e = 1; dir = -1; } if (e <= 0) { e = 0; dir = 1; } b.setExtension(e); },
        live: () => [[T('Wysuw', 'Extension'), Math.round(e * 100) + ' %']] };
    },
  },
];
