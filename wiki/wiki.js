// Wiki GameLaboratory (wiki/index.html): strona główna z kategoriami, lista kategorii (grupy, miniatury), artykuł
// (miniatura, laboratorium — przycisk otwiera je w tym miejscu, opis, dane, powiązania w obie strony), wyszukiwanie po
// nazwach i opisach EN/PL. Adres: #/ — strona główna, #/cat/<kategoria>, #/e/<id wpisu>, #/search/<tekst>.
// Dane: window.GameLabWiki (wiki/data/wiki.js, node tools/wiki/build.mjs). Język — przycisk języka na pasku menu.
const W = window.GameLabWiki || { cats: {}, groups: {}, entries: [] };
const PL = ((window.LabMenu && window.LabMenu.LANG) || 'en') === 'pl';
document.documentElement.lang = PL ? 'pl' : 'en';
const t = (en, pl) => (PL ? pl : en);
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k === 'class') e.className = v; else if (k in e) e[k] = v; else e.setAttribute(k, v); for (const k of kids) if (k != null) e.append(k); return e; };
const ROOT = '../';
const BY = new Map(W.entries.map((e) => [e.id, e]));
const nameOf = (e) => (PL ? e.namePl || e.name : e.name);
const textOf = (e) => (PL ? e.textPl || e.text : e.text) || '';
const catName = (c) => (W.cats[c] ? (PL ? W.cats[c].namePl : W.cats[c].name) : c);
const groupName = (g) => (W.groups[g] ? (PL ? W.groups[g][1] : W.groups[g][0]) : g);
const GROUPS = { skin: ['Skin', 'Skóra'], fur: ['Fur', 'Sierść'], feathers: ['Feathers', 'Pióra'], scales: ['Scales', 'Łuski'], presets: ['Ready looks', 'Gotowe wyglądy'], filters: ['Single filters', 'Pojedyncze filtry'], weather: ['Weather', 'Pogoda'], light: ['Times of day', 'Pory dnia'], space: ['Space effects', 'Efekty kosmiczne'], fire: ['Fire', 'Ogień'], water: ['Water', 'Woda'], land: ['Land', 'Ląd'], any: ['Any environment', 'Każde środowisko'], tech: ['Technologies', 'Technologie'], kits: ['Kits', 'Kity'], biomes: ['Biomes', 'Biomy'] };
const gName = (g) => (GROUPS[g] ? t(...GROUPS[g]) : groupName(g || ''));
document.title = t('Wiki | GameLaboratory', 'Wiki | GameLaboratory');
$('q').placeholder = t('Search the wiki…', 'Szukaj w wiki…'); $('q').setAttribute('aria-label', t('Search the wiki', 'Szukaj w wiki'));
$('random').title = t('A random article', 'Losowy artykuł');
$('count').textContent = t(`${W.entries.length} articles`, `${W.entries.length} artykułów`);

// miniatura (zrzut z silnika) albo ikona kategorii
function thumb(e, cls = 'th') {
  if (e.thumb) return el('img', { class: cls, src: ROOT + e.thumb, alt: '', loading: 'lazy', decoding: 'async' });
  return el('div', { class: cls + ' thIcon' }, (W.cats[e.cat] || {}).icon || '•');
}
const labLink = (e) => { const l = e.labId && BY.get(e.labId); return l ? nameOf(l) : ''; };
function card(e) {
  const a = el('a', { class: 'card', href: '#/e/' + e.id, title: textOf(e).slice(0, 180) }, thumb(e),
    el('span', { class: 'cName' }, nameOf(e)),
    el('span', { class: 'cLab' }, e.cat === 'labs' || e.cat === 'tools' ? catName(e.cat) : labLink(e) ? '🧪 ' + labLink(e) : catName(e.cat)));
  return a;
}
function nav(active) {
  $('nav').replaceChildren(
    el('a', { class: 'navItem' + (active === 'home' ? ' on' : ''), href: '#/' }, el('span', { class: 'ni' }, '⌂'), t('Wiki home', 'Strona główna wiki')),
    ...Object.entries(W.cats).filter(([, c]) => c.count).map(([k, c]) => el('a', { class: 'navItem' + (active === k ? ' on' : ''), href: '#/cat/' + k }, el('span', { class: 'ni' }, c.icon), PL ? c.namePl : c.name, el('span', { class: 'nc' }, String(c.count)))));
}

function home() {
  nav('home');
  const tech = W.entries.filter((e) => e.cat === 'tech');
  $('main').replaceChildren(
    el('header', { class: 'hero' }, el('h1', {}, t('GameLaboratory Wiki', 'Wiki GameLaboratory')),
      el('p', {}, t('Everything the engine is made of — models, materials, body surfaces, camera filters, weather, water, biomes, effects, behaviours, sounds, kits and the technologies behind them. Each article says in which lab you find it; the pictures are screenshots from the engine.',
        'Wszystko, z czego zbudowany jest silnik — modele, materiały, powierzchnie ciała, filtry kamery, pogoda, woda, biomy, efekty, zachowania, dźwięki, kity i technologie, które za nimi stoją. Każdy artykuł mówi, w którym laboratorium to znajdziesz; obrazki to zrzuty z silnika.'))),
    el('section', { class: 'catGrid' }, ...Object.entries(W.cats).filter(([, c]) => c.count).map(([k, c]) => {
      const some = W.entries.filter((e) => e.cat === k && e.thumb).slice(0, 3);
      return el('a', { class: 'catTile', href: '#/cat/' + k },
        el('div', { class: 'catThumbs' }, ...(some.length ? some.map((e) => thumb(e, 'ct')) : [el('div', { class: 'ct thIcon' }, c.icon)])),
        el('b', {}, `${c.icon} ${PL ? c.namePl : c.name}`), el('span', { class: 'nc' }, String(c.count)), el('p', {}, PL ? c.textPl : c.text));
    })),
    el('h2', {}, t('Technologies', 'Technologie')),
    el('section', { class: 'cards' }, ...tech.map(card)),
    el('p', { class: 'note' }, t(`Built from the engine on ${W.built}.`, `Zbudowane z silnika ${W.built}.`)));
}

function category(k) {
  nav(k);
  const c = W.cats[k]; if (!c) return home();
  const list = W.entries.filter((e) => e.cat === k), groups = [...new Set(list.map((e) => e.group || ''))];
  $('main').replaceChildren(
    el('header', { class: 'catHead' }, el('h1', {}, `${c.icon} ${PL ? c.namePl : c.name}`), el('p', {}, PL ? c.textPl : c.text)),
    ...groups.flatMap((g) => [groups.length > 1 ? el('h2', {}, gName(g)) : null, el('section', { class: 'cards' }, ...list.filter((e) => (e.group || '') === g).map(card))]).filter(Boolean));
}

function article(id) {
  const e = BY.get(id); if (!e) return home();
  nav(e.cat);
  const lab = e.labId && BY.get(e.labId);
  const rows = (e.data || []).map((r) => el('tr', {}, el('th', {}, PL ? r[1] : r[0]), el('td', {}, String(PL && r[3] != null ? r[3] : r[2]))));
  const rel = (e.links || []).map((l) => BY.get(l) || (l.startsWith('cat/') ? { id: l, cat: l.slice(4), name: catName(l.slice(4)), namePl: catName(l.slice(4)), isCat: true } : null)).filter(Boolean);
  const back = (e.back || []).map((l) => BY.get(l)).filter(Boolean);
  const open = e.lab ? el('a', { class: 'openLab', href: ROOT + e.lab }, e.cat === 'labs' || e.cat === 'tools' ? t('Open', 'Otwórz') + ' ↗' : t('Open in the lab', 'Otwórz w laboratorium') + ' ↗') : null;
  $('main').replaceChildren(el('article', { class: 'art' },
    el('div', { class: 'crumbs' }, el('a', { href: '#/' }, t('Wiki', 'Wiki')), ' › ', el('a', { href: '#/cat/' + e.cat }, catName(e.cat)), e.group && e.cat !== 'tech' ? ` › ${gName(e.group)}` : ''),
    el('div', { class: 'artTop' }, thumb(e, 'big'),
      el('div', { class: 'artHead' }, el('h1', {}, nameOf(e)), e.latin ? el('p', { class: 'latin' }, e.latin) : null,
        lab && lab.id !== e.id ? el('p', { class: 'where' }, t('In the lab: ', 'W laboratorium: '), el('a', { href: '#/e/' + lab.id }, nameOf(lab))) : null,
        e.kit ? el('p', { class: 'where' }, 'Kit: ', ...(String(e.kit).match(/\b[A-Z][A-Za-z]*Kit\b/g) || [e.kit]).flatMap((k, i) => { const k2 = BY.get('kit/' + k.toLowerCase()); return [i ? ', ' : '', k2 ? el('a', { href: '#/e/' + k2.id }, k) : k]; })) : null,
        open)),
    el('p', { class: 'lead' }, textOf(e)),
    rows.length ? el('table', { class: 'data' }, el('tbody', {}, ...rows)) : null,
    e.doc ? el('p', { class: 'note' }, t('Documentation: ', 'Dokumentacja: '), el('a', { href: 'https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/main/' + e.doc, target: '_blank', rel: 'noopener' }, e.doc)) : null,
    rel.length ? el('h2', {}, t('Related', 'Powiązane')) : null,
    rel.length ? el('section', { class: 'cards small' }, ...rel.map((r) => (r.isCat ? el('a', { class: 'card', href: '#/cat/' + r.cat }, el('div', { class: 'th thIcon' }, (W.cats[r.cat] || {}).icon || '•'), el('span', { class: 'cName' }, catName(r.cat)), el('span', { class: 'cLab' }, t('category', 'kategoria'))) : card(r)))) : null,
    back.length ? el('h2', {}, e.cat === 'labs' ? t('In this lab', 'W tym laboratorium') : t('Linked from', 'Odnośniki tutaj')) : null,
    back.length ? el('section', { class: 'cards small' }, ...back.slice(0, 120).map(card)) : null));
  window.scrollTo(0, 0);
}

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');
function search(q) {
  nav('');
  const words = norm(q).split(/\s+/).filter(Boolean);
  const score = (e) => { const n = norm(e.name + ' ' + e.namePl), x = norm(e.text + ' ' + e.textPl + ' ' + e.id + ' ' + (e.latin || '')); let s = 0; for (const w of words) { if (n.includes(w)) s += 3; else if (x.includes(w)) s += 1; else return 0; } return s; };
  const hits = W.entries.map((e) => [score(e), e]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).map(([, e]) => e);
  $('main').replaceChildren(el('header', { class: 'catHead' }, el('h1', {}, t(`Search: ${q}`, `Szukaj: ${q}`)), el('p', {}, t(`${hits.length} found`, `Znaleziono: ${hits.length}`))),
    el('section', { class: 'cards' }, ...hits.slice(0, 200).map(card)));
}

function route() {
  let h; try { h = decodeURIComponent(location.hash.replace(/^#\/?/, '')); } catch { h = ''; }   // zły zapis „%” w adresie — strona główna
  if (h.startsWith('cat/')) category(h.slice(4));
  else if (h.startsWith('e/')) article(h.slice(2));
  else if (h.startsWith('search/')) { $('q').value = h.slice(7); search(h.slice(7)); }
  else home();
}
let qt = 0;
$('q').addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(() => { const v = $('q').value.trim(); location.hash = v ? '#/search/' + encodeURIComponent(v) : '#/'; }, 250); });
$('random').onclick = () => { const e = W.entries[Math.floor(Math.random() * W.entries.length)]; location.hash = '#/e/' + e.id; };
addEventListener('hashchange', route);
route();
