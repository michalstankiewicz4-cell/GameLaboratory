# Strona startowa: glob i kafelki

`index.html` ma dwa widoki, przełączane na górze bocznej kolumny (właściciel, 2026-12-23; pierwowzór: Tornado.io):

- **Glob** — prawdziwa Ziemia, a na niej każde laboratorium i każda gotowa scena w swoim miejscu. Od niego zaczyna się nowa wizyta.
- **UI** — kafelki: szybki dostęp, sceny, laboratoria z filtrem, pokazy, narzędzia.

W tej samej karcie przeglądarki zostaje wybrany widok (`sessionStorage`, `labsHub.view`), więc po powrocie z laboratorium otwartego z kafelka
wracają kafelki. Widok wczytuje się dopiero przy pierwszym włączeniu, a ukryty glob nie rysuje. Gdy przeglądarka nie ma WebGL, zostają kafelki.

## Pliki

| Plik | Co robi |
|---|---|
| `js/start/start.js` | wejście: język i opis strony, przełącznik widoków |
| `js/start/drawer.js` | boczna kolumna wysuwana na wąskim ekranie |
| `js/start/tiles.js` | widok „UI” |
| `js/start/globe/globe.js` | widok „Glob”: łączy części, światło, sterowanie, pętla, `GlobeApi` |
| `js/start/globe/places.js` | **dane:** gdzie co stoi, dlaczego tam i co tam widać |
| `js/start/globe/sight.js` | buduje widok miejsca z prefabrykatów silnika (`js/scene/prefabs.js`) |
| `js/start/globe/camera.js`, `marks.js`, `side.js`, `frame.js`, `dom.js` | kamera i przeloty, znaczniki, kolumna i karta, strona w ramce, pomocnik elementów strony |
| `js/envs/space/earth/earth-sky.js`, `site.js` | shader Ziemi i nieba; przeliczenia szerokości i długości |
| `assets/earth/` | zdjęcia Ziemi: barwy; wysokość, odległość od brzegu i światła miast |
| `ui/pages/start.css`, `ui/pages/globe.css` | wygląd |

## Trzy stopnie wczytywania

1. **Orbita:** sam glob i znaczniki (zdjęcia Ziemi, ok. 1,6 MB). Żadne laboratorium się nie wczytuje.
2. **Podejście:** modele tego jednego miejsca. Poprzednie są zwalniane.
3. **Wejście:** strona laboratorium albo edytora w ramce na całym oknie. Po powrocie ramka znika razem z pamięcią, a glob pod otwartą stroną nie rysuje.

Z laboratorium wraca domek, logo albo „wstecz” przeglądarki (`window.GlobeHome`, używają go `ui/shell/nav.js` i `ui/shell/menubar.js`).
Adres `index.html#labs/water.html` prowadzi na miejsce, `…/open` od razu do środka.

## Nowe miejsce

Wpis w `PLACES` (`js/start/globe/places.js`) pod plikiem z katalogu; dla sceny edytora `editor/index.html?scene=<id>`:

```js
'labs/vehicles-land.html': [52.30, 20.99, 'Żerań, Warsaw, Poland', 'Warszawa, Żerań', 'the Polonez was built here', 'tu powstawał Polonez',
  { d: 8.5, up: 0.7, soil: 'asphalt', items: [['road/polonez', 0, 0, 40]], scatter: [] }],
```

Miejsce ma mieć powód. Widok to dane: `d` — odległość kamery, `up` — wysokość, na którą patrzy, `soil` — grunt, `items` — modele silnika z położeniem,
obrotem i skalą, `scatter` — rośliny i skały wokół (drzewa nie stają między kamerą a środkiem), `fire` — ogień. Nie powstają tu osobne modele:
czego nie ma w `js/scene/prefabs.js`, tego nie ma na globie.

Pokaz (`blank` w katalogu: `pokazy/`, `kraina-wulkanu/`) otwiera się w nowym oknie, tylko przyciskiem albo Enterem: samo przybliżanie go nie otwiera,
bo przeglądarka zablokowałaby okno. Kategorie dodatkowe (`also` w katalogu) działają w filtrach obu widoków.

**Rzeczy do decyzji** (właściciel): laboratorium albo scena bez wpisu trafia na kosmodrom Wostocznyj w Rosji, do pierścienia wokół niego
(`PARKING`). Stoi tam teraz kosmos: pojazdy kosmiczne, ciała niebieskie, układy, skala, moduły bazy i efekty. Nowe laboratorium z katalogu
pojawia się tam samo, więc nigdy nie znika z globu.

## Obsługa

Z orbity Ziemia zajmuje okno prawie na całą wysokość, z marginesem ok. 1 cm od dołu okna i od paska wyszukiwania (`MARGIN`, `TOP` w `globe.js`,
liczone przy każdej zmianie okna). Nazwa, która wyszłaby za prawą krawędź, staje po lewej stronie znacznika. Na telefonie wyszukiwarka to sama
lupa: dotknięcie rozwija ją na szerokość paska.
Przeciąganie obraca glob, a na miejscu pozwala się rozejrzeć. Kółko albo dwa palce przybliżają; blisko znacznika samo przybliżanie prowadzi na
miejsce, a na miejscu jeszcze bliżej otwiera laboratorium. Enter — wejście, Esc — orbita. Wyszukiwarka obejmuje nazwy, opisy, frazy i miejsca.
Bliskie sobie miejsca łączą się w znacznik z liczbą. Znaczniki są zwykłymi przyciskami, więc działają z klawiatury.

## Dla AI: `GlobeApi`

`places()` (z polem `toDecide`), `visit('water')`, `enter()`, `leave()`, `orbit()`, `state()`, `frame(sekundy)` — klatka od razu, `pause(true)`.
Nazwa miejsca to plik z katalogu, sama nazwa laboratorium albo id sceny; nieznana daje błąd z opisem.

## Ograniczenia

- Laboratorium otwiera się na miejscu, ale nie działa wprost na terenie globu.
- Grunt przy miejscu to krążek na kuli ze zdjęcia satelitarnego (piksel ok. 10 km), bez prawdziwej rzeźby terenu.
- Słońce zawsze świeci na stronę, na którą patrzysz; nie pokazuje pory dnia.

Zdjęcia Ziemi: NASA Blue Marble i Black Marble, linie brzegowe Natural Earth (domena publiczna). Zbudowane skryptem poligonu
(Tornado.io, `tools/earth/build-earth.py`).
