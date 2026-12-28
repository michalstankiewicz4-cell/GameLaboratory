// Glob — boczna kolumna i karta miejsca (js/start/globe/side.js): kategorie, wyszukiwarka, lista miejsc, „Ostatnio
// otwarte” i karta wybranego miejsca z wejściem do laboratorium albo sceny.
//   createSide(places, { visit(i), enter(i), orbit(), changed(), categoryName }) → { update(wybrane), filter(), reset(), list() }
import { drawer } from '../drawer.js';
import { el } from './dom.js';

const { t, CATALOG } = window.LabMenu, $ = (id) => document.getElementById(id);
const fold = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
const short = (name) => name.replace(/^Laboratorium\s/, 'Lab. ');

export function createSide(places, { visit, enter, orbit, changed, categoryName }) {
  const search = $('fSearch'), active = () => document.body.dataset.view === 'globe';
  let cat = null, list = places, at = -1;

  function filter() {
    const words = fold(search.value.trim()).split(/\s+/).filter(Boolean);
    list = places.filter((p) => (!cat || p.cats.includes(cat)) && words.every((w) => p.text.includes(w)));
    draw(); changed();
  }
  function categories() {
    return [...Object.keys(CATALOG.cats), 'scenes'].map((id) => [id, places.filter((p) => p.cats.includes(id)).length]).filter(([, n]) => n).map(([id, n]) => {
      const b = el('button', cat === id ? 'on' : ''); b.type = 'button'; b.dataset.cat = id; b.title = `${categoryName(id)}: ${n}`;
      b.append(el('span', 'dot'), categoryName(id));
      b.addEventListener('click', () => { cat = cat === id ? null : id; filter(); });
      return b;
    });
  }
  function rows() {
    if (!list.length) return [el('p', '', t('No place matches.', 'Żadne miejsce nie pasuje.'))];
    return list.map((p) => {
      const b = el('button', p.i === at ? 'on' : ''); b.type = 'button'; b.dataset.cat = p.cat;
      b.append(el('span', '', short(p.name)), el('small', '', p.place));
      b.addEventListener('click', () => visit(p.i));
      return b;
    });
  }
  function lastOpened() {
    let file = null; try { file = JSON.parse(localStorage.getItem('labsHub.recent') || '[]')[0]; } catch { /* zły zapis albo pamięć zablokowana */ }
    const p = places.find((q) => q.file === file), a = $('navLast'); a.hidden = !p; if (!p) return;
    a.querySelector('span').textContent = t('Last: ', 'Ostatnio: ') + short(p.name);
    a.onclick = (e) => { e.preventDefault(); visit(p.i); };
  }
  function draw() { $('globeCats').replaceChildren(...categories()); $('sideList').replaceChildren(...rows()); lastOpened(); }

  function card() {
    const c = $('card'); c.hidden = at < 0; if (at < 0) return;
    const p = places[at], art = el('div', 'art'), txt = el('div', 'txt'), cta = el('div', 'cta');
    c.dataset.cat = p.cat;
    if (p.img) { const img = el('img'); img.src = p.img; img.alt = ''; art.append(img); }
    else if (p.art) {
      art.style.background = `linear-gradient(135deg, ${p.art.bg[0]}, ${p.art.bg[1]})`;
      art.innerHTML = `<svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9fb4ff"/></linearGradient></defs>${p.art.svg.replace(/url\(#g\)/g, 'url(#gg)')}</svg>`;
    }
    const go = el('a', 'primary', p.scene ? t('Open the scene →', 'Otwórz scenę →') : p.blank ? t('Open the showcase ↗', 'Otwórz pokaz ↗') : t('Enter the lab →', 'Wejdź do laboratorium →')), back = el('a', '', t('To orbit', 'Na orbitę'));
    go.href = p.file; if (p.blank) { go.target = '_blank'; go.rel = 'noopener'; }
    go.addEventListener('click', (e) => { if (p.blank || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); enter(p.i); });
    back.href = '#'; back.addEventListener('click', (e) => { e.preventDefault(); orbit(); });
    cta.append(go, back);
    txt.append(el('h1', '', p.name), el('p', 'where', `${p.place} · ${p.why}`), el('p', 'lead', p.desc), cta);
    c.replaceChildren(art, txt); c.scrollTop = 0;
  }
  const touch = matchMedia('(pointer: coarse)').matches;
  function hint() {
    $('hint').textContent = at < 0
      ? t(`Drag to turn the globe. ${touch ? 'Pinching' : 'The wheel'} zooms, a marker takes you there.`, `Przeciągnij, żeby obrócić glob. ${touch ? 'Rozsunięcie palców' : 'Kółko'} przybliża, kliknięcie znacznika prowadzi na miejsce.`)
      : places[at].blank ? t('Drag to look around.', 'Przeciągnij, żeby się rozejrzeć.') : t('Drag to look around. Zoom in once more to go in.', 'Przeciągnij, żeby się rozejrzeć. Przybliż jeszcze raz, żeby wejść.');
  }

  search.addEventListener('input', () => { if (active()) filter(); });
  search.addEventListener('keydown', (e) => {
    if (!active() || e.key !== 'Enter' || !list[0]) return;
    e.stopPropagation(); search.blur(); drawer(false); visit(list[0].i);   // ten sam Enter nie otwiera od razu sceny
  });
  return {
    filter, list: () => list,
    update(i) { if (i !== at) { at = i; card(); } hint(); draw(); },
    reset() { cat = null; search.value = ''; filter(); },
  };
}
