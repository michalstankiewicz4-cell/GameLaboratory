// Glob — otwarte laboratorium albo scena (js/start/globe/frame.js): strona w ramce na całym oknie. Wczytuje się dopiero
// po wejściu, a po powrocie znika razem z pamięcią. Powrót: „wstecz” przeglądarki, domek i logo laboratorium
// (window.GlobeHome — ui/shell/nav.js, ui/shell/menubar.js). Adres: #<plik>/open.
//   createFrame(places, { opened(i), closed() }) → { enter(i, zapis w historii), leave(), open() → numer albo -1, parse() }
import { el } from './dom.js';

const { LANG } = window.LabMenu, FADE = 460;

export function createFrame(places, { opened, closed }) {
  const box = document.getElementById('sceneBox'), title = document.title;
  let open = -1, timer = 0;
  const url = (file) => file + (file.includes('?') ? '&' : '?') + 'lang=' + LANG;

  function enter(i, push = true) {
    if (open >= 0 && (push || open === i)) return;   // inne miejsce z historii przeglądarki zastępuje otwartą ramkę
    if (places[i].blank) { if (push) window.open(url(places[i].file), '_blank', 'noopener'); return; }   // pokaz: osobny projekt bez domku, w nowym oknie
    const p = places[i], f = el('iframe'); open = i; clearTimeout(timer);
    f.title = p.name; f.allow = 'fullscreen; autoplay'; f.src = url(p.file);
    f.addEventListener('load', () => { try { f.contentWindow.focus(); } catch { /* inna strona w ramce */ } });
    box.replaceChildren(f); box.hidden = false; void box.offsetWidth; box.classList.add('on');
    document.body.classList.add('sceneOpen'); document.title = `${p.name} · GameLaboratory`;
    if (push) history.pushState({ place: i }, '', '#' + p.file + '/open');
    opened(i);
  }
  function leave() {
    if (open < 0) return;
    open = -1; box.classList.remove('on'); document.body.classList.remove('sceneOpen'); document.title = title;
    timer = setTimeout(() => { box.replaceChildren(); box.hidden = true; }, FADE);
    closed();
  }
  /** miejsce z adresu: { i, open } albo null */
  function parse() {
    let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch { return null; }   // zły zapis „%” w adresie
    const i = places.findIndex((p) => h === p.file || h === p.file + '/open');
    return i < 0 ? null : { i, open: h.endsWith('/open') };
  }
  window.GlobeHome = () => {
    if (open < 0) return;
    if (history.state && history.state.place !== undefined) history.back();
    else { history.replaceState(null, '', '#' + places[open].file); leave(); }
  };
  addEventListener('popstate', () => { const h = parse(); if (h && h.open) enter(h.i, false); else leave(); });
  return { enter, leave, parse, open: () => open };
}
