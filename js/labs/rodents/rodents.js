// Gryzonie — laboratorium zwierząt: chomik syryjski i wiewiórka pospolita; gatunek wybiera się na pasku (właściciel, 2026-12-28: zwierzęta
// z poligonu w czterech grupach). Strona: js/labs/shared/animal-lab.js, opis: docs/labs/rodents.md. Dla AI: RodentsApi.
import { animalLab } from '../shared/animal-lab.js';
import hamster from './hamster.js';
import squirrel from './squirrel.js';

animalLab({ api: 'RodentsApi', key: 'rodents', species: [hamster, squirrel] });
