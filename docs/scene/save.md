# Zapis stanu gry (Save/Load)

> **Stan: zbudowany (program 0.140.0).** Propozycja z 2026-12-02 zaakceptowana przez właściciela z decyzjami niżej.

## Decyzje właściciela (2026-12-02)

1. **Zakres:** wszystko od razu („chyba można wszystko”) — ruch, reguły, drzewka UI gry **i** złożone światy: przedmioty
   złomowiska, maszyny, przeładowarka z ładunkiem, zniszczenia budynków, układ silnika, maszyny Warsztatu.
2. **Sloty** — do wyboru: autor sceny ustawia liczbę slotów gracza (0–9; domyślnie 3); zapis automatyczny i szybki
   zapis są zawsze.
3. **Zapis automatyczny** — do wyboru: przy pauzie, przy skutku reguły `save` (punkt kontrolny), co n s gry (domyślnie
   pauza i reguła).
4. **Klawisze F5 / F9** — do wyboru (domyślnie włączone).
5. **Zmieniona scena** — bez odpowiedzi; przyjęte domyślne z propozycji: **wczytać, co pasuje, z ostrzeżeniem**.

## Po co i czego to nie dotyczy

Gracz przerywa grę i wraca do niej później — ta sama scena, obiekty tam, gdzie były, te same liczby gry, te same reguły
już wykonane. Moduł **Save/Load** na schemacie silnika ([`../guides/engine-architecture.md`](../guides/engine-architecture.md)).

Już się zapisuje i **zostaje osobno** (nie należy do zapisu gry): scena w edytorze (`gameLab.scene.v1`, plik sceny),
ustawienia gracza (`js/core/settings.js`), zasoby z laboratoriów (`js/scene/assets.js`). Zapis gry to **stan rozgrywki
na scenie**, nie scena — dane sceny się nie zmieniają.

## Format

```json
{ "format": "gamelab-save", "version": 1,
  "scene": { "name": "Workshop", "key": "workshop", "hash": "a91f03c2" },
  "slot": "1", "label": "Before the gate", "savedAt": "2026-12-02T06:10:00Z", "phase": "playing", "time": 312.4,
  "player": "o12ab…", "camera": { "pos": [12, 8, 20], "target": [0, 2, 0] },
  "rules": { "vars": { "score": 7 }, "time": 312.4, "ended": null, "fired": ["Engine"], "off": ["Stage 2"], "edge": [], "every": {}, "queue": [] },
  "weather": { "elapsed": 312.4, "forces": [{ "t": 120, "id": "storm", "s": 30 }] },
  "objects": { "o12ab…": { "behavior": "ship", "state": { "s": { "x": 12.3, "z": -4.1, "vf": 3.1 } } } },
  "worlds": { "items": { "list": [ … ], "gone": [ … ] }, "destruct": { "t": 40.2, "b": [ … ], "f": [ … ] } },
  "ui": { "trees": { "Research": { "levels": { … }, "spent": 40 } }, "points": { "credits": 120 } } }
```

| Część | Co | Skąd |
|---|---|---|
| `scene` | nazwa, klucz w magazynie, skrót danych sceny (FNV-1a) | `js/scene/save.js` (`sceneKey`, `sceneHash`) |
| `time`, `phase`, `player`, `camera` | czas gry, stan gry, kim gra gracz, kamera | `js/engine/play.js` |
| `rules` | liczby gry, czas, koniec, reguły wykonane i wyłączone (po nazwach), zbocza, zegary `every`, skutki czekające po `wait` | `js/scene/rules.js` (`save()` / `load()`) |
| `weather` | czas zmiennej pogody (cykl i cyklon są deterministyczne — wczytanie przewija je naprzód) i wymuszenia `force()` (chwila, pogoda, czas przejścia — wczytanie przewija do każdego i wymusza je znowu); `conditions` — wilgotność i śnieg na wysokościach ([`conditions.md`](conditions.md)) | `js/scene/weather.js` (`save`, `restore`) |
| `objects` | stan zachowania każdego obiektu | zachowania — `save()` / `load(stan)` |
| `worlds.items` | przedmioty złomowiska: ze sceny (po id obiektu) i powstałe w grze (sztabki, zgniecione puszki — rodzaj, wariant, masa): położenie, obrót, prędkości, zgniecenie, ciepło, sen, trzymanie w chwytaku; przedmioty zabrane | `js/engine/game-save.js` |
| `worlds.destruct` | budynki z części: stan każdej części (stoi / pęknięta z kawałkami / spada / nie ma, wytrzymałość, zwęglenie) i bryły odłamków (do 3000); budynek po id obiektu sceny (`o`), zapis bez id — tylko do niezmienionej sceny; budynek o innej liczbie części jest pomijany z ostrzeżeniem | `js/behaviors/land/destruct/world.js` (`save()` / `load()`) |
| `ui` | drzewka ulepszeń UI gry i punkty, z których się je kupuje | `js/gameui/` (`ui.tree(nazwa).toJSON()` / `load()`) |

### Stan zachowań

Każde zachowanie może mieć `save()` → zwykły JSON i `load(stan)`; bez nich gra zapisuje jego `state` (stan symulacji)
i odtwarza go w miejscu. Fizyka zostaje prawdziwa: wczytanie ustawia stan symulacji, nie dopisuje warunków.

| Zachowanie | Co zapisuje |
|---|---|
| okręt, chodzenie, orbita | stan symulacji (`state`) |
| lot, jazda, mała jednostka, ciąg, lądowanie | stan symulacji + dźwignia gazu, zanurzenie (nurek), czas animacji, część robocza (drzwi, właz, rampa), przełączane akcje statku |
| budowa | postęp budowy |
| przeładowarka | jazda, hydraulika (obrót, wysięgnik, ramię, ugięcie), wahadło chwytaka, szczęki, zawieszenie, trzymane przedmioty (indeks) i gruz (`d` + numer bryły w `worlds.destruct.f`) |
| przedmiot | — (w `worlds.items`) |
| maszyna złomowiska | zgniatarki: stan prasy i drzwi, licznik; piec na papier: liczniki; piec indukcyjny: zasilanie, przechył, kąpiel (objętość, skład); linia odlewnicza: metal w formach, położenie form, krople w rynnie, rozdzielacz |
| zniszczenie | — (w `worlds.destruct`) |
| plac budowy | elementy na płycie (jak zasób `masonry`), narzędzie, obrót; tynk i farba — bez zapisu (jak w laboratorium) |
| trąba gracza | położenie i prędkość, zjedzona objętość (promień), liczniki, przedmioty w wirze (indeksy świata przedmiotów), zjedzone drzewa i drzewa wyrwane: miejsce, obrót, prędkość i to, czy niesie je wir, czy leżą (właściciel, 2026-12-28); odłamki w wirze po wczytaniu spadają |
| mechanika (układ silnika) | fizyka napędu (kąty i prędkości elementów, faza i poślizg połączeń), urządzenia instalacji (wyłączniki, przyciski, grzybek, przełącznik, potencjometr, falownik), stycznik i napięcia obwodu |
| maszyna Warsztatu | napęd (kąt i prędkość silnika), styczniki, urządzenia (`api.save()`), poziomy w zbiornikach i wiadrach, obroty pomp, źródła światła, zawory, „Uruchom” |

Urządzenia ControlKit (`js/models/mech/controls.js`, lustro, monitor) mają `api.save()` / `api.load(stan)`.

## Gdzie i ile

- W tej przeglądarce: `localStorage`, klucz `gameLab.save.<scena>.<slot>` (scena — `~<uid>`, gdy ma identyfikator `uid`, więc
  zmiana nazwy nie gubi zapisów; bez `uid` — nazwa małymi literami z myślnikami; edytor i strona gry dzielą sloty tej samej sceny). `uid` dostaje
  scena z „Nowa scena” (edytor, polecenie API `new`) i zostaje w pliku sceny — dwie różne sceny o tej samej nazwie nie
  dzielą zapisów. Gotowe sceny mają stały `uid` i stałe identyfikatory obiektów, więc ich zapisy nie zależą
  od nazwy ani języka. Sceny bez `uid` (starsze pliki) — klucz z samej nazwy.
  Zapisy pod starszymi kluczami (`<nazwa>~<uid>`, sama nazwa gotowej sceny) nadal się wczytują; nowy zapis w tym slocie je zastępuje.
- Slot ma jedną postać: `"1"`…`"9"`, `"quick"`, `"auto"` (nie `"01"`).
- Gdy stan któregoś obiektu nie da się zebrać, zapis zwraca błąd z jego nazwą, a slot zostaje, jaki był.
- Po wczytaniu sygnał, który trwał w chwili zapisu, nie wyzwala reguł drugi raz. Reguła dodana po zapisie zostaje taka, jak w scenie;
  zmieniona nie kończy skutków, na które czekała (ostrzeżenie).
- Zablokowana pamięć przeglądarki (ciasteczka i dane stron wyłączone): gra działa bez zapisów — lista slotów pusta,
  zapis zwraca błąd.
- Wczytanie: świat przedmiotów z zapisu jest sprawdzany (`normalizeSave`: wpisy z liczbami położenia, obrotu
  i prędkości; zły wpis jest pomijany z ostrzeżeniem, a jego miejsce na liście zostaje, bo zachowania wskazują
  przedmioty numerem); błąd w trakcie odtwarzania zatrzymuje grę i zwraca `{ ok: false, error }` — gra nie
  zostaje wczytana w połowie.
- Sloty: `auto` (zapis automatyczny), `quick` (szybki zapis, F5) i `1`…`n` (gracz; n z ustawień sceny).
- Plik: zapis z API (`{"cmd":"save","data":true}`, `game.save(slot, napis, true)`) to obiekt `gamelab-save` — można go
  zapisać do pliku i wczytać `{"cmd":"restore","data":…}` / `game.restore(zapis)`.
- Duży świat zniszczeń to setki kB (odłamki); przy pełnej pamięci przeglądarki zapis zwraca błąd „pamięć przeglądarki
  jest pełna” i niczego nie nadpisuje.

## Ustawienia zapisu w scenie

Pole `save` sceny (`js/scene/scene-data.js`; brak — domyślne), w edytorze: okno **Reguły → Zapis gry**, w API —
`saveSettings`:

```json
"save": { "slots": 3, "auto": ["pause", "rule"], "every": 300, "keys": true }
```

| Pole | Co |
|---|---|
| `slots` | sloty gracza 0–9 |
| `auto` | kiedy zapis automatyczny: `pause` (wejście w pauzę), `rule` (skutek reguły `save`), `every` (co `every` s gry) |
| `every` | s gry między zapisami automatycznymi (≥ 30) |
| `keys` | F5 — szybki zapis, F9 — szybkie wczytanie (w grze, na stronie gry i w ▶ Graj) |

## Jak gracz zapisuje i wczytuje

- **UI gry sceny** (laboratorium UI gry): akcje przycisków `save:<slot>`, `load:<slot>`, `continue` (najnowszy zapis
  sceny) i gotowy ekran `"saves": "standard"` — sloty z nazwą, datą, czasem gry i napisem, przyciski Zapisz / Wczytaj
  (pozycja ekranu `{ "type": "saves", "mode": "save" | "load" }` — sam zapis albo samo wczytanie). Stan UI `saves`
  ustawia gra. Przykłady „Space command” (Continue → `continue`, pauza → Save / Load) i „Scene play” mają ten ekran.
- **Klawisze:** F5 / F9 (gdy scena ich nie wyłączyła; klawiszologia — `ui/data/keys.js`).
- **Reguły:** skutek `{ "save": "Checkpoint" }` — zapis automatyczny z napisem (gdy `save.auto` ma `rule`).
- **API dla AI:** `{"cmd":"save","slot":"1","label":"…"}`, `{"cmd":"restore","slot":"1"}`, `{"cmd":"saves"}` — w czasie
  gry; `{"cmd":"saveSettings", …}` — ustawienia sceny.
- **Silnik:** `game.save(slot, napis)`, `game.restore(slot | zapis)`, `game.saves()`; zdarzenia `save`, `load` na szynie.
- Wynik zapisu i wczytania gracz widzi na pasku UI gry albo w linii stanu („Zapisano: Slot 1”).

## Jak działa wczytanie

1. Gra zatrzymuje się i startuje od nowa (modele ze sceny, reguły bez reguł „start”), gracz steruje obiektem z zapisu.
2. Kolejno: świat przedmiotów (indeksy dla trzymanych przedmiotów), świat zniszczeń, zachowania, reguły, pogoda,
   drzewka UI gry, kamera.
3. Jedna bardzo krótka klatka (0,1 ms) — zachowania ustawiają modele ze stanu; menu UI gry zamknięte, gra trwa.

## Gdy scena się zmieniła

Zapis pamięta skrót danych sceny. Jeśli scena jest inna niż w chwili zapisu: obiekty o tych samych `id` i tym samym
zachowaniu dostają swój stan, nowe zostają jak w scenie, brakujących się nie odtwarza; reguły — po nazwach; liczby gry —
tylko te, które są w `rules.vars`; świat zniszczeń — tylko gdy budynki są te same. Gracz widzi „Scena zmieniła się od
zapisu — część stanu pominięta”, dziennik — co pominięto.

## Ograniczenia

- Drobny gruz (okruchy przy pękaniu, tylko do oglądania) i krople metalu w powietrzu nad rynną — bez zapisu.
- Trąba powietrzna / tornado z pogody wraca do miejsca startu (jej ruch nie jest w zapisie).
- Odłamki budynków — do 3000 brył (reszta znika jak pył).
- Wczytanie tworzy grę od nowa — dźwięki i muzyka zaczynają od początku.
- Zapis w stanie końca z `rules.end: 'stop'` jest niedostępny (gra stoi pod ekranem końca).

## Gdzie w kodzie

- `js/scene/save.js` — format, sprawdzanie (`normalizeSave`), ustawienia sceny, magazyn slotów; bez Three.js i DOM.
- `js/core/plain.js` — zbieranie i odtwarzanie danych (`plain`, `assignInto`, `pick`, `put`), wspólne dla gry i zachowań.
- `js/engine/game-save.js` — zbieranie i odtwarzanie (`collectSave`, `applySave`), świat przedmiotów.
- `js/engine/play.js` — `save(slot)`, `restore(slot | zapis)`, `saves()`, zapis automatyczny, F5 / F9, akcje UI gry;
  `js/engine/game.js` — to samo w `window.game`.
- Zachowania — `save()` / `load()` w `js/scene/behaviors.js`, `js/scene/mechanics.js`, `js/scene/workshop.js`,
  `js/behaviors/land/grapple.js`, `machines/machines.js`, `mech/physics.js`, `mech/workshop/*.js`, `destruct/world.js`,
  `tornado-player.js`.
- `js/gameui/` — akcje `save:` / `load:` / `continue`, gotowy ekran `saves` (`STD_SCREENS`, `screens.js`).
- Edytor — okno Reguły, sekcja „Zapis gry” (`editor/js/ui/rules-panel.js`); API — `js/scene/api.js`.
