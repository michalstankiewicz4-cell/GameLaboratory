// Wzór: cegła, drewno, blacha… — mapy z MatKit. Pola zależą od rodzaju wzoru.
import { KINDS, FIELDS, CHOICE_FIELDS } from '../../matkit.js';

const KIND_IDS = Object.keys(KINDS).filter((k) => k !== 'honey');   // miód to światło przez materiał — klocek „Szkło”
const conv = (f) => (Object.hasOwn(CHOICE_FIELDS, f) ? { label: CHOICE_FIELDS[f][0], type: 'choice', options: CHOICE_FIELDS[f][1].map((x) => [x, x]), def: CHOICE_FIELDS[f][2] } : { label: FIELDS[f][0], type: 'range', min: FIELDS[f][1], max: FIELDS[f][2], step: FIELDS[f][3], def: FIELDS[f][4] });
export default {
  id: 'pattern', group: 'pattern', label: 'Pattern', note: 'Bricks, wood, plate, rock… in the base colour.',
  fields: {
    kind: { label: 'Surface', type: 'choice', options: KIND_IDS.map((k) => [k, KINDS[k].label]), def: 'brick' },
    color2: { label: 'Second colour', type: 'color', def: '#c9c2b4' },
    tile: { label: 'Tile size', type: 'range', min: 0.1, max: 6, step: 0.1, def: 1.6, unit: ' m' },
  },
  more: (v) => Object.fromEntries([...new Set(v ? KINDS[v.kind].fields : KIND_IDS.flatMap((k) => KINDS[k].fields))].map((f) => [f, conv(f)])),
  bake(d, v) { d.kind = v.kind; d.color2 = v.color2; d.tile = v.tile; for (const f of KINDS[v.kind].fields) d[f] = v[f]; },
};
// Okres wzoru w ułamkach kafelka (przesunięcie o tyle nie rusza fug); 0 — dowolne przesunięcie.
export function period(v) {
  switch (v.kind) {
    case 'brick': return [1 / Math.round(v.bricks / 2), v.bricks % 2 ? 1 : 2 / v.bricks];   // przy nieparzystej liczbie rzędów wiązanie nie powtarza się w pionie
    case 'plate': return [1 / v.panels, 1 / v.panels]; case 'tiles': return [1 / v.tiles, 1 / v.tiles];
    case 'wood': return [0, 1 / v.planks]; case 'fabric': return [2 / v.threads, 2 / v.threads]; default: return [0, 0];
  }
}
