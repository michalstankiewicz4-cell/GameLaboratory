# Silnik GameLaboratory — API w jednym miejscu

Jak zrobić grę na silniku bez laboratoriów i bez edytora: scena (dane) → świat 3D → gra. Laboratoria są edytorami części
silnika — ich wyniki trafiają do sceny jako **prefabrykaty** (modele) albo **zasoby z nazwą** (ustawienia). Edytor sceny
składa scenę; strona gry `play.html` ją gra. Plan całości: [engine-architecture.md](engine-architecture.md).

## Wejście: `js/engine/game.js`

```js
import { createGame } from './js/engine/game.js';
const game = createGame(document.getElementById('view'), { status: (s) => …, onPlay: (on) => …,
  onNext: ({ scene, keep }) => … });   // onNext: reguły gry prowadzą do następnej sceny (docs/scene/rules.md)
await game.load(sceneData);      // obiekt gamelab-scene albo tekst JSON; kity ze Space ładują się same, gdy trzeba
game.control('o123');            // kim gra gracz (obiekt z zachowaniem); bez tego — pierwszy z zachowaniem
game.start();                    // zachowania w ruchu (najlepiej z kliknięcia: przeglądarka wymaga gestu do dźwięku)
game.act('o123', 'fire');        // akcja modelu (statki kosmiczne: fire, scan, print, offline, destroy)
game.save('1', 'Before the gate');   // zapis gry w slocie (docs/scene/save.md); game.restore('1') — wczytanie
game.stop();                     // modele wracają na miejsca z danych
```

| Pole / funkcja | Co to |
|---|---|
| `load(data)` | wczytuje scenę (sprawdzoną przez `normalize`, rzuca błąd, gdy to nie scena), buduje modele i otoczenie, kadruje kamerę. Wczytania naraz: wygrywa ostatnie — wcześniejsze, które jeszcze czekało na kity Space, kończy się błędem z `superseded: true` i nie zmienia świata; po `dispose()` w trakcie — błąd i świat nietknięty |
| `start()`, `stop()`, `toggle()`, `playing` | gra: zachowania z `js/scene/behaviors.js` ruszają modele; gracz steruje klawiszami czynności (`js/engine/input.js`); kamera jedzie za graczem, a przy zachowaniu z `firstPerson` (chodzenie) jest w jego oczach — mysz rozgląda się (kliknięcie widoku łapie wskaźnik) |
| `control(id)` | obiekt, którym steruje gracz (przed `start`) |
| `act(id, akcja, on)` | akcja modelu w grze → zdarzenie `action` na szynie |
| `frame(id?)` | kadr kamery: cała scena albo jeden obiekt |
| `dispose()`, `disposed` | koniec gry na stronie: gra staje, pętla klatek i słuchacze (klawiatura, mysz, rozmiar okna) odpięte, dźwięk i UI gry wyłączone, modele i otoczenie zwolnione z karty graficznej, kontekst WebGL oddany, płótno zdjęte. Potem `load()` i `start()` rzucają błąd — nowa gra to nowe `createGame` (np. ponowne wczytanie podglądu, kilka gier po kolei na jednej stronie) |
| `takesEscape()` | czy Esc weźmie UI gry sceny (pauza, okno, dialog) — wtedy gra się nie zatrzymuje |
| `hold(on)`, `held` | wstrzymanie przez stronę gry (jak pauza menu, bez menu): zachowania i reguły stoją, mysz nie obraca głowy, wskaźnik zwolniony; np. przybliżony ekran monitora albo własne okno gry na stronie |
| `kit(id)` | dane zbudowanego modelu obiektu (`kit` prefabrykatu: monitory laboratorium akceleratora, linia wiązki…) albo `null` |
| opcja `onFrame(dt, czas)` | co klatkę po grze, przed obrazem — strona gry może tu ustawić kamerę (przybliżenie ekranu: `js/render/video/screen-focus.js`) |
| `scene` | dane sceny — kopia przy każdym odczycie (zmiana kopii nie rusza gry; zmiany — przez `load`) |
| `world` | świat 3D (`js/engine/world.js`): `renderer`, `scene`, `camera`, `stage` (scena bazowa), `built` (modele), `bounds(id)`, `costOf(obiekt)` (trójkąty i wywołania rysowania modelu), `instances()` (rysowanie instancjami: `{ objects, draws, instances }`) |
| `play` | gra (`js/engine/play.js`): `sounds`, `music`, `weather`, `settings` (ustawienia gracza), `ui` (UI gry sceny) |
| `orbit` | kamera (OrbitControls); w grze jedzie za graczem |
| `events` | szyna zdarzeń (`js/core/events.js`): `on(nazwa, f)`, `emit(nazwa, dane)` — `action` `{ object, name, action, on? }`, `ui` `{ name }` / `{ choice }`, `phase` `{ phase, from }`, `signal` `{ object, name, signal, on }`, `rule` `{ name, why }`, `var` `{ var, value }`, `effect`, `win` / `lose` `{ text, rule, vars }`, `next` `{ scene, keep, rule }`, `save` `{ slot, label }`, `load` `{ slot, label, warnings }` |

Strona gry `play.html` (`js/engine/play-page.js`) to najprostsza gra na tym wejściu: `?scene=<id>` — gotowa scena edytora
(`js/scene/ready/scenes.js`), `?saved` — scena z edytora w tej przeglądarce (przycisk **Graj jako gra** w edytorze),
plik `.json` — wybrany albo upuszczony. Kliknięcie: start, Esc: stop. `window.game` — to samo API dla AI i testów.

## Moduły silnika

| Część | Plik | Co daje |
|---|---|---|
| Scena (dane) | `js/scene/scene-data.js` | format `gamelab-scene`: `{ format, version, name, env, objects }`; `emptyScene`, `makeObject`, `normalize` — [opis](../scene/README.md) |
| Prefabrykaty | `js/scene/prefabs.js` | `prefab(id)` → `build({ asset, detail, dna })` (`dna` — tylko prefabrykat z `dna: true`) → `{ root, kit, tick, dispose }`; `PREFABS` — lista (rodzina, powierzchnia, wersja daleka `lod`) |
| Zasoby z nazwą | `js/scene/assets.js` | `getAsset(rodzaj, nazwa)`, `saveAsset`, `listAssets`, `ASSET_KINDS` (morze, ląd, pogoda, wygląd kamery, niebo kosmosu, UI gry, materiał, roślina, skała, układ…) — zapisane w laboratoriach |
| Zachowania | `js/scene/behaviors.js` | `BEHAVIORS` (okręt, lot, jazda, chodzenie, ciąg, lądownik, orbita, przeładowarka, przedmiot, maszyna, bryła, zniszczenie, mechanika, Warsztat, trąba gracza, budowanie…), `behaviorOf(obiekt, powierzchnia)`; zachowanie (`signals` — lista sygnałów dla reguł gry): `create(obiekt, model, env)` → `{ step(dt, input, t), hud(), reset(), signals?(), actions?(), act?(), pointer?(typ, origin, dir, dy), hover?(origin, dir), save?(ctx), load?(stan, ctx), camera?(cam, target) }` (`camera` — kamera w oczach, gdy zachowanie ma `firstPerson`; `view: { dist, height }` — kamera za graczem na starcie gry; `pointer`: `'down'` z promieniem (zwraca `true`, gdy chwyta), potem `'move'` z promieniem i `dy`, na koniec `'up'` bez promienia — także przy anulowaniu gestu i utracie fokusu; zwolnienie musi znosić powtórzenie); `env` gry: `groundAt`, `windAt`, `items`, `destruct`, `tornadoControl` (trąba sceny bazowej), `camera`, `cameraPos`, `builtOf(id)` (model obiektu), `objects` — [opis](../behaviors/README.md) |
| Świat 3D | `js/engine/world.js` | renderer, scena bazowa (`js/scene/stage.js`: niebo, światło i pogoda, morze, ląd, jaskinia, kosmos), potok kamery (`js/render/sea/look.js`), modele z prefabrykatów z wersją daleką (LOD) i instancjami (`instancing.js`, prefabrykat z `instanced`), efekty |
| Gra | `js/engine/play.js` | pętla zachowań, gracz i kamera za nim, linia stanu, dźwięk sceny, muzyka, zmienna pogoda, bryły i zniszczenia, UI gry; stan gry `play.phase` (`menu` → `playing` ⇄ `paused` → `ended`; zdarzenie `phase`) |
| Wejście | `js/engine/input.js` | klawisze czynności z ustawień gracza (`js/core/settings.js`, `settings.keys`) → sterowanie |
| UI gry | `js/engine/play-ui.js`, `js/gameui/` | UI gry ze sceny (`env.ui`, zasób z laboratorium UI gry): menu, HUD, okna, dialogi; stan gracza i radar |
| Dźwięk | `js/audio/mixer.js`, `js/scene/sounds.js`, `js/scene/music.js` | mikser z szynami (muzyka, otoczenie, efekty, mowa, interfejs), źródła przy obiektach, muzyka sceny i akcji |
| Grafika gracza | `js/render/game-graphics.js`, `js/render/quality.js` | ustawienia grafiki z Opcji UI gry, poziom jakości silnika (LOD, tekstury, efekty, woda, cienie) |
| Jednostki | `js/core/units.js` | metr jako jednostka sceny, skala kosmosu, stałe fizyczne — jedno miejsce |
| Materiały w scenie | `js/scene/materials.js` | pole `materials` obiektu: `{ gniazdo: 'preset:rusty' \| zasób „material” }` — podmiana materiału gniazda modelu (MatKit; pierwsza rodzina — budowle); `materialSlots`, `materialChoices`, `applyMaterials` |
| Reguły gry | `js/scene/rules.js`, `js/engine/end-screen.js` | pole `rules` sceny: liczby gry (`vars`, `hud`), koniec (`end`), reguły gdy → jeśli → wtedy; w grze po zachowaniach, zdarzenia `signal`, `rule`, `var`, `win`, `lose`; `game.play.rules` — stan gry, `game.play.signalsOf(id)` — sygnały obiektu — [opis](../scene/rules.md) |
| Zapis gry | `js/scene/save.js`, `js/engine/game-save.js` | pole `save` sceny (sloty, zapis automatyczny, F5 / F9); `game.save(slot, napis)`, `game.restore(slot \| zapis)`, `game.saves()`; zachowania z `save()` / `load()`; zdarzenia `save`, `load` — [opis](../scene/save.md) |
| Teksty gry | `js/engine/i18n.js`, `js/core/lang.js` | linia stanu po angielsku i polsku; język — z paska menu albo `?lang=`, `gamelab.lang` |
| Stan jako dane | `js/core/plain.js` | `plain`, `pick`, `assignInto`, `put` — zapis i odtworzenie stanu zachowania (wektory, kwaterniony, tablice) |

## API sceny dla AI (edytor)

Polecenia JSON na scenie (`js/scene/api.js`, w edytorze: zakładka **API** w konsoli i `window.sceneApi`): `help`,
`describe`, `prefabs`, `add`, `set` (także `materials`), `materials`, `move`, `remove`, `env`, `assets`, `camera`, `load`, `play`, `stop`, `act`,
`actions`, `events`, `ui`, `effect`, `check` (lekarz sceny), `rules`, `rule`, `signals`, `vars` (reguły gry), `save`, `restore`, `saves`, `saveSettings` (zapis gry), `graphicsOptions` (katalog opcji grafiki gry: zakresy, presety, koszt, kiedy mają sens; `forScene` — te, które pasują do sceny)… Pełna lista: `{ "cmd": "help" }`. Przewodnik dla AI:
[ai.md](ai.md). Scena złożona przez API zapisuje się w przeglądarce — **Graj jako gra** (albo `play.html?saved`) gra ją
bez edytora.
