/* ===== język: polski i angielski =====
   W kodzie są teksty polskie, a tutaj ich tłumaczenia; następny język to kolejny słownik. Zdanie, które zaczyna się od
   liczby, ma w słowniku „#” w jej miejscu. Język bierze się z przeglądarki, a wybór przyciskiem PL / EN zostaje zapisany. */
const KLUCZ = 'gameLab.pokazy.mikroskop.jezyk', EN = {
  'Pod mikroskopem': 'Under the Microscope', 'Żywe komórki na cały ekran: dzielą się i budują sześć tkanek.': 'Living cells across the whole screen: they divide and build six tissues.',
  'Animacja: żywe komórki pod mikroskopem dzielą się i tworzą tkanki': 'Animation: living cells under a microscope divide and form tissues',
  'Ustawiam ostrość': 'Focusing', 'Tkanka': 'Tissue', 'Obrazowanie': 'Imaging', 'Jakość': 'Quality', 'Język': 'Language',
  'Film': 'Film', 'Obraz: auto': 'Imaging: auto', 'Fluorescencja': 'Fluorescence', 'Zrób ranę': 'Make a wound', 'Tempo': 'Speed', 'Pauza': 'Pause', 'Wznów': 'Resume', 'Podpisy': 'Labels',
  'Jakość: Auto': 'Quality: Auto', 'Jakość: Wysoka': 'Quality: High', 'Jakość: Ultra': 'Quality: Ultra', 'Pełny ekran': 'Full screen', 'Komórki': 'Cells', 'podziały': 'divisions',
  'Nie udało się uruchomić mikroskopu': 'The microscope could not start', 'ta przeglądarka nie obsługuje WebGL 2': 'this browser does not support WebGL 2', 'karta graficzna nie obsługuje buforów zmiennoprzecinkowych': 'the graphics card does not support floating-point buffers',
  'Karta graficzna przerwała rysowanie. Odśwież stronę.': 'The graphics card stopped drawing. Reload the page.',
  // tkanki
  'Zarodek': 'Embryo', 'Nabłonek': 'Epithelium', 'Mięsień': 'Muscle', 'Tkanka nerwowa': 'Nervous tissue', 'Chrząstka': 'Cartilage', 'Tkanka tłuszczowa': 'Fat tissue',
  // podział
  'Profaza': 'Prophase', 'chromatyna zwija się w chromosomy': 'chromatin coils up into chromosomes', 'Prometafaza': 'Prometaphase', 'otoczka jądra znika, wrzeciono chwyta chromosomy': 'the nuclear envelope disappears and the spindle catches the chromosomes',
  'Metafaza': 'Metaphase', 'chromosomy stoją w płaszczyźnie równikowej': 'the chromosomes line up along the cell’s equator', 'Anafaza': 'Anaphase', 'chromatydy jadą do biegunów': 'the chromatids travel to the poles',
  'Telofaza': 'Telophase', 'powstają dwa jądra': 'two nuclei form', 'Cytokineza': 'Cytokinesis', 'komórka przewęża się i rozdziela': 'the cell pinches in and splits',
  // zarodek
  'Zygota': 'Zygote', 'Jedna zapłodniona komórka w przejrzystej osłonce': 'One fertilised cell inside a clear shell', 'Bruzdkowanie': 'Cleavage', '# komórki: dzielą się bez wzrostu, więc są coraz mniejsze': '# cells: they divide without growing, so they get smaller and smaller',
  'Morula': 'Morula', '# komórek przylega coraz ciaśniej': '# cells press together more and more tightly', 'Blastocysta': 'Blastocyst', 'Zewnętrzne komórki tworzą trofoblast (przyszłe łożysko), skupione wewnątrz dadzą całe ciało': 'The outer cells form the trophoblast (the future placenta); the cluster inside will become the whole body',
  // nabłonek
  'Pojedyncze komórki': 'Single cells', 'Osiadają, pełzną i dzielą się': 'They settle, crawl and divide', 'Wyspy rosną i zlewają się': 'Islands grow and merge', 'Komórki łączą się ścisłymi złączami': 'The cells join with tight junctions',
  'Szczelny nabłonek': 'Sealed epithelium', 'Stłoczone komórki prawie przestają się dzielić: to hamowanie kontaktowe': 'Crowded cells almost stop dividing: this is contact inhibition',
  // mięsień
  'Mioblasty': 'Myoblasts', 'Wrzecionowate komórki macierzyste mięśnia mnożą się': 'Spindle-shaped muscle stem cells multiply', 'Włókna kurczą się': 'The fibres contract', 'Prążki to sarkomery: skracają się wszystkie naraz': 'The stripes are sarcomeres: they all shorten at once',
  'Fuzja': 'Fusion', 'Mioblasty zlewają się w długie włókna z wieloma jądrami': 'Myoblasts fuse into long fibres with many nuclei', 'Ustawianie się': 'Lining up', 'Komórki przestają się dzielić i układają w jednym kierunku': 'The cells stop dividing and line up in one direction',
  // tkanka nerwowa
  'Komórki macierzyste': 'Stem cells', 'Dzielą się, zanim wybiorą swój los': 'They divide before they choose their fate', 'Sieć działa': 'The network is working', '# połączeń: błysk to impuls biegnący aksonem do następnej komórki': '# connections: a flash is an impulse running along an axon to the next cell',
  'Różnicowanie': 'Differentiation', 'Neurony wysuwają aksony w stronę sąsiadów, astrocyty tworzą gwiazdy': 'Neurons send axons towards their neighbours, astrocytes form stars',
  // chrząstka
  'Chondroblasty': 'Chondroblasts', 'Każda komórka otacza się wydzieloną przez siebie macierzą': 'Each cell surrounds itself with the matrix it secretes', 'Grupy izogeniczne': 'Isogenous groups', 'Komórki dzielą się uwięzione w macierzy, więc potomne zostają razem': 'The cells divide while trapped in the matrix, so the daughters stay together',
  'Chrząstka szklista': 'Hyaline cartilage', 'Macierz rozsuwa komórki. Nie ma tu naczyń krwionośnych': 'The matrix pushes the cells apart. There are no blood vessels here',
  // tkanka tłuszczowa
  'Preadipocyty': 'Preadipocytes', 'Wydłużone komórki mnożą się, jeszcze bez tłuszczu': 'Elongated cells multiply, still without fat', 'Krople tłuszczu': 'Fat droplets', 'Komórki zaokrąglają się i zbierają drobne krople': 'The cells round up and collect small droplets',
  'Dojrzałe adipocyty': 'Mature adipocytes', 'Krople zlały się w jedną, a jądro zostało zepchnięte pod błonę': 'The droplets have merged into one, and the nucleus has been pushed against the membrane',
  // podpisy komórek
  'Komórka nabłonka': 'Epithelial cell', 'szczelnie styka się z sąsiadkami': 'sits tightly against its neighbours', 'Mioblast': 'Myoblast', 'komórka, z której powstaje włókno mięśnia': 'a cell that becomes part of a muscle fibre',
  'Neuron': 'Neuron', 'cienki akson niesie impuls, krótsze dendryty go odbierają': 'the thin axon carries the impulse, the shorter dendrites receive it', 'Astrocyt': 'Astrocyte', 'odżywia i podtrzymuje neurony': 'feeds and supports neurons',
  'Chondrocyt': 'Chondrocyte', 'wydziela macierz, w której mieszka': 'secretes the matrix it lives in', 'Preadipocyt': 'Preadipocyte', 'jeszcze bez zapasu tłuszczu': 'no store of fat yet', 'Blastomer': 'Blastomere', 'może jeszcze dać każdą komórkę ciała': 'can still become any cell of the body',
  'Komórka węzła zarodkowego': 'Inner cell mass cell', 'z tej grupy powstanie ciało': 'this group will become the body', 'Trofoblast': 'Trophoblast', 'zbuduje łożysko': 'will build the placenta', 'Nerwowa komórka macierzysta': 'Neural stem cell', 'może zostać neuronem albo astrocytem': 'can become a neuron or an astrocyte',
  'Apoptoza': 'Apoptosis', 'komórka obumiera i ustępuje miejsca': 'the cell dies and makes room', 'Ciałko kierunkowe': 'Polar body', 'pozostałość po dojrzewaniu komórki jajowej': 'left over from the maturing of the egg cell',
  'Włókno mięśnia': 'Muscle fibre', '# jądra w jednej wspólnej komórce': '# nuclei in one shared cell', '# jąder w jednej wspólnej komórce': '# nuclei in one shared cell', 'Adipocyt': 'Adipocyte', 'prawie całą komórkę zajmuje kropla tłuszczu': 'a droplet of fat fills almost the whole cell',
};
let LANG = (() => { let l = null; try { l = localStorage.getItem(KLUCZ); } catch { /* zapis niedostępny */ } return l === 'pl' || l === 'en' ? l : /^pl/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '') ? 'pl' : 'en'; })();
export const lang = () => LANG;
/** polski tekst → tekst w wybranym języku (bez tłumaczenia zostaje polski) */
export const T = (s) => { if (LANG !== 'en') return s; if (Object.hasOwn(EN, s)) return EN[s]; const n = /^\d+/.exec(s), k = n && '#' + s.slice(n[0].length); return k && Object.hasOwn(EN, k) ? n[0] + EN[k].slice(1) : s; };
/** wybór języka przyciskiem: zapisany w przeglądarce */
export function setLang(l) { LANG = l === 'en' ? 'en' : 'pl'; try { localStorage.setItem(KLUCZ, LANG); } catch { /* zapis niedostępny */ } strona(); }
/** stałe napisy strony (data-pl — treść, data-pl-aria — opis dla czytnika ekranu), tytuł i opis */
export function strona() {
  document.documentElement.lang = LANG; document.title = T('Pod mikroskopem'); document.querySelector('meta[name="description"]').content = T('Żywe komórki na cały ekran: dzielą się i budują sześć tkanek.');
  for (const e of document.querySelectorAll('[data-pl]')) e.textContent = T(e.dataset.pl);
  for (const e of document.querySelectorAll('[data-pl-aria]')) e.setAttribute('aria-label', T(e.dataset.plAria));
  for (const b of document.querySelectorAll('#jez button')) b.setAttribute('aria-pressed', b.dataset.l === LANG);
}
strona();
