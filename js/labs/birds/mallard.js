// Kaczka krzyżówka, kaczor (właściciel, 2026-12-22: „i jeszcze jakiś ptak”): stoi, dziobie, idzie, pływa, leci, szybuje.
// Dane gatunku: js/models/life/creatures/mallard.js, ptak: js/models/life/birdkit.js, ruch: js/models/life/move/bird.js,
// strona: js/labs/birds/birds.js, liczby i źródła: docs/labs/birds/mallard.md.
import '../../models/life/creatures/mallard.js';
import { bird } from './bird.js';

const FLY = [10, 23, 0.5];   // m/s
export default bird({ id: 'mallard', tab: ['Kaczka', 'Duck'], name: ['Kaczka krzyżówka', 'Mallard'],
  text: ['Dorosły kaczor w szacie godowej, Anas platyrhynchos. Wymiary, liczba piór i prędkości lotu pochodzą z opublikowanych pomiarów; założenia wypisuje opis laboratorium.',
    'An adult drake in breeding plumage, Anas platyrhynchos. Measurements, feather counts and flight speeds come from published data; what is assumed is listed in the lab’s description.'],
  size: 1.45, bob: false, defaults: { act: 'walk', walk: 0.35, swim: 0.3, fly: 14 },
  acts: { stand: { name: ['Stoi', 'Stands'] }, peck: { name: ['Dziobie', 'Pecks'] }, walk: { name: ['Idzie', 'Walks'], range: [0.1, 0.8, 0.01], key: 'walk' }, swim: { name: ['Pływa', 'Swims'], range: [0.05, 0.7, 0.01], key: 'swim', water: true }, fly: { name: ['Leci', 'Flies'], range: FLY, key: 'fly', air: true }, glide: { name: ['Szybuje', 'Glides'], range: FLY, key: 'fly', air: true } } });
