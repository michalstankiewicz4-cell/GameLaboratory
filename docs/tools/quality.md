# Kontrola jakości — `tools/quality.mjs`

Jedno narzędzie w JavaScript na rodziny błędów, które już raz znaleźliśmy (przegląd GPT z 2026-12-02 i jego analiza
w `AI_COLLABORATION.md`): przerwane gesty i klawisze, wynik zapisu pominięty po cichu, błędy składni modułów, style
w stronach, kolejność dziennika, strony spoza katalogu i — w przeglądarce — wyjątki, błędy konsoli i brakujące pliki
każdej strony, także z zepsutym zapisem w pamięci przeglądarki.

```
node tools/quality.mjs                    # całość: statyczna + przeglądarka
node tools/quality.mjs --static           # tylko statyczna (kilka sekund, bez Playwright)
node tools/quality.mjs --browser --pages=labs/water,editor   # przeglądarka, tylko strony z tym fragmentem adresu
  --modes=clean,values,json   --jobs=4   --settle=2500   --timeout=60000   --shard=1/4   --out=tools/out/quality
  --history=tools/out/quality/history.json   --no-history
```

`--shard=i/n` — co n-ta strona katalogu od i-tej; `--timeout` — limit ładowania strony [ms]. W CI przeglądarka jest
podzielona na 4 równoległe zadania (`matrix.shard`), po 2 strony naraz, z limitem 150 s — programowa karta graficzna
runnera GitHub jest kilka razy wolniejsza niż lokalna (cały przebieg w jednym zadaniu: ok. 43 min i przekroczone limity
na zwykłych stronach). Lokalnie całość trwa ok. 11 min.

Raport: `tools/out/quality/report.md` (do czytania) i `report.json` (dla automatyzacji); na ekranie — podsumowanie
i każdy błąd. W CI (`check.yml`, zadanie `quality`) raport każdego z 4 zadań jest artefaktem `quality-report-<n>`.

## Kod wyjścia — zielony znaczy „sprawdzone”

| Kod | Znaczy |
|---|---|
| `0` | sprawdzony cały zakres, bez błędów (PASS) |
| `1` | błędy (FAIL) |
| `2` | kontrola niepełna (INCOMPLETE): reguła nie przeszła własnych próbek, brak Playwright, żadnych stron do otwarcia (np. pusty filtr `--pages`), strona się nie otworzyła albo jej karta ładowania nie zniknęła w 60 s |

Strona, która na programowej karcie graficznej ładuje się dłużej (scena „Tornado nad Warszawą” — ok. 30–70 s), ma
własny limit z powodem (`SLOW_PAGES`, 120 s); też w raporcie. Strona pominięta celowo ma powód w raporcie (`SKIP_PAGES` w `tools/quality/browser.mjs`: kontrola kitów otwiera
wszystkie laboratoria sama — tu są otwierane bezpośrednio).

## Część statyczna (`tools/quality/static.mjs`)

| Reguła | Szuka | Poprawka |
|---|---|---|
| `js/syntax` | błąd składni w każdym pliku JS (`js/`, `editor/js/`, `ui/`, `tools/`); moduł ES (plik z `import` / `export`) parsowany naprawdę jako moduł — `node --check plik.js` w Node 22 przepuszcza błąd w module | — |
| `input/gesture-cancel` | gest (`pointerdown` z `pointermove` albo przechwyceniem) bez drogi przerwania | `onGestureEnd(el, fn)` z `js/core/gesture.js` (skrypt klasyczny: `pointercancel`) |
| `input/focus-keys` | klawisze trzymane (`keydown` + `keyup`) bez puszczenia po utracie fokusu | `onFocusLoss(fn)` z `js/core/gesture.js` (skrypt klasyczny: `blur`) |
| `assets/save-result` | `saveAsset()` w pozycji instrukcji — wynik przepada, a przeglądarka mogła odmówić zapisu | sprawdzić wynik (`if (!saveAsset(…))`), zasoby sceny — `installAssets()` |
| `html/inline-style` | `style=` albo `<style>` w stronach (CSP `style-src 'self'`) | klasa w arkuszu strony albo CSSOM |
| `html/log-first` | pierwszy skrypt strony to nie `ui/shell/log.js` (dziennik ma złapać błędy od początku; `ld+json` się nie liczy) | `log.js` przed `versions.js` |
| `catalog/coverage` | strona `labs/*.html` spoza `ui/data/catalog.js` albo plik katalogu, którego nie ma | wpis w katalogu |

**Samosprawdzenie:** każda reguła ma próbki — złą (musi ją zgłosić) i dobrą (nie może); składnia — dwa pliki
tymczasowe. Reguła, która nie przechodzi własnych próbek, daje kod 2: narzędzie nie udaje, że sprawdziło.

Wzorce są celowo proste (tekst, bez drzewa składni); komentarze nie liczą się jak kod. Pliki `tools/quality/` są
wyłączone z reguł wzorców (zawierają wzorce błędów jako próbki), ale nie ze składni.

## Część w przeglądarce (`tools/quality/browser.mjs`)

- Strony z katalogu: strona startowa, każde laboratorium, narzędzia, gotowe sceny w edytorze
  (`editor/index.html?scene=<id>`). Własny serwer plików (`node:http`), Chromium z Playwright (programowa karta
  graficzna SwiftShader, jak w testach) — wspólne z doktorem modeli i sprawdzeniami laboratoriów:
  `tools/shared/headless.mjs`.
- Trzy przebiegi na stronę, każdy w czystym kontekście przeglądarki:
  - `clean` — pusta pamięć; zapamiętuje klucze `gameLab.…`, które strona sama zapisała;
  - `values` — pod kluczami strony (literały `gameLab.…` w `js/labs/<lab>/`, klucze z przebiegu `clean` i wspólny
    magazyn zasobów `gameLab.assets.v1`) obiekt złych typów i zakresów;
  - `json` — pod tymi kluczami uszkodzony JSON.
- Kolejność: najpierw czyste przebiegi (zbierają klucze), potem zepsute; zwykłe strony po `--jobs` naraz, ciężkie
  (gotowe sceny w edytorze i `SLOW_PAGES`) pojedynczo — kilka dużych scen naraz na programowej karcie graficznej gubi
  kontekst WebGL (błędy shaderów „VALIDATE_STATUS false”), a to byłby błąd środowiska, nie strony.
- Zbiera: wyjątki strony (`browser/pageerror`), błędy konsoli (`browser/console-error`), odpowiedzi ≥ 400 i nieudane
  żądania do własnych plików (`browser/http`). Strona czeka na zniknięcie karty ładowania (`.labLoad`), potem
  `--settle` ms.
- Wymaga Playwright: lokalnie z globalnych modułów albo `npm i --no-save playwright` (+ `npx playwright install
  chromium`); w CI instaluje go zadanie `quality`.

## Historia wyników (`tools/quality/history.mjs`)

Każdy błąd i ostrzeżenie dostaje klucz: reguła + miejsce (plik bez numeru wiersza albo strona z trybem) + komunikat bez
liczb — przesunięty wiersz albo inna liczba w treści to ten sam wynik. Plik historii (domyślnie
`tools/out/quality/history.json`, `--history=…`; `--no-history` — bez niej) pamięta przy każdym kluczu pierwsze i ostatnie
wykrycie, liczbę przebiegów, w których był, i ile razy wracał. Raport (sekcja **History**) i linia na ekranie dzielą
wyniki przebiegu na:

| Grupa | Znaczy |
|---|---|
| nowe | klucza nie było nigdy |
| powracające | był, zniknął i wrócił (regresja) |
| trwałe | był też w poprzednim sprawdzeniu |
| zniknięte | był, a teraz **jego miejsce zostało sprawdzone** i go nie ma |
| niesprawdzone | był, ale tego miejsca tym razem nie sprawdzano (`--static`, `--pages`, inny shard, strona się nie otworzyła) — „nieobecny” to nie „naprawiony” |

Do tego tabela reguł: pierwsze i ostatnie wykrycie, w ilu przebiegach reguła coś znalazła, ile wyników razem, w ilu
miejscach. Zakres przebiegu: reguły statyczne liczą się jako sprawdzone, gdy przeszły swoje próbki; strony — te, które
się otworzyły (`status: ok`). Historia ma własne samosprawdzenie (nowy → trwały → zniknięty → powracający; niesprawdzony
nie znika) — gdy nie przejdzie, przebieg kończy się kodem 2. Zapamiętanych przebiegów — 100 ostatnich.

W CI historia każdego z 4 zadań jest w pamięci podręcznej GitHub Actions (`quality-history-<n>-…`: odtworzenie
najnowszej przed sprawdzeniem, zapis po nim — także po nieudanym) i w artefakcie `quality-report-<n>`.

## Znane wyjątki

`tools/quality/allow.json`: `[{ "rule": "…", "where": "fragment strony albo pliku", "match": "fragment komunikatu",
"why": "powód" }]` — pasujący błąd trafia do raportu jako „Allowed” z powodem, nie psuje wyniku. Każdy wpis to dług:
lepiej naprawić przyczynę.

## Nowa reguła

Wpis w `RULES` (`tools/quality/static.mjs`): stały `id` (`rodzina/nazwa`), `level`, `what`, `applies(path)`,
`check(src)` → `[{ line, msg }]` i `samples: { bad: [...], good: [...] }`. Każdy błąd, który naprawiamy, a który może
wrócić, powinien dostać regułę albo przebieg w przeglądarce z próbką, która go wcześniej łapała.
