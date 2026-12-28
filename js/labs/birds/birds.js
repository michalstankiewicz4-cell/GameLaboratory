// Ptaki — laboratorium zwierząt: gołąb skalny, kura zielononóżka i kaczka krzyżówka; gatunek wybiera się na pasku (właściciel, 2026-12-28: zwierzęta
// z poligonu w czterech grupach). Strona: js/labs/shared/animal-lab.js, opis: docs/labs/birds.md. Dla AI: BirdsApi.
import { animalLab } from '../shared/animal-lab.js';
import pigeon from './pigeon.js';
import hen from './hen.js';
import mallard from './mallard.js';

animalLab({ api: 'BirdsApi', key: 'birds', species: [pigeon, hen, mallard] });
