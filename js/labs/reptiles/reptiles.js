// Gady — laboratorium zwierząt: jaszczurka zwinka, padalec i kameleon lamparci; gatunek wybiera się na pasku (właściciel, 2026-12-28: zwierzęta
// z poligonu w czterech grupach). Strona: js/labs/shared/animal-lab.js, opis: docs/labs/reptiles.md. Dla AI: ReptilesApi.
import { animalLab } from '../shared/animal-lab.js';
import sandLizard from './sand-lizard.js';
import slowWorm from './slow-worm.js';
import chameleon from './chameleon.js';

animalLab({ api: 'ReptilesApi', key: 'reptiles', species: [sandLizard, slowWorm, chameleon] });
