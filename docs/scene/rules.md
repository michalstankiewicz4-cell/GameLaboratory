# Reguły gry jako dane — propozycja do akceptacji

> **Stan: zaakceptowane i zbudowane (2026-12-02, program 0.136.0).** Decyzje właściciela (2026-12-02): 1 — reguły
> w scenie, zapis gotowy na zestawy z zasobów (A teraz, C później); 2 — koniec gry do wyboru (`rules.end`: gra stoi albo
> scena żyje dalej; na ekranie końca gracz ma też „Graj dalej”, gdy scena żyje); 3 — okno „Reguły” w edytorze od razu;
> 4 — sygnały wszystkich zachowań; 5 — wyzwalacze, warunki i skutki bez zmian. Kod: `js/scene/rules.js` (dane,
> sprawdzanie, wykonanie), gra `js/engine/play.js` (sygnały, reguły po zachowaniach, ekran końca `js/engine/end-screen.js`),
> okno `editor/js/ui/rules-panel.js`, API `rules` · `rule` · `signals` · `vars`, lekarz sceny (kody `rule-…`).
> Miejsca oznaczone **❓** to pytania z propozycji — odpowiedzi wyżej.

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

Decyzja: **A teraz**, a zapis od razu taki, żeby **C** dało się dodać później bez zmiany formatu (pole `use`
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
- `time` — czas gry w sekundach, zawsze jest (nie trzeba go zakładać); tylko do odczytu — reguła, która chce go ustawić,
  dostaje błąd w sprawdzeniu sceny. Warunki i odczyty `time` biorą chwilę wyzwolenia, nie koniec klatki.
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

Bez pola `when` reguła rusza na starcie. Gdy `when`, `if` albo skutek w `then` jest podany, ale nie da się go odczytać (literówka w nazwie, `every: 0`),
reguła jest wyłączona i dostaje pole `bad` (np. `["when", "if 2"]`). Po poprawieniu trzeba ją włączyć (`off: false`). Skutek `enable`
innej reguły jej nie włączy.

| Wyzwalacz | Przykład | Skąd silnik to wie |
|---|---|---|
| start gry | `{ "start": true }` | pętla gry (▶ Graj) |
| czas | `{ "time": 90 }` — po 90 s; `{ "every": 10 }` — co 10 s (okres krótszy niż klatka — kilka uruchomień w klatce, najwyżej 10; reszta zaległości przepada) | zegar gry |
| akcja obiektu | `{ "action": "fire", "object": "Ship" }` | jest: zdarzenie `action` (`js/core/events.js`) |
| wybór w dialogu | `{ "choice": "Tak" }` — tekst odpowiedzi albo jej numer od zera (`"0"`); zamknięcie okna bez wyboru nie wyzwala | jest: zdarzenie `ui` (UI gry) |
| efekt | `{ "effect": "explosion" }` | jest: zdarzenie `effect` |
| zbliżenie | `{ "near": "Ship", "to": "Station", "dist": 50 }`; `to` — obiekt albo `[x,y,z]` m | położenie obiektów w pętli gry |
| oddalenie | `{ "far": "Ship", "from": "Station", "dist": 500 }` | jw. |
| sygnał zachowania | `{ "signal": "lit", "object": "Light" }` | **nowe**: zachowanie zgłasza sygnał (niżej) |
| liczba gry | `{ "var": "score", "op": ">=", "value": 100 }` | stan gry |

**Sygnały zachowań** — żeby reguła wiedziała, co robi maszyna albo pojazd: każde zachowanie deklaruje listę `signals`,
a w grze `signals()` → `{ nazwa: tak / nie }`; gra wysyła zdarzenie `signal` `{ object, name, signal, on }`, gdy któryś
się zmienia (wyzwalacz `signal` — zbocze z „nie” na „tak”). Lista w API: `{"cmd":"signals","name":"Light"}`.

| Zachowanie | Sygnały |
|---|---|
| okręt na wodzie | `moving`, `aground` |
| lot w atmosferze | `moving`, `airborne`, `stall`, `crashed` |
| chodzenie | `moving` |
| jazda po lądzie | `moving`, `inWater` |
| mała jednostka na wodzie | `moving`, `aground`, `submerged` (nurek pod wodą) |
| ciąg w próżni | `moving`, `thrusting` |
| lądowanie | `moving`, `landed`, `crashed` |
| budowa (moduł bazy) | `built` |
| orbita | `moving` |
| przeładowarka | `moving`, `closed` (chwytak zamknięty), `holding` (trzyma ładunek) |
| luźny przedmiot | `moving`, `gone` (zabrany ze świata: przetopiony, zgnieciony na nowy) |
| maszyna złomowiska | `working` (włączona któraś z przełączanych czynności) |
| bryła złomowiska | — (stoi, nie ma stanu) |
| zniszczenie budynku | `damaged` (pękła pierwsza część), `collapsed` (zniszczona co najmniej połowa) |
| trąba gracza | `moving`, `holding` (niesie coś w wirze) |
| plac budowy | `wet` (na murze jest mokry tynk albo farba) |
| układ silnika | `powered`, `running` (ponad 30 obr/min, gaśnie poniżej 15) |
| maszyna z Warsztatu | `powered`, `running`, `pumping`, `full` (wiadro w 95 %), `lit` (fotodioda), `limit` (krańcówka) |

`moving` — powyżej 0,5 m/s (chodzenie 0,3 m/s, przedmiot 0,2 m/s).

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
| opóźnienie | `{ "wait": 2 }` — następne skutki po 2 s od chwili wyzwolenia (albo od końca poprzedniego `wait`), niezależnie od liczby klatek |
| polecenie API w grze | `{ "cmd": "ui", "banner": "…" }`, `{ "cmd": "effect", … }`, `{ "cmd": "sound", … }`, `{ "cmd": "music", … }`, `{ "cmd": "act", … }`, `{ "cmd": "camera", … }` — te same polecenia co w API dla AI (`js/scene/api.js`), tylko te, które działają w czasie gry |
| zapis (punkt kontrolny) | `{ "save": "After stage 1" }` — zapis automatyczny z napisem, gdy scena chce go przy regule (`save.auto`: `rule`; [save.md](save.md)) |
| następna scena | `{ "next": "engine", "keep": ["score"] }` — gotowa scena (id jak w `js/scene/ready/scenes.js`); `keep` — liczby gry, które przechodzą do jej reguł (punkty między poziomami). Strona gry wczytuje ją i gra dalej; edytor zatrzymuje grę i mówi, dokąd reguła prowadzi (2026-12-02) |

Wygrana i przegrana: zdarzenie `win` / `lose` na szynie, ekran końca (UI gry sceny albo prosty ekran silnika: napis,
liczby z `hud`, „Zagraj jeszcze raz”). ❓ Czy po końcu zachowania się zatrzymują (gra stoi), czy scena żyje dalej pod
ekranem końca? **Decyzja: do wyboru** — pole `end`: `'stop'` (domyślnie: gra stoi pod ekranem końca) albo `'live'`
(scena żyje dalej; na ekranie końca także „Graj dalej”). Przyciski ekranu końca: „Zagraj jeszcze raz”, „Stop”.

## Przebieg w grze

1. ▶ Graj: liczby gry na start, reguły z `off` wyłączone, wyzwalacz `start`.
2. Co klatkę, **po zachowaniach** (fizyka już policzona): zegar, zbliżenia, liczby gry; zdarzenia z szyny (akcje,
   sygnały, dialog, efekty) — od razu, gdy przyjdą.
3. Reguła wyzwolona → warunki → skutki po kolei (z `wait`). Każde wykonanie — wpis w dzienniku (konsola) i zdarzenie
   `rule` na szynie (API: `{"cmd":"events"}`). Skutek może od razu wyzwolić następną regułę (`set`, `add`, `enable`):
   wykonuje się ona wtedy cała (do swojego `wait`), a dopiero po niej dalsze skutki pierwszej. Po końcu gry (`end: "stop"`)
   i po `next` nie idzie już żaden skutek, także czekający;
   pętla reguł (np. dwie reguły startowe włączające się nawzajem) zatrzymuje się po 200 uruchomieniach w jednej
   klatce — ostrzeżenie w dzienniku (raz na grę) z nazwami reguł z pętli.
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
- Statystyki obiektów (HP, modyfikatory) — „System statystyk i stanu gry” w `TODO.md`; `vars` są pierwszym krokiem
  w tę stronę. Zapis stanu gry jest (0.140.0): [save.md](save.md).
- Zestawy reguł z zasobów (możliwość C).

## ❓ Do decyzji — zebrane

1. Gdzie leżą reguły: A (scena), B (zasób), C (oba) — propozycja: A teraz, format gotowy na C.
2. Po wygranej / przegranej: gra stoi czy scena żyje pod ekranem końca.
3. Pierwszy krok w edytorze: okno „Reguły” od razu czy najpierw tylko API.
4. Sygnały zachowań: na start Warsztat i układ silnika, czy od razu wszystkie zachowania.
5. Czy coś dodać albo usunąć z wyzwalaczy, warunków i skutków.
