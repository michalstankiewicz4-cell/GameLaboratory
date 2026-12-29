# Przewodnik dla AI — jak pracować z GameLaboratory

GameLaboratory to przeglądarkowy silnik gier dla AI: laboratoria (edytory jednej części — modelu, środowiska, dźwięku,
UI…) i edytor sceny, który składa z nich grę. Wszystko działa w przeglądarce, bez budowania i bez serwera danych.
Ten dokument mówi, **jak tego używać**: co jest, gdzie, jakim API i w jakiej kolejności. Jak **rozwijać** kod
repozytorium — [`../../CLAUDE.md`](../../CLAUDE.md); mapa wszystkich dokumentów — [`../README.md`](../README.md).

## 1. Jak pracować

1. **Otwórz stronę.** Online: <https://michalstankiewicz4-cell.github.io/GameLaboratory/> (strona startowa: wszystkie
   laboratoria, filtr po frazach i kategoriach, gotowe sceny). Gotowa scena od razu w edytorze:
   `editor/index.html?scene=<id>` (`harbour`, `tornadoWarsaw`, `engine`, `workshop`, `strandbeest`, `pascaline`,
   `stoneCut`, `genetics`, `tiledRoom`, `accelerator`, `junkyard`, `tippingSite` — lista: `scenes` w `ui/data/catalog.js`). Lokalnie: `python3 -m http.server 8000` w katalogu repozytorium, potem
   `http://localhost:8000/` (moduły ES — plik otwarty z dysku nie zadziała).
2. **Sprawdź, czy strona żyje:** **Konsola** po prawej na pasku narzędzi — dziennik (`window.LabLog.entries`): błędy,
   ostrzeżenia, etapy ładowania, najnowsze na górze. Zakładka **API** w konsoli — polecenia JSON tej strony.
3. **Zapytaj o możliwości, zanim zgadniesz:** w edytorze sceny `sceneApi.run({ "cmd": "help" })`, `{ "cmd": "prefabs" }`,
   `{ "cmd": "assets" }`; w laboratoriach — pola API z listami (`ArtApi.lists`, `SfxApi.sounds`, `VoiceApi.presets`,
   `CityApi.types`, `MaterialApi.presets`…).
4. **Twórz w laboratorium, zapisuj pod nazwą, składaj w scenie.** Laboratorium zapisuje wynik jako **zasób z nazwą**
   (`save(nazwa)` w API albo przycisk Zapisz); edytor sceny wybiera go z listy albo polem obiektu / środowiska
   (`asset`, `sound`, `env.sea`, `env.ui`…). Zasoby żyją w tej przeglądarce (`localStorage["gameLab.assets.v1"]`);
   inna karta widzi zapis od razu.
5. **Sprawdź wynik:** w scenie `{ "cmd": "check" }` (lekarz sceny: złe środowisko, zachodzenie, brakujące zasoby, koszt —
   z poleceniami poprawek); model z kodu — doktor modeli (`tools/doctor.html`, `node tools/doctor.mjs`); obraz — zrzut
   ekranu (klawisz **H** chowa okna); kod gry — metryki (`node tools/metrics.mjs <folder gry>`: najbardziej złożone
   funkcje, powtórzenia, hotspoty — informacyjnie, [`../tools/metrics.md`](../tools/metrics.md)).
6. **Zagraj:** `{ "cmd": "play" }` uruchamia zachowania (fizyka środowisk), dźwięk i UI gry; `{ "cmd": "stop" }` wraca do
   edycji (dane sceny się nie zmieniają).

Jednostki: metry, stopnie, sekundy; Y w górę; kurs 0 — wzdłuż +Z. Teksty interfejsu: angielski i polski.

### Silnik to narzędzie, nie granica 🤖

(Właściciel, 2026-12-03, z propozycji GPT, `docs/history/audits/reviews-1-449.md`.) Silnik jest jednym z narzędzi AI, a nie listą
jedynych dozwolonych rozwiązań.

- **Najpierw sprawdź, co już jest:** prefabrykaty, polecenia API, zasoby z nazwą, laboratoria (`help`, `prefabs`,
  `assets`, ten przewodnik). Nie buduj od zera tego, co silnik ma.
- **Gdy lepsze rozwiązanie się nie mieści, powiedz to i zaproponuj je** — rozszerzenie silnika albo inne podejście
  zgodne z zasadami projektu (JavaScript, moduły ES, bez budowania; [`../../CLAUDE.md`](../../CLAUDE.md)). Nie zakładaj
  z góry, że gotowy prefabrykat albo istniejące polecenie to najlepszy wybór.
- **Rozdzielaj w odpowiedzi:** „możliwe obecnym API” od „wymaga nowego modułu albo zmiany architektury”.
- **Przy większym zadaniu porównaj warianty:** (1) obecne narzędzia silnika, (2) rozszerzenie wielokrotnego użytku
  (nowy prefabrykat, zachowanie, polecenie API, laboratorium), (3) rozwiązanie tylko dla tej gry. Przy każdym:
  korzyści, koszty, ograniczenia i wpływ na dalszy rozwój silnika.
- Propozycja to nie zmiana: o rozszerzeniu silnika decyduje właściciel projektu.

## 2. Co jest — laboratoria i co tworzą

| Grupa | Laboratorium (`labs/…`; ` · ` — jedna grupa z przełącznikiem) | Tworzy / pokazuje | Zasób | API |
|---|---|---|---|---|
| Pojazdy | `vehicles-space.html` · `vehicles-water.html` · `vehicles-land.html` | statki kosmiczne, okręty i roboty morskie, pojazdy drogowe, tramwaj, pociąg, samolot, łaziki, przeładowarka — z jazdą siłami | — | — |
| Kosmos | `bodies.html`, `systems.html`, `scale.html`, `buildings.html` | ciała niebieskie, układy, skala, moduły bazy | `sky` (niebo kosmosu) | — |
| Świat | `water.html`, `land.html` · `caves.html` · `surface.html`, `look.html`, `filters.html` | morze, ląd (teren, wody, biomy), jaskinie, powierzchnia planety, pogoda i światło, wygląd kamery | `sea`, `land`, `cave`, `weather`, `look` | `CaveApi` |
| Świat | `structures.html`, `city.html`, `streets.html`, `interiors.html`, `items.html` | budowle wodne, budynki miasta (także Warszawa z OpenStreetMap) i zniszczenia, ulice, wnętrza (pokój z kafelkami, podziemne laboratorium, studio filmowe), przedmioty złomowiska | `building` | `CityApi`, `StreetsApi`, `InteriorsApi`, `ItemsApi` |
| Świat | `plants.html`, `biology.html` · `genetics.html` | rośliny i roślinność krajobrazu, rośliny rosnące rok po roku, rośliny z DNA | `plant`, `vegetation` | `PlantApi`, `BiologyApi` |
| Geologia | `rocks.html` · `minerals.html` | skały na terenie, przecięte kamienie | `rock`, `rocks` | `RocksApi`, `MineralsApi` |
| Maszyny | `mechanics.html`, `watchmaker.html` | części maszyn, silnik, zegar, płyny, optyka, Warsztat; mechanizm zegarka | `mechpart`, `machine` | `MechanicsApi`, `WatchmakerApi` |
| Życie | `life.html` · `creator.html` · `human.html`, `skin.html`, `gear.html`, `morgue.html` · `walkers.html` · `zombies.html` | zwierzęta, edytor stworów i prowadzących, człowiek, skóra i sierść, przedmioty bohatera (światło), głowy SDF, postacie SDF z siecią ocen, generator zombie | — | `SkinApi` |
| Materia | `materials.html`, `material-stack.html` (próba), `atoms.html`, `chemistry.html` · `chem-play.html` · `chem-models.html`, `building-materials.html`, `art.html`, `pixel.html` | materiały PBR ze starzeniem, materiał z klocków, atomy i reakcje jądrowe, chemia (szkło, reakcje), materiały budowlane (cegły, tynk), obrazy i ekspertyza, pixel art | `material`, `chemistry`, `masonry`, `image` | `MaterialApi`, `StackApi`, `AtomsApi`, `ChemApi`, `ChemModelsApi`, `BuildingApi`, `ArtApi` |
| Woksele, efekty | `blocks.html`, `effects.html` · `effects-land.html` | bryły z bloków (ciecze, gaz), efekty (strzały, wybuchy, pola, skok…), ogień na lądzie | `blocks`, `effect` | `BlocksApi`, `EffectsApi`, `FireApi` |
| UI | `gameui.html`, `graphics.html`, `trees.html` | UI gry (menu, HUD, okna, dialog, skórki i ich dźwięki, głosy, podgląd kontrolek), opcje grafiki gier z pomiarem, drzewka ulepszeń | `ui`, `uiskin`, `graphics`, `tree` | `GameUIApi`, `GraphicsApi`, `TreeApi` |
| Dźwięk | `sound.html` · `sound-effects.html` · `sound-speech.html` | muzyka, efekty i tła miejsc, mowa (polska mowa z reguł, głosy postaci) | `music`, `sound`, `ambience`, `voice` | `SfxApi`, `SpeechApi`, `VoiceApi` |
| Film | `film-camera.html` · `film-studio.html` | kamera filmowa, montaż, scenariusz i odcinki w studiu, MP4 | — | `FilmCameraApi`, `FilmStudioApi` |
| AI | `lang.html`, `img.html` | małe sieci języka i obrazów, uczone w przeglądarce | — | — |
| Poligon: zwierzęta i dąb | `birds.html`, `rodents.html`, `reptiles.html`, `frogs.html`, `animal-genetics.html`, `oak.html`, `oak-beauty.html`, `city-pigeon.html`, `pigeon-beauty.html` | dziesięć gatunków z danych, zwierzę z DNA, dąb z symulacji, gołębie; wersje z upiększeniami | — | w dokumencie laboratorium (np. `BirdsApi`, `OakApi`) |
| Poligon: lot, ogień, przyroda | `rocket.html`, `sounding-rocket.html`, `orbital-rocket.html`, `fireworks.html`, `forge.html`, `terrarium.html`, `engine.html` | rakiety z sił, fajerwerki, kucie i hartowanie, terrarium w słoiku, silnik spalinowy | — | `RocketApi`, `LaunchApi`, `FireworksApi`, `ForgeApi`, `TerrariumApi`, `EngineApi` |
| Poligon: gry i losowość | `randomness.html`, `blackjack.html`, `war.html` | kostka i igła Buffona, nauka liczenia kart, gra strategiczna na mapie Europy | — | `RandomnessApi`, `BlackjackApi`, `WarApi` |

Laboratoria z kategorii Poligon i pokazy (`pokazy/`, `kraina-wulkanu/`) nie są jeszcze częściami sceny: ogląda się je u siebie.

Laboratoria bez API mają okna z suwakami i **Copy settings (JSON)** albo zapis pod nazwą. Narzędzia: **edytor sceny**
(`editor/index.html`), **lekarz sceny** (`editor/index.html?doctor`), **doktor modeli** (`tools/doctor.html`),
**transformator** (`labs/transform.html` — poziomy szczegółów, strefy trafień), **kontrola kitów** (`tools/kitcheck.html`).
Opis każdego — w jego dokumencie (`docs/labs/<laboratorium>.md`, mapa: [`../README.md`](../README.md)).

## 3. Edytor sceny — `window.sceneApi`

`sceneApi.run(polecenie | lista | paczka | tekst JSON)` → `{ ok, … }` albo `{ ok: false, code, field, error }`; lista to
jeden krok cofania.

- **Błąd ze stałym kodem:** `code` (np. `unknown-prefab`, `bad-type`, `out-of-range`, `unknown-choice`, `unknown-object`,
  `not-fitting`, `scene-playing` — pełna lista: `help` → `codes`) i `field` — pole polecenia, którego dotyczy. Poprawiaj
  polecenie po kodzie i polu; `error` to opis dla człowieka (z listą dozwolonych wartości). Liczby — tylko liczby JSON
  (`"12"`, `null`, `true` to `bad-type`); kilka wariantów w jednym poleceniu (`ui` z `log` i `show`, `rule` z `add`
  i `remove`, `set` z `prefab` i `materials`) — `conflict` (osobne polecenia w liście); `effect` bez pól, których
  rodzaj wymaga (`at`, `radius`, `path`…) — `missing`.
- **Najpierw na sucho:** `{ "commands": [ … ], "dry": true }` wykonuje polecenia na kopii sceny — scena, widok
  i historia bez zmian — i mówi, co by się zmieniło (`changes`: `added`, `removed`, `changed` z polami `from` / `to`,
  `env`, `rules`, `save`) oraz co zgłosiłby lekarz sceny (`check`; po zmianie środowiska — po zastosowaniu). Polecenia
  gry i widoku (`play`, `camera`, `effect`…) na sucho kończą się kodem `not-in-dry-run`.
- **Wszystko albo nic:** `{ "commands": [ … ], "atomic": true }` — pierwszy błąd cofa całą paczkę (bez kroku
  w historii), reszta poleceń dostaje `skipped`, wynik ma `rolledBack: true`. Modele budują się raz, po udanej paczce. Razem z `"dry": true` — próba „czy cała
  paczka przejdzie” (nieudana: `rolledBack: true`, `changes` puste — nic by się nie zmieniło). W paczce atomowej tylko
  polecenia sceny — polecenie gry lub widoku (`camera`, `effect`, `sound`, `play`…) to `not-atomic` (nie da się go cofnąć).
- **Dziennik kroków:** każde wywołanie `run()` trafia do dziennika — polecenie (z tym, co nadał silnik: `id` dodanego
  obiektu, `uid` nowej sceny), wynik (ok, kody błędów) i skrót sceny przed i po. `{ "cmd": "journal" }` zwraca dziennik
  (`"last": n` — ostatnie, `"clear": true` — od nowa); zapisz go do pliku razem z wynikiem pracy.
  `{ "cmd": "replay", "data": dziennik, "dry": true }` odtwarza go krok po kroku na kopii sceny i porównuje każdy wynik
  i skrót sceny z zapisem — pierwsza różnica to `divergence` (krok, polecenie, oczekiwane i otrzymane). Tak porównasz
  warianty (ten sam początek, inne polecenia) i znajdziesz krok, od którego coś poszło inaczej. Bez `"dry"` — odtworzenie
  na scenie (jeden krok cofania). Zmiany zrobione w oknach edytora dziennik zapisuje jako stan sceny przed następnym
  poleceniem; polecenia gry i widoku (`play`, `camera`…) przy odtwarzaniu są pomijane.

Najważniejsze polecenia (pełna tabela: [`../../editor/README.md`](../../editor/README.md), „API dla AI”):

| Polecenie | Co robi |
|---|---|
| `help`, `describe`, `prefabs [family]`, `assets [kind]` | co można: polecenia, scena jako dane, modele do dodania, zasoby z nazwą |
| `env { surface, light, look, sea, land, vegetation, rocks, sky, ui, cave, music, musicAction }` | środowisko: `sea` / `land` / `space` / `underground`; zasoby środowiska |
| `add { prefab, name, pos, ground, rot, scale, behavior, asset, materials, shot, sound }` | dodaje model (`prefab` z `prefabs`; `ground: true` — stawia go na terenie pod `pos`) |
| `camera { pos, target, fov }` | kamera widoku (`target` — punkt albo obiekt); bez pól — odczyt |
| `set { id \| name, … , materials, sound, soundRange, orbit, dna }`, `move`, `remove` | zmienia obiekt; `materials: { gniazdo: "preset:rusty" \| zasób material }` — podmiana materiału części modelu; `dna: "D---BDR-D"` — geny rośliny z DNA (`plants/dna`) |
| `materials { id \| name }` | gniazda materiałów obiektu, co mają teraz i z czego wybierać (gotowe MatKit, zapisane w laboratorium materiałów) |
| `play`, `stop`, `act { name, action }`, `actions` | gra: zachowania, akcje obiektu (`fire`, `scan`, `destroy`, `work` — drzwi, właz…) |
| `effect { effect, from, to \| at, path }`, `sound { sound, at }`, `music { play \| action }` | efekt z laboratorium efektów, dźwięk w miejscu, muzyka w grze |
| `ui { say: { who, text, choices, voice } \| log \| banner \| show \| open … }` | UI gry sceny (w grze) |
| `check` | lekarz sceny: problemy i proponowane poprawki (niczego nie zmienia) |
| `events [n]` | ostatnie zdarzenia szyny (akcje, efekty, wybory w dialogu) |

Scena złożona przez API gra się też bez edytora: przycisk **Graj jako gra** albo `play.html?saved` (silnik `js/engine/game.js`,
[engine-api.md](engine-api.md)).

Rodziny prefabrykatów: `sea/`, `road/`, `tram/`, `train/`, `air/`, `structures/`, `weapons/`, `space/`, `marine/`,
`rovers/`, `plants/`, `rocks/`, `caves/`, `base/`, `bodies/`, `humans/`, `creatures/`, `blocks/`, `junkyard/`, `city/`, `houses/`
(budynki z części — zniszczenie; `houses/lm-…` — Pałac Kultury i wieżowce Warszawy), `streets/` (ulice i skrzyżowania), `mech/` (układ silnika),
`building/` (mur i plac budowy z laboratorium materiałów budowlanych), `weather/` (trąba gracza).
Zachowania (fizyka): okręt i mała jednostka na wodzie, jazda po lądzie, lot, ciąg w próżni, lądowanie, orbita, budowa,
przeładowarka, przedmioty i maszyny złomowiska, zniszczenie budynków (tornado z pogody sceny), układ silnika (fizyka i obwód,
obsługa myszą) — [`../behaviors/README.md`](../behaviors/README.md). Gotowe sceny do nauki: edytor → Sceny… (np. Port,
Tornado nad Warszawą, Układ silnika, Strandbeest, Warsztat).

## 4. API laboratoriów

Tu są te, które dają zasób do sceny; pozostałe (tabela w części 2) opisuje dokument laboratorium. Większość jest też w zakładce **API** konsoli
swojego laboratorium (JSON). Wywołania asynchroniczne — `await`.

| API | Laboratorium | Najważniejsze | Przykład |
|---|---|---|---|
| `CityApi` | `city.html` | `make(opis)` (także `{ landmark: 'defilad-1' }` — budynek Warszawy z mapy), `spec`, `types`, `landmarks`, `footprints`, `info`, `night(0…1)`, `save(nazwa)` → `building` | `CityApi.make({ type: 'tower', floors: 30 })` |
| `MaterialApi` | `materials.html` | `make(opis)`, `presets`, `kinds`, `def`, `maps()` (PNG), `save(nazwa)` → `material` | `MaterialApi.make({ kind: 'plate', color: '#6d6a66', rust: 0.6 })` |
| `ArtApi` | `art.html` | `render(spec)` → PNG, `spec()`, `lists`, `exam({ kind, seed, profile, views })` — ekspertyza | `await ArtApi.render({ subject: 'landscape', seed: 7 })` |
| `EffectsApi` | `effects.html` | `play(kind, { from, to \| at, dir \| path })`, `set(kind, liczby)`, `save(nazwa)` → `effect` | `EffectsApi.play('explosion', { at: [0, 2, 0] })` |
| `BlocksApi` | `blocks.html` | `build(bryła)`, `bite([x, y, z], r)`, `counts()`, `loose()`, `shapes`, `kinds` | `await BlocksApi.build({ shape: 'sphere', seed: 3 })` |
| `GameUIApi` | `gameui.html` | `load(def)`, `set(stan)`, `show(ekran)`, `open(okno)`, `say({ who, text, choices, voice })`, `log`, `banner`, `tree`, `buy` | `await GameUIApi.say({ who: 'AI', text: 'Hello', voice: 'android' })` |
| `TreeApi` | `trees.html` | `get()`, `load(def \| nazwa)`, `check()`, `stats()`, `points(n)`, `buy(id)`, `effects()`, `save(nazwa)` → `tree` | `TreeApi.check()` |
| `SfxApi` | `sound-effects.html` | `play(opis \| id, { at })`, `start(opis)` → uchwyt, `ambience(opis \| id)`, `sounds`, `ambiences`, `stop()`, `save(nazwa, opis)` → `sound` | `SfxApi.play({ sound: 'explosion', params: { size: 0.8 } })` |
| `VoiceApi` | `sound-speech.html` | `say(tekst, głos?)`, `voice`, `presets`, `voices(język)`, `save(nazwa)` → `voice` | `VoiceApi.say('Witaj', { mode: 'formant', hz: 120 })` |
| `PlantApi`, `CaveApi` | `plants.html`, `caves.html` | `save(nazwa)` → `plant` / `cave`, `load(nazwa)`, `saved()`, `get()`; `PlantApi.saveVegetation(nazwa)` → `vegetation` (lasy i trawa na terenie sceny) | `PlantApi.save('dąb jesienny')` |
| `LookApi` | `look.html` | `weatherCycle`: `on(b)`, `set({ seed, hold, change, fronts, table })`, `force(pogoda, s)`, `speed(k)`, `now`, `params`, `upcoming(n)` — zmienna pogoda; `cyclone`: `on(b)`, `set({ category, eye, dist, bearing, moving, trackDir, trackSpeed, hemisphere, spouts, t })`, `speed(k)`, `at` (strefa, wiatr), `params`, `opts`, `categories` — cyklon | `LookApi.cyclone.set({ on: true, dist: 4, moving: false })` |
| `SystemsApi` | `systems.html` | `get()`, `set(układ)`, `random(ziarno)`, `presets`, `save(nazwa)` → `system` (obiekt „Star system” w scenie kosmosu), `load(nazwa)`, `saved()` | `SystemsApi.random(42); SystemsApi.save('podwójne słońca')` |
| `ItemsApi` | `items.html` | `list()`, `show(id, { variant, wire, coll })`, `info()` | `await ItemsApi.show('barrel')` |

Nazwy pól i dozwolone wartości — w liście z API (np. `CityApi.types`, `SfxApi.sounds`) albo w dokumencie laboratorium.

### Opcje grafiki gry

Każda gra na silniku dostaje rozwinięte opcje optymalizacji z katalogu (`js/core/graphics-options.js`,
`{ "cmd": "graphicsOptions" }`): preset AUTO / MIN / NORMAL / MAX, rozdzielczość automatyczna z docelowymi klatkami,
limit klatek, MSAA, wyostrzanie, cienie, szczegóły, filtrowanie, efekty, woda, zasięg, poświata, efekty kamery
i kosmosu. **Domyślnie** w UI gry `"graphics": "standard"` — silnik pokazuje tylko opcje, które mają sens w scenie.
Kamera gry: `{ "cmd": "env", "camera": "iso" }` (`perspective` · `iso` · `top`), `"cameraChoice": true` — gracz może
ją zmienić w Opcjach. Ręczna lista (`{ "standard": true, "options": [...] }`) — tylko z powodu (np. gra 2D bez cieni, prosty ekran dla
dzieci); powód — w opisie gry.

## 5. Przepisy

**Okręt o zmierzchu, platforma z pracującym silnikiem i wybuch** (edytor sceny):

```json
[{ "cmd": "new", "name": "Zatoka" },
 { "cmd": "env", "surface": "sea", "light": "dusk", "music": "mood:orbit", "musicAction": "song:escape" },
 { "cmd": "add", "prefab": "sea/blyskawica", "name": "Błyskawica", "pos": [0, 0, 0] },
 { "cmd": "add", "prefab": "structures/super300", "name": "Platforma", "pos": [250, 0, 150], "sound": "engine", "soundRange": 20 },
 { "cmd": "check" },
 { "cmd": "play" },
 { "cmd": "effect", "effect": "explosion", "at": [40, 2, -30], "radius": 12 }]
```

Wybuch ma swój dźwięk i włącza muzykę akcji na 20 s; okręt — dźwięk maszyn z dźwignią (W / S). Przy zaznaczonym obiekcie z dźwiękiem edytor
pokazuje kule zasięgu.

**Samochód, drzwi i silnik** (ląd):

```json
[{ "cmd": "new" }, { "cmd": "env", "surface": "land" },
 { "cmd": "add", "prefab": "road/polonez", "name": "Polonez" },
 { "cmd": "select", "name": "Polonez" }, { "cmd": "play" },
 { "cmd": "act", "name": "Polonez", "action": "work" }]
```

`work` otwiera drzwi kierowcy (zamek, potem trzaśnięcie przy zamknięciu); silnik gra z obrotami z biegów.

**UI z dialogiem i głosem postaci:** w `labs/gameui.html` wczytaj przykład, w oknie Skórka wybierz dźwięki, zapisz UI
pod nazwą (zasób `ui`); w edytorze `{ "cmd": "env", "ui": "<nazwa>" }`, `play`, potem
`{ "cmd": "ui", "say": { "who": "Station AI", "text": "Captain, the swarm is back.", "choices": ["Launch", "Hold"], "voice": "android" } }`;
wybór gracza przychodzi jako zdarzenie (`events`).

**Własny budynek w scenie:** w `labs/city.html` `CityApi.make({…})`, `CityApi.save('Biurowiec')`; w edytorze
`{ "cmd": "add", "prefab": "city/office", "asset": "Biurowiec" }` (rodzaj prefabrykatu — `prefabs city`).

## 6. Granice (stan dziś)

- **Pamięć tylko w tej przeglądarce:** zasoby, sceny w pamięci edytora i ustawienia nie przechodzą na inny komputer —
  scenę zapisz plikiem (Zapisz plik / `describe`), zasób odtwórz z JSON. OPCJE → *Wyczyść zapisane ustawienia* kasuje
  wszystko.
- **Dźwięk zaczyna grać po pierwszym kliknięciu albo klawiszu** (zasada przeglądarek); mowa przeglądarki nie jest
  w grafie Web Audio (bez efektów, poziom 0 na miernikach).
- **Reguły gry** (wygrana, przegrana, punkty, czas, sygnały zachowań): pole `rules` sceny, polecenia `rules`, `rule`,
  `signals`, `vars` — [`../scene/rules.md`](../scene/rules.md). Role graczy i sieć — jeszcze nie.
- **Zapis gry** (w czasie gry): `save` (slot, napis; `data: true` — zwraca zapis), `restore` (slot albo zapis), `saves`;
  ustawienia sceny — `saveSettings` (sloty, zapis automatyczny, F5 / F9) — [`../scene/save.md`](../scene/save.md).
- **Jeszcze nie ma:** chodu ludzi i stworów jako zachowania (gracz w pierwszej osobie chodzi — `humans/player`), pociągu w scenie (potrzebny tor), drugiego etapu budynków dla CityExplorer — lista: [`../../TODO.md`](../../TODO.md), plan:
  [`lab-breakdown.md`](lab-breakdown.md), [`engine-architecture.md`](engine-architecture.md).
- **Fizyka jest prawdziwa** (siły, nie skrypty): samolot z kółkiem ogonowym rozbije się, jeśli na rozbiegu nie trzymać
  steru wysokości; okręt osiądzie na mieliźnie. To wynik sił, nie błąd.
- Znane pułapki: [`gotchas.md`](gotchas.md).
