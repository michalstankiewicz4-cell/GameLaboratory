// Wygląd telefonu gracza: obudowa, pasek stanu, ekran główny z ikonami i nagłówek aplikacji. Treść i działanie aplikacji są w telefon.js i aparat.js.
import { t } from './rdzen.js';
import { S } from './ludnosc.js';
import { data } from './obsada.js';
import { esc } from './okna.js';
export const hhmm = (s) => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`;
const svg = (d, w = 24, h = 24) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${d}</svg>`, L = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
/** aplikacje: klucz zakładki, nazwa, rysunek ikony (barwa tła: klasa a-<klucz> w styl.css) */
export const APKI = [
  ['plan', ['Plan', 'Timetable'], `<g ${L}><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 2.8v4M16 2.8v4"/></g><path fill="currentColor" d="M7 12.6h3v2.4H7zM12 12.6h5v2.4h-5zM7 16.4h5v2.2H7z"/>`],
  ['oceny', ['Dziennik', 'Grades'], `<g ${L}><path d="M5 3.5h11.5a2.5 2.5 0 0 1 2.5 2.5v14.5H7.500a2.5 2.5 0 0 1-2.5-2.500z"/><path d="M5 18a2.5 2.5 0 0 1 2.5-2.500H19"/><path d="M9 9.500l2 2 4-4.3"/></g>`],
  ['zdjecia', ['Zdjęcia', 'Photos'], `<g ${L}><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M3.5 17l5-5.5 4 4.3 2.7-2.8 5.3 5"/></g><circle cx="15.8" cy="9" r="1.7" fill="currentColor"/>`],
  ['waz', ['Wąż', 'Snake'], `<path ${L} d="M4 17.500h9a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h8.5"/><circle cx="19" cy="5.5" r="2" fill="currentColor"/>`],
  ['tel', ['Telefon', 'Phone'], `<path fill="currentColor" d="M6.6 3.200l2.8-.5 1.9 4.6-2 1.700a12 12 0 0 0 5.7 5.700l1.7-2 4.6 1.9-.5 2.800c-.3 1.7-1.7 2.9-3.4 2.800C10.6 19.8 4.2 13.4 3.8 6.6 3.7 4.9 4.9 3.5 6.6 3.200z"/>`],
  ['czat', ['Wiadomości', 'Messages'], `<path fill="currentColor" d="M12 3.500c5 0 9 3.3 9 7.500s-4 7.5-9 7.500c-1 0-2-.1-2.9-.4L4.5 20.500l1-3.900C4 15.2 3 13.2 3 11c0-4.2 4-7.5 9-7.500z"/>`],
  ['aparat', ['Aparat', 'Camera'], `<path ${L} d="M3 8.500A2.5 2.5 0 0 1 5.5 6H8l1.5-2.300h5L16 6h2.500A2.5 2.5 0 0 1 21 8.500v8.500a2.5 2.5 0 0 1-2.5 2.500h-13A2.5 2.5 0 0 1 3 17z"/><circle ${L} cx="12" cy="12.5" r="3.7"/>`],
];
const DOCK = ['tel', 'czat', 'aparat'], ikona = ([k, n, d]) => `<button class="ik" data-z="${k}"><i class="a-${k}">${svg(d)}</i><span>${esc(t(n))}</span></button>`;
const STAN = svg('<path fill="currentColor" d="M1 9h2.400v3H1zM4.6 6.800H7V12H4.600zM8.2 4.400h2.400V12H8.200zM11.8 2h2.400v10h-2.400z"/><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M19.5 5.600a7 7 0 0 1 9 0M21.7 8.300a3.6 3.6 0 0 1 4.6 0"/><rect x="33.8" y="2.8" width="16.4" height="8.4" rx="2.6" stroke-width="1.2"/></g><circle cx="24" cy="10.9" r="1.2" fill="currentColor"/><path fill="currentColor" d="M35.6 4.600h9.600v4.800h-9.600zM51.4 5.600h1.400v2.800h-1.400z"/>', 54, 14);
/** ekran w obudowie; tytul = null — ekran główny (tresc: kafelek pod zegarem), inaczej aplikacja z nagłówkiem i strzałką wstecz */
export function rama(tytul, tresc, wstecz = 'dom') {
  const ap = (k) => APKI.find((a) => a[0] === k), dom = !tytul, g = esc(hhmm(S.t));
  return `<div class="smart${dom ? ' dom' : ''}"><button class="x" aria-label="${t(['Schowaj telefon', 'Put the phone away'])}">×</button><div class="ekran"><div class="pasek"><b class="zeg">${g}</b>${STAN}</div>${dom
    ? `<div class="tapeta"><p class="duzyzeg zeg">${g}</p><p class="dzis">${esc(t(data(S.dzien)))}</p>${tresc}<div class="ikony">${APKI.filter((a) => !DOCK.includes(a[0])).map(ikona).join('')}</div><div class="dock">${DOCK.map((k) => ikona(ap(k))).join('')}</div></div>`
    : `<header><button class="wst" data-z="${wstecz}" aria-label="${t(['Wróć', 'Back'])}">${svg(`<path ${L} d="M15 5l-7 7 7 7"/>`)}</button><h2>${esc(t(tytul))}</h2></header><div class="tresc">${tresc}</div>`}<button class="kreska" data-z="dom" aria-label="${t(['Ekran główny', 'Home screen'])}"></button></div></div>`;
}
/** zegar na ekranie idzie z czasem gry */
export const zegar = (o) => o.querySelectorAll('.zeg').forEach((e) => { const g = hhmm(S.t); if (e.textContent !== g) e.textContent = g; });
