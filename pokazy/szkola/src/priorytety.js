// Co jest ważniejsze: jedna skala dla wszystkich zachowań (właściciel, 2026-12-30). Nowe zachowanie przerywa obecne tylko wtedy, gdy stoi wyżej.
// Dotyczy to także potrzeb i zegara: pilna toaleta i zbliżające się zajęcia mają swoje miejsce na tej samej skali.
export const PRIO = {
  // zagrożenie i ratunek
  ucieka: 95, alarm: 92, choroba: 90, bije: 88, zamek: 85, wola: 84, ratuje: 82, zglasza: 80, pomaga: 78,
  // plany, od których się nie odchodzi
  zbrodnia: 76, spotkanie: 74, zeznaje: 72,
  // obowiązki
  wcPilne: 67, zajecia: 66, dom: 64, kara: 62, odetka: 61, zawiadamia: 59, donosi: 58, sprawdza: 56, naZajecia: 50, praca: 45, obchod: 45, mokro: 45, mycie: 44,
  // ciekawość, potrzeby i czas wolny
  gapi: 40, wc: 35, szatnia: 34, przebiera: 34, bufet: 30, klotnia: 25, dziekanat: 22, ksero: 22, rozmowa: 15, czekaj: 10,
};
/** ważność zachowania; czego nie ma w tabeli, to zajęcie na wolny czas */
export const prio = (k) => k ? Object.hasOwn(PRIO, k) ? PRIO[k] : 20 : 0;
/** czy zachowanie k może przerwać to, co osoba robi teraz */
export const przerwie = (a, k) => !a.away && !a.dead && !(a.ko > 0) && !a.p.rag && !a.ster && prio(k) > prio(a.cel?.k);
