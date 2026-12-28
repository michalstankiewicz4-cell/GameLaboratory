// Kura zielononóżka kuropatwiana (właściciel, 2026-12-22: „jakiś gryzoń, kura, i jeszcze jakiś ptak”): stoi, dziobie, idzie.
// Dane gatunku: js/models/life/creatures/hen.js, ptak: js/models/life/birdkit.js, ruch: js/models/life/move/bird.js,
// strona: js/labs/birds/birds.js, liczby i źródła: docs/labs/birds/hen.md.
import '../../models/life/creatures/hen.js';
import { bird } from './bird.js';

export default bird({ id: 'hen', tab: ['Kura', 'Hen'], name: ['Kura zielononóżka kuropatwiana', 'Green-legged Partridge hen'],
  text: ['Dorosła kura starej polskiej rasy, Gallus gallus domesticus. Masa, barwa nóg i chód (długość i częstość kroku) pochodzą z opublikowanych danych; założenia wypisuje opis laboratorium.',
    'An adult hen of an old Polish breed, Gallus gallus domesticus. Mass, leg colour and the walk (step length and rate) come from published data; what is assumed is listed in the lab’s description.'],
  size: 1.75, up: 0.115, defaults: { act: 'walk', walk: 0.4 },
  acts: { stand: { name: ['Stoi', 'Stands'] }, peck: { name: ['Dziobie', 'Pecks'] }, walk: { name: ['Idzie', 'Walks'], range: [0.1, 0.9, 0.01], key: 'walk' } } });
