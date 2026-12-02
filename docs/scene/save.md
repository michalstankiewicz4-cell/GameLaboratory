# Zapis stanu gry (Save/Load) — propozycja do akceptacji

> **Stan: propozycja (2026-12-02), nic z tego nie jest zbudowane.** Właściciel czyta, poprawia i akceptuje; budowa —
> według zaakceptowanej wersji. Miejsca do decyzji są oznaczone **❓**.

## Po co i czego to nie dotyczy

Zapis rozgrywki: gracz przerywa grę i wraca do niej później — ta sama scena, obiekty tam, gdzie były, te same liczby
gry, te same reguły już wykonane. Moduł **Save/Load** na schemacie silnika
([`../guides/engine-architecture.md`](../guides/engine-architecture.md)).

Już się zapisuje i **zostaje osobno** (nie należy do zapisu gry):
- scena w edytorze (dane sceny — `gameLab.scene.v1`, plik sceny),
- ustawienia gracza (grafika, klawisze, mysz, głośność — `js/core/settings.js`),
- zasoby z laboratoriów (`js/scene/assets.js`).

Zapis gry to **stan rozgrywki na scenie**, nie scena: scena się nie zmienia, zapis mówi, gdzie co jest w danej chwili.

## Co się zapisuje

```json
{ "format": "gamelab-save", "version": 1,
  "scene": { "name": "Warsztat", "id": "workshop", "hash": "a91f…" },
  "savedAt": "2026-12-02T06:10:00Z", "label": "Przed bramą", "phase": "playing", "time": 312.4,
  "player": "o12ab…",
  "rules": { "vars": { "score": 7 }, "fired": ["Silnik"], "off": ["Etap 2"], "ended": null },
  "objects": {
    "o12ab…": { "pos": [12.3, 0, -4.1], "quat": [0, 0.38, 0, 0.92], "state": { "v": [3.1, 0, 0.4], "throttle": 0.6 } },
    "o34cd…": { "pos": […], "quat": […], "state": { … } } },
  "ui": { "trees": { "Research": { "levels": { … }, "spent": 40 } } } }
```

| Część | Co | Skąd |
|---|---|---|
| `scene` | która scena: nazwa, `id` gotowej sceny (gdy jest), skrót danych sceny (`hash`) | dane sceny |
| `time`, `phase` | czas gry, stan gry (`playing` / `paused`) | `js/engine/play.js` |
| `player` | którym obiektem gra gracz | gra |
| `rules` | liczby gry, reguły już wykonane (`once`), wyłączone, koniec | `js/scene/rules.js` (`state()` + nowe `load()`) |
| `objects` | dla każdego obiektu z zachowaniem: położenie i obrót modelu + stan zachowania | zachowania — nowe `save()` / `load(stan)` |
| `ui` | drzewka ulepszeń UI gry (kupione węzły, wydane punkty) | `js/gameui/` — `ui.tree(nazwa).toJSON()` / `load()` (już są) |

### Stan zachowań — `save()` / `load()`

Każde zachowanie dostaje dwie nieobowiązkowe funkcje: `save()` → zwykły JSON (prędkości, dźwignie, stan symulacji)
i `load(stan)`. Bez nich zapisuje się samo położenie i obrót (po wczytaniu obiekt stoi tam, gdzie był, z prędkością 0).
Fizyka zostaje prawdziwa: wczytanie ustawia stan symulacji, nie dopisuje warunków.

❓ **Zakres pierwszej wersji** — propozycja w dwóch krokach:
1. **Najpierw:** reguły, czas, położenie i obrót wszystkich obiektów, pełny stan zachowań ruchu (okręt, lot, jazda,
   chodzenie, mała jednostka, ciąg, lądowanie, orbita, budowa — ich stan to kilka liczb), drzewka UI gry.
2. **Potem:** stany złożone — świat przedmiotów złomowiska (bryły, maszyny), zniszczenia budynków (które części pękły,
   gruz), maszyny Warsztatu i układ silnika (obwód, zbiorniki, wiadra), przeładowarka z ładunkiem. Do tego czasu ich
   obiekty wracają po wczytaniu do stanu ze sceny (z ostrzeżeniem w dzienniku).

## Gdzie i ile

- W tej przeglądarce (`localStorage`, klucz `gameLab.save.<scena>.<slot>`), jak reszta zapisów silnika.
- ❓ **Sloty:** propozycja — 3 sloty gracza + 1 zapis automatyczny.
- **Plik:** eksport zapisu do pliku `.json` i wczytanie z pliku (zapis przenosi się na inny komputer — jak plik sceny).
- ❓ **Zapis automatyczny — kiedy:** propozycja — przy wejściu w pauzę i przy skutku reguły `save` (punkt kontrolny,
  np. „po etapie 1”); bez zapisu co N minut.

## Jak gracz zapisuje i wczytuje

- **UI gry sceny** (laboratorium UI gry): nowe akcje przycisków `save:<slot>`, `load:<slot>`, `continue` (najnowszy
  zapis tej sceny) i gotowy ekran `"saves": "standard"` (sloty z datą, czasem gry i nazwą — jak dziś gotowe ekrany
  grafiki i sterowania). Przykład „Space command” ma już „Continue” — dostałby `continue`.
- **Strona gry bez UI gry:** ❓ propozycja — klawisze F5 (szybki zapis) i F9 (szybkie wczytanie), wpis w klawiszologii
  (`ui/data/keys.js`).
- **Reguły:** nowy skutek `{ "save": "Punkt kontrolny" }` (zapis automatyczny z etykietą).
- **API dla AI:** `{"cmd":"save","slot":1}`, `{"cmd":"restore","slot":1}`, `{"cmd":"saves"}` — w czasie gry.
- **Edytor:** ▶ Graj też zapisuje i wczytuje (te same sloty co strona gry dla tej sceny).

## Gdy scena się zmieniła

Zapis pamięta skrót danych sceny. Jeśli scena jest inna niż w chwili zapisu (ktoś ją edytował):
- obiekty o tych samych `id` dostają swój stan, nowe zostają jak w scenie, brakujących się nie odtwarza,
- reguły — po nazwach,
- gracz widzi ostrzeżenie („Scena zmieniła się od zapisu — część stanu pominięta”), dziennik — co pominięto.

❓ Albo prościej: zapis do innej wersji sceny się nie wczytuje (komunikat i tyle).

## Gdzie w kodzie

- `js/scene/save.js` — format, sprawdzanie (`normalizeSave`), zbieranie i odtwarzanie (bez Three.js i DOM: dane +
  haki gry), skrót sceny.
- `js/engine/play.js` — `save(slot)`, `restore(slot)`, `saves()`; `js/engine/game.js` — to samo w `window.game`.
- Zachowania — `save()` / `load()` w `js/scene/behaviors.js` (krok 1), potem w złożonych (krok 2).
- `js/gameui/` — akcje `save:` / `load:` / `continue`, gotowy ekran `saves`.
- Lekarz sceny — nic nowego (zapis to nie scena).

## ❓ Do decyzji — zebrane

1. Zakres pierwszej wersji: dwa kroki jak wyżej (najpierw ruch, reguły, drzewka; potem złożone światy)?
2. Sloty: 3 + automatyczny?
3. Zapis automatyczny: przy pauzie i skutkiem reguły `save` (bez zapisu co N minut)?
4. Klawisze F5 / F9 na stronie gry bez UI gry?
5. Zmieniona scena: wczytać, co pasuje (z ostrzeżeniem), czy odmówić?
