// Wiewiórka pospolita (właściciel, 2026-12-22: „jakiś gryzoń proszę jeszcze”): siedzi, stoi, węszy, skacze. Dane gatunku:
// js/models/life/creatures/squirrel.js, ssak: js/models/life/mammalkit.js, ruch: js/models/life/move/rodent.js,
// strona: js/labs/rodents/rodents.js, liczby i źródła: docs/labs/rodents/squirrel.md.
import { SQUIRREL } from '../../models/life/creatures/squirrel.js';
import { T } from '../building-materials/lang.js';

export default { id: 'squirrel', tab: ['Wiewiórka', 'Squirrel'], name: ['Wiewiórka pospolita', 'Eurasian red squirrel'],
  text: ['Dorosła wiewiórka, Sciurus vulgaris. Wymiary, masa, umaszczenie i sposób biegu (skoki) pochodzą z opublikowanych danych; założenia wypisuje opis laboratorium.',
    'An adult red squirrel, Sciurus vulgaris. Measurements, mass, coat and the bounding gait come from published data; what is assumed is listed in the lab’s description.'],
  size: 0.9, up: 0.075, curv: { ground: 1 / 2.2, air: 0 }, defaults: { act: 'sit', run: 1.5, morph: 0 }, checks: { morph: [0, 1] },
  acts: { sit: { name: ['Siedzi', 'Sits'] }, stand: { name: ['Stoi', 'Stands'] }, sniff: { name: ['Węszy', 'Sniffs'] }, run: { name: ['Skacze', 'Bounds'], range: [0.3, 4, 0.05], key: 'run' } }, params: (S) => ({ morph: S.morph }),
  gaits: { sit: ['siedzi', 'sitting'], stand: ['stoi', 'standing'], bound: ['skacze', 'bounding'], sleep: ['śpi', 'asleep'] },
  extra: (S, { el, save, build }) => { const box = el('div', { className: 'seg' }); SQUIRREL.morphs.forEach((m, i) => { const b = el('button', { type: 'button', textContent: T(m.name, m.nameEn), className: i === S.morph ? 'tBtn on' : 'tBtn' }); b.onclick = () => { S.morph = i; save(); build(); }; box.append(b); }); return [el('h3', { textContent: T('Umaszczenie', 'Coat') }), box]; },
  info: (i, mm, num) => [[T('Długość bez ogona', 'Head and body'), mm(i.length)], [T('Ogon (kręgi)', 'Tail (vertebrae)'), mm(i.tail)], [T('Masa', 'Mass'), `${num(i.mass * 1000, 0)} g`], [T('Stopa tylna', 'Hind foot'), mm(i.footLen)], [T('Ucho', 'Ear'), mm(i.ear)]],
  live: (q, num) => { const mv = q.v > 0.01; return [[T('Skoki na sekundę', 'Bounds per second'), mv ? num(q.G.f, 1) : '—'], [T('Długość skoku', 'Bound length'), mv ? `${num(q.G.len * 1000, 0)} mm` : '—'], [T('Oddechy na minutę', 'Breaths per minute'), num(q.bpm, 0)]]; },
  // włos nie cieńszy niż ok. 1,5 piksela (inaczej migotanie) — skokami co √2
  onDraw: (a, px) => { a.fur.uCell.value = 0.0004 * Math.pow(2, Math.round(Math.log2(Math.max(0.0004, px * 3) / 0.0004) * 2) / 2); },
};
