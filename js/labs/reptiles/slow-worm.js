// Padalec zwyczajny (właściciel, 2026-12-22: „jaszczurki x2 i żaba x2”): dorosły leży i pełznie.
// Dane gatunku: js/models/life/creatures/slow-worm.js, zestaw: js/models/life/herpkit.js, ruch: js/models/life/move/herp.js,
// strona: js/labs/reptiles/reptiles.js, liczby i źródła: docs/labs/reptiles/slow-worm.md.
import '../../models/life/creatures/slow-worm.js';
import { T } from '../building-materials/lang.js';

export default { id: 'slow-worm', tab: ['Padalec', 'Slow worm'], name: ['Padalec zwyczajny', 'Slow worm'],
  text: ['Dorosły padalec, Anguis fragilis — jaszczurka bez nóg, nie wąż: ma powieki i długi ogon. Wymiary i barwy pochodzą z opublikowanych danych; kształt fali jest założeniem, opisanym w laboratorium.',
    'An adult slow worm, Anguis fragilis: a legless lizard, not a snake, with eyelids and a long tail. Size and colours come from published data; the shape of the wave is an assumption, described in the lab.'],
  size: 0.75, up: 0.02, curv: { ground: 1 / 1.2, air: 0 }, defaults: { act: 'walk', walk: 0.08 },
  acts: { stand: { name: ['Leży', 'Rests'] }, walk: { name: ['Pełznie', 'Crawls'], range: [0.02, 0.3, 0.01], key: 'walk' } },
  gaits: { stand: ['leży', 'resting'], crawl: ['pełznie', 'crawling'] },
  info: (i, mm, num) => [[T('Długość tułowia z głową', 'Snout to vent'), mm(i.svl)], [T('Ogon', 'Tail'), mm(i.tail)], [T('Masa', 'Mass'), `${num(i.mass * 1000, 1)} g`]],
  live: (q, num) => [[T('Fale na sekundę', 'Waves per second'), q.v > 0.003 ? num(q.G.f, 2) : '—'], [T('Długość fali (do przodu)', 'Wavelength (forward)'), `${num(q.G.len * 1000, 0)} mm`]],
};
