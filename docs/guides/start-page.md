# Strona startowa: glob i kafelki

`index.html` ma dwa widoki, przełączane na górze bocznej kolumny (właściciel, 2026-12-23; pierwowzór: Tornado.io):

- **Glob** — gładka, niebieska planeta, a na niej każde laboratorium, pokaz i gotowa scena jako model 3D (właściciel, 2026-12-30: „glob też niebieski
  taki jak na poligonie, ale labsy i inne rzeczy nasze”). Od niego zaczyna się nowa wizyta. Do 0.222 była to prawdziwa Ziemia ze zdjęć.
- **UI** — kafelki: szybki dostęp, sceny, laboratoria z filtrem, pokazy, narzędzia.

W tej samej karcie przeglądarki zostaje wybrany widok (`sessionStorage`, `labsHub.view`), więc po powrocie z laboratorium otwartego z kafelka
wracają kafelki. Widok wczytuje się dopiero przy pierwszym włączeniu, a ukryty glob nie rysuje. Gdy przeglądarka nie ma WebGL, zostają kafelki.

## Pliki

| Plik | Co robi |
|---|---|
| `js/start/start.js` | wejście: język i opis strony, przełącznik widoków |
| `js/start/drawer.js` | boczna kolumna wysuwana na wąskim ekranie |
| `js/start/tiles.js` | widok „UI” |
| `js/start/globe/globe.js` | widok „Glob”: łączy części, sterowanie, pętla, `GlobeApi` |
| `js/start/globe/planet.js` | kula, światło, linie, wczytywanie i pokazywanie modeli |
| `js/start/globe/places.js` | **dane:** co gdzie stoi i jaki ma model |
| `js/start/globe/models/` | modele, po jednym pliku na rodzaj |
| `js/start/globe/camera.js`, `marks.js`, `side.js`, `frame.js`, `dom.js` | kamera i przeloty, nazwy, kolumna i karta, strona w ramce, pomocnik elementów strony |
| `js/envs/space/earth/earth-sky.js`, `site.js` | shader kuli i powietrza (`plain` — jedna barwa bez lądów); przeliczenia szerokości i długości |
| `assets/globe/` | modele wypieczone z silnika i dwa obrazki |
| `tools/globe/` | wypiekanie modeli i rozmieszczanie: [`../tools/globe.md`](../tools/globe.md) |
| `ui/pages/start.css`, `ui/pages/globe.css` | wygląd |

## Modele to element strony, nie laboratoriów

Właściciel, 2026-12-30: „niech nowe modele nie będą w naszych labsach, to tylko element UI”. Dlatego modele planety są tylko w `js/start/globe/models/`
i `assets/globe/`. Nie są prefabrykatami, nie ma ich w edytorze sceny, w laboratoriach ani w doktorze modeli. W drugą stronę wolno: model planety może
wziąć geometrię z silnika (np. kostki, talię, atom, zęby kół).

- **Wypieczone** (`baked.js`): prawdziwy model silnika uproszczony do kilkunastu–kilkudziesięciu tysięcy trójkątów, z barwami w wierzchołkach. `group.js` stawia kilka
  takich modeli na jednym kawałku gruntu: laboratoria ptaków, gryzoni, gadów i żab są jednym miejscem, tak jak są jedną stroną.
- **Składane na stronie**: osobny plik w `models/`. Wspólne klocki: `parts.js` (wiele brył w jednej siatce), `ground.js` (kawałek gruntu). Jeden plik może mieć
  odmiany (`kind`), np. `sound.js`: muzyka, efekty, mowa. Wymyślony model ma to napisane w nagłówku.

Każdy plik eksportuje `build({ R, …ustawienia z places.js })` → `{ group, height, step?(dt) }`: podstawa o promieniu 1, góra to +y, `R` — promień planety
w tych jednostkach, `step` — ruch.

## Nowe miejsce

Wpis w `GROUPS` (`js/start/globe/places.js`) pod plikiem z katalogu; dla sceny edytora `editor/index.html?scene=<id>`:

```js
['labs/vehicles-land.html', 0, 0, { model: 'baked', bin: 'polonez', soil: 'dark' }],
```

Potem `node tools/globe/layout.mjs --write` wpisuje szerokość i długość wszystkich miejsc. Miejsca jednej grupy stoją obok siebie i łączy je linia
w kolejności z listy; linie się nie krzyżują.

**Rzeczy do decyzji** (właściciel): wpis z katalogu bez miejsca w tej liście staje jako kropka z nazwą w wolnym miejscu planety, więc nic nie znika
z globu. W `GlobeApi.places()` ma `toDecide: true`.

Pokaz (`blank` w katalogu: `pokazy/`, `kraina-wulkanu/`) otwiera się w nowym oknie, tylko przyciskiem albo Enterem: samo przybliżanie go nie otwiera,
bo przeglądarka zablokowałaby okno. Kategorie dodatkowe (`also` w katalogu) działają w filtrach obu widoków.

## Wczytywanie i szybkość

1. **Planeta:** kula, linie i modele, po cztery naraz, najpierw te, na które patrzy kamera. Modele z drugiej strony czekają, aż planeta się obróci.
   Wszystkie pliki modeli mają razem ok. 12 MB. Żadne laboratorium się nie wczytuje.
2. **Wejście:** strona laboratorium albo edytora w ramce na całym oknie. Po powrocie ramka znika razem z pamięcią, a planeta pod otwartą stroną nie rysuje.

Modele za horyzontem się nie rysują, a wypieczone mają z orbity kilka razy mniej trójkątów (`coarse` w `baked.js`). Ruchome modele odświeżają się do 30 razy
na sekundę, a cienie przy samych animacjach pięć razy na sekundę. Przy ograniczonym ruchu w systemie modele stoją.

Z laboratorium wraca domek, logo albo „wstecz” przeglądarki (`window.GlobeHome`, używają go `ui/shell/nav.js` i `ui/shell/menubar.js`).
Adres `index.html#labs/water.html` prowadzi do modelu, `…/open` od razu do środka.

## Obsługa

Z orbity planeta zajmuje okno prawie na całą wysokość, z marginesem ok. 1 cm od dołu okna i od paska wyszukiwania (`MARGIN`, `TOP` w `globe.js`,
liczone przy każdej zmianie okna). Na telefonie wyszukiwarka to sama lupa: dotknięcie rozwija ją na szerokość paska.
Przeciąganie obraca planetę, a przy modelu pozwala się rozejrzeć. Kliknięcie modelu albo nazwy podlatuje bliżej. Kółko albo dwa palce przybliżają; blisko
modelu samo przybliżanie do niego podlatuje, a przy modelu jeszcze bliżej otwiera laboratorium. Enter — wejście, Esc — orbita. Wyszukiwarka
obejmuje nazwy, opisy i frazy. Nazwy, które by się nakładały, chowają się; pierwszeństwo mają te bliżej środka. Nazwy są zwykłymi przyciskami, więc działają
z klawiatury.

## Dla AI: `GlobeApi`

`places()` (z polami `model` i `toDecide`), `visit('water')`, `enter()`, `leave()`, `orbit()`, `look(szerokość, długość)`, `state()`, `frame(sekundy)` — klatka
od razu, `pause(true)`. Nazwa miejsca to plik z katalogu, sama nazwa laboratorium albo id sceny; nieznana daje błąd z opisem.

## Ograniczenia

- Laboratorium otwiera się na miejscu, ale nie działa wprost na planecie.
- Barwy wypieczonych modeli są w wierzchołkach, więc drobne wzory i napisy się rozmywają. Metal nie odbija otoczenia.
- Słońce zawsze świeci na stronę, na którą patrzysz; nie pokazuje pory dnia.
