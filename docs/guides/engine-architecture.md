# Silnik GameLaboratory — schemat (plan i stan)

Plan, do którego zmierzamy: z laboratoriów (modele, środowiska, zachowania, grafika, dźwięk, UI) robimy silnik,
w którym AI buduje grę przez API, a człowiek widzi wynik na żywo — jak w „Warsztacie dla AI” z pierwszej rozmowy
(drzewo obiektów, właściwości, podgląd). Cel: **gry przeglądarkowe** — wszystko działa w przeglądarce, bez instalacji
(JavaScript, Three.js, Web Audio, WebRTC, IndexedDB). Spisane 2026-11-05 na podstawie schematu właściciela jako plan;
oznaczenia przy modułach mówią, co z planu już działa (stan 0.144.0, 2026-12-02 — sprawdzone z kodem).

## Zasada: scena w środku

Scena nie jest jednym z modułów obok grafiki i audio, tylko środkiem silnika. Wszystkie moduły pracują na tej samej
scenie: grafika ją rysuje, fizyka ją przesuwa, audio z niej gra, sieć ją synchronizuje, zapis ją zapisuje, debug
i edytor ją pokazują, AI ją zmienia.

```
            ┌──────────── LABORATORIA: edytory części silnika ─────────────────────────────────┐
            │ Modele ▶ prefabrykaty (z LOD) │ Ustawienia ▶ zasoby z nazwą │ Materiały ~ │ niepołączone … │
            └────────────────────────────── ▼ do sceny ────────────────────────────────────────┘
                         ┌────────────────────── ENGINE: pętla, czas, cykl życia ───────────────────────┐
 [Input ~] ──► zdarzenia ►│  Rules ~ ─► Zachowania ─► Fizyka ~ ─► Animacje ~ ─► Render ─► Wygląd kamery ─► ekran │
 czynności, nie klawisze: │                                         (poziom jakości: LOD, tekstury,         │
 klawiatura, mysz         │                                          efekty, woda, zasięg, cienie)          │
 (pad, dotyk …)           │  [UI gry: menu, HUD, okna, dialogi, drzewka, Opcje — nad ekranem]  [Audio]     │
                         │   └──────── zmieniają ───────► [SCENA (dane, JSON)] ◄──── rysuje ─────┘        │
                         │   obiekty: prefabrykat, położenie, zachowanie (kolizja, cząsteczki, dźwięk …)  │
                         │   środowisko: powierzchnia, niebo, morze, ląd, światło i pogoda, kamera, UI gry │
                         └──────────────────────────────┬───────────────────────────────────────────────┘
   ┌──────────────┬──────────────┬─────────────┬────────┼─────────┬──────────────┬─────────────────────┐
 [Assets]      [Events]      [Network …]  [Save/Load]    [Jobs/Workers ~]  [Edytor + API dla AI]  [Lekarze]
 kity,         jedna szyna:  stan sceny,   scena, stan   fizyka, AI,       hierarchia, ▶ Graj,    doktor modeli,
 prefabrykaty, akcje,        zdarzenia     gry: plik     generowanie       konsola; AI buduje     lekarz sceny
 zasoby, mat.  UI gry                      i przeglądarka; terenu          i gra przez API
                                           ustawienia gracza
```

Oznaczenia: bez znaku — działa, `~` — częściowo, `…` — w planie (stan 0.144.0; co zostało do połączenia: `TODO.md`,
„Pełne połączenie laboratoriów”). Częściowo: **Input** — klawiatura i mysz (czynności z menu Sterowanie, Pointer Lock
w pierwszej osobie), pad i dotyk — w planie; **Rules** — reguły w scenie, role graczy — w planie; **Fizyka** — prawa
środowisk w zachowaniach i dwa silniki brył na lądzie połączone mostem (jeden wspólny — w planie); **Animacje** —
części modeli (drzwi, podwozie, klapy, `motion()`), bez wspólnego modułu animacji; **Materiały** — MatKit w scenie dla
pierwszych rodzin modeli; **Jobs/Workers** — fizyka odłamków i deformacji, nauka sieci (języka, obrazów, SDF Walkers)
we własnych wątkach; AI przeciwników i generowanie terenu — w planie. Działa od 0.81.0: dźwięk w scenie (0.84–0.87),
muzyka sceny, reguły (0.136.0), zapis stanu gry (0.140.0), cykl życia gry z `dispose()` (0.144.0).

Ten schemat narysowany ramkami: menu **Pomoc → Schemat silnika** na każdej stronie (`ui/shell/menubar.js`, `engineMap`).

## Moduły

| Moduł | Co robi | Uwagi |
|---|---|---|
| **Engine** | pętla i kolejność: wejście → skrypty → fizyka (stały krok, np. 120 Hz) → animacje → render → audio i UI → debug; czas (pauza, zwolnione tempo); cykl życia (ładuj, start, pauza, koniec) | jedna pętla dla wszystkich modułów; jest: `js/engine/` — `createGame` → `load`, `start`, pauza (menu UI gry), `stop`, `dispose` (pętla, słuchacze, dźwięk i zasoby karty graficznej zwolnione); błąd w klatce gry nie zatrzymuje rysowania; zwolnione tempo — w planie |
| **Scene** | drzewo obiektów; obiekt = położenie + składniki (siatka, światło, kamera, kolizja, zachowanie, źródło dźwięku, cząsteczki, sprite); środowisko (niebo, woda, ląd, pogoda, prawa fizyki) | scena jako dane (JSON): z niej zapis, edytor, sieć i API dla AI |
| **Graphics** | rysuje scenę: 3D (Three.js r186, WebGL; później renderer WebGPU z Three), 2D (Canvas), post-FX (wygląd kamery, filtry) | efekty, cząsteczki i sprite'y są obiektami sceny, nie wyjściem grafiki |
| **Physics** | stały krok, prawa środowiska: próżnia, woda, ląd | osobno od skryptów |
| **Rules** | reguły gry: stan rozgrywki (lobby, misja, wygrana, przegrana), cele, punkty, role graczy (np. patogen i lekarz), warunki końca rundy | dotyczą całej gry, nie jednego obiektu; słuchają zdarzeń i zmieniają scenę; jest (0.136.0): reguły w scenie — gdy / jeśli / wtedy, liczby gry, wygrana i przegrana, sygnały zachowań (`js/scene/rules.js`, [opis](../scene/rules.md)); role graczy i sieć — w planie |
| **Scripts** | zachowania podpinane do obiektów (strzelanie, sterowanie, AI przeciwników) | korzystają z fizyki i zdarzeń |
| **Audio** | Web Audio: muzyka, efekty, dźwięk przestrzenny ze źródeł w scenie | słuchacz = kamera; jest (0.84.0): mikser `js/audio/mixer.js` (szyny muzyki, otoczenia, efektów i mowy, głośności gracza z Opcji → Dźwięk, dźwięk przestrzenny), MusicKit, SfxKit, VoiceKit ([`../audio/README.md`](../audio/README.md)); 0.85.0–0.87.0: źródła dźwięku w scenie (`js/scene/sounds.js`: dźwięk przy obiekcie z zasięgiem, silniki z zachowań, strzały, wybuchy, efekty), dźwięki modeli (`onSound`), dźwięki UI gry i głosy postaci (szyna interfejsu); muzyka sceny (`js/scene/music.js`: `env.music`, muzyka akcji `env.musicAction`) |
| **UI** | menu, HUD, pasek postępu, okna | czyta stan sceny i zdarzenia; jest: UI gry jako dane (`js/gameui/`: menu, HUD, okna, dialog z głosami, drzewka, Opcje — grafika, sterowanie, dźwięk), w grze `js/engine/play-ui.js` |
| **Input** | klawiatura, mysz, pad, dotyk, Pointer Lock → akcje („skok”, „strzał”) | akcje, nie klawisze, żeby dało się zmieniać sterowanie; jest: klawiatura (czynności z ustawień gracza), mysz i Pointer Lock (`js/engine/input.js`, `play.js`), koniec gestu i utrata fokusu (`js/core/gesture.js`); pad i dotyk — w planie |
| **Assets** | ładowanie, pamięć podręczna, postęp; prefabrykaty (gotowe obiekty z kitów) | |
| **Events** | szyna wiadomości („trafienie” → audio + UI + sieć) | moduły nie wołają się nawzajem; jest: `js/core/events.js` — `action` (akcje modeli), `effect`, `signal` (sygnały zachowań), `rule`, `var`, `phase` (stan gry), `ui`, `save` / `load`, `next` (następna scena); błąd jednego słuchacza nie odcina pozostałych |
| **Network** | synchronizacja stanu sceny i zdarzeń; kto liczy (gospodarz czy każdy), wygładzanie ruchu innych graczy | WebRTC (dane), Supabase / Firebase (lobby, łączenie), Cloudflare (pośrednik) |
| **Save/Load** | scena zapisana jako dane → IndexedDB / LocalStorage | nie jest częścią Workers; jest (0.140.0): zapis stanu gry — sloty, zapis automatyczny, F5 / F9, stan zachowań i światów brył, reguły, drzewka UI gry (`js/scene/save.js`, [opis](../scene/save.md)) |
| **Jobs/Workers** | ciężkie zadania w tle: fizyka, generowanie terenu, ścieżki, nauka sieci | jest: fizyka odłamków (`land/destruct/physics-worker.js`) i deformacji (`land/deform/shell-worker.js`), nauka sieci w laboratoriach języka, obrazów i SDF Walkers; generowanie terenu i ścieżki — w planie |
| **Debug + Editor + API dla AI** | hierarchia, atrybuty, statystyki, konsola; edytor sceny; API: AI dodaje obiekt, zmienia parametr, podgląd od razu | to jest „Warsztat” |

## Co już mamy

| Moduł | Gdzie |
|---|---|
| Assets | modele i kity: `js/models/` |
| Scene (środowiska) | `js/envs/` (niebo, woda, ląd, prawa) |
| Scripts | zachowania: `js/behaviors/` (koło na szynie, okręt na wodzie, lot) — [opis](../behaviors/README.md) |
| Graphics + FX | `js/render/` (wygląd kamery, filtry, widzenie; poziom jakości `quality.js`, ustawienia grafiki gracza `game-graphics.js`) |
| Input | `js/engine/input.js` — czynności z klawiszami z ustawień gracza (`js/core/settings.js`, `settings.keys`) |
| Physics | prawa środowisk w zachowaniach (`js/behaviors/`): bryły sztywne na lądzie (przedmioty `land/items.js`, odłamki budynków `land/destruct/` — połączone `land/bodies-link.js`), deformacja blachy `land/deform/`, fizyka maszyn i obwody `land/mech/` |
| Audio | `js/audio/` (mikser, MusicKit, SfxKit, VoiceKit, słuchanie modeli), dźwięk w scenie `js/scene/sounds.js`, dźwięki UI `js/gameui/sounds.js` |
| UI i Debug | `ui/shell/` (okna, `LabPerf`, konsola, `LabLog`, karta ładowania) |
| Jobs/Workers | wątki nauki w laboratoriach języka, obrazów i SDF Walkers (`js/labs/walkers/train-worker.js`); fizyka odłamków (`land/destruct/physics-worker.js`) i deformacji (`land/deform/shell-worker.js`) we własnych wątkach |
| Scene (dane) | `js/scene/scene-data.js` (format `gamelab-scene`), prefabrykaty `js/scene/prefabs.js` — [opis](../scene/README.md) |
| Zasoby z nazwą | `js/scene/assets.js` — ustawienia zapisane w laboratoriach pod nazwą (morze z laboratorium wody), scena trzyma nazwę |
| API dla AI | `js/scene/api.js` — polecenia JSON na scenie (zakładka API w konsoli edytora, `window.sceneApi`); błędy ze stałym kodem i polem, próba na sucho i paczka „wszystko albo nic” |
| Scripts w scenie | `js/scene/behaviors.js` — zachowania podpięte do prefabrykatów (okręt, lot), pole `behavior` obiektu |
| Rules | reguły gry w scenie (`js/scene/rules.js`: wyzwalacze, warunki, skutki, liczby gry; w grze `js/engine/play.js`, ekran końca `js/engine/end-screen.js`; okno Reguły w edytorze) — [opis](../scene/rules.md) |
| Debug + Editor | edytor sceny `editor/` (hierarchia, właściwości, uchwyt, zapis do pliku, ▶ Graj, gotowe sceny) — [opis](../../editor/README.md) |
| Engine (gra) | `js/engine/` (0.120.0): świat 3D `world.js` (jednakowe modele instancjami — `instancing.js`, nieruchome części modeli sklejone według materiału — `merging.js`), pętla gry `play.js`, wejście `input.js`, UI gry `play-ui.js` — wspólne dla edytora i gier; jedno wejście `game.js` (`createGame`), strona gry `play.html` — [API](engine-api.md) |
| Jednostki | `js/core/units.js` (0.120.0): metr jako jednostka sceny, skala kosmosu w scenie, stałe fizyczne |
| Materiały w scenie | `js/scene/materials.js` (0.120.0): pole `materials` obiektu — podmiana materiału gniazda modelu (gotowy MatKit albo zasób z laboratorium materiałów); pierwsza rodzina — budowle |

Brakuje: jednego silnika brył sztywnych na lądzie (dziś dwa połączone — `TODO.md`), części laboratoriów na wspólnej
scenie (na scenie bazowej `js/labs/shared/stage.js` / `lab-stage.js` stoi 20 z 44, m.in. pojazdy, woda, ląd, wygląd,
filtry, bloki, przedmioty, mechanika, chemia; reszta buduje własną scenę Three.js — widok w wolnym środku mają
wszystkie), pada i dotyku w warstwie Input, sieci, wspólnego modułu animacji.

## Kolejność (propozycja, do decyzji właściciela)

1. Scena jako dane (JSON: obiekty, składniki, środowisko) i jedna wspólna pętla. *(scena jako dane: zrobione w 0.29.0,
   `js/scene/`; wspólna pętla dla gier — 0.120.0, `js/engine/`: edytor i strona gry `play.html` na tym samym kodzie)*
2. Edytor sceny („Warsztat”): drzewo obiektów, właściwości, podgląd; wstawianie modeli z kitów, środowisk
   i zachowań z laboratoriów. *(pierwsza wersja: `editor/`, 0.1.0; zachowania i ▶ Graj — 0.32.0; cofnij / ponów —
   edytor 0.5.0; morze z laboratorium wody jako zasób — 0.34.0)*
3. API dla AI na scenie jako danych. *(pierwsza wersja: `js/scene/api.js`, 0.33.0)*
4. Input z akcjami, szyna zdarzeń, zapis. *(zapis zasobów z nazwą: `js/scene/assets.js`, 0.34.0; klawiatura gracza
   — `js/engine/input.js`, wspólna dla edytora i gier; szyna zdarzeń `js/core/events.js`; zapis stanu gry — 0.140.0,
   `js/scene/save.js`; pad i dotyk — jeszcze nie)*
5. Sieć.

Spis laboratoriów i tego, co z każdego idzie dokąd: [`lab-breakdown.md`](lab-breakdown.md).

## Niebo niezależne od powierzchni (plan, 2026-11-06; zrobione w 0.38.0 — bez nieba ze zdjęcia i bez przeniesienia kodu)

Jak w silnikach (Unity, Godot): niebo to osobne ustawienie środowiska, nie część powierzchni — morze albo ląd pod
mgławicą, kosmos bez powierzchni. Dziś niebo wynika z powierzchni (morze / ląd — niebo dzienne SkyKit, kosmos — niebo
BodyKit).

- **Dwa niezależne wybory** w Środowisku: **powierzchnia** (morze, ląd, brak = kosmos) i **niebo**: dzienne (pora dnia
  i pogoda, SkyKit — domyślne dla morza i lądu), kosmosu (gotowe tła SystemKit i zasoby „sky” z laboratorium ciał
  niebieskich), później ze zdjęcia (panorama HDRI wczytana z pliku).
- **Światło z nieba:** niebo daje kolor słońca, światło rozproszone, mgłę i mapę odbić. Pod niebem kosmosu: słońce
  białe, bez mgły, woda odbija mgławicę; fale i fizyka okrętów bez zmian.
- **Dane:** `env.sky` dla każdej powierzchni (`""` — domyślne dla powierzchni); stare sceny działają jak dotąd;
  w API to samo polecenie `env`.
- **Kod:** niebo kosmosu przenieść z `js/models/bodies/` (dziś „ciało” BodyKit) do środowisk, obok `js/envs/sky/`
  (niebo dzienne) — wszystkie nieba w jednej szufladzie środowisk; laboratorium ciał niebieskich zostaje edytorem nieba.

## Rola edytora i docelowy układ repozytorium (plan, 2026-11-05)

**Edytor sceny jest głównym, docelowym programem**: w nim składa się grę. Właściciel potwierdził ten kierunek
i zostawił decyzję o przebudowie układu folderów.

- **Edytor** (`editor/`): scena, obiekty, środowisko, potem zachowania, przycisk „Graj” i API dla AI. Z edytora gra
  wychodzi jako osobna strona przeglądarkowa: scena jako dane + silnik.
- **Laboratoria** (`labs/`): edytory zasobów — w nich robi się i sprawdza jedną rzecz (model, ląd, wodę, profil obrazu,
  dźwięk). Laboratoria dostosowują się do edytora: każde dostaje „Zapisz jako zasób” (zasób z nazwą, wiele wersji)
  i z czasem przechodzi na wspólną scenę i wspólną pętlę.
- **Silnik**: wszystko, z czego korzystają edytor, laboratoria i gra.

Docelowy układ:

```
editor/            główny program (edytor sceny); strona startowa prowadzi tu przyciskiem „Otwórz edytor sceny” i kartami scen
engine/            silnik, wspólny dla edytora, laboratoriów i gier:
  scene/           scena jako dane, prefabrykaty, (później) zasoby z nazwą       ← dziś js/scene/
  models/          kity modeli                                                    ← dziś js/models/
  envs/            środowiska i ich prawa (niebo, woda, ląd, kosmos)               ← dziś js/envs/, js/labs/shared/stage.js
  behaviors/       zachowania                                                     ← dziś js/behaviors/
  render/          grafika i potok obrazu                                         ← dziś js/render/
  audio/           dźwięk                                                         ← dziś js/audio/
  core/            pętla, czas, (później) wejście, zdarzenia, zapis               ← dziś js/core/
labs/              laboratoria (edytory zasobów): strony + js/labs/<lab>/ → labs/<lab>/ (strona i skrypty razem)
ui/                wygląd i powłoka stron (bez zmian)
tools/, docs/, data/, vendor/   bez zmian
```

Zasady przeprowadzki:
- **Jednym ruchem**, gdy edytor urośnie i będzie widać, czego potrzebuje od silnika (zachowania w scenie, „Graj”),
  a nie po kawałku — żeby ścieżki nie były w połowie stare, w połowie nowe.
- Narzędziem jak przy 0.20.0: `git mv` z historią i automatyczne przepisanie importów, ścieżek w stronach, CSS i dokumentacji;
  potem `tools/paths.mjs --strict`, `tools/sitemap.mjs --check` i przejście wszystkich stron w przeglądarce.
- Adresy stron laboratoriów (`labs/*.html`) zostają, bo linkują do nich gry (Battle, Space); jeśli się zmienią —
  poprawka linków w grach w tym samym kroku.
- Doktor modeli, kitcheck i laboratoria języka / obrazów przechodzą na nowe ścieżki razem z resztą.
- Po przeprowadzce: `CLAUDE.md` („Układ folderów”), `docs/README.md` i ten dokument — nowe ścieżki; wpis w `CHANGELOG.md`
  (wersja programu: duży zwrot, `1.0.0` albo `y`, do decyzji właściciela).
