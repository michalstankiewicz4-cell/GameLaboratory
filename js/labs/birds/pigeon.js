// Gołąb skalny (właściciel, 2026-12-22: „może teraz ptaka, chyba gołąb”): stoi, dziobie, idzie (kiwa głową), leci, szybuje.
// Dane gatunku: js/models/life/creatures/pigeon.js, ptak: js/models/life/birdkit.js, ruch: js/models/life/move/bird.js,
// strona: js/labs/birds/birds.js, liczby i źródła: docs/labs/birds/pigeon.md.
import '../../models/life/creatures/pigeon.js';
import { bird } from './bird.js';

const FLY = [6, 20, 0.5];   // m/s
export default bird({ id: 'pigeon', tab: ['Gołąb', 'Pigeon'], name: ['Gołąb skalny', 'Rock dove'],
  text: ['Dorosły gołąb skalny, dzika forma gołębia miejskiego, Columba livia. Wielkość, upierzenie, chód z kiwaniem głową i uderzenia skrzydeł pochodzą z opublikowanych pomiarów; założenia wypisuje opis laboratorium.',
    'An adult rock dove, the wild form of the city pigeon, Columba livia. Size, plumage, the head-bobbing walk and the wingbeat come from published measurements; what is assumed is listed in the lab’s description.'],
  size: 1, defaults: { act: 'walk', walk: 0.3, fly: 11 },
  acts: { stand: { name: ['Stoi', 'Stands'] }, peck: { name: ['Dziobie', 'Pecks'] }, walk: { name: ['Idzie', 'Walks'], range: [0.1, 0.7, 0.01], key: 'walk' }, fly: { name: ['Leci', 'Flies'], range: FLY, key: 'fly', air: true }, glide: { name: ['Szybuje', 'Glides'], range: FLY, key: 'fly', air: true } } });
