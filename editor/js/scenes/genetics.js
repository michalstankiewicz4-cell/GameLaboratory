// Gotowa scena „Genetyka” (z laboratorium genetycznego Tornado.io, decyzja właściciela 2026-12-18: rośliny z DNA w scenie):
// cztery rośliny z jednego wspólnego DNA (prefabrykat plants/dna, pole `dna`, zachowanie „dnaGrow”, js/scene/genetics.js) —
// te same, które bada doktor modeli: dąb z liśćmi brzozy i kwiatami róży, róża z koszyczkami słonecznika, słonecznik
// z liśćmi brzozy i kwiatem tulipana, wierzba z kwiatami tulipana i kolcami róży. W edytorze stoją dorosłe (lato);
// ▶ Graj — rosną od nasion rok po roku (czynności: wzrost, tempo, pory roku, od nasiona). Geny — w oknie Właściwości.
import { emptyScene, makeObject } from '../../../js/scene/scene-data.js';

export const GENETICS_PLANTS = [
  ['D---BDR-D', 'Oak · birch leaves · rose flowers', [-9, 0, 0]],
  ['RRR-RRSRR', 'Rose · sunflower heads', [0, 0, -4]],
  ['S---BDT--', 'Sunflower · birch leaves · tulip flower', [3, 0, 3]],
  ['W-W-WWTRW', 'Willow · tulip flowers · prickles', [11, 0, 1]],
];

export function genetics(name) {
  const s = emptyScene(name);
  Object.assign(s.env, { surface: 'land', light: 'afternoon' });
  for (const [dna, nm, pos] of GENETICS_PLANTS) { const o = makeObject('plants/dna', nm, pos); o.dna = dna; o.behavior = 'dnaGrow'; s.objects.push(o); }
  return s;
}
