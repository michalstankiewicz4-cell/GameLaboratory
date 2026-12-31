// Grupy i stopnie (właściciel, 2026-12-31): kto jest kim i kto wydaje polecenia. Grupa decyduje, co osoba robi w zagrożeniu, stopień — kto przejmuje zadanie,
// gdy ktoś wypadnie. Grupa zajęciowa (A–H) działa razem: ma prowadzącego, starostę i listę obecności na zbiórce.
import { A, busy } from './ludnosc.js';
const ROLE = { student: ['student', 1], doktorant: ['nauczyciel', 1], wykladowca: ['nauczyciel', 2], dziekan: ['nauczyciel', 3], portier: ['obsluga', 2], policja: ['funkcjonariusz', 1], strazak: ['funkcjonariusz', 1], medyk: ['funkcjonariusz', 1] };
export const NAZWA_GRUPY = { student: ['student', 'student'], nauczyciel: ['nauczyciel', 'teacher'], obsluga: ['obsługa', 'staff'], funkcjonariusz: ['funkcjonariusz', 'officer'] };
/** kto dowodzi w swojej służbie: starszy aspirant, dowódca zastępu */
const DOWODCY = ['pol0', 'str0'];
export const grupa = (a) => ROLE[a.role]?.[0] || 'obsluga';
/** starosta: najodważniejsza żyjąca osoba z grupy; gdy zginie albo zostanie zatrzymana, jest nim następna */
export const starosta = (gr) => A.reduce((n, a) => a.gr === gr && !a.dead && !a.jail && (!n || a.odw > n.odw) ? a : n, null);
export const stopien = (a) => a.gr ? starosta(a.gr) === a ? 2 : 1 : DOWODCY.includes(a.id) ? 2 : ROLE[a.role]?.[1] || 1;
const wolny = (a) => !busy(a) && !a.p.rag && !a.jail && !a.pol;
/** kto prowadzi grupę zajęciową, gdy nie ma przy niej wykładowcy: starosta albo następna osoba po nim, spośród tych, którzy spełniają warunek f */
export const prowadzi = (gr, f = () => true) => A.filter((a) => a.gr === gr && wolny(a) && f(a)).sort((x, y) => y.odw - x.odw)[0] || null;
/** dyżurny obsługi: portier, a gdy go nie ma, osoba z obsługi, potem nauczyciel o najwyższym stopniu */
export const dyzurny = (f = () => true) => { const L = A.filter((a) => grupa(a) !== 'student' && wolny(a) && f(a)), w = (a) => (grupa(a) === 'obsluga' ? 10 : 0) + stopien(a); return L.sort((x, y) => w(y) - w(x))[0] || null; };
