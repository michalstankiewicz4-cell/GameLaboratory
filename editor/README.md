# Edytor sceny („Warsztat”)

Strona: `editor/index.html` · wersja: `ui/data/versions.js` (klucz `editor/index.html`) · zmiany: [`CHANGELOG.md`](CHANGELOG.md)
· plan silnika: [`docs/guides/engine-architecture.md`](../docs/guides/engine-architecture.md)
· silnik sceny: [`docs/scene/README.md`](../docs/scene/README.md) · zachowania: [`docs/behaviors/README.md`](../docs/behaviors/README.md).

Scena złożona z modeli laboratoriów: okręty, samochody, czołg, autobus, tramwaj, pociąg, samolot, budowle, broń —
na morzu albo na lądzie. Model dodaje się w oknie Scena: zakładki kategorii, pod nimi modele — przycisk + (albo dwuklik) stawia model w scenie (moduły bazy: budowa — hologram pod kursorem, turkusowy gdy pasuje, kliknięcie stawia, R obraca, Esc kończy); przesuwa, obraca i skaluje uchwytem albo liczbami, a zamienia
na inny jednym wyborem z listy. Środowisko: powierzchnia (morze / ląd / kosmos / podziemie — w jaskini z laboratorium jaskiń), morze (zasób z laboratorium wody), światło (pora dnia i pogoda z laboratoriów
wodnych) i wygląd kamery (profil z laboratorium filtrów). Szczegóły modelu robi się w jego laboratorium:
„Otwórz w laboratorium” we Właściwościach. Edytor jest pierwszym krokiem do silnika: laboratoria będą się do niego
dostosowywać (zasoby z nazwą, wspólne zachowania).

## Obsługa

- Okna: **Opis**, **Scena** (dodaj model, hierarchia), **Reguły** (przycisk **Reguły** na pasku: reguły gry sceny — liczby
  gry i HUD, koniec gry, reguły gdy → jeśli → wtedy, gotowe wzory, JSON; zapis gry w scenie — sloty, zapis automatyczny, F5 / F9; `docs/scene/rules.md`, `docs/scene/save.md`), **Właściwości** (środowisko albo wybrany obiekt), **Lekarz sceny**
  (przycisk **Badaj** na pasku; kafelek „Lekarz sceny” na stronie startowej otwiera edytor z tym oknem, `editor/index.html?doctor`: problemy w scenie i poprawki, `docs/scene/doctor.md`), **Kamera**,
  **Wydajność**; OPCJE → Okna. Okna stoją w panelach-kartach po bokach (zwijane sekcje, zakładki przy wielu oknach; pinezka odpina jedno okno), konsola
  na dole pośrodku, a widok 3D to karta w wolnym środku (`body.viewFits`). Szerokość paneli — przeciągnięciem ich wewnętrznej krawędzi,
  wysokość konsoli — przeciągnięciem jej górnej krawędzi (dwuklik: domyślna). Motyw Dzień / Noc — przycisk
  słońce / księżyc na pasku menu; gotowe sceny także z menu SCENY na pasku menu.
- Pasek narzędzi: cofnij · domek · ponów (przeglądarka), **▶ Graj / ■ Stop**, **Graj jako gra** (scena na stronie gry `play.html?saved` w nowej karcie — silnik bez edytora, `docs/guides/engine-api.md`; gdy scena nie zapisze się w pamięci przeglądarki — komunikat zamiast karty), **Cofnij / Ponów** (zmiany sceny), uchwyt **Przesuń / Obróć / Skaluj**, **Nowa** (nowa scena dostaje identyfikator `uid` — własne zapisy gry, `docs/scene/save.md`), **Zapisz plik**, **Otwórz plik**, **Sceny…** (gotowe sceny z `js/scene/ready/`: wybór wczytuje scenę jak plik, zastępując obecną — można cofnąć; **Port (testowa)** — ta sama co pierwsza scena przy pustej pamięci przeglądarki; **Tornado nad Warszawą** (z gry Tornado.io) — gracz jest małą trąbą (obiekt `weather/tornado`, zachowanie `tornado`): na zachodzie wioska wzdłuż drogi z domami z części, drzewami i śmieciami, na wschodzie Pałac Kultury i wieżowce z laboratorium miasta; w ▶ Graj W A S D — ruch, lewy przycisk myszy — rzut, trąba rośnie od zjadania i kruszy budynki; scena może przynieść swoje zasoby (pogoda „Tornado over Warsaw”), zapisywane przy wczytaniu, gdy ich nie ma); **Układ silnika** — maszyna z laboratorium mechaniki z instalacją: w ▶ Graj myszą START, po chwili przełącznik S3 przez 0 na I, pokrętło potencjometru — silnik rusza (fizyka i obwód jak w trybie Fizyka); **Warsztat** — trzy stoły z maszynami z Warsztatu laboratorium mechaniki (z zasobami `machine`): silnik z obwodem (wyłącznik na zasilaniu, START, klawisz 1 „Uruchom”), pompa wody z dyszą nad wiadrem (wyłącznik, START), laser i LED z soczewką, lustrem i pryzmatem; **Strandbeest** (z Tornado.io) — maszyna krocząca Jansena: w ▶ Graj wiatr pogody (8 m/s) kręci wirniki, a maszyna idzie z wiatrem — bryły sztywne i sworznie (`docs/scene/strandbeest.md`); **Pascaline** (z Tornado.io) — maszyna licząca Pascala na stole: w ▶ Graj rysik myszą po kole (dodawanie), 1 — zerowanie, 2 — pasek odejmowania (`docs/scene/pascaline.md`; maszyna ma 30 cm — przybliż kamerę). Po wczytaniu sceny i otwarciu pliku kadr obejmuje modele po ich zbudowaniu. Adres `editor/index.html?scene=<id>` (menu SCENY na pasku menu, karty scen na stronie startowej) otwiera edytor z tą sceną zamiast ostatniej; potem `?scene` znika z adresu, więc odświeżenie jej nie wczytuje znowu.
- Klawisze: Ctrl+Z — cofnij, Ctrl+Y / Ctrl+Shift+Z — ponów; W / E / R — przesuń, obróć, skaluj; Delete — usuń; Ctrl+D — powiel; F — pokaż wybrany; Esc — środowisko;
  H — chowa okna. Kliknięcie modelu wybiera go.
- **Graj** (P; Esc — Stop): zachowania ruszają modele (okręty płyną i kołyszą się na falach, samolot lata), gracz steruje
  wybranym modelem (albo pierwszym z zachowaniem), kamera jedzie za nim. Okręt: W / S maszyny, A / D ster. Pojazd drogowy: W / S gaz i hamulec / wstecz (pedał), A / D skręt. Robot morski: W / S maszyny, A / D ster, ↓ ↑ głębiej / płycej (nurek). Statek kosmiczny: W / S silnik główny i wsteczny, ↑ ↓ pochylenie, ← → kurs,
  Q / E przechył. Samolot:
  W / S gaz, ↑ ↓ ster wysokości (na rozbiegu trzymać ↓), ← → lotki, Q / E ster kierunku, B hamulce, G podwozie, F klapy.
  To klawisze domyślne: gracz zmienia je w menu Sterowanie UI gry (ustawienia gry, `js/core/settings.js` — te same
  w laboratorium UI gry); w grze działają też jego ustawienia grafiki (rozdzielczość, wygładzanie, cienie, światła
  dynamiczne, poświata, jasność, nasycenie, poziom jakości silnika) i czułość myszy — po Stop edytor wraca do swojego wyglądu.
- **Materiały modelu (MatKit)** (okno Właściwości obiektu): dla każdej części modelu, która ma materiał MatKit (dziś budowle —
  kadłub, pokład, nadbudówki, dźwigi, silosy, nogi, beton, kamień…), gotowy materiał MatKit, zasób z laboratorium materiałów
  albo materiał modelu (pole `materials` obiektu, `js/scene/materials.js`).
- **Dźwięk** (okno Właściwości obiektu): gotowy dźwięk, tło miejsca albo zapisane w laboratorium efektów dźwiękowych —
  w ▶ Graj gra w miejscu obiektu i idzie za nim. **Zasięg dźwięku** (suwak; 0 — domyślny dla dźwięku): przy
  zaznaczonym obiekcie dwie kule — wewnętrzna to pełna głośność, zewnętrzna granica słyszalności (10%). W grze same
  z siebie grają: silniki pojazdów (z danych modelu), drzwi, właz, podwozie i klapy modeli, strzały i wybuchy statków,
  efekty z polecenia `effect`, UI gry ze swoją skórką; słuchacz to kamera, głośności — Opcje → Dźwięk UI gry. Część
  robocza modelu (drzwi, właz, owiewka, rampa) to akcja **work** (klawisz 1). Środowisko: **Muzyka** i **Muzyka akcji**
  (nastrój, piosenka albo zapisana w laboratorium muzyki; akcja gra po wybuchach i strzałach przez 20 s). Opis: [`../docs/audio/README.md`](../docs/audio/README.md).
- **Szczegóły z odległości (LOD):** model z wersją daleką (prefabrykat z `lod: true`) przełącza się na nią daleko od
  kamery — próg z wielkości modelu × ustawienie gracza „odległość szczegółów” (w edytorze poza grą × 1); model, którego
  części rusza zachowanie w grze, zostaje bliski ([../docs/guides/rendering.md](../docs/guides/rendering.md)).
  Jednakowe modele w dużej liczbie (prefabrykat z `instanced: true` — przedmioty złomowiska) rysują się instancjami
  (`js/engine/instancing.js`): sterty sceny „Złomowisko” w kilkudziesięciu wywołaniach rysowania.
  Edycja w tym czasie wyłączona; dane sceny się nie zmieniają, po Stop modele wracają na swoje miejsca.
- **API** (zakładka w konsoli i `window.sceneApi.run(…)`): polecenia JSON na scenie — opis niżej, „API dla AI”.
- Scena zapisuje się sama w przeglądarce (`localStorage["gameLab.scene.v1"]`); plik: `nazwa.scene.json`.

## Języki

Angielski (domyślny) i polski. Język wybiera się przyciskiem języka (globus) na pasku menu, tak jak na całej stronie; strona ma
`<html data-lang-default="en">`, więc przy „Automatycznie” zostaje angielski. Teksty: `js/i18n/en.js` i `js/i18n/pl.js`
(te same klucze; brakujący klucz pokazuje tekst angielski). W HTML: `data-i18n` (tekst), `data-i18n-tip` (podpowiedź),
`data-i18n-win` (tytuł okna); w skryptach `EditorI18n.t('klucz', { zmienna })`. Nowy tekst = klucz w obu plikach.

## Budowa

```
editor/
  index.html            strona: paski, okna, kolejność skryptów
  css/editor.css        hierarchia i odnośnik do laboratorium (reszta z ui/ui.css i ui/style/sea.css)
  js/main.js            start: dane → świat → kamera i uchwyt → okna i pasek; budowa modeli z kartą ładowania
  js/core/store.js      stan: scena jako dane i wybór; jedyne źródło prawdy, słuchacze, zapis w przeglądarce, cofnij / ponów
  js/world/controls.js  kamera (orbita, kadrowanie), uchwyt (TransformControls), wybór kliknięciem
  js/ui/panels.js       okna Scena i Właściwości
  js/ui/toolbar.js      pasek narzędzi i klawisze
  js/ui/api-console.js  zakładka API w konsoli
  js/ui/doctor-panel.js okno Lekarz sceny (js/scene/doctor.js przez polecenie API check)
  js/ui/rules-panel.js  okno Reguły: reguły gry sceny (js/scene/rules.js przez polecenie API rules; docs/scene/rules.md)
  js/scenes/            gotowe sceny (lista Sceny… na pasku): scenes.js — rejestr (id, funkcja budująca dane sceny), harbour.js — Port, tornado-warsaw.js — Tornado nad Warszawą (z zasobem pogody), engine.js — Układ silnika, workshop.js — Warsztat (z zasobami maszyn), tiled-room.js — Pokój z kafelkami i wodą (z zasobem wyglądu kamery); strandbeest.js — Strandbeest (z zasobem pogody z wiatrem); pascaline.js — Pascaline (z zasobem pogody); junkyard.js — Złomowisko z gry Trash (układ placu `junkyard-layout.js`, sterty ułożone fizyką `junkyard-piles.js` z `tools/junkyard-piles.mjs`);
                        nowa scena = plik + wpis w scenes.js + tekst scenes.<id> w en.js i pl.js
  js/i18n/              en.js, pl.js, i18n.js (klasyczne skrypty przed ui/shell/windows.js)

js/engine/              silnik (wspólny z grą bez edytora, play.html — docs/guides/engine-api.md):
  world.js              świat 3D: renderer, scena bazowa, potok obrazu, modele z prefabrykatów, pętla
  play.js               gra: zachowania w ruchu, gracz, kamera za graczem, linia stanu
  play-ui.js            UI gry sceny (env.ui) w grze: nakładka, stan gracza, zdarzenia, Esc
  input.js              klawiatura gracza → sterowanie (dźwignia maszyn / gazu, stery, podwozie, klapy)
  i18n.js               teksty gry (linia stanu) po angielsku i polsku
  README.md, CHANGELOG.md
```

Silnik (wspólny, poza folderem edytora — będą z niego korzystać też laboratoria i gry):

| Plik | Co |
|---|---|
| `js/scene/scene-data.js` | scena jako dane: format, nowa scena, obiekt, sprawdzanie danych z pliku (`normalize`) |
| `js/scene/prefabs.js` | prefabrykaty: każdy model z kitów, który da się postawić w scenie (id, nazwa, rodzina, gdzie stoi, laboratorium, budowa → `{ root, kit, dispose }`) |
| `js/scene/space.js` | kosmos: ładowanie kitów ze Space przy pierwszej potrzebie, gotowe tła nieba |
| `js/scene/assets.js` | zasoby z nazwą: ustawienia zapisane w laboratoriach pod nazwą (na razie morze z laboratorium wody) |
| `js/scene/api.js` | API sceny: polecenia JSON na danych sceny (bez Three.js); części w `js/scene/api/`: `codes.js` (lista poleceń i kody błędów), `args.js`, `patch.js`, `commands.js`, `journal.js` |
| `js/scene/doctor.js` | lekarz sceny: problemy w układzie sceny i proponowane poprawki (bez Three.js) |
| `js/scene/behaviors.js` | zachowania w scenie: okręt na wodzie (`js/behaviors/water/ship.js`), lot (`js/behaviors/air/flight.js`); które pasują do modelu, domyślne |
| `js/scene/stage.js` | scena bazowa: niebo SkyKit, morze WaterKit albo płaski grunt, słońce z cieniem (wspólna z laboratorium filtrów) |
| `vendor/three/addons/controls/TransformControls.js` | uchwyt z Three.js (import przepisany na `../../three.module.js`) |

Zasada: **dane są jedynym źródłem prawdy**. Okna, uchwyt i pliki zmieniają tylko dane (`store`); świat 3D je odbija
(`syncObjects` — buduje i usuwa modele, `syncPlaces` — położenie, `syncEnv` — środowisko i obraz).

## Format sceny (`gamelab-scene`, wersja 1)

```json
{
  "format": "gamelab-scene", "version": 1, "name": "Harbour",
  "env": { "surface": "sea", "light": "afternoon", "look": "" },
  "objects": [
    { "id": "o…", "name": "ORP Błyskawica", "prefab": "sea/blyskawica", "pos": [0, 0, 0], "rot": [0, 0, 0], "scale": 1, "behavior": "ship" }
  ]
}
```

- `env.land` (ląd): `""` — płaski grunt albo nazwa terenu z laboratorium lądu; `env.light`: gotowe (`afternoon`,
  `noon`, `dusk`, `overcast`) albo nazwa pogody z laboratorium wyglądu; `env.look`: nazwa wyglądu kamery (laboratorium filtrów).
- `env.camera`: `perspective` | `iso` | `top` — kamera w ▶ Graj i grze; `env.cameraChoice` — gracz może ją zmienić (Opcje → Grafika).
- `env.surface`: `sea` | `land` | `space` | `underground` (jaskinia: `env.cave` — `"none"`: bez jaskini, wnętrze — `env.caveGlow`); `env.ui`: UI gry z laboratorium UI gry; `env.sky` (każda powierzchnia): `""` — domyślne (morze i ląd — dzienne, kosmos — Deep field),
  `"day"` — dzienne, `"preset:<id>"` — gotowe tło kosmosu (`deep`, `quiet`, `crimson`, `emerald`, `core`, `black`),
  albo nazwa nieba zapisanego w laboratorium ciał niebieskich.
- `env.sea`: nazwa zasobu „morze” z laboratorium wody (`js/scene/assets.js`) albo `""` — morze domyślne.
- `pos` w metrach (Y w górę), `rot` w stopniach (kolejność YXZ: kurs, pochylenie, przechył), `scale` — mnożnik.
- `prefab`: id z `js/scene/prefabs.js` (`sea/…`, `road/…`, `tram/…`, `train/…`, `air/…`, `structures/…`, `weapons/…`,
  `space/…`, `marine/…`, `rovers/…`, `plants/…`, `caves/…`, `base/…`, `bodies/…`, `humans/…`, `creatures/…`, `blocks/…`, `junkyard/…`, `city/…`).
- `behavior` (nieobowiązkowe): id z `js/scene/behaviors.js` (`ship`, `flight`, `drive`, `walk`, `craft`, `thrust`, `lander`, `construct`, `orbit`, `grapple`, `item`, `machine`, `solid`); bez pola — domyślne dla modelu, `""` — stoi w miejscu.
- `shot` (nieobowiązkowe, statki, które strzelają): efekt strzału z laboratorium efektów (id albo zapisany efekt);
  w oknie Obiekt „Efekt strzału”.
- `sound` (nieobowiązkowe): dźwięk przy obiekcie w grze — gotowy dźwięk SfxKit (`fire`, `engine`, `bird`…), tło miejsca
  (`forest`, `campfire`…) albo zasób `sound` / `ambience`; `soundRange` — zasięg w metrach (odległość pełnej głośności).
- `asset` (nieobowiązkowe): zasób modelu z laboratorium (bryła z bloków — rodzaj `blocks`, budynek z laboratorium miasta — `building`, roślina, jaskinia); w oknie Obiekt lista
  zapisanych pod nazwą i „Model domyślny”.
- Zmiana formatu podnosi `version` w `scene-data.js`, a `normalize` przenosi starsze sceny.

## API dla AI (`js/scene/api.js`)

Polecenia JSON na scenie jako danych — te same zmiany, które robią okna i uchwyt (wszystko widać od razu). Wpisuje się
je w zakładce **API** konsoli albo wywołuje `window.sceneApi.run(…)` (AI sterująca przeglądarką). Jedno polecenie
albo lista (po kolei); wynik `{ "ok": true, … }` albo `{ "ok": false, "code": "…", "field": "…", "error": "…" }`
(`code` — stały kod błędu, lista: `help` → `codes`). Paczka `{ "commands": [ … ], "dry": true }` — próba na sucho
(co by się zmieniło i co powie lekarz sceny, scena bez zmian); `"atomic": true` — wszystko albo nic (pierwszy błąd
cofa paczkę).

| Polecenie | Argumenty | Co robi |
|---|---|---|
| `help` | — | lista poleceń |
| `describe` | — | cała scena (dane) i krótki opis |
| `prefabs` | `[family]` | modele do dodania: id, nazwa, rodzina, gdzie stoi, zachowania |
| `add` | `prefab`, `[name]`, `[pos]`, `[ground]` (`true` — na terenie: `y` to wysokość gruntu pod `pos`, a `y` z `pos` — wysokość nad nim; na morzu linia wody), `[rot]`, `[scale]`, `[behavior]`, `[asset]`, `[shot]`, `[sound]`, `[id]` (własne: litery, cyfry, `_`, `-`; zajęte — `id-taken`) | dodaje model, zwraca `id` (`asset` — zasób modelu, np. bryła z laboratorium bloków) |
| `set` | `id` albo `name`, potem `newName` (z `id` także `name`), `prefab`, `pos`, `rot`, `scale`, `behavior`, `orbit` (`{ around, period }` — zachowanie „orbita”), `asset` (`""` — model domyślny), `shot` (efekt strzału statku, `""` — strzał), `sound` (dźwięk przy obiekcie, `""` — bez), `soundRange` (m, 0 — domyślny) | zmienia obiekt |
| `materials` | `id` albo `name` | gniazda materiałów obiektu, co mają teraz, gotowe materiały MatKit i zapisane w laboratorium materiałów (`set` z `materials: { gniazdo: wybór }` — podmiana; `""` — materiał modelu) |
| `move` | `id` albo `name`, `by: [dx, dy, dz]` | przesuwa o wektor |
| `remove` | `id` albo `name` | usuwa |
| `env` | `surface` (`sea` / `land` / `space` / `underground`), `light`, `look`, `land`, `sea`, `sky`, `ui`, `cave`, `music`, `musicAction` | środowisko (`ui` — UI gry z laboratorium UI gry, nakładka w ▶ Graj; `underground` — w jaskini, `cave` — jaskinia z laboratorium jaskiń jako teren planszy) |
| `assets` | `[kind]` | zasoby z nazwą (`sea` — woda, `land` — ląd, `weather` — wygląd, `look` — filtry, `sky` — ciała niebieskie) i gotowe tła kosmosu |
| `select` | `id` / `name` albo nic | wybór w edytorze |
| `camera` | `[pos]`, `[target]` (`[x, y, z]` albo obiekt `id` / `name`), `[fov]` (10…120°); bez nich — tylko odczyt | kamera widoku: położenie, na co patrzy, kąt widzenia; zwraca `pos`, `target`, `fov` takie, jakie są (kamera edytora nie schodzi poniżej wysokości celu — niższa zostaje podniesiona) |
| `new` | `[name]`, `[uid]` | pusta scena (`uid` — klucz zapisów gry; bez niego nowy) |
| `journal` | `[last]`, `[clear]` | dziennik wywołań API: polecenie, wynik (kody błędów), skrót sceny przed i po — do odtworzenia |
| `replay` | `data` (dziennik, wpisy albo polecenia), `[dry]`, `[from]` (`start` \| `current`) | odtwarza dziennik krok po kroku i porównuje wyniki i skróty sceny; pierwsza różnica — `divergence` |
| `load` | `scene` | cała scena z danych |
| `play`, `stop` | — | jak ▶ Graj / ■ Stop |
| `act` | `id` albo `name`, `action`, `[on]` (przełącznik) | w czasie gry: akcja obiektu (statek kosmiczny: `fire`, `scan`, `print`, `offline`, `destroy`, własne; pojazdy: `work` — drzwi, właz, owiewka, rampa) — zdarzenie „action” |
| `actions` | `id` albo `name` | w czasie gry: akcje obiektu |
| `events` | `[n]` | ostatnie zdarzenia szyny (domyślnie 20) |
| `effect` | `effect` (id albo nazwa zapisanego efektu), `from` / `to` / `at` / `dir` / `path` — punkty `[x, y, z]` albo obiekty | efekt z laboratorium efektów — zdarzenie `effect`, świat je rysuje ([`../docs/labs/effects.md`](../docs/labs/effects.md)) |
| `sound` | `sound` (gotowy albo zapisany), `at` — punkt `[x, y, z]` albo obiekt | dźwięk raz w miejscu |
| `music` | w czasie gry: `play` (nazwa muzyki, `""` — cisza) albo `action: true` | zmienia muzykę |
| `ui` | w czasie gry: `say { who, text, choices, voice }`, `log`, `banner`, `show`, `hide`, `open`, `close` | UI gry sceny (`env.ui`): dialog, wpis, baner, ekran, okno ([`../docs/labs/gameui.md`](../docs/labs/gameui.md)) |
| `check` | `[budget { tris, draws }]` | lekarz sceny: problemy (złe środowisko, pod gruntem / w powietrzu, zachodzenie, brakujące zasoby, zachowania, koszt) z proponowanymi poprawkami — niczego nie zmienia ([`../docs/scene/doctor.md`](../docs/scene/doctor.md)) |

```json
[{ "cmd": "add", "prefab": "sea/orzel", "name": "Orzeł 2", "pos": [60, 0, -20], "rot": [0, 45, 0] },
 { "cmd": "env", "light": "dusk" }]
```

Układ z orbitami (▶ — ciała krążą pod grawitacją; Luna wokół Terry, Terra wokół słońca):

```json
[{ "cmd": "env", "surface": "space" },
 { "cmd": "add", "prefab": "bodies/sol", "name": "Sol" },
 { "cmd": "add", "prefab": "bodies/terra", "name": "Terra", "pos": [300, 0, 0], "scale": 0.4 },
 { "cmd": "set", "name": "Terra", "orbit": { "around": "Sol", "period": 20 } },
 { "cmd": "add", "prefab": "bodies/luna", "name": "Luna", "pos": [340, 0, 0], "scale": 0.15 },
 { "cmd": "set", "name": "Luna", "orbit": { "period": 5 } }]
```

Jednostki: metry, stopnie; Y w górę, kurs 0 — wzdłuż +Z. W czasie gry polecenia zmieniające scenę są odrzucane.

## Wersjonowanie

- Edytor ma własną wersję `x.y.z` w `ui/data/versions.js` (`editor/index.html`): **y** — nowa funkcja, **z** — poprawka.
- Każda zmiana: wpis w [`CHANGELOG.md`](CHANGELOG.md) tego folderu i krótki wpis w głównym `CHANGELOG.md`.
- Zmiana silnika (`js/scene/`, `js/scene/stage.js`) podnosi też wersję programu; zmiana formatu sceny — `version`
  w `js/scene/scene-data.js`.

## Na później (propozycje)

- Brzegi, lód i prądy z laboratorium wody w morzu z zasobu; deszcz i błyskawice z zapisanej pogody; morze z płyciznami przy terenie (dziś woda sceny bazowej nie zna terenu).
- Woda wycięta w kadłubie każdego okrętu (dziś WaterKit umie jeden kadłub w środku sceny).
- Zachowania dla pozostałych modeli (koło na szynie dla tramwaju i pociągu — potrzebuje toru w scenie).
