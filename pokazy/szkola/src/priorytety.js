// Co jest ważniejsze: jedna skala dla wszystkich zachowań (właściciel, 2026-12-30), w siedmiu poziomach (2026-12-31). Nowe zachowanie przerywa obecne tylko
// wtedy, gdy stoi wyżej. Rzeczy pilnej (poziomy 1–4) nie przerywa nic z tego samego poziomu, więc nikt nie waha się między dwiema pilnymi sprawami.
// Dotyczy to także potrzeb i zegara: pilna toaleta i zbliżające się zajęcia mają swoje miejsce na tej samej skali.
import { grupa } from './grupy.js';
export const PRIO = {
  // 1. ciało: tego nie przerywa nic
  choroba: 98, zatrzymany: 97, trzymany: 96,
  // 2. zagrożenie
  ucieka: 85, alarm: 83, wola: 82, zamek: 81,
  // 3. ratunek; obsługa, nauczyciele i funkcjonariusze mają służbę ponad własną ucieczką (SLUZBA)
  gasi: 79, wyprowadza: 78, ratuje: 77, pomaga: 76, obezwladnia: 75, rozdziela: 74,
  // 4. pilne
  bije: 69, zglasza: 68, zeznaje: 66, wcPilne: 64, pielegniarka: 62,
  // 5. obowiązki i umówione sprawy
  zajecia: 59, zbrodnia: 58, spotkanie: 58, dom: 57, kara: 56, czekaZeznania: 57, odetka: 55, zawiadamia: 54, donosi: 53, sprawdza: 52, dywanik: 51, naZajecia: 50, naprawa: 47, mokro: 46, praca: 45, obchod: 45, mycie: 44,
  // 6. potrzeby
  wc: 37, szatnia: 36, przebiera: 36, bufet: 34, kanapka: 33,
  // 7. czas wolny
  gapi: 28, klotnia: 25, dziekanat: 22, ksero: 22, ucz: 20, czytaj: 20, kanapa: 20, silownia: 20, radio: 20, azs: 20, dziedziniec: 20, dach: 20, gra: 20, rozmowa: 15, czekaj: 10,
};
const RATUNEK = ['gasi', 'wyprowadza', 'ratuje', 'pomaga', 'rozdziela'], SLUZBA = 14;
/** progi poziomów: od ilu punktów zaczyna się poziom i który to poziom; służba stoi nad zagrożeniem, choć to też ratunek */
const PROGI = [[95, 1, ['ciało', 'body']], [87, 3, ['służba', 'duty']], [80, 2, ['zagrożenie', 'danger']], [70, 3, ['ratunek', 'rescue']], [60, 4, ['pilne', 'urgent']], [40, 5, ['obowiązki', 'duties']], [30, 6, ['potrzeby', 'needs']], [-1, 7, ['czas wolny', 'free time']]];
const prog = (w) => PROGI.findIndex(([m]) => w >= m);
/** ważność zachowania k u osoby a; czego nie ma w tabeli, to zajęcie na wolny czas */
export const prio = (k, a = null) => k ? (Object.hasOwn(PRIO, k) ? PRIO[k] : 20) + (a && RATUNEK.includes(k) && grupa(a) !== 'student' ? SLUZBA : 0) : 0;
/** ważność tego, co osoba robi teraz; cel może mieć własną (pilna toaleta) */
export const waznosc = (a) => a.cel ? a.cel.pr ?? prio(a.cel.k, a) : 0;
/** numer i nazwa poziomu dla podanej ważności */
export const poziom = (w) => { const p = PROGI[prog(w)]; return { nr: p[1], n: p[2] }; };
/** czy osoba w ogóle może teraz zmienić zajęcie; bójkę da się przerwać, sterowania wprost (ratownicy) nie */
export const moze = (a) => !a.away && !a.dead && !(a.ko > 0) && !a.p.rag && (!a.ster || !!a.bij);
/** czy zachowanie k (albo o podanej ważności) może przerwać to, co osoba robi teraz */
export const przerwie = (a, k) => { if (!moze(a)) return false; const n = typeof k === 'number' ? k : prio(k, a), w = waznosc(a); return n > w && (w < 60 || prog(n) < prog(w)); };
