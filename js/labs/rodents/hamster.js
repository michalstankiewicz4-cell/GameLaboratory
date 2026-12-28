// Chomik syryjski (właściciel, 2026-12-22: „zrób proszę chomika z researchu, ale bez dorastania”): dorosły osobnik śpi, stoi,
// węszy, idzie i biegnie. Dane gatunku: js/models/life/creatures/hamster.js, ruch: js/models/life/move/rodent.js,
// strona: js/labs/rodents/rodents.js, liczby i źródła: docs/labs/rodents/hamster.md.
import { HamsterKit } from '../../models/life/creatures/hamster.js';
import { T } from '../building-materials/lang.js';

const SPEED = [0.03, 0.83, 0.01];   // m/s; chód albo kłus wynika z prędkości
export default { id: 'hamster', tab: ['Chomik', 'Hamster'], name: ['Chomik syryjski', 'Syrian hamster'],
  text: ['Dorosły chomik złocisty, Mesocricetus auratus. Wielkość, umaszczenie, oddech i chód pochodzą z opublikowanych pomiarów; założenia wypisuje opis laboratorium.',
    'An adult golden hamster, Mesocricetus auratus. Size, coat colours, breathing and gait come from published measurements; what is assumed is listed in the lab’s description.'],
  size: 0.49, up: 0.06, curv: { ground: 1 / 0.45, air: 0 }, defaults: { act: 'sniff', walk: 0.12, run: 0.6, morph: 1, hair: 0.01, shells: 24 },
  checks: { morph: [0, 1], hair: (v) => v >= 0.006 && v <= 0.014, shells: (v) => Number.isInteger(v) && v >= 8 && v <= 40 },
  acts: { sleep: { name: ['Śpi', 'Sleeps'] }, stand: { name: ['Stoi', 'Stands'] }, sniff: { name: ['Węszy', 'Sniffs'] }, walk: { name: ['Idzie', 'Walks'], range: SPEED, key: 'walk' }, run: { name: ['Biegnie', 'Runs'], range: SPEED, key: 'run' } }, params: (S) => ({ morph: S.morph, hair: S.hair, shells: S.shells }),
  gaits: { sleep: ['śpi', 'asleep'], stand: ['stoi', 'standing'], walk: ['chód', 'walk'], trot: ['kłus', 'trot'] },
  extra: (S, { el, num, save, build }) => {
    const kinds = el('div', { className: 'kinds' });
    HamsterKit.MORPHS.forEach((m, i) => { const b = el('button', { type: 'button', textContent: T(m.name, m.nameEn), className: i === S.morph ? 'tBtn on' : 'tBtn' }); b.onclick = () => { S.morph = i; save(); build(); }; kinds.append(b); });
    const range = (name, min, max, step, v, fmt, on) => { const i = el('input', { type: 'range', min, max, step, value: v }), o = el('output', { textContent: fmt(v) }); i.oninput = () => { o.textContent = fmt(+i.value); }; i.onchange = () => { on(+i.value); save(); build(); }; return el('div', { className: 'row' }, el('span', { textContent: name }), i, o); };
    return [el('h3', { textContent: T('Umaszczenie', 'Coat') }), kinds, range(T('Długość włosa', 'Hair length'), 6, 14, 0.5, S.hair * 1000, (v) => `${num(v, 1)} mm`, (v) => { S.hair = v / 1000; }), range(T('Warstwy sierści', 'Fur layers'), 8, 40, 1, S.shells, String, (v) => { S.shells = v; })];
  },
  info: (i, mm, num) => [[T('Długość z ogonem', 'Length with tail'), mm(i.length)], [T('Masa', 'Mass'), `${num(i.mass * 1000, 0)} g`], [T('Stopa tylna', 'Hind foot'), mm(i.footLen, 1)], [T('Ucho', 'Ear'), mm(i.ear, 1)]],
  live: (q, num) => { const mv = q.v > 0.004; return [[T('Kroki na sekundę', 'Strides per second'), mv ? num(q.G.f, 1) : '—'], [T('Długość kroku', 'Stride length'), mv ? `${num(q.G.len * 1000, 0)} mm` : '—'], [T('Oddechy na minutę', 'Breaths per minute'), num(q.bpm, 0)]]; },
  // włos nie cieńszy niż ok. 1,3 piksela (inaczej migotanie) — skokami co √2, żeby wzór nie pływał przy małych ruchach
  onDraw: (a, px) => { a.fur.uCell.value = 0.00033 * Math.pow(2, Math.round(Math.log2(Math.max(0.00033, px * 3) / 0.00033) * 2) / 2); },
};
