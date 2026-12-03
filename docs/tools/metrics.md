# Metryki kodu — `tools/metrics.mjs`

Narzędzie **informacyjne** (właściciel, 2026-12-03): liczby pokazują, gdzie kod jest duży, złożony, powtórzony albo
często zmieniany — czyli które pliki i funkcje przejrzeć najpierw. Niczego nie ocenia, nie psuje przebiegu i nie stoi
w CI (to robi kontrola jakości, [`quality.md`](quality.md)). Działa dla GameLaboratory i dla **gry zbudowanej na
silniku** — dowolnego folderu z JavaScriptem. Bez zależności (Node 18+; zmiany z gita, gdy jest).

```
node tools/metrics.mjs                       # GameLaboratory
node tools/metrics.mjs ../moja-gra           # inny folder, np. gra na silniku
  --skip=engine,lib   --since="3 months ago"   --top=20   --out=tools/out/metrics
```

Raport: `<folder>/tools/out/metrics/report.md` (do czytania) i `report.json` (wszystko, dla automatyzacji);
na ekranie — podsumowanie, pięć najbardziej złożonych funkcji i pięć hotspotów. Cały GameLaboratory — ok. 2 s.

## Co mierzy

| Metryka | Co to jest | Na co patrzeć |
|---|---|---|
| Rozmiar | pliki JS, HTML, CSS; wiersze kodu, same komentarze, puste | udział komentarzy; bardzo duże pliki |
| Złożoność cyklomatyczna funkcji | 1 + `if`, `for`, `while`, `case`, `catch`, `&&`, `\|\|`, `??`, `?:` (i `&&=`, `\|\|=`, `??=`) — ile dróg prowadzi przez funkcję | powyżej ~15 trudno ją w pełni sprawdzić; powyżej 50 — kandydat do podziału |
| Długość funkcji | wiersze od `{` do `}` | powyżej ~80 wierszy |
| Zagnieżdżenie | bloki `{ }` instrukcji sterujących w głąb funkcji (if, for, while, switch, try, catch, else, do) | 5 i więcej — trudne do czytania |
| Parametry | liczba parametrów funkcji | wiele parametrów — może obiekt z opcjami |
| Fan-in | ile plików projektu importuje plik albo ładuje go (`<script src>` w stronach) | zmiana takiego pliku dotyka wielu miejsc |
| Fan-out | ile plików projektu importuje plik | zależy od wielu innych — psuje się razem z nimi |
| Powtórzenia | fragmenty 6 kolejnych znaczących wierszy (bez wcięć, krótkich wierszy, samych klamer i importów) w kilku miejscach | poprawka w jednym miejscu, błąd zostaje w drugim |
| Zmiany (churn) | ile commitów w okresie `--since` dotknęło pliku (`git log`) | — |
| Hotspot | zmiany × suma złożoności pliku | często zmieniany i złożony — statystycznie tam najczęściej są błędy |

Funkcja to `function`, metoda (w obiekcie, klasie, `get` / `set`) i funkcja strzałkowa z ciałem w `{ }`; strzałkowa
bez klamer (`x => x * 2`) liczy się do funkcji, w której stoi, kod poza funkcjami — do „(module)”. Nazwa funkcji
strzałkowej: ze zmiennej albo pola (`const f = () => {}`, `k: () => {}`), w argumencie wywołania — „`list.forEach`
callback”.

## Jak liczy

Bez parsera z npm: własny skaner (`tools/metrics/scan.mjs`) — tokeny (komentarze, napisy, szablony z `${…}`, wyrażenia
regularne odróżnione od dzielenia po poprzednim tokenie), nawiasy i klamry z rodzajem bloku. Nie buduje drzewa składni,
więc rzadkie przypadki skrajne mogą wyjść inaczej niż w parserze — liczby są wskazówką, nie werdyktem.
**Samosprawdzenie:** przy każdym uruchomieniu skaner liczy próbki ze znaną odpowiedzią (złożoność, zagnieżdżenie,
nazwy, importy, wiersze); gdy któraś wyjdzie inaczej, narzędzie kończy się kodem 2 zamiast podać niepewne liczby.

## Z własnych narzędzi gry

```js
import { measure } from '<GameLaboratory>/tools/metrics/measure.mjs';
const m = measure('/ścieżka/do/gry', { skip: ['vendor'], since: '6 months ago' });
// m.files — [{ path, kind, lines, code, comment, blank, functions, cc, maxCc, fanOut, fanIn, churn, dupLines }]
// m.functions — [{ path, name, line, end, length, cc, depth, params }], m.duplicates, m.churn, m.totals
```

Pomijane zawsze: `.git`, `node_modules`, `vendor`, `out`, `__pycache__` (i to, co poda `skip`). Gra z kopią silnika
w swoim folderze: `--skip=<folder silnika>` — raport tylko o kodzie gry.

## Kod wyjścia

`0` — raport gotowy; `1` — zły folder; `2` — skaner nie przeszedł własnych próbek.
