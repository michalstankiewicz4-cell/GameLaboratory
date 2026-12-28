// Żaby — laboratorium zwierząt: żaba trawna i rzekotka drzewna; gatunek wybiera się na pasku (właściciel, 2026-12-28: zwierzęta
// z poligonu w czterech grupach). Strona: js/labs/shared/animal-lab.js, opis: docs/labs/frogs.md. Dla AI: FrogsApi.
import { animalLab } from '../shared/animal-lab.js';
import commonFrog from './common-frog.js';
import treeFrog from './tree-frog.js';

animalLab({ api: 'FrogsApi', key: 'frogs', species: [commonFrog, treeFrog] });
