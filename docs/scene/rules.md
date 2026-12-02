# Reguły gry jako dane — propozycja do akceptacji

> **Stan: propozycja (2026-12-02), nic z tego nie jest zbudowane.** Właściciel czyta, poprawia i akceptuje; budowa
> (punkt 6 listy) — dopiero według zaakceptowanej wersji. Miejsca do decyzji są oznaczone **❓**.

## Po co

Na schemacie silnika ([`../guides/engine-architecture.md`](../guides/engine-architecture.md)) jest moduł **Rules**:
reguły całej gry, nie jednego obiektu. Dziś scena ma obiekty z zachowaniami (statek lata, maszyna się kręci), ale nic
nie mówi, **o co chodzi w grze**: kiedy wygrana, kiedy przegrana, za co punkty, jaki cel, ile czasu.

Reguły:
- **słuchają** tego, co dzieje się w grze (zdarzenia, czas, położenie obiektów, stan gry),
- **sprawdzają** warunki,
- **wykonują** skutki (wygrana, przegrana, punkty, napis, efekt, dźwięk, muzyka, akcja obiektu).

Czym reguły **nie są**: nie zastępują zachowań (ruch, fizyka, sterowanie zostają w `js/behaviors/`) i nie liczą
fizyki — fizyka musi zostać prawdziwa, reguła tylko patrzy na jej wynik.

## ❓ Gdzie leżą reguły

| | Możliwość | Plusy | Minusy |
|---|---|---|---|
| **A** | **W scenie** — pole `rules` obok `env` i `objects` | scena = gotowa mała gra; jeden plik; reguła wskazuje obiekty sceny po nazwie | ten sam zestaw (np. „wyścig na czas”) trzeba kopiować do każdej sceny |
| **B** | **Zasób z nazwą** (jak morze z laboratorium wody) — scena wskazuje go w `env.rules` | jeden zestaw dla wielu scen | reguły wskazują obiekty, których w innej scenie może nie być; potrzebne miejsce, gdzie się je tworzy |
| **C** | **Oba** — własne reguły sceny + podpinane zestawy z zasobów (`rules.use: ["Wyścig na czas"]`) | elastyczne | najwięcej pracy |

Propozycja: **A teraz**, a zapis od razu taki, żeby **C** dało się dodać później bez zmiany formatu (pole `use`
zarezerwowane, zestaw z zasobu wskazuje obiekty przez rolę albo prefabrykat, nie przez nazwę).

## Format (w scenie)

```json
"rules": {
  "vars": { "score": 0, "lives": 3 },
  "hud": ["score", "lives", "time"],
  "list": [
    { "name": "Wiązka na fotodiodzie",
      "when": { "signal": "lit", "object": "Light" },
      "then": [ { "win": "Wiązka trafiła w fotodiodę!" } ] },
    { "name": "Koniec czasu",
      "when": { "time": 90 },
      "then": [ { "lose": "Koniec czasu" } ] },
    { "name": "Pompa ruszyła",
      "when": { "signal": "running", "object": "Water" }, "once": true,
      "then": [ { "add": "score", "value": 10 }, { "cmd": "ui", "banner": "+10 pkt" } ] }
  ]
}
```

Nazwy pól po angielsku, jak reszta formatu sceny (`env`, `objects`, `prefab`); teksty dla gracza — w języku sceny.

### Stan gry — `vars` i `hud`

- `vars` — liczby gry z wartością na start (punkty, życia, licznik celów). Na każde ▶ Graj wracają do startu.
- `time` — czas gry w sekundach, zawsze jest (nie trzeba go zakładać).
- `hud` — które liczby pokazać graczowi: w UI gry sceny (`env.ui`, laboratorium UI gry), a bez niego — w linii stanu
  silnika (jak dziś obroty maszyny).

### Reguła

| Pole | Co | |
|---|---|---|
| `name` | nazwa reguły (w edytorze, w dzienniku) | |
| `when` | **wyzwalacz** — jeden: co ją budzi | lista niżej |
| `if` | **warunki** — wszystkie muszą być spełnione w chwili wyzwolenia (nieobowiązkowe) | lista niżej |
| `then` | **skutki** — wykonane po kolei | lista niżej |
| `once` | `true` — tylko raz w rozgrywce (domyślnie: za każdym razem) | |
| `off` | `true` — wyłączona na start (włącza ją inna reguła) | |

### Wyzwalacze — `when`

| Wyzwalacz | Przykład | Skąd silnik to wie |
|---|---|---|
| start gry | `{ "start": true }` | pętla gry (▶ Graj) |
| czas | `{ "time": 90 }` — po 90 s; `{ "every": 10 }` — co 10 s | zegar gry |
| akcja obiektu | `{ "action": "fire", "object": "Ship" }` | jest: zdarzenie `action` (`js/core/events.js`) |
| wybór w dialogu | `{ "choice": "Tak" }` | jest: zdarzenie `ui` (UI gry) |
| efekt | `{ "effect": "explosion" }` | jest: zdarzenie `effect` |
| zbliżenie | `{ "near": "Ship", "to": "Station", "dist": 50 }`; `to` — obiekt albo `[x,y,z]` m | położenie obiektów w pętli gry |
| oddalenie | `{ "far": "Ship", "from": "Station", "dist": 500 }` | jw. |
| sygnał zachowania | `{ "signal": "lit", "object": "Light" }` | **nowe**: zachowanie zgłasza sygnał (niżej) |
| liczba gry | `{ "var": "score", "op": ">=", "value": 100 }` | stan gry |

**Sygnały zachowań (nowe)** — żeby reguła wiedziała, co robi maszyna albo pojazd, zachowanie zgłasza zdarzenie
`signal` na szynie: `{ object, signal, value }`. Każde zachowanie deklaruje swoje sygnały (jak dziś akcje), np.
Warsztat: `running` (silnik się kręci), `lit` (fotodioda oświetlona), `full` (wiadro pełne), `limit` (krańcówka);
układ silnika: `running`, `overload`; przeładowarka: `holding`; zniszczenie budynku: `collapsed`. Lista sygnałów —
w opisie zachowania i w API (`{"cmd":"signals","name":"Light"}`).

### Warunki — `if`

Te same rodzaje co wyzwalacze, które da się sprawdzić w danej chwili: `var`, `near`, `far`, `time` (`{ "time": [0, 30] }`
— w pierwszych 30 s), `signal` (sygnał trwa: `{ "signal": "running", "object": "Motor" }`).

### Skutki — `then`

| Skutek | Przykład |
|---|---|
| wygrana | `{ "win": "Brawo!" }` |
| przegrana | `{ "lose": "Koniec czasu" }` |
| liczba gry | `{ "add": "score", "value": 10 }`, `{ "set": "lives", "value": 0 }` |
| reguła | `{ "enable": "Etap 2" }`, `{ "disable": "Koniec czasu" }` |
| opóźnienie | `{ "wait": 2 }` — następne skutki po 2 s |
| polecenie API w grze | `{ "cmd": "ui", "banner": "…" }`, `{ "cmd": "effect", … }`, `{ "cmd": "sound", … }`, `{ "cmd": "music", … }`, `{ "cmd": "act", … }`, `{ "cmd": "camera", … }` — te same polecenia co w API dla AI (`js/scene/api.js`), tylko te, które działają w czasie gry |

Wygrana i przegrana: zdarzenie `win` / `lose` na szynie, ekran końca (UI gry sceny albo prosty ekran silnika: napis,
liczby z `hud`, „Zagraj jeszcze raz”). ❓ Czy po końcu zachowania się zatrzymują (gra stoi), czy scena żyje dalej pod
ekranem końca?

## Przebieg w grze

1. ▶ Graj: liczby gry na start, reguły z `off` wyłączone, wyzwalacz `start`.
2. Co klatkę, **po zachowaniach** (fizyka już policzona): zegar, zbliżenia, liczby gry; zdarzenia z szyny (akcje,
   sygnały, dialog, efekty) — od razu, gdy przyjdą.
3. Reguła wyzwolona → warunki → skutki po kolei (z `wait`). Każde wykonanie — wpis w dzienniku (konsola) i zdarzenie
   `rule` na szynie (API: `{"cmd":"events"}`).
4. Stop: wszystko wraca; reguły nie zmieniają danych sceny (tylko stan gry w pamięci).

Gdzie w kodzie: `js/scene/rules.js` (bez Three.js i DOM — dane, sprawdzanie, wykonanie; jak lekarz sceny),
podpięcie w pętli gry `js/engine/play.js`; strona gry `play.html` działa z regułami bez edytora.

## Edytor i API

- **Edytor sceny**: okno „Reguły” — lista reguł (włącz / wyłącz, kolejność), dodawanie z gotowych wzorów (wygrana na
  czas, punkty za akcję, cel: dotrzyj do obiektu), pola wyzwalacza / warunków / skutków z listami do wyboru
  (obiekty sceny, sygnały ich zachowań, zmienne), podgląd JSON. ❓ Pierwszy krok: okno od razu czy najpierw tylko API?
- **API dla AI**: `{"cmd":"rules"}` — odczyt; `{"cmd":"rules","set":{…}}` — całe reguły; `{"cmd":"rule","add":{…}}`,
  `{"cmd":"rule","remove":"Koniec czasu"}`; `{"cmd":"signals","name":"…"}` — sygnały obiektu; w grze
  `{"cmd":"vars"}` — stan gry.
- **Lekarz sceny** (`js/scene/doctor.js`): reguła wskazuje obiekt, którego nie ma; sygnał, którego zachowanie obiektu
  nie zgłasza; zmienna spoza `vars`; skutek `cmd` niedozwolony w grze; reguła, której nic nie wyzwoli (`off` i nikt jej
  nie włącza).

## Przykład — scena „Warsztat”

```json
"rules": {
  "vars": { "score": 0 },
  "hud": ["score", "time"],
  "list": [
    { "name": "Start", "when": { "start": true }, "then": [ { "cmd": "ui", "banner": "Uruchom trzy maszyny w 2 minuty" } ] },
    { "name": "Silnik", "when": { "signal": "running", "object": "Motor and wiring" }, "once": true, "then": [ { "add": "score", "value": 1 } ] },
    { "name": "Woda", "when": { "signal": "full", "object": "Water" }, "once": true, "then": [ { "add": "score", "value": 1 } ] },
    { "name": "Światło", "when": { "signal": "lit", "object": "Light" }, "once": true, "then": [ { "add": "score", "value": 1 } ] },
    { "name": "Wygrana", "when": { "var": "score", "op": ">=", "value": 3 }, "then": [ { "win": "Wszystkie maszyny działają!" } ] },
    { "name": "Czas", "when": { "time": 120 }, "then": [ { "lose": "Czas minął" } ] }
  ]
}
```

## Poza zakresem (na potem)

- Zmiany obiektów w czasie gry (pojawienie się, zniknięcie, przesunięcie) — dziś polecenia zmieniające scenę są w grze
  zablokowane; osobna decyzja.
- Role graczy i sieć (patogen i lekarz) — moduł Network.
- Zapis stanu gry (Save/Load) i statystyki obiektów (HP, modyfikatory) — „System statystyk i stanu gry” w `TODO.md`;
  `vars` są pierwszym krokiem w tę stronę.
- Zestawy reguł z zasobów (możliwość C).

## ❓ Do decyzji — zebrane

1. Gdzie leżą reguły: A (scena), B (zasób), C (oba) — propozycja: A teraz, format gotowy na C.
2. Po wygranej / przegranej: gra stoi czy scena żyje pod ekranem końca.
3. Pierwszy krok w edytorze: okno „Reguły” od razu czy najpierw tylko API.
4. Sygnały zachowań: na start Warsztat i układ silnika, czy od razu wszystkie zachowania.
5. Czy coś dodać albo usunąć z wyzwalaczy, warunków i skutków.
