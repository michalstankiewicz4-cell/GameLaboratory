# Laboratorium zegarmistrza (`labs/watchmaker.html`)

Mechanizm zegarka ETA/Unitas 6497-1 rozłożony na macie, składany część po części; po złożeniu zegarek napędza fizyka.
Zamówione przez właściciela (`TODO.md`, „Składanie skomplikowanego zegarka”, 2026-12-18); mechanizm i miejsce
(nowe laboratorium obok ClockKit, kategoria Maszyny i mechanika) — decyzje właściciela z 2026-12-19. Modele, źródła
i uproszczenia: [`../models/watch.md`](../models/watch.md).

## Jak działa

- **Mata:** części leżą rzędami po krokach karty serwisowej ETA (naciąg i nastawianie, przekładnia i bęben, wychwyt
  i balans, tarcza i wskazówki, koperta), płyta główna obok podstawki. Następna część ma pomarańczowy pierścień.
- **Składanie:** kliknięcie podświetlonej części — część leci na swoje miejsce w mechanizmie. Mechanizm leży w podstawce
  i obraca się sam tarczą albo mostkami do góry, gdy krok tego wymaga (naciąg, przekładnia wskazań i tarcza są od strony
  tarczy). Kliknięcie innej części — podpowiedź, która jest następna. **Złóż wszystko** — wszystkie od razu, **Rozłóż** —
  z powrotem na matę, **Obróć** — druga strona.
- **Fizyka po złożeniu** (`js/behaviors/land/mech/watch.js`): świeży mechanizm ma sprężynę rozwiniętą i stoi.
  **Nakręć** (5 obrotów koronki), **Do pełna** albo kliknięcie koronki (2 obroty). Moment sprężyny przez przekładnię
  pcha koło wychwytowe, wychwyt kotwicowy wypuszcza je ząb po zębie, balans dostaje impulsy; amplituda rośnie przez
  ok. 80 s do ok. 308°. Wskazówki pokazują czas z chwili złożenia i idą z przekładni.
- **Nastawianie wskazówek:** **Wyciągnij koronkę** — wałek z koronką wysuwa się, dźwignia nastawiania i jarzmo obracają
  się, sprzęgiełko przechodzi do koła nastawczego; ◀ ▶ (albo kliknięcie koronki) — ćwierć obrotu koronki, czyli
  20 minut na wskazówkach (sprzęgiełko 16 → koło zmianowe 36 → ćwiertnik 12). Balans chodzi dalej (6497 nie zatrzymuje
  go przy nastawianiu); przy wyciągniętej koronce nie da się nakręcić.
- **Prześwietlenie:** płyta, mostki, mostek balansu, tarcza, koperta i bęben półprzezroczyste — widać przekładnię
  i sprężynę napędową w bębnie (zwoje przy wałku po nakręceniu, przy ściance po rozwinięciu).
- **Tempo czasu:** rzeczywiste, zwolnione ×10 i ×100 — wychwyt pracuje w milisekundach.
- **Okno Opis:** amplituda, okres i chód balansu, stan wychwytu (paleta wejściowa / wyjściowa / spadek), naciąg, moment
  na bębnie, na ile godzin starczy naciągu, ile obrotów koronki do pełna.
- **Okno Składanie:** lista części z numerami ETA, przekreślone — założone, pomarańczowa — następna.

Postęp składania, prześwietlenie i tempo zapisują się w przeglądarce (`gameLab.watchmaker.v1`).

## WatchmakerApi

| Wywołanie | Co robi |
|---|---|
| `parts()` | części w kolejności składania: `{ id, pos, name, step }` |
| `next()` | id następnej części (null — złożony) |
| `place(id?)` | następna część na miejsce (z id — musi być następną) |
| `assemble()` | wszystkie od razu |
| `reset()` | wszystko na matę |
| `side('top' \| 'dial')` | mechanizm mostkami albo tarczą do góry |
| `xray(tak / nie)` | prześwietlenie |
| `speed(1 \| 0.1 \| 0.01)` | tempo czasu |
| `wind(obroty)` | obroty koronki (0–100; zegarek musi być złożony, koronka wciśnięta) |
| `crown('wind' \| 'set')` | koronka wciśnięta (naciąg) albo wyciągnięta (nastawianie) |
| `setHands(obroty)` | obrót wyciągniętą koronką (−100…100; 1 obrót = 80 minut) |
| `state()` | postęp, strona, stan fizyki (położenie koronki, czas na wskazówkach, amplituda, okres, chód, naciąg, wychwyt) |
| `view(target, dist, yaw, pitch)` | kamera |

Zły argument — błąd z opisem, zanim cokolwiek się zmieni.

## Wydajność

Fizyka wychwytu liczy podkroki 20 µs; gdy wychwyt stoi w spoczynku (większość wahnięcia), liczy się sam balans. Czas
procesora: ok. 0,3 s na sekundę zegarka (jeden rdzeń, bez okna). Model: ok. 140 tys. trójkątów, 140 siatek.
