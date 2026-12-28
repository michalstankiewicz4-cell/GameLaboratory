// Jaszczurka zwinka (właściciel, 2026-12-22: „jaszczurki x2 i żaba x2”): dorosły samiec stoi i biegnie.
// Dane gatunku: js/models/life/creatures/sand-lizard.js, zestaw: js/models/life/herpkit.js, ruch: js/models/life/move/herp.js,
// strona: js/labs/reptiles/reptiles.js, liczby i źródła: docs/labs/reptiles/sand-lizard.md.
import '../../models/life/creatures/sand-lizard.js';
import { T } from '../building-materials/lang.js';

export default { id: 'sand-lizard', tab: ['Zwinka', 'Sand lizard'], name: ['Jaszczurka zwinka', 'Sand lizard'],
  text: ['Dorosły samiec w szacie godowej, Lacerta agilis. Wymiary, barwy i liczby chodu pochodzą z opublikowanych danych (chód z pomiarów pokrewnych jaszczurek); założenia wypisuje opis laboratorium.',
    'An adult male sand lizard, Lacerta agilis, in breeding colours. Size, colours and gait numbers come from published data (gait measured in related lizards); assumptions are listed in the lab description.'],
  size: 0.42, up: 0.03, curv: { ground: 1 / 0.9, air: 0 }, defaults: { act: 'stand', run: 0.4 },
  acts: { stand: { name: ['Stoi', 'Stands'] }, run: { name: ['Biegnie', 'Runs'], range: [0.06, 1.7, 0.02], key: 'run' } },
  gaits: { stand: ['stoi', 'standing'], walk: ['idzie', 'walking'], run: ['biegnie', 'running'] },
  info: (i, mm, num) => [[T('Długość tułowia z głową', 'Snout to vent'), mm(i.svl)], [T('Ogon', 'Tail'), mm(i.tail)], [T('Masa', 'Mass'), `${num(i.mass * 1000, 1)} g`]],
  live: (q, num) => { const mv = q.v > 0.01; return [[T('Kroki na sekundę', 'Strides per second'), mv ? num(q.G.f, 1) : '—'], [T('Długość kroku', 'Stride length'), mv ? `${num(q.G.len * 1000, 0)} mm` : '—'], [T('Stopa na ziemi', 'Foot on the ground'), mv ? `${num(q.G.duty * 100, 0)}%` : '—']]; },
};
