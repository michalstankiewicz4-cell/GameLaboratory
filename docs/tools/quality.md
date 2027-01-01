# Kontrola jakości — `tools/quality.mjs`

Jedno narzędzie w JavaScript na rodziny błędów, które już raz znaleźliśmy (przegląd GPT z 2026-12-02 i jego analiza
w `docs/history/audits/reviews-1-449.md`): przerwane gesty i klawisze, wynik zapisu pominięty po cichu, błędy składni modułów, style
w stronach, kolejność dziennika, strony spoza katalogu i — w przeglądarce — wyjątki, błędy konsoli i brakujące pliki
każdej strony, także z zepsutym zapisem w pamięci przeglądarki.

```
node tools/quality.mjs --help             # opis opcji, niczego nie sprawdza
node tools/quality.mjs                    # całość: statyczna + przeglądarka
node tools/quality.mjs --static           # tylko statyczna (kilka sekund, bez Playwright)
node tools/quality.mjs --browser --pages=labs/water,editor   # przeglądarka, tylko strony z tym fragmentem adresu
  --modes=clean,values,json,mutate,api,saves,leak,tests,race   --jobs=4   --settle=2500   --timeout=60000   --shard=1/4   --changed[=commit]   --out=tools/out/quality
  --history=tools/out/quality/history.json   --no-history
node tools/quality/tests/run.mjs --only=P-61   # jedna próba naprawionego błędu, z liczbami
```

W CI (`check.yml`) przy każdym wypchnięciu idzie tylko część bez przeglądarki (`--static`, ok. minuty). Zadania z przeglądarką
(ok. 45 min) ruszają na życzenie (właściciel, 2026-12-28): Actions → Check → Run workflow albo `gh workflow run check.yml`.

Zła wartość (`--pages` z frazą bez strony, `--shard`, `--timeout`, `--settle`) — sprawdzenie niepełne, nic nie jest otwierane.
`--timeout` — limit ładowania strony [ms].

**Tylko to, co zmienione** (`--changed`, 0.204.17, `tools/quality/changed.mjs`): narzędzie idzie od każdej strony po plikach,
które ona wczytuje (skrypty, arkusze, importy, wątki, ścieżki w napisach, także złożone: `./kinds/${id}.js`), i otwiera tylko
strony, które dochodzą do zmienionych plików. Bez wartości — zmiany niezapisane w gicie, a gdy ich nie ma, ostatni commit;
`--changed=<commit>` — wszystko od niego. Plik, do którego nie prowadzi żadna strona, oznacza badanie wszystkich. Numery
wersji, opisy i narzędzia wiersza poleceń nie wpływają na strony. Zwykłe użycie po zmianie:
`node tools/quality.mjs --changed`.

**Kolejność**: najpierw strony, które przy ostatniej kontroli miały nienaprawiony błąd (historia, `--first=ścieżka`), potem
najbliższe zmianie.

**Pełna kontrola na GitHubie** (na życzenie, `gh workflow run check.yml`; `-f since=<commit>` — tylko strony, których dotyczą
zmiany od niego): zadania (strona × tryb) są rozdzielone na 18 części równych według czasu z poprzedniej kontroli
(`--shard=i/n`, `tools/quality/plan.mjs`, `tools/quality/times.json`), z limitem 150 s na stronę — programowa karta graficzna
runnera GitHub jest kilka razy wolniejsza niż lokalna. Lekkie tryby idą po dwie strony naraz, ciężkie pojedynczo. Zadanie
`quality-report` składa części w jeden raport z jedną historią (`--merge=folder`); część bez raportu to wynik niepełny.
Samosprawdzenie prób w przeglądarce robi część 1. Po pełnej kontroli warto odświeżyć czasy:
`gh run view <numer> --log > dziennik.txt && node tools/quality/times.mjs dziennik.txt`.

**Zaległe klatki** (naprawione w 0.198.0). Chromium bez okna zgłasza kolejne klatki także wtedy, gdy programowa karta nie
nadąża z rysowaniem. Przy ciężkiej stronie (drzewa GrowKit) rosła kolejka, a proces karty jest w Chromium jeden dla wszystkich
stron, więc następna strona czekała na nią do 25 minut i zadania przekraczały limit czasu. Dlatego:

- każda próba (strona × tryb) ma własną przeglądarkę, zamykaną razem z procesem karty (`closeNow`; zwykłe zamknięcie czeka na kartę do 30 s);
- pełny obraz rysuje tylko przebieg `clean`. Pozostałe próby nie patrzą na obraz, więc otwierają stronę przez `openContext`
  (`tools/shared/headless.mjs`): najwyżej 300 tys. trójkątów na klatkę, dalsze rysowanie przepada. Bufory, tekstury i shadery
  powstają tak samo, a każda klatka czeka, aż karta skończy poprzednią (próby API — bez czekania, bo mierzą czas
  obietnic). (Dąb laboratorium biologicznego to 7,3 mln trójkątów, w Chromium 153 z CI — 15 s na klatkę.)

Raport: `tools/out/quality/report.md` (do czytania) i `report.json` (dla automatyzacji); na ekranie — podsumowanie
i każdy błąd. W CI (`check.yml`, zadanie `quality`) raport każdej części jest artefaktem `quality-part-<n>`, a cały — `quality-report`; pełny tekst jest też
w podsumowaniu przebiegu (Actions → Check).

## Kod wyjścia — zielony znaczy „sprawdzone”

| Kod | Znaczy |
|---|---|
| `0` | sprawdzony cały zakres, bez błędów (PASS) |
| `1` | błędy (FAIL) |
| `2` | kontrola niepełna (INCOMPLETE): reguła nie przeszła własnych próbek, brak Playwright, żadnych stron do otwarcia (np. pusty filtr `--pages`), zła konfiguracja (nieznany tryb w `--modes`, `--jobs` inne niż liczba całkowita ≥ 1), strona × tryb ani nie sprawdzone, ani jawnie pominięte, strona się nie otworzyła (także w próbie API — `api/open-failed`; utracony kontekst strony w trakcie próby — `api/context-lost`) albo jej karta ładowania nie zniknęła w 60 s |

Strona, która na programowej karcie graficznej ładuje się dłużej (scena „Tornado nad Warszawą” — ok. 30–70 s), ma
własny limit z powodem (`SLOW_PAGES`, 120 s); też w raporcie. Strona pominięta celowo ma powód w raporcie (`SKIP_PAGES` w `tools/quality/browser.mjs`: kontrola kitów otwiera
wszystkie laboratoria sama — tu są otwierane bezpośrednio). Pominięte bywają też pojedyncze tryby, z powodem: `mutate` — czysty przebieg nic nie zapisał (nie ma czego psuć), `api` — czysty przebieg się nie otworzył.

## Część statyczna (`tools/quality/static.mjs`)

| Reguła | Szuka | Poprawka |
|---|---|---|
| `js/syntax` | błąd składni w każdym pliku JS (`js/`, `editor/js/`, `ui/`, `tools/`); moduł ES (plik z `import` / `export`) parsowany naprawdę jako moduł — `node --check plik.js` w Node 22 przepuszcza błąd w module; plik podłączony na stronie jako skrypt klasyczny — jako skrypt (na dwa sposoby — oba) | — |
| `input/gesture-cancel` | gest (`pointerdown` z `pointermove` albo przechwyceniem) bez drogi przerwania | `onGestureEnd(el, fn)` z `js/core/gesture.js` (skrypt klasyczny: `pointercancel`) |
| `input/focus-keys` | klawisze trzymane (`keydown` + `keyup`) bez puszczenia po utracie fokusu | `onFocusLoss(fn)` z `js/core/gesture.js` (skrypt klasyczny: `blur`) |
| `assets/save-result` | `saveAsset()` / `removeAsset()` w pozycji instrukcji — wynik przepada, a przeglądarka mogła odmówić zapisu (od 0.160.0 `removeAsset` też zwraca `false`) | sprawdzić wynik (`if (!saveAsset(…))`, `if (!removeAsset(…))`), zasoby sceny — `installAssets()` |
| `js/proto-in` | sprawdzenie klucza z zewnątrz przez `in` w tabeli (`k in DEFAULTS`, `v in list`, `x in TYPES`) — przepuszcza „constructor”, „toString” (przegląd GPT 2026-12-04: 3 laboratoria i 2 kity) | `Object.hasOwn(tabela, klucz)` |
| `glsl/smoothstep-order` | `smoothstep(a, b, x)` z progami nierosnąco w shaderze (audyt GPT #397, #405: 69 miejsc) — wynik nieokreślony, różny na różnych kartach | `1.0 - smoothstep(mniejszy, większy, x)` |
| `js/png-save` | `toBlob()` poza `js/labs/shared/png.js` (audyt GPT #415, #436) — nieudane kodowanie daje `null` | `pngBlob()` / `savePNG()` z `js/labs/shared/png.js` |
| `labs/measure-cleanup` | pomiar kosztu w laboratorium (`$('measure').onclick`, `async function measure…`) z `await`, ale bez `runMeasure()` / `finally` (przegląd GPT 2026-12-04: woda, wygląd, filtry, opcje grafiki) | `runMeasure({ button, undo }, async () => …)` z `js/labs/shared/measure.js`: jeden pomiar naraz, okna zamrożone, sprzątanie zawsze |
| `repo/js-only` | plik `.py` w repozytorium (poza `vendor/`) — projekt jest w JavaScript (dwa skrypty zostały po przeniesieniu narzędzi w 0.146.0) | narzędzie w Node (`tools/*.mjs`) |
| `js/cached-reject` | obietnica zapamiętana dla następnych wywołań (`if (x) return x; x = …`, `x \|\|= import(…)`), której po błędzie nikt nie zapomina: jedno nieudane wczytanie blokuje funkcję do odświeżenia strony (audyt GPT, P-18, P-387; przy wprowadzeniu znalazła 5 miejsc) | `.catch((e) => { x = null; throw e; })` |
| `html/inline-style` | `style=` albo `<style>` w stronach (CSP `style-src 'self'`) | klasa w arkuszu strony albo CSSOM |
| `html/log-first` | pierwszy skrypt strony to nie `ui/shell/log.js` (dziennik ma złapać błędy od początku; `ld+json` się nie liczy) | `log.js` przed `versions.js` |
| `catalog/coverage` | strona `labs/*.html` spoza `ui/data/catalog.js` albo plik katalogu, którego nie ma; opis w `catalog-details.js` bez pary w katalogu i odwrotnie | wpis w katalogu |

**Samosprawdzenie:** każda reguła ma próbki — złą (musi ją zgłosić) i dobrą (nie może); składnia — dwa pliki
tymczasowe. Reguła, która nie przechodzi własnych próbek, daje kod 2: narzędzie nie udaje, że sprawdziło.

Wzorce są celowo proste (tekst, bez drzewa składni); komentarze nie liczą się jak kod. Pliki `tools/quality/` są
wyłączone z reguł wzorców (zawierają wzorce błędów jako próbki), ale nie ze składni.

## Próby naprawionych błędów (`tools/quality/tests/`)

Każda odtwarza dawny błąd z `docs/history/audits/p001-p398.md` (numer P-…) i sprawdza, że go nie ma; błąd, który wrócił, to
`tests/regression`. Losowość ma ziarno, więc wynik jest zawsze ten sam.

- `p401.mjs`, `p529.mjs` (P-401–P-609 z `docs/history/audits/p399-p609.md`; sceny i narzędzia z tymi numerami — `scene.mjs`, `tools.mjs`), `p610.mjs` (P-610–P-852), `review-2027-01.mjs` (R-…: przegląd kodu i łatki shaderów Three.js), `numbered.mjs` (punkty #322–#449 z `docs/history/audits/reviews-1-449.md`, numery `N-…`; próby stron z tymi numerami — `pages.mjs`, narzędzi — `tools.mjs`), `destruct.mjs` (zniszczenia, świat brył, chwytak, trąba, blacha), `state.mjs` (zapisy, reguły gry, nagrywanie), `scene.mjs` (logika sceny: reguły, API, edytor, lekarz, ustawienia), `world.mjs` (świat gry, pogoda, dźwięk, zachowania), `film.mjs` (klucze, montaż, scenariusz, nagrywanie, galeria), `render.mjs` (materiały, UV, uproszczenia, potok kamery, efekty, piksele), `terrain.mjs` (ląd, fale, okręt, cyklon, ulice, budowle, bloki), `audio.mjs` (mikser, muzyka i MIDI, efekty, głosy, mowa), `vehicles.mjs` (tor, jazda, lądownik, lot, chodzenie, okręt, orbita, bryły sztywne), `tools.mjs` (ścieżki, kontrola jakości, poligon, blog, doktor — na małej kopii repozytorium) i `gameui.mjs` (drzewka ulepszeń) — bez
  przeglądarki, ok. 20 s. Uruchamia je część statyczna, w osobnym procesie (`run.mjs`), bo podstawiają atrapy `document`
  i `Worker` (`env.mjs`). `node tools/quality/tests/run.mjs [folder] [--only=P-61]` — `folder` to inna kopia repozytorium.
- `pages.mjs` — to, co wymaga strony (biologia, film, player, gra, miasto): tryb `tests` części w przeglądarce.
- **Nowa próba:** wpis `{ id, name, run }`; `t.ok(warunek, opis z liczbami)`. Najpierw uruchomić ją na kopii sprzed naprawy
  (`git worktree add ../przed <commit>`) — musi zgłosić błąd. Próba, która przechodzi także tam, niczego nie pilnuje.

## Część w przeglądarce (`tools/quality/browser.mjs`)

Samosprawdzenia trybów (wyciek, API) otwierają stronę próbną z `tools/quality/sample.mjs`: podaną treść z dostępem do prawdziwych plików.

- Strony z katalogu: strona startowa, każde laboratorium, narzędzia, gotowe sceny w edytorze
  (`editor/index.html?scene=<id>`). Własny serwer plików (`node:http`), Chromium z Playwright (programowa karta
  graficzna SwiftShader, jak w testach) — wspólne z doktorem modeli i sprawdzeniami laboratoriów:
  `tools/shared/headless.mjs`.
- Trzy przebiegi na stronę, każdy w czystym kontekście przeglądarki:
  - `clean` — pusta pamięć; zapamiętuje klucze `gameLab.…`, które strona sama zapisała;
    Pokazy (`blank` w katalogu) mają tylko ten tryb: to osobne projekty bez naszych okien i zapisów;
  - `values` — pod kluczami strony (literały `gameLab.…` w `js/labs/<lab>/`, klucze z przebiegu `clean` i wspólny
    magazyn zasobów `gameLab.assets.v1`) obiekt złych typów i zakresów;
  - `json` — pod tymi kluczami uszkodzony JSON.
- Kolejność: najpierw czyste przebiegi (zbierają klucze), potem zepsute; zwykłe strony po `--jobs` naraz, ciężkie
  (gotowe sceny w edytorze i `SLOW_PAGES`) pojedynczo — kilka dużych scen naraz na programowej karcie graficznej gubi
  kontekst WebGL (błędy shaderów „VALIDATE_STATUS false”), a to byłby błąd środowiska, nie strony.
- `mutate` (0.160.0) — pod kluczami, które strona zapisała w czystym przebiegu, **jej własny zapis z popsutymi polami**
  po kolei: `null`, `'__proto__'`, `1e300`, `0`, `-1`, zły typ (`mutate()` w `tools/quality/probe.mjs`) — trafia
  w prawdziwe pola (`cam: null`, nieznany kształt), czego ogólny obiekt `values` nie robi. Strona, która z takim
  zapisem nie wstaje w limicie ani w dogrywce (drugi limit), a z czystą pamięcią wstaje — `browser/hang` (pętla bez końca
  albo przerwany start); wstaje dopiero w dogrywce — `browser/slow` (ostrzeżenie: wolny start na wolnej maszynie).
- `api` (0.160.0, `tools/quality/probe.mjs`) — rodziny z przeglądów GPT (2026-12-02, 2026-12-04): każde okno `…Api`
  strony (do jednego poziomu zagnieżdżenia, np. `CityApi.destruct.simulate`), każda metoda złymi argumentami —
  ogólnymi (`Infinity`, `1e300`, `-1`, `0`, `NaN`, `'__proto__'`, `'constructor'`, `null`, `{}`, obiekt z kluczami
  prototypu, `'x', { n: Infinity, … }`) i z **przykładów w `docs/`** (`NazwaApi.metoda(…)` z literałami): liczby
  zamienione na `Infinity` / `1e300` / `0` / `-1` / `NaN`, napisy na `'__proto__'`, liczności (`n`, `count`, `sec`,
  `power`, `density`) dopisane do obiektu. Potem zasób: `save('qualityProbe')` → zapis w `gameLab.assets.v1` popsuty
  jak w `mutate` (6 wariantów) → `load('qualityProbe')`. Zgłasza: `api/after-history` (limit przekroczony tylko po wcześniejszych wywołaniach, na świeżej stronie już nie — uwaga), `api/hang` (wywołanie nie wróciło w 20 s ani w dogrywce
  do 2 min — pętla bez końca), `api/slow` (ostrzeżenie: wróciło dopiero w dogrywce — ciężka praca na wolnej maszynie, np.
  GitHub Actions z programową kartą graficzną; 2026-12-20 wszystkie „zawieszenia” z CI wracały lokalnie w sekundach;
  wynik takiego wywołania jest oceniany jak każdy inny), `api/context-lost` (niepełne: strona zamknięta albo przerwana),
  `api/no-settle` (obietnica bez wyniku w 12 s), `api/pageerror` (wyjątek strony po wywołaniu — zatruty stan,
  np. NaN w pętli klatki). Rzucony błąd z opisem to dobra odpowiedź — nie jest zgłaszany; `TypeError`,
  `ReferenceError` albo przepełniony stos (rzucone lub w odrzuconej obietnicy) to awaria wnętrza — błąd
  `api/internal-error` (jedno na metodę; ostrzeżenie do 0.171.7, błąd od 0.172.1 — po poprawieniu 128 metod).
  Od 0.204.16 (audyt GPT #349, #359, #364) także opcje `null` przy dobrym argumencie i wektor z luką (`[0, , 0]`), a do tego:
  `api/not-finite` (błąd: po złym argumencie na kartę idzie macierz z NaN albo nieskończonością — obraz znika bez wyjątku;
  strona, która miała takie od startu, bez oceny) i `api/fraction` (ostrzeżenie: `set()` przyjęło ułamek w ustawieniu, którego
  suwak ma całkowity krok; wielkość z jednostką przy suwaku — 30 m, 180° — może być ułamkiem, więc bez uwagi).
  Argumenty sprawdzają pomocniki `js/labs/shared/args.js`. Pominięte z założenia
  długie metody: `SKIP_METHODS` (`measure…`, `bench…`, `download`, `export`, `screenshot`, `record`, `print`, `share`,
  `open`). Strona bez okna `…Api` — bez prób.
- `saves` (0.172.1, `tools/quality/saves.mjs`) — rodzina „wczytanie zapisu bez sprawdzenia” z przeglądu GPT
  (2026-12-10, punkty 142–147, 188, 208, 218, 226): każda gotowa scena na stronie gry (`play.html?scene=<id>`) — gra
  rusza, zapisuje się, potem wczytuje kopie zapisu z **jedną częścią popsutą naraz** (stan każdego rodzaju zachowania,
  każdy świat, reguły, pogoda, UI, kamera, czas, etap, gracz; najwyżej 12 części), popsucie jak w `mutate` (`null`,
  `'__proto__'`, `1e300`, zły typ). Dobra odpowiedź: wczytanie albo `{ ok: false, error }` z opisem. Zgłasza
  `save/internal-error` (TypeError i podobne — rzucone albo w opisie błędu `restore()`; także gdy poprawny zapis nie
  wczyta się po popsutych), `save/pageerror` (wyjątek w klatkach po wczytaniu), `save/no-save` (gra się nie zapisała —
  niepełne), `save/partial` (po 6 zgłoszeniach dalsze popsute zapisy pominięte — niepełne; dobry zapis na końcu jest
  sprawdzany zawsze). W dzienniku: liczba części, wczytanych i odrzuconych zapisów.
- `leak` (0.172.1, `tools/quality/leak.mjs`) — rodzina „przebudowa nie zwalnia karty graficznej” (przeglądy GPT
  2026-12-02 i 2026-12-10, około 40 punktów): każde laboratorium z licznikiem żywych obiektów WebGL (create… minus
  delete… buforów, tekstur, buforów ramki i renderbuforów, na prototypach `WebGLRenderingContext` i
  `WebGL2RenderingContext`), potem cztery obejścia list wyboru (do 3 list, do 6 pozycji każdej, z powrotem na
  początkową). Pierwsze (czasem i drugie — efekty tworzone przy pierwszym użyciu, strzały w locie) wypełnia pamięci
  podręczne; wzrost po drugim, trzecim i czwartym — za każdym razem ponad próg (4 albo 2 %) — to `leak/gpu`. InstancedMesh
  trzyma macierze kopii poza geometrią: zwalnia je dopiero `mesh.dispose()` (wspólny `disposeObject` to robi, także mapy
  cieni świateł, tekstury kości szkieletów i tekstury własne modelu — `texture.userData.owned`). Wolne laboratorium
  (próbna zmiana mierzy czas) dostaje mniej pozycji na listę, żeby cztery obejścia zmieściły się w budżecie strony
  (1,5 × `--timeout`, najmniej 60 s); gdy i to za długo (przebudowa po kilkanaście sekund) — mniej list; lista, która otwiera inną stronę — bez porównania i bez zgłoszenia. Laboratorium
  miasta (0.173.3): tekstura wracała na kartę w przebiegu cieni three.js po zwolnieniu — `disposeLate` w
  `js/render/dispose.js` (`docs/guides/gotchas.md`, „Freeing GPU memory”). Podejrzenie potwierdzają cztery dalsze obejścia (0.198.1): w laboratorium efektów liczba żywych
  wybuchów w chwili pomiaru jest przypadkowa. Strona bez list — nic do sprawdzenia. W dzienniku: liczniki po każdym obejściu.
  Od 0.204.16 liczy też materiały Three.js narysowane i nie zwolnione (`hookMaterials`): wzrost po każdym obejściu to
  `leak/material` (ostrzeżenie — karta tego nie liczy, bo programy są wspólne, ale renderer trzyma każdy wpis; audyt GPT #356,
  #358, #380).
- `tests` — próby naprawionych błędów, które wymagają strony (`tools/quality/tests/pages.mjs`, wyżej).
- `race` (0.204.6, `tools/quality/race.mjs`) — rodzina „starszy wynik zastępuje nowszy” (audyt GPT: P-02, P-06, P-21, P-53,
  P-121, P-284): do 4 list wyboru laboratorium, na każdej A i zaraz potem B — naraz i w trzech chwilach liczenia A. Zostać ma B.
  Stan rozpoznaje po liczbie narysowanych wierzchołków w klatce i po tekście okien; najpierw spokojnie B, A, B, a podpis liczy się
  tylko wtedy, gdy B wyszło dwa razy tak samo i inaczej niż A (losowe i ruchome widoki odpadają same). Stan jak po A, powtórzony
  dwa razy, to `race/stale`. Wynik liczy się dopiero po trzech nowych klatkach (0.204.9: wolna maszyna pokazywała jeszcze poprzedni wybór). Nie widzi: zmian przyciskami (na to są próby `tests`), różnic samego koloru
  ani dźwięku. Strona próbna z tym błędem musi wypaść (samosprawdzenie). Po jednej zmianie
  czeka na spokój najwyżej 20 s, a na całą stronę ma 90 s (ciężka strona na wolnej maszynie kończy z tym, co zdążyła). W dzienniku: które listy dało się porównać.
  Od 0.204.16 także **pliki** (`race/file`: w polu pliku A, który czyta się 0,9 s dłużej, i zaraz B; obrazy, teksty, a `.json` tam,
  gdzie są próbne pliki — `JSON_FILES`; inne pola wymienia dziennik) i **okna …Api** (`race/api`: dwa wywołania naraz metody oddającej
  obietnicę, argumenty z przykładów w `docs/`, do 4 metod). Pliki i API sprawdza też na stronie edytora i gry (`raceFits`).
  Własny czas: pliki 45 s, API 60 s na stronę.
- Samosprawdzenie: tryby `race`, `leak` i `api` najpierw badają małą stronę próbną ze znanym błędem i taką samą bez błędu;
  próba, która się na nich myli, daje wynik niepełny (`quality/self-test`).
- Jednorazowe, przypadkowe błędy (np. jeden licznik czasu w jednym laboratorium) nie dostają reguł — reguły i próby są
  dla rodzin, które wróciły co najmniej w kilku miejscach.
- Zbiera: wyjątki strony (`browser/pageerror`), błędy konsoli (`browser/console-error`), odpowiedzi ≥ 400 i nieudane
  żądania do własnych plików (`browser/http`). Strona czeka na zniknięcie karty ładowania (`.labLoad`), potem
  `--settle` ms.
- Wymaga Playwright: lokalnie z globalnych modułów albo `npm i --no-save playwright` (+ `npx playwright install
  chromium`); w CI instaluje go zadanie `quality`.

## Historia wyników (`tools/quality/history.mjs`)

Każdy błąd i ostrzeżenie dostaje klucz: reguła + miejsce (plik bez numeru wiersza albo strona z trybem) + komunikat bez
liczb — przesunięty wiersz albo inna liczba w treści to ten sam wynik. Nieudane żądania (`browser/http`) zachowują kod
i ścieżkę. Kilka takich samych miejsc w jednym pliku ma jeden klucz z liczbą: gdy się zmieni, raport pokazuje „2 → 1”. Plik historii (domyślnie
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

W CI jedna historia całej kontroli jest w pamięci podręcznej GitHub Actions (`quality-history-all-…`: odtworzenie najnowszej przed sprawdzeniem, zapis
po złożeniu części — także po nieudanym) i w artefakcie `quality-report`.

## Znane wyjątki

`tools/quality/allow.json`: `[{ "rule": "…", "where": "fragment strony albo pliku", "match": "fragment komunikatu",
"why": "powód" }]` — pasujący błąd trafia do raportu jako „Allowed” z powodem, nie psuje wyniku. Każdy wpis to dług:
lepiej naprawić przyczynę. Zła lista (nie tablica, wpis bez reguły albo powodu) to sprawdzenie niepełne.

## Nowa reguła

Wpis w `RULES` (`tools/quality/static.mjs`): stały `id` (`rodzina/nazwa`), `level`, `what`, `applies(path)`,
`check(src)` → `[{ line, msg }]` i `samples: { bad: [...], good: [...] }`. Każdy błąd, który naprawiamy, a który może
wrócić, powinien dostać regułę albo przebieg w przeglądarce z próbką, która go wcześniej łapała.
