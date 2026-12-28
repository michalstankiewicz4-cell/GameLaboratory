// Rzekotka drzewna (właściciel, 2026-12-22: „jaszczurki x2 i żaba x2”): dorosła siedzi i skacze.
// Dane gatunku: js/models/life/creatures/tree-frog.js, zestaw: js/models/life/herpkit.js, ruch: js/models/life/move/herp.js,
// strona: js/labs/frogs/frogs.js, liczby i źródła: docs/labs/frogs/tree-frog.md.
import '../../models/life/creatures/tree-frog.js';
import { T } from '../building-materials/lang.js';

export default { id: 'tree-frog', tab: ['Rzekotka', 'Tree frog'], name: ['Rzekotka drzewna', 'European tree frog'],
  text: ['Dorosła rzekotka, Hyla arborea, mierzy ok. 4 cm. Przylgi na palcach, smuga boczna i pozioma źrenica są z opisów gatunku; skok liczy mechanika, a założenia wypisuje opis laboratorium.',
    'An adult European tree frog, Hyla arborea, about 4 cm long. Toe pads, the side stripe and the horizontal pupil follow species descriptions; the jump is computed from mechanics.'],
  speedName: ['Długość skoku', 'Jump length'],
  size: 0.125, up: 0.08, curv: { ground: 0.5, air: 0.5 }, defaults: { act: 'sit', hop: 0.35 },
  acts: { sit: { name: ['Siedzi', 'Sits'] }, hop: { name: ['Skacze', 'Jumps'], range: [0.1, 0.75, 0.01], key: 'hop', fmt: (v, num) => `${num(v * 100, 0)} cm` } },
  gaits: { sit: ['siedzi', 'sitting'], push: ['odbija się', 'taking off'], fly: ['leci', 'in flight'], land: ['ląduje', 'landing'] },
  info: (i, mm, num) => [[T('Długość ciała', 'Body length'), mm(i.length)], [T('Noga tylna (kości)', 'Hind leg (bones)'), mm(i.hind)], [T('Masa', 'Mass'), `${num(i.mass * 1000, 1)} g`]],
  live: (q, num) => [[T('Prędkość odbicia', 'Take-off speed'), q.v0 ? `${num(q.v0, 2)} m/s` : '—'], [T('Czas odbicia', 'Take-off time'), q.T ? `${num(q.T * 1000, 0)} ms` : '—'], [T('Czas lotu', 'Flight time'), q.air ? `${num(q.air * 1000, 0)} ms` : '—'], [T('Wysokość nad ziemią', 'Height above ground'), `${num((q.h || 0) * 100, 1)} cm`]],
};
