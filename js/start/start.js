// Strona startowa (index.html): język i tytuł strony oraz przełącznik „Glob” / „UI” w bocznej kolumnie (właściciel,
// 2026-12-23). Glob — ./globe/globe.js: laboratoria, pokazy i sceny jako modele na planecie; UI — ./tiles.js: kafelki.
// Widok wczytuje się dopiero przy pierwszym włączeniu, a ukryty glob nie rysuje. Nowa wizyta zaczyna się od globu; w tej
// samej karcie po powrocie z laboratorium zostaje wybrany widok. Bez WebGL zostają kafelki. Opis: docs/guides/start-page.md.
import './drawer.js';

const { LANG, t } = window.LabMenu, PL = LANG === 'pl', $ = (id) => document.getElementById(id);
const KEY = 'labsHub.view', VIEWS = { globe: './globe/globe.js', ui: './tiles.js' }, loaded = {};
const search = $('fSearch'), seg = $('viewSeg');

// język wybrany w adresie (?lang=pl / ?lang=en) to dla wyszukiwarek osobna strona
const q = new URLSearchParams(location.search).get('lang'), canonical = document.querySelector('link[rel="canonical"]');
if (canonical && (q === 'pl' || q === 'en')) canonical.href = canonical.href.split('?')[0] + '?lang=' + q;
if (PL) {
  document.querySelectorAll('[data-pl]').forEach((e) => { e.textContent = e.dataset.pl; });
  document.title = 'GameLaboratory — silnik dla AI do modeli 3D, światów i gier w przeglądarce';
  const meta = (sel, v) => { const m = document.querySelector(sel); if (m) m.setAttribute('content', v); };
  const D = "GameLaboratory — silnik dla AI w przeglądarce: laboratoria, w których AI buduje, kształtuje i testuje modele 3D, światy i gry w JavaScripcie i Three.js. Statki, planety, pojazdy, pociąg z prawdziwą fizyką koło–szyna, woda, ląd, życie, pixel art i doktor modeli.", T = "GameLaboratory — silnik dla AI do modeli 3D, światów i gier";
  meta('meta[name="description"]', D); meta('meta[property="og:description"]', D); meta('meta[name="twitter:description"]', D);
  meta('meta[property="og:title"]', T); meta('meta[name="twitter:title"]', T); meta('meta[property="og:locale"]', "pl_PL");
}
search.setAttribute('aria-label', t('Search', 'Szukaj'));

const saved = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
const keep = (v) => { try { sessionStorage.setItem(KEY, v); } catch { /* pamięć zablokowana: wybór do odświeżenia strony */ } };

export async function setView(v, remember = true) {
  document.body.dataset.view = v;
  for (const b of seg.children) { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
  search.placeholder = v === 'ui' ? t('Search labs, tools, scenes…', 'Szukaj laboratoriów, narzędzi, scen…') : t('Search labs and scenes…', 'Szukaj laboratoriów i scen…');
  if (remember) {
    keep(v);
    if (v === 'ui' && location.hash) history.replaceState(null, '', location.pathname + location.search);
  }
  loaded[v] ||= import(VIEWS[v]).catch((e) => { delete loaded[v]; throw e; });   // nieudany widok: następny wybór próbuje od nowa
  try {
    const view = await loaded[v];
    if (document.body.dataset.view === v) view.show();
  } catch (e) {
    if (v !== 'globe') throw e;
    if (document.body.dataset.view !== v) return;   // gracz jest już przy kafelkach: spóźniony błąd niczego nie przełącza
    // bez karty graficznej nie ma globu: kafelki działają zawsze; przycisk zostaje — po przejściowym błędzie można spróbować znowu
    if (window.LabLog) window.LabLog.add('warn', t(`The globe did not start (${e.message}); showing the tiles`, `Glob nie ruszył (${e.message}); zostają kafelki`));
    setView('ui', false);
  }
}

for (const b of seg.children) b.addEventListener('click', () => { scrollTo(0, 0); setView(b.dataset.v); });
for (const a of document.querySelectorAll('[data-view-to]')) a.addEventListener('click', (e) => { e.preventDefault(); scrollTo(0, 0); setView(a.dataset.viewTo); });

// adres miejsca (#labs/water.html, #editor/index.html?scene=harbour) otwiera glob niezależnie od zapamiętanego widoku
const place = /^#(labs|editor|pokazy|kraina-wulkanu)\//.test(location.hash), last = saved();
setView(!place && Object.hasOwn(VIEWS, last || '') ? last : 'globe', false);
